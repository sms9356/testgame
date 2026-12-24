// 예전 건물 계단실 치수 (world.js stairRoom) — 지하로 내려가던 옛 콘크리트 계단(b1PourBoxes)은 v560 에서 철거했다. 새 지하 계단 설계는 b1Stair.js
// 계단실 보행 충돌 (world.js stairRoom 공용): [x1, x2, z1, z2]. z0 = 1번 비행 발치 바로 남쪽(−3.0)
export function stairCols(cx, z0, hasUp) {
  const r = [];
  if (!hasUp) r.push([cx - 3.85, cx - 2.45, -9.6, z0 + .15]);
  r.push([cx - 2.56, cx - 2.44, -7.7, z0 + .1], [cx - 1.25, cx - 1.15, -9.6, z0 + .1]);
  return r;
}
