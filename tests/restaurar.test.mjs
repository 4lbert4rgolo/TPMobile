import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicarRestauracao, limpar, normalizarBackup, previaRestauracao } from '../public/js/restaurar.js';

const doApp = {
  app: 'TPMobile', geradoEm: '2026-11-29T10:00:00.000Z',
  publicadores: [{ id: 'p1', nome: 'Ana', ativo: true }, { id: 'p2', nome: 'Bia', ativo: true }],
  config: { pontos: ['P1'] },
  costumes: [{ id: 'p1', publicadorId: 'p1', padrao: ['seg|t1'], atualizadoEm: { seconds: 1764400000, nanoseconds: 0 } }],
  enquetes: [{ enquete: { id: 'e1', titulo: 'Semana 1', status: 'publicada', criadoEm: { seconds: 1764400000, nanoseconds: 5 } }, votos: [{ id: 'p1', publicadorId: 'p1', disponibilidade: { P1: ['2026-11-28|t1'] }, atualizadoEm: { seconds: 1, nanoseconds: 0 } }], escala: { id: 'atual', publicada: true, matriz: {} } }],
  usuarios: [{ id: 'u1', nome: 'Albert', papel: 'admin' }, { id: 'u2', nome: 'Caio', papel: 'servo', publicadorId: 'p2' }, { id: 'u9', nome: 'Sumiu', papel: 'votante' }],
};
const doDrive = {
  app: 'TPMobile', tipo: 'backup-automatico', geradoEm: '2026-11-30T06:00:00.000Z',
  colecoes: {
    publicadores: { p1: { nome: 'Ana', ativo: true } },
    config: { geral: { pontos: ['P1', 'P2'] } },
    disponibilidadePadrao: { p1: { publicadorId: 'p1', padrao: ['seg|t1'], atualizadoEm: '2026-11-01T00:00:00Z' } },
    enquetes: { e1: { titulo: 'Semana 1', status: 'publicada', _subcolecoes: {
      votos: { p1: { publicadorId: 'p1', disponibilidade: { P1: ['x'] } } },
      escala: { atual: { publicada: true, matriz: {} } },
      trocas: { 'p1_x': { publicadorId: 'p1', status: 'aberta' } },
    } } },
    usuarios: { u2: { nome: 'Caio', papel: 'votante', email: 'c@x.com' } },
  },
};

test('restaurar: entende o backup do app e o do Drive no mesmo formato', () => {
  const a = normalizarBackup(doApp);
  assert.equal(a.tipo, 'Backup baixado pelo app');
  assert.equal(a.publicadores.length, 2);
  assert.deepEqual(a.costumes, [{ publicadorId: 'p1', padrao: ['seg|t1'] }]);
  assert.equal(a.enquetes[0].enquete.criadoEm, new Date(1764400000 * 1000).toISOString()); // data do Firestore vira texto
  assert.deepEqual(a.enquetes[0].trocas, []);

  const d = normalizarBackup(doDrive);
  assert.equal(d.tipo, 'Backup automático do Google Drive');
  assert.deepEqual(d.publicadores, [{ id: 'p1', nome: 'Ana', ativo: true }]);
  assert.deepEqual(d.config, { pontos: ['P1', 'P2'] });
  assert.equal(d.enquetes[0].enquete.id, 'e1');
  assert.equal('_subcolecoes' in d.enquetes[0].enquete, false);
  assert.equal(d.enquetes[0].votos[0].publicadorId, 'p1');
  assert.deepEqual(d.enquetes[0].escala, { publicada: true, matriz: {} });
  assert.equal(d.enquetes[0].trocas[0].id, 'p1_x');
  assert.equal(d.usuarios[0].id, 'u2');
});

test('restaurar: recusa arquivo que não é backup do TPMobile', () => {
  assert.throws(() => normalizarBackup({}), /não é um backup do TPMobile/);
  assert.throws(() => normalizarBackup({ app: 'Outro' }), /não é um backup do TPMobile/);
  assert.throws(() => normalizarBackup({ app: 'TPMobile' }), /Não reconheci/);
  assert.deepEqual(limpar({ a: [{ seconds: 0, nanoseconds: 0 }], b: 'x' }), { a: ['1970-01-01T00:00:00.000Z'], b: 'x' });
});

test('restaurar: prévia mostra novos, alterados e perfis (nunca o próprio, nunca contas que sumiram)', () => {
  const b = normalizarBackup(doApp);
  const atual = {
    publicadores: [{ id: 'p1', nome: 'Ana', ativo: true }, { id: 'p3', nome: 'Davi' }],
    enquetes: [{ id: 'e1', titulo: 'Semana 1' }],
    usuarios: [{ id: 'u1', nome: 'Albert', papel: 'votante' }, { id: 'u2', nome: 'Caio', papel: 'votante', publicadorId: 'p2' }],
  };
  const pv = previaRestauracao(b, atual, 'u1');
  assert.deepEqual(pv.publicadores, { novos: ['Bia'], alterados: [], iguais: 1 });
  assert.deepEqual(pv.enquetes.existentes, ['Semana 1']);
  assert.equal(pv.enquetes.votos, 1);
  // v3.23: o restaurar nunca aumenta o acesso. Caio é votante hoje e era servo no backup: continua votante.
  assert.deepEqual(pv.usuarios.mudam, []);
  assert.deepEqual(pv.usuarios.naoSobem.map((u) => [u.id, u.hoje, u.backup]), [['u2', 'votante', 'servo']]);
  assert.equal(pv.usuarios.ignorados, 2); // u1 (quem restaura) e u9 (não existe mais)
});

test('restaurar: grava só as partes escolhidas, na ordem, sem apagar nada', async () => {
  const chamadas = [];
  const backend = new Proxy({}, { get: (_, nome) => async (...args) => { chamadas.push([nome, ...args]); } });
  const b = normalizarBackup(doDrive);
  const pv = previaRestauracao(b, { publicadores: [], enquetes: [], usuarios: [{ id: 'u2', papel: 'servo', nome: 'Caio' }] }, 'u1');
  const progresso = [];
  const r = await aplicarRestauracao(backend, b, new Set(['publicadores', 'enquetes', 'usuarios']), pv, (f, t) => progresso.push(`${f}/${t}`));
  const nomes = chamadas.map((c) => c[0]);
  assert.deepEqual(nomes, ['salvarPublicador', 'salvarEnquete', 'salvarVoto', 'salvarEscala', 'salvarTroca', 'atualizarUsuario']);
  assert.ok(!nomes.some((n) => /excluir|apagar|delete/i.test(n)));
  assert.equal(r.gravados, 6);
  assert.equal(progresso.at(-1), '6/6');
  const voto = chamadas.find((c) => c[0] === 'salvarVoto');
  assert.deepEqual(voto.slice(1), ['e1', 'p1', { disponibilidade: { P1: ['x'] } }]);
  const usuario = chamadas.find((c) => c[0] === 'atualizarUsuario');
  assert.deepEqual(usuario.slice(1), ['u2', { papel: 'votante', nome: 'Caio', publicadorId: null }]);
});

test('restaurar (v3.23): nunca aumenta o acesso, mas pode diminuir', async () => {
  const { nivelDoPerfil } = await import('../public/js/restaurar.js');
  assert.ok(nivelDoPerfil('admin') > nivelDoPerfil('servo'));
  assert.ok(nivelDoPerfil('servo') > nivelDoPerfil('votante'));
  assert.ok(nivelDoPerfil('votante') > nivelDoPerfil('removido'));
  const b = normalizarBackup({ app: 'TPMobile', publicadores: [], enquetes: [], usuarios: [
    { id: 'r', nome: 'Removido hoje', papel: 'admin' },
    { id: 'a', nome: 'Admin hoje', papel: 'votante' },
  ] });
  const atual = { publicadores: [], enquetes: [], usuarios: [{ id: 'r', nome: 'Removido hoje', papel: 'removido' }, { id: 'a', nome: 'Admin hoje', papel: 'admin' }] };
  const pv = previaRestauracao(b, atual, 'eu');
  assert.deepEqual(pv.usuarios.mudam.map((u) => [u.id, u.para]), [['a', 'votante']]);
  assert.deepEqual(pv.usuarios.naoSobem.map((u) => u.id), ['r']);
});
