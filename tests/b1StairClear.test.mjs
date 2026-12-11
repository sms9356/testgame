import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { b1PourBoxes, stairCols } from '../b1StairGeom.js';

// B1 진입 계단: 복도 철문(cx−1 ~ cx+1)에서 1번 비행 발치(z −2.9)까지 B1 바닥 높이 통로가 비어 있어야 한다
//   (v465 재타설의 꼭대기 층참이 바닥부터 FH 까지 통짜 콘크리트라 통로를 막아, 문으로 들어서면 계단 옆면만 보였다)
const w = await readFile(new URL('../world.js', import.meta.url), 'utf8'), g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
const FH = +w.match(/export const FH = ([\d.]+)/)[1], cx = 0, LND = FH / 2, run = +w.match(/n = 10, run = ([\d.]+), LND = FH \/ 2/)[1];
const WALK = { x1: cx - 3.8, x2: cx + .95, z1: -2.88, z2: -1.76, y1: .02, y2: 2.2 };   // 문 → 1번 비행 발치 (사람 키 + 여유)
const hits = (b, R) => b[0] < R.x2 && b[1] > R.x1 && b[2] < R.y2 && b[3] > R.y1 && b[4] < R.z2 && b[5] > R.z1;

test('B1 계단 통로: 계단 콘크리트 · 디딤판 · 논슬립 어느 것도 문 → 1번 비행 발치 통로를 막지 않는다', () => {
  const G = b1PourBoxes({ cx, FH, LND, run });
  for (const k of ['pour', 'caps', 'ns']) { const bad = G[k].filter(b => hits(b, WALK)); assert.deepEqual(bad, [], k + ' 가 통로를 막는다'); }
  const top = G.pour.find(b => b[0] === G.x2a && b[5] === -1.9); assert.ok(top && top[2] >= FH - .4, '꼭대기 층참은 FH 아래 판만');
  const foot = G.pour.filter(b => b[0] === G.x1a && b[5] === G.zS); assert.equal(foot.length, 1); assert.ok(foot[0][3] <= .21, '1번 비행 첫 단은 한 단 높이');
});

test('B1 계단 통로: 보행 충돌 상자가 통로에 없다 (중앙벽 · 2번 비행 옆벽은 z −2.9 에서 끝난다)', () => {
  const z0 = +w.match(/const W = 1\.3, [^\n]*z0 = (-?[\d.]+)/)[1];
  for (const [x1, x2, z1, z2] of stairCols(cx, z0, true)) assert.ok(!(x1 < WALK.x2 && x2 > WALK.x1 && z1 < WALK.z2 && z2 > WALK.z1), `충돌 ${[x1, x2, z1, z2]}`);
  assert.match(w, /G = b1PourBoxes\(\{ cx, FH, LND, run, n \}\)/); assert.match(w, /for \(const \[x1, x2, z1, z2\] of stairCols\(cx, z0, hasUp\)\) col\(x1, x2, z1, z2\);/);
  assert.match(w, /wallSeg\(cx - 1, cx \+ 1, -1\.75, -1\.45, 2\.4, CH\);/, '복도 쪽 문 (cx±1, 높이 2.4)');
});

test('B1 계단 통로: 보행 높이 함수 — 통로는 바닥 높이, 1번 비행 발치에서 한 단씩 오른다', () => {
  const src = g.slice(g.indexOf('function stairH('), g.indexOf('function stairStep('));
  const STK = .2 / .48, SZB = -2.9, SZL = -7.7, SLND = FH / 2;
  const stairH = new Function('F', 'x', 'z', 'SZB', 'SZL', 'SLND', 'STK', 'FH', src.replace(/^function stairH\(F, x, z\) \{/, '').replace(/\}\s*$/, ''));
  const h = (x, z) => stairH({ stairCx: cx, f: 4 }, x, z, SZB, SZL, SLND, STK, FH);
  for (let x = WALK.x1; x <= WALK.x2; x += .1) assert.equal(h(x, -2.4), null, `통로 x ${x.toFixed(2)} 는 바닥`);
  assert.ok(h(cx - 3.2, SZB - .05) < .34);
});
