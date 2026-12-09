import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 지하 B1 스토리 소품 배치 (정적): 펌프실 철문은 복도 벽 z -1.56, x SLOTS[8] ± 1
const game = await readFile(new URL('../game.js', import.meta.url), 'utf8');

test('문틈의 쪽지(nx_slip)는 펌프실 철문 바로 안쪽(문폭 안 · 문에서 0.6m 안)에 있다', () => {
  const m = game.match(/addNoteAt\('nx_slip', 4, SLOTS\[8\] ([+-]) ([\d.]+), [\d.]+, (-?[\d.]+),/); assert.ok(m);
  const dx = (m[1] === '-' ? -1 : 1) * +m[2], z = +m[3];
  assert.ok(Math.abs(dx) < 1, 'x 문폭 안 ' + dx);
  assert.ok(z < -1.56 && z > -1.56 - .6, 'z 문 안쪽 ' + z);
});

test('B1 누수 얼룩 · 미끄럼 주의 표지는 한 메시로 합치고 낮음/저사양에서는 만들지 않는다', () => {
  const i = game.indexOf("B1_wetStains"); assert.ok(i > 0);
  const blk = game.slice(game.lastIndexOf('if (!/^(low|igpu)$/.test(SET.quality))', i), i);
  assert.ok(blk.length > 0 && blk.length < 2000, '품질 가드');
  assert.match(blk, /mergeGeometries\(gs\)/);
});
