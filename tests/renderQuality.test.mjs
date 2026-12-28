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
  assert.equal(areaOf({ outdoors: false, floor: 0, x: 90, z: -30 }), 'gym'); assert.equal(areaOf({ outdoors: false, floor: 0, x: 53, z: -58 }), 'in', '수영장은 체육관 색이 아니다'); assert.equal(areaOf({ outdoors: false, floor: 4, x: 90, z: -30 }), 'base'); assert.equal(areaOf({ outdoors: false, floor: 0 }), 'in');
  const g = newGrade('out'); blendGrade(g, 'base', 1 / 60); assert.ok(g.sat < GRADES.out.sat && g.sat > GRADES.base.sat, '한 프레임엔 조금만');
  for (let i = 0; i < 300; i++) blendGrade(g, 'none', 1 / 60); assert.ok(Math.abs(g.sat - 1) < 1e-3 && Math.abs(g.con - 1) < 1e-3);
  for (const k of Object.keys(GRADES)) { const v = GRADES[k]; assert.ok(v.sat > .5 && v.sat <= 1 && v.con >= 1 && v.con < 1.3, k); }
});

test('후처리 연결 (정적): WebGL · WebGPU 둘 다 색보정 · 높음 기본 · 달빛 그림자 · GTAO', async () => {
  const fx = await readFile(new URL('../fx.js', import.meta.url), 'utf8'), wg = await readFile(new URL('../fxWebGPU.js', import.meta.url), 'utf8'), g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(fx, /uniform vec3 uTint/); assert.match(fx, /log2\(\.18\)\) \* uCon/); assert.match(wg, /U\.uTint/); assert.match(wg, /U\.uCon/);
  assert.match(g, /SET\.quality === 'auto' \? autoQ\(\)/); assert.match(g, /const autoQ = \(\) => \(DGPU && !LOW_DGPU \? 'high' : 'mid'\);/, '외장 GPU 는 높음, 보급형 외장(최소 사양급)만 보통'); assert.match(g, /moonLight\.castShadow = true/); assert.match(g, /q === 'high' && DGPU, postOpt/);
  assert.match(g, /fx\.render\(dt, \{ floor: P\.floor/);
});

test('손전등 그림자 완화 · 나무 잎 카드 (정적)', async () => {
  const g = await readFile(new URL('../game.js', import.meta.url), 'utf8'), w = await readFile(new URL('../world.js', import.meta.url), 'utf8'), cg = await readFile(new URL('../campusGrounds2008.js', import.meta.url), 'utf8'), tx = await readFile(new URL('../tex.js', import.meta.url), 'utf8');
  const near = +g.match(/flash\.shadow\.camera\.near = ([.\d]+)/)[1], si = +g.match(/flash\.shadow\.intensity = ([.\d]+)/)[1];
  assert.ok(near >= .4, '코앞 소품(45cm 안)은 그림자 제외'); assert.ok(si > .5 && si < .9, '그림자 속도 손전등 빛 일부는 남김');
  assert.match(g, /flash\.shadow\.normalBias = FLASH_SH\.nb \* k/, '품질별 배율도 같은 기준값');
  assert.match(w, /cards\.instanceColor = crowns\.instanceColor/); assert.match(w, /makeLeafCluster\(\), alphaTest/); assert.match(cg, /o\.userData\.cards\?\.material/);
  const body = tx.slice(tx.indexOf('export const makeLeafCluster'), tx.indexOf('export const makeLocker'));
  assert.doesNotMatch(body, /\b(rnd|rr|pick)\(/, '전역 난수열을 건드리면 월드 배치가 바뀐다');
  const wb = w.slice(w.indexOf('잎 카드:'), w.indexOf("cards.name = 'campusCrownCards'")); assert.doesNotMatch(wb, /\b(rnd|rr|pick)\(/);
});

// 손전등 그림자 거리는 tests/lightBase.test.mjs 가 실제로 불러서 본다 (여기서 글자만 볼 때는 주석 안의 코드도 통과했다)
test('성능 수정 (정적): AO 깊이 재사용 · 달빛 그림자 간헐 갱신 · 셰이더 검사 생략 · ?perfbase 로 되돌림', async () => {
  const g = await readFile(new URL('../game.js', import.meta.url), 'utf8'), fx = await readFile(new URL('../fx.js', import.meta.url), 'utf8');
  assert.match(g, /const PERFBASE = .*perfbase/); assert.match(g, /renderer\.debug\.checkShaderErrors = false/);
  assert.match(g, /moonLight\.shadow\.needsUpdate = true/); assert.match(g, /Math\.round\(P\.x \/ 4\) \* 4/); assert.match(g, /MOON_SH\.k >= \(P4 && qCur !== 'high' && qCur !== 'ultra' \? 12 : 6\)/);
  // AO 는 장면을 다시 그리지 않는다: 새 뼈대는 RT1 깊이 하나만(동작은 postChain.test.mjs), 되돌리기(?nopass7)의 예전 사슬은 그 프레임에 그린 쪽 깊이를 따라간다
  assert.match(fx, /a\.setGBuffer\(RT1\.depthTexture\)/); assert.match(fx, /ao\.setGBuffer\(composer\.readBuffer\.depthTexture\)/); assert.match(fx, /const d = rb\.depthTexture/);
  assert.match(fx, /perfbase/);
});
