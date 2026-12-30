// 경비실 자리: guardRoomLayout.js 는 guardPlan.js 를 옛 이름으로 이어 주는 다리 — 정문 · 담 · 지도 · 게임이 모두 같은 자리를 쓴다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import { GUARD_LAYOUT as G, GUARD_SPUR as S } from '../guardRoomLayout.js'; import { SITE, SEAT, DOOR, ANCHORS, ROOF, leafRect, inGuard } from '../guardPlan.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' != ' + b), hit = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.z1 < b.z2 && a.z2 > b.z1;
test('다리: 가운데 · 크기 · 문 · 의자 · 스위치가 설계와 같다', () => {
  near(G.cx, SITE.cx); near(G.cz, SITE.cz); near(G.width, SITE.W); near(G.depth, SITE.D); near(G.originX, SITE.x1); near(G.originZ, SITE.z2); near(G.seat.x, SEAT.x); near(G.seat.z, SEAT.z);
  for (const [k, id] of [['cctv', 'guardcctv'], ['log', 'guardlog'], ['lightSwitch', 'guardlight'], ['gateSwitch', 'guard_gate_switch']]) { assert.ok(Math.hypot(G[k].x - ANCHORS[id].x, G[k].z - ANCHORS[id].z) < .15, k); assert.ok(inGuard(G[k].x, G[k].z), k); }
});
test('건물 · 지붕 · 열린 문 · 진입 포장이 정문 기둥과 담을 비켜 간다', () => {
  const gate = [{ x1: -50, x2: -4.5, z1: 69.75, z2: 70.25 }, { x1: 4.5, x2: 50, z1: 69.75, z2: 70.25 }, ...[-4.5, 4.5].map(x => ({ x1: x - .8, x2: x + .8, z1: 69.2, z2: 70.8 }))], e = .4, roof = { x1: SITE.x1 - e, x2: SITE.x2 + e, z1: SITE.z1 - e, z2: SITE.z2 + e };
  for (const s of [roof, leafRect(true), ...[].concat(S)]) for (const g of gate) assert.equal(hit(s, g), false, JSON.stringify(s)); assert.ok(SITE.x1 > 4.4, '정문 차로 밖'); assert.ok(ROOF);
  const mx = [].concat(S); assert.ok(mx.some(s => s.z1 <= SITE.z2 + .2 && s.x1 < ANCHORS.guarddoor.x && s.x2 > ANCHORS.guarddoor.x), '포장이 문까지 닿는다');
});
test('세계 · 지도 · 게임이 새 자리를 쓰고, 옛 건물의 흔적이 없다', async () => {
  const [world, map, game, budget, annex] = await Promise.all(['world.js', 'map.js', 'game.js', 'exteriorRenderBudget.js', 'guardAnnex.js'].map(f => readFile(new URL('../' + f, import.meta.url), 'utf8')));
  assert.ok(world.includes('GUARD_SPUR.x1, GUARD_SPUR.x2, GUARD_SPUR.z1, GUARD_SPUR.z2')); assert.ok(world.includes('buildGuardAnnex(')); assert.ok(map.includes('GUARD_LAYOUT')); assert.ok(game.includes('shouldStreamGuardCctv(P,state,GUARD_LAYOUT)')); assert.ok(budget.includes('room.width'));
  for (const s of [world, map, game, annex]) for (const w of ['__oldGuard', 'guardRoomV6', 'assets/guardroom', '경비동']) assert.ok(!s.includes(w), w); assert.ok(DOOR.hx > SITE.x1);
});
