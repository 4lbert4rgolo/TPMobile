// v3.26: tema claro / escuro / automático.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEMAS, proximoTema, rotuloTema } from '../public/js/nucleo.js';

test('tema: troca na ordem claro -> escuro -> automático -> claro', () => {
  assert.deepEqual(TEMAS, ['claro', 'escuro', 'auto']);
  assert.equal(proximoTema('claro'), 'escuro');
  assert.equal(proximoTema('escuro'), 'auto');
  assert.equal(proximoTema('auto'), 'claro');
  assert.equal(proximoTema('qualquer coisa'), 'claro');
  assert.match(rotuloTema('escuro'), /escuro/);
  assert.match(rotuloTema('auto'), /automático/);
});

test('tema: o script do tema carrega no <head>, antes do CSS, e está no service worker', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.ok(head.includes('js/tema-inicio.js'), 'tema-inicio.js precisa estar no <head>');
  assert.ok(head.indexOf('js/tema-inicio.js') < head.indexOf('css/tailwind.css'), 'antes do CSS, para não piscar');
  assert.ok(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8').includes("'js/tema-inicio.js'"));
});

test('tema escuro: cada cor do Tailwind usada no app tem a versão escura no app.css', () => {
  const tailwind = readFileSync(new URL('../public/css/tailwind.css', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../public/css/app.css', import.meta.url), 'utf8');
  // fundos e textos claros que ficariam ruins no escuro (as cores fortes, como bg-blue-600, valem nos dois temas)
  const claras = [...new Set(tailwind.match(/\.(bg-(white|slate-(50|100|200)|blue-(50|100)|amber-(50|100)|green-(50|100)|red-(50|100))|text-(slate|blue|amber|green|red)-\d+)(?=[{,:])/g) || [])]
    .filter((c) => c !== '.text-blue-100');
  const faltam = claras.filter((c) => !app.includes(`html.tema-escuro ${c} `) && !app.includes(`html.tema-escuro ${c},`));
  assert.deepEqual(faltam, [], `sem versão escura: ${faltam.join(', ')}`);
});
