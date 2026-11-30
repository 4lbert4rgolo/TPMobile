import test from 'node:test';
import assert from 'node:assert/strict';
import { novidadesVisiveis, naoLidas, validarNovidade, avisoNovidade, MAX_NO_MURAL } from '../public/js/novidades.js';

const n = (id, criadoISO, ate = null) => ({ id, titulo: id, criadoISO, ate });

test('mural: esconde vencidas, mais novas primeiro, no máximo 5', () => {
  const lista = [n('a', '2026-11-20T10:00:00Z'), n('b', '2026-11-24T10:00:00Z', '2026-11-24'), n('c', '2026-11-22T10:00:00Z', '2026-11-30'), n('d', '2026-11-23T10:00:00Z')];
  assert.deepEqual(novidadesVisiveis(lista, '2026-11-25').map((x) => x.id), ['d', 'c', 'a']);
  assert.deepEqual(novidadesVisiveis(lista, '2026-11-24').map((x) => x.id), ['b', 'd', 'c', 'a'], 'válida até hoje ainda aparece');
  const muitas = Array.from({ length: 8 }, (_, i) => n(`x${i}`, `2026-11-1${i}T00:00:00Z`));
  assert.equal(novidadesVisiveis(muitas, '2026-11-25').length, MAX_NO_MURAL);
});

test('mural: não lidas desde a última visita', () => {
  const v = [n('a', '2026-11-24T10:00:00Z'), n('b', '2026-11-20T10:00:00Z')];
  assert.equal(naoLidas(v, null), 2);
  assert.equal(naoLidas(v, '2026-11-22T00:00:00Z'), 1);
  assert.equal(naoLidas(v, '2026-11-25T00:00:00Z'), 0);
});

test('mural: validação do formulário e aviso no celular', () => {
  assert.equal(validarNovidade({ titulo: ' ', texto: '' }, '2026-11-25'), 'Escreva um título.');
  assert.match(validarNovidade({ titulo: 'x'.repeat(81) }, '2026-11-25'), /até 80/);
  assert.match(validarNovidade({ titulo: 'Ok', texto: 'y'.repeat(601) }, '2026-11-25'), /até 600/);
  assert.match(validarNovidade({ titulo: 'Ok', ate: '2026-11-24' }, '2026-11-25'), /já passou/);
  assert.equal(validarNovidade({ titulo: 'Ok', texto: 'Texto', ate: '2026-11-25' }, '2026-11-25'), '');
  const a = avisoNovidade({ titulo: 'Carrinho suspenso no sábado', texto: 'Por causa da chuva.' });
  assert.deepEqual(a.para, { todos: true });
  assert.equal(a.titulo, '📢 Carrinho suspenso no sábado');
  assert.equal(a.url, '?aba=inicio');
  assert.ok(avisoNovidade({ titulo: 'x'.repeat(100) }).titulo.length <= 80);
});

import { linkPdfValido, medidasReduzidas, FOTO_LADO } from '../public/js/novidades.js';

test('novidade: link do PDF só do Google Drive/Docs', () => {
  assert.ok(linkPdfValido('https://drive.google.com/file/d/abc123/view?usp=sharing'));
  assert.ok(linkPdfValido('https://docs.google.com/document/d/xyz/edit'));
  for (const ruim of ['http://drive.google.com/file/d/a', 'https://drive.google.com.golpe.com/a', 'https://exemplo.com/a.pdf', 'javascript:alert(1)', 'https://drive.google.com/a b']) {
    assert.equal(linkPdfValido(ruim), false, ruim);
  }
  assert.equal(validarNovidade({ titulo: 'Programa', texto: '', ate: null, pdf: '' }, '2026-11-30'), '');
  assert.match(validarNovidade({ titulo: 'Programa', pdf: 'https://exemplo.com/a.pdf' }, '2026-11-30'), /Google Drive/);
});

test('novidade: foto diminui para o lado maior caber em 1280 px', () => {
  assert.deepEqual(medidasReduzidas(4000, 3000), { largura: FOTO_LADO, altura: 960 });
  assert.deepEqual(medidasReduzidas(3000, 4000), { largura: 960, altura: FOTO_LADO });
  assert.deepEqual(medidasReduzidas(800, 600), { largura: 800, altura: 600 }, 'foto pequena não aumenta');
});
