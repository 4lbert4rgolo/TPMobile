import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { VIDEOS, videosDoPerfil, enderecoVideo } from '../public/js/videos.js';

test('vídeos: cada perfil vê só os seus', () => {
  assert.deepEqual(videosDoPerfil('votante').map((v) => v.id), ['como-votar']);
  assert.deepEqual(videosDoPerfil(undefined).map((v) => v.id), ['como-votar'], 'antes de entrar: só o Como votar');
  assert.equal(videosDoPerfil('servo').length, 5, 'servo: sem o vídeo de cadastros');
  assert.ok(!videosDoPerfil('servo').some((v) => v.para === 'admin'));
  assert.equal(videosDoPerfil('admin').length, 6);
});

test('vídeos: arquivo e capa existem para cada vídeo', () => {
  for (const v of VIDEOS) {
    assert.ok(existsSync(`public/${enderecoVideo(v.id)}`), `falta ${v.id}.mp4`);
    assert.ok(existsSync(`public/videos/${v.id}.jpg`), `falta ${v.id}.jpg`);
  }
});
