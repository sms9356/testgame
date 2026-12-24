import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import { lampSlots, assignSlots, fadeSlots, LAMP_FADE } from '../lampSlots.js';
import { installPerf, perfTick, perfJump, withPerfCamera } from '../perfStabilizer.js';

// 가까운 등 몇 개만 실제로 비추는 칸(lampSlots.js): 걸어가다 칸의 등이 바뀌어도 벽 밝기가 툭 뛰지 않는다
test('칸: 순서만 바뀐 등은 제 칸에 남고, 나가는 등은 서서히 꺼진 뒤 새 등에 자리를 준다', () => {
  const S = lampSlots(['a', 'b']), A = {}, B = {}, D = {}; assignSlots(S, [A, B], { snap: true }); assert.deepEqual(S.map(s => [s.src === A || s.src === B, s.k]), [[true, 1], [true, 1]]); const at = S.findIndex(s => s.src === A);
  assignSlots(S, [B, A]); assert.equal(S[at].src, A, '순서가 바뀌어도 옮기지 않는다'); assert.ok(S.every(s => s.k === 1 && !s.out));
  assignSlots(S, [B, D]); assert.ok(S[at].out && S[at].src === A, '자리가 빌 때까지 기다린다'); assert.equal(fadeSlots(S, LAMP_FADE / 2), false); assert.ok(Math.abs(S[at].k - .5) < 1e-9); assignSlots(S, [B, A]); assert.ok(!S[at].out, '되돌아가면 끄던 등을 다시 밝힌다'); fadeSlots(S, LAMP_FADE); assert.equal(S[at].k, 1);
  assignSlots(S, [B, D]); assert.equal(fadeSlots(S, LAMP_FADE * 1.1), true); assert.equal(S[at].src, null); assignSlots(S, [B, D]); assert.ok(S[at].src === D && S[at].k === 0); fadeSlots(S, LAMP_FADE / 4); assert.ok(S[at].k > .2 && S[at].k < .3);
  assignSlots(S, [A, D], { fresh: l => l === A }); assert.ok(!S.some(s => s.src === A) && S.some(s => s.src === B && s.out && s.k === 1), '아직 밝은 등의 칸은 빼앗지 않는다'); fadeSlots(S, LAMP_FADE * .7); assignSlots(S, [A, D], { fresh: l => l === A }); assert.ok(S.some(s => s.src === A && s.k === 1), '거의 꺼진 칸에는 방금 켠 등이 바로'); assignSlots(S, [B, A], {}); fadeSlots(S, 9); assignSlots(S, [B, A], {}); fadeSlots(S, 9); assignSlots(S, [B], { live: () => false }); assert.deepEqual(S.map(s => s.src).filter(Boolean), [B], '꺼진 등은 바로 뺀다');
  assignSlots(S, [A, D], { snap: true }); assert.ok(S.every(s => s.src && s.k === 1), '순간이동은 한 번에');
});

const world = (lamps, poolSize = 3) => {
  globalThis.window ??= globalThis; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), hall = new THREE.Group(); scene.add(cam, hall); cam.position.set(0, 1.6, 0);
  const L = lamps.map(([x, y, z, I = 1.6, d = 9]) => { const l = new THREE.PointLight(0xffffff, I, d, 1.7); l.position.set(x, y, z); hall.add(l); return l; }); scene.updateMatrixWorld(true);
  const renderer = { info: { programs: [] }, extensions: { has: () => true }, getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => Promise.resolve(), compile() {} };
  const C = installPerf({ THREE, renderer, scene, camera: cam, floors: [{ interior: hall }], world: { OUT: new THREE.Group(), props: [], items: [] }, poolSize });
  const lux = (x, y, z) => C.pool.reduce((s, q) => { const d = q.position.distanceTo(new THREE.Vector3(x, y, z)); return s + (q.intensity > 0 && d < q.distance ? q.intensity * (1 - (d / q.distance) ** 4) ** 2 / d ** q.decay : 0); }, 0);
  const tick = (dt = 1 / 60) => { cam.updateMatrixWorld(true); perfTick(dt, true); }; return { scene, cam, hall, L, C, lux, tick };
};
test('복도를 걸을 때: 칸이 셋뿐이어도 벽 밝기가 한 화면 사이에 뛰지 않고, 등의 수는 늘 같다', () => {
  const W = world(Array.from({ length: 12 }, (_, i) => [i * 4, 2.9, -1.8])); for (let i = 0; i < 30; i++) W.tick(); let worst = 0, top = 0, seen = new Set(), e = null;
  const P = [6, 10, 14, 18, 22]; for (let i = 0; i < 60 * 9; i++) { W.cam.position.x += 2.8 / 60; W.tick(); const v = P.map(x => W.lux(x, 1.5, -3.3)); if (e) v.forEach((q, k) => { worst = Math.max(worst, Math.abs(q - e[k])); }); e = v; top = Math.max(top, ...v); W.C.slots.forEach(s => s.src && seen.add(s.src)); assert.equal(W.C.pool.length, 3); }
  assert.ok(seen.size >= 6, '지나간 등 ' + seen.size); assert.ok(top > .15, '밝기 ' + top); assert.ok(worst < top * .12, `한 화면에 ${(worst / top * 100).toFixed(0)}%`);
});
test('스위치 · 정전 · 순간이동은 바로, 들고 다니는 빛은 늦지 않게 따라온다', () => {
  const W = world([[0, 2.9, 0], [4, 2.9, 0], [8, 2.9, 0], [60, 2.9, 0], [64, 2.9, 0]]); for (let i = 0; i < 40; i++) W.tick(); const near = W.lux(0, 1, 0); assert.ok(near > .3);
  W.L[0].intensity = 0; W.tick(); assert.ok(W.lux(0, 1, 0) < near * .3, '끄면 바로'); W.L[0].intensity = 1.6; for (let i = 0; i < 7; i++) W.tick(); assert.ok(W.lux(0, 1, 0) > near * .95, '켜면 바로 (서서히가 아니라)');
  W.cam.position.x = 62; perfJump(); W.tick(); assert.ok(W.lux(60, 1, 0) > near * .95, '순간이동한 자리의 등은 바로');
  const l = W.L[3]; for (let i = 0; i < 60; i++) { l.position.x += .02; W.tick(); } const q = W.C.slots.find(s => s.src === l).q; assert.ok(Math.abs(q.position.x - l.position.x) < .2, '옮겨 간 빛 ' + (l.position.x - q.position.x).toFixed(2));
});
test('지하 계단: 줄여 둔 위층 등이 돌아올 때 아직 밝은 전실 등이 한 번에 꺼지지 않는다', () => {
  const W = world([[0, 2, 0], [2, 2, 0], [4, 2, 0], [.5, 2, 1], [1.5, 2, 1], [2.5, 2, 1]]), up = W.L.slice(3); up.forEach(l => { l.userData.dim = 1; }); for (let i = 0; i < 40; i++) W.tick(); W.cam.position.set(1.5, 1.6, 1);
  up.forEach(l => { l.userData.dim = .8; }); let e = W.lux(4, 1, 0), top = e, worst = 0; for (let i = 0; i < 90; i++) { up.forEach(l => { l.userData.dim = Math.max(0, .8 - i / 60); }); W.tick(); const v = W.lux(4, 1, 0); worst = Math.max(worst, Math.abs(v - e)); e = v; } assert.ok(W.C.slots.filter(s => up.includes(s.src)).length >= 2, '가까운 위층 등으로 바뀐다'); assert.ok(worst < top * .12, `한 화면에 ${(worst / top * 100).toFixed(0)}%`);
});
test('CCTV 한 장: 그 카메라 둘레 등으로 비추고, 끝나면 플레이어 쪽 칸이 그대로 돌아온다', () => {
  const W = world([[0, 2.9, 0], [4, 2.9, 0], [8, 2.9, 0], [60, 2.9, 0], [64, 2.9, 0], [68, 2.9, 0]]); for (let i = 0; i < 40; i++) W.tick(); W.cam.position.x = 3; for (let i = 0; i < 8; i++) W.tick(); const a = W.C.pool.map(q => [q.position.x, q.intensity]), cam = new THREE.PerspectiveCamera(); cam.position.set(62, 2.5, 0); cam.updateMatrixWorld(true);
  withPerfCamera(cam, true, () => { assert.ok(W.lux(60, 1, 0) > .3, '먼 카메라 앞이 밝다'); assert.ok(W.lux(0, 1, 0) < .01); }); assert.deepEqual(W.C.pool.map(q => [q.position.x, q.intensity]), a);
});
test('본편 연결: 옛 층 등 네 칸도 같은 방식으로 바꾸고, 자리가 바뀐 빛은 바로 다시 잰다', async () => {
  const g = await readFile(new URL('../game.js', import.meta.url), 'utf8'); assert.match(g, /const lampCells = lampSlots\(pool\)/); assert.match(g, /assignSlots\(lampCells\.slice\(0, poolMax\(\)\)/); assert.match(g, /if \(fadeSlots\(lampCells, dt\)\) lampTimer = 0;/); assert.match(g, /p\.position\.set\(l\.x, l\.y, l\.z\); p\._wpT = 0;/); assert.equal(g.match(/\* k\b[^\n]*(GEN\.gain|;)/g).length >= 2, true);
});
