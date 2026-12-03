// v3.25: código pessoal (codigo.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALFABETO, TAMANHO_CODIGO, gerarCodigo, formatarCodigo, lerEntrada, mensagemDoAcesso } from '../public/js/codigo.js';

test('código: alfabeto sem caracteres que se confundem', () => {
  for (const ch of '01OIL') assert.ok(!ALFABETO.includes(ch), `não deveria ter ${ch}`);
  assert.equal(ALFABETO.length, 31);
  assert.equal(new Set(ALFABETO).size, 31);
});

test('código: gera 8 caracteres do alfabeto, diferentes entre si', () => {
  const vistos = new Set();
  for (let i = 0; i < 500; i++) {
    const c = gerarCodigo();
    assert.equal(c.length, TAMANHO_CODIGO);
    for (const ch of c) assert.ok(ALFABETO.includes(ch));
    vistos.add(c);
  }
  assert.equal(vistos.size, 500);
});

test('código: descarta bytes >= 248 (sem preferência por nenhum símbolo)', () => {
  // 255 e 248 são descartados; 0 vira o primeiro símbolo, 31 também (31 % 31 = 0), 30 o último.
  const bytes = [255, 248, 0, 31, 30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  assert.equal(gerarCodigo(() => bytes), '22Z34567');
});

test('código: formata com traço no meio', () => {
  assert.equal(formatarCodigo('ABCD2345'), 'ABCD-2345');
  assert.equal(formatarCodigo(''), '');
});

test('código: entende código digitado de vários jeitos, e o link colado', () => {
  assert.deepEqual(lerEntrada('abcd-2345'), { tipo: 'codigo', valor: 'ABCD2345' });
  assert.deepEqual(lerEntrada(' ABCD 2345 '), { tipo: 'codigo', valor: 'ABCD2345' });
  const token = 'a'.repeat(16) + 'B'.repeat(16);
  assert.deepEqual(lerEntrada(`https://tpmobile-81727.web.app/#convite-${token}`), { tipo: 'token', valor: token.toLowerCase() });
  assert.equal(lerEntrada('ABCD-234'), null, 'curto demais');
  assert.equal(lerEntrada('ABCD-2340'), null, 'tem 0, que não existe no alfabeto');
  assert.equal(lerEntrada(''), null);
});

test('código: a mensagem do WhatsApp leva o link e o código formatado', () => {
  const m = mensagemDoAcesso({ nome: 'Jean', url: 'https://x/#convite-abc', codigo: 'ABCD2345' });
  assert.match(m, /Olá, Jean!/);
  assert.match(m, /https:\/\/x\/#convite-abc/);
  assert.match(m, /\*ABCD-2345\*/);
  const servo = mensagemDoAcesso({ nome: 'Adilton', url: 'u', codigo: 'ABCD2345', papel: 'servo', rotuloPerfil: 'Servo Ministerial' });
  assert.match(servo, /como Servo Ministerial/);
  assert.doesNotMatch(mensagemDoAcesso({ nome: 'X', url: 'u' }), /código/, 'sem código, não fala em código');
});
