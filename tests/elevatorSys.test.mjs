import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build, MB } from '../tools/rooms/plan.mjs';
import * as THREE from '../vendor/three.module.js';
import { installElevators } from '../elevatorSys.js?v=572';
import { DIM as D } from '../rebuild/elevator08.js?v=572';
void MB;
// 실제 본관 · 별관(buildMainBuilding 의 보행면 · 충돌 상자)에 승강기를 얹고 걸어서 타 본다 — 걸음 규칙은 rebuildGame.js 의 R.step 그대로
const SRC = fs.readFileSync(new URL('../rebuildGame.js', import.meta.url), 'utf8');
const MAIN = build('main'), ANX = build('annex'), BLD = [MAIN, ANX];
function world(LITE = false) {
  const R = { MAIN, ANX, BLD, lamps: [],
    groundAt(x, z, feet) { let best = null; for (const b of BLD) { const [lx, lz] = b.toLocal(x, z), g = b.groundAt(lx, lz, feet); if (g != null && (best == null || g > best)) best = g; } return best; },
    blocked(x, z, y, r) { for (const b of BLD) { const [lx, lz] = b.toLocal(x, z); for (const c of b.col) if (!c.off && lx + r > c.x1 && lx - r < c.x2 && lz + r > c.z1 && lz - r < c.z2 && y + 1.7 > c.y1 + .001 && y + .35 < c.y2) return true; } return false; } };
  const ev = []; R.onElev = (e, E, near, d) => ev.push([e, E.bid, d]); installElevators({ THREE, R, MAIN, ANX, LITE });
  const a = SRC.indexOf('  R.step = (P, px, pz) => {'), b = SRC.indexOf('\n  };', a); assert.ok(a > 0 && b > a); Function('R', 'inOld', 'inWell', SRC.slice(a, b + 5))(R, () => true, () => false);
  return { R, ev };
}
const W = world(), { R, ev } = W;
const stand = (E, f, lx, u) => { const [x, z] = E.world(lx, u); return { floor: 0, x, z, sh: f * E.fh, shV: f * E.fh, yaw: 0 }; };
const step = (P, E, tx, tu, dt, sp = 1.8) => { const [lx, u] = E.local(P.x, P.z), d = Math.hypot(tx - lx, tu - u), s = Math.min(d, sp * dt); if (d > .01) { const [x, z] = E.world(lx + (tx - lx) / d * s, u + (tu - u) / d * s), px = P.x, pz = P.z; P.x = x; P.z = z; R.step(P, px, pz); } return Math.hypot(tx - E.local(P.x, P.z)[0], tu - E.local(P.x, P.z)[1]); };
const run = (P, sec, fn) => { const dt = 1 / 60; for (let t = 0; t < sec; t += dt) { if (fn && fn(dt, t)) return t; R.elevTick(dt, P); } return sec; };
const walkTo = (P, E, tx, tu, sec = 6) => run(P, sec, dt => step(P, E, tx, tu, dt) < .06);

for (const E of R.lifts) {
  test(`${E.b.name}: 층마다 불러서 걸어 타고 다음 층에 내린다`, () => {
    R.elevReset(); for (let f = 0; f < E.n; f++) { const g = (f + 1) % E.n; const P = stand(E, f, .35, 1.6); const e = R.nearElev(P.x, P.z, P.sh); assert.ok(e && !e.inCar && e.f === f, '승강장 인식');
      const r = R.elevPress(e, { dir: g > f ? 1 : -1 }); assert.ok(r === 'call' || r === 'open', r); run(P, 30, () => E.ctl.openAt(f) > .95); assert.ok(E.ctl.openAt(f) > .9, `${f + 1}층에 칸이 와서 문이 열린다`);
      walkTo(P, E, .3, -1.0); { const [lx, u] = E.local(P.x, P.z); assert.ok(u < -.8, `문에 걸리지 않고 들어간다 (${lx.toFixed(2)}, ${u.toFixed(2)})`); }
      const c = R.nearElev(P.x, P.z, P.sh); assert.ok(c.inCar && R.inLift(P) === E); assert.equal(R.elevPress(c, { id: 'f', f: g }), 'on'); assert.ok(R.elevRide(P.x, P.z) === false);
      let rode = false, off = 0; run(P, 40, () => { rode ||= R.elevRide(P.x, P.z); off = Math.max(off, Math.abs(P.sh - E.ctl.height())); return E.ctl.openAt(g) > .95; }); assert.ok(rode && off < .03, '칸 바닥과 함께 오르내린다'); assert.ok(Math.abs(P.sh - g * E.fh) < .005 && P.shV === P.sh);
      walkTo(P, E, 0, 1.5); const [, u] = E.local(P.x, P.z); assert.ok(u > 1.3 && Math.abs(P.sh - g * E.fh) < .03, '내린다'); run(P, 14); assert.equal(E.ctl.s.door, 0, '사람이 가면 닫힌다'); } });
  test(`${E.b.name}: 문이 닫혀 있거나 칸이 없으면 승강로로 들어갈 수 없다`, () => {
    R.elevReset(); for (let f = 0; f < E.n; f++) for (const lx of [-.3, 0, .2, .4]) { const P = stand(E, f, lx, 1.2); walkTo(P, E, lx, -1.2, 2); const [, u] = E.local(P.x, P.z); assert.ok(u > D.LAND + .25, `${f + 1}층 문을 뚫었다 ${u}`); }
    for (const [lx, u, tx, tu] of [[0, -4, 0, -1], [2.6, -1, 0, -1], [-2.6, -1, 0, -1]]) { const P = stand(E, 0, lx, u); walkTo(P, E, tx, tu, 3); const q = E.local(P.x, P.z); assert.ok(Math.abs(q[0]) > D.SHW + D.SHT + .25 || q[1] < D.SHD - D.SHT - .25, '바깥에서 탑을 뚫었다 ' + q); } });
  test(`${E.b.name}: 칸 안에서는 어디로 걸어도 눈이 벽에서 20cm 넘게 떨어진다 (움직이는 동안에도)`, () => {
    R.elevReset(); const P = stand(E, 0, 0, -.95); R.elevSettle(P); R.elevPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: E.n - 1 }); let far = 0;
    run(P, 24, (dt, t) => { const a = t * 1.3; step(P, E, Math.cos(a) * 3, -.95 + Math.sin(a) * 3, dt, 3); const [lx, u] = E.local(P.x, P.z); if (E.ctl.between()) { far++; assert.ok(Math.abs(lx) < D.W - .2 && u > D.D2 + .2 && u < D.D1 - .2, `${lx} ${u}`); assert.ok(R.inLift(P)); } }); assert.ok(far > 200); });
}
test('문이 닫히는 사이 문틀에 서면 다시 열리고, 비키면 닫힌다', () => {
  const E = R.lifts[0]; R.elevReset(); const P = stand(E, 0, 0, 1.4); R.elevPress(R.nearElev(P.x, P.z, 0), { dir: 1 }); run(P, 4); run(P, 12, () => E.ctl.s.door > 0 && !E.ctl.s.doorWant && E.ctl.s.door < .9); ev.length = 0; const [x, z] = E.world(0, .1); P.x = x; P.z = z; run(P, 2); assert.ok(ev.some(q => q[0] === 'reopen')); assert.ok(E.ctl.s.door > .8);
  run(P, 25); assert.ok(E.ctl.s.door > .9, '서 있는 동안 열려 있다'); assert.ok(ev.some(q => q[0] === 'warn'), '오래 막으면 경고음'); walkTo(P, E, 0, 1.6); run(P, 9); assert.equal(E.ctl.s.door, 0); });
test('정전: 층 사이에서 서고 비상등이 켜지며, 전기가 없어도 가까운 층에서 문이 열려 걸어 나온다', () => {
  const E = R.lifts[0]; R.elevReset(); const P = stand(E, 0, 0, -.95); R._pk = 1; run(P, .1); R.elevPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: 3 }); run(P, 30, () => E.y > 4.9); R._pk = 0; ev.length = 0; run(P, 3); assert.equal(E.ctl.s.mode, 'halt'); assert.ok(E.v.lamp.intensity > .1 && E.v.lamp.intensity < .5, '비상등'); assert.equal(E.v.st.light, 0); assert.ok(ev.some(q => q[0] === 'intercom'));
  run(P, 40, () => E.ctl.s.door > .95); assert.ok(E.ctl.s.door > .9); const f = E.ctl.floor(); walkTo(P, E, 0, 1.4); assert.ok(E.local(P.x, P.z)[1] > 1.2 && Math.abs(P.sh - f * E.fh) < .03); R._pk = 1; run(P, 2); assert.equal(E.v.st.light, 1); assert.equal(E.v.st.emg, 0); });
test('저장: 층 사이에서 저장해도 그 자리에서 이어지고, 옛 저장(칸 기록 없음)은 칸이 데리러 온다', () => {
  const E = R.lifts[1]; R.elevReset(); const P = stand(E, 0, .2, -1.0); run(P, .1); R.elevPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: 2 }); run(P, 30, () => E.y > 2); const d = JSON.parse(JSON.stringify(R.elevSave())), q = { ...P }; assert.ok(d.main && d.annex);
  R.elevReset(); R.elevLoad(d, q); assert.ok(Math.abs(q.sh - E.y) < .01 && Math.abs(E.y - d.annex.y) < .002); run(q, 40, () => E.ctl.openAt(2) > .9); assert.ok(E.ctl.openAt(2) > .9, '가던 층까지 간다');
  R.elevReset(); const o = stand(E, 1, .55, -1.55); o.sh = 3.66; R.elevLoad(undefined, o); assert.equal(E.ctl.floor(), 1); assert.ok(E.ctl.s.door > .9); assert.ok(!R.blocked(o.x, o.z, o.sh, .3), '벽 속이 아니다'); walkTo(o, E, 0, 1.4); assert.ok(E.local(o.x, o.z)[1] > 1.2);
  R.elevLoad({ main: 'x', annex: { v: 1, y: 'a' } }, null); assert.equal(E.ctl.s.mode, 'stand'); });
test('순간이동 따위로 칸 없는 승강로에 서도 갇히지 않는다', () => { const E = R.lifts[0]; R.elevReset(); const P = stand(E, 2, 0, -1); run(P, .1); assert.equal(E.ctl.floor(), 2); assert.ok(E.ctl.s.door > .9); assert.ok(R.inLift(P)); });
test('버튼 겨누기: 눈에서 단추를 보면 그 단추가 잡히고, 벽을 보면 잡히지 않는다', () => {
  for (const E of R.lifts) { R.elevReset(); const P = stand(E, 0, .1, -1.05), eye = { x: P.x, y: 1.62, z: P.z }, look = (lx, y, u, o = eye) => { const [x, z] = E.world(lx, u), dx = x - o.x, dy = y - o.y, dz = z - o.z, l = Math.hypot(dx, dy, dz); return { x: dx / l, y: dy / l, z: dz / l }; };
    for (const b of E.v.CB) { const a = R.elevAim(eye, look(b.x, b.y, b.z), P); assert.ok(a && a.e.inCar); if (b.face === 'front') assert.equal(a.b && a.b.id + (a.b.f ?? ''), b.id + (b.f ?? '')); }
    assert.equal(R.elevAim(eye, look(0, 1.6, D.D2), P).b, null); assert.equal(R.elevAim(eye, look(0, .02, -1), P).b, null);
    for (let f = 0; f < E.n; f++) { const Q = stand(E, f, .5, 1.0), o = { x: Q.x, y: Q.sh + 1.62, z: Q.z }; for (const b of E.v.HB[f]) { const a = R.elevAim(o, look(b.x, b.y + Q.sh, b.z, o), Q); assert.ok(a && a.b && a.b.id === b.id && a.e.f === f, `${f + 1}층 ${b.id}`); } } } });
test('화면: 문짝은 칸이 있는 층에서만 열리고, 칸은 문이 닫히면 감춘다 · 등은 늘 하나씩', () => {
  const E = R.lifts[0], v = E.v; R.elevReset(); const P = stand(E, 2, 0, 1.4); run(P, .1); assert.equal(v.car.visible, false); assert.equal(v.lamp.intensity, 0); R.elevPress(R.nearElev(P.x, P.z, P.sh), { dir: 1 }); let bad = 0; run(P, 20, () => { for (let i = 0; i < E.n; i++) if (v.landing[i].R.position.x > 0 && (E.ctl.between() || Math.abs(E.y - i * E.fh) > .01)) bad++; return E.ctl.openAt(2) > .99; }); assert.equal(bad, 0); assert.ok(v.landing[2].R.position.x > .44 && v.landing[1].R.position.x === 0); assert.ok(v.car.visible && Math.abs(v.car.position.y - 7.2) < .01);
  let n = 0; for (const L of R.lifts) L.v.root.traverse(o => { if (o.isLight) n++; }); assert.equal(n, 2); assert.ok(!v.lamp.parent.name.includes('car')); });
test('승강장 구멍 · 벽 구멍이 맞는다: 문 양옆 벽은 막히고 별관 3층 창은 승강로와 떨어져 있다', () => {
  for (const E of R.lifts) for (let f = 0; f < E.n; f++) for (const s of [-1, 1]) { const [x, z] = E.world(s * .75, .15); assert.ok(R.blocked(x, z, f * E.fh, .05)); }
  const src = fs.readFileSync(new URL('../rebuild/mainBuilding.js', import.meta.url), 'utf8'); assert.match(src, /a: ELX - \.52, b: ELX \+ \.52, y1: 0, y2: 2\.16, door: true, elev: true/); });
