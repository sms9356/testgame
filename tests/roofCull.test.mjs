import test from 'node:test'; import assert from 'node:assert/strict';
import { zoneOf, P6C } from '../interiorCull.js';
// 본관과 같은 4층 상자 — 옥상에 서면 교정이 열리고, 맨 위층 실내는 예전 그대로
const Q = { x0: -49.5, x1: 49.5, z0: -3.6, z1: 10, y0: -.5, y1: 14.6, base: 0, fh: 3.6, n: 4, stairs: [], doors: [] };
test('옥상에 서면(눈높이 = 슬래브 + 1.6m) 바깥이 다 열린다', () => {
  const r = zoneOf([Q], 0, 14.4 + 1.6, 3, null); assert.equal(r.roof, true); assert.equal(r.rev, P6C.R_OPEN); assert.equal(r.open, true);
});
test('맨 위층 실내는 옥상으로 치지 않는다', () => {
  const r = zoneOf([Q], 0, 10.8 + 1.6, 3, null); assert.ok(!r.roof); assert.equal(r.st, 3); assert.equal(r.rev, P6C.R_IN);
});
