import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { boxes, walk, touch, badText, fakeDom } from './hallWalk.mjs';

// 공동구 (tunnelPlan.js 설계 · tunnelBuild.js 시공 · b1Life.js 상호작용 · world.js 문 두 쌍): 본관 지하 펌프실 ↔ 수영장 기계실
fakeDom();
const THREE = await import('../vendor/three.module.js'), TUN = await import('../tunnelPlan.js'), { buildTunnel } = await import('../tunnelBuild.js'), B1 = await import('../b1Plan.js'), B1L = await import('../b1Life.js'), { b1Cols } = await import('../b1Build.js'), POOL = await import('../poolPlan.js'), { poolCols2 } = await import('../poolBuild.js');
const { T, LADDER, STAND, SPOTS, LAMPS, inTunnel, tunnelCols } = TUN, COLS = boxes(tunnelCols()), REACH = walk(COLS, STAND.pump, [27, 40.5, -44, -10]), read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

test('걷기: 펌프실 사다리에서 수영장 사다리까지 끊기지 않고 걸어가고, 벽 밖으로 새지 않는다', () => {
  assert.ok(REACH.some(p => Math.hypot(p[0] - STAND.pool[0], p[1] - STAND.pool[1]) < .1)); assert.deepEqual(REACH.filter(p => !inTunnel(p[0], p[1])), []); assert.ok(walk(COLS, STAND.pool, [27, 40.5, -44, -10]).some(p => Math.hypot(p[0] - STAND.pump[0], p[1] - STAND.pump[1]) < .1), '반대쪽');
  for (const k of ['pump', 'pool']) assert.ok(touch(COLS, REACH, LADDER[k][0], LADDER[k][1], 1, 1.25), '사다리 ' + k); const L = T.z0 - T.z2 + (T.x3 - T.x2); assert.ok(L > 38 && L < 46, '길이 ' + L); assert.ok(REACH.some(p => Math.abs(p[1] - TUN.GATE.z) < .1), '쇠창살문은 열려 있다');
});
test('겹침: 통로가 본관 지하 방 · 방공호와 겹치지 않고, 지하 방 이름표에서 공동구로 나온다', () => {
  for (const r of B1.ROOMS) assert.ok(r.x1 > T.x3 + .2 || r.x2 < T.x1 - .2 || r.z1 > T.z0 || r.z2 < T.z1, r.name); const S = B1.SHELTER; if (S) assert.ok(T.x1 - T.th > S.x2 - .01 || T.z0 < S.z1, '방공호');
  const m = B1.b1RoomAt(28.65, -25); assert.equal(m.name, '공동구'); assert.equal(m.type, 'tunnel'); assert.notEqual((B1.b1RoomAt(...B1.ANCHORS.ladder) || {}).name, '공동구'); assert.ok(!inTunnel(18, -15) && !inTunnel(28.65, -2.7));
  const F = { col: COLS, nodes: [] }; assert.equal(B1.safeSpot(F, 28.65, -30), null, '통로에 저장한 자리는 그대로'); assert.deepEqual(B1.safeSpot(F, 27.85, -30), STAND.pump, '배관 속이면 펌프실 쪽 끝으로');
});
test('문 두 쌍: 어느 쪽에서든 오가고, 내리는 자리는 막히지 않은 바닥이며 문 앞이다 · 수영장 뚜껑은 지하 열쇠를 따른다', async () => {
  const [w, g] = await Promise.all(['world.js', 'game.js'].map(read)), src = w.slice(w.indexOf('{ const U = buildTunnel('), w.indexOf('{ const [x, z] = A.hatch;')), doors = [], up = [];
  { const l = w.split('\n').find(l => l.includes("'사다리 오르기 (공동구)'")); new Function('doors', 'A', 'TUN', 'z', l.match(/doors\.push\(.*\);/)[0])(up, B1.ANCHORS, STAND, B1.ANCHORS.ladder[1]); }
  const A = B1.ANCHORS, F = { interior: new THREE.Group(), col: [] }; let made = 0; const env = { doors, A, TUN: STAND, TUN_LAD: LADDER, F, buildTunnel: (...q) => { made++; return buildTunnel(...q); }, mBase: new THREE.MeshStandardMaterial(), poolAt: POOL.siteAt, POOL_AT: POOL.ANCHORS, col: (x1, x2, z1, z2, wall, h) => F.col.push({ x1, x2, z1, z2, wall, h }) };
  new Function(...Object.keys(env), src)(...Object.values(env));
  const all = [...up, ...doors]; assert.equal(made, 1); assert.equal(all.length, 4, all.map(d => d.label).join()); const [pump, down, rise, lid] = all, pc = boxes(poolCols2()), [sx, sz] = [POOL.SITE.cx, POOL.SITE.cz], mech = walk(pc, [-9.0, 17.6], [-12, -6, 11.5, 19]), b1 = boxes(b1Cols(true)), pr = B1.room('pump'), inB1 = walk(b1, [30.2, A.ladder[1]], [pr.x1, pr.x2, pr.z1, pr.z2]);
  assert.deepEqual([pump.floor, pump.to.floor, down.floor, down.to.floor, rise.floor, rise.to.floor, lid.floor, lid.to.floor], [4, 4, 4, 4, 4, 0, 0, 4]); assert.equal(lid.needB1, true);
  assert.ok(inB1.length > 200 && inB1.some(p => Math.hypot(p[0] - down.to.x, p[1] - down.to.z) < .1), '펌프실 내리는 자리'); assert.ok(inB1.some(p => Math.hypot(p[0] - pump.x, p[1] - pump.z) < pump.r - .1), '펌프실 사다리 앞');
  for (const d of [pump, lid]) assert.ok(REACH.some(p => Math.hypot(p[0] - d.to.x, p[1] - d.to.z) < .1), d.label); assert.ok(mech.some(p => Math.hypot(p[0] - rise.to.x + sx, p[1] - rise.to.z + sz) < .1 && p[2] === 0), '기계실 내리는 자리'); assert.ok(mech.some(p => Math.hypot(p[0] - lid.x + sx, p[1] - lid.z + sz) < lid.r - .2), '뚜껑 앞'); assert.match(g, /q\.life === 'shaft'\); if \(lid\) lid\.after = \{ get done\(\) \{ return !FL\.b1Open; \} \}/, '지하가 열린 뒤에는 뚜껑 앞에서 내려가기가 뜬다');
  assert.deepEqual(F.col.map(c => [c.x1, c.x2, c.z1, c.z2, c.h]), tunnelCols().map(c => [...c.slice(0, 4), c[4].h]), '벽 충돌이 지하층에 들어간다'); assert.ok(F.col.every(c => !!c.wall === (c.h == null))); assert.match(g, /needB1/); assert.doesNotMatch(w, /지하 펌프실\)', to: \{ floor: 6/);
});
test('조사: 네 자리 모두 손이 닿고, 네 언어 글이 있고, 지하 상호작용에 들어 있다', () => {
  assert.deepEqual(SPOTS.map(s => s[0]), ['tgate', 'tpipe', 'tmark', 'tcab']); for (const [k, x, z, h, r] of SPOTS) { assert.ok(touch(COLS, REACH, x, z, h, r - .05), k); assert.ok(TUN.TXT[k] && TUN.MSG[k].length >= 1, k); assert.ok(B1L.TXT[k] && B1L.MSG[k], 'b1Life ' + k); }
  assert.deepEqual(badText([TUN.TXT, TUN.MSG]), []); assert.doesNotMatch(JSON.stringify([TUN.TXT, TUN.MSG]), /시신|주검|사체|1998|10년|ten years/);
});
test('시공: 실시간 조명 없이 그리기 여덟 번 안쪽, 켜진 전구만 빛나고, 메시가 통로 둘레를 벗어나지 않는다', () => {
  const root = new THREE.Group(), U = buildTunnel(root, { conc: new THREE.MeshStandardMaterial() }), M = []; let light = 0; root.traverse(o => { if (o.isLight) light++; if (o.isMesh) M.push(o); }); assert.equal(light, 0); assert.ok(M.length >= 5 && M.length <= 8, M.map(m => m.name).join()); assert.equal(U.cols.length, tunnelCols().length);
  const b = new THREE.Box3(); for (const m of M) if (!/halo$/.test(m.name)) b.expandByObject(m);   // 빛무리 판은 벽 속으로 넘어가도 벽에 가린다
  assert.ok(b.min.x > T.x1 - .3 && b.max.x < T.x3 + .3 && b.min.z > T.z1 - .3 && b.max.z < T.z0 + .3, JSON.stringify(b)); assert.ok(b.max.y < T.H + .1); for (const m of M) { m.geometry.computeBoundingSphere(); assert.ok(Number.isFinite(m.geometry.boundingSphere.radius), m.name); } assert.ok(LAMPS.some(l => l[2]) && LAMPS.some(l => !l[2])); for (const [x, z] of LAMPS) assert.ok(inTunnel(x, z));
});
