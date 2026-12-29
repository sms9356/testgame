// 운동장 조회대 · 관중석 · 깃대 설계 데이터 (v573) — 좌표와 치수는 여기 한 곳에만 있다 (모형 yardStand.js · 충돌 world.js · 마이크 game.js · 지도 map.js · 도면 tools/cad/yard_cad.py)
//   놓는 원칙: 우리 학교 운동장은 본관 → 조회대 → 운동장 차례로 한 축에 선다. 조회대는 긴 변(북쪽) 가운데에서 운동장을 보고, 관중석은 같은 변에 앞줄을 맞춰 나란히 앉힌다
//   운동장 흙바닥 x −27..27 · z 15..59, 트랙 바깥선 z 26.8 — 앞줄(z 21.0)에서 트랙까지 5.8 m 를 비워 조회 때 줄을 선다
//   단위 m · x = 동 · z = 남 · y = 위. DOM · three 를 쓰지 않는다 (node 시험 · 도면에서도 읽는다)
const F = Object.freeze, AF = a => F(a.map(q => (Array.isArray(q) ? AF(q) : q)));
export const AXIS = 0, FRONT = 21.0;   // 운동장 가운데 축 · 조회대와 관중석의 앞줄

// ── 조회대 7.0 × 3.5 × 1.2 · 양옆 계단 7단 · 지붕 7.8 × 4.2 ──
export const PODIUM = F({
  cx: AXIS, x1: AXIS - 3.5, x2: AXIS + 3.5, z1: FRONT - 3.5, z2: FRONT, H: 1.2, LIP: .13, OVER: .04,
  stair: F({ n: 7, run: .28, z1: 18.3, z2: 19.8 }),            // 챌면 171 · 디딤 280 · 너비 1,500
  rail: F({ h: .95, mid: .48, r: .024 }),
  roof: F({ x1: AXIS - 3.9, x2: AXIS + 3.9, z1: 17.15, z2: 21.35, yF: 3.86, yR: 3.52, t: .11 }),   // yF · yR = 앞 · 뒤 처마 밑 (뒤로 물이 흐른다)
  posts: AF([[-3.2, 17.8], [3.2, 17.8], [-3.2, 20.72], [3.2, 20.72]]), postR: .057,
});
export const RISE = PODIUM.H / PODIUM.stair.n;
export const stairRun = (PODIUM.stair.n - 1) * PODIUM.stair.run;   // 계단이 옆으로 나온 길이 1.68

// ── 깃대 3 (조회대 뒤 가운데 · 낮은 단 위). 밤에는 깃발을 내린 빈 깃대와 줄만 있다 ──
export const FLAGS = F({ z: 16.1, base: F({ x1: AXIS - 1.7, x2: AXIS + 1.7, z1: 15.62, z2: 16.58, h: .22 }), poles: AF([[AXIS - 1, 7.2], [AXIS, 7.8], [AXIS + 1, 7.2]]) });

// ── 관중석 16.0 m · 5단 · 통로 2 · 지붕. 단 높이 330 = 걸어서 오르는 한계(340) 안, 널까지 440 이라 앉는 높이도 맞다 ──
export const STAND = F({
  x1: 6.9, x2: 22.9, zF: FRONT, tiers: 5, rise: .33, run: .75, back: .80, wall: .22, rear: .20, parapet: 2.55,
  aisles: AF([[11.32, 12.72], [17.08, 18.48]]), half: .375,     // 통로 1,400 · 반 단 165 × 375
  seat: F({ w: .105, t: .038, gap: .010, n: 3, top: .11, over: .03, end: .10 }),
  rail: F({ h: .90, r: .022 }),
  roof: F({ x1: 6.7, x2: 23.1, z1: 15.98, z2: 20.75, yR: 4.0, yF: 4.82 }),
  posts: AF([8.75, 12.85, 16.95, 21.05]), postZ: 16.62, postR: .07,
});
export const standBack = STAND.zF - STAND.tiers * STAND.run - STAND.back - STAND.rear;   // 뒷벽 바깥면 z 16.25
export const tierTop = k => (k + 1) * STAND.rise;                                      // k = 0(맨 앞) ~ 4
export const tierZ = k => [k === STAND.tiers - 1 ? standBack + STAND.rear : STAND.zF - (k + 1) * STAND.run, STAND.zF - k * STAND.run];
export const bays = () => { const S = STAND, x = [S.x1 + S.wall, ...S.aisles.flat(), S.x2 - S.wall]; return [[x[0], x[1], 'blue'], [x[2], x[3], 'green'], [x[4], x[5], 'blue']]; };
// 옆벽 윗선: 앞은 낮고 단을 따라 올라가다 뒤에서 평평하다
export const cheekY = z => Math.min(STAND.parapet, .66 + (STAND.zF - z) * (STAND.parapet - .66) / 3.75);

// ── 조회대 위 물건 (조사 지점 · 사진 미션이 따라온다) ──
export const MIC = F({ x: AXIS + .95, z: 20.1 }), LECTERN = F({ x: AXIS, z: 19.9 }), AMP = F({ x: AXIS - 2.7, z: 18.05 });
export const HORNS = AF([[AXIS - 2.5, 3.62, 21.02, -.35], [AXIS + 2.5, 3.62, 21.02, .35]]);   // 앞 보 밑 나팔 스피커 [x, y, z, 벌어진 각]
export const BINS = AF([['일반', 0x2d5568, 23.62, 19.2], ['재활용', 0x2e7a4a, 23.62, 19.85]]);   // 관중석 동쪽 끝

// 이 자리에는 풀 · 웅덩이 · 화단을 두지 않는다 [x1, x2, z1, z2]
export const FOOT = AF([
  [PODIUM.x1 - stairRun - .1, PODIUM.x2 + stairRun + .1, PODIUM.z1 - .1, PODIUM.z2 + .1],
  [FLAGS.base.x1, FLAGS.base.x2, FLAGS.base.z1, FLAGS.base.z2],
  [STAND.x1, STAND.x2, standBack, STAND.zF + STAND.half + .1],
]);
export const inYardFoot = (x, z, m = 0) => FOOT.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);

// 충돌 상자 [x1, x2, z1, z2, 윗면 높이 | null(벽처럼 막음), y0?] — h 가 있으면 그 높이로 올라설 수 있다
export function yardColliders() {
  const C = [], P = PODIUM, s = P.stair, r = .04, a = (x1, x2, z1, z2, h = null, y0) => C.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1, z2, h, ...(y0 != null ? { y0 } : {}) });
  a(P.x1, P.x2, P.z1, P.z2, P.H);
  for (const d of [-1, 1]) { const e = d < 0 ? P.x1 : P.x2;
    for (let k = 1; k < s.n; k++) { const h = k * RISE; a(e + d * (s.n - 1 - k) * s.run, e + d * (s.n - k) * s.run, s.z1, s.z2, h); for (const z of [s.z1 + .04, s.z2 - .04]) a(e + d * (s.n - 1 - k) * s.run, e + d * (s.n - k) * s.run, z - r, z + r, h + P.rail.h); }
    const x = e - d * .06; a(x - r, x + r, P.z1, s.z1, P.H + P.rail.h); a(x - r, x + r, s.z2, P.z2 - .35, P.H + P.rail.h); }
  a(P.x1, P.x2, P.z1 + .02, P.z1 + .1, P.H + P.rail.h);
  for (const [x, z] of P.posts) a(P.cx + x - .08, P.cx + x + .08, z - .08, z + .08);
  a(LECTERN.x - .4, LECTERN.x + .4, LECTERN.z - .24, LECTERN.z + .24, P.H + 1.12);
  const B = FLAGS.base; a(B.x1, B.x2, B.z1, B.z2, B.h); for (const [x] of FLAGS.poles) a(x - .16, x + .16, FLAGS.z - .1, FLAGS.z + .1);
  const S = STAND, q = S.seat, sd = q.n * q.w + (q.n - 1) * q.gap;
  for (let k = 0; k < S.tiers; k++) { const [z1, z2] = tierZ(k), h = tierTop(k); a(S.x1 + S.wall, S.x2 - S.wall, z1, z2, h);
    for (const [x1, x2] of bays()) a(x1 + q.end, x2 - q.end, z2 - sd + q.over, z2, h + q.top);
    for (const [x1, x2] of S.aisles) { a(x1, x2, z2, z2 + S.half, h - S.rise / 2); const cx = (x1 + x2) / 2; a(cx - r, cx + r, z1 + (k === S.tiers - 1 ? 1.0 : 0), z2, h + S.rail.h); }
    for (const x of [S.x1, S.x2 - S.wall]) a(x, x + S.wall, z1, z2, cheekY(z1)); }
  a(S.x1, S.x2, standBack, standBack + S.rear, S.parapet);
  for (const x of S.posts) a(x - .09, x + .09, S.postZ - .09, S.postZ + .09);
  for (const [, , x, z] of BINS) a(x - .24, x + .24, z - .24, z + .24);
  return C;
}

// 불러온 자리 바로 세우기: 조회대 · 관중석 위에서 저장했으면 그 윗면에, 새로 생긴 콘크리트 · 산울타리 속이면 가장 가까운 빈 바닥에 → { x, z, y } | null(손댈 것 없음)
//   저장 파일에는 발 높이가 없다. 그래서 그 자리에서 몸이 걸리지 않는 가장 낮은 윗면을 고른다 (난간 · 교탁 윗면은 뺀다)
export function yardRest(cols, x, z, up = .34) {
  const near = cols.filter(c => !c.off && x > c.x1 - 9 && x < c.x2 + 9 && z > c.z1 - 9 && z < c.z2 + 9), over = (c, a, b, m) => a > c.x1 - m && a < c.x2 + m && b > c.z1 - m && b < c.z2 + m;
  if (!inYardFoot(x, z, .3) && !near.some(c => c.plant573 && over(c, x, z, .2))) return null;
  const clear = (a, b, y, m) => !near.some(c => over(c, a, b, m) && !(c.h != null && c.h <= y + up) && !(c.y0 != null && y + 1.5 < c.y0) && !(c.maxY != null && y > c.maxY));
  for (const y of [0, ...near.filter(c => c.h != null && !c.plant573 && Math.min(c.x2 - c.x1, c.z2 - c.z1) > .12 && !(Math.abs(x - LECTERN.x) < .4 && c.h > PODIUM.H + .5) && over(c, x, z, 0)).map(c => c.h).sort((a, b) => a - b)]) if (clear(x, z, y, .2)) return { x, z, y };
  for (let r = .4; r < 8; r += .3) for (let k = 0; k < 24; k++) { const a = x + Math.sin(k * Math.PI / 12) * r, b = z + Math.cos(k * Math.PI / 12) * r; if (clear(a, b, 0, .55)) return { x: a, z: b, y: 0 }; }   // 남쪽(운동장)부터 돌아 찾는다
  return null;
}
