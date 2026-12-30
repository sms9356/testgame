// 본관 4층 방송실 (v560) — 설계 bcastPlan.js 를 본관(rebuild/mainBuilding.js) 안에 세운다
//   조정실: 인조석 물갈기 바닥 · 참나무 징두리 · 흰 벽 / 스튜디오: 연회색 고리 카펫 · 청록 + 회색 흡음 천 · 체리색 몰딩 · 단상 / 이중 유리창 · 방음문 자리 · 장비실 · 게시물
//   충돌 · 앉을 자리 · 조사 지점은 모델을 꺼도(저사양 · ?noroom3d) 똑같다. 본관과 한 덩어리로 합쳐 그리고, 새 조명은 달지 않는다. 움직이는 것 · 불빛 · 상호작용은 bcastLife.js
import * as PLAN from './bcastPlan.js?v=575';
import { PERIOD_TIME } from './rebuild/classData.js?v=575';
const { SITE, EQ, DOOR, GLASS, WIN, STAGE, KIT, SEATS, SPOT, RY } = PLAN, PI = Math.PI, HP = PI / 2;
export const FLOOR = .03;   // 바닥 마감 두께: 바닥에 서는 물건은 이만큼 올린다 (단상 위는 단상 윗면)
const H = SITE.CEIL, W = SITE.W, XP = SITE.XP, PT = SITE.T, T = .012;

// 벽면 마감판이 차지하는 두께 [얕은 쪽, 깊은 쪽] 과 방 안쪽 방향 · x 로 뻗는 벽인지 — 판의 겉면이 설계의 벽면(가구가 붙는 면)이다
//   P 칸막이 조정실 쪽 · Q 스튜디오 쪽 · X 장비실 서쪽 바깥 · Y 장비실 북쪽 바깥
export const FACE = {
  N: [SITE.Z1 - T, SITE.Z1, 1, 1], S: [SITE.Z2, SITE.Z2 + T, -1, 1], W: [0, T, 1, 0], E: [W - T, W, -1, 0], P: [XP - PT, XP - PT + T, -1, 0], Q: [XP + PT - T, XP + PT, 1, 0],
  X: [EQ.x1 - EQ.t, EQ.x1 - EQ.t + T, -1, 0], Y: [EQ.z1 - EQ.t, EQ.z1 - EQ.t + T, -1, 1], PS: [XP - PT, XP - PT + T, -1, 0],
};
const FRY = { N: 0, S: PI, W: HP, E: -HP, P: -HP, Q: HP, X: -HP, Y: PI };
// 높이 띠 [아래, 위, 재질, 튀어나옴, 이음매 간격]
const CTRL = [[0, .125, 'bcBase', .012], [.125, .885, 'bcOak', 0, .9], [.885, .925, 'bcCap', .016], [.925, H, 'bcW', 0]];
const STUD = [[0, .125, 'bcCher', .012], [.125, .88, 'bcTeal', 0, 1.2], [.88, .95, 'bcCher', .014], [.95, H - .10, 'bcGry', 0, 1.2], [H - .10, H - .07, 'bcCher', .014], [H - .07, H, 'bcCher', .032]];
const STOR = [[0, .125, 'bcBase', .012], [.125, H, 'bcW', 0]];

export function buildBcast(K) {
  const { THREE, X1, y0, f, root, LITE, opt, box, G, mat, UVM, pbr, tx, mdl, seat, col, walk, props, clueNote, clueTape } = K, M = (k, make, sf) => { mat[k] = K.M(k, make); if (sf) mat[k].userData.surface = sf; };   // 합친 면은 mat 표에서 재질을 찾는다
  const B = (k, a, b, y1, y2, c, d, o) => box(k, X1 + a, X1 + b, y0 + y1, y0 + y2, c, d, o), C = (a, b, c, d, y1 = 0, y2 = H) => col.push({ x1: X1 + a, x2: X1 + b, z1: c, z2: d, y1: y0 + y1, y2: y0 + y2 });
  // ── 재질 (색은 텍스처 평균에 곱하는 값) ──
  const c = (r, g, b) => new THREE.Color(r, g, b), std = o => new THREE.MeshStandardMaterial(o), nv = v => new THREE.Vector2(v, v);
  Object.assign(UVM, { bcTerr: 1.2, bcW: 2.5, bcOak: 1.0, bcCap: .8, bcCher: .8, bcGry: .5, bcTeal: .5, bcPile: .6, bcStg: .6 });
  M('bcTerr', () => std({ map: tx('bc_terr_map.webp', true), roughness: .34, color: c(.92, .93, .94) }), 'terrazzo'); M('bcW', () => pbr('plaster', { color: c(1.34, 1.38, 1.42), nScale: .4, rough: 1 }));
  M('bcOak', () => std({ map: tx('fac_oak_map.webp', true), roughnessMap: tx('fac_oak_rough.webp'), roughness: .8, color: c(1.32, 1.48, 1.66) })); M('bcCap', () => pbr('door', { color: c(.66, .60, .52), nScale: .3, rough: .7 }));
  M('bcCher', () => pbr('door', { color: c(.34, .155, .125), nScale: .3, rough: .62 })); M('bcBase', () => std({ color: 0x3a2d24, roughness: .6 }));
  const weave = col3 => std({ map: tx('bc_weave_map.webp', true), normalMap: tx('bc_weave_normal.webp'), normalScale: nv(.55), roughness: 1, color: col3 }), pile = col3 => std({ map: tx('bc_loop_map.webp', true), normalMap: tx('bc_loop_normal.webp'), normalScale: nv(.7), roughness: 1, color: col3 });
  M('bcGry', () => weave(c(1.06, 1.08, 1.06))); M('bcTeal', () => weave(c(.17, .50, .50))); M('bcPile', () => pile(c(1.16, 1.18, 1.13)), 'carpet'); M('bcStg', () => pile(c(.46, .57, .70)), 'carpet'); M('bcGap', () => std({ color: 0x23211f, roughness: .9 })); M('bcGlass', () => std({ color: 0xd6e6e4, roughness: .05, metalness: 0, transparent: true, opacity: .085, depthWrite: false, side: THREE.DoubleSide }));

  // 벽판: s 벽의 a~b · 높이 lo~hi. pr = 벽면보다 튀어나온 만큼
  const plate = (s, a, b, lo, hi, key, pr = 0) => { const [p, q, d, ax] = FACE[s], u = d > 0 ? p : p - pr, v = d > 0 ? q + pr : q; if (b - a < .002 || hi - lo < .002) return; ax ? B(key, a, b, lo, hi, u, v) : B(key, u, v, lo, hi, a, b); };
  const clad = (BD, s, a, b, lo = 0, hi = H) => { for (const [y1, y2, k, pr, st] of BD) { const u = Math.max(lo, y1), v = Math.min(hi, y2); if (v - u < .004) continue; plate(s, a, b, u, v, k, pr); if (st) for (let j = Math.ceil(a / st) * st; j < b - .05; j += st) if (j > a + .05) plate(s, j - .003, j + .003, u, v, 'bcGap', .004); } };
  const pier = (BD, x1, x2, z1, z2) => BD.forEach(([y1, y2, k, pr]) => B(k, x1 - (x1 > .1 ? pr : 0), x2 + pr, y1, y2, z1 - pr, z2 + pr));   // 벽에서 나온 기둥 (예전 도장 위에 6mm 두껍게 덮는다)

  // ── 바닥 ──
  B('bcTerr', 0, XP - .05, .02, FLOOR, .1, 10); B('bcPile', XP + .05, W, .02, FLOOR, .1, 10);
  // ── 조정실 벽 ──
  pier(CTRL, 0, .168, .1, .268); pier(CTRL, 0, .168, 9.882, 10); pier(CTRL, 8.632, XP - PT + T, .1, .268); pier(STOR, 8.632, XP - PT + T, 9.882, 10);
  const D = DOOR.corr, dj = .05;   // 복도 문틀은 본관 공통 (문 양쪽 5cm)
  clad(CTRL, 'N', .168, D.a - dj); clad(CTRL, 'N', D.b + dj, 8.632); clad(CTRL, 'N', D.a - dj, D.b + dj, 2.15); clad(CTRL, 'W', .268, 9.882);
  const w0 = WIN[0], w1 = WIN[1], xe = EQ.x1 - EQ.t;
  clad(CTRL, 'S', .168, w0.a); clad(CTRL, 'S', w0.a, xe, 0, w0.y0); clad(CTRL, 'S', w0.a, xe, w0.y1);
  clad(STOR, 'S', EQ.x1 + EQ.t, 8.632, 0, .88); clad(STOR, 'S', EQ.x1 + EQ.t, 8.632, 2.46); clad(STOR, 'S', w0.b, 8.632, .88, 2.46);
  B('white', EQ.x1 + EQ.t, w0.b, .88, 2.46, 9.955, 9.988); [6.6, 7.45].forEach(x => B('white', x - .03, x + .03, 1.02, 2.46, 9.940, 9.955));   // 잠그는 방이라 창을 합판으로 막고 칠했다
  // 창 안쪽: 흰 옆면 · 나무 창턱
  [[w0.a, xe], [w1.a, w1.b]].forEach(([a, b], i) => { B('bcW', a, b, w0.y1 - .012, w0.y1, 9.992, 10.08); B('bcW', a, a + .012, w0.y0, w0.y1, 9.992, 10.08); if (i) B('bcW', b - .012, b, w0.y0, w0.y1, 9.992, 10.08); B(i ? 'bcCher' : 'bcCap', a - .03, b + (i ? .03 : 0), w0.y0 - .018, w0.y0 + .010, 9.952, 10.08); });
  // ── 녹음실 칸막이: 벽심 + 양쪽 마감 + 체리색 두꺼운 틀 + 이중 고정창 (스튜디오 쪽 유리는 소리가 되울리지 않게 조금 기울였다) ──
  const g0 = GLASS.a, g1 = GLASS.b, s = DOOR.stud, ca = XP - PT + T, cb = XP + PT - T, hi = H + .02;
  const wall = (a, b, lo = 0, up = hi) => B('bcW', ca, cb, lo, up, a, b);
  wall(.1, s.a); wall(s.a, s.b, s.h); wall(s.b, g0); wall(g0, g1, 0, GLASS.y0); wall(g0, g1, GLASS.y1); wall(g1, 10); C(XP - PT, XP + PT, .1, s.a); C(XP - PT, XP + PT, s.b, 10);
  const cw = .055, gw = .065, holes = (BD, sd, z0, z9) => { clad(BD, sd, z0, s.a - cw); clad(BD, sd, s.a - cw, s.b + cw, s.h + cw); clad(BD, sd, s.b + cw, g0 - gw); clad(BD, sd, g0 - gw, g1 + gw, 0, GLASS.y0 - gw); clad(BD, sd, g0 - gw, g1 + gw, GLASS.y1 + gw); clad(BD, sd, g1 + gw, z9);
    const fr = (a, b, lo, up) => plate(sd, a, b, lo, up, 'bcCher', .017);
    fr(s.a - cw, s.a, 0, s.h + cw); fr(s.b, s.b + cw, 0, s.h + cw); fr(s.a, s.b, s.h, s.h + cw); fr(g0 - gw, g1 + gw, GLASS.y0 - gw, GLASS.y0); fr(g0 - gw, g1 + gw, GLASS.y1, GLASS.y1 + gw); fr(g0 - gw, g0, GLASS.y0, GLASS.y1); fr(g1, g1 + gw, GLASS.y0, GLASS.y1); };
  holes(CTRL, 'P', .268, EQ.z1 - EQ.t); clad(STOR, 'PS', EQ.z1 + EQ.t, 9.882);
  pier(STUD, XP + PT - T, 9.168, .1, .268); pier(STUD, XP + PT - T, 9.168, 9.882, 10); holes(STUD, 'Q', .268, 9.882);
  { const a = XP - PT, b = XP + PT, t = .018, zm = (g0 + g1) / 2;   // 문틀 · 창틀 안쪽 면
    B('bcCher', a, b, 0, s.h, s.a, s.a + t); B('bcCher', a, b, 0, s.h, s.b - t, s.b); B('bcCher', a, b, s.h - t, s.h, s.a + t, s.b - t); B('alu', a - .02, b + .02, 0, FLOOR + .012, s.a, s.b); B('rubber', XP - .02, XP + .02, FLOOR + .012, FLOOR + .017, s.a + t, s.b - t);
    B('bcCher', a, b, GLASS.y0, GLASS.y0 + t, g0, g1); B('bcCher', a, b, GLASS.y1 - t, GLASS.y1, g0, g1); B('bcCher', a, b, GLASS.y0 + t, GLASS.y1 - t, g0, g0 + t); B('bcCher', a, b, GLASS.y0 + t, GLASS.y1 - t, g1 - t, g1); B('bcCher', a, b, GLASS.y0 + t, GLASS.y1 - t, zm - .024, zm + .024);
    B('bcGap', XP - .055, XP + .055, GLASS.y0 + t, GLASS.y0 + t + .004, g0 + t, g1 - t);   // 두 유리 사이 바닥의 검은 펠트
    for (const [za, zb] of [[g0 + t, zm - .024], [zm + .024, g1 - t]]) { const h2 = GLASS.y1 - GLASS.y0 - 2 * t, w2 = zb - za; [[XP - .058, 0], [XP + .052, -.035]].forEach(([x, tilt]) => { const q = new THREE.PlaneGeometry(w2, h2); q.rotateY(HP); q.rotateZ(tilt); q.translate(X1 + x, y0 + (GLASS.y0 + GLASS.y1) / 2, (za + zb) / 2); G('bcGlass', q); });
      [-1, 1].forEach(e => B('rubber', XP - .066, XP - .050, GLASS.y0 + t, GLASS.y1 - t, e < 0 ? za : zb - .007, e < 0 ? za + .007 : zb)); B('white', XP - .012, XP + .034, GLASS.y0 + t + .004, GLASS.y0 + t + .018, za + .22, za + .29); } }   // 유리 사이 방습제 봉지
  // ── 스튜디오 벽 ──
  pier(STUD, 17.632, W, .1, .268); pier(STUD, 17.632, W, 9.882, 10); clad(STUD, 'N', 9.168, 17.632); clad(STUD, 'E', .268, 9.882); clad(STUD, 'S', 9.168, w1.a); clad(STUD, 'S', w1.a, w1.b, 0, w1.y0); clad(STUD, 'S', w1.a, w1.b, w1.y1); clad(STUD, 'S', w1.b, 17.632);
  // 단상: 앞 끝 체리색 테 + 미끄럼막이 줄
  { const { x1, x2, z1, z2, h } = STAGE; B('bcStg', x1 + .03, W - T, .02, h, z1 + .03, z2 - .03); B('bcCher', x1, x1 + .03, .02, h + .002, z1, z2); B('bcCher', x1 + .03, W - T, .02, h + .002, z1, z1 + .03); B('bcCher', x1 + .03, W - T, .02, h + .002, z2 - .03, z2); B('bcGap', x1 + .055, x1 + .085, h, h + .0015, z1 + .06, z2 - .06);
    walk.push({ x1: X1 + x1, x2: X1 + x2, z1, z2, h: () => y0 + h, f }); }
  // ── 장비실 (민아가 갇혀 있던 곳): 칸막이벽 + 잠긴 철문 자리 (문짝은 game.js installEqDoor) ──
  { const a = xe + T, b = EQ.x1 + EQ.t, z = EQ.z1 - EQ.t + T, z9 = EQ.z1 + EQ.t, d1 = EQ.d1, d2 = EQ.d2;
    B('bcW', a, b, 0, hi, z, 10); C(xe, b, EQ.z1 - EQ.t, 10); B('bcW', b, d1, 0, hi, z, z9); C(b, d1, EQ.z1 - EQ.t, z9); B('bcW', d2, ca, 0, hi, z, z9); C(d2, XP - PT, EQ.z1 - EQ.t, z9); B('bcW', d1, d2, 2.10, hi, z, z9);
    clad(CTRL, 'X', EQ.z1 - EQ.t, 9.988); clad(CTRL, 'Y', a, d1 - .05); clad(CTRL, 'Y', d2 + .05, XP - PT); clad(CTRL, 'Y', d1 - .05, d2 + .05, 2.14);
    B('steelG', d1 - .05, d1 + .002, 0, 2.12, EQ.z1 - .08, EQ.z1 + .08); B('steelG', d2 - .002, d2 + .05, 0, 2.12, EQ.z1 - .08, EQ.z1 + .08); B('steelG', d1 - .05, d2 + .05, 2.08, 2.14, EQ.z1 - .08, EQ.z1 + .08); }
  // 게시판 (소파 위): 코르크 + 알루미늄 테
  { const { z1, z2, y1, y2 } = BOARD; B('cork', T, T + .018, y1, y2, z1, z2); [[y1 - .02, y1, z1 - .02, z2 + .02], [y2, y2 + .02, z1 - .02, z2 + .02], [y1, y2, z1 - .02, z1], [y1, y2, z2, z2 + .02]].forEach(([a, b, d, e]) => B('alu', T, T + .024, a, b, d, e)); }
  FRAMES.forEach(q => { const w = q.w / 2 + .024, h = q.h / 2 + .024; plate(q.s, q.u - w, q.u + w, q.y - h, q.y + h, 'bcCher', .016); });   // 상장 · 사진 액자

  // 방송 중 등 몸체 (글씨 · 불빛은 bcastLife.js) · 스튜디오 바닥: 카메라선 둘 · 마이크선 하나, 밟는 자리는 종이테이프로 눌러 두고 설 자리는 십자로 표시
  for (const [x, z, y, ry] of PLAN.ONAIR) mdl('bcast/SM_BC_ONAR', X1 + x, y0 + y, z, ry);
  if (!LITE) { M('bcTape', () => std({ color: 0xc9b684, roughness: .85 })); for (const [a, b] of BOXES) plate('Q', a, b, .22, .36, 'steelG', .028);
    const strip = (x, z, w, d, ry, k = 'bcTape') => { const q = new THREE.BoxGeometry(w, .0016, d); q.rotateY(ry); q.translate(X1 + x, y0 + FLOOR + .0085, z); G(k, q); };
    for (const { p: pts, t } of CABLES) { const cv = new THREE.CatmullRomCurve3(pts.map(([x, z, y = .0045]) => new THREE.Vector3(X1 + x, y0 + FLOOR + y, z)), false, 'catmullrom', .35); G('bcGap', new THREE.TubeGeometry(cv, pts.length * 7, .0045, 5)); for (const u of t) { const o = cv.getPointAt(u), d = cv.getTangentAt(u); strip(o.x - X1, o.z, .055, .17, Math.atan2(d.x, d.z) + HP); } }
    for (const [x, z, r] of MARKS) { const q = (w, d) => { const g = new THREE.BoxGeometry(w, .0012, d); g.rotateY(r); g.translate(X1 + x, y0 + FLOOR + .0012, z); G('bcTape', g); }; q(.20, .022); q(.022, .20); } }
  // ── 가구 · 장비 (블렌더 모델) ── 저사양은 부딪히는 것과 방의 쓰임을 알리는 것만
  for (const k of KIT) { if (k.c) { const [hx, hz, h] = k.c, y = k.y > .5 ? k.y : 0; C(k.x - hx, k.x + hx, k.z - hz, k.z + hz, y, (k.y || 0) + h + lift(k)); } if (LITE && !PLAN.inLite(k)) continue; mdl(k.m, X1 + k.x, y0 + k.y + lift(k), k.z, k.ry, { bc: 1, s: k.s, v: k.v, tint: k.tint });
    if (/CRP[KC]$/.test(k.m)) B('bcCap', k.x - .012, k.x + .012, k.y + lift(k) + 1.69, k.y + lift(k) + 1.715, k.z + .03, k.z + .195); }   // 커튼 봉을 벽에 잡아 주는 받침
  for (const [t, h] of SEATS) { const k = KIT.find(q => q.t === t); seat(X1 + k.x, y0 + h + lift(k), k.z, k.ry + PI, 'chair'); }
  // 단서 · 조사 지점 (게임은 noClues 로 부른다 — 예전 방의 단서가 옮겨 온다)
  if (!opt.noClues) { const [nx, nz, ny] = PLAN.ITEMS.n8, [tx2, tz, ty] = SPOT.tape[1]; clueNote('n8', X1 + nx, y0 + ny + FLOOR, nz, f, .1); clueTape('ts_mina', X1 + tx2, y0 + ty + FLOOR, tz, f); }
  for (const [k, label, y] of [['master', '마스터 테이프 보관장 뒤지기', 1], ['edit', '영상 편집석 서랍 열기', .9], ['prop', '스튜디오 소품장 열기', 1], ['shelf', '장비실 선반 뒤지기', 1]]) props.push({ kind: 'search', label, x: X1 + SPOT.search[k][0], y: y0 + y, z: SPOT.search[k][1], floor: f });
  root.add(paperMesh(THREE, X1, y0));
}
export const onStage = (x, z) => x > STAGE.x1 && x < STAGE.x2 && z > STAGE.z1 && z < STAGE.z2;
export const lift = k => onStage(k.x, k.z) && k.y >= STAGE.h ? 0 : FLOOR;

// 스튜디오 바닥 전선 [x, z, 높이] · 테이프 붙인 자리(0~1) · 벽 단자함 [z 부터, 까지] · 십자 표시 [x, z, 돌림]
export const BOXES = [[2.66, 2.96], [5.30, 5.52]];
export const CABLES = [{ p: [[9.125, 2.74, .24], [9.20, 2.75, .06], [9.50, 2.72], [11.10, 2.52], [12.15, 2.62], [12.66, 2.40]], t: [.24, .52, .80] }, { p: [[9.125, 2.88, .24], [9.20, 2.88, .06], [9.55, 2.90], [11.20, 3.02], [12.00, 3.50], [12.64, 4.05]], t: [.24, .50, .76] },
  { p: [[9.125, 5.41, .24], [9.20, 5.41, .06], [9.60, 5.42], [11.60, 5.36], [13.60, 5.52], [14.70, 5.30], [14.84, 5.12]], t: [.16, .40, .62, .86] }];
export const MARKS = [[13.34, 2.02, .1], [13.34, 4.40, -.1], [14.42, 3.20, 0], [12.10, 6.20, .4]];

// ── 게시물 ──────────────────────────────────────────────────────────────────
export const BOARD = { z1: 3.70, z2: 5.22, y1: 1.30, y2: 2.20 };
const FN = '"Noto Sans KR","Malgun Gothic",sans-serif', SF = '"Noto Serif KR","Batang",serif', PEN = '"Nanum Pen Script","Gaegu","Malgun Gothic",cursive';
export const FRAMES = [[5.95, '상장', '2007 전국 고교 방송제', '대상'], [6.42, '감사장', '지역 청소년 방송 봉사', ''], [6.89, '상장', '2006 전국 고교 영상제', '장려상']].map(([u, a, b, c2]) => ({ s: 'W', u, y: 1.72, w: .30, h: .40, a, b, c: c2 }));

// 종이 한 장 = { w, h (m), k (1m 당 화소), at: [벽, 벽을 따라, 높이, 벽에서 떨어진 거리, 기울기(도)] 또는 { x, y, z, ry }, d: 그리기 }
function papers() {
  const L = [], add = (w, h, k, at, d) => L.push({ w, h, k, at, d });
  const bg = (g, W, H, c2 = '#f7f4ea', e = 'rgba(60,50,30,.18)') => { g.fillStyle = c2; g.fillRect(0, 0, W, H); if (e) { g.strokeStyle = e; g.lineWidth = 1; g.strokeRect(.5, .5, W - 1, H - 1); } };
  const tx = (g, s, x, y, px, c2 = '#23262a', al = 'center', o = '500', fam = FN, mw) => { g.font = `${o} ${px}px ${fam}`; g.fillStyle = c2; g.textAlign = al; g.textBaseline = 'middle'; mw ? g.fillText(s, x, y, mw) : g.fillText(s, x, y); };
  const line = (g, x1, y1, x2, y2, c2 = '#6a6e72', w = 1) => { g.strokeStyle = c2; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const table = (g, x, y, cw, rh, rows, px, head = '#dfe6ea') => { let yy = y; rows.forEach((r, i) => { let xx = x; r.forEach((s, j) => { if (i === 0) { g.fillStyle = head; g.fillRect(xx, yy, cw[j], rh); } g.strokeStyle = '#7c8288'; g.lineWidth = 1; g.strokeRect(xx + .5, yy + .5, cw[j], rh); tx(g, s, xx + cw[j] / 2, yy + rh / 2 + 1, px, '#23262a', 'center', i === 0 ? 'bold' : '500', FN, cw[j] - 4); xx += cw[j]; }); yy += rh; }); return yy; };
  const tape = (g, W2, w = 34) => { g.fillStyle = 'rgba(230,222,180,.75)'; g.fillRect(W2 / 2 - w / 2, 0, w, 9); };

  // 화이트보드: 지난주 그대로 남은 판서
  add(1.30, .60, 660, ['N', 3.34, 1.42, .058], (g, W, H) => { g.fillStyle = '#f3f5f4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${i % 2 ? '60,80,150' : '90,90,96'},${.012 + (i % 5) * .005})`; g.beginPath(); g.ellipse((i * 137.5) % W, (i * 71.3) % H, 40 + (i * 13) % 60, 8 + (i * 7) % 14, .2 - (i % 4) * .1, 0, 7); g.fill(); }
    const bl = '#1f3f9a', rd = '#c02a20', bk = '#22252a'; tx(g, '10월 둘째 주 당번', W * .25, 34, 38, bk, 'center', 'bold', PEN); line(g, W * .06, 58, W * .44, 56, rd, 3);
    const X = [W * .035, W * .145, W * .245, W * .345], Y0 = 92, rh = 45; ['', '아침', '점심', '하교'].forEach((q, j) => tx(g, q, X[j] + 28, Y0, 27, bl, 'center', '500', PEN));
    [['월', '준호', '다은', '하늘'], ['화', '수아', '하늘', '준호'], ['수', '다은', '준호', '수아'], ['목', '하늘', '수아', '다은'], ['금', '준호', '하늘', '수아']].forEach((r, i) => r.forEach((q, j) => tx(g, q, X[j] + 28 + (i * 7 + j * 3) % 5 - 2, Y0 + 40 + i * rh, 29, j ? bk : bl, 'center', '500', PEN))); line(g, W * .03, Y0 + 18, W * .44, Y0 + 20, bk, 2); line(g, W * .465, 22, W * .468, H - 26, bk, 2);
    tx(g, '10/12(일) 30주년 기념방송 리허설', W * .735, 38, 34, rd, 'center', 'bold', PEN); [['19:00', '리허설 시작 — 대강당'], ['21:00', '끝 · 장비 정리'], ['22:00', '방송실 송출 점검']].forEach(([a, b], i) => { tx(g, a, W * .5, 92 + i * 48, 32, bl, 'left', 'bold', PEN); tx(g, b, W * .605, 92 + i * 48, 30, bk, 'left', '500', PEN); });
    tx(g, '진행 하늘 · 음향 다은 · 원고 수아 · 기술 준호', W * .5, 246, 29, bk, 'left', '500', PEN); g.strokeStyle = rd; g.lineWidth = 3; g.beginPath(); g.ellipse(W * .628, 141 + 48, 74, 21, -.04, 0, 7); g.globalAlpha = .0; g.stroke(); g.globalAlpha = 1; tx(g, '※ 타이머 전원은 끄지 말 것 — 준호', W * .5, 304, 28, rd, 'left', '500', PEN); line(g, W * .5, 324, W * .84, 320, rd, 2); tx(g, '23:40', W * .955, H - 28, 21, '#3a4048', 'right', '500', FN); });   // 구석의 작은 23:40 은 다른 사람 글씨 (bcastText 의 화이트보드 글과 같다)
  // 콘솔 옆 (창 왼쪽): 전관 방송 순서 · 영어듣기평가
  add(.297, .42, 900, ['P', 1.94, 1.74, .003, .6], (g, W, H) => { bg(g, W, H, '#fbf9ef'); g.fillStyle = '#23527a'; g.fillRect(0, 0, W, 38); tx(g, '전관 방송 순서', W / 2, 20, 22, '#fff', 'center', 'bold');
    ['① 전원 분배기 [켬]  3 → 2 → 1 차례', '② 증폭기 [켬]  보호등이 꺼질 때까지', '③ 구역 단추  내보낼 곳만', '④ 시작 종', '⑤ 마이크 단추 → 조절기 「표시」까지', '⑥ 입에서 한 뼘 · 천천히', '⑦ 조절기 내림 → 끝 종', '⑧ 구역 단추 모두 해제', '⑨ 끌 때는 거꾸로 ② → ①'].forEach((q, i) => tx(g, q, 12, 62 + i * 30, 13.6, '#22262a', 'left', '500', FN, W - 22)); g.fillStyle = '#fbe9a8'; g.fillRect(8, H - 44, W - 16, 32); tx(g, '※ 타이머 · 충전기 전원은 끄지 말 것', W / 2, H - 27, 13.5, '#a02018', 'center', 'bold', FN, W - 22); });
  add(.21, .297, 860, ['P', 1.65, 1.66, .003, -1.2], (g, W, H) => { bg(g, W, H); tx(g, '영어듣기평가 방송', W / 2, 24, 16, '#1c2a3a', 'center', 'bold'); line(g, 14, 40, W - 14, 40); ['09:50  시험 방송 (전 교실)', '10:00  본 방송 20분', '10:20  끝 종', '', '· 복도 · 운동장 구역 끔', '· 종 자동 울림 끔', '· 예비 카세트 준비'].forEach((q, i) => tx(g, q, 16, 62 + i * 25, 12, '#2a2e32', 'left')); tape(g, W); });
  // 조정실 북쪽 벽: 편성표 · 이용 수칙 · 달력
  add(.594, .42, 700, ['N', 5.16, 1.98, .003, .3], (g, W, H) => { bg(g, W, H, '#fdfcf6'); tx(g, '2008학년도 2학기 주간 편성표', W / 2, 26, 21, '#1f4a34', 'center', 'bold'); const cw = [64, 68, 68, 68, 68, 68]; table(g, 6, 48, cw, 46, [['', '월', '화', '수', '목', '금'], ['아침\u200a7:50', '등굣길 음악', '오늘의 책', '등굣길 음악', '영어 한마디', '등굣길 음악'], ['점심\u200a12:50', '신청곡', '사연함', '영화 음악', '신청곡', '선생님의 노래'], ['저녁\u200a17:40', '교내 소식', '클래식', '교내 소식', '가요', '한 주 마무리'], ['하교\u200a22:00', '끝 방송', '끝 방송', '끝 방송', '끝 방송', '끝 방송']], 11.5, '#dcebdc'); tx(g, '신청곡 · 사연은 방송실 앞 상자에 넣어 주세요', W / 2, H - 14, 12, '#5a5f64'); });
  add(.60, .45, 560, ['N', 7.10, 1.62, .010], (g, W, H) => { bg(g, W, H, '#1f5a3e', null); g.strokeStyle = '#d8cfa0'; g.lineWidth = 2; g.strokeRect(7, 7, W - 14, H - 14); tx(g, '방송실 이용 수칙', W / 2, 36, 24, '#f6efcf', 'center', 'bold'); ['하나, 방송 중에는 들어오지 않는다.', '하나, 장비는 배운 사람만 만진다.', '하나, 음식물을 가지고 들어오지 않는다.', '하나, 쓴 테이프는 이름을 적어 제자리에 둔다.', '하나, 마지막에 나가는 사람이 전원을 확인한다.'].forEach((q, i) => tx(g, q, 26, 78 + i * 30, 15, '#f2efe0', 'left', '500', FN, W - 48)); tx(g, '서린고등학교 방송부', W / 2, H - 22, 13, '#d8cfa0'); });
  add(.38, .52, 700, ['N', 7.86, 1.62, .004, -.4], (g, W, H) => { bg(g, W, H, '#fffef8'); g.fillStyle = '#c8541e'; g.fillRect(0, 0, W, 116); g.fillStyle = '#e8a040'; for (let i = 0; i < 24; i++) { g.beginPath(); g.ellipse((i * 61) % W, 30 + (i * 37) % 80, 12, 6, i, 0, 7); g.fill(); } tx(g, '2008   10', W / 2, 140, 25, '#23262a', 'center', 'bold'); const cw = W / 7; ['일', '월', '화', '수', '목', '금', '토'].forEach((q, i) => tx(g, q, cw * (i + .5), 172, 13, i ? i > 5 ? '#2a5aa0' : '#3a3e42' : '#c02a20')); for (let d = 1; d <= 31; d++) { const p = d + 2, x = cw * (p % 7 + .5), y = 200 + ((p / 7) | 0) * 34; tx(g, String(d), x, y, 15, p % 7 === 0 || d === 3 ? '#c02a20' : p % 7 === 6 ? '#2a5aa0' : '#23262a'); if (d === 12) { g.strokeStyle = '#c02a20'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y - 1, 13, 0, 7); g.stroke(); } if (d > 14 && d < 18) tx(g, '서린제', x, y + 14, 9, '#c02a20', 'center', '500', PEN); } });
  // 게시판 (소파 위): 종 시간표 · 당번표 · 기념방송 포스터 · 수능 · 신청곡 쪽지
  const bx = BOARD.z2, on = (u, y, r) => ['W', bx - u, y, .0205, r];   // u = 왼쪽(남)에서
  add(.297, .42, 900, on(.22, 1.86, -.8), (g, W, H) => { bg(g, W, H, '#fbfaf2'); tx(g, '종 치는 시각', W / 2, 24, 20, '#1c2a3a', 'center', 'bold'); const e = q => { const [a, b] = q.split(':').map(Number), m = a * 60 + b + 50; return String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }; table(g, 10, 44, [96, 74, 74], 25, [['', '시작', '끝'], ...PERIOD_TIME.map((q, i) => [`${i + 1}교시`, q, e(q)]), ['점심', '12:40', '13:30'], ['저녁', '17:30', '18:30'], ['자율학습 1부', '18:40', '21:00'], ['자율학습 2부', '21:10', '22:00']], 12.5); tx(g, '하교 방송 22:00', W / 2, H - 22, 15, '#a02018', 'center', 'bold'); });
  add(.42, .594, 640, on(.64, 1.80, .5), (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#22345c'); q.addColorStop(1, '#6a2c48'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,230,180,.22)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W / 2, H * .47, 16 + i * 15, 0, 7); g.stroke(); } g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(W / 2, H * .43, 24, 34, 0, 0, 7); g.fill(); g.fillStyle = '#22345c'; for (let i = -2; i < 3; i++) g.fillRect(W / 2 - 20, H * .43 + i * 10 - 1, 40, 2); g.fillStyle = '#e8dcc0'; g.fillRect(W / 2 - 2, H * .52, 4, 36); g.fillRect(W / 2 - 20, H * .52 + 34, 40, 4);
    tx(g, '방송부 창립 30주년', W / 2, 34, 17, '#f4dfae', 'center', '500', SF); tx(g, '30주년 기념방송', W / 2, 66, 25, '#fff6e0', 'center', 'bold', SF); tx(g, '리허설  10월 12일(일) 19:00 대강당', W / 2, H - 74, 14, '#fff6e0'); tx(g, '본방송  서린제 10월 15일 ~ 17일', W / 2, H - 50, 14, '#fff6e0'); tx(g, '서린고등학교 방송부', W / 2, H - 22, 12, '#d8c8b0'); });
  add(.21, .297, 860, on(1.00, 1.98, 1.4), (g, W, H) => { bg(g, W, H, '#fff6c8'); tx(g, '수능', W / 2, 46, 34, '#23262a', 'center', 'bold'); tx(g, 'D-34', W / 2, 118, 62, '#c02a20', 'center', 'bold', FN, W - 20); tx(g, '(10월 10일 기준)', W / 2, 172, 13, '#5a5f64'); tx(g, '복도 방송은 짧게!', W / 2, 210, 19, '#1f3f9a', 'center', '500', PEN); });
  add(.21, .297, 860, on(1.00, 1.55, -1.6), (g, W, H) => { bg(g, W, H); tx(g, '시청각 기자재 대여 장부', W / 2, 22, 13.5, '#1c2a3a', 'center', 'bold'); table(g, 8, 38, [40, 74, 50], 21, [['날짜', '물건', '이름'], ['9/22', '무선 마이크 2', '3-1'], ['9/30', '빔프로젝터', '과학실'], ['10/2', '캠코더', '2-4'], ['10/8', '확성기', '체육과'], ['10/10', '녹음기 3', '준호'], ['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']], 10.5); });
  [[1.22, 2.06, '#ffe680', 5, '가을 아침'], [1.34, 2.05, '#ffb8c8', -4, '사연 3통'], [1.24, 1.94, '#c8f0b0', -3, '점심 1번'], [1.36, 1.93, '#b8dcff', 6, '3-2 신청'], [1.23, 1.82, '#ffe680', 2, '체육대회 곡'], [1.35, 1.80, '#ffd0a0', -6, '읽지 말 것']].forEach(([u, y, c2, r, s2]) => add(.085, .085, 900, on(u, y, r), (g, W, H) => { bg(g, W, H, c2, null); g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, W, 10); tx(g, s2, W / 2, H * .42, 17, '#2a2e38', 'center', '500', PEN, W - 6); line(g, 12, H * .66, W - 16, H * .68, 'rgba(40,44,60,.45)', 1.4); line(g, 12, H * .82, W - 30, H * .83, 'rgba(40,44,60,.4)', 1.4); }));
  add(.297, .21, 700, on(1.29, 1.52, .8), (g, W, H) => { bg(g, W, H); tx(g, '비상 연락', W / 2, 20, 14, '#a02018', 'center', 'bold'); ['경비실 100 · 교무실 101', '정전 때: 축전지 → 증폭기 1번만', '화재 때: 비상 방송 (빨간 단추)'].forEach((q, i) => tx(g, q, 14, 50 + i * 28, 12, '#23262a', 'left')); });
  FRAMES.forEach(q => add(q.w, q.h, 640, [q.s, q.u, q.y, .0205], (g, W, H) => { bg(g, W, H, '#f8f2dc', null); g.strokeStyle = '#b08a3a'; g.lineWidth = 4; g.strokeRect(9, 9, W - 18, H - 18); g.lineWidth = 1; g.strokeRect(15, 15, W - 30, H - 30); tx(g, q.a, W / 2, 52, 26, '#3a2a18', 'center', 'bold', SF); tx(g, q.b, W / 2, 98, 13, '#3a3228', 'center', '500', SF, W - 40); if (q.c) tx(g, q.c, W / 2, 124, 17, '#7a2018', 'center', 'bold', SF); [148, 164, 180].forEach((y, i) => line(g, 34, y, W - 34 - i * 14, y, 'rgba(70,60,44,.45)', 1.2)); tx(g, '서린고등학교 방송부', W / 2, H - 40, 11.5, '#3a3228', 'center', '500', SF); g.fillStyle = 'rgba(190,40,30,.75)'; g.fillRect(W - 58, H - 58, 22, 22); }));
  // 장비실 철문 위 · 방음문 양쪽
  add(.62, .13, 640, ['Y', (EQ.d1 + EQ.d2) / 2, 2.30, .006], (g, W, H) => { bg(g, W, H, '#20262c', null); tx(g, '장비실 · 관계자 외 출입금지', W / 2, H / 2 + 1, 31, '#eef0ee', 'center', 'bold', FN, W - 24); });
  const hush = (g, W, H) => { bg(g, W, H, '#8a1c18', null); tx(g, '녹음 중 정숙', W / 2, H * .38, 27, '#fff4e4', 'center', 'bold'); tx(g, '붉은 등이 켜지면 문을 열지 마세요', W / 2, H * .76, 11.5, '#f4dcc8', 'center', '500', FN, W - 12); };
  add(.28, .10, 860, ['P', 1.94, 2.08, .004], hush); add(.28, .10, 860, ['N', 1.94, 2.02, .004], hush);
  // 스튜디오: 발음 연습표 · 손 신호 · 테이프 보관장 이름표 · 뉴스 책상 앞 · 배경막 글씨
  add(.59, .84, 500, ['N', 14.10, 1.86, .004, .3], (g, W, H) => { bg(g, W, H, '#f4f0e0'); tx(g, '발음 연습표', W / 2, 30, 24, '#1f3f5a', 'center', 'bold'); const v = ['아', '에', '이', '오', '우'], c2 = ['가게기고구', '나네니노누', '다데디도두', '라레리로루', '마메미모무', '바베비보부', '사세시소수', '아에이오우', '자제지조주']; c2.forEach((r, i) => [...r].forEach((q, j) => { g.strokeStyle = '#b8b0a0'; g.lineWidth = 1; g.strokeRect(20 + j * 51, 54 + i * 25, 51, 25); tx(g, q, 45 + j * 51, 67.5 + i * 25, 16, '#23262a', 'center', 'bold'); })); ['간장 공장 공장장은 강 공장장이고', '된장 공장 공장장은 공 공장장이다', '저기 저 뜀틀이 내가 뛸 뜀틀인가', '경찰청 창살은 쇠창살이다'].forEach((q, i) => tx(g, q, W / 2, 306 + i * 26, 14.5, '#3a3228', 'center', '500', FN, W - 24)); tx(g, '하루 세 번 · 크고 또박또박', W / 2, H - 14, 12, '#a02018'); });
  add(.42, .594, 640, ['Q', 6.98, 1.72, .004, -.3], (g, W, H) => { bg(g, W, H, '#fbfaf4'); tx(g, '손 신호', W / 2, 26, 22, '#23262a', 'center', 'bold'); const P = [['준비', -2.6, -2.6], ['시작', 0, .9], ['빨리', -.9, -.9, 1], ['천천히', .15, Math.PI - .15], ['크게', -1.3, 1.0], ['끝', 2.6, .6]];
    P.forEach(([q, a, b, sp], i) => { const x = W * (i % 2 ? .74 : .26), y = 108 + ((i / 2) | 0) * 108; g.strokeStyle = '#2a3a4a'; g.fillStyle = '#2a3a4a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 34, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y + 16); g.stroke(); for (const [e, A] of [[-1, a], [1, b]]) { g.beginPath(); g.moveTo(x, y - 14); const mx = x + e * 15, my = y - 4; g.lineTo(mx, my); g.lineTo(mx + Math.cos(A) * 20 * (e < 0 ? 1 : 1), my + Math.sin(A) * 20); g.stroke(); } if (sp) { g.lineWidth = 2; g.beginPath(); g.arc(x + 26, y - 24, 9, .5, 5.6); g.stroke(); } tx(g, q, x, y + 38, 15, '#a02018', 'center', 'bold'); }); g.lineCap = 'butt'; });
  [[11.65, '마스터 1978 – 1992'], [13.05, '마스터 1993 – 2003']].forEach(([x, q]) => add(.34, .05, 900, { x, y: 1.735 + FLOOR, z: SITE.Z1 + .235 + .2285, ry: 0 }, (g, W, H) => { bg(g, W, H, '#f6f2dc'); tx(g, q, W / 2, H / 2 + 1, 24, '#23262a', 'center', 'bold'); }));
  add(.90, .20, 560, { x: 15.72 - .309, y: STAGE.h + .43, z: 3.20, ry: -HP }, (g, W, H) => { bg(g, W, H, '#24485a', null); tx(g, 'SRBS', W * .27, H / 2 + 2, 62, '#f3efe0', 'center', 'bold'); tx(g, '서린방송', W * .69, H / 2 + 2, 50, '#f3efe0', 'center', 'bold'); });
  add(1.50, .20, 520, { x: W - .056, y: 2.415, z: 3.20, ry: -HP }, (g, W, H) => { tx(g, 'SRBS 서린방송  1978 – 2008', W / 2, H / 2 + 2, 62, '#f6f8fa', 'center', 'bold', FN, W - 10); });
  // 전관 방송 랙 옆면: 종 예약표 (주간 프로그램 타이머)
  add(.21, .297, 860, { x: 7.37 - .3055, y: 1.17 + FLOOR, z: 6.815, ry: -HP }, (g, W, H) => { bg(g, W, H, '#fbfaf2'); tx(g, '종 예약표 (주간 타이머)', W / 2, 20, 13.5, '#1c2a3a', 'center', 'bold'); const e = q => { const [a, b] = q.split(':').map(Number), m = a * 60 + b + 50; return String((m / 60) | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }; table(g, 8, 34, [44, 58, 58], 19, [['', '시작 종', '끝 종'], ...PERIOD_TIME.map((q, i) => [`${i + 1}교시`, q, e(q)])], 11); tx(g, '월 – 금 자동 · 토요일은 4교시까지', W / 2, H - 58, 10.5, '#2a2e32'); tx(g, '시험 날은 예약 끔', W / 2, H - 42, 10.5, '#a02018', 'center', 'bold'); tx(g, '담당 이준호', W - 12, H - 18, 13, '#1f3f9a', 'right', '500', PEN); tape(g, W); });
  // 랙 이름표
  [[7.37, '전관 방송'], [7.99, '영상 · 교내 방송망']].forEach(([x, q]) => add(.20, .026, 1100, { x, y: 1.925 + FLOOR, z: 6.82 - .3015, ry: PI }, (g, W, H) => { bg(g, W, H, '#1c1e22', null); tx(g, q, W / 2, H / 2 + 1, 20, '#f4f2ea', 'center', 'bold', FN, W - 8); }));
  return L;
}
// 자리 → [가운데 x, y, z, 돌림, 기울기]
export function paperAt(at) {
  if (!Array.isArray(at)) return [at.x, at.y, at.z, at.ry, 0];
  const [s, u, y, off = .003, deg = 0] = at, [p, q, d, ax] = FACE[s], e = d > 0 ? q + off : p - off; return [ax ? u : e, y, ax ? e : u, FRY[s], deg * PI / 180];
}
export const paperList = () => papers().map(q => ({ w: q.w, h: q.h, at: paperAt(q.at) }));
function paperMesh(THREE, X1, y0) {
  const L = papers(), S = 2048, order = L.map((q, i) => i).sort((a, b) => L[b].h * L[b].k - L[a].h * L[a].k); let x = 0, y = 0, rh = 0;
  for (const i of order) { const q = L[i]; q.pw = Math.ceil(q.w * q.k); q.ph = Math.ceil(q.h * q.k); if (x + q.pw > S) { x = 0; y += rh + 3; rh = 0; } q.px = x; q.py = y; x += q.pw + 3; rh = Math.max(rh, q.ph); }
  const HT = Math.ceil((y + rh) / 4) * 4, cv = document.createElement('canvas'); cv.width = S; cv.height = HT; const g = cv.getContext('2d'), pos = [], nor = [], uv = [], idx = [];
  for (const q of L) { g.save(); g.translate(q.px, q.py); g.beginPath(); g.rect(0, 0, q.pw, q.ph); g.clip(); q.d(g, q.pw, q.ph); g.restore();
    const [cx, cy, cz, ry, a] = paperAt(q.at), cs = Math.cos(ry), sn = Math.sin(ry), ca = Math.cos(a), sa = Math.sin(a), n = pos.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = u * q.w / 2, r = v * q.h / 2, h = p * ca - r * sa, w = p * sa + r * ca; pos.push(X1 + cx + h * cs, y0 + cy + w, cz - h * sn); nor.push(sn, 0, cs); uv.push((q.px + (u + 1) / 2 * q.pw) / S, 1 - (q.py + (1 - v) / 2 * q.ph) / HT); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.hero = true;   // 글씨가 있는 한 장: 메모리 예산이 마지막까지 줄이지 않는다
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .82, alphaTest: .4 })); m.name = 'BC_papers'; m.receiveShadow = true; return m;
}
