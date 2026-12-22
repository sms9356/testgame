import test from 'node:test'; import assert from 'node:assert/strict';
import { carParts } from '../carKit.js';
// 주차 칸(2.5 × 5.3m) · 충돌 상자에 맞는 실제 치수인지, 배경용은 가벼운지
const SIZE = { sedan: [4.6, 1.76, 1.42], mini: [3.5, 1.6, 1.48], suv: [4.6, 1.84, 1.72] };
for (const [k, [L, W, H]] of Object.entries(SIZE)) for (const lod of ['hi', 'lo']) test(`${k} ${lod}: 치수 · 부품 · 삼각형`, () => {
  const p = carParts(k, lod); let tri = 0;
  for (const n of ['paint', 'glass', 'dark', 'chrome', 'head', 'tail', 'plate']) { assert.ok(p[n].attributes.position.count > 0, n); p[n].computeBoundingBox(); const c = p[n].index || p[n].attributes.position; tri += c.count / 3; }
  const b = p.paint.boundingBox;
  assert.ok(Math.abs(b.max.x - b.min.x - L) < .12, `길이 ${b.max.x - b.min.x}`); assert.ok(b.max.z - b.min.z < W + .5, '폭(거울 포함)'); assert.ok(Math.abs(b.max.y - H) < .06, `높이 ${b.max.y}`);
  assert.ok(Math.abs(p.dark.boundingBox.min.y) < .02, '바퀴가 땅에 닿는다'); assert.ok(p.head.boundingBox.max.x > L / 2 - .2, '전조등은 앞(+X)');
  assert.ok(tri < (lod === 'hi' ? 18000 : 1600), `삼각형 ${tri}`);
});
