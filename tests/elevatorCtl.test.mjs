// 엘리베이터 제어반(elevatorCtl.js) 모의 운행: 부름 · 방향 · 문 걸림 · 정전 · 저장 — 그림 없이 실제 논리를 그대로 돌린다
import test from 'node:test'; import assert from 'node:assert/strict';
import { createLift, LIFT, doorEase } from '../elevatorCtl.js';

const FH = 3.6, mk = (o = {}) => { const log = [], L = createLift({ n: 4, fh: FH, on: (ev, d) => log.push({ ev, ...d }), ...o }); return { L, log, s: L.s, stops: () => log.filter(e => e.ev === 'arrive').map(e => e.f), evs: () => log.map(e => e.ev) }; };
// 정해진 시간만큼 돌리며 늘 지켜야 할 것을 검사한다
function run(q, sec, env = {}, each = null) {
  const { L, s } = q, dt = 1 / 50;
  for (let t = 0; t < sec; t += dt) { const y0 = s.y, e = typeof env === 'function' ? env(t) : env; L.tick(dt, e);
    assert.ok(s.y >= -1e-9 && s.y <= 3 * FH + 1e-9, '승강로를 벗어났다 ' + s.y);
    if (s.door > 0) { assert.equal(s.mode, 'stand', '움직이며 문이 열려 있다'); assert.ok(Math.abs(s.y - s.at * FH) < .005, '층 사이에서 문이 열렸다 ' + s.y); assert.equal(s.y, y0, '문이 열린 채 움직였다'); }
    for (let i = 0; i < s.n; i++) if (i !== s.at || s.mode !== 'stand') assert.equal(L.openAt(i), 0, '칸이 없는 층의 문이 열렸다');
    assert.ok(Math.abs(s.y - y0) <= LIFT.V * dt * 1.02 + 1e-6, '정격 속도를 넘었다'); if (each && each(t) === true) return t; }
  return sec;
}
const until = (q, cond, max = 120, env = {}) => { const t = run(q, max, env, () => cond(q.s)); assert.ok(cond(q.s), '기다리던 상태가 오지 않았다: ' + JSON.stringify(q.s)); return t; };

test('부르면 칸이 실제로 와서 도착음 뒤에 문이 열리고, 저절로 닫힌다', () => {
  const q = mk({ f: 3 }); assert.equal(q.L.hall(0, 1), 'call'); assert.equal(q.L.callAt(0, 1), true);
  const t = until(q, s => s.door >= 1); assert.ok(t > 11 && t < 24, '3개 층 내려오는 시간 ' + t);
  assert.deepEqual(q.stops(), [0]); assert.equal(q.L.callAt(0, 1), false, '부름 불이 꺼져야 한다');
  const e = q.evs(); assert.ok(e.indexOf('arrive') < e.indexOf('open')); assert.ok(e.filter(v => v === 'pass').length === 3);
  until(q, s => s.door === 0); assert.ok(q.evs().includes('closed'));
});
test('속도: 저크 제한 출발 → 정속 1m/s → 천천히 착상 · 지나치지 않는다', () => {
  const q = mk(); q.L.press(3); let vm = 0, am = 0, jm = 0, pv = 0, pa = 0, over = 0, last = 0; const dt = 1 / 50;
  run(q, 40, {}, () => { const v = q.s.v, a = (v - pv) / dt; if (q.s.mode === 'run') { vm = Math.max(vm, v); if (pv) am = Math.max(am, Math.abs(a)); jm = Math.max(jm, Math.abs(a - pa) / dt); last = v; } over = Math.max(over, q.s.y - 3 * FH); pv = v; pa = a; return q.s.door >= 1; });
  assert.ok(vm > .97 && vm <= 1.0001, '정속 ' + vm); assert.ok(am < .95, '가속도 ' + am); assert.ok(over < 1e-6); assert.ok(last < .16, '층에 닿을 때 속도 ' + last);
  assert.ok(Math.abs(q.s.sag) < .012);
});
test('출렁임은 몇 mm 뿐이고 곧 멎는다', () => { const q = mk(); q.L.press(1); let m = 0; run(q, 14, {}, () => { m = Math.max(m, Math.abs(q.s.sag)); }); assert.ok(m > .0005 && m < .008, 'sag ' + m); assert.equal(q.s.sag, 0); });
test('여러 층을 눌러도 기억하고 가는 순서대로 선다', () => { const q = mk(); q.L.press(3); q.L.press(1); q.L.press(2); assert.ok(q.L.lit(1) && q.L.lit(2) && q.L.lit(3)); run(q, 90); assert.deepEqual(q.stops(), [1, 2, 3]); assert.ok(!q.L.any()); });
test('가는 방향 부름만 태우고, 반대 방향 부름은 돌아오는 길에 태운다', () => {
  const q = mk(); q.L.press(3); until(q, s => s.y > 1.5 && s.mode === 'run'); q.L.hall(2, -1); q.L.hall(2, 1); q.L.hall(1, -1);
  run(q, 140); assert.deepEqual(q.stops(), [2, 3, 2, 1]);
});
test('운행 중 바로 앞 층은 지나치고(제동 거리) 돌아와서 선다', () => {
  const q = mk(); q.L.press(3); until(q, s => s.mode === 'run' && s.y > FH - .25); q.L.press(1); run(q, 90); assert.deepEqual(q.stops(), [3, 1]);
  const r = mk(); r.L.press(3); until(r, s => s.mode === 'run' && s.y > .8); r.L.press(1); run(r, 90); assert.deepEqual(r.stops(), [1, 3], '제동 거리 밖이면 가는 길에 선다');
});
test('위 아래가 함께 기다려도 모두 받는다 (굶는 층 없음 · 무작위 300번)', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 30; k++) { const n = k % 2 ? 3 : 4, log = [], L = createLift({ n, fh: FH, f: (rnd() * n) | 0, on: (e, d) => log.push([e, d]) }), q = { L, s: L.s };
    for (let i = 0; i < 10; i++) { rnd() < .5 ? L.press((rnd() * n) | 0) : L.hall((rnd() * n) | 0, rnd() < .5 ? 1 : -1); const T = rnd() * 9; for (let t = 0; t < T; t += .05) L.tick(.05, { block: false }); }
    let t = 0; for (; t < 400 && (L.any() || q.s.door > 0 || q.s.mode !== 'stand'); t += .05) L.tick(.05, {}); assert.ok(t < 400, `판 ${k}: 부름이 남았다 ` + JSON.stringify(q.s)); }
});
test('문에 무엇이 걸리면 다시 열리고, 오래 막으면 경고음이 난다', () => {
  const q = mk(); q.L.openBtn(); until(q, s => s.door >= 1); until(q, s => s.doorWant === 0 && s.door < .6);
  L1: { q.L.tick(.02, { block: true }); assert.equal(q.s.doorWant, 1); } assert.ok(q.evs().includes('reopen')); let lo = 1; run(q, 30, { block: true }, () => { lo = Math.min(lo, q.s.door); if (q.s.door >= 1) return; });
  assert.ok(q.s.door >= 1 && q.s.doorWant === 1, '막고 있는 동안 닫히지 않는다'); assert.ok(q.evs().filter(e => e === 'warn').length >= 5); q.L.press(2); run(q, 5, { block: true }); assert.equal(q.s.mode, 'stand', '문이 막혀 있으면 떠나지 않는다');
  run(q, 40); assert.deepEqual(q.stops(), [2]);
});
test('열림 · 닫힘 버튼', () => {
  const q = mk(); q.L.openBtn(); until(q, s => s.door >= 1); q.L.closeBtn(); const t = run(q, 9, {}, () => q.s.door === 0); assert.ok(t < 3.4, '닫힘 버튼이 바로 듣는다 ' + t);
  q.L.press(3); until(q, s => s.mode === 'run'); assert.equal(q.L.openBtn(), 'moving'); assert.equal(q.L.closeBtn(), 'moving'); run(q, 1); assert.equal(q.s.door, 0);
  const p = mk(); p.L.openBtn(); until(p, s => s.door >= 1); until(p, s => s.doorWant === 0); p.L.openBtn(); assert.equal(p.s.doorWant, 1, '닫히다가도 열림이 듣는다');
});
test('서 있는 층을 부르면 바로 열리고, 문이 닫히는 중이면 다시 열린다', () => { const q = mk({ f: 2 }); assert.equal(q.L.hall(2, -1), 'open'); until(q, s => s.door >= 1); until(q, s => s.doorWant === 0 && s.door < .5); assert.equal(q.L.hall(2, -1), 'open'); assert.equal(q.s.doorWant, 1); assert.equal(q.L.press(2), 'here'); });
test('정전: 층 사이에서 멈추고 비상등 · 인터폰 → 전기가 돌아오면 가까운 층으로 가서 문이 열린다', () => {
  const q = mk(); q.L.press(3); until(q, s => s.y > 4.6 && s.mode === 'run'); let on = false; const env = () => ({ live: on, rider: true });
  run(q, 3, env); assert.equal(q.s.mode, 'halt'); assert.equal(q.s.v, 0); assert.ok(q.s.emg); assert.equal(q.s.door, 0); assert.ok(Math.abs(q.s.y - Math.round(q.s.y / FH) * FH) > .2, '층 사이다'); assert.ok(q.evs().includes('intercom')); assert.equal(q.L.press(2), 'dead');
  const y = q.s.y; run(q, 2, env); assert.equal(q.s.y, y); on = true; const t = run(q, 60, env, () => q.s.door >= 1); assert.ok(q.s.door >= 1 && t < 16, '복전 뒤 ' + t); assert.ok(q.evs().includes('recover')); assert.ok(!q.s.emg);
  run(q, 60, env); assert.equal(q.stops().at(-1), 3, '눌러 둔 층은 잊지 않는다');
});
test('전기가 끝내 안 돌아와도 축전지로 가까운 층까지 가서 문을 열어 둔다 (영영 갇히지 않는다)', () => {
  for (const y of [.3, 1.8, 3.5, 5.41, 9.9]) for (const dir of [1, -1]) { const q = mk({ f: dir > 0 ? 0 : 3 }); q.L.press(dir > 0 ? 3 : 0); until(q, s => (dir > 0 ? s.y > y : s.y < y) && s.mode === 'run');
    const t = until(q, s => s.door >= 1, 45, { live: false, rider: true }); assert.ok(t < 30, `높이 ${y} 에서 ${t}초`); run(q, 60, { live: false, rider: true }); assert.equal(q.s.door, 1, '전기가 없으면 닫히지 않는다'); }
  const r = mk(); run(r, 6, { live: false, rider: true }); assert.equal(r.s.door, 1, '문 닫힌 채 서 있던 칸도 연다'); const e = mk(); run(e, 6, { live: false }); assert.equal(e.s.door, 0, '빈 칸은 그대로');
});
test('짧은 깜빡임(0.3초)을 여러 번 겪어도 결국 도착한다', () => { const q = mk(); q.L.press(3); let n = 0; run(q, 200, t => ({ live: !((t % 7) < .3), rider: true }), () => { if (q.s.door >= 1) n++; return q.stops().includes(3); }); assert.ok(q.stops().includes(3)); });
test('아주 잠깐 깜빡인 정전이면 덜컹 섰다가 가던 길을 마저 간다', () => { const q = mk(); q.L.press(2); until(q, s => s.y > 1.0 && s.mode === 'run'); run(q, .4, { live: false }); run(q, .6, {}); assert.equal(q.s.mode, 'halt'); assert.equal(q.s.v, 0); run(q, 40); assert.deepEqual(q.stops(), [2]); });
test('구출 운전 중 다시 정전이 되어도 끝난다', () => { const q = mk(); q.L.press(2); until(q, s => s.y > 1.6 && s.mode === 'run'); run(q, 2.5, { live: false }); until(q, s => s.mode === 'rescue', 20, { live: true }); run(q, .3, { live: true }); assert.ok(q.s.door === 0); until(q, s => s.door >= 1, 60, { live: false, rider: true }); });
test('저장 · 불러오기: 층 사이 · 문 열림 · 눌러 둔 층', () => {
  const q = mk(); q.L.press(3); q.L.hall(2, -1); until(q, s => s.y > 2.2); const d = JSON.parse(JSON.stringify(q.L.serialize())); const r = mk(); assert.ok(r.L.restore(d)); assert.ok(Math.abs(r.s.y - q.s.y) < .002); assert.equal(r.s.door, 0); assert.ok(r.L.lit(3) && r.L.callAt(2, -1));
  run(r, 80); assert.deepEqual(r.stops(), [3, 2]);
  const a = mk({ f: 1 }); a.L.openBtn(); until(a, s => s.door >= 1); const b = mk(); b.L.restore(a.L.serialize()); assert.equal(b.s.at, 1); assert.equal(b.s.door, 1); assert.equal(b.s.y, FH);
  for (const bad of [null, {}, { v: 2 }, { v: 1, y: NaN }, 'x']) { const c = mk({ f: 2 }); assert.equal(c.L.restore(bad), false); assert.equal(c.s.at, 2); run(c, 2); }
  const c = mk(); c.L.restore({ v: 1, y: 5.0, dir: 0 }); run(c, 40); assert.ok(c.stops().length === 1, '부름 없이 층 사이에 저장돼도 층까지 간다'); const o = mk(); o.L.restore({ v: 1, y: 999, car: 255 }); assert.equal(o.s.y, 3 * FH);
});
test('긴 프레임(0.25초)에도 층을 지나치거나 문 순서가 어긋나지 않는다', () => { const q = mk(); q.L.press(3); for (let i = 0; i < 200; i++) q.L.tick(.25, {}); assert.deepEqual(q.stops(), [3]); assert.equal(q.s.y, 3 * FH); });
test('맨 위 · 맨 아래 층은 버튼이 하나뿐', () => { const q = mk({ f: 1 }); q.L.hall(3, 1); assert.ok(q.L.callAt(3, -1) && !q.L.callAt(3, 1)); q.L.hall(0, -1); assert.ok(q.L.callAt(0, 1)); assert.equal(q.L.press(9), 'bad'); assert.equal(doorEase(0), 0); assert.equal(doorEase(1), 1); });
