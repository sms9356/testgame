// 정문 경비실 재건축 설계 (v574, guardPlan.js): 겹침 · 문 폭 · 동선 · 시야 · 옛 상호작용 자리
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SITE, D, TOP, ROOF, ROOMS, WALLS, KIT, DOOR, STAY, COUNTER, PAVE, ANCHORS, SEAT, SEATS, ROUTES, VIEWS, AROUND, LAMPS, FIRE, POWER, ART, STAND, META, colliders, walkable, footprint, yspan, kitOf, leafRect, doorSweep, opening, roomAt, inGuard, guardRest } from '../guardPlan.js';
const over = (a, b, e = .015) => a.x1 < b.x2 - e && a.x2 > b.x1 + e && a.z1 < b.z2 - e && a.z2 > b.z1 + e;
const src = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const ops = WALLS.flatMap(w => w.op.map(o => ({ ...o, w }))), cols = colliders();
const box = k => ({ ...footprint(k), y1: yspan(k)[0], y2: yspan(k)[1] });
// 점 a → b 가 벽(개구부 빼고)에 막히나. y 를 주면 창 높이도 본다
function hitWall(a, b, y0 = 1.2, y1 = y0) { for (const w of WALLS) { const X = w.ax === 'x', p = X ? a[1] : a[0], q = X ? b[1] : b[0]; if ((p - w.at) * (q - w.at) >= 0) continue; const h = w.t / 2, d = Math.sign(q - p);
  for (const f of [w.at - d * h, w.at, w.at + d * h]) { const t = (f - p) / (q - p); if (t < 0 || t > 1) continue; const u = X ? a[0] + (b[0] - a[0]) * t : a[1] + (b[1] - a[1]) * t, y = y0 + (y1 - y0) * t; if (u < w.a || u > w.b) continue; const o = w.op.find(o => u > o.a + .03 && u < o.b - .03 && y > o.y0 + .03 && y < o.y1 - .03); if (!o) return w.id; } } return null; }
// 바깥에서 문을 지나 걸어 들어갈 수 있는 칸
const STEP = .1, reach = (() => { const seen = new Map(), q = [[3.2, 68.3]], key = (x, z) => Math.round(x / STEP) + ',' + Math.round(z / STEP), leaf = leafRect(true), ok = (x, z) => x > 2 && x < 15 && z > 60.5 && z < 69.5 && walkable(x, z, .22, cols) && !(x > leaf.x1 - .22 && x < leaf.x2 + .22 && z > leaf.z1 - .22 && z < leaf.z2 + .22);
  while (q.length) { const [x, z] = q.pop(), k = key(x, z); if (seen.has(k) || !ok(x, z)) continue; seen.set(k, [x, z]); for (const [a, b] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) q.push([+(x + a).toFixed(2), +(z + b).toFixed(2)]); } return [...seen.values()]; })();

test('한 동: 크기 · 높이 · 방이 서로 겹치지 않고 안에 든다', () => {
  assert.ok(META.area > 38 && META.area < 42); assert.ok(TOP > 3.1 && TOP < 3.3);
  for (const [i, a] of ROOMS.entries()) { assert.ok(a.x1 >= SITE.x1 + D.T - 1e-6 && a.x2 <= SITE.x2 - D.T + 1e-6 && a.z1 >= SITE.z1 + D.T - 1e-6 && a.z2 <= SITE.z2 - D.T + 1e-6, a.id); for (const b of ROOMS.slice(i + 1)) assert.ok(!over(a, b), a.id + ' ' + b.id); }
  for (const n of [['office', 17], ['nook', 3], ['keys', 4.5], ['duty', 6]]) assert.ok(ROOMS.find(r => r.id === n[0]).area >= n[1], n[0]);
});
test('문 유효폭 0.9m 이상 · 개구부가 벽 안에 있고 서로 떨어져 있다', () => {
  for (const o of ops) { assert.ok(o.a > o.w.a + .1 && o.b < o.w.b - .1, o.id); if (['door', 'pass'].includes(o.k)) assert.ok(o.w >= .9 || o.b - o.a >= .9 - 1e-9, o.id); assert.ok(o.y1 <= D.FL + D.CEIL - .4, o.id); }
  for (const w of WALLS) for (let i = 1; i < w.op.length; i++) assert.ok(w.op[i].a - w.op[i - 1].b >= .3, w.id);
  assert.ok(DOOR.hx === opening('dMain').hinge && Math.abs(DOOR.w - (opening('dMain').b - opening('dMain').a)) < 1e-6);
});
test('담 · 기둥 · 정문 짝 · 가로등 · 산책로 · 주차장을 비켜 선다 (처마까지)', () => {
  const body = { ...SITE }, roof = { ...ROOF };
  for (const [n, x1, x2, z1, z2, h] of AROUND) { const o = { x1, x2, z1, z2 }; assert.ok(!over(body, o, 0), n); if (h > 2.4 || !h) assert.ok(!over(roof, o, 0), '처마 ' + n); assert.ok(!over(leafRect(true), o, 0), '문짝 ' + n); }
  assert.ok(69.75 - SITE.z2 >= 2.5); assert.ok(PAVE.x1 <= 4.4 && PAVE.z2 < 69.2); assert.ok(COUNTER.out.x1 - 4.42 >= .6);
});
test('가구가 서로 · 벽과 · 개구부와 겹치지 않는다', () => {
  const bad = [], parent = (a, b) => a.on === b.id || b.on === a.id || a.tuck && ['desk', 'console'].includes(b.id) || b.tuck && ['desk', 'console'].includes(a.id) || kitOf(a.on)?.on === b.id, B = KIT.map(k => [k, box(k)]);
  for (const [i, [a, p]] of B.entries()) for (const [b, q] of B.slice(i + 1)) if (!parent(a, b) && over(p, q) && p.y1 < q.y2 - .01 && p.y2 > q.y1 + .01) bad.push(a.id + ' · ' + b.id);
  assert.deepEqual(bad, [], '겹치는 가구');
  for (const [k, b] of B) { const out = k.on === 'ext' || k.ext; if (out) { assert.ok(!over(b, SITE, .02), '바깥 물건이 벽 속 ' + k.id); continue; }
    const r = ROOMS.find(r => b.x1 > r.x1 - .03 && b.x2 < r.x2 + .03 && b.z1 > r.z1 - .03 && b.z2 < r.z2 + .03) || (['unif', 'lockerDoor'].includes(k.id) && b.x1 > 9.8 && b.z1 > 64.6); assert.ok(r, '방 밖 ' + k.id + JSON.stringify(b)); assert.ok(b.y2 < D.CEIL + .02, '천장 ' + k.id + ' ' + b.y2); assert.ok(b.y1 >= -.001, k.id); }
  for (const [k, b] of B) if (k.on === 'w' || k.wallx) for (const o of ops) { if (/^gril/.test(k.id)) continue; const X = o.w.ax === 'x', near = X ? Math.min(Math.abs(b.z1 - o.w.at), Math.abs(b.z2 - o.w.at)) : Math.min(Math.abs(b.x1 - o.w.at), Math.abs(b.x2 - o.w.at)); if (near > .13) continue; const [p, q] = X ? [b.x1, b.x2] : [b.z1, b.z2]; assert.ok(!(p < o.b - .01 && q > o.a + .01 && b.y1 < o.y1 - .01 && b.y2 > o.y0 + .01), `${k.id} 이 ${o.id} 를 가린다`); }
  for (const s of STAY) for (const c of cols) if (!c[4].leaf && !c[4].deck) assert.ok(!over(s, { x1: c[0], x2: c[1], z1: c[2], z2: c[3] }), s.id + ' ' + JSON.stringify(c));
});
test('옛 상호작용 id 가 모두 새 자리를 갖고, 걸어가서 손이 닿는다 (벽 너머가 아니다)', async () => {
  const [annex, life, room, game] = await Promise.all(['guardAnnex.js', 'guardLife.js', 'guardRoom.js', 'game.js'].map(src));
  const spots = life.slice(life.indexOf('SPOTS = {'), life.indexOf('};', life.indexOf('SPOTS = {'))); for (const [, id] of spots.matchAll(/(\w+): \['/g)) assert.ok(ANCHORS[id], 'guardLife ' + id);
  for (const id of ['cab', 'fire', 'live', 'archive', 'ledger', 'cabinet', 'lost', 'roster', 'calendar', 'glocker', 'kettle', 'contacts', 'guarddoor', 'guardlog', 'guard_recorder', 'guardcctv', 'guardlight', 'gradio', 'glog', 'ts_guard', 'mtape_2', 'mailbox', 'guard_cctv', 'guard_gate_switch', 'eqKeyBox', 'look']) assert.ok(ANCHORS[id], id);
  for (const id of ['live', 'archive', 'ledger', 'cabinet', 'lost', 'roster', 'calendar', 'glocker', 'kettle', 'contacts']) assert.ok(annex.includes(`'${id}'`), '옛 코드에 없는 id ' + id); assert.ok(room.includes('guard_recorder') || game.includes('guard_recorder'));
  assert.ok(reach.length > 500);
  for (const [id, a] of Object.entries(ANCHORS)) { const s = reach.filter(([x, z]) => Math.hypot(x - a.x, z - a.z) <= a.r - .12 && !hitWall([x, z], [a.x, a.z], 1.3, 1.3) && (id === 'mailbox' || id === 'guarddoor' || inGuard(x, z))); assert.ok(s.length >= 6, `${id} 앞에 설 자리가 없다 (${s.length})`); }
  const V = Object.entries(ANCHORS); for (const [i, [n, a]] of V.entries()) for (const [m, b] of V.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) < .1) assert.fail(`자리가 겹친다 ${n} · ${m}`);
});
test('동선: 문 → 창구 · 관제 · 뒷방 · 온돌, 경비가 정문까지 걷는 길이 비어 있다', () => {
  for (const [n, L] of Object.entries(ROUTES)) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let j = 0; j <= k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, z = a[1] + (b[1] - a[1]) * j / k; assert.ok(walkable(x, z, .24, cols), `${n} ${x.toFixed(2)},${z.toFixed(2)}`); for (const [nm, x1, x2, z1, z2, h] of AROUND) if (h && !/짝/.test(nm)) assert.ok(!(x > x1 - .24 && x < x2 + .24 && z > z1 - .24 && z < z2 + .24), n + ' ' + nm); const l = leafRect(true); assert.ok(!(x > l.x1 - .2 && x < l.x2 + .2 && z > l.z1 && z < l.z2 + .2), n + ' 문짝'); } }
  for (const r of ROOMS) assert.ok(reach.some(([x, z]) => roomAt(x, z) === r), '못 들어가는 방 ' + r.id);
  assert.ok(walkable(STAND.x, STAND.z, .24, cols)); assert.ok(doorSweep(8.5, 67.3) && !doorSweep(8.5, 66.3) && !doorSweep(7.0, 67.9) && !doorSweep(9.6, 67.3));
});
test('창가 자리에서 정문 · 광장 · 산책로 · 운동장이 보인다', () => {
  for (const [n, x, y, z, id] of VIEWS) { const o = opening(id), X = o.wall.ax === 'x', t = X ? (o.wall.at - SEAT.z) / (z - SEAT.z) : (o.wall.at - SEAT.x) / (x - SEAT.x), u = X ? SEAT.x + (x - SEAT.x) * t : SEAT.z + (z - SEAT.z) * t, v = SEAT.eye + (y - SEAT.eye) * t; assert.ok(t > 0 && t < 1 && u > o.a + .05 && u < o.b - .05 && v > o.y0 + .05 && v < o.y1 - .05, `${n} ${u.toFixed(2)} ${v.toFixed(2)}`); assert.equal(hitWall([SEAT.x, SEAT.z], [x, z], SEAT.eye, y), null, n); }
});
test('전등 · 스위치 · 감지기 · 소화기 · 액자가 제자리(방 안 · 벽 위)에 있다', () => {
  for (const r of ['office', 'nook', 'keys', 'duty']) { assert.ok(LAMPS.some(l => l.room === r && roomAt(l.x, l.z)?.id === r), r); assert.ok(FIRE.heat.some(h => h.room === r && roomAt(h.x, h.z)?.id === r), r); }
  const sw = new Set(POWER.switches.map(s => s.id)); for (const l of LAMPS) assert.ok(sw.has(l.sw)); for (const s of POWER.switches) for (const o of ops) { const u = o.w.ax === 'x' ? s.x : s.z, d = Math.abs((o.w.ax === 'x' ? s.z : s.x) - o.w.at); if (d < .12) assert.ok(u < o.a - .02 || u > o.b + .02, s.id + ' ' + o.id); }
  assert.ok(FIRE.ext.length >= 1 && kitOf('receiver')); assert.equal(new Set(KIT.map(k => k.id)).size, KIT.length); assert.equal(ART.length, 3); assert.equal(SEATS[0].reserved, 'guard');
  assert.ok(POWER.circuits.some(c => c.id === 'ext:guard') && POWER.circuits.some(c => c.id === 'ext:cctv'));
});
test('옛 저장 자리: 새 벽 · 가구 속이면 가장 가까운 빈 바닥에 세운다 (갇히지 않는다)', () => {
  for (let x = SITE.x1 - .7; x < SITE.x2 + .7; x += .1) for (let z = SITE.z1 - .7; z < SITE.z2 + .7; z += .1) { const q = guardRest(x, z), at = q || { x, z, y: 0 }; assert.ok(walkable(at.x, at.z, .2, cols), `${x.toFixed(2)},${z.toFixed(2)}`);
    if (inGuard(x, z)) assert.ok(roomAt(at.x, at.z), `안에서 저장했으면 안쪽 ${x.toFixed(2)},${z.toFixed(2)}`); else assert.ok(!inGuard(at.x, at.z)); assert.equal(at.y > .1, roomAt(at.x, at.z)?.id === 'duty'); }
  assert.equal(guardRest(STAND.x, STAND.z), null); assert.equal(guardRest(0, 64), null);
});
test('멀리 있을 때 도는 정리 작업이 경비실을 빈 곳으로 보지 않는다 (문간에 수납장이 서던 것)', async () => {
  const g = await src('game.js'), cut = n => { const a = g.indexOf('async function ' + n); return g.slice(a, g.indexOf('\n}', a)); };
  for (const n of ['fixPhantoms', 'fixWallMounts', 'declutterInteractables']) assert.match(cut(n), /inGuard\(/, n);
  assert.match(cut('settleFloating'), /guardAnnex\?\.zones/);
});
test('모형이 늦게 붙는 빈 묶음은 정리(bake.js)에 걷히지 않게 표시한다 (열쇠보관함 왼쪽 문짝)', async () => {
  const a = await src('guardAnnex.js'); assert.match(a, /'GUARD_' \+ n; p\.userData\.dynamic = true; R\.add\(p\)/); assert.match(a, /doorPivot\.userData, KEEP/); assert.match(await src('bake.js'), /!o\.children\.length && !o\.userData\.dynamic/);
});
