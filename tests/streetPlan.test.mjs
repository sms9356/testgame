// 인도 · 가로등 설계 v3 (streetPlan.js): 길은 문에서 문으로 이어지고, 등은 길 옆 · 건물 밖에 고르게 선다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NET, CROSS, TACTILE, LAMPS } from '../streetPlan.js';
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const fac = await rd('facilityRebuild.js'), i = fac.indexOf('export const ZONES = {'), a = fac.indexOf('{', i), { SITE: CAFE_SITE } = await import('../cafePlan.js'), GYMP = await import('../gymPlan.js'), AUDP = await import('../audPlan.js'), POOLP = await import('../poolPlan.js');
const ZONES = new Function('CAFE_SITE', 'GYM_SITE', 'POOL_SITE', 'AUD_SITE', 'return ' + fac.slice(a, fac.indexOf('\n};', a) + 2))(CAFE_SITE, GYMP.SITE, POOLP.SITE, AUDP.SITE);
const B = [...Object.values(ZONES).map(Z => [Z.cx - Z.W / 2, Z.cx + Z.W / 2, Z.cz - Z.D / 2, Z.cz + Z.D / 2]), [-49, 49, -4, 10]];   // 시설 + 본관
const hit = (p, q) => p[0] < q[1] - .01 && p[1] > q[0] + .01 && p[2] < q[3] - .01 && p[3] > q[2] + .01, pole = LAMPS.filter(l => l[4] !== 'canopy');

test('길 종류는 셋뿐이고 모든 길이 하나로 이어진다 (외딴 길 · 막다른 섬 없음)', () => {
  for (const r of NET) { assert.ok(['road', 'plaza', 'walk'].includes(r[4])); assert.ok(r[1] > r[0] && r[3] > r[2], String(r)); }
  const t = (p, q) => p[0] <= q[1] + .3 && p[1] >= q[0] - .3 && p[2] <= q[3] + .3 && p[3] >= q[2] - .3, seen = new Set([0]), go = [0];
  while (go.length) { const c = go.pop(); NET.forEach((q, k) => { if (!seen.has(k) && t(NET[c], q)) { seen.add(k); go.push(k); } }); }
  assert.deepEqual(NET.filter((_, k) => !seen.has(k)), []);
});
test('건물 현관마다 길이 닿는다', () => {
  const D = { 정문: [0, 68], 본관: [-3, 11.5], 본관뒤: [-3, -5], 급식실: [-54, 12], 급식실조리원: [-54, 4.2], 급식실비상구: [-61.9, 25.8], 청운학사: [-87.5, -33.5], 역사관: [-89, -9.3], 과학천문관: [-89, 23.4], 학생회관: [-88, 50], 대강당: AUDP.siteAt([20.6, 0]), 도서관: [72, 39], 체육관: GYMP.siteAt([-15, 15.3]), 수영장: POOLP.siteAt([1.8, 23.6]), 수영장경사로: POOLP.siteAt([14.4, 20.6]), 매점: [63.2, 22.4] };
  for (const [n, [x, z]] of Object.entries(D)) assert.ok(NET.some(r => x >= r[0] - .6 && x <= r[1] + .6 && z >= r[2] - .6 && z <= r[3] + .6), n);
});
test('새 체육관 · 수영장 자리에는 길이 지나가지 않고, 두 건물은 서로 떨어져 있다', () => {
  const box = P => [P.SITE.cx - P.SITE.W / 2, P.SITE.cx + P.SITE.W / 2, P.SITE.cz - P.SITE.D / 2, P.SITE.cz + P.SITE.D / 2], g = box(GYMP), p = box(POOLP); for (const b of [g, p]) assert.deepEqual(NET.filter(r => hit(b, r)), [], String(b));
  assert.ok(g[0] - p[1] >= 6, '건물 사이 ' + (g[0] - p[1])); assert.deepEqual([ZONES.gym, ZONES.pool], [GYMP.SITE, POOLP.SITE]);
});
test('횡단보도 · 점자블록은 길 위에만 있다', () => {
  for (const c of CROSS) assert.ok(NET.some(r => r[4] === 'road' && c[0] >= r[0] - .01 && c[1] <= r[1] + .01 && c[2] >= r[2] - .01 && c[3] <= r[3] + .01), '횡단보도 ' + c);
  for (const c of TACTILE) { const x = (c[0] + c[1]) / 2, z = (c[2] + c[3]) / 2; assert.ok(NET.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]), '점자블록 ' + c); }
});
test('가로등은 길 위 · 건물 속에 서지 않고, 길에서 1.5m 안에서 길 쪽을 비춘다', () => {
  for (const [x, z, dx, dz] of pole) { const p = [x - .16, x + .16, z - .16, z + .16];
    assert.deepEqual(NET.filter(r => hit(p, r) && !(r[4] === 'plaza' && Math.min(x - r[0], r[1] - x, z - r[2], r[3] - z) < .8)), [], /* 앞마당은 가장자리 80cm 안까지 */ `(${x}, ${z}) 길 위`); assert.deepEqual(B.filter(r => hit(p, r)), [], `(${x}, ${z}) 건물 속`);
    assert.equal(Math.abs(dx) + Math.abs(dz), 1); if (x === 33) continue; /* 제1주차장을 비추는 등 */ assert.ok(NET.some(r => { const q = [x + dx * 1.5, z + dz * 1.5]; return q[0] > r[0] && q[0] < r[1] && q[1] > r[2] && q[1] < r[3]; }), `(${x}, ${z}) 가 길을 비추지 않음`); }
});
test('등끼리 겹치지 않고(6m 이상), 긴 길에 26m 넘는 빈 구간이 없다', () => {
  pole.forEach((p, k) => pole.slice(k + 1).forEach(q => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 6, `${p} ↔ ${q}`)));
  for (const r of NET) { const ax = r[1] - r[0] >= r[3] - r[2], L = ax ? r[1] - r[0] : r[3] - r[2]; if (L < 30) continue;
    for (let s = 4; s < L - 4; s += 2) { const x = ax ? r[0] + s : (r[0] + r[1]) / 2, z = ax ? (r[2] + r[3]) / 2 : r[2] + s; assert.ok(LAMPS.some(l => Math.hypot(l[0] - x, l[1] - z) < 13.5), `어두운 구간 (${x.toFixed(1)}, ${z.toFixed(1)})`); } }
});
test('까는 곳 · 세우는 곳 · 지도가 모두 같은 설계를 쓴다', async () => {
  const [p, s, v, m, e, g] = await Promise.all(['campusPaths.js', 'streetV2.js', 'campusVisuals.js', 'map.js', 'electrical.js', 'megaCampus15000.js'].map(rd));
  for (const t of [p, s, v]) assert.match(t, /from '\.\/streetPlan\.js/); assert.match(m, /k === 'road'/); assert.match(e, /onStreet/); assert.doesNotMatch(g, /addStreetLamp\(/);
});
