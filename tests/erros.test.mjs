// v3.29: registro de erros (erros.js e telaErros.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { montarErro, deveRegistrar, LIMITE_POR_SESSAO, ehErroDeScriptExterno } from '../public/js/erros.js';
import { resumoNavegador } from '../public/js/telaErros.js';
import { GRUPOS, ICONES } from '../public/js/menu.js';

test('erros: monta o registro com código, mensagem e tamanhos que as regras aceitam', () => {
  const e = new Error('x'.repeat(800));
  e.code = 'permission-denied';
  const r = montarErro({ erro: e, origem: 'acao', tela: 'votar', versao: 'tpmobile-abc', navegador: 'UA', perfil: { nome: 'Jean' }, uid: 'u1' });
  assert.ok(r.mensagem.startsWith('[permission-denied] xxx'));
  assert.equal(r.mensagem.length, 500);
  assert.ok(r.pilha.length <= 3000);
  assert.deepEqual([r.origem, r.tela, r.versao, r.uid, r.nome], ['acao', 'votar', 'tpmobile-abc', 'u1', 'Jean']);
  assert.deepEqual(Object.keys(r).sort(), ['mensagem', 'navegador', 'nome', 'origem', 'pilha', 'tela', 'uid', 'versao'].sort(), 'mesmos campos das regras (mais criadoEm, que o data.js põe)');
  assert.equal(montarErro({ erro: 'texto solto' }).mensagem, 'texto solto');
  assert.equal(montarErro({ erro: null }).mensagem, 'Erro sem mensagem');
});

test('erros: não registra falta de internet, extensão do navegador nem repetido; respeita o limite da sessão', () => {
  const vistos = new Set();
  const r = (mensagem, origem = 'erro', pilha = '') => ({ mensagem, origem, pilha });
  assert.equal(deveRegistrar(r('Falhou ao salvar'), vistos, { online: false }), false, 'sem internet');
  assert.equal(deveRegistrar(r('TypeError: Failed to fetch'), vistos), false);
  assert.equal(deveRegistrar(r('[unavailable] the client is offline'), vistos), false);
  assert.equal(deveRegistrar(r('x', 'erro', 'at chrome-extension://abc/x.js'), vistos), false);
  assert.equal(deveRegistrar(r('ResizeObserver loop limit exceeded'), vistos), false);
  assert.equal(deveRegistrar(r('Cannot read properties of undefined'), vistos), true);
  assert.equal(deveRegistrar(r('Cannot read properties of undefined'), vistos), false, 'repetido');
  for (let i = 0; i < 50; i++) deveRegistrar(r(`erro ${i}`), vistos);
  assert.equal(vistos.size, LIMITE_POR_SESSAO);
});

test('erros: resumo do navegador e item do menu de administração', () => {
  assert.equal(resumoNavegador('Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/120 Mobile Safari/537'), 'Chrome no Android');
  assert.equal(resumoNavegador('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1'), 'Safari no iPhone');
  assert.equal(resumoNavegador('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537 Edg/120'), 'Edge no Windows');
  assert.equal(resumoNavegador(''), 'navegador no aparelho');
  assert.ok(GRUPOS.find(([t]) => t === 'Administração')[1].includes('erros'));
  assert.ok(ICONES.erros);
});

test('"Script error." sem detalhes (script de outro site, ex.: reCAPTCHA) é ignorado', () => {
  assert.equal(ehErroDeScriptExterno('Script error.', '', ''), true);
  assert.equal(ehErroDeScriptExterno('Script error', '', ''), true);
  assert.equal(ehErroDeScriptExterno('Script error.', 'https://tpmobile-81727.web.app/js/app.js', ''), false, 'com arquivo: é do app');
  assert.equal(ehErroDeScriptExterno('TypeError: x is undefined', '', ''), false);
});
