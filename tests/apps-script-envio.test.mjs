// v3.30: testes do envio das notificações (scripts/apps-script/Notificacoes.gs).
// O arquivo roda no Google Apps Script, não no Node. Aqui ele é carregado numa "caixa de areia" (vm)
// com imitações do UrlFetchApp, LockService etc., para conferir o que o script faz em cada situação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const codigo = readFileSync(new URL('../scripts/apps-script/Notificacoes.gs', import.meta.url), 'utf8');

/** Resposta falsa do UrlFetchApp. */
const resp = (codigo, corpo = {}) => ({
  getResponseCode: () => codigo,
  getContentText: () => (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)),
});
const doc = (col, id, campos) => ({
  name: `projects/p/databases/(default)/documents/${col}/${id}`,
  fields: Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, { v }])),
});

/**
 * Monta o ambiente. "fcm" decide a resposta de cada envio: (token, volta) => código.
 * "pendentes" são os avisos na fila. Devolve o contexto e a lista de chamadas feitas.
 */
function ambiente({ fcm = () => 200, pendentes = [], trava = 'ok' } = {}) {
  const chamadas = [];
  const voltas = {};
  const usuarios = [doc('usuarios', 'u1', { papel: 'votante', publicadorId: 'p1' }), doc('usuarios', 'u2', { papel: 'admin', publicadorId: 'p2' })];
  const aparelhos = [doc('dispositivos', 'tokA', { token: 'tokA', uid: 'u1' }), doc('dispositivos', 'tokB', { token: 'tokB', uid: 'u2' })];
  const responder = (p) => {
    chamadas.push({ metodo: p.method, url: p.url, corpo: p.payload ? JSON.parse(p.payload) : null });
    if (p.url.startsWith('https://fcm')) {
      const token = JSON.parse(p.payload).message.token;
      voltas[token] = (voltas[token] || 0) + 1;
      return resp(fcm(token, voltas[token]), 'resposta do fcm');
    }
    if (p.url.endsWith(':runQuery')) {
      const col = JSON.parse(p.payload).structuredQuery.from[0].collectionId;
      const lista = col === 'notificacoes' ? pendentes.map((a) => doc('notificacoes', a.id, a)) : [];
      return resp(200, lista.map((document) => ({ document })));
    }
    if (p.url.includes('/usuarios?')) return resp(200, { documents: usuarios });
    if (p.url.includes('/dispositivos?')) return resp(200, { documents: aparelhos });
    return resp(200, {});
  };
  const ctx = {
    console: { log() {}, warn() {} },
    PROJETO: 'p', BASE: 'https://firestore/base',
    opcoes_: (method, corpo) => ({ method, payload: corpo ? JSON.stringify(corpo) : undefined }),
    converterCampos_: (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.v])),
    lerResposta_: (r) => { if (r.getResponseCode() !== 200) throw new Error('Firestore ' + r.getResponseCode()); return JSON.parse(r.getContentText() || '{}'); },
    UrlFetchApp: {
      fetch: (url, p) => {
        if (url.includes('/notificacoes/ruim?')) throw new Error('aviso com problema');
        return responder({ ...p, url });
      },
      fetchAll: (lista) => lista.map(responder),
    },
    Utilities: { sleep() {}, formatDate: () => '00' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => { if (trava === 'erro') throw new Error('Há muitas operações de LockService contra o mesmo script.'); return true; },
        releaseLock() {},
      }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx);
  return { ctx, chamadas };
}

const patches = (chamadas, id) => chamadas.filter((c) => c.metodo === 'patch' && c.url.includes(`/notificacoes/${id}?`));

test('classifica as respostas do FCM', () => {
  const { ctx } = ambiente();
  assert.equal(ctx.tipoResposta_(200, ''), 'ok');
  assert.equal(ctx.tipoResposta_(404, ''), 'morto');
  assert.equal(ctx.tipoResposta_(400, '{"errorCode":"INVALID_ARGUMENT","message":"The registration token is not a valid FCM registration token"}'), 'morto');
  assert.equal(ctx.tipoResposta_(403, 'SENDER_ID_MISMATCH'), 'morto');
  for (const c of [429, 500, 502, 503, 401]) assert.equal(ctx.tipoResposta_(c, 'erro'), 'temporario');
});

test('instabilidade passageira: tenta de novo e entrega', () => {
  const { ctx } = ambiente({ fcm: (t, volta) => (t === 'tokA' && volta === 1 ? 503 : 200) });
  const r = ctx.mandar_([{ token: 'tokA', titulo: 't', corpo: 'c', url: './', tag: 'x' }, { token: 'tokB', titulo: 't', corpo: 'c', url: './', tag: 'x' }]);
  assert.equal(r.enviados, 2);
  assert.equal(r.temporarias, 0);
});

test('aparelho que não existe mais é apagado e não volta para a fila', () => {
  const { ctx, chamadas } = ambiente({ fcm: (t) => (t === 'tokA' ? 404 : 200) });
  const r = ctx.mandar_([{ token: 'tokA', titulo: 't', corpo: 'c', url: './', tag: 'x' }]);
  assert.equal(r.falhas, 1);
  assert.equal(r.temporarias, 0);
  assert.ok(chamadas.some((c) => c.metodo === 'delete' && c.url.endsWith('/dispositivos/tokA')));
});

test('trava recusada pelo Google não vira erro', () => {
  const { ctx } = ambiente({ trava: 'erro' });
  assert.doesNotThrow(() => ctx.enviarNotificacoes());
});

test('Google fora do ar: o aviso continua pendente, com +1 tentativa', () => {
  const { ctx, chamadas } = ambiente({ fcm: () => 503, pendentes: [{ id: 'a1', titulo: 'Escala', para: { todos: true } }] });
  ctx.enviarNotificacoes();
  const p = patches(chamadas, 'a1');
  assert.equal(p.length, 1);
  assert.equal(p[0].corpo.fields.tentativas.integerValue, '1');
  assert.equal(p[0].corpo.fields.status, undefined); // não marcou como enviada
});

test('depois da última tentativa, o aviso sai da fila', () => {
  const { ctx, chamadas } = ambiente({ fcm: () => 503, pendentes: [{ id: 'a1', titulo: 'Escala', para: { todos: true }, tentativas: 5 }] });
  ctx.enviarNotificacoes();
  const p = patches(chamadas, 'a1');
  assert.equal(p[0].corpo.fields.status.stringValue, 'enviada');
});

test('um aviso com problema não trava os outros', () => {
  const { ctx, chamadas } = ambiente({ pendentes: [{ id: 'ruim', titulo: 'Ruim', para: { todos: true } }, { id: 'bom', titulo: 'Bom', para: { todos: true } }] });
  ctx.enviarNotificacoes();
  const p = patches(chamadas, 'bom');
  assert.equal(p.length, 1);
  assert.equal(p[0].corpo.fields.status.stringValue, 'enviada');
  assert.equal(p[0].corpo.fields.enviados.integerValue, '2');
});
