// v3.27: o app (navegador) e os testes usam a MESMA versão do Firebase.
// Antes, o app carregava a 10.14.1 e os testes a 12.x: um problema da versão do app passaria despercebido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Firebase: a versão carregada no navegador é a mesma do pacote usado nos testes', () => {
  const dados = readFileSync(new URL('../public/js/data.js', import.meta.url), 'utf8');
  const doApp = /FIREBASE_VERSAO = '([\d.]+)'/.exec(dados)?.[1];
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const dosTestes = lock.packages?.['node_modules/firebase']?.version;
  assert.ok(doApp, 'não achei FIREBASE_VERSAO em public/js/data.js');
  assert.ok(dosTestes, 'não achei o pacote firebase no package-lock.json');
  assert.equal(doApp, dosTestes, `app usa ${doApp} e os testes ${dosTestes}: atualize FIREBASE_VERSAO em public/js/data.js`);
});
