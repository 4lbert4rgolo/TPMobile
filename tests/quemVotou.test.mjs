import test from 'node:test';
import assert from 'node:assert/strict';
import { quemVotouPorHorario, enquetesVisiveis } from '../public/js/quemVotou.js';

const enquete = {
  id: 'e1', status: 'aberta', pontos: ['Bairro Novo', 'Atacadão'],
  turnos: ['08:00 às 10:00', '10:00 às 12:00'],
  dias: [{ data: '2026-12-21' }, { data: '2026-12-22', ativo: false, motivo: 'Assembleia' }, { data: '2026-12-23' }],
  bloqueios: [{ data: '2026-12-23', turno: '10:00 às 12:00', ponto: 'Atacadão', motivo: 'Feriado' }],
};
const votos = [
  { publicadorId: 'p2', nome: 'Bia', disponibilidade: { 'Bairro Novo': ['2026-12-21|08:00 às 10:00', '2026-12-21|08:00 às 10:00'], Atacadão: ['2026-12-23|10:00 às 12:00'] } },
  { publicadorId: 'p1', nome: 'Ana', disponibilidade: { 'Bairro Novo': ['2026-12-21|08:00 às 10:00', '2026-12-23|10:00 às 12:00'], 'Ponto antigo': ['2026-12-21|08:00 às 10:00'] } },
  { publicadorId: 'p3', disponibilidade: { Atacadão: ['2026-12-21|10:00 às 12:00'] } },
];

test('quem votou: agrupa por ponto, dia ativo e horário, com nomes em ordem e sem repetir', () => {
  const r = quemVotouPorHorario(enquete, votos, (id) => (id === 'p3' ? 'Caio' : ''));
  assert.deepEqual(r.map((g) => g.ponto), ['Bairro Novo', 'Atacadão']);
  assert.deepEqual(r[0].dias.map((d) => d.data), ['2026-12-21', '2026-12-23'], 'dia desativado fica de fora');
  assert.deepEqual(r[0].dias[0].horarios[0].pessoas.map((p) => p.nome), ['Ana', 'Bia']);
  assert.deepEqual(r[0].dias[0].horarios[1].pessoas, []);
  assert.deepEqual(r[0].dias[1].horarios[1].pessoas.map((p) => p.id), ['p1']);
  assert.deepEqual(r[1].dias[0].horarios[1].pessoas.map((p) => p.nome), ['Caio'], 'sem nome no voto: usa o cadastro');
});

test('quem votou: horário bloqueado mostra o motivo e ninguém', () => {
  const r = quemVotouPorHorario(enquete, votos);
  const h = r[1].dias[1].horarios[1];
  assert.equal(h.bloqueio, 'Feriado');
  assert.deepEqual(h.pessoas, []);
  assert.equal(r[0].dias[1].horarios[1].bloqueio, null, 'bloqueio só no Atacadão');
});

test('quem votou: sem votos ou sem enquete não quebra', () => {
  assert.deepEqual(quemVotouPorHorario(null, null), []);
  assert.ok(quemVotouPorHorario(enquete, []).every((g) => g.dias.every((d) => d.horarios.every((h) => !h.pessoas.length))));
});

test('quem votou: rascunho e arquivada não aparecem (a arquivada aparece se for a escolhida)', () => {
  const lista = [{ id: 'r', status: 'rascunho' }, { id: 'a', status: 'aberta' }, { id: 'x', status: 'publicada', arquivada: true }, { id: 'f', status: 'fechada' }];
  assert.deepEqual(enquetesVisiveis(lista).map((e) => e.id), ['a', 'f']);
  assert.deepEqual(enquetesVisiveis(lista, 'x').map((e) => e.id), ['a', 'x', 'f']);
});
