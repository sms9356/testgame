// 담장 밖 동네 건물 (v574): 상가 9가지 · 주택 4가지 · 옥상 (전부 townKit 의 Geo 에 정점으로 쌓는다)
//   B = 늘 보이는 몸통(벽 · 창 깊이 · 간판 · 난간벽 · 물탱크), D = 가까울 때만 켜는 잔손질(실외기 · 배관 · 선반 · 상자)
import { Face, sides, faceSeen, cellUV, subUV, nightOf, stripV, stripM, WRAP, rnd, rr, pick, hex, jit, mulc, WHITE } from './townKit.js?v=574';

const FH = 3, SH = 3.4;
const C = {
  steel: hex(0x4a5054), alu: hex(0x9ea19f), dark: hex(0x222426), rail: hex(0x7b8474), pipe: hex(0xb3aea2), gas: hex(0xb99a3a), tank: hex(0x4f86b4), frp: hex(0xb9b28a), jar: hex(0x5a3426), rust: hex(0x70432a),
  pvc: hex(0xa7a59c), door: hex(0x77827f), white: hex(0xcfcabc),
};
const TINT = { tile: [WHITE, [.96, .93, .88], [.86, .9, .92]], brick: [WHITE, [.86, .8, .78]], brickv: [WHITE, [.9, .84, .78], [1, .92, .86]], concw: [WHITE, [.92, .96, 1], [1, .97, .9]], concc: [WHITE, [1, .95, .86], [.9, .93, .88]], granite: [WHITE, [.9, .92, .96], [1, .93, .86]], tile2: [WHITE, [.66, .52, .42], [.8, .86, .84]] };
// 1층 가게: [간판 칸, 낮 칸, 밤 칸, 밤에 열 수 있는가, 불빛 색]
const COOL = [.62, .74, .78], WARM = [.95, .68, .36], MID = [.85, .78, .6];
const SHOP = [['g0', 's_mungu', 'n_mungu', 0, MID], ['g1', 's_bunsik', 'n_bunsik', 1, WARM], ['g2', 's_laundry', 'n_laundry', .4, COOL], ['g3', 's_office', 'n_office', 0, COOL], ['g4', 's_super', 'n_super', 1, COOL], ['g5', 's_salon', 'n_salon', 0, WARM], ['g6', 's_office', 'n_salon', 1, WARM], ['g7', 's_pc', 'n_pc', 1, COOL], ['g8', 's_video', 'n_video', 1, MID],
  ['g9', 's_wash', 'n_wash', 1, COOL], ['g10', 'shut2', 'shut2', 0, MID], ['g11', 's_bunsik', 'n_bunsik', .4, WARM], ['g12', 's_super', 'n_super', 0, MID], ['g13', 's_bunsik', 'n_bunsik', 0, WARM], ['g14', 's_bunsik', 'n_bunsik', 1, WARM], ['g15', 's_office', 'n_office', .4, COOL], ['g16', 's_mungu', 'n_mungu', 0, MID], ['g17', 's_stair', 'n_stair', 1, WARM]];
const GAB = [0, stripV('concc', 1), .22, stripV('concc', 2.3)];   // 박공 벽
let shopK = 0, vK = 0; export const resetPicks = () => { shopK = 0; vK = 0; };

// ── 창 고르기 ──
const WIDE = [...Array(12).keys()].map(i => 'w' + i), NAR = [...Array(10).keys()].map(i => 'n' + i), WN = [...Array(12).keys()].map(i => 'wn' + i), NN = ['nn0', 'nn1', 'nn2', 'nn3', 'nn3', 'nn4', 'nn5', 'nn6', 'nn7', 'nn8'];
const flip = uv => rnd() < .5 ? uv : [uv[2], uv[1], uv[0], uv[3]];
const winWide = (F, o, dep, col, p, home) => { const k = pick(WIDE), on = rnd() < p, n = on ? home ? pick(WN) : rnd() < .5 ? 'officeN' : 'blindN' : null; F.win(o, dep, k, n, rr(.55, .95), col, flip(home || !on ? cellUV(k) : subUV(k, 0, 0, 1, 70 / 84))); };
const winNar = (F, o, dep, col, p, cell) => { const k = pick(NAR), on = rnd() < p; F.win(o, dep, k, on ? cell || pick(NN) : null, rr(.5, .95), col, flip(cellUV(k))); };
const sill = (F, o, col, d = .09) => F.bx(o.a - .08, o.b + .08, o.s - .1, o.s, o.d || 0, (o.d || 0) + d, col, { strip: 'ledge', bottom: false });

// ── 잔손질 ──
export function acUnit(F, u, y, d = .02) {     // 실외기 + 받침 앵글 + 배관 자국
  F.bx(u - .43, u + .43, y, y + .62, d + .08, d + .4, WHITE, { uv: cellUV('ac'), sideCol: C.pvc, dark: 1 }); F.bx(u - .45, u + .45, y - .05, y, d, d + .44, C.steel, { bottom: true, top: false });
  if (rnd() < .6) F.bx(u + .3, u + .35, y + .5, y + rr(.9, 1.6), d, d + .05, C.pvc, { top: false });
}
const pipe = (F, u, y0, y1, col, r = .05, d = .02) => F.bx(u - r, u + r, y0, y1, d, d + r * 2, col, { top: false });

// ── 돌출간판 (양면 글씨) ──
function blade(F, u, y, h, k, on, out = .78) {
  const g = F.g, t = .1, uv = cellUV('v' + k), p = (a, e) => [F.x(a, e), F.z(a, e)], A = p(u - t, .14), B = p(u - t, .14 + out), C1 = p(u + t, .14 + out), D = p(u + t, .14);
  g.lit(on ? .9 : 0); g.quad(A[0], y, A[1], B[0], y, B[1], B[0], y + h, B[1], A[0], y + h, A[1], uv, WHITE); g.quad(C1[0], y, C1[1], D[0], y, D[1], D[0], y + h, D[1], C1[0], y + h, C1[1], uv, WHITE); g.lit();
  g.quad(B[0], y, B[1], C1[0], y, C1[1], C1[0], y + h, C1[1], B[0], y + h, B[1], cellUV('white'), C.steel); g.quad(B[0], y + h, B[1], C1[0], y + h, C1[1], D[0], y + h, D[1], A[0], y + h, A[1], cellUV('white'), C.steel);
  F.bx(u - .03, u + .03, y + .2, y + .26, 0, .14, C.steel); F.bx(u - .03, u + .03, y + h - .26, y + h - .2, 0, .14, C.steel);
}

// ── 1층: 가게 칸 · 간판 · 셔터 · 차양 · 계단 입구. lamps 에 열린 가게 불빛을 보탠다 ──
function ground(F, Dg, strip, col, lamps, o = {}) {
  const g = F.g, w = F.w, low = mulc(col, .72), FD = F.on(Dg), st = o.stair !== false && w > 7.5, su = st ? rnd() < .5 ? [.35, 1.95] : [w - 1.95, w - .35] : null;
  let a0 = .3, a1 = w - .3; if (st) su[0] < 1 ? a0 = su[1] + .3 : a1 = su[0] - .3;
  const n = Math.max(1, Math.round((a1 - a0) / rr(4.6, 6.6))), ops = [];
  if (st) ops.push({ a: su[0], b: su[1], s: .12, t: 2.55, stair: 1 });
  for (let i = 0; i < n; i++) ops.push({ a: a0 + (a1 - a0) * i / n + (i ? .16 : 0), b: a0 + (a1 - a0) * (i + 1) / n - (i < n - 1 ? .16 : 0), s: .1, t: 2.62 });
  ops.sort((p, q) => p.a - q.a); { let c = 0; for (const q of [...ops, { a: w }]) { F.strip(c, q.a, 0, q.a < w ? 2.62 : 2.62, 0, strip, low, col); if (q.a < w) { if (q.t < 2.62) F.strip(q.a, q.b, q.t, 2.62, 0, strip, col); F.strip(q.a, q.b, 0, q.s, .04, 'lot', low); c = q.b; } } F.strip(0, w, 2.62, SH, 0, strip, col); }
  for (const q of ops) {
    const uw = q.b - q.a;
    if (q.stair) {   // 위층 계단 입구: 어두운 문 안 + 층계등
      const on = rnd() < .6; F.win(q, .3, 's_stair', on ? 'n_stair' : null, .8, col, subUV('s_stair', .02, 0, .36, 1)); if (on) lamps.push([F.x((q.a + q.b) / 2, .7), 2.2, F.z((q.a + q.b) / 2, .7), ...mulc(WARM, .35), 5]);
      F.bx(q.a - .06, q.b + .06, 2.62, 2.74, 0, .7, C.steel, { bottom: true }); continue;
    }
    const S = SHOP[shopK++ * 7 % SHOP.length], on = rnd() < S[3] * .62, shut = !on && rnd() < .72, dep = shut ? .1 : .34, day = shut ? pick(['shut0', 'shut0', 'shut1', 'shut2']) : S[1], f = Math.min(1, uw / 6.4), c0 = rr(0, 1 - f);
    F.win(q, dep, day, on ? S[2] : null, .74, mulc(col, .9), subUV(day, c0, 0, c0 + f, 1));
    if (shut) F.bx(q.a, q.b, q.t - .22, q.t, -.1, .02, C.alu, { sides: false });
    if (on) for (let k = 0, m = Math.max(1, Math.round(uw / 3)); k < m; k++) lamps.push([F.x(q.a + uw * (k + .5) / m, .9), 2.1, F.z(q.a + uw * (k + .5) / m, .9), ...mulc(S[4], .8), 9]);
    // 간판: 상자 몸 + 아크릴 앞면. 간판 불은 열린 가게만
    const sw = Math.min(uw - .06, rr(5.2, 6.4)), h = Math.max(.74, Math.min(1.05, sw / 5.3)), m = (q.a + q.b) / 2, y = 2.68; g.lit(on ? .95 : 0); F.bx(m - sw / 2, m + sw / 2, y, y + h, 0, .28, WHITE, { uv: cellUV(S[0]), side: cellUV('white'), sideCol: C.steel, bottom: true }); g.lit();
    if (on) lamps.push([F.x(m, 1.2), 3.6, F.z(m, 1.2), ...mulc(MID, .3), 6]);
    if (rnd() < .34) { const aw = pick(['awnr', 'awng', 'awnr']), e = rr(.95, 1.25), y1 = 2.66, y2 = 2.3, uv = cellUV(aw), x = (u, d) => F.x(u, d), z = (u, d) => F.z(u, d), a = q.a + .05, b = q.b - .05;
      g.quad(x(a, e), y2, z(a, e), x(b, e), y2, z(b, e), x(b, .05), y1, z(b, .05), x(a, .05), y1, z(a, .05), uv, WHITE); F.q(a, b, y2 - .22, y2, e, [uv[0], uv[1], uv[2], uv[1] + (uv[3] - uv[1]) * .4], [.8, .8, .8]); }
    if (/super|mungu|bunsik/.test(S[1]) && !shut) for (let k = 0; k < 3; k++) { const u = rr(q.a + .5, q.b - .5); FD.bx(u - .3, u + .3, .14, .14 + rr(.3, .75), .3, .75, WHITE, { uv: subUV('goods', 0, 0, .66, 1), side: subUV('goods', .66, 0, 1, 1) }); }
    if (shut && rnd() < .4) FD.bx(q.a + .3, q.a + .8, .14, .95, .25, .7, C.frp, { sideCol: C.rust });
  }
  // 앞 처마 밑 전선 · 계량기
  if (rnd() < .8) FD.bx(.05, .3, 1.1, 1.65, 0, .14, C.pvc);
}

// ── 옥상 ──
function parapet(F, H, ph, strip = 'parapet', col = WHITE, cope = true) {
  const g = F.g, t = .18, w = F.w, m = stripM(strip), n = Math.max(1, Math.round(w / 5)); for (let i = 0; i < n; i++) F.strip(w * i / n, w * (i + 1) / n, H, H + ph, 0, strip, col);
  const x = u => F.x(u, -t), z = u => F.z(u, -t); g.quad(x(w), H, z(w), x(0), H, z(0), x(0), H + ph, z(0), x(w), H + ph, z(w), [w / WRAP, stripV('parapet', .1), 0, stripV('parapet', 1.2)], mulc(WHITE, .82));
  F.bx(-.03, w + .03, H + ph, H + ph + .08, -t - .04, cope ? .07 : .02, WHITE, { strip: 'ledge', topUV: [0, stripV('ledge', .02), w / WRAP, stripV('ledge', .1)] }); void m;
}
export function tank(g, x, z, y, big = 1, col = C.tank) {   // 파란 물탱크 (받침대 위)
  const r = .66 * big, h = 1.35 * big; g.asSoft(() => { g.box(x - r, x + r, y + .5, y + .6, z - r, z + r, C.steel, undefined, ''); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x + a * r * .85 - .04, x + a * r * .85 + .04, y, y + .5, z + b * r * .85 - .04, z + b * r * .85 + .04, C.steel, undefined, 'tb'); });
  g.cyl(x, z, y + .6, y + .6 + h * .5, r, r * .97, 10, col, { top: false }); g.cyl(x, z, y + .6 + h * .5, y + .6 + h, r * 1.03, r * .97, 10, mulc(col, 1.12), { dome: .2 }); g.cyl(x, z, y + .7 + h + .1, y + .8 + h + .12, .2, .2, 6, mulc(col, .8));
}
function antenna(g, x, z, y, h = 2.6) { const c = C.alu; g.rod(x, y, z, x, y + h, z, .035, c); const a = rnd() * 3.1, ca = Math.cos(a), sa = Math.sin(a); g.rod(x - ca * .7, y + h - .15, z - sa * .7, x + ca * .7, y + h - .15, z + sa * .7, .025, c); for (let k = -2; k <= 2; k++) { const l = .42 - k * .06, px = x + ca * k * .3, pz = z + sa * k * .3; g.rod(px - sa * l, y + h - .15, pz + ca * l, px + sa * l, y + h - .15, pz - ca * l, .018, c); } }
export function redCross(g, x, z, y, h = 3.4, s = 1) {   // 교회 십자가 네온 (밤 동네의 붉은 점)
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.rod(x + a * .55 * s, y, z + b * .55 * s, x + a * .1, y + h, z + b * .1, .04, C.steel); for (let k = 1; k < 4; k++) { const r = (.55 - .45 * k / 4) * s, q = y + h * k / 4; g.rod(x - r, q, z - r, x + r, q, z - r, .025, C.steel); g.rod(x - r, q, z + r, x + r, q, z + r, .025, C.steel); }
  g.lit(1); const c = cellUV('red'); g.box(x - .1 * s, x + .1 * s, y + h, y + h + 1.9 * s, z - .1 * s, z + .1 * s, WHITE, c, ''); g.box(x - .6 * s, x - .1 * s, y + h + 1.1 * s, y + h + 1.3 * s, z - .1 * s, z + .1 * s, WHITE, c, 'e'); g.box(x + .1 * s, x + .6 * s, y + h + 1.1 * s, y + h + 1.3 * s, z - .1 * s, z + .1 * s, WHITE, c, 'w'); g.lit();
}
function rooftop(B, Dg, x1, x2, z1, z2, H, key, o = {}) {
  const w = x2 - x1, d = z2 - z1, green = o.green ?? rnd() < .55, S = sides(x1, x2, z1, z2), ph = o.ph || 1.1;
  B.ground(x1 + .1, x2 - .1, z1 + .1, z2 - .1, H, green ? 'roofg' : 'roofc', jit(WHITE, .1), { m: 3, step: 6 });
  for (const k of 'nsew') parapet(new Face(B, ...S[k]), H, ph, 'parapet', o.tint || WHITE, k === key);
  // 옥탑: 계단실(가끔 불 켜진 옥탑방) — 학교를 보는 쪽에 문
  const hw = Math.min(3.6, w * .42), hd = Math.min(2.8, d * .4), hx = rnd() < .5 ? x1 + .5 : x2 - .5 - hw, hz = key === 's' ? z1 + rr(.5, 1.5) : key === 'n' ? z2 - hd - rr(.5, 1.5) : z1 + rr(.6, d - hd - .6), y = H, hh = 2.45, col = jit(WHITE, .08), st = pick(['concw', 'concc', o.wall || 'concw']);
  if (o.hut !== false) { const s = sides(hx, hx + hw, hz, hz + hd); for (const k of 'nsew') { const F = new Face(B, ...s[k]); if (k === key || (key === 'n' || key === 's' ? k === 'w' : k === 's')) { const room = hw > 3 && k === key, ops = [{ a: .35, b: 1.2, s: y + .05, t: y + 2.05 }]; if (room) ops.push({ a: 1.7, b: Math.min(F.w - .3, 3.1), s: y + .85, t: y + 1.85 }); F.cut(0, F.w, y, y + hh, st, col, ops); F.win(ops[0], .08, 'steel', null, 0, col); if (room) winNar(F, ops[1], .08, col, .3, 'nn4'); } else F.strip(0, F.w, y, y + hh, 0, st, col); }
    B.box(hx - .35, hx + hw + .35, y + hh, y + hh + .16, hz - .35, hz + hd + .35, mulc(WHITE, .9), [0, stripV('ledge', .05), .12, stripV('ledge', .2)], '');
    if (rnd() < .55) tank(B, hx + hw / 2, hz + hd / 2, y + hh + .1, 1, pick([C.tank, C.tank, C.frp])); else if (rnd() < .5) antenna(B, hx + .5, hz + .5, y + hh + .16); }
  const free = [x1 + 1, x2 - 1].map((v, i) => i ? (hx > x1 + 1 ? hx - 1 : v) : (hx > x1 + 1 ? v : hx + hw + 1)), fx = () => rr(Math.min(...free), Math.max(...free)), fz = () => rr(z1 + 1, z2 - 1);
  if (free[1] - free[0] > 1.5) {
    if (rnd() < .5) tank(B, fx(), fz(), y, rr(.9, 1.15)); if (rnd() < .6) antenna(B, fx(), fz(), y, rr(2.4, 3.6));
    for (let k = 0, n = rnd() * 4 | 0; k < n; k++) { const ax = fx(), az = fz(); Dg.box(ax - .43, ax + .43, y + .12, y + .74, az - .16, az + .16, C.pvc, cellUV('ac')); }
    if (o.home && rnd() < .6) { const ax = fx(), az = fz(), r = [hex(0xb8b0a4), hex(0x8a3b34), hex(0x43617e), hex(0xc9c2ae)]; Dg.rod(ax - 1.8, y, az, ax - 1.8, y + 1.9, az, .03, C.steel); Dg.rod(ax + 1.8, y, az, ax + 1.8, y + 1.9, az, .03, C.steel); for (let k = 0; k < 4; k++) if (rnd() < .75) { const c = pick(r), a = ax - 1.5 + k * .8; Dg.quad(a, y + 1.1, az, a + .6, y + 1.1, az, a + .6, y + 1.8, az, a, y + 1.8, az, cellUV('white'), c); Dg.quad(a + .6, y + 1.1, az, a, y + 1.1, az, a, y + 1.8, az, a + .6, y + 1.8, az, cellUV('white'), c); } }
    if (o.home && rnd() < .5) for (let k = 0; k < 4; k++) { const ax = fx(), az = z1 + .7 + rnd() * .8, r = rr(.2, .34); Dg.cyl(ax, az, y, y + r * 1.3, r * .7, r, 7, C.jar, { top: false }); Dg.cyl(ax, az, y + r * 1.3, y + r * 2.1, r, r * .6, 7, C.jar, { dome: .08 }); }
  }
}

// ── 옆벽: 창 없는 벽 + 물받이 · 작은 창 ──
function sideWall(F, Dg, strip, col, H, o = {}) {
  const w = F.w, n = Math.ceil(H / 3), m = Math.max(1, Math.round(w / 5)), few = rnd() < .55;
  for (let f = 0; f < n; f++) { const y0 = f * 3, y1 = Math.min(H, y0 + 3), ops = []; if (few && f && y1 - y0 > 2.4) for (let i = 0; i < 2; i++) if (rnd() < .7) ops.push({ a: w * (.2 + i * .45), b: w * (.2 + i * .45) + rr(.8, 1.3), s: y0 + 1.15, t: y0 + 2.05 });
    const c = f ? col : mulc(col, .85); if (ops.length) { F.cut(0, w, y0, y1, strip, c, ops); for (const q of ops) winNar(F, q, .1, c, o.p ?? .16); } else for (let i = 0; i < m; i++) F.strip(w * i / m, w * (i + 1) / m, y0, y1, 0, strip, c); }
  const D = F.on(Dg); pipe(D, w * .08, 0, H, C.pvc, .06); if (rnd() < .5) pipe(D, w * .92, 0, H - .6, C.gas, .03); if (rnd() < .6) acUnit(D, w * rr(.3, .8), rr(3.4, H - 1.2));
}

const STY = ['tile4', 'brickframe', 'grid', 'ribbon', 'plaster', 'curtain', 'veranda', 'bath', 'low'];
// 앞줄 상가 한 채
export function shopHouse(B, Dg, [x1, x2, z1, z2, fl], key, idx, lamps, force) {
  let sty = force || STY[idx % 7]; if (!force && fl === 2 && idx % 2) sty = 'low';
  const low = sty === 'low', floors = low ? 1 : fl, H = SH + FH * floors, S = sides(x1, x2, z1, z2), F = new Face(B, ...S[key]), FD = F.on(Dg), w = F.w;
  const wall = { tile4: 'tile', brickframe: 'brick', grid: 'concw', ribbon: 'granite', plaster: 'concc', curtain: 'tile2', veranda: 'brickv', bath: 'tile2', low: pick(['brick', 'concc']) }[sty], col = jit(sty === 'curtain' ? TINT.tile2[1] : sty === 'bath' ? TINT.tile2[2] : pick(TINT[wall]), .05), pl = .16;
  ground(F, Dg, sty === 'ribbon' || rnd() < .4 ? 'granite' : wall, sty === 'ribbon' ? col : jit(WHITE, .06), lamps);
  const Y = f => SH + f * FH, sf = !low && rnd() < .5 && !/curtain|bath|grid/.test(sty) ? rnd() * floors | 0 : -1; let cf = 0; const AC = (u, y) => { if (cf !== sf) acUnit(FD, u, y); };   // sf = 가로 간판을 단 층 (실외기가 간판 글씨를 가리지 않게)
  for (let f = 0; f < floors; f++) {
    cf = f;
    const y0 = Y(f), y1 = y0 + FH, ops = [], bay = (bw, ww, wh, s, u0 = .4, u1 = w - .4) => { const n = Math.max(1, Math.round((u1 - u0) / bw)), b = (u1 - u0) / n; for (let i = 0; i < n; i++) { const m = u0 + b * (i + .5), h = Math.min(ww, b - .35) / 2; ops.push({ a: m - h, b: m + h, s: y0 + s, t: y0 + s + wh }); } return b; };
    if (sty === 'tile4') {
      const b = bay(3.6, 2.65, 1.35, .95); F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { winWide(F, q, .15, col, pl); sill(F, q, WHITE); if (rnd() < .4) AC(q.a + .5, y0 + .22); }); F.bx(0, w, y0 - .12, y0 + .12, 0, .1, WHITE, { strip: 'ledge', bottom: true }); void b;
    } else if (sty === 'brickframe') {
      const n = Math.max(2, Math.round(w / 4.2)), b = w / n; for (let i = 0; i < n; i++) for (const s of [.29, .71]) ops.push({ a: b * (i + s) - .72, b: b * (i + s) + .72, s: y0 + .95, t: y0 + 2.35 });
      F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { winNar(F, q, .14, col, pl); sill(F, q, WHITE, .07); if (rnd() < .25) AC((q.a + q.b) / 2, y0 + .2); });
      for (let i = 0; i <= n; i++) F.bx(Math.max(0, b * i - .2), Math.min(w, b * i + .2), y0, y1, 0, .14, WHITE, { strip: 'concw', top: false }); F.bx(0, w, y1 - .4, y1, 0, .11, WHITE, { strip: 'ledge', bottom: true });
    } else if (sty === 'grid') {
      const n = Math.max(2, Math.round(w / 3.3)), b = w / n; for (let i = 0; i < n; i++) ops.push({ a: b * i + .2, b: b * (i + 1) - .2, s: y0 + .85, t: y0 + 2.55 }); F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { winWide(F, q, .12, col, pl); if (rnd() < .3) AC(q.a + .6, y0 + .16, .02); });
      for (let i = 0; i <= n; i++) F.bx(Math.max(0, b * i - .15), Math.min(w, b * i + .15), y0, y1, 0, .38, WHITE, { strip: 'concw', top: false }); F.bx(-.02, w + .02, y1 - .18, y1 + .12, 0, .44, WHITE, { strip: 'ledge', bottom: true });
    } else if (sty === 'ribbon') {
      const o = { a: .5, b: w - .5, s: y0 + .9, t: y0 + 2.3 }, n = Math.max(1, Math.round((w - 1) / 3.2)), b = (w - 1) / n; F.cut(0, w, y0, y1, wall, col, [o]); F.win(o, .2, 'ribbon', null, 0, col, [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) { const on = rnd() < pl, h = i & 1 ? .5 : 0; B.lit(on ? rr(.5, .85) : 0, on ? nightOf('ribbon', 'ribbonN') : null, 1); F.q(o.a + b * i, o.a + b * (i + 1), o.s, o.t, -.18, subUV('ribbon', h, 0, h + .5, 1), WHITE); B.lit(); F.bx(o.a + b * i - .04, o.a + b * i + .04, o.s, o.t, -.18, -.05, C.alu, { top: false }); }
      sill(F, o, WHITE, .1); for (let i = 1; i < n; i++) if (rnd() < .25) AC(o.a + b * i, y0 + .16);
    } else if (sty === 'plaster') {
      // 왼쪽 계단실은 창이 반 층씩 어긋난다
      const sw = 2.7, q = { a: .75, b: 1.95, s: y0 + 2.05, t: y0 + 2.95 }; F.cut(0, sw, y0, y1, wall, mulc(col, .93), [q]); winNar(F, q, .12, col, .75, 'nn6'); F.bx(sw - .08, sw + .08, y0, y1, 0, .1, WHITE, { strip: 'concw', top: false });
      const n = Math.max(1, Math.round((w - sw - .4) / 2.9)), b = (w - sw - .4) / n; for (let i = 0; i < n; i++) { const m = sw + .3 + b * (i + .5), h = (i + f) % 3 ? .76 : .55; ops.push({ a: m - h, b: m + h, s: y0 + .95, t: y0 + 2.3 }); } F.cut(sw, w, y0, y1, wall, col, ops);
      ops.forEach(q => { winNar(F, q, .12, col, .22); sill(F, q, WHITE, .06); if (rnd() < .5) AC(q.b + .55 < w - .5 ? q.b + .55 : q.a - .55, y0 + rr(.5, 1)); if (rnd() < .3) for (let k = 0; k < 5; k++) FD.bx(q.a + (q.b - q.a) * k / 4 - .015, q.a + (q.b - q.a) * k / 4 + .015, q.s, q.t, .04, .07, C.steel, { top: false }); });
      pipe(F, sw + .2, y0, y1, C.pvc, .06); if (f === floors - 1) pipe(F, w - .25, SH, H, C.gas, .035);
    } else if (sty === 'curtain') {
      const cw = w * .6; if (!f) { const o = { a: .5, b: cw, s: y0 + .35, t: H - .35 }; for (let k = 0; k < floors; k++) F.cut(0, cw + .3, Y(k), Y(k) + FH, wall, col, [{ a: .5, b: cw, s: k ? Y(k) : o.s, t: k < floors - 1 ? Y(k) + FH : o.t }]); F.win(o, .22, 'ribbon', null, 0, col, [0, 0, 0, 0]);
        const n = Math.max(1, Math.round((cw - .5) / 3)), rows = Math.round((o.t - o.s) / 1.45), b = (cw - .5) / n, h = (o.t - o.s) / rows; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const on = rnd() < pl * .9 && r % 2, c = i & 1 ? .5 : 0; B.lit(on ? rr(.5, .8) : 0, on ? nightOf('ribbon', 'ribbonN') : null, 1); F.q(.5 + b * i, .5 + b * (i + 1), o.s + h * r, o.s + h * (r + 1), -.2, subUV('ribbon', c, 0, c + .5, 1), r % 2 ? WHITE : [.62, .72, .74]); B.lit(); }
        for (let i = 1; i < n; i++) F.bx(.5 + b * i - .05, .5 + b * i + .05, o.s, o.t, -.2, -.06, C.alu, { top: false }); }
      const q = { a: cw + .3 + (w - cw - .3) * .18, b: w - (w - cw) * .2, s: y0 + .95, t: y0 + 2.25 }; F.cut(cw + .3, w, y0, y1, wall, col, [q]); winNar(F, q, .13, col, pl); sill(F, q, WHITE); if (rnd() < .6) AC((q.a + q.b) / 2, y0 + .2);
    } else if (sty === 'veranda') {
      const top = f === floors - 1; if (!top) { bay(3.4, 1.55, 1.35, .95); F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { winNar(F, q, .13, col, pl); sill(F, q, WHITE); if (rnd() < .3) AC(q.b + .5, y0 + .5); }); F.bx(0, w, y1 - .15, y1 + .1, 0, .09, WHITE, { strip: 'ledge', bottom: true }); }
      else {   // 꼭대기 층은 살림집: 안으로 물린 베란다 + 난간 + 기와 차양
        const dp = 1.3; ops.push({ a: .5, b: w * .58, s: y0, t: y1 - .3 }); const q2 = { a: w * .7, b: w * .7 + 1.5, s: y0 + .95, t: y0 + 2.2 }; ops.push(q2); F.cut(0, w, y0, y1, wall, col, ops); winNar(F, q2, .12, col, .5); const v = ops[0]; F.win(v, dp, 'w0', null, 0, col, [0, 0, 0, 0]); const n = Math.max(1, Math.round((v.b - v.a) / 2.8)), b = (v.b - v.a) / n;
        for (let i = 0; i < n; i++) { const k = pick(WIDE), on = rnd() < .5; B.lit(on ? .8 : 0, on ? nightOf(k, pick(WN)) : null, 1); F.q(v.a + b * i + .05, v.a + b * (i + 1) - .05, y0 + .1, y0 + 2.4, -dp + .02, cellUV(k), WHITE); B.lit(); }
        for (let i = 0; i <= 14; i++) FD.bx(v.a + (v.b - v.a) * i / 14 - .018, v.a + (v.b - v.a) * i / 14 + .018, y0 + .12, y0 + 1.05, .0, .035, C.rail, { top: false }); F.bx(v.a, v.b, y0 + 1.05, y0 + 1.12, -.02, .06, C.rail); F.bx(v.a, v.b, y0, y0 + .3, -.02, .06, WHITE, { strip: 'ledge' });
        const e = .75, x = (u, d) => F.x(u, d), z = (u, d) => F.z(u, d); B.quad(x(-.05, e), y1 - .35, z(-.05, e), x(w + .05, e), y1 - .35, z(w + .05, e), x(w + .05, 0), y1 + .2, z(w + .05, 0), x(-.05, 0), y1 + .2, z(-.05, 0), [0, stripV('rooft', .05), w / WRAP, stripV('rooft', .95)], WHITE); F.bx(-.05, w + .05, y1 - .45, y1 - .35, 0, e, C.white, { bottom: true, top: false }); }
    } else if (sty === 'bath') {
      bay(2.4, 1.5, .6, 1.75); F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { F.win(q, .12, pick(NAR), rnd() < .3 ? 'nn6' : null, .7, col); }); F.bx(0, w, y1 - .16, y1 + .1, 0, .1, WHITE, { strip: 'ledge', bottom: true }); if (rnd() < .8) pipe(FD, w * .5, y0, y1, C.pvc, .08);
    } else {
      bay(3.2, 2.5, 1.2, .85); F.cut(0, w, y0, y1, wall, col, ops); ops.forEach(q => { winWide(F, q, .12, col, .3, true); sill(F, q, WHITE); if (rnd() < .4) AC(q.a + .5, y0 + .15); }); F.bx(0, w, y0 - .1, y0 + .08, 0, .1, WHITE, { strip: 'ledge', bottom: true });
    }
  }
  for (const k of 'nsew') if (k !== key && faceSeen(x1, x2, z1, z2, k)) sideWall(new Face(B, ...S[k]), Dg, sty === 'ribbon' || sty === 'tile4' || sty === 'curtain' || sty === 'bath' ? pick(['concw', 'concc']) : wall, jit(WHITE, .1), H);
  if (low) {   // 낮은 집: 파란 함석지붕 + 옥상 간판틀
    const e = .45, alongX = key === 's' || key === 'n', c = pick([WHITE, [1.0, .72, .62], [.72, .9, .78]]), r = 1.35; const X1 = x1 - e, X2 = x2 + e, Z1 = z1 - e, Z2 = z2 + e, v0 = stripV('roofm', 0), v1 = stripV('roofm', .97);
    if (alongX) { const m = (z1 + z2) / 2; B.quad(X1, H, Z2, X2, H, Z2, X2, H + r, m, X1, H + r, m, [0, v0, (X2 - X1) / WRAP, v1], c); B.quad(X2, H, Z1, X1, H, Z1, X1, H + r, m, X2, H + r, m, [0, v0, (X2 - X1) / WRAP, v1], c); for (const [xx, s] of [[x1, 1], [x2, -1]]) B.quad(xx, H, s > 0 ? z1 : z2, xx, H, s > 0 ? z2 : z1, xx, H + r, m, xx, H + r, m, GAB, [.8, .76, .7]); }
    else { const m = (x1 + x2) / 2; B.quad(X2, H, Z2, X2, H, Z1, m, H + r, Z1, m, H + r, Z2, [0, v0, (Z2 - Z1) / WRAP, v1], c); B.quad(X1, H, Z1, X1, H, Z2, m, H + r, Z2, m, H + r, Z1, [0, v0, (Z2 - Z1) / WRAP, v1], c); for (const [zz, s] of [[z2, 1], [z1, -1]]) B.quad(s > 0 ? x1 : x2, H, zz, s > 0 ? x2 : x1, H, zz, m, H + r, zz, m, H + r, zz, GAB, [.8, .76, .7]); }
    F.bx(-.4, w + .4, H - .14, H + .04, 0, e, C.white, { bottom: true, top: false });
    if (w > 8 && rnd() < .8) { const a = w * .22, b = w * .78, y = H + .35, k = 'g' + [14, 11, 17, 1, 6][idx % 5], on = rnd() < .6; for (let i = 0; i <= 4; i++) { const u = a + (b - a) * i / 4; B.rod(F.x(u, .1), H, F.z(u, .1), F.x(u, .1), y + 1.5, F.z(u, .1), .04, C.steel); B.rod(F.x(u, -1.1), H + .5, F.z(u, -1.1), F.x(u, .1), y + 1.3, F.z(u, .1), .03, C.steel); } B.lit(on ? .95 : 0); F.bx(a, b, y, y + 1.45, .12, .34, WHITE, { uv: cellUV(k), side: cellUV('white'), sideCol: C.steel }); B.lit(); if (on) lamps.push([F.x(w / 2, 1.8), y + .4, F.z(w / 2, 1.8), ...mulc(MID, .35), 8]); }
  } else {
    if (sty === 'ribbon') F.bx(-.1, w + .1, H - .3, H + .05, 0, .35, WHITE, { strip: 'granite', bottom: true });
    rooftop(B, Dg, x1, x2, z1, z2, H, key, { wall, tint: sty === 'ribbon' ? [.95, .95, .95] : WHITE, ph: sty === 'grid' ? .9 : 1.1 });
    // 위층 간판: 돌출간판 1~3개 · 창 사이 가로 간판
    const nb = 1 + (rnd() * Math.min(3, floors) | 0), end = rnd() < .5 ? .28 : w - .28; for (let i = 0; i < nb; i++) blade(F, end, SH + .5 + i * 2.75, 2.45, sty === 'bath' && !i ? 10 : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13][vK++ * 5 % 13], rnd() < .3);
    if (sf >= 0) { const f = sf, sw = Math.min(w - 1.6, 4.9), a = rr(.6, w - sw - .9), on = rnd() < .35, y = SH + f * FH + (f ? -.28 : .08); B.lit(on ? .9 : 0); F.bx(a, a + sw, y + .02, y + .84, .02, .24, WHITE, { uv: cellUV('g' + pick([3, 7, 8, 17, 6])), side: cellUV('white'), sideCol: C.steel, bottom: true }); B.lit(); }
    if (sty === 'bath') { const cx = (x1 + x2) / 2 + (key === 'n' || key === 's' ? w * .3 : key === 'w' ? 3.5 : -3.5), cz = (z1 + z2) / 2 + (key === 's' ? -3 : key === 'n' ? 3 : w * .25), y2 = 20; B.cyl(cx, cz, H, y2, .95, .68, 12, [1, .86, .78], { strip: 'brickv', topCol: C.dark }); for (const y of [y2 - 1.2, y2 - 3.4]) { const r = .68 + .27 * (y2 - y) / (y2 - H) + .02; B.cyl(cx, cz, y, y + .8, r, r - .02, 12, C.white, { top: false }); } }
  }
  if (rnd() < .5) pipe(FD, w - .12, SH, H, C.pvc, .05);
}

// ── 외부 계단 (빌라 옆구리: 층마다 꺾이는 사선 난간벽) ──
function outStair(F, u0, u1, y0, floors, fh) {
  const g = F.g, d = 1.15, x = (u, e) => F.x(u, e), z = (u, e) => F.z(u, e);
  for (let f = 0; f < floors; f++) { const y = y0 + f * fh, dir = f & 1, a = dir ? u1 : u0, b = dir ? u0 : u1;   // 앞쪽 비스듬한 난간벽 (한 층 오름)
    if (f < floors - 1) { const s0 = dir ? y + fh : y, s1 = dir ? y : y + fh; g.quad(x(u0, d), s0 - .12, z(u0, d), x(u1, d), s1 - .12, z(u1, d), x(u1, d), s1 + .72, z(u1, d), x(u0, d), s0 + .72, z(u0, d), [0, stripV('concc', .4), (u1 - u0) / WRAP, stripV('concc', 2.9)], [.8, .76, .7]); g.rod(x(u0, d), s0 + 1.0, z(u0, d), x(u1, d), s1 + 1.0, z(u1, d), .035, C.rail); for (let k = 0; k <= 4; k++) { const t = k / 4, u = u0 + (u1 - u0) * t, q = s0 + (s1 - s0) * t; g.rod(x(u, d), q + .7, z(u, d), x(u, d), q + 1, z(u, d), .02, C.rail); } }
    F.bx(u0 - .1, u1 + .1, y - .14, y, 0, d, WHITE, { strip: 'ledge', bottom: true }); void a; void b; }
  F.bx(u0 - .15, u1 + .15, y0 + floors * fh - .1, y0 + floors * fh + .04, 0, d + .2, WHITE, { strip: 'ledge', bottom: true });
}
// 새시 베란다: 벽에서 튀어나온 난간벽 + 유리
function balcony(F, a, b, y, fh, out, wall, col, p) {
  const k = pick(WIDE), on = rnd() < p, n = on ? pick(WN) : null, uv = cellUV(k), q = 1.02; F.bx(a, b, y - .12, y + q, 0, out, col, { strip: wall, bottom: true, top: false });
  F.g.lit(on ? rr(.6, .95) : 0, n ? nightOf(k, n) : null, 1); F.bx(a + .04, b - .04, y + q, y + fh - .2, 0, out - .05, WHITE, { uv: flip(uv), side: [uv[0], uv[1], uv[0] + (uv[2] - uv[0]) * .3, uv[3]], top: false }); F.g.lit(); F.bx(a, b, y + q, y + q + .06, 0, out + .02, C.alu, { top: true });
}

// 집 한 채. full = 길가(잔손질까지)
export function house(B, Dg, [x1, x2, z1, z2, fl], key, type, lamps, full = false) {
  const S = sides(x1, x2, z1, z2), F = new Face(B, ...S[key]), w = F.w, G = Dg || B, fh = 2.8, p = .3, others = [...'nsew'].filter(k => k !== key && faceSeen(x1, x2, z1, z2, k));
  if (type === 'pilotis') {   // 1층 주차장을 띄운 4~5층 다세대
    const wall = pick(['brick', 'tile', 'brickv']), col = jit(pick(TINT[wall]), .06), y0 = 2.7, n = Math.max(3, fl) - 1, H = y0 + n * fh; F.strip(0, w, 0, y0, -4.2, 'concw', [.5, .5, .5]); for (let i = 0; i <= 3; i++) F.bx(w * i / 3 - (i ? i < 3 ? .2 : .4 : 0), w * i / 3 + (i ? i < 3 ? .2 : 0 : .4), 0, y0, -.45, 0, WHITE, { strip: 'concw', top: false });
    F.bx(0, w, y0 - .35, y0, -4.2, .02, mulc(WHITE, .9), { strip: 'ledge', bottom: true, top: false }); lamps.push([F.x(w / 2, -2), 2.2, F.z(w / 2, -2), .5, .52, .45, 7]);
    const nb = w > 12 ? 2 : 1, bw = 3.5; for (let f = 0; f < n; f++) { const y = y0 + f * fh, ops = []; for (let i = 0; i < nb; i++) { const c = w * (nb > 1 ? .27 + i * .46 : .34); balcony(F, c - bw / 2, c + bw / 2, y, fh, 1.15, wall, col, p); } const xs = nb > 1 ? [.5] : [.74]; for (const s of xs) ops.push({ a: w * s - .7, b: w * s + .7, s: y + 1.0, t: y + 2.15 }); F.cut(0, w, y, y + fh, wall, col, ops); ops.forEach(q => { winNar(F, q, .1, col, p); if (full && rnd() < .5) acUnit(F.on(G), q.b + .5, y + .5); }); }
    for (const k of others) { const E = new Face(B, ...S[k]); for (let f = 0; f < n; f++) { const y = y0 + f * fh, ops = [.25, .62].map(s => ({ a: E.w * s - .55, b: E.w * s + .55, s: y + 1.05, t: y + 2.05 })); E.cut(0, E.w, y, y + fh, wall, mulc(col, .96), ops); ops.forEach(q => winNar(E, q, .09, col, p * .8)); } E.strip(0, E.w, 0, y0, -.3, 'concw', [.55, .55, .55]); }
    rooftop(B, G, x1, x2, z1, z2, H, key, { wall, home: 1, green: rnd() < .7 }); return H;
  }
  if (type === 'tileroof') {  // 80년대 2층 양옥: 기와 모임지붕 · 콘크리트 난간 베란다
    const wall = pick(['brickv', 'brick', 'concc']), col = jit(pick(TINT[wall]), .06), H = .5 + 2 * fh, e = .6, vb = { a: w * .1, b: w * .55 };
    for (const k of [key, ...others]) { const E = k === key ? F : new Face(B, ...S[k]); E.strip(0, E.w, 0, .5, .03, 'granite', [.8, .8, .8]); for (let f = 0; f < 2; f++) { const y = .5 + f * fh, ops = k === key ? [{ a: vb.a, b: vb.b, s: y + (f ? .05 : .75), t: y + 2.2, w: 1 }, { a: w * .7, b: w * .7 + 1.5, s: y + .95, t: y + 2.05 }] : [.3, .68].map(s => ({ a: E.w * s - .6, b: E.w * s + .6, s: y + 1, t: y + 2.05 })); E.cut(0, E.w, y, y + fh, wall, col, ops); ops.forEach(q => { q.w ? winWide(E, q, .12, col, .42, true) : winNar(E, q, .1, col, p); if (k === key) sill(E, q, WHITE); }); } }
    F.bx(vb.a - .4, vb.b + .4, .5 + fh - .16, .5 + fh, 0, 1.3, WHITE, { strip: 'ledge', bottom: true }); F.bx(vb.a - .4, vb.b + .4, .5 + fh + .85, .5 + fh + .97, 1.16, 1.32, C.white); for (let i = 0; i <= 9; i++) { const u = vb.a - .35 + (vb.b - vb.a + .7) * i / 9; F.bx(u - .055, u + .055, .5 + fh, .5 + fh + .85, 1.18, 1.29, C.white, { top: false }); } for (const u of [vb.a - .35, vb.b + .35]) F.bx(u - .1, u + .1, 0, .5 + fh - .16, 1.08, 1.28, C.white, { top: false });
    const X1 = x1 - e, X2 = x2 + e, Z1 = z1 - e, Z2 = z2 + e, r = 1.9, lx = X2 - X1 > Z2 - Z1, h = (lx ? Z2 - Z1 : X2 - X1) / 2, a = lx ? [X1 + h, (Z1 + Z2) / 2, X2 - h] : null, m = lx ? null : [(X1 + X2) / 2, Z1 + h, Z2 - h], P = lx ? [[a[0], a[1]], [a[2], a[1]]] : [[m[0], m[1]], [m[0], m[2]]], tc = pick([WHITE, [.55, .62, .72], [.62, .6, .58]]), rv = n => [0, stripV('rooft', .02), n / WRAP, stripV('rooft', .98)], Q = (ax, az, bx, bz, c, d) => { const mid = .5, y = H + r, L = Math.hypot(bx - ax, bz - az); const lerp = (s, t, k) => s + (t - s) * k; B.quad(ax, H, az, bx, H, bz, lerp(bx, c[0], mid), H + r / 2, lerp(bz, c[1], mid), lerp(ax, d[0], mid), H + r / 2, lerp(az, d[1], mid), rv(L), tc); B.quad(lerp(ax, d[0], mid), H + r / 2, lerp(az, d[1], mid), lerp(bx, c[0], mid), H + r / 2, lerp(bz, c[1], mid), c[0], y, c[1], d[0], y, d[1], rv(L * .7), tc); };
    if (lx) { Q(X1, Z2, X2, Z2, P[1], P[0]); Q(X2, Z1, X1, Z1, P[0], P[1]); Q(X2, Z2, X2, Z1, P[1], P[1]); Q(X1, Z1, X1, Z2, P[0], P[0]); } else { Q(X1, Z2, X2, Z2, P[1], P[1]); Q(X2, Z1, X1, Z1, P[0], P[0]); Q(X2, Z2, X2, Z1, P[0], P[1]); Q(X1, Z1, X1, Z2, P[1], P[0]); }
    B.box(X1, X2, H - .16, H, Z1, Z2, C.white, undefined, 't'); if (rnd() < .5) antenna(B, (x1 + x2) / 2, (z1 + z2) / 2, H + 1.4, 2.4); return H + r;
  }
  if (type === 'old') {       // 단층 · 2층 오래된 집: 함석 덧지붕 · 벗겨진 칠
    const n = fl > 3 ? 2 : 1, H = .3 + n * fh, wall = 'concc', col = jit(pick(TINT.concc), .08); for (const k of [key, ...others]) { const E = k === key ? F : new Face(B, ...S[k]); for (let f = 0; f < n; f++) { const y = .3 + f * fh, m = Math.max(2, Math.round(E.w / 3.6)), ops = []; for (let i = 0; i < m; i++) { const c = E.w * (i + .5) / m; ops.push(k === key && !f && i === 1 ? { a: c - .45, b: c + .45, s: y, t: y + 2.05, dr: 1 } : { a: c - .7, b: c + .7, s: y + .95, t: y + 1.95 }); } E.cut(0, E.w, f ? y : 0, y + fh, wall, f ? col : mulc(col, .9), ops); ops.forEach(q => q.dr ? E.win(q, .12, 'doorv', null, 0, col) : winNar(E, q, .1, col, p)); } }
    const e = .5, r = .9, c = pick([WHITE, [1.1, .68, .56], [.7, .8, .76]]), alongX = key === 'n' || key === 's', X1 = x1 - e, X2 = x2 + e, Z1 = z1 - e, Z2 = z2 + e, v0 = stripV('roofm', 0), v1 = stripV('roofm', .97), hi = H + r;
    if (alongX) { const m = (z1 + z2) / 2; B.quad(X1, H, Z2, X2, H, Z2, X2, hi, m, X1, hi, m, [0, v0, (X2 - X1) / WRAP, v1], c); B.quad(X2, H, Z1, X1, H, Z1, X1, hi, m, X2, hi, m, [0, v0, (X2 - X1) / WRAP, v1], c); B.quad(x1, H, z1, x1, H, z2, x1, hi, m, x1, hi, m, GAB, [.75, .7, .64]); B.quad(x2, H, z2, x2, H, z1, x2, hi, m, x2, hi, m, GAB, [.75, .7, .64]); }
    else { const m = (x1 + x2) / 2; B.quad(X2, H, Z2, X2, H, Z1, m, hi, Z1, m, hi, Z2, [0, v0, (Z2 - Z1) / WRAP, v1], c); B.quad(X1, H, Z1, X1, H, Z2, m, hi, Z2, m, hi, Z1, [0, v0, (Z2 - Z1) / WRAP, v1], c); B.quad(x1, H, z2, x2, H, z2, m, hi, z2, m, hi, z2, GAB, [.75, .7, .64]); B.quad(x2, H, z1, x1, H, z1, m, hi, z1, m, hi, z1, GAB, [.75, .7, .64]); }
    B.box(X1, X2, H - .1, H, Z1, Z2, C.white, undefined, 't'); return hi;
  }
  // 빨간 벽돌 빌라: 반지하 창 · 흰 층띠 · 바깥 계단
  const wall = pick(['brick', 'brickv', 'brickv']), col = jit(pick(TINT[wall]), .06), n = Math.min(4, fl), y0 = .9, H = y0 + n * fh, stw = 2.7, right = rnd() < .5, u0 = right ? 0 : stw, u1 = right ? w - stw : w;
  for (const k of [key, ...others]) { const E = k === key ? F : new Face(B, ...S[k]), a = k === key ? u0 : 0, b = k === key ? u1 : E.w, bw = b - a, m = Math.max(1, Math.round(bw / 4.4)), base = []; for (let i = 0; i < m * 2; i++) base.push({ a: a + bw * (i + .5) / (m * 2) - .5, b: a + bw * (i + .5) / (m * 2) + .5, s: .2, t: .62 });
    E.cut(a, b, 0, y0, 'concw', [.72, .72, .72], base); base.forEach(q => winNar(E, q, .1, col, .25));
    for (let f = 0; f < n; f++) { const y = y0 + f * fh, ops = []; if (k === key) for (let i = 0; i < m; i++) { const c = a + bw * (i + .5) / m, h = Math.min(1.45, bw / m * .3); ops.push({ a: c - bw / m * .16 - h, b: c - bw / m * .16 + h, s: y + .55, t: y + 2.2, w: 1 }); if (bw / m > 4) ops.push({ a: c + bw / m * .3 - .5, b: c + bw / m * .3 + .5, s: y + 1.1, t: y + 2.1 }); } else for (const s of [.26, .66]) ops.push({ a: E.w * s - .6, b: E.w * s + .6, s: y + 1, t: y + 2.05 });
      E.cut(a, b, y, y + fh, wall, col, ops); ops.forEach(q => { q.w ? winWide(E, q, .13, col, .4, true) : winNar(E, q, .1, col, p); if (q.w) { E.bx(q.a - .1, q.b + .1, q.s + .5, q.s + .55, .0, .16, C.rail); E.bx(q.a - .1, q.b + .1, q.s - .08, q.s, 0, .18, WHITE, { strip: 'ledge', bottom: true }); if (full) for (let i = 0; i <= 10; i++) E.on(G).bx(q.a + (q.b - q.a) * i / 10 - .014, q.a + (q.b - q.a) * i / 10 + .014, q.s, q.s + .5, .12, .15, C.rail, { top: false }); } if (full && rnd() < .3) acUnit(E.on(G), q.b + .55, y + .4); });
      E.bx(a, b, y + fh - .24, y + fh + .02, 0, .07, C.white, { strip: 'ledge', bottom: true }); } }
  { const s0 = right ? w - stw : 0, s1 = right ? w : stw, dw = -1.0; for (let f = 0; f < n; f++) { const y = y0 + f * fh; F.strip(s0, s1, f ? y : 0, y + fh, dw, wall, mulc(col, .7)); B.lit(0); F.q(s0 + .8, s0 + 1.65, y + .02, y + 2.0, dw + .02, cellUV('doorv'), WHITE); if (rnd() < .55) lamps.push([F.x(s0 + 1.3, .2), y + 2.3, F.z(s0 + 1.3, .2), .62, .56, .4, 4.5]); } for (const [u, k] of [[s0, 1], [s1, -1]]) { const x = e => F.x(u, e), z = e => F.z(u, e); k > 0 ? B.quad(x(0), 0, z(0), x(dw), 0, z(dw), x(dw), H, z(dw), x(0), H, z(0), cellUV('white'), [.3, .2, .16]) : B.quad(x(dw), 0, z(dw), x(0), 0, z(0), x(0), H, z(0), x(dw), H, z(dw), cellUV('white'), [.3, .2, .16]); } outStair(F, s0 + .15, s1 - .15, y0, n, fh); }
  F.bx(-.25, w + .25, H - .02, H + .16, -.2, .4, C.white, { strip: 'ledge', bottom: true }); rooftop(B, G, x1, x2, z1, z2, H + .1, key, { wall, home: 1, green: rnd() < .75, ph: .95 }); return H;
}
// 길가 담장 + 철대문 (주택가 앞)
export function yardWall(B, x1, x2, z, n, lamps) {
  const F = new Face(B, ...(n > 0 ? [[x1, z], [x2, z], [0, 1]] : [[x2, z], [x1, z], [0, -1]])), w = F.w, g = w * rr(.3, .6), q = { a: g, b: g + 1.35, s: 0, t: 1.95 }, st = pick(['brickv', 'concc', 'brick']), h = 1.75;
  F.cut(0, g - .2, 0, h, st, [.9, .88, .86], []); F.cut(q.b + .2, w, 0, h, st, [.9, .88, .86], []); F.bx(0, g - .2, h, h + .1, -.16, .05, WHITE, { strip: 'ledge' }); F.bx(q.b + .2, w, h, h + .1, -.16, .05, WHITE, { strip: 'ledge' }); for (const u of [g - .2, q.b]) F.bx(u, u + .2, 0, 2.25, -.2, .06, WHITE, { strip: 'granite' });
  F.q(q.a, q.b, .06, 1.95, -.06, cellUV('gate'), [.75, 1, .9]); F.bx(q.a - .1, q.b + .1, 2.25, 2.36, -.3, .35, WHITE, { strip: 'ledge', bottom: true }); if (rnd() < .5) lamps.push([F.x(q.a - .1, .4), 2.1, F.z(q.a - .1, .4), .7, .55, .3, 5]);
}

// ── 교회: 벽돌 예배당 + 종탑 + 붉은 십자가 ──
export function church(B, [x1, x2, z1, z2], key) {
  const S = sides(x1, x2, z1, z2), H = 8.2, col = jit(WHITE, .04); for (const k of 'nsew') { if (!faceSeen(x1, x2, z1, z2, k)) continue; const E = new Face(B, ...S[k]), m = 3; for (let f = 0; f < 3; f++) E.strip(0, E.w, f * 2.75, (f + 1) * 2.75, 0, 'brickv', col); for (let i = 0; i < m; i++) { const c = E.w * (i + .5) / m; B.lit(rnd() < .3 ? .35 : 0, null, 1); E.q(c - .8, c + .8, 2, 6.2, .03, cellUV('church'), WHITE); B.lit(); } E.bx(0, E.w, H - .3, H + .1, 0, .2, C.white, { strip: 'ledge', bottom: true }); }
  const mz = (z1 + z2) / 2, r = 3.4, e = .5; B.quad(x1 - e, H, z2 + e, x2 + e, H, z2 + e, x2 + e, H + r, mz, x1 - e, H + r, mz, [0, stripV('rooft', 0), .4, stripV('rooft', .98)], [.5, .55, .62]); B.quad(x2 + e, H, z1 - e, x1 - e, H, z1 - e, x1 - e, H + r, mz, x2 + e, H + r, mz, [0, stripV('rooft', 0), .4, stripV('rooft', .98)], [.5, .55, .62]); B.quad(x1, H, z1, x1, H, z2, x1, H + r, mz, x1, H + r, mz, [0, stripV('brickv', .2), .3, stripV('brickv', 2.8)], col); B.quad(x2, H, z2, x2, H, z1, x2, H + r, mz, x2, H + r, mz, [0, stripV('brickv', .2), .3, stripV('brickv', 2.8)], col);
  const T = key === 's' || key === 'n' ? [x1 + 1, x1 + 4.2, key === 's' ? z2 - 3.4 : z1 + .2, key === 's' ? z2 - .2 : z1 + 3.4] : [key === 'w' ? x1 + .2 : x2 - 3.4, key === 'w' ? x1 + 3.4 : x2 - .2, z1 + 1, z1 + 4.2], t = sides(...T); for (const k of 'nsew') { const E = new Face(B, ...t[k]); for (let f = 0; f < 5; f++) E.strip(0, E.w, f * 3, f * 3 + 3, .02, 'brickv', col); B.lit(0, null, 1); E.q(E.w / 2 - .7, E.w / 2 + .7, 10.4, 13.6, .05, cellUV('church'), WHITE); B.lit(); for (const y of [4, 9.6, 14.8]) E.bx(-.1, E.w + .1, y, y + .25, 0, .12, C.white, { strip: 'ledge', bottom: true }); }
  const tx = (T[0] + T[1]) / 2, tz = (T[2] + T[3]) / 2; B.cyl(tx, tz, 15, 20, 1.75, .12, 8, [.42, .5, .56], { top: false }); redCross(B, tx, tz, 19.4, .8, 1.15);
}
