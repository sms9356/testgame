import test from 'node:test';
import assert from 'node:assert/strict';

// 본관 지하 계단실을 실제 건물 데이터(buildMainBuilding 의 보행면 · 충돌 상자 + 쇠창살 문)로 걸어 본다 (v560)
//   1층 복도 → 쇠창살 문 → 첫째 비행 → 계단참 → 둘째 비행 → 전실 → 방화문 앞까지, 끊긴 단 · 허공 · 머리 부딪힘이 없어야 한다
const noop = () => {};
const ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }),
  createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = {}; this.width = 300; this.height = 150; this.dataset = {}; } getContext(k) { return k === '2d' ? (this._c || (this._c = ctx2d(this))) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} appendChild(c) { return c; } }
globalThis.document ??= { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), documentElement: new El('html'), addEventListener: noop, querySelector: () => null, getElementById: () => null };
globalThis.window ??= globalThis; globalThis.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.Image ??= class extends El { constructor() { super('img'); } }; globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
const ST = await import('../b1Stair.js'), { S, DOOR, GATE, GATE_COL, PASS } = ST, MB = await import('../rebuild/mainBuilding.js');
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };
const M = MB.buildMainBuilding({ southEntry: true, roofStair: true, centerStair: 'east', bridge: true }); globalThis.setInterval = si0;

// rebuildGame.js 의 보행 규칙: 땅 = 발 + .45m 아래에서 가장 높은 보행면, 벽 = 키 1.7m 몸통과 겹치는 충돌 상자 (반지름 .3)
const G = .05, R = .3, BOX = { x1: .5, x2: 8.5, z1: -3.4, z2: 7 };
const near = c => c.x2 > BOX.x1 - 1 && c.x1 < BOX.x2 + 1 && c.z2 > BOX.z1 - 1 && c.z1 < BOX.z2 + 1, WALK = M.walk.filter(near), COL = M.col.filter(near);
const heights = (x, z) => WALK.filter(w => x >= w.x1 && x <= w.x2 && z >= w.z1 && z <= w.z2).map(w => typeof w.h === 'function' ? w.h(x, z) : w.h).filter(Number.isFinite);
const ground = (x, z, f) => { let b = null; for (const h of heights(x, z)) if (h <= f + .45 && (b == null || h > b)) b = h; return b; };
function walk(x0, z0, f0, cols) {
  const list = [...COL, ...cols], hit = (x, z, y) => list.some(c => !c.off && x + R > c.x1 && x - R < c.x2 && z + R > c.z1 && z - R < c.z2 && y + 1.7 > c.y1 + .001 && y + .35 < c.y2), key = (i, j, f) => `${i},${j},${Math.round(f * 100)}`, q = [[Math.round(x0 / G), Math.round(z0 / G), f0]], seen = new Map([[key(...q[0]), [x0, z0, f0]]]), bad = [];
  while (q.length) { const [i, j, f] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (x < BOX.x1 || x > BOX.x2 || z < BOX.z1 || z > BOX.z2 || f > 4) continue;
    const g = ground(x, z, f); if (g == null) { if (f < -.05) bad.push(`땅 없음 ${x.toFixed(2)},${z.toFixed(2)} 발 ${f.toFixed(2)}`); if (Math.abs(f) > .3) continue; } const y = g ?? 0; if (y - f > .5 || hit(x, z, Math.max(f, y))) continue; if (f - y > .34) bad.push(`낙차 ${(f - y).toFixed(2)} ${x.toFixed(2)},${z.toFixed(2)}`);
    const k = key(a, b, y); if (seen.has(k)) continue; seen.set(k, [x, z, y]); q.push([a, b, y]); } }
  return { pts: [...seen.values()], bad };
}
const OPEN = walk(6, -1, 0, GATE_COL.open), SHUT = walk(6, -1, 0, GATE_COL.closed), at = (W, x, z, y, r = .08) => W.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < r && Math.abs(p[2] - y) < .01);

test('문이 열리면 1층 복도에서 전실 방화문 앞까지 걸어서 닿고, 거꾸로도 걸어 올라온다', () => {
  assert.ok(at(OPEN, PASS.hall.x, PASS.hall.z, S.BOT), '방화문 앞'); assert.ok(at(OPEN, 4.5, 4.9, S.LAND), '계단참'); assert.ok(at(OPEN, 3, 1, ST.step2(1)), '둘째 비행'); assert.ok(at(OPEN, 6, 3, ST.step1(3)), '첫째 비행'); assert.deepEqual([...new Set(OPEN.bad)].slice(0, 8), []);
  const back = walk(PASS.hall.x, PASS.hall.z, S.BOT, GATE_COL.open); assert.ok(at(back, 6, -1, 0), '1층 복도로'); assert.deepEqual([...new Set(back.bad)].slice(0, 8), []);
});
test('문이 닫혀 있으면 지하로 내려가지 못하고, 안쪽에서도 갇히지 않게 문 앞까지 다가설 수 있다', () => {
  assert.equal(SHUT.pts.filter(p => p[2] < -.05).length, 0); assert.ok(!SHUT.pts.some(p => p[0] > S.p2 && p[1] > GATE.z && p[2] < .3), '닫힌 문 너머'); assert.ok(at(SHUT, GATE.x, 0, 0, .12), '문 앞');
  const inside = walk(PASS.hall.x, PASS.hall.z, S.BOT, GATE_COL.closed); assert.ok(!inside.pts.some(p => p[1] < GATE.z - .1 && p[2] > -.1)); assert.ok(inside.pts.some(p => Math.hypot(p[0] - GATE.x, p[1] - GATE.z) < 1.0 && p[2] > -.4), '안쪽 문 앞');
});
test('위층으로 오르는 계단은 그대로다: 닫힌 문 옆으로 2층까지 걸어 올라간다', () => { assert.ok(at(SHUT, 3, 4.9, 1.8, .1) || SHUT.pts.some(p => p[1] > 4.3 && Math.abs(p[2] - 1.8) < .02), '오름 계단참'); assert.ok(SHUT.pts.some(p => p[2] > 3.55), '2층'); });
test('머리 위: 지하로 내려가는 길 어디서나 2.1m 넘게 비어 있다', () => {
  const low = OPEN.pts.filter(p => p[2] < -.05); assert.ok(low.length > 4000, String(low.length)); let min = 9; for (const [x, z, y] of low) { const up = heights(x, z).filter(h => h > y + 1).sort((a, b) => a - b)[0]; if (up != null) min = Math.min(min, up - .2 - y); } assert.ok(min >= 2.1, `가장 낮은 곳 ${min.toFixed(2)}`);
});
test('구역 판정: 걸어서 닿는 지하 계단 자리는 모두 계단실 안이고, 저장 자리 높이 함수와 실제 땅이 같다', () => {
  for (const [x, z, y] of OPEN.pts) { if (y >= -.05) { assert.ok(!ST.below(x, z, y)); continue; } assert.ok(ST.inWell(x, z), `${x.toFixed(2)},${z.toFixed(2)}`); assert.ok(ST.below(x, z, y)); assert.ok(Math.abs(ST.floorAt(x, z) - y) < 1e-6 || Math.abs(z - S.zA) < .06 || Math.abs(z - S.zB) < .06, `${x.toFixed(2)},${z.toFixed(2)} ${y}`); }
  assert.ok(!OPEN.pts.some(p => p[1] > S.zS), '계단참 뒤 창고 · 벽 너머로 새지 않는다'); assert.ok(!OPEN.pts.some(p => p[2] < -.05 && p[0] > S.p2 && p[1] > S.zA + .2 && p[2] < S.LAND - .1), '계단 밑 창고로 들어가지 않는다');
});
test('1층 바닥: 계단 구멍 둘레의 본관 충돌 상자가 지하 계단에 튀어나와 길을 막지 않는다', () => {
  const D = DOOR.x, clear = (x, z, y) => !COL.some(c => !c.off && !c.b1 && x + R > c.x1 && x - R < c.x2 && z + R > c.z1 && z - R < c.z2 && y + 1.7 > c.y1 + .001 && y + .35 < c.y2); for (let z = S.zN + .35; z < S.zA - .7; z += .1) assert.ok(clear(D, z, S.BOT), `전실 ${z.toFixed(2)}`);
});
