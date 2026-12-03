// v3.23: voto feito sem internet que não chegou a tempo (votoPendente.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { anotarPendente, tirarPendente, lerPendentes, mesmaDisponibilidade, conferirPendentes } from '../public/js/votoPendente.js';

/** Imita o localStorage do navegador. */
function armazem() {
  const dados = new Map();
  return { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, String(v)), removeItem: (k) => dados.delete(k) };
}

test('votoPendente: anota um por enquete e pessoa, e tira', () => {
  const a = armazem();
  anotarPendente({ enqueteId: 'e1', pubId: 'p1', titulo: 'Semana 1', disponibilidade: { A: ['x'] } }, a);
  anotarPendente({ enqueteId: 'e1', pubId: 'p1', titulo: 'Semana 1', disponibilidade: { A: ['y'] } }, a);
  anotarPendente({ enqueteId: 'e2', pubId: 'p1', titulo: 'Semana 2', disponibilidade: {} }, a);
  assert.equal(lerPendentes(a).length, 2);
  assert.deepEqual(lerPendentes(a).find((p) => p.enqueteId === 'e1').disponibilidade, { A: ['y'] });
  tirarPendente('e1', 'p1', a);
  assert.deepEqual(lerPendentes(a).map((p) => p.enqueteId), ['e2']);
});

test('votoPendente: dado estragado no aparelho não quebra', () => {
  const a = armazem();
  a.setItem('tpmobile.votosPendentes', '{isso não é json');
  assert.deepEqual(lerPendentes(a), []);
});

test('votoPendente: compara marcações sem ligar para a ordem', () => {
  assert.ok(mesmaDisponibilidade({ A: ['1', '2'], B: [] }, { B: [], A: ['2', '1'] }));
  assert.ok(!mesmaDisponibilidade({ A: ['1'] }, { A: ['1', '2'] }));
  assert.ok(!mesmaDisponibilidade({ A: ['1'] }, undefined));
});

test('votoPendente: depois de enviar, devolve só os votos que não chegaram ao servidor', async () => {
  const a = armazem();
  anotarPendente({ enqueteId: 'chegou', pubId: 'p1', titulo: 'Chegou', disponibilidade: { A: ['x'] } }, a);
  anotarPendente({ enqueteId: 'recusado', pubId: 'p1', titulo: 'Fechou antes', disponibilidade: { A: ['x'] } }, a);
  let esperou = false;
  const backend = {
    esperarEnvios: async () => { esperou = true; },
    getVoto: async (enqueteId) => (enqueteId === 'chegou' ? { disponibilidade: { A: ['x'] } } : null),
  };
  const perdidos = await conferirPendentes(backend, a);
  assert.ok(esperou, 'tem de esperar o servidor responder antes de conferir');
  assert.deepEqual(perdidos.map((p) => p.titulo), ['Fechou antes']);
  assert.deepEqual(lerPendentes(a), [], 'depois de conferir, a lista fica vazia (não avisa duas vezes)');
});
