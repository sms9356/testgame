// 담장 밖 동네 길바닥 · 전봇대 · 세워 둔 차 · 먼 아파트 · 스카이라인 (v574)
import * as THREE from './vendor/three.module.js';
import { carParts } from './carKit.js?v=578';
import { Face, sides, faceSeen, cellUV, subUV, nightOf, stripV, WRAP, rnd, rr, pick, hex, jit, mulc, WHITE } from './townKit.js?v=578';

export const SODIUM = [1, .35, .05];
const C = { conc: hex(0xb0aca2), arm: hex(0x46474a), trans: hex(0x8d9294), steel: hex(0x4a5054), tire: hex(0x161616), glass: hex(0x1a2128), chrome: hex(0xa8acb0), head: hex(0xc8ccd0), tail: hex(0x6a1010), yellow: hex(0xd8aa30), curb: [1, 1, 1] };
const CARC = [0xc8cacc, 0xe8e8e4, 0x26282c, 0x2f3b58, 0x5e2226, 0x8a8e92, 0x46544a, 0xd8d0b8, 0xb9bdc0].map(hex);

// ── 전봇대: 콘크리트 기둥 · 노랑 검정 띠 · 완철 · 애자 · 변압기 · 통신함 · 나트륨등 ──
export function pole(B, D, x, z, sx, sz, ox, oz, k, lamps, halos) {
  const H = 11.6, a = jit(WHITE, .05), side = (s, y, r, h, col, o) => B.cyl(x + sx * s, z + sz * s, y, y + h, r, r, 8, col, o); B.cyl(x, z, 0, H, .2, .13, 8, a, { strip: 'concw' });
  B.cyl(x, z, .55, 1.5, .212, .206, 8, WHITE, { uv: cellUV('hazard'), top: false });
  const bar = (y, l) => { B.rod(x - oz * l, y, z - ox * l, x + oz * l, y, z + ox * l, .055, C.arm, 4); for (const q of [-.92, -.35, .35, .92]) D.rod(x + oz * l * q, y, z + ox * l * q, x + oz * l * q, y + .22, z + ox * l * q, .045, [.72, .7, .66], 4); };
  bar(10.9, 1.2); bar(10.0, .95);
  if (k % 2 === 0) { for (const s of [-.62, .62]) { side(s, 8.1, .27, .95, C.trans, { dome: .06 }); B.asSoft(() => side(s, 9.05, .06, .22, [.7, .68, .64])); } B.rod(x - sx * .95, 8.02, z - sz * .95, x + sx * .95, 8.02, z + sz * .95, .06, C.arm, 4); }
  D.box(x - .17 + ox * .02, x + .17 + ox * .02, 5.2, 5.75, z - .24, z + .24, [.62, .63, .6]); if (k % 3 === 1) D.box(x - .2, x + .2, 1.7, 2.3, z - .26, z + .26, [.66, .64, .58]);
  for (let y = 2.2; y < 7.4; y += .55) D.rod(x - sx * .26, y, z - sz * .26, x + sx * .26, y, z + sz * .26, .012, C.arm);
  // 등: 팔 끝에 납작한 머리, 아래를 비춘다
  const hx = x + ox * 1.9, hz = z + oz * 1.9; B.rod(x, 6.9, z, x + ox * 1.1, 7.5, z + oz * 1.1, .04, C.arm, 4); B.rod(x + ox * 1.1, 7.5, z + oz * 1.1, hx, 7.55, hz, .04, C.arm, 4);
  const w = Math.abs(ox) ? .34 : .13, d = Math.abs(ox) ? .13 : .34; B.box(hx - w, hx + w, 7.42, 7.6, hz - d, hz + d, C.trans, undefined, ''); B.lit(1); B.box(hx - w * .8, hx + w * .8, 7.34, 7.42, hz - d * .8, hz + d * .8, WHITE, cellUV('lamp'), 't'); B.lit();
  lamps.push([hx, 7.2, hz, ...mulc(SODIUM, 1.7), 29]); halos.push([hx, 7.3, hz, ...SODIUM]);
  return [x, z];
}
// 전선: 가는 선은 W(선분), 굵은 통신선 다발은 D(각기둥)
export function wires(W, D, P, ox, oz) {
  const sag = (a, b, s, seg) => { for (let k = 0; k < seg; k++) { const p = k / seg, q = (k + 1) / seg, Y = t => a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), L = (i, t) => a[i] + (b[i] - a[i]) * t; W.push(L(0, p), Y(p), L(2, p), L(0, q), Y(q), L(2, q)); } };
  for (let k = 0; k < P.length - 1; k++) { const [x1, z1] = P[k], [x2, z2] = P[k + 1];
    for (const [o, y] of [[-1.1, 11.1], [-.42, 11.1], [.42, 11.1], [1.1, 11.1], [-.85, 10.2], [.85, 10.2], [.3, 9.3]]) sag([x1 + oz * o, y, z1 + ox * o], [x2 + oz * o, y, z2 + ox * o], rr(.35, .8), 7);
    for (const [y, r, s] of [[6.35, .05, .55], [6.05, .075, .75], [5.75, .035, .95]]) { const e = rr(-.08, .08); let p = null; for (let i = 0; i <= 7; i++) { const t = i / 7, q = [x1 + (x2 - x1) * t + ox * .2, y - s * 4 * t * (1 - t) + e, z1 + (z2 - z1) * t + oz * .2]; if (p) D.rod(...p, ...q, r, [.06, .06, .065]); p = q; } }
    for (let d = 0; d < 4; d++) { const t = rr(.1, .9), bx = x1 + (x2 - x1) * t - ox * rr(4, 5.5), bz = z1 + (z2 - z1) * t - oz * rr(4, 5.5); sag([x1, rr(6, 9.2), z1], [bx, rr(4.8, 8), bz], rr(.2, .6), 5); }   // 건물로 가는 인입선
    if (rnd() < .6) { const t = rr(.2, .8), cx = x1 + (x2 - x1) * t, cz = z1 + (z2 - z1) * t; for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283, b = (q + 1) / 10 * 6.283, sx = Math.abs(oz), sz = Math.abs(ox); W.push(cx + Math.cos(a) * .38 * sx, 5.55 + Math.sin(a) * .38, cz + Math.cos(a) * .38 * sz, cx + Math.cos(b) * .38 * sx, 5.55 + Math.sin(b) * .38, cz + Math.cos(b) * .38 * sz); } }   // 감아 둔 통신선
  }
}

// ── 차: 승용 · 경차 · SUV · 승합 · 1톤 트럭 (옆모습을 폭으로 밀어 낸 몸통 + 안으로 기운 유리) ──
//   옆모습 [앞뒤 f, 높이 y] 앞 → 뒤, 유리칸 [아래 앞, 위 앞, 위 뒤, 아래 뒤, 아래 높이, 지붕 높이]
const SHAPE = {
  sedan: { w: .87, b: [[2.18, .3], [2.22, .55], [2.1, .72], [1.05, .92], [-1.35, .97], [-2.12, .93], [-2.2, .6], [-2.16, .32]], c: [1.1, .28, -.95, -1.62, .93, 1.43], wb: 1.3, r: .3 },
  mini: { w: .75, b: [[1.72, .3], [1.76, .6], [1.6, .82], [1.0, .95], [-1.5, .98], [-1.7, .9], [-1.74, .55], [-1.7, .32]], c: [1.08, .4, -1.3, -1.62, .95, 1.5], wb: 1.12, r: .27 },
  suv: { w: .92, b: [[2.2, .38], [2.24, .75], [2.1, .98], [1.05, 1.1], [-1.9, 1.12], [-2.2, 1.05], [-2.26, .7], [-2.2, .4]], c: [1.1, .4, -1.75, -2.15, 1.08, 1.74], wb: 1.35, r: .36 },
  van: { w: .9, b: [[2.4, .35], [2.44, .7], [2.3, .98], [1.75, 1.12], [-2.2, 1.14], [-2.4, 1.1], [-2.42, .7], [-2.38, .38]], c: [1.8, 1.05, -2.15, -2.35, 1.12, 1.93], wb: 1.5, r: .33 },
  cab: { w: .86, b: [[2.4, .4], [2.44, .8], [2.4, 1.12], [2.36, 1.14], [.85, 1.14], [.82, 1.1], [.8, .7], [.8, .42]], c: [2.36, 2.0, .95, .85, 1.12, 1.95], wb: 1.55, r: .34 },
};
let KIT = null, plateK = 0;
export function car(g, x, z, ry, kind, near = false) {
  const col = pick(CARC), cs = Math.cos(ry), sn = Math.sin(ry), P = (f, s) => [x + sn * f - cs * s, z + cs * f + sn * s], w0 = cellUV('white');
  const pl = i => subUV('plates', (i % 2) / 2, 1 - ((i >> 1) + 1) / 4, (i % 2) / 2 + .5, 1 - (i >> 1) / 4);
  if (near && kind < .62) {   // 정문 · 정류장 앞은 주차장과 같은 차 모델
    KIT ||= Object.fromEntries(['sedan', 'mini', 'suv'].map(k => { const q = carParts(k, 'lo'); for (const p in q) q[p].rotateY(-Math.PI / 2); return [k, q]; }));
    const K = KIT[kind < .3 ? 'sedan' : kind < .5 ? 'mini' : 'suv'], m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), T = { glass: C.glass, dark: C.tire, chrome: C.chrome, head: C.head, tail: C.tail }; for (const p in K) g.append(K[p], m, p === 'paint' ? col : T[p] || WHITE, p === 'plate' ? pl(plateK % 8) : null); plateK++; return;
  }
  const n = kind < .3 ? 'sedan' : kind < .5 ? 'mini' : kind < .62 ? 'suv' : kind < .78 ? 'van' : 'cab', S = SHAPE[n], W = S.w, body = n === 'cab' ? hex(0x2f4f8c) : col, q = (a, ay, b, by, c, cy, d, dy, uv, k) => g.quad(a[0], ay, a[1], b[0], by, b[1], c[0], cy, c[1], d[0], dy, d[1], uv, k);
  { const e = .25, f = n === 'cab' ? 2.7 : S.b[0][0] + e, a = P(f, -W - e), b = P(-f, -W - e), c = P(-f, W + e), d = P(f, W + e), y = .02; q(d, y, a, y, b, y, c, y, [0, stripV('asph', .2), .08, stripV('asph', 1.6)], [.3, .3, .32]); }   // 차 밑 그늘
  for (let i = 0; i < S.b.length - 1; i++) { const [f1, y1] = S.b[i], [f2, y2] = S.b[i + 1]; q(P(f1, W), y1, P(f1, -W), y1, P(f2, -W), y2, P(f2, W), y2, w0, i < 1 || i > 5 ? mulc(body, .8) : body); }
  // 옆면: 위 판 + 아래 몰딩
  const lo = S.b[0][1]; for (const s of [1, -1]) for (let i = 1; i < S.b.length - 2; i++) { const [f1, y1] = S.b[i], [f2, y2] = S.b[i + 1], a = P(f1, W * s), b = P(f2, W * s), m = lo + .18; s > 0 ? (q(b, m, a, m, a, y1, b, y2, w0, body), q(b, lo, a, lo, a, m, b, m, w0, mulc(body, .5))) : (q(a, m, b, m, b, y2, a, y1, w0, body), q(a, lo, b, lo, b, m, a, m, w0, mulc(body, .5))); }
  { const [f1, f2, f3, f4, y1, y2] = S.c, i = W - .06, t = W - .2; g.lit(0, null, 1);   // 유리 네 면 · 지붕 · 기둥
    q(P(f1, i), y1, P(f1, -i), y1, P(f2, -t), y2, P(f2, t), y2, w0, C.glass); q(P(f4, -i), y1, P(f4, i), y1, P(f3, t), y2, P(f3, -t), y2, w0, C.glass); q(P(f4, i), y1, P(f1, i), y1, P(f2, t), y2, P(f3, t), y2, w0, C.glass); q(P(f1, -i), y1, P(f4, -i), y1, P(f3, -t), y2, P(f2, -t), y2, w0, C.glass); g.lit();
    q(P(f2, t), y2, P(f2, -t), y2, P(f3, -t), y2, P(f3, t), y2, w0, mulc(body, 1.1)); const e = .012; for (const m of n === 'van' ? [f1 - .05, .45, -.85, f4 + .05] : n === 'cab' ? [f1 - .04, f4 + .06] : [f1 - .06, (f1 + f4) / 2 + .1, f4 + .08]) { const k = (m - f4) / (f1 - f4), u = f3 + (f2 - f3) * k; for (const s of [1, -1]) { const a = P(m - .045, (i + e) * s), b = P(m + .045, (i + e) * s), c = P(u + .045, (t + e) * s), d = P(u - .045, (t + e) * s); s > 0 ? q(a, y1, b, y1, c, y2, d, y2, w0, body) : q(b, y1, a, y1, d, y2, c, y2, w0, body); } } }
  const F = S.b[1][0] + .012, R = S.b.at(-2)[0] - .012, yl = (S.b[1][1] + S.b[2][1]) / 2; for (const s of [1, -1]) { const a = s * (W - .1), b = s * (W - .42), l = Math.max(a, b), r = Math.min(a, b); q(P(F, l), yl - .12, P(F, r), yl - .12, P(F - .06, r), yl + .06, P(F - .06, l), yl + .06, w0, C.head); q(P(R, r), yl - .1, P(R, l), yl - .1, P(R + .02, l), yl + .12, P(R + .02, r), yl + .12, w0, C.tail); }
  { const u = pl(plateK++ % 8), y = S.b[1][1] - .16; q(P(R, -.26), y, P(R, .26), y, P(R, .26), y + .12, P(R, -.26), y + .12, u, WHITE); q(P(F, .26), y - .05, P(F, -.26), y - .05, P(F, -.26), y + .07, P(F, .26), y + .07, u, WHITE); }
  const wheel = (f, s) => { const r = S.r, o = P(f, (W + .01) * s), h = P(f, (W + .022) * s), at = (c, t, v) => [c[0] + sn * Math.cos(t) * v, r + Math.sin(t) * v, c[1] + cs * Math.cos(t) * v], fan = (c, t, v, k) => { const A = at(c, t, v), B = at(c, t + .7854, v), D = at(c, t + 1.5708, v), O = [c[0], r, c[1]]; s > 0 ? g.quad(...O, ...A, ...B, ...D, w0, k) : g.quad(...O, ...D, ...B, ...A, w0, k); };
    for (let k = 0; k < 4; k++) { fan(o, k * 1.5708, r, C.tire); fan(h, k * 1.5708, r * .5, [.3, .31, .32]); } };
  g.asSoft(() => { for (const s of [1, -1]) { wheel(S.wb, s); wheel(-S.wb, s); } });
  if (n === 'cab') {   // 짐칸: 바닥 · 옆 문짝 · 덮개 짐
    const bx = (f1, f2, s1, s2, y1, y2, c, uv = w0) => { const A = P(f1, s2), B = P(f1, s1), D = P(f2, s1), E = P(f2, s2); q(A, y1, B, y1, B, y2, A, y2, uv, c); q(B, y1, D, y1, D, y2, B, y2, uv, c); q(D, y1, E, y1, E, y2, D, y2, uv, c); q(E, y1, A, y1, A, y2, E, y2, uv, c); q(A, y2, B, y2, D, y2, E, y2, uv, mulc(c, 1.1)); };
    bx(.7, -2.4, -.84, .84, .62, .78, C.steel); bx(.7, .64, -.84, .84, .78, 1.2, body); bx(-2.34, -2.4, -.84, .84, .78, 1.15, body); bx(.64, -2.34, .8, .84, .78, 1.15, body); bx(.64, -2.34, -.84, -.8, .78, 1.15, body); if (rnd() < .6) bx(.4, -2.0, -.7, .7, .8, rr(1.2, 1.7), pick([hex(0x3d6a55), hex(0x35557c), hex(0x9a8a6a)]), subUV('goods', 0, 0, .3, .5));
  }
}
// 배달 오토바이 (언더본 + 배달통)
export function scooter(g, x, z, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry), P = (f, s) => [x + sn * f - cs * s, z + cs * f + sn * s], w0 = cellUV('white'), body = pick([hex(0xa82a20), hex(0xd8d4c8), hex(0x26386a)]), blk = hex(0x1c1c1e);
  const b = (f, y, sx, sy, sz, c, lean = 0) => { const p = (i, j, h) => { const q = P(f + j * sz / 2 + (h ? lean : 0), i * sx / 2); return [q[0], y + (h ? sy : 0), q[1]]; }, Q = (A, B, D, E) => g.quad(...A, ...B, ...D, ...E, w0, c); Q(p(1, 1, 0), p(-1, 1, 0), p(-1, 1, 1), p(1, 1, 1)); Q(p(-1, 1, 0), p(-1, -1, 0), p(-1, -1, 1), p(-1, 1, 1)); Q(p(-1, -1, 0), p(1, -1, 0), p(1, -1, 1), p(-1, -1, 1)); Q(p(1, -1, 0), p(1, 1, 0), p(1, 1, 1), p(1, -1, 1)); Q(p(1, 1, 1), p(-1, 1, 1), p(-1, -1, 1), p(1, -1, 1)); };
  for (const f of [.6, -.58]) { const a = P(f, -.05), c = P(f, .05); g.rod(a[0], .25, a[1], c[0], .25, c[1], .25, blk, 12); const d = P(f, -.056), e = P(f, .056); for (const [o, s] of [[d, -1], [e, 1]]) for (let k = 0; k < 6; k += 2) { const t = q => [o[0] + sn * Math.cos(q * 1.047) * .24, .25 + Math.sin(q * 1.047) * .24, o[1] + cs * Math.cos(q * 1.047) * .24], A = t(k), B = t(k + 1), D = t(k + 2); s > 0 ? g.quad(o[0], .25, o[1], ...D, ...B, ...A, w0, [.12, .12, .13]) : g.quad(o[0], .25, o[1], ...A, ...B, ...D, w0, [.12, .12, .13]); } }
  b(0, .2, .28, .1, .62, blk); b(-.38, .28, .32, .4, .56, body); b(-.34, .68, .3, .09, .56, blk); b(.36, .24, .4, .6, .07, body, -.1); b(.6, .5, .13, .06, .42, body); b(.52, .5, .06, .52, .06, C.chrome, -.14); b(.36, 1.0, .62, .035, .035, blk); b(.42, .94, .2, .14, .12, body); b(.5, .96, .13, .09, .04, C.head);
  for (const s of [-1, 1]) { const o = P(.36, s * .24); g.rod(o[0], 1.02, o[1], o[0], 1.26, o[1], .012, blk); g.box(o[0] - .045, o[0] + .045, 1.24, 1.33, o[1] - .045, o[1] + .045, C.chrome, w0); }
  b(-.68, .74, .38, .03, .4, C.chrome); b(-.86, .62, .04, .12, .3, C.tail); b(-.7, .77, .46, .42, .44, hex(0xb02018)); b(-.7, 1.19, .48, .04, .46, hex(0xe8e4d8));
}

// ── 버스 정류장 (2008년식 갈색 철제 · 뒤 유리 · 광고판) ──
export function busStop(B, lamps, halos) {
  const x0 = 8.2, x1 = 13.8, zf = 83.7, zb = 85.6, sh = hex(0x5a463a), w0 = cellUV('white');
  for (const [x, z] of [[x0, zb], [x1, zb], [x0, zf + .3], [x1, zf + .3], [11, zb]]) B.box(x - .05, x + .05, .14, 2.65, z - .05, z + .05, sh);
  B.box(x0 - .3, x1 + .3, 2.62, 2.8, zf - .3, zb + .2, sh, w0, ''); B.box(x0 - .1, x1 + .1, 2.8, 2.88, zf - .1, zb, [.5, .52, .52]);
  B.lit(.8); B.box(10.1, 11.9, 2.54, 2.61, 84.45, 84.65, WHITE, cellUV('lamp'), 't'); B.lit();   // 처마 밑 등
  for (const [a, b] of [[x0 + .05, 10.95], [11.05, x1 - .05]]) { B.lit(0, null, 1); B.box(a, b, .55, 2.35, zb - .02, zb + .02, [.12, .16, .17]); B.lit(); B.box(a, b, .5, .55, zb - .04, zb + .04, sh); B.box(a, b, 2.35, 2.4, zb - .04, zb + .04, sh); }
  for (let k = 0; k < 3; k++) B.box(x0 + .5, x1 - .5, .54, .58, zb - .55 + k * .16, zb - .43 + k * .16, hex(0x8a5a34)); for (const x of [x0 + .9, 11, x1 - .9]) B.box(x - .04, x + .04, .14, .54, zb - .5, zb - .12, C.steel);
  B.box(x1 - .1, x1 + .1, .4, 2.45, zf + .3, zb - .05, sh); const ad = new Face(B, [x1 + .11, zb - .15], [x1 + .11, zf + .4], [1, 0]), ad2 = new Face(B, [x1 - .11, zf + .4], [x1 - .11, zb - .15], [-1, 0]); B.lit(.9); ad.q(.0, ad.w, .6, 2.35, 0, cellUV('ad'), WHITE); ad2.q(0, ad2.w, .6, 2.35, 0, cellUV('ad'), WHITE); B.lit();
  B.rod(15.25, .14, 82.6, 15.25, 3.05, 82.6, .045, C.steel, 6); const s = cellUV('bus'); B.lit(.12); B.quad(15.62, 2.2, 82.55, 14.88, 2.2, 82.55, 14.88, 2.95, 82.55, 15.62, 2.95, 82.55, s, WHITE); B.quad(14.88, 2.2, 82.65, 15.62, 2.2, 82.65, 15.62, 2.95, 82.65, 14.88, 2.95, 82.65, s, WHITE); B.lit();
  lamps.push([11, 2.4, 84.5, .6, .57, .46, 11]); halos.push([11, 2.5, 84.5, .6, .56, .42]);
}
// ── 놀이터 (상가 사이 작은 어린이공원) ──
export function playground(B, lamps, halos) {
  const w0 = cellUV('white'), blue = hex(0x2f62a8), red = hex(0xb23a2e), yel = hex(0xd8b23a), green = hex(0x3a7a4a), wood = hex(0x8a6a40);
  B.ground(-37.6, -24.4, 86.4, 99.5, .03, 'pave', [.95, .8, .58], { m: 3, step: 3 });
  for (let x = -37.6; x < -24.5; x += .55) if (x < -32.2 || x > -29.8) B.rod(x, 0, 86.45, x, .78, 86.45, .025, green); for (const [a, b] of [[-37.6, -32.2], [-29.8, -24.4]]) for (const y of [.2, .72]) B.rod(a, y, 86.45, b, y, 86.45, .03, green);
  for (const [a, b, c, d] of [[-37.6, -24.4, 99.4, 99.5], [-37.6, -37.5, 86.4, 99.5], [-24.5, -24.4, 86.4, 99.5]]) B.box(a, b, 0, .85, c, d, [.8, .84, .78], [0, stripV('concc', .5), .3, stripV('concc', 1.4)]);
  for (const [x, z] of [[-35.5, 90], [-34, 90], [-35.5, 91.5], [-34, 91.5]]) B.rod(x, 0, z, x, 3.1, z, .06, blue, 5); B.box(-35.6, -33.9, 1.55, 1.65, 89.9, 91.6, red, w0, ''); B.quad(-35.8, 3.0, 91.8, -33.7, 3.0, 91.8, -34.75, 3.8, 90.75, -34.75, 3.8, 90.75, w0, red); B.quad(-33.7, 3.0, 89.7, -35.8, 3.0, 89.7, -34.75, 3.8, 90.75, -34.75, 3.8, 90.75, w0, red); B.quad(-33.7, 3, 91.8, -33.7, 3, 89.7, -34.75, 3.8, 90.75, -34.75, 3.8, 90.75, w0, red);
  B.quad(-35.1, .25, 95, -34.3, .25, 95, -34.3, 1.65, 91.6, -35.1, 1.65, 91.6, w0, yel); for (const x of [-35.14, -34.26]) B.quad(x, .25, 95, x, 1.65, 91.6, x, 1.95, 91.6, x, .5, 95, w0, yel);
  for (const x of [-31.5, -28.3]) for (const z of [95.6, 97.6]) B.rod(x, 0, z, x, 2.4, 96.6, .05, blue, 5); B.rod(-31.5, 2.4, 96.6, -28.3, 2.4, 96.6, .05, blue, 5); for (const x of [-30.6, -29.2]) { for (const e of [-.22, .22]) B.rod(x + e, 2.4, 96.6, x + e, .5, 96.6, .012, C.steel); B.box(x - .25, x + .25, .46, .5, 96.45, 96.75, red, w0, ''); }
  B.box(-27.12, -26.88, .42, .5, 88.9, 92.1, yel, w0, ''); B.box(-27.15, -26.85, 0, .42, 90.35, 90.65, C.steel);
  for (let k = 0; k < 3; k++) B.box(-36.9, -35.1, .4, .45, 97.7 + k * .17, 97.84 + k * .17, wood); for (const x of [-36.6, -35.4]) B.box(x - .04, x + .04, 0, .4, 97.75, 98.2, C.steel);
  B.rod(-31, 0, 87.6, -31, 4.2, 87.6, .06, C.steel, 6); B.lit(1); B.cyl(-31, 87.6, 4.2, 4.5, .16, .2, 8, WHITE, { uv: cellUV('lamp') }); B.lit(); lamps.push([-31, 4.1, 88, ...mulc(SODIUM, .7), 18]); halos.push([-31, 4.35, 87.6, ...SODIUM]);
}

// ── 먼 아파트: 13층 x 3세대 사진 칸을 층 · 세대 부분으로 나눠 베란다는 튀어나오고 계단실은 들어가게 세운다 ──
const PART = [54, 84, 52, 84, 54, 10], PS = 338, FL = 13, OUT = [0, 1.2, -.7, 1.2, 0, 0];
export function apartment(B, cx, cz, along, floors, no) {
  const mod = 25.5, nm = 2, L = mod * nm, dep = 11.5, h = 2.8, H = floors * h, x1 = along ? cx - L / 2 : cx - dep / 2, x2 = along ? cx + L / 2 : cx + dep / 2, z1 = along ? cz - dep / 2 : cz - L / 2, z2 = along ? cz + dep / 2 : cz + L / 2, S = sides(x1, x2, z1, z2), NT = nightOf('aptD', 'aptN'), tint = jit(WHITE, .06), stripe = pick([hex(0x9ab0a8), hex(0xc99a78), hex(0x8fa2b8)]);
  const uvA = (m, p0, p1, r, n, fl) => { const q = subUV('aptD', (m * PS + p0 + .6) / (PS * 3), 1 - (r + n) / FL, (m * PS + p1 - .6) / (PS * 3), 1 - r / FL); return fl ? [q[2], q[1], q[0], q[3]] : q; };
  for (const k of 'nsew') { if (!faceSeen(x1, x2, z1, z2, k)) continue; const F = new Face(B, ...S[k]);
    if (F.w > 20) for (let i = 0; i < nm; i++) { let p = 0; const m = rnd() * 3 | 0;
      for (let j = 0; j < 6; j++) { const a = (i + p / PS) * mod, b = (i + (p + PART[j]) / PS) * mod, d = OUT[j]; const parts = []; for (let f = floors; f > 0;) { const n = Math.min(f, 4 + (rnd() * 6 | 0)); parts.push([f - n, n]); f -= n; }
        for (const [f0, n] of parts) { const r = rnd() * (FL - n + 1) | 0, mm = j === 2 ? m : rnd() * 3 | 0, uv = uvA(mm, p, p + PART[j], r, n, false), y0 = f0 * h, y1 = (f0 + n) * h; B.lit(j === 5 ? 0 : .95, NT); F.q(a, b, y0, y1, d, uv, tint); B.lit(0);
          if (d > 0) { const e = .3, su = uvA(mm, p, p + PART[j] * e, r, n, false); B.lit(.6, NT); const q = u => [F.x(u, 0), F.z(u, 0), F.x(u, d), F.z(u, d)], A = q(a), Z = q(b); B.quad(A[0], y0, A[1], A[2], y0, A[3], A[2], y1, A[3], A[0], y1, A[1], su, mulc(tint, .9)); B.quad(Z[2], y0, Z[3], Z[0], y0, Z[1], Z[0], y1, Z[1], Z[2], y1, Z[3], su, mulc(tint, .9)); B.lit(); } }
        if (d < 0) { const q = (u, e) => [F.x(u, e), F.z(u, e)], A = q(a, 0), A2 = q(a, d), Z = q(b, 0), Z2 = q(b, d), s = [0, stripV('apt', .3), .02, stripV('apt', 2.6)]; B.quad(A2[0], 0, A2[1], A[0], 0, A[1], A[0], H, A[1], A2[0], H, A2[1], s, mulc(tint, .5)); B.quad(A[0], 0, A[1], A2[0], 0, A2[1], A2[0], H, A2[1], A[0], H, A[1], s, mulc(tint, .75)); B.quad(Z2[0], 0, Z2[1], Z[0], 0, Z[1], Z[0], H, Z[1], Z2[0], H, Z2[1], s, mulc(tint, .75)); }
        p += PART[j]; } }
    else { const n = Math.ceil(H / 12); for (let f = 0; f < n; f++) F.q(0, F.w, f * H / n, (f + 1) * H / n, 0, [F.uo, stripV('apt', .1), F.uo + F.w / WRAP, stripV('apt', 2.9)], tint); F.q(F.w * .3, F.w * .42, 0, H, .05, cellUV('white'), stripe); F.q(F.w * .46, F.w * .5, 0, H, .05, cellUV('white'), stripe); const c = no % 12; F.q(F.w * .56, F.w * .94, H - 7.2, H - 4.4, .06, subUV('num', (c % 4) / 4, 1 - ((c >> 2) + 1) / 3, (c % 4 + 1) / 4, 1 - (c >> 2) / 3), WHITE); }
  }
  const pw = [0, stripV('parapet', .2), .5, stripV('parapet', 1.1)]; B.box(x1 - .2, x2 + .2, H, H + 1.0, z1 - .2, z2 + .2, tint, pw, 'b', [.5, .5, .48]);
  for (let i = 0; i < nm; i++) { const c = (i + (PART[0] + PART[1] + PART[2] / 2) / PS) * mod, rx = along ? x1 + c : cx, rz = along ? cz : z1 + c, a = along ? 3 : 3.6, b = along ? 3.6 : 3; B.box(rx - a, rx + a, H + 1, H + 4.2, rz - b, rz + b, mulc(tint, .92), pw, 'b', [.45, .45, .44]); B.cyl(rx, rz, H + 4.2, H + 5.6, 1.1, 1.05, 8, [.8, .82, .8]); }
  if (floors > 16) { B.rod(cx, H + 4, cz, cx, H + 9, cz, .09, C.steel); B.lit(1); B.box(cx - .28, cx + .28, H + 9, H + 9.5, cz - .28, cz + .28, WHITE, cellUV('red'), ''); B.lit(); }
}

// ── 스카이라인 고리: 산 능선 + 겹겹이 선 먼 건물 윤곽 + 창불 점 + 땅 가까운 도시 안개빛 ──
//   sil 은 안개색을 일부만 먹는 실루엣, glow 는 더하기 빛(밤에만)
export function skyline() {
  const N = 160, sp = [], sc = [], si = [], gp = [], gc = [], gi = [], mount = a => .5 + .5 * Math.sin(a + 2.2), P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const q = (p, c, i, a1, a2, r, y1, y2, c1, c2) => { const b = p.length / 3, [x1, z1] = P(a1, r), [x2, z2] = P(a2, r); p.push(x1, y1, z1, x2, y1, z2, x2, y2, z2, x1, y2, z1); c.push(...c1, ...c1, ...c2, ...c2); i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const H = a => .035 + .1 * mount(a) * (.6 + .4 * Math.sin(a * 5 + 1) * Math.sin(a * 3.3)) + .02 * Math.sin(a * 17) + .008 * Math.sin(a * 41);
  for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, i = sp.length / 3, [x1, z1] = P(a, 1), [x2, z2] = P(b, 1), t = hex(0x0d1119), o = hex(0x0a0c11); sp.push(x1, -.04, z1, x2, -.04, z2, x2, Math.max(.02, H(b)), z2, x1, Math.max(.02, H(a)), z1); sc.push(...o, ...o, ...t, ...t); si.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  for (const [r, n, h0, h1, w0, w1, col, dots] of [[.985, 190, .035, .1, .01, .034, hex(0x11151d), .5], [.97, 170, .02, .062, .012, .04, hex(0x0b0e14), .8]]) for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, city = 1 - mount(a) * .72; if (rnd() > city) continue; const w = rr(w0, w1), h = rr(h0, h1) * (.65 + city * .5); q(sp, sc, si, a, a + w, r, -.03, h, mulc(col, .8), jit(col, .2)); if (rnd() < .4) q(sp, sc, si, a + w * .3, a + w * .55, r, h, h + .006, col, col);
    const m = Math.round(w * h * 5200 * dots); for (let i = 0; i < m; i++) if (rnd() < .42) { const c = mulc(pick([[1, .78, .46], [.75, .9, .95], [1, .7, .38], [.8, .95, .8]]), rr(.05, .32)), u = a + w * rr(.08, .9), y = Math.round(rr(.1, .92) * h * 90) / 90; if (y > .016) q(gp, gc, gi, u, u + .0026, r - .004, y, y + .0028, c, c); }
  }
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, b = (k + 1) / 64 * Math.PI * 2, i = gp.length / 3, c = t => { const v = .2 + .8 * (1 - mount(t)); return [.085 * v, .058 * v, .036 * v]; }, [x1, z1] = P(a, .96), [x2, z2] = P(b, .96); gp.push(x1, -.03, z1, x2, -.03, z2, x2, .055, z2, x1, .055, z1, x2, .21, z2, x1, .21, z1); gc.push(...c(a), ...c(b), ...mulc(c(b), .8), ...mulc(c(a), .8), 0, 0, 0, 0, 0, 0); gi.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 3, i + 2, i + 4, i + 3, i + 4, i + 5); }
  const mk = (p, c, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); return g; };
  return { sil: mk(sp, sc, si), glow: mk(gp, gc, gi) };
}
