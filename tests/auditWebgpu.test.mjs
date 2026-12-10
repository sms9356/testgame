import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const g = await readFile(new URL('../game.js', import.meta.url), 'utf8');

test('귀신 재질: WebGPU 에서는 GLSL ShaderMaterial 대신 기본 재질을 쓰고 uVis 가 불투명도로 이어진다', () => {
  const f = g.slice(g.indexOf('function makeGhostMaterial('), g.indexOf('return new THREE.ShaderMaterial', g.indexOf('function makeGhostMaterial(')));
  assert.match(f, /if \(ENGINE\.webgpu\) \{ const m = new THREE\.MeshBasicMaterial\(/);
  assert.match(f, /set value\(v\) \{ m\.opacity =/);
  for (const k of ['uT', 'uVis', 'uHaze', 'uBreath', 'uRim']) assert.ok(f.includes(k + ':'), k);
});

test('game.js 의 다른 ShaderMaterial 도 WebGPU 분기 없이 쓰이지 않는다 (새로 생기면 이 목록을 갱신)', () => {
  const n = (g.match(/new THREE\.ShaderMaterial\(/g) || []).length;
  assert.ok(n <= 2, 'ShaderMaterial 사용 ' + n + '곳 — WebGPU 대체 재질을 함께 만들 것');
});
