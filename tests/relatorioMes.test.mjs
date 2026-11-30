import test from 'node:test';
import assert from 'node:assert/strict';
import { mesesDisponiveis, nomeDoMes, planilhaDoRelatorio, relatorioDoMes } from '../public/js/relatorioMes.js';

const eq = (pessoas) => ({ tipo: 'equipe', pessoas });
const A = { id: 'a', nome: 'Ana' }, B = { id: 'b', nome: 'Bia' }, C = { id: 'c', nome: 'Caio' };
const enquetes = [
  { id: 'e1', status: 'publicada' },
  { id: 'e2', status: 'publicada' },
  { id: 'e3', status: 'fechada' }, // rascunho: não conta
];
const escalas = new Map([
  ['e1', { publicada: true, matriz: { P1: { '2026-11-28': { t1: eq([A, B]), t2: eq([A, C]) }, '2026-12-01': { t1: eq([B, C]) } }, P2: { '2026-11-29': { t1: eq([A, B]), t2: { tipo: 'vazio' } } } } }],
  ['e2', { publicada: true, matriz: { P1: { '2026-10-30': { t1: eq([C, A]) } } } }],
  ['e3', { publicada: false, matriz: { P1: { '2026-11-30': { t1: eq([C, A]) } } } }],
]);
const votos = new Map([['e1', [
  { publicadorId: 'd', disponibilidade: { P1: ['2026-11-28|t1', '2026-11-28|t2'], P2: ['2026-11-28|t1'] } },
  { publicadorId: 'a', disponibilidade: { P1: ['2026-11-28|t1', '2026-12-01|t1'] } },
]]]);
const publicadores = [
  { id: 'a', nome: 'Ana' }, { id: 'b', nome: 'Bia' }, { id: 'c', nome: 'Caio' },
  { id: 'd', nome: 'Davi' }, { id: 'e', nome: 'Eli' }, { id: 'x', nome: 'Xavier', ativo: false },
];

test('relatório: conta só escalas publicadas e só o mês pedido', () => {
  const r = relatorioDoMes({ enquetes, escalas, votos, publicadores, mes: '2026-11' });
  const por = Object.fromEntries(r.linhas.map((l) => [l.id, l]));
  assert.equal(por.a.vezes, 3); // 28 (t1, t2) e 29
  assert.equal(por.a.dias, 2);
  assert.deepEqual(por.a.porPonto, { P1: 2, P2: 1 });
  assert.equal(por.a.ultima, '2026-11-29');
  assert.equal(por.b.vezes, 2); // dezembro não conta
  assert.equal(por.c.vezes, 1); // outubro e rascunho não contam
  assert.deepEqual(r.pontos, ['P1', 'P2']);
  assert.equal(r.linhas[0].id, 'a'); // mais vezes primeiro
  assert.equal(r.resumo.horariosComEquipe, 3);
  assert.equal(r.resumo.participaram, 3);
  assert.equal(r.resumo.media, 2);
});

test('relatório: quem marcou e não foi escalado, quem não participou; inativos ficam de fora se não participaram', () => {
  const r = relatorioDoMes({ enquetes, escalas, votos, publicadores, mes: '2026-11' });
  const por = Object.fromEntries(r.linhas.map((l) => [l.id, l]));
  assert.equal(por.d.marcou, 2); // 28|t1 em dois pontos conta uma vez
  assert.equal(por.a.marcou, 1); // só o horário de novembro
  assert.deepEqual(r.resumo.marcaramSemEscala, ['Davi']);
  assert.deepEqual(r.resumo.semParticipar, ['Eli']);
  assert.equal(por.x, undefined);
});

test('relatório: meses disponíveis, nome do mês e planilha', () => {
  assert.deepEqual(mesesDisponiveis(enquetes, escalas), ['2026-12', '2026-11', '2026-10']);
  assert.equal(nomeDoMes('2026-11'), 'novembro de 2026');
  const r = relatorioDoMes({ enquetes, escalas, votos, publicadores, mes: '2026-11' });
  const p = planilhaDoRelatorio(r, '2026-11', new Date(2026, 10, 30));
  assert.equal(p.linhas[0][0], 'Participação no carrinho — novembro de 2026');
  assert.deepEqual(p.linhas[3], ['Publicador', 'Vezes escalado', 'Dias diferentes', 'P1', 'P2', 'Horários que marcou', 'Última vez']);
  assert.deepEqual(p.linhas[4].slice(0, 5), ['Ana', 3, 2, 2, 1]);
  assert.equal(p.linhas.length, p.estilos.length);
  assert.ok(p.linhas.every((l) => l.length === 7));
});
