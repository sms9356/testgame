import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 손전등 무늬 (v559): 벽에 60cm 안으로 다가서면 three 가 무늬(쿠키)를 빼서 빛의 절반이 잘린 새하얀 판이 되던 것
const THREE = await import('../vendor/three.module.js');
const G = (await readFile(new URL('../game.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
test('손전등 무늬 보정이 지금 three 의 셰이더에 실제로 들어간다', () => {
  const i = G.indexOf("{ const a = 'inSpotLightMap = all("), j = G.indexOf('\n', G.indexOf('보정을 건너뜀', i)); assert.ok(i > 0 && j > i);
  const T = { ShaderChunk: { ...THREE.ShaderChunk } }, warned = [], w = console.warn; console.warn = m => warned.push(m); try { new Function('THREE', G.slice(i, j))(T); } finally { console.warn = w; }
  assert.deepEqual(warned, []); const c = T.ShaderChunk.lights_fragment_begin;
  assert.ok(c.includes('abs( spotLightCoord.xy * 2. - 1. ), vec2( 1.0 )'), '거리(z)는 보지 않는다'); assert.ok(c.includes('directLight.color * spotColor.rgb : vec3( 0.0 )'), '틀 밖은 빛이 없다'); assert.ok(!c.includes('abs( spotLightCoord * 2. - 1. ), vec3( 1.0 )'));
  assert.ok(i < G.indexOf('const fx = ENGINE.webgpu ? await createFXWebGPU'), '셰이더를 만들기 전에 고친다');
});
test('무늬 가장자리는 검정 · 코앞 45cm 물건은 그림자를 드리우지 않는다', () => { assert.match(G, /v \*= r < \.98 \? 1 : 0;/); assert.match(G, /flash\.shadow\.camera\.near = \.45;/); });
