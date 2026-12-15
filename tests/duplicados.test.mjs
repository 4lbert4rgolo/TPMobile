// v3.32: cadastrar um publicador não pode criar registros repetidos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { comMesmoNome } from '../public/js/busca.js';
import { comBotaoTravado, novoIdRegistro } from '../public/js/nucleo.js';

const botaoFalso = () => ({ disabled: false, textContent: 'Salvar' });

test('vários toques em Salvar gravam uma vez só', async () => {
  const botao = botaoFalso();
  let gravacoes = 0;
  const salvar = () => comBotaoTravado(botao, 'Salvando…', async () => {
    gravacoes += 1;
    await new Promise((r) => setTimeout(r, 20));
  });
  const toques = [salvar(), salvar(), salvar()];
  assert.equal(botao.textContent, 'Salvando…');
  await Promise.all(toques);
  assert.equal(gravacoes, 1);
  assert.deepEqual(botao, botaoFalso(), 'o botão volta ao normal no fim');
});

test('o botão destrava mesmo quando a gravação dá erro', async () => {
  const botao = botaoFalso();
  await assert.rejects(comBotaoTravado(botao, 'Salvando…', async () => { throw new Error('rede'); }));
  assert.equal(botao.disabled, false);
});

test('nome repetido: ignora acento, maiúscula e espaço, e não conta o próprio registro', () => {
  const lista = [{ id: 'a', nome: 'Márcia Conceição' }];
  assert.equal(comMesmoNome(lista, ' marcia  conceicao ', 'b')?.id, 'a');
  assert.equal(comMesmoNome(lista, 'Márcia Conceição', 'a'), null);
  assert.equal(comMesmoNome(lista, 'Márcia', 'b'), null);
});

test('cada cadastro novo recebe um número diferente', () => {
  assert.notEqual(novoIdRegistro(), novoIdRegistro());
});
