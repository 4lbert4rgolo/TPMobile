// v3.37: perguntar a quem marcou o horário se pode ir no lugar de quem pediu troca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { respostaDe, naoPerguntados, ordenarPorResposta, convitesPara, mensagemConvite } from '../public/js/trocas.js';
import { avisoConviteTroca, avisoRespostaTroca, avisoConviteEncerrado, idAvisoResposta } from '../public/js/notificacoes.js';

const troca = {
  id: 'a_2026-12-21_0_0', publicadorId: 'a', nome: 'Ana Souza', ponto: 'Bairro Novo', data: '2026-12-21', turno: '08:00 às 10:00',
  status: 'aberta', criadoEm: '2026-12-17T10:00:00.000Z',
  convidados: ['b', 'c', 'd'], respostas: { b: 'nao', d: 'sim' },
};
const subs = [{ id: 'b', nome: 'Bia' }, { id: 'c', nome: 'Cida' }, { id: 'd', nome: 'Dora' }, { id: 'e', nome: 'Eva' }];

test('respostaDe: sim, nao, aguardando ou não perguntado', () => {
  assert.equal(respostaDe(troca, 'd'), 'sim');
  assert.equal(respostaDe(troca, 'b'), 'nao');
  assert.equal(respostaDe(troca, 'c'), 'aguardando');
  assert.equal(respostaDe(troca, 'e'), null);
  assert.equal(respostaDe({ respostas: { x: 'talvez' } }, 'x'), null); // resposta inválida é ignorada
  assert.equal(respostaDe({}, 'x'), null);
});

test('naoPerguntados: só quem ainda não recebeu a pergunta', () => {
  assert.deepEqual(naoPerguntados(troca, subs).map((s) => s.id), ['e']);
  assert.deepEqual(naoPerguntados({}, subs).map((s) => s.id), ['b', 'c', 'd', 'e']);
});

test('ordenarPorResposta: quem pode ir primeiro, quem não pode por último, o resto na ordem original', () => {
  const r = ordenarPorResposta(troca, subs);
  assert.deepEqual(r.map((s) => s.id), ['d', 'c', 'e', 'b']);
  assert.deepEqual(r.map((s) => s.resposta), ['sim', 'aguardando', null, 'nao']);
});

test('convitesPara: só pedidos abertos de outra pessoa em que fui perguntado', () => {
  const lista = [troca, { ...troca, id: 'x', status: 'resolvida' }, { ...troca, id: 'y', publicadorId: 'c' }, { ...troca, id: 'z', convidados: [] }];
  assert.deepEqual(convitesPara(lista, 'c').map((t) => t.id), [troca.id]);
  assert.deepEqual(convitesPara(lista, 'e'), []);
});

test('mensagemConvite: texto para o WhatsApp', () => {
  const m = mensagemConvite({ nome: 'Cida Lima' }, troca, 'seg 21/12, 08:00 às 10:00 – Bairro Novo');
  assert.match(m, /^Olá, Cida!/);
  assert.match(m, /Ana Souza não vai poder ir/);
  assert.match(m, /Minha escala/);
});

test('avisos da pergunta: convite, resposta e encerramento', () => {
  const c = avisoConviteTroca(troca, ['c', 'e', 'c']);
  assert.equal(c.tipo, 'troca-convite');
  assert.deepEqual(c.para, { publicadores: ['c', 'e'] });
  assert.equal(c.url, '?aba=minha');
  assert.equal(avisoConviteTroca(troca, []), null);

  const r = avisoRespostaTroca(troca, { id: 'd', nome: 'Dora' }, 'enq1');
  assert.equal(r.id, `resposta~enq1~${troca.id}~d`);
  assert.equal(r.id, idAvisoResposta('enq1', troca, 'd'));
  assert.equal(r.tipo, 'troca-resposta');
  assert.deepEqual(r.para, { organizadores: true });
  assert.ok(!('porPublicador' in r));
  assert.match(r.corpo, /Dora pode ir no lugar de Ana Souza/);

  const f = avisoConviteEncerrado(troca, { id: 'd', nome: 'Dora' }, ['d', 'c']);
  assert.deepEqual(f.para, { publicadores: ['c'] }); // quem foi escolhido não recebe o "não precisa ir"
  assert.equal(avisoConviteEncerrado(troca, { id: 'd', nome: 'Dora' }, ['d']), null);
});
