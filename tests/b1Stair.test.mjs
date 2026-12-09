import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 1층 중앙 계단 구덩이 철문 ↔ B1 계단실: 자물쇠는 1층 철문 하나에만, B1 옛 계단실 → 복도 철문은 새 본관에서 늘 열림
const g = await readFile(new URL('../game.js', import.meta.url), 'utf8');

test('1층 B1 철문(RBG.b1Door)은 열쇠 전에는 자물쇠 상호작용으로 돌린다', () => {
  assert.match(g, /if \(RBG && d === RBG\.b1Door && !FL\.b1Open\) \{ const bp = world\.props\.find\(q => q\.kind === 'b1door'\); if \(bp\) \{ useProp\(bp\); return; \} \}/);
});

test('새 본관에서는 B1 옛 계단실 철문 충돌체를 끄고 그 조사 지점을 치운다 (내려가자마자 갇히던 버그)', () => {
  assert.match(g, /clear\(\) \{ rect\.off = true; F\.walls = F\.walls\.filter\(r => r !== rect\);/);
  assert.match(g, /const rel = \(\) => \{ if \(B1D && !B1D\.newGate\) \{ B1D\.newGate = true; B1D\.clear\(\); for \(const q of world\.props\) if \(q\.kind === 'b1door'\) \{ q\.floor = -9;/);
});

test('B1 계단 높이 함수: 1번 비행(서쪽) 아래 끝은 바닥 높이, 2번 비행 꼭대기는 한 층 위 — 걸어서 1층으로 이어진다', () => {
  const src = g.slice(g.indexOf('function stairH('), g.indexOf('function stairStep('));
  const STK = .2 / .48, SZB = -2.9, SZL = -7.7, FH = 3.6, SLND = FH / 2;
  assert.match(g, /const STK = \.2 \/ \.48, SZB = -2\.9, SZL = -7\.7, SLND = FH \/ 2;/);
  const stairH = new Function('F', 'x', 'z', 'SZB', 'SZL', 'SLND', 'STK', 'FH', src.replace(/^function stairH\(F, x, z\) \{/, '').replace(/\}\s*$/, ''));
  const F = { stairCx: 0, f: 4 }, h = (x, z) => stairH(F, x, z, SZB, SZL, SLND, STK, FH);
  assert.ok(h(-3.2, SZB - .05) < .34, '1번 비행 입구는 한 단 높이 안');
  assert.equal(h(-3.2, SZL - .5), SLND);
  assert.ok(Math.abs(h(-1.9, SZB) - FH) < 1e-6, '2번 비행 꼭대기 = 위층 바닥');
  for (let z = SZB; z > SZL; z -= .06) assert.ok(Math.abs(h(-3.2, z) - h(-3.2, z + .06)) < .34, '한 걸음 높이차');
});
