// 렌더 품질 (높음 기본): 외장 GPU 판별 → WebGL 경로 · 구역별 색보정 · 두 후처리 경로에 같은 보정이 들어갔는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isDiscreteGPU, preferWebGL } from '../engine.js';
import { GRADES, areaOf, blendGrade, newGrade } from '../colorGrade.js';

test('외장 GPU 판별: GTX 1650 · Radeon RX 는 외장, UHD · Vega 내장 · SwiftShader 는 아니다', () => {
  assert.equal(isDiscreteGPU('ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 with Max-Q Design (0x00001F91) Direct3D11 vs_5_0 ps_5_0, D3D11)'), true);
  assert.equal(isDiscreteGPU('ANGLE (AMD, AMD Radeon RX 6600 Direct3D11)'), true);
  assert.equal(isDiscreteGPU('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11)'), false);
  assert.equal(isDiscreteGPU('ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11)'), false);
  assert.equal(isDiscreteGPU('Google SwiftShader'), false); assert.equal(isDiscreteGPU(''), false);
  assert.equal(preferWebGL('NVIDIA GeForce RTX 3060'), true);
});

test('구역별 색보정: 구역 판정 · 서서히 섞임 · 끄면 중립', () => {
  assert.equal(areaOf({ outdoors: true, floor: 0 }), 'out'); assert.equal(areaOf({ outdoors: false, floor: 4 }), 'base');
  assert.equal(areaOf({ outdoors: false, floor: 5 }), 'gym'); assert.equal(areaOf({ outdoors: false, floor: 0 }), 'in');
  const g = newGrade('out'); blendGrade(g, 'base', 1 / 60); assert.ok(g.sat < GRADES.out.sat && g.sat > GRADES.base.sat, '한 프레임엔 조금만');
  for (let i = 0; i < 300; i++) blendGrade(g, 'none', 1 / 60); assert.ok(Math.abs(g.sat - 1) < 1e-3 && Math.abs(g.con - 1) < 1e-3);
  for (const k of Object.keys(GRADES)) { const v = GRADES[k]; assert.ok(v.sat > .5 && v.sat <= 1 && v.con >= 1 && v.con < 1.3, k); }
});

test('후처리 연결 (정적): WebGL · WebGPU 둘 다 색보정 · 높음 기본 · 달빛 그림자 · GTAO', async () => {
  const fx = await readFile(new URL('../fx.js', import.meta.url), 'utf8'), wg = await readFile(new URL('../fxWebGPU.js', import.meta.url), 'utf8'), g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(fx, /uniform vec3 uTint/); assert.match(fx, /log2\(\.18\)\) \* uCon/); assert.match(wg, /U\.uTint/); assert.match(wg, /U\.uCon/);
  assert.match(g, /SET\.quality === 'auto' \? \(DGPU \? 'high' : 'mid'\)/); assert.match(g, /moonLight\.castShadow = true/); assert.match(g, /q === 'high' && DGPU && !IGPU/);
  assert.match(g, /fx\.render\(dt, \{ floor: P\.floor/);
});
