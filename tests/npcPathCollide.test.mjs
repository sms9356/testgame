// NPC 길이 충돌 상자를 뚫지 않는다: 층마다 (복도 + 교실 + 문 틈 + 기둥 + 얇은 벽) 상자 배치로 걷기 격자 → A* (시야 직선화 포함)
//   무작위 출발 · 도착 쌍 수백 개의 경로를 5cm 간격으로 짚어 몸(반지름 0.12m)이 상자에 들어가는 점이 하나도 없어야 한다
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNavGrid, buildNavGrid, astar } from '../npcAI.js';

// 층 배치 (본관 한 층 흉내): 남쪽 교실 줄 · 북쪽 복도 · 교실 칸막이 벽(0.2m) · 복도 쪽 벽에 문(1m) · 기둥 · 복도 사물함
function floorBoxes(seed) {
  const B = [], wall = (x1, x2, z1, z2) => B.push({ x1, x2, z1, z2 });
  const L = 60, zN = -3.6, zS = 10;
  wall(-L / 2 - .2, L / 2 + .2, zS, zS + .2); wall(-L / 2 - .2, L / 2 + .2, zN - .2, zN); wall(-L / 2 - .2, -L / 2, zN, zS); wall(L / 2, L / 2 + .2, zN, zS);
  for (let x = -L / 2 + 9; x < L / 2; x += 9) wall(x - .1, x + .1, 0, zS);   // 교실 칸막이
  for (let x = -L / 2; x < L / 2 - 1; x += 9) { const d = x + 1.2 + ((seed * 7 + x) % 3 + 3) % 3 * .9; wall(x, d, -.1, .1); wall(d + 1.0, x + 9, -.1, .1); }   // 복도 벽 + 문 1m
  for (let x = -L / 2 + 4.5; x < L / 2; x += 9) wall(x - .3, x + .3, zN, zN + .45);   // 복도 기둥
  for (let k = 0; k < 6; k++) { const cx = -25 + k * 9 + (seed % 3), cz = 3 + (k % 3) * 2; wall(cx, cx + 1.4, cz, cz + .7); }   // 교실 책상 묶음
  wall(10, 13, zN + .05, zN + .4);   // 사물함
  return { B, box: { x0: -L / 2 - 1, z0: zN - 1, x1: L / 2 + 1, z1: zS + 1 } };
}
const R = .3;   // 격자 여유 (npcAI walkFor 와 같은 0.3m)
const near = (B, x, z, r) => B.some(c => { const cx = Math.max(c.x1, Math.min(x, c.x2)), cz = Math.max(c.z1, Math.min(z, c.z2)); return (x - cx) ** 2 + (z - cz) ** 2 < r * r; });

for (const seed of [0, 1, 2]) test(`층 ${seed + 1}: A* 경로가 충돌 상자를 뚫지 않는다 (몸 반지름 0.12m)`, () => {
  const { B, box } = floorBoxes(seed), G = createNavGrid({ ...box, cell: .3 });
  buildNavGrid(G, (x, z) => !near(B, x, z, R));
  const free = []; for (let i = 0; i < G.w.length; i++) if (G.w[i]) free.push(i);
  let s = 12345 + seed, paths = 0, bad = []; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = new Float32Array(256);
  const cx = c => G.x0 + (c % G.nx + .5) * G.cell, cz = c => G.z0 + (((c / G.nx) | 0) + .5) * G.cell;
  const t0 = performance.now();
  for (let k = 0; k < 300; k++) {
    const a = free[(rnd() * free.length) | 0], c = free[(rnd() * free.length) | 0], n = astar(G, cx(a), cz(a), cx(c), cz(c), out); if (!n) continue; paths++;
    let px = cx(a), pz = cz(a);
    for (let i = 0; i < n; i++) { const qx = out[i * 2], qz = out[i * 2 + 1], m = Math.ceil(Math.hypot(qx - px, qz - pz) / .05);
      for (let j = 1; j <= m; j++) { const x = px + (qx - px) * j / m, z = pz + (qz - pz) * j / m; if (near(B, x, z, .12)) { bad.push([k, +x.toFixed(2), +z.toFixed(2)]); break; } }
      px = qx; pz = qz; }
  }
  const ms = (performance.now() - t0) / Math.max(1, paths);
  assert.ok(paths > 200, `경로 ${paths}`);
  assert.deepEqual(bad.slice(0, 5), [], `뚫는 경로 ${bad.length}/${paths}`);
  assert.ok(ms < 20, `경로 하나 ${ms.toFixed(2)}ms`);
});

import { slideTo } from '../npcAI.js';
test('벽 미끄러짐: 벽으로 들어가는 걸음은 벽을 따라 미끄러지고, 막다른 곳에선 멈춘다 · 격자 밖 출발은 벽 속으로 못 간다', () => {
  // x ≥ 5 는 벽
  const env = { walkable: (f, x, z) => x < 5 && z < 9, core: (f, x, z) => x < 5.2 };
  const n = { f: 0, x: 4.8, z: 0 };
  assert.equal(slideTo(n, 5.1, .3, env), true); assert.equal(n.x, 4.8); assert.equal(n.z, .3);   // z 로만 미끄러짐
  n.z = 8.9; assert.equal(slideTo(n, 5.1, 9.1, env), false); assert.deepEqual([n.x, n.z], [4.8, 8.9]);   // 모서리: 멈춤
  const m = { f: 0, x: 5.1, z: 0 };   // 여유 칸(격자 밖)에서 출발
  assert.equal(slideTo(m, 5.0, 0, env), true); assert.equal(slideTo(m, 5.5, 0, env), false, '벽 속으로는 못 감');
});
