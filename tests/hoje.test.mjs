import test from 'node:test';
import assert from 'node:assert/strict';
import { horariosDoDia, isoLocal, linkWhats } from '../public/js/hoje.js';

const enquete = { id: 'e1', status: 'publicada', turnos: ['06:00 às 08:00', '08:00 às 10:00', '10:00 às 12:00'], dias: [{ data: '2026-11-30' }], bloqueios: [] };
const escala = {
  publicada: true,
  matriz: {
    'Bairro Novo': { '2026-11-30': {
      '06:00 às 08:00': { tipo: 'equipe', pessoas: [{ id: 'a', nome: 'Ana' }, { id: 'b', nome: 'Bia' }] },
      '08:00 às 10:00': { tipo: 'equipe', pessoas: [{ id: 'c', nome: 'Caio' }, { id: 'd', nome: 'Davi' }] },
      '10:00 às 12:00': { tipo: 'vazio' },
    } },
    'Atacadão': { '2026-11-30': { '06:00 às 08:00': { tipo: 'bloqueio', nota: 'Feriado' }, '08:00 às 10:00': { tipo: 'vazio' }, '10:00 às 12:00': { tipo: 'equipe', pessoas: [{ id: 'e', nome: 'Eva' }, { id: 'f', nome: 'Fê' }] } } },
  },
};
const escalas = new Map([['e1', escala]]);

test('hoje: agora, próximo e os que passaram, por ponto e na ordem da configuração', () => {
  const r = horariosDoDia({ enquetes: [enquete], escalas, data: '2026-11-30', agora: new Date(2026, 10, 30, 8, 30), ordemPontos: ['Bairro Novo', 'Atacadão'] });
  assert.deepEqual(r.map((p) => p.ponto), ['Bairro Novo', 'Atacadão']);
  assert.deepEqual(r[0].horarios.map((h) => h.situacao), ['passou', 'agora', 'depois']); // o último é vazio: não é "próximo"
  assert.deepEqual(r[0].horarios[1].pessoas.map((p) => p.nome), ['Caio', 'Davi']);
  assert.equal(r[0].horarios[2].tipo, 'vazio');
  assert.deepEqual(r[1].horarios.map((h) => [h.tipo, h.situacao]), [['bloqueio', 'passou'], ['vazio', 'agora'], ['equipe', 'proximo']]);
  // "Próximo" pula horário vazio: no Bairro Novo, depois das 8h-10h só sobra um vazio, então não há "próximo".
  const r2 = horariosDoDia({ enquetes: [enquete], escalas, data: '2026-11-30', agora: new Date(2026, 10, 30, 7, 0), ordemPontos: ['Bairro Novo', 'Atacadão'] });
  assert.deepEqual(r2[0].horarios.map((h) => h.situacao), ['agora', 'proximo', 'depois']);
  assert.equal(r[1].horarios[0].nota, 'Feriado');
});

test('hoje: amanhã fica tudo "depois"; escala não publicada não aparece', () => {
  const amanha = horariosDoDia({ enquetes: [enquete], escalas, data: '2026-11-30', agora: new Date(2026, 10, 29, 20, 0) });
  assert.ok(amanha.every((p) => p.horarios.every((h) => h.situacao === 'depois')));
  const rascunho = horariosDoDia({ enquetes: [{ ...enquete, status: 'fechada' }], escalas, data: '2026-11-30' });
  assert.deepEqual(rascunho, []);
  const naoPublicada = horariosDoDia({ enquetes: [enquete], escalas: new Map([['e1', { ...escala, publicada: false }]]), data: '2026-11-30' });
  assert.deepEqual(naoPublicada, []);
  assert.deepEqual(horariosDoDia({ enquetes: [enquete], escalas, data: '2026-12-01' }), []);
});

test('hoje: data local e link do WhatsApp', () => {
  assert.equal(isoLocal(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(linkWhats('(11) 98888-7777'), 'https://wa.me/5511988887777');
  assert.equal(linkWhats('5511988887777'), 'https://wa.me/5511988887777');
  assert.equal(linkWhats(''), null);
  assert.equal(linkWhats('123'), null);
});
