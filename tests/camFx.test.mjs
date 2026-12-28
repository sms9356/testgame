import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shakeAt, boltAt, photoAt, noise, BOLT_SEC } from '../camFx.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('흔들림: 끄거나 움직임 줄이기면 0 · 프레임 수가 달라도 세기가 같다 · 튀지 않고 이어진다', () => {
  for (const [on, still] of [[false, false], [true, true], [false, true]]) assert.deepEqual(shakeAt(3.3, 1, on, still), { yaw: 0, pitch: 0, roll: 0 });
  assert.deepEqual(shakeAt(1, 0, true, false), { yaw: 0, pitch: 0, roll: 0 });
  const peak = fps => { let m = 0; for (let i = 0; i < 20 * fps; i++) m = Math.max(m, Math.abs(shakeAt(i / fps, 1, true, false).yaw)); return m; }, a = [30, 60, 144].map(peak);
  assert.ok(Math.max(...a) / Math.min(...a) < 1.15, a.join()); assert.ok(a[1] > .006 && a[1] <= .018, 'yaw ' + a[1]);
  let step = 0; for (let t = 0; t < 20; t += 1 / 144) step = Math.max(step, Math.abs(noise((t + 1 / 144) * 13) - noise(t * 13))); assert.ok(step < .45, '한 프레임 튐 ' + step);
});

test('번개: 0~1 · 끝나면 0 · 1초에 세 번 넘게 번쩍이지 않는다 · 번쩍임 줄이기는 한 번만 은은하게', () => {
  const run = soft => { const v = []; for (let t = 0; t < 2; t += 1 / 120) v.push(boltAt(t, soft)); let peaks = 0; for (let i = 1; i < v.length - 1; i++) if (v[i] > v[i - 1] && v[i] >= v[i + 1] && v[i] > .05) peaks++; return { v, peaks, max: Math.max(...v) }; };
  const a = run(false), b = run(true); assert.ok(a.peaks >= 1 && a.peaks <= 3, '번쩍 ' + a.peaks); assert.ok(a.max <= 1 && a.max > .7); assert.equal(b.peaks, 1); assert.ok(b.max <= .26);
  assert.equal(boltAt(BOLT_SEC, false), 0); assert.equal(boltAt(-1, false), 0); assert.equal(boltAt(9, true), 0); assert.ok(boltAt(BOLT_SEC - .01, false) < .02);
});

test('사진 플래시: 한 번 밝았다가 줄어들기만 한다', () => { assert.equal(photoAt(0), 1); assert.equal(photoAt(.45), 0); assert.equal(photoAt(9), 0); let p = 2; for (let t = 0; t < .5; t += .01) { const v = photoAt(t); assert.ok(v <= p); p = v; } });

test('게임 연결: 번개는 지하에서 0 · 휴대폰 플래시는 번개 함수를 쓰지 않는다 · CCTV 는 게임 속 시각', () => {
  const g = read('game.js'), cc = read('campusCctvLive.js');
  assert.match(g, /lightFlash = P\.floor >= 4 \? 0 : boltAt\(/); assert.ok(!/hemi\.intensity = [^\n]*Math\.sin\(/.test(g), '반구광이 프레임마다 깜박인다');
  const calls = [...g.matchAll(/fx\.lightning\(\)/g)].map(m => g.slice(g.lastIndexOf('\n', m.index) + 1, m.index)); assert.ok(calls.every(l => /^\s+cue\(/.test(l)), '여는 장면 밖의 화면 섬광: ' + calls.join(' | '));
  assert.equal((g.match(/fx\.photoFlash\(\)/g) || []).length, 2);
  assert.ok(!/new Date\(\)\.toLocale/.test(cc)); assert.match(g, /createCampusCctvLive\(\{renderer,scene,feeds,clock:/);
  for (const f of ['fx.js', 'fxWebGPU.js']) { const s = read(f); assert.match(s, /photoFlash/); assert.match(s, /photoAt\(photoT\) \* opt\.flash/); assert.match(s, /uPhoto/); }
});
