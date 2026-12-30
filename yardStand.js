// 운동장 조회대 · 관중석 · 깃대 모형 (v573) — 치수는 yardPlan.js 한 벌, 모양은 구상 그림(podium_front · stand_front · stand_seat_detail)을 따른다
//   · 단면을 길이 방향으로 밀어 만드는 조각(모서리 깎기 · 둥근 파이프)만 쓰고 재질 셋으로 합친다 → 그리기 호출 3 (+ 연설대 1 · 가까이서만 보이는 볼트 1)
//   · 재질: MI_YARD_Conc = 콘크리트 타일 3 m, MI_YARD_Trim = 칠벽 · 챌면 · 디딤 띠(가로 4 m), MI_YARD_Kit = 널 · 칠한 철 · 골강판 띠(가로 2 m). 그늘은 정점 색(바탕색 그림에는 굽지 않는다)
//   · 실시간 조명 0 · 난수 0 (world.js 의 전역 난수 차례를 건드리지 않는다)
import * as THREE from './vendor/three.module.js';
import { outTex } from './outdoorTex.js?v=577';
import { PODIUM, FLAGS, STAND, RISE, stairRun, standBack, tierTop, tierZ, bays, cheekY, LECTERN, HORNS, BINS } from './yardPlan.js?v=577';

// 띠 자리 [위에서부터 픽셀, 높이] / 1024 — tools/yard/mk_yard_tex.py 가 쓴 strips.json 과 같다 (시험이 대조)
export const STRIP = {
  wall: [0, 312], lip: [312, 40], riser0: [352, 96], riser1: [448, 96], riser2: [544, 96], tread0: [640, 192], tread1: [832, 192],
  plank0: [0, 100], plank1: [100, 100], plank2: [200, 100], plank3: [300, 100], plank4: [400, 100], plank5: [500, 100], paint: [600, 64], paintR: [664, 64], sheet: [728, 128], fascia: [856, 64], white: [920, 40], inox: [960, 32], wood: [992, 32],
};
const ULEN = { conc: 3, trim: 4, kit: 2 }, SHEET = s => (s === 'conc' ? 'conc' : /^(wall|lip|riser|tread)/.test(s) ? 'trim' : 'kit');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

let MATS = null;
export function yardMaterials() {
  if (MATS) return MATS;
  const mk = (n, o) => { const m = new THREE.MeshStandardMaterial({ map: outTex('yard_' + n), normalMap: outTex('yard_' + n, 'normal'), vertexColors: true, metalness: 0, ...o }); m.name = 'MI_YARD_' + n[0].toUpperCase() + n.slice(1); return m; };
  MATS = { conc: mk('conc', { roughness: .93 }), trim: mk('trim', { roughness: .92 }), kit: mk('kit', { roughness: 1, roughnessMap: outTex('yard_kit', 'rough') }),
    oak: new THREE.MeshStandardMaterial({ map: outTex('fac_oak'), roughnessMap: outTex('fac_oak', 'rough'), normalMap: outTex('timber', 'normal'), normalScale: new THREE.Vector2(.25, .25), vertexColors: true, metalness: 0, roughness: .85 }) };   // 연설대: 니스 칠한 나무 (셰이더는 kit 와 같은 벌)
  MATS.oak.name = 'MI_YARD_Oak'; MATS.oak.userData.surface = 'wood';
  MATS.conc.userData.surface = MATS.trim.userData.surface = 'concrete'; MATS.kit.userData.surface = 'wood'; return MATS;
}

// ── 조각 모으기: 재질마다 정점 배열 하나 ──
class Pack {
  constructor() { this.b = {}; }
  buf(k) { return this.b[k] ||= { p: [], n: [], u: [], c: [], i: [] }; }
  vert(B, p, n, u, v, c) { B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); B.u.push(u, v); if (typeof c === 'number') B.c.push(c, c, c); else B.c.push(c[0], c[1], c[2]); return B.p.length / 3 - 1; }
  // 네모: 꼭짓점 4(둘레 차례) · 법선(하나 또는 넷) · uv 4 · 색 4. 감는 방향은 법선에 맞춘다
  quad(k, P, N, UV, C = 1) {
    const B = this.buf(k), ns = Array.isArray(N) ? N : [N, N, N, N], cs = Array.isArray(C) && C.length === 4 ? C : [C, C, C, C], id = P.map((p, i) => this.vert(B, p, ns[i], UV[i][0], UV[i][1], cs[i]));
    const f = V3().subVectors(P[1], P[0]).cross(V3().subVectors(P[2], P[0])), g = f.lengthSq() < 1e-14 ? V3().subVectors(P[2], P[0]).cross(V3().subVectors(P[3], P[0])) : f, m = ns[0].clone().add(ns[1]).add(ns[2]).add(ns[3]);
    g.dot(m) >= 0 ? B.i.push(id[0], id[1], id[2], id[0], id[2], id[3]) : B.i.push(id[0], id[2], id[1], id[0], id[3], id[2]);
  }
  // 단면 밀기: prof = [{ a:[p,q], b:[p,q], s 띠, v:[a쪽, b쪽] 0~1(띠 위 = 0), c:[a쪽, b쪽] 밝기 }] · o 원점 · u 길이 방향 · v,w 단면 축 · L 길이. 단면은 (v,w) 에서 반시계
  sweep(prof, o, u, v, w, L, { off = 0, c = 1 } = {}) {
    for (const e of prof) { const dp = e.b[0] - e.a[0], dq = e.b[1] - e.a[1], l = Math.hypot(dp, dq); if (l < 1e-6) continue; const sm = e.n, nn = (q) => v.clone().multiplyScalar(q[0]).addScaledVector(w, q[1]).normalize();
      const n0 = sm ? nn(sm[0]) : nn([dq, -dp]), n1 = sm ? nn(sm[1]) : n0, at = q => o.clone().addScaledVector(v, q[0]).addScaledVector(w, q[1]), A = at(e.a), D = at(e.b), k = SHEET(e.s), U0 = off / ULEN[k], U1 = (off + L) / ULEN[k], [ca, cb] = (e.c || [1, 1]).map(x => (typeof x === 'number' ? x * c : x));
      let va, vb; if (k === 'conc') { const t = e.t || [0, l]; va = t[0] / 3; vb = t[1] / 3; } else { const [y, h] = STRIP[e.s], [a, b] = e.v || [1, 0], m = 1.5; va = 1 - (y + m + a * (h - 2 * m)) / 1024; vb = 1 - (y + m + b * (h - 2 * m)) / 1024; }
      this.quad(k, [A, A.clone().addScaledVector(u, L), D.clone().addScaledVector(u, L), D], [n0, n0, n1, n1], [[U0, va], [U1, va], [U1, vb], [U0, vb]], [ca, ca, cb, cb]); }
  }
  // 상자 (모서리 깎기 ch): 긴 축을 띠의 가로로. s = 띠 하나 또는 { top, side, end }
  box(s, x1, x2, y1, y2, z1, z2, { ch = 0, c = 1, cb = .8, bottom = false, axis, off, vr = [1, 0] } = {}) {
    const S = typeof s === 'string' ? { top: s, side: s, end: s } : s, lx = x2 - x1, ly = y2 - y1, lz = z2 - z1, ax = axis || (ly > lx && ly > lz ? 'y' : lx >= lz ? 'x' : 'z'), of = off ?? (x1 * 1.7 + z1 * 2.3 + y1 * 3.1);
    const run = (o, u, v, w, L, W, H, S3) => { const h = ch, P = [], E = (a, b, st, vv, cc, n) => P.push({ a, b, s: st, v: vv, c: cc, n, t: [a[0] + a[1], b[0] + b[1]] }), d = Math.SQRT1_2;
      E([W, 0], [W, H - h], S3.side, vr, [cb, 1]); if (h) E([W, H - h], [W - h, H], S3.top, [vr[1] + .06, vr[1]], [1.06, 1.06], [[1, .4], [.4, 1]]);
      E([W - h, H], [h, H], S3.top, vr, [1, 1]); if (h) E([h, H], [0, H - h], S3.top, [vr[1], vr[1] + .06], [1.06, 1.06], [[-.4, 1], [-1, .4]]); E([0, H - h], [0, 0], S3.side, [vr[1], vr[0]], [1, cb]); if (bottom) E([0, 0], [W, 0], S3.side, vr, [cb, cb]);
      this.sweep(P, o, u, v, w, L, { off: of, c });
      for (const [q, n] of [[0, -1], [L, 1]]) { const A = (a, b) => o.clone().addScaledVector(u, q).addScaledVector(v, a).addScaledVector(w, b), k = SHEET(S3.end), nn = u.clone().multiplyScalar(n); let uv; if (k === 'conc') uv = [[0, 0], [W / 3, 0], [W / 3, H / 3], [0, H / 3]].map(q => [q[0] + of, q[1]]);
        else { const [y, hh] = STRIP[S3.end], vb = 1 - (y + hh - 2) / 1024, vt = 1 - (y + 2) / 1024, U = W / ULEN[k]; uv = [[of, vb], [of + U, vb], [of + U, vt], [of, vt]]; } this.quad(k, [A(0, 0), A(W, 0), A(W - h * .6, H), A(h * .6, H)], nn, uv, [cb * c, cb * c, c, c]); } };
    if (ax === 'x') run(V3(x1, y1, z1), V3(1, 0, 0), V3(0, 0, 1), V3(0, 1, 0), lx, lz, ly, S); else if (ax === 'z') run(V3(x1, y1, z1), V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0), lz, lx, ly, S); else run(V3(x1, y1, z1), V3(0, 1, 0), V3(1, 0, 0), V3(0, 0, 1), ly, lx, lz, S);
  }
  // 파이프: 꺾이는 점은 안에서 둥글린다 (seg 각형 · 반지름 r 또는 [처음, 끝])
  pipe(pts, r, s = 'paint', { seg = 8, bend = .07, cap = true, c = 1, off = 0 } = {}) {
    const P = pts.map(p => V3(...p)), Q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = V3().subVectors(P[i - 1], P[i]), b = V3().subVectors(P[i + 1], P[i]), t = Math.min(bend, a.length() / 2.2, b.length() / 2.2); a.normalize(); b.normalize(); if (a.dot(b) < -.999 || !bend) { Q.push(P[i]); continue; }
      const A = P[i].clone().addScaledVector(a, t), B = P[i].clone().addScaledVector(b, t); for (const k of [0, .5, 1]) Q.push(A.clone().lerp(P[i], k).lerp(P[i].clone().lerp(B, k), k)); } Q.push(P[P.length - 1]);
    const k = SHEET(s), [y, h] = STRIP[s], B = this.buf(k); let T = V3().subVectors(Q[1], Q[0]).normalize(), N = Math.abs(T.y) > .9 ? V3(1, 0, 0) : V3(0, 1, 0), len = off, prev = null; N.addScaledVector(T, -N.dot(T)).normalize();
    for (let i = 0; i < Q.length; i++) { const t0 = i ? V3().subVectors(Q[i], Q[i - 1]).normalize() : null, t1 = i < Q.length - 1 ? V3().subVectors(Q[i + 1], Q[i]).normalize() : null, t = t0 && t1 ? t0.clone().add(t1).normalize() : (t0 || t1).clone(); if (i) len += Q[i].distanceTo(Q[i - 1]); N.addScaledVector(t, -N.dot(t)).normalize(); const Bn = V3().crossVectors(t, N), R = Array.isArray(r) ? r[0] + (r[1] - r[0]) * i / (Q.length - 1) : r, ring = [];
      const miter = t0 && t1 ? 1 / Math.max(.5, t0.dot(t)) : 1;
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, n = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a)); ring.push(this.vert(B, Q[i].clone().addScaledVector(n, R * (miter > 1 ? 1 + (miter - 1) * .5 : 1)), n, len / ULEN[k], 1 - (y + 3 + Math.abs(j / seg * 2 - 1) * (h - 6)) / 1024, c * (n.y < -.3 ? .82 : 1))); }
      if (prev) for (let j = 0; j < seg; j++) B.i.push(prev[j], prev[j + 1], ring[j], ring[j], prev[j + 1], ring[j + 1]);
      if (cap && (!i || i === Q.length - 1)) { const f = i ? t : t.clone().negate(), ids = []; for (let j = 0; j < seg; j++) { const q = V3().fromArray(B.p, ring[j] * 3); ids.push(this.vert(B, q, f, len / ULEN[k], 1 - (y + h / 2) / 1024, c)); } for (let j = 1; j < seg - 1; j++) i ? B.i.push(ids[0], ids[j], ids[j + 1]) : B.i.push(ids[0], ids[j + 1], ids[j]); }
      prev = ring; }
  }
  // 세로 판(콘크리트 타일): 가로 qs 마다 세로 rows 로 나눈다 — 아래는 흙물, 위는 빗물 때를 정점 색으로
  sheet(at, n, qs, top, bottom = () => 0) {
    const rows = 4, C = t => (t < .01 ? .62 : t < .2 ? .92 : t > .99 ? .80 : 1.02); for (let i = 0; i < qs.length - 1; i++) for (let r = 0; r < rows; r++) { const f = [0, .16, .55, .9, 1], P = [[qs[i], f[r]], [qs[i + 1], f[r]], [qs[i + 1], f[r + 1]], [qs[i], f[r + 1]]].map(([q, t]) => [q, bottom(q) + (top(q) - bottom(q)) * t, t]);
      this.quad('conc', P.map(([q, y]) => at(q, y)), n, P.map(([q, y]) => [q / 3 + n.x * .31 + n.z * .17, y / 3 + .1]), P.map(p => C(p[2]))); }
  }
  // 나무 판 (연설대): 여섯 면, 결은 긴 쪽으로. 한 칸 = 1 m · tilt = 뒤(z1)에서 앞(z2)으로 오르는 높이
  plank(x1, x2, y1, y2, z1, z2, c, { tilt = 0, along = null } = {}) {
    const L = [x2 - x1, y2 - y1, z2 - z1], g = along ?? L.indexOf(Math.max(...L)), o = x1 * 3.7 + y1 * 1.9 + z1 * 2.3, p = a => V3(a[0] ? x2 : x1, (a[1] ? y2 : y1) + (a[2] ? tilt : 0), a[2] ? z2 : z1);
    for (let ax = 0; ax < 3; ax++) for (const s of [0, 1]) { const b = (ax + 1) % 3, d = (ax + 2) % 3, n = V3(ax === 0, ax === 1, ax === 2).multiplyScalar(s ? 1 : -1), P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const a = [0, 0, 0]; a[ax] = s; a[b] = i; a[d] = j; return a; }), gb = b === g || (d !== g && L[b] > L[d]);
      this.quad('oak', P.map(p), n, P.map(a => { const u = a[b] * L[b], v = a[d] * L[d]; return gb ? [v + o, u + o] : [u + o, v + o]; }), P.map(a => { const k = (ax === 1 ? (s ? 1.05 : .55) : .72 + .28 * a[1]); return c.map(q => q * k); })); }
  }
  mesh(k, name) {
    const B = this.b[k]; if (!B) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, yardMaterials()[k]); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}

// 골강판: 골은 지붕이 기운 쪽(z)으로. 위 · 아래 두 겹 (y = 높이 함수)
function corrugate(K, x1, x2, z1, z2, yOf, pitch, amp) {
  const n = Math.round((x2 - x1) / (pitch / 2)), w = (x2 - x1) / n, [y, h] = STRIP.sheet, vv = x => { const t = ((x / .5) % 1 + 1) % 1; return 1 - (y + 3 + Math.abs(t * 2 - 1) * (h - 6)) / 1024; }, sl = (yOf(z2) - yOf(z1)) / (z2 - z1);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const xa = x1 + i * w, xb = xa + w, ua = i % 2 ? 1 : -1, N = V3(ua * 2 * amp / w * .75, 1, -sl).normalize().multiplyScalar(s), e = s > 0 ? .0015 : 0, P = (x, z, q) => V3(x, yOf(z) + q * amp + e, z), c = q => (s > 0 ? 1 : q > 0 ? .55 : 1);
    K.quad('kit', [P(xa, z1, ua), P(xb, z1, -ua), P(xb, z2, -ua), P(xa, z2, ua)], N, [[z1 / 2 + .3, vv(xa)], [z1 / 2 + .3, vv(xb)], [z2 / 2 + .3, vv(xb)], [z2 / 2 + .3, vv(xa)]], [c(ua), c(-ua), c(-ua), c(ua)]); }
}
// 같은 높이의 C형 중도리 (x 방향)
const purlin = (K, x1, x2, z, y, h = .06, d = .035) => K.box('paintR', x1, x2, y - h, y, z - d / 2, z + d / 2, { bottom: true, cb: .85, c: .9 });
// 기운 보 (z 방향): 단면 w × h, 윗면이 (z1,y1) → (z2,y2)
function beamZ(K, x, w, h, z1, y1, z2, y2, s = 'paintR') {
  const u = V3(0, y2 - y1, z2 - z1), L = u.length(); u.normalize(); const w3 = V3(0, u.z, -u.y), P = [[w, 0, w, h], [w, h, 0, h], [0, h, 0, 0], [0, 0, w, 0]].map(([a, b, c, d], i) => ({ a: [a, b], b: [c, d], s, v: [1, 0], c: i === 3 ? [.8, .8] : [.9, 1] }));
  K.sweep(P, V3(x - w / 2, y1 - h * u.z, z1 + h * u.y), u, V3(1, 0, 0), w3, L, { off: x });
  for (const [z, y, d] of [[z1, y1, -1], [z2, y2, 1]]) K.quad('kit', [V3(x - w / 2, y, z), V3(x + w / 2, y, z), V3(x + w / 2, y - h, z), V3(x - w / 2, y - h, z)], V3(0, 0, d), [[0, .37], [.05, .37], [.05, .355], [0, .355]], .9);
}
// 기둥 밑판 250 × 12 · 앵커 4 · 세모 보강판 4
function basePlate(K, D, x, y, z, r, s = .125) {
  K.box('paintR', x - s, x + s, y, y + .012, z - s, z + s, { c: .85 }); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = V3(x + dx * r, y + .012, z + dz * r), b = V3(x + dx * (s - .01), y + .012, z + dz * (s - .01)), t = V3(x + dx * r, y + .13, z + dz * r), n = V3(-dz, 0, dx); for (const q of [1, -1]) K.quad('kit', [a, b, b, t], n.clone().multiplyScalar(q), [[0, .40], [.05, .40], [.05, .40], [0, .36]], .9); }
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) D.push([x + dx * (s - .03), y + .012, z + dz * (s - .03), 1.35]);
}

// ── 조회대 ──
function podium(K, D) {
  const P = PODIUM, s = P.stair, yB = P.H - P.LIP, W = (a, b, n, off) => { const L = a.distanceTo(b), u = V3().subVectors(b, a).normalize(); K.sweep([{ a: [0, 0], b: [0, yB], s: 'wall', v: [1, 0], c: [.72, .94], n: [[n, 0], [n, 0]] }], a, u, V3().crossVectors(u, V3(0, 1, 0)), V3(0, 1, 0), L, { off }); };
  W(V3(P.x1, 0, P.z2), V3(P.x2, 0, P.z2), 1, 0); W(V3(P.x2, 0, P.z2), V3(P.x2, 0, P.z1), 1, 7); W(V3(P.x2, 0, P.z1), V3(P.x1, 0, P.z1), 1, 10.5); W(V3(P.x1, 0, P.z1), V3(P.x1, 0, P.z2), 1, 17.5);
  { const o = P.OVER; K.box({ top: 'conc', side: 'lip', end: 'lip' }, P.x1 - o, P.x2 + o, yB, P.H, P.z1 - o, P.z2 + o, { ch: .018, axis: 'x', bottom: true, cb: .9, off: 0 }); }
  for (const d of [-1, 1]) { const e = d < 0 ? P.x1 : P.x2;
    for (let k = s.n - 1; k >= 1; k--) { const xo = e + d * (s.n - k) * s.run, xi = e + d * (s.n - 1 - k) * s.run, h = k * RISE, z1 = s.z1, z2 = s.z2;
      // 챌면(바깥쪽) + 깎은 코 + 디딤: 너비(z) 방향으로 민다
      const v = V3(d, 0, 0), prof = [{ a: [0, h - RISE], b: [0, h - .014], s: 'riser' + (k % 3), v: [1, .25], c: [.72, 1] }, { a: [0, h - .014], b: [-.014, h], s: 'tread0', v: [1, .97], c: [1.1, 1.1], n: [[1, .4], [.4, 1]] }, { a: [-.014, h], b: [-s.run, h], s: 'tread' + (k % 2), v: [.97, .55], c: [1, .70] }];
      K.sweep(prof, V3(xo, 0, z1), V3(0, 0, 1), v, V3(0, 1, 0), z2 - z1, { off: k * .77 + (d > 0 ? 2.1 : 0) });
      for (const [z, n] of [[z1, -1], [z2, 1]]) K.quad('conc', [V3(xi, 0, z), V3(xo, 0, z), V3(xo, h, z), V3(xi, h, z)], V3(0, 0, n), [[xi / 3, 0], [xo / 3, 0], [xo / 3, h / 3], [xi / 3, h / 3]], [.66, .66, .98, .98]); }
    // 계단 난간: 양쪽 두 줄 + 기둥 3, 위에서 난간 기둥으로 돌아 내려온다
    const xt = e - d * .06, xb = e + d * (stairRun - .1), yb = RISE, R = P.rail.r; for (const z of [s.z1 + .04, s.z2 - .04]) { const top = (x) => { const t = Math.max(0, (x - e) * d); return P.H - Math.min(1, t / stairRun) * (P.H - RISE * .9); };
      K.pipe([[xb, yb - .02, z], [xb, top(xb) + P.rail.h, z], [e + d * .02, P.H + P.rail.h, z], [xt, P.H + P.rail.h, z], [xt, P.H, z]], R, 'paint', { off: z }); K.pipe([[xb, top(xb) + P.rail.mid, z], [e + d * .02, P.H + P.rail.mid, z], [xt, P.H + P.rail.mid, z]], R * .8, 'paint', { cap: false, off: z + 1 });
      { const xm = e + d * stairRun * .5, k = Math.ceil((s.n - 1) - (Math.abs(xm - e) / s.run)); K.pipe([[xm, k * RISE - .02, z], [xm, top(xm) + P.rail.h, z]], R * .9, 'paint', { cap: false, off: z + 2 }); } }
    // 계단 옆 남은 가장자리 난간
    for (const [z1, z2, close] of [[P.z1 + .06, s.z1 + .04, 0], [s.z2 - .04, P.z2 - .37, 1]]) { for (const y of [P.rail.h, P.rail.mid]) K.pipe(y === P.rail.h && close ? [[xt, P.H + y, z1], [xt, P.H + y, z2], [xt, P.H, z2]] : [[xt, P.H + y, z1], [xt, P.H + y, z2]], y === P.rail.h ? R : R * .8, 'paint', { cap: false, off: z1 }); }
  }
  // 뒤 난간
  { const z = P.z1 + .06, a = P.x1 + .06, b = P.x2 - .06, R = P.rail.r; K.pipe([[a, P.H + P.rail.h, z], [b, P.H + P.rail.h, z]], R, 'paint', { off: 3 }); K.pipe([[a, P.H + P.rail.mid, z], [b, P.H + P.rail.mid, z]], R * .8, 'paint', { off: 5 }); for (let i = 0; i <= 8; i++) { const x = a + (b - a) * i / 8; K.pipe([[x, P.H, z], [x, P.H + P.rail.h, z]], R * .9, 'paint', { cap: false, off: i }); } }
  // 지붕
  const F = P.roof, y = z => F.yR + (F.yF - F.yR) * (z - F.z1) / (F.z2 - F.z1), bh = .15;
  for (const [px, pz] of P.posts) { const x = P.cx + px; K.pipe([[x, P.H, pz], [x, y(pz) - bh, pz]], P.postR, 'paint', { seg: 14, bend: 0, cap: false, off: px }); basePlate(K, D, x, P.H, pz, P.postR); }
  for (const pz of [P.posts[0][1], P.posts[2][1]]) K.box('paintR', F.x1 + .25, F.x2 - .25, y(pz) - bh, y(pz) - .002, pz - .05, pz + .05, { bottom: true, cb: .85 });   // 앞 · 뒤 보
  for (const px of [P.posts[0][0], 0, P.posts[1][0]]) beamZ(K, P.cx + px, .08, .12, F.z1 + .06, y(F.z1 + .06), F.z2 - .06, y(F.z2 - .06));
  for (let i = 0; i < 6; i++) { const z = F.z1 + .12 + (F.z2 - F.z1 - .24) * i / 5; purlin(K, F.x1 + .02, F.x2 - .02, z, y(z) + .06); }
  corrugate(K, F.x1 + .01, F.x2 - .01, F.z1 + .02, F.z2 - .02, z => y(z) + .075, .076, .011);
  { const t = F.t, th = .012, lo = z => y(z) - .015; K.box('fascia', F.x1, F.x2, lo(F.z2), lo(F.z2) + t, F.z2 - th, F.z2 + th, { bottom: true, off: 0 }); beamZ(K, F.x1, .024, t, F.z1, lo(F.z1) + t, F.z2, lo(F.z2) + t, 'fascia'); beamZ(K, F.x2, .024, t, F.z1, lo(F.z1) + t, F.z2, lo(F.z2) + t, 'fascia');
    gutter(K, F.x1, F.x2, F.z1 - .05, lo(F.z1) + t * .8); for (const [px, pz] of P.posts.slice(0, 2)) { const x = P.cx + px, q = Math.sign(px); K.pipe([[x + q * .22, lo(F.z1) - .02, F.z1 - .05], [x + q * .22, lo(F.z1) - .16, F.z1 - .05], [x + q * .02, lo(F.z1) - .52, pz - .10], [x + q * .02, P.H + .06, pz - .10], [x + q * .02, P.H + .03, pz - .22]], .03, 'fascia', { seg: 8, bend: .05 }); } }
  for (const [xa, xb] of [[P.posts[0][0], 0], [0, P.posts[1][0]]]) for (const f of [0, 1]) { const za = P.posts[0][1], zb = P.posts[2][1]; K.pipe([[P.cx + xa, y(f ? za : zb) - .03, f ? za : zb], [P.cx + xb, y(f ? zb : za) - .03, f ? zb : za]], .007, 'paintR', { seg: 4, bend: 0, cap: false }); }   // 가새
  // 나팔 스피커 2 (앞 보 밑) · 연설대
  for (const [x, hy, z, a] of HORNS) horn(K, x, hy, z, a);
  lectern(K, LECTERN.x, P.H, LECTERN.z);
}
// 연설대: 앞(운동장 쪽 +z)은 테를 두른 판, 뒤는 트여 선반이 보인다. 윗판은 말하는 사람 쪽으로 기울고 책 받침 턱이 있다
function lectern(K, x, y, z) {
  const A = [.50, .30, .17], B = [.40, .235, .13], D = [.24, .14, .08];
  K.plank(x - .37, x + .37, y, y + .07, z - .22, z + .21, B); for (const s of [-1, 1]) K.plank(s < 0 ? x - .34 : x + .315, s < 0 ? x - .315 : x + .34, y, y + 1.02, z - .19, z + .165, A, { tilt: .06, along: 1 });
  K.plank(x - .315, x + .315, y + .07, y + 1.03, z + .135, z + .152, A, { along: 1 });   // 앞판 (테보다 13 mm 들어간다)
  for (const s of [-1, 1]) K.plank(s < 0 ? x - .343 : x + .27, s < 0 ? x - .27 : x + .343, y + .07, y + 1.03, z + .152, z + .178, B); for (const [a, b] of [[.07, .19], [.60, .67], [.93, 1.04]]) K.plank(x - .27, x + .27, y + a, y + b, z + .152, z + .176, B);
  for (const h of [.09, .70]) K.plank(x - .315, x + .315, y + h, y + h + .02, z - .15, z + .135, D); K.plank(x - .315, x + .315, y + .93, y + .99, z - .19, z - .172, B);
  K.plank(x - .40, x + .40, y + 1.015, y + 1.043, z - .25, z + .22, A, { tilt: .075 }); K.plank(x - .36, x + .36, y + 1.043, y + 1.062, z - .235, z - .220, B);
}
function gutter(K, x1, x2, z, y) {   // 뒤 물받이: ㄷ 단면
  K.box('fascia', x1, x2, y - .09, y, z - .055, z + .055, { bottom: true, cb: .85 }); K.quad('kit', [V3(x1 + .01, y - .02, z - .045), V3(x2 - .01, y - .02, z - .045), V3(x2 - .01, y - .02, z + .045), V3(x1 + .01, y - .02, z + .045)], V3(0, 1, 0), [[0, .3], [4, .3], [4, .29], [0, .29]], .4);
}
function horn(K, x, y, z, a) {   // 나팔: 목 → 벌어진 입 (안 · 바깥 두 겹)
  const f = V3(Math.sin(a), -.18, Math.cos(a)).normalize(), r = V3().crossVectors(V3(0, 1, 0), f).normalize(), u = V3().crossVectors(f, r), B = K.buf('kit'), pr = [[0, .035], [.05, .05], [.16, .075], [.23, .105], [.27, .15]], [ys, h] = STRIP.white, N = 16, c0 = V3(x, y, z);
  for (const s of [1, -1]) { let prev = null; pr.forEach(([d, R], i) => { const ring = []; for (let j = 0; j <= N; j++) { const t = j / N * Math.PI * 2, n = r.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t)), p = c0.clone().addScaledVector(f, d).addScaledVector(n, R - (s < 0 ? .003 : 0)), nn = n.clone().addScaledVector(f, -.6).normalize().multiplyScalar(s); ring.push(K.vert(B, p, nn, j / N, 1 - (ys + 4 + (i / 4) * (h - 8)) / 1024, s > 0 ? .85 : .35 + .12 * i)); }
      if (prev) for (let j = 0; j < N; j++) s > 0 ? B.i.push(prev[j], ring[j], prev[j + 1], ring[j], ring[j + 1], prev[j + 1]) : B.i.push(prev[j], prev[j + 1], ring[j], ring[j], prev[j + 1], ring[j + 1]); prev = ring; }); }
  K.pipe([c0.clone().addScaledVector(f, -.13).toArray(), c0.toArray()], .055, 'white', { seg: 12, bend: 0, c: .7 }); K.pipe([[x, y, z], [x, y + .12, z - .02]], .014, 'paint', { seg: 6, bend: 0, cap: false });
}

// ── 깃대 3 ──
function flags(K, D) {
  const B = FLAGS.base; K.box('conc', B.x1, B.x2, 0, B.h, B.z1, B.z2, { ch: .015, c: 1.12, cb: .72 });
  for (const [x, h] of FLAGS.poles) { const z = FLAGS.z; for (const d of [-1, 1]) { K.pipe([[x + d * .085, B.h, z], [x + d * .085, B.h + .95, z]], .034, 'white', { seg: 10, bend: 0 }); }
    for (const y of [.32, .80]) { K.pipe([[x - .13, B.h + y, z], [x + .13, B.h + y, z]], .009, 'inox', { seg: 6, bend: 0 }); D.push([x - .135, B.h + y, z, 1, 'x']); }
    K.pipe([[x, B.h + .16, z], [x, h * .55, z]], [.045, .038], 'white', { seg: 12, bend: 0, off: x }); K.pipe([[x, h * .55, z], [x, h, z]], [.034, .028], 'white', { seg: 10, bend: 0, off: x + 1 }); K.pipe([[x, h, z], [x, h + .03, z], [x, h + .09, z], [x, h + .12, z]], [.055, .03], 'inox', { seg: 10, bend: 0 });
    for (const d of [.055, .072]) K.pipe([[x + d, B.h + 1.12, z + .01], [x + d * .8, h - .05, z + .01]], .0045, 'white', { seg: 4, bend: 0, cap: false, c: .75 }); K.pipe([[x + .05, B.h + 1.02, z + .015], [x + .05, B.h + 1.24, z + .015]], .011, 'inox', { seg: 6, bend: 0 }); K.pipe([[x + .06, B.h + 1.04, z + .02], [x + .08, B.h + 1.13, z + .025], [x + .06, B.h + 1.22, z + .02]], .014, 'white', { seg: 5, bend: 0, c: .8 }); }   // 줄 두 가닥 · 줄걸이에 감은 줄
}

// ── 관중석 ──
function stand(K, D, lite) {
  const S = STAND, X1 = S.x1 + S.wall, X2 = S.x2 - S.wall, L = X2 - X1, ux = V3(1, 0, 0), vz = V3(0, 0, 1), uy = V3(0, 1, 0), ch = .02;
  for (let k = 0; k < S.tiers; k++) { const [z1, z2] = tierZ(k), h = tierTop(k), last = k === S.tiers - 1, d = z2 - (last ? S.zF - S.tiers * S.run : z1);
    const P = [{ a: [0, h - S.rise], b: [0, h - ch], s: 'riser' + (k % 3), v: [1, .05], c: [.60, 1] }, { a: [0, h - ch], b: [-ch, h], s: 'tread' + (k % 2), v: [1, .97], c: [1.12, 1.12], n: [[1, .4], [.4, 1]] }, { a: [-ch, h], b: [-d, h], s: 'tread' + (k % 2), v: [.97, 0], c: [1, last ? .95 : .60] }];
    K.sweep(P, V3(X1, 0, z2), ux, vz, uy, L, { off: k * 1.37 }); if (last) K.sweep([{ a: [-d, h], b: [z1 - z2, h], s: 'conc', c: [.95, .62] }], V3(X1, 0, z2), ux, vz, uy, L, { off: 1 });
    for (const [a, b] of S.aisles) { const hh = h - S.rise / 2; K.box({ top: 'tread' + ((k + 1) % 2), side: 'riser' + ((k + 1) % 3), end: 'riser' + ((k + 2) % 3) }, a + .02, b - .02, h - S.rise, hh, z2, z2 + S.half, { ch: .016, axis: 'x', cb: .66, off: k * .9 + a, vr: [.62, .12] }); } }
  // 옆벽 · 뒷벽
  const zs = [standBack, 16.75, 17.25, 18, 18.75, 19.5, 20.25, S.zF], xs = []; for (let i = 0; i <= 8; i++) xs.push(S.x1 + (S.x2 - S.x1) * i / 8);
  const tierAt = z => { for (let k = S.tiers - 1; k >= 0; k--) if (z <= tierZ(k)[1] + 1e-6) return tierTop(k); return 0; };
  for (const [x, n] of [[S.x1, -1], [S.x2, 1]]) { K.sheet((q, y) => V3(x, y, q), V3(n, 0, 0), zs, cheekY); const xi = x - n * S.wall; K.sheet((q, y) => V3(xi, y, q), V3(-n, 0, 0), zs, cheekY, z => Math.max(0, tierAt(Math.min(S.zF, z + .01)) - S.rise)); const a = Math.min(x, xi);
    for (let i = 0; i < zs.length - 1; i++) { const p = [[zs[i], cheekY(zs[i])], [zs[i + 1], cheekY(zs[i + 1])]], nn = V3(0, zs[i + 1] - zs[i], p[0][1] - p[1][1]).normalize(); K.quad('conc', [V3(a, p[0][1], p[0][0]), V3(a + S.wall, p[0][1], p[0][0]), V3(a + S.wall, p[1][1], p[1][0]), V3(a, p[1][1], p[1][0])], nn, [[0, p[0][0] / 3], [.073, p[0][0] / 3], [.073, p[1][0] / 3], [0, p[1][0] / 3]], 1.1); }
    K.quad('conc', [V3(a, 0, S.zF), V3(a + S.wall, 0, S.zF), V3(a + S.wall, cheekY(S.zF), S.zF), V3(a, cheekY(S.zF), S.zF)], vz, [[0, 0], [.073, 0], [.073, .22], [0, .22]], [.65, .65, 1.05, 1.05]); }
  K.sheet((q, y) => V3(q, y, standBack), V3(0, 0, -1), xs, () => S.parapet); K.sheet((q, y) => V3(q, y, standBack + S.rear), vz, xs, () => S.parapet, () => tierTop(4)); K.quad('conc', [V3(S.x1, S.parapet, standBack), V3(S.x2, S.parapet, standBack), V3(S.x2, S.parapet, standBack + S.rear), V3(S.x1, S.parapet, standBack + S.rear)], uy, [[0, 0], [5.3, 0], [5.3, .067], [0, .067]], 1.1);
  // 앞 물길 덮개 띠
  K.quad('trim', [V3(S.x1, .012, S.zF + .52), V3(S.x2, .012, S.zF + .52), V3(S.x2, .012, S.zF), V3(S.x1, .012, S.zF)], uy, [[0, .01], [4, .01], [4, .16], [0, .16]], [[.95, .84, .70], [.95, .84, .70], .6, .6]);
  // 널 의자
  const q = S.seat; bays().forEach(([a, b, col], bi) => { for (let k = 0; k < S.tiers; k++) { const x1 = a + q.end, x2 = b - q.end, zf = tierZ(k)[1] + q.over, y1 = tierTop(k) + q.top, y0 = y1 - q.t;
    for (let i = 0; i < q.n; i++) { const zb = zf - (i + 1) * q.w - i * q.gap, st = 'plank' + ((col === 'blue' ? 0 : 3) + (i + k + bi) % 3), of = (k * 5 + i * 3 + bi * 7) * .31, c = .92 + ((k * 7 + i * 5 + bi * 3) % 5) * .035, w = q.w, r = .006, t = q.t;
      K.sweep([{ a: [w, 0], b: [w, t - r], s: st, v: [.92, .80], c: [.7, .95] }, { a: [w, t - r], b: [w - r, t], s: st, v: [.97, .94], c: [1.05, 1.05], n: [[1, .3], [.3, 1]] }, { a: [w - r, t], b: [r, t], s: st, v: [.94, .06], c: [1, 1] }, { a: [r, t], b: [0, t - r], s: st, v: [.06, .03], c: [1, 1], n: [[-.3, 1], [-1, .3]] }, { a: [0, t - r], b: [0, 0], s: st, v: [.2, .1], c: [.9, .6] }, { a: [0, 0], b: [w, 0], s: st, v: [.1, .9], c: [.4, .5] }], V3(x1, y0, zb), ux, vz, uy, x2 - x1, { off: of, c });
      for (const [x, n] of [[x1, -1], [x2, 1]]) K.quad('kit', [V3(x, y0, zb), V3(x, y0, zb + w), V3(x, y1 - .002, zb + w), V3(x, y1 - .002, zb)], V3(n, 0, 0), [[0, 1 - .93], [0, 1 - .935], [.05, 1 - .935], [.05, 1 - .93]].map((_, i) => [[.1, .16, .16, .1][i], 1 - (STRIP[st][0] + [80, 80, 62, 62][i]) / 1024]), .72); }
    const n = Math.round((x2 - x1) / .95), sd = q.n * q.w + (q.n - 1) * q.gap; for (let i = 0; i <= n; i++) { const x = x1 + .1 + (x2 - x1 - .2) * i / n; K.box('paintR', x - .003, x + .003, tierTop(k), y0, zf - sd + .03, zf - .05, { axis: 'z', c: .55 }); K.box('paintR', x - .003, x + .045, y0 - .005, y0, zf - sd + .03, zf - .05, { axis: 'z', c: .5 }); K.box('paintR', x - .003, x + .045, tierTop(k), tierTop(k) + .005, zf - sd + .03, zf - .05, { axis: 'z', c: .6 });
      for (let j = 0; j < q.n; j++) D.push([x + .02, y1, zf - q.w / 2 - j * (q.w + q.gap), 1]); } } });
  // 통로 난간 (가운데 · 단마다 기둥)
  for (const [a, b] of S.aisles) { const x = (a + b) / 2, zt = 17.3, top = z => S.rise + (S.zF - .06 - z) * S.rise / S.run, h = S.rail.h, zb = S.zF - .06, zm = S.zF - S.tiers * S.run + .05 + .0; K.pipe([[x, S.rise, zb], [x, top(zb) + h, zb], [x, top(zm + .7) + h, zm + .7], [x, tierTop(4) + h, zt], [x, tierTop(4), zt]], S.rail.r, 'inox', { off: x }); K.pipe([[x, top(zb) + h * .5, zb], [x, top(zm + .7) + h * .5, zm + .7], [x, tierTop(4) + h * .5, zt]], S.rail.r * .7, 'inox', { off: x, cap: false });
    for (let k = 1; k < S.tiers; k++) { const z = tierZ(k)[1] - .06; K.pipe([[x, tierTop(k), z], [x, Math.min(top(z), tierTop(4)) + h, z]], S.rail.r * .9, 'inox', { cap: false, off: k }); D.push([x + .035, tierTop(k), z, 1.1], [x - .035, tierTop(k), z, 1.1]); } }
  // 지붕: 둥근 기둥 4 + 내민 트러스 4 + 뒤 가로 트러스 + 중도리 6 + 골강판 + 물받이
  const F = S.roof, y = z => F.yR + (F.yF - F.yR) * (z - F.z1) / (F.z2 - F.z1), pz = S.postZ, y0 = tierTop(4);
  for (const x of S.posts) { K.pipe([[x, y0, pz], [x, y(pz) - .07, pz]], S.postR, 'paint', { seg: 16, bend: 0, cap: false, off: x }); basePlate(K, D, x, y0, pz, S.postR, .15);
    beamZ(K, x, .07, .07, F.z1 + .04, y(F.z1 + .04), F.z2 - .1, y(F.z2 - .1), 'paint'); const zt = F.z2 - .45, yl = y(pz) - .72, lo = z => yl + (y(zt) - .06 - yl) * (z - pz) / (zt - pz); beamZ(K, x, .05, .05, pz, yl + .05, zt, y(zt) - .03, 'paint');   // 위 · 아래 현재
    const n = 7; let up = true, pv = [x, y(pz) - .05, pz + .02]; for (let i = 1; i <= n; i++) { const z = pz + (zt - .25 - pz) * i / n; up = !up; const p = [x, up ? y(z) - .06 : lo(z) + .03, z]; K.pipe([pv, p], .014, 'paint', { seg: 6, bend: 0, cap: false, off: i }); pv = p; } }
  { const a = S.posts[0], b = S.posts[3], yt = y(pz) - .10, yl = yt - .30; for (const yy of [yt, yl]) K.box('paint', a, b, yy - .04, yy, pz - .02, pz + .02, { bottom: true, cb: .85 }); const n = 36; for (let i = 0; i < n; i++) { const xa = a + (b - a) * i / n, xb = a + (b - a) * (i + 1) / n; K.pipe([[xa, i % 2 ? yt - .02 : yl - .02, pz], [xb, i % 2 ? yl - .02 : yt - .02, pz]], .009, 'paint', { seg: 4, bend: 0, cap: false, off: i }); } }
  for (let i = 0; i < 6; i++) { const z = F.z1 + .1 + (F.z2 - F.z1 - .16) * i / 5; purlin(K, F.x1 + .05, F.x2 - .05, z, y(z) + .07, .075, .045); }
  corrugate(K, F.x1, F.x2, F.z1, F.z2, z => y(z) + .088, lite ? .2 : .12, .016); gutter(K, F.x1 + .02, F.x2 - .02, F.z1 - .03, y(F.z1) + .07);
  for (const x of [F.x1 + .35, F.x2 - .35]) K.pipe([[x, y(F.z1) - .02, F.z1 - .03], [x, y(F.z1) - .2, F.z1 - .03], [x, y(F.z1) - .45, standBack - .06], [x, .12, standBack - .06], [x, .05, standBack - .18]], .036, 'fascia', { bend: .06 });
  for (let i = 0; i < 3; i++) for (const f of [0, 1]) { const za = pz + .3, zb = F.z2 - .6; K.pipe([[S.posts[i], y(f ? za : zb) - .01, f ? za : zb], [S.posts[i + 1], y(f ? zb : za) - .01, f ? zb : za]], .007, 'paintR', { seg: 4, bend: 0, cap: false }); }
}
// 재활용 통 둘
function bins(K) { for (const [, , x, z] of BINS) { K.pipe([[x, .02, z], [x, .72, z]], [.2, .235], 'fascia', { seg: 14, bend: 0, c: .55 }); K.pipe([[x, .70, z], [x, .73, z]], .245, 'fascia', { seg: 14, bend: 0, c: .8 }); } }

// 볼트 머리: 가까이(16 m 안)에서만 그린다
function bolts(list) {
  const g = new THREE.CylinderGeometry(.009, .010, .009, 6).translate(0, .0045, 0), mt = yardMaterials().kit, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .2 + uv.getX(i) * .02, 1 - (STRIP.paintR[0] + 20 + uv.getY(i) * 10) / 1024); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(.62), 3));
  const im = new THREE.InstancedMesh(g, mt, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, s, ax], i) => { o.position.set(x, y, z); o.rotation.set(0, (i * 1.7) % 3, ax === 'x' ? Math.PI / 2 : 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.name = 'SM_YARD_Bolts'; im.computeBoundingSphere(); im.receiveShadow = true; const L = new THREE.LOD(); L.addLevel(im, 0); L.addLevel(new THREE.Object3D(), 16); return L;
}

// 관중석 챌면 낙서 (졸업생들이 매직 · 분필로 남긴 것) — 새 관중석의 챌면으로 옮겼다
const TAGS = [['08 졸업 3-4 영원히!', 'rgba(30,40,90,.8)', 1.1, 8.6, 2, .03], ['민수 ♥ 지영', 'rgba(150,30,40,.75)', .85, 14.6, 3, -.04], ['서린FC 우승', 'rgba(235,235,225,.6)', 1.0, 20.4, 1, .02]];
function tags(g) {
  if (typeof document === 'undefined') return; for (const [txt, col, w, x, k, rz] of TAGS) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d'); c.fillStyle = col; c.font = 'italic bold 54px "Nanum Pen Script", "Noto Sans KR", sans-serif'; c.textBaseline = 'middle'; c.fillText(txt, 12, 50);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, tierTop(k) - STAND.rise * .52, tierZ(k)[1] + .004); m.rotation.z = rz; m.name = 'yard_tag'; g.add(m); }
}

// 한 묶음으로 세운다. dynamic · noBatch: 정적 배칭이 정점 색을 버리지 않게, relaid · facKeep: 캠퍼스 재배치 · 시설 정리가 건드리지 않게
export function buildYard({ LITE = false } = {}) {
  const g = new THREE.Group(); g.name = 'YARD_STAND'; Object.assign(g.userData, { dynamic: true, noBatch: true, relaid: true, facNew: true, facKeep: true, rbKeep: true });
  for (const [id, fn] of [['Podium', podium], ['Stand', stand]]) { const K = new Pack(), D = []; fn(K, D, LITE); if (id === 'Podium') flags(K, D); else bins(K); for (const k of ['conc', 'trim', 'kit', 'oak']) { const m = K.mesh(k, `SM_YARD_${id}_${k}`); if (m) g.add(m); }
    if (!LITE) { const c = id === 'Podium' ? V3(PODIUM.cx, 1.5, 19.2) : V3(14.9, 1.2, 19), L = bolts(D.map(([x, y, z, s, a]) => [x - c.x, y - c.y, z - c.z, s, a])); L.position.copy(c); g.add(L); } }
  tags(g); g.traverse(o => { o.userData.noBatch = true; o.userData.dynamic = true; }); return g;
}
