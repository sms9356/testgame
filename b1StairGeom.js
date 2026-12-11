// B1 진입 계단 치수 (world.js b1Pour · tests/b1StairClear.test.mjs 공용) — 상자는 [x1, x2, y1, y2, z1, z2] (층 바닥 기준 y)
//   보행 판정(game.js stairH: 1번 비행 x < cx−2.5 · z −2.9→−7.7 · 0→LND / 층참 z ≤ −7.7 / 2번 비행 cx−2.5 ~ cx−1.2 · z −7.7→−2.9 · LND→FH)과 1:1.
//   복도 철문(cx−1 ~ cx+1, z −1.6)에서 1번 비행 발치(z −2.9)까지는 B1 바닥 높이 통로(z −2.9 ~ −1.75)로 이어진다 —
//   그 위의 꼭대기 층참(2번 비행 끝, 본관 1층 철문 앞)은 바닥부터 채우지 않고 FH 아래 0.27m 판만 둔다 (예전엔 0 ~ FH 통짜 콘크리트가 통로를 막았다).
export function b1PourBoxes({ cx, FH, LND, run, n = 10 }) {
  const RS = LND / n, RN = run, zS = -2.9, zL = -7.7, x1a = cx - 3.85, x1b = cx - 2.56, x2a = cx - 2.44, x2b = cx - 1.25;
  const pour = [], caps = [], ns = [];
  const B = (arr, x1, x2, y1, y2, z1, z2) => arr.push([x1, x2, y1, y2, z1, z2]);
  for (let i = 0; i < n; i++) {   // 1번 비행 (북쪽으로 오름)
    const za = zS - RN * i, zb = za - RN, top = RS * (i + 1);
    B(pour, x1a, x1b, 0, top - .03, zb, za); B(caps, x1a, x1b, top - .03, top, zb - .005, za + .02); B(ns, x1a + .06, x1b - .06, top, top + .004, za - .07, za - .01);
  }
  B(pour, x1a, x2b + .06, 0, LND - .03, -9.6, zL); B(caps, x1a, x2b + .06, LND - .03, LND, -9.6, zL + .005);   // 층참 매스 (바닥부터 꽉 채움)
  B(ns, x2a + .06, x2b - .06, LND, LND + .004, zL - .07, zL - .01);
  for (let i = 0; i < n; i++) {   // 2번 비행 (남쪽으로 오름 → 본관 1층)
    const za = zL + RN * i, zb = za + RN, top = LND + RS * (i + 1);
    B(pour, x2a, x2b, 0, top - .03, za, zb); B(caps, x2a, x2b, top - .03, top, za - .02, zb + .005); B(ns, x2a + .06, x2b - .06, top, top + .004, za + .01, za + .07);
  }
  B(pour, x1b, x2a, 0, LND + .95, zL, zS);   // 두 비행 사이 중앙 내력벽 (1번 비행 쪽 난간벽 겸용)
  B(caps, x2a, x2b, FH - .03, FH, zS, -1.9); B(pour, x2a, x2b, FH - .3, FH - .03, zS, -1.9);   // 꼭대기 층참: 판만 (아래는 B1 통로)
  return { pour, caps, ns, zS, zL, x1a, x1b, x2a, x2b };
}

// 계단실 보행 충돌 (world.js stairRoom 공용): [x1, x2, z1, z2]. z0 = 1번 비행 발치 바로 남쪽(−3.0)
export function stairCols(cx, z0, hasUp) {
  const r = [];
  if (!hasUp) r.push([cx - 3.85, cx - 2.45, -9.6, z0 + .15]);
  r.push([cx - 2.56, cx - 2.44, -7.7, z0 + .1], [cx - 1.25, cx - 1.15, -9.6, z0 + .1]);
  return r;
}
