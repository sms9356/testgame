// 담장 밖 동네 짓기 도구 (v574): 정점 버퍼 · 벽에 창 구멍 내기 · 아틀라스 자리표 · 재질 한 벌
//   모든 건물 · 바닥 · 간판이 아틀라스 한 장(assets/tex/town_atlas.webp)과 셰이더 하나를 쓴다.
//   가로등 · 가게 불빛은 정점에 구워 두고(aGlow.rgb), 불 켠 창 · 간판은 같은 아틀라스의 밤 칸을 스스로 빛나게 읽는다(aNight + aGlow.a).
import * as THREE from './vendor/three.module.js';
import { ENGINE } from './engine.js?v=577';
import { ATLAS, STRIP, CELL } from './townAtlas.js?v=577';
export { STRIP, CELL };

// 학교 담 안쪽 = 플레이어가 서는 곳. 여기서 뒷면만 보이는 면은 아예 만들지 않는다
export const VIEW_BOX = [-114.5, 114.5, -108.5, 82];
const [VX1, VX2, VZ1, VZ2] = VIEW_BOX;

let seed = 1;
export const reseed = s => { seed = s >>> 0; };
export const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
export const rr = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0];
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const jit = (c, k = .06) => mulc(c, 1 + (rnd() - .5) * 2 * k);
export const WHITE = [1, 1, 1];

const UV = {}, E = .75;                         // 칸 UV: 반 화소 안쪽
for (const k in CELL) { const [x, y, w, h] = CELL[k]; UV[k] = [(x + E) / ATLAS.w, 1 - (y + h - E) / ATLAS.h, (x + w - E) / ATLAS.w, 1 - (y + E) / ATLAS.h]; }
export const cellUV = k => UV[k];
// 칸 안의 일부 [왼, 아래, 오른, 위] 0~1
export const subUV = (k, a, b, c, d) => { const q = UV[k], w = q[2] - q[0], h = q[3] - q[1]; return [q[0] + w * a, q[1] + h * b, q[0] + w * c, q[1] + h * d]; };
export const nightOf = (day, night) => [UV[night][0] - UV[day][0], UV[night][1] - UV[day][1]];
const SV = {};
for (const k in STRIP) { const [y, h, m] = STRIP[k]; SV[k] = [1 - (y + h - 1.5) / ATLAS.h, 1 - (y + 1.5) / ATLAS.h, m]; }
export const stripV = (k, y) => { const s = SV[k]; return s[0] + (s[1] - s[0]) * Math.max(0, Math.min(1, y / s[2])); };
export const stripM = k => SV[k][2];
export const WRAP = ATLAS.wrap;

const cl8 = v => v <= 0 ? 0 : v >= 1 ? 255 : v * 255 + .5 | 0;
export class Geo {
  constructor(cap = 4096) { this.cap = cap; this.n = 0; this.ni = 0; this.p = new Float32Array(cap * 3); this.nr = new Int8Array(cap * 4); this.uv = new Float32Array(cap * 2); this.c = new Uint8Array(cap * 4); this.g = new Uint8Array(cap * 4); this.t = new Int16Array(cap * 4); this.i = new Uint32Array(cap * 2); this.n2 = 0; this.i2 = new Uint32Array(cap); this.soft = false; this.em = 0; this.nu = 0; this.nv = 0; this.gl = 0; this.oy = 0; }
  // soft = 저사양에서 안 그리는 잔 부재(턱 · 관 · 바퀴): 색인을 따로 모아 버퍼 뒤쪽에 붙인다 (userData.core = 앞쪽 개수)
  get empty() { return !this.ni && !this.n2; }
  asSoft(fn) { const s = this.soft; this.soft = true; fn(); this.soft = s; }
  room(v, i) {
    if (this.n + v > this.cap) { const c = this.cap = Math.max(this.cap * 2, this.n + v); const G = (A, k) => { const b = new A.constructor(c * k); b.set(A); return b; }; this.p = G(this.p, 3); this.nr = G(this.nr, 4); this.uv = G(this.uv, 2); this.c = G(this.c, 4); this.g = G(this.g, 4); this.t = G(this.t, 4); }
    if (this.ni + i > this.i.length) { const b = new Uint32Array(Math.max(this.i.length * 2, this.ni + i)); b.set(this.i); this.i = b; }
    if (this.n2 + i > this.i2.length) { const b = new Uint32Array(Math.max(this.i2.length * 2, this.n2 + i)); b.set(this.i2); this.i2 = b; }
  }
  // 다음 면부터: 스스로 내는 빛 세기 · 밤 칸까지의 UV 차 · 유리(밤에 어두워진다)
  lit(em = 0, nt = null, glass = 0) { this.em = em; this.nu = nt ? nt[0] : 0; this.nv = nt ? nt[1] : 0; this.gl = glass; return this; }
  vert(x, y, z, nx, ny, nz, u, v, c) {
    const n = this.n++, a = n * 3, b = n * 4; this.p[a] = x; this.p[a + 1] = y + this.oy; this.p[a + 2] = z; this.nr[b] = nx * 127; this.nr[b + 1] = ny * 127; this.nr[b + 2] = nz * 127; this.uv[n * 2] = u; this.uv[n * 2 + 1] = v;
    this.c[b] = cl8(c[0]); this.c[b + 1] = cl8(c[1]); this.c[b + 2] = cl8(c[2]); this.c[b + 3] = 255; this.g[b + 3] = cl8(this.em); this.t[b] = this.nu * 32767; this.t[b + 1] = this.nv * 32767; this.t[b + 2] = this.gl * 32767; return n;
  }
  // 네모: a 왼아래 · b 오른아래 · c 오른위 · d 왼위 (바깥에서 볼 때), uv = [u0, v0, u1, v1]
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, uv, col, col2) {
    let ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az; if (!(vx || vy || vz)) { vx = cx - ax; vy = cy - ay; vz = cz - az; }
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (ny < .5 && ny > -.6 && nx * ((nx > 0 ? VX2 : VX1) - ax) + nz * ((nz > 0 ? VZ2 : VZ1) - az) + ny * ((ny > 0 ? 24 : 0) - ay) <= 0) return;   // 학교 안 어디서도 앞면이 안 보인다
    this.room(4, 6); const k = this.n, t = col2 || col;
    this.vert(ax, ay, az, nx, ny, nz, uv[0], uv[1], col); this.vert(bx, by, bz, nx, ny, nz, uv[2], uv[1], col); this.vert(cx, cy, cz, nx, ny, nz, uv[2], uv[3], t); this.vert(dx, dy, dz, nx, ny, nz, uv[0], uv[3], t);
    const s = this.soft, i = s ? this.n2 : this.ni, I = s ? this.i2 : this.i; I[i] = k; I[i + 1] = k + 1; I[i + 2] = k + 2; I[i + 3] = k; I[i + 4] = k + 2; I[i + 5] = k + 3; if (s) this.n2 += 6; else this.ni += 6;
  }
  // 바닥: 빛이 번지도록 잘게 나눈다. 띠가 가로(x) 또는 세로(z)로 흐른다
  ground(x1, x2, z1, z2, y, strip, col, o = {}) {
    const m = (o.m || stripM(strip)), alongX = o.along ? o.along === 'x' : x2 - x1 >= z2 - z1, sc = m / stripM(strip), step = o.step || 5, v0 = stripV(strip, 0), v1 = stripV(strip, 99), off = o.off ?? rnd();
    const A1 = alongX ? x1 : z1, A2 = alongX ? x2 : z2, B1 = alongX ? z1 : x1, B2 = alongX ? z2 : x2, na = Math.max(1, Math.ceil((A2 - A1) / step)), nb = Math.max(1, Math.round((B2 - B1) / m));
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
      const a1 = A1 + (A2 - A1) * i / na, a2 = A1 + (A2 - A1) * (i + 1) / na, b1 = B1 + (B2 - B1) * j / nb, b2 = B1 + (B2 - B1) * (j + 1) / nb, w = WRAP * sc, uo = off + (j * .37) % 1, f = j & 1;
      const uv = [a1 / w + uo, f ? v1 : v0, a2 / w + uo, f ? v0 : v1];
      if (alongX) this.quad(a1, y, b2, a2, y, b2, a2, y, b1, a1, y, b1, uv, col); else this.quad(b1, y, a1, b1, y, a2, b2, y, a2, b2, y, a1, uv, col);
    }
  }
  // 상자 (면마다 같은 칸/띠). f: 뺄 면 글자 'n s e w t b'
  box(x1, x2, y1, y2, z1, z2, col, uv = UV.white, skip = 'b', topCol = null) {
    if (!skip.includes('n')) this.quad(x2, y1, z1, x1, y1, z1, x1, y2, z1, x2, y2, z1, uv, col); if (!skip.includes('s')) this.quad(x1, y1, z2, x2, y1, z2, x2, y2, z2, x1, y2, z2, uv, col);
    if (!skip.includes('w')) this.quad(x1, y1, z1, x1, y1, z2, x1, y2, z2, x1, y2, z1, uv, col); if (!skip.includes('e')) this.quad(x2, y1, z2, x2, y1, z1, x2, y2, z1, x2, y2, z2, uv, col);
    if (!skip.includes('t')) this.quad(x1, y2, z2, x2, y2, z2, x2, y2, z1, x1, y2, z1, uv, topCol || col); if (!skip.includes('b')) this.quad(x1, y1, z1, x2, y1, z1, x2, y1, z2, x1, y1, z2, uv, col);
  }
  // 두 점을 잇는 가는 각기둥 (전선 다발 · 관 · 안테나)
  rod(ax, ay, az, bx, by, bz, r, col, n = 3, uv = UV.white, r2 = r) {
    const s0 = this.soft; if (!this.em) this.soft = true;
    let dx = bx - ax, dy = by - ay, dz = bz - az; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux, uy, uz; if (Math.abs(dy) > .9) { ux = 1; uy = 0; uz = 0; } else { ux = dz; uy = 0; uz = -dx; }
    const q = Math.hypot(ux, uy, uz); ux /= q; uz /= q; const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    for (let k = 0; k < n; k++) { const a = k / n * 6.28318, b = (k + 1) / n * 6.28318, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const X = (c, s) => ux * c + vx * s, Y = (c, s) => uy * c + vy * s, Z = (c, s) => uz * c + vz * s;
      this.quad(ax + X(ca, sa) * r, ay + Y(ca, sa) * r, az + Z(ca, sa) * r, ax + X(cb, sb) * r, ay + Y(cb, sb) * r, az + Z(cb, sb) * r, bx + X(cb, sb) * r2, by + Y(cb, sb) * r2, bz + Z(cb, sb) * r2, bx + X(ca, sa) * r2, by + Y(ca, sa) * r2, bz + Z(ca, sa) * r2, uv, col); }
    this.soft = s0;
  }
  // 세운 원통 (물탱크 · 전봇대 · 굴뚝) + 윗면
  cyl(x, z, y1, y2, r1, r2, n, col, o = {}) {
    const s = o.strip, v0 = s ? stripV(s, 0) : 0, v1 = s ? stripV(s, 99) : 0, w = UV.white;
    for (let k = 0; k < n; k++) { const a = k / n * 6.28318, b = (k + 1) / n * 6.28318, uv = o.uv ? [o.uv[0] + (o.uv[2] - o.uv[0]) * k / n, o.uv[1], o.uv[0] + (o.uv[2] - o.uv[0]) * (k + 1) / n, o.uv[3]] : s ? [k * .013, v0, (k + 1) * .013, v1] : w;
      this.quad(x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1, x + Math.sin(b) * r1, y1, z + Math.cos(b) * r1, x + Math.sin(b) * r2, y2, z + Math.cos(b) * r2, x + Math.sin(a) * r2, y2, z + Math.cos(a) * r2, uv, col); }
    if (o.top !== false) for (let k = 0; k < n; k += 2) { const p = q => { const a = q / n * 6.28318; return [x + Math.sin(a) * r2, z + Math.cos(a) * r2]; }, A = p(k), B = p(k + 1), C = p(k + 2), h = y2 + (o.dome || 0); this.quad(x, h, z, A[0], y2, A[1], B[0], y2, B[1], C[0], y2, C[1], w, o.topCol || col); }
  }
  // 이미 있는 지오메트리(승용차 부품)를 행렬로 옮겨 담는다
  append(g, m, col, uv = null) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, e = m.elements, cnt = P.count, ic = I ? I.count : cnt; this.room(cnt, ic); const base = this.n, w = UV.white, u0 = (w[0] + w[2]) / 2, v0 = (w[1] + w[3]) / 2;
    for (let k = 0; k < cnt; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), a = N.getX(k), b = N.getY(k), c = N.getZ(k);
      this.vert(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], e[0] * a + e[4] * b + e[8] * c, e[1] * a + e[5] * b + e[9] * c, e[2] * a + e[6] * b + e[10] * c, uv ? uv[0] + U.getX(k) * (uv[2] - uv[0]) : u0, uv ? uv[1] + U.getY(k) * (uv[3] - uv[1]) : v0, col); }
    for (let k = 0; k < ic; k++) this.i[this.ni++] = base + (I ? I.getX(k) : k);
  }
  // 등불 굽기: [x, y, z, r, g, b, 닿는 거리] — 거리 제곱으로 약해지고, 등을 바라보는 면이 더 밝다
  bake(lamps) {
    const n = this.n, P = this.p, N = this.nr, G = this.g, cell = 24, grid = new Map(); if (!n) return;
    for (const L of lamps) for (let i = Math.floor((L[0] - L[6]) / cell); i <= Math.floor((L[0] + L[6]) / cell); i++) for (let j = Math.floor((L[2] - L[6]) / cell); j <= Math.floor((L[2] + L[6]) / cell); j++) { const k = i * 4096 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(L); }
    for (let k = 0; k < n; k++) {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], A = grid.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)); if (!A) continue; let r = 0, g = 0, b = 0; const nx = N[k * 4] / 127, ny = N[k * 4 + 1] / 127, nz = N[k * 4 + 2] / 127;
      for (let q = 0; q < A.length; q++) { const L = A[q], dx = L[0] - x, dy = L[1] - y, dz = L[2] - z, d2 = dx * dx + dy * dy + dz * dz, R2 = L[6] * L[6]; if (d2 > R2) continue;
        const d = Math.sqrt(d2) || .01, c = (nx * dx + ny * dy + nz * dz) / d, f = (.12 + .88 * (c > 0 ? c : 0)) * (1 - d2 / R2) / (1 + d2 / 26); r += L[3] * f; g += L[4] * f; b += L[5] * f; }
      G[k * 4] = cl8(r); G[k * 4 + 1] = cl8(g); G[k * 4 + 2] = cl8(b);
    }
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.n, A = (T, d, k, nm) => new THREE.BufferAttribute(T.slice(0, n * d), d, nm);
    g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.nr, 4, 0, true)); g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('color', A(this.c, 4, 0, true));
    g.setAttribute('aGlow', A(this.g, 4, 0, true)); g.setAttribute('aNight', A(this.t, 4, 0, true));
    const I = new Uint32Array(this.ni + this.n2); I.set(this.i.subarray(0, this.ni)); I.set(this.i2.subarray(0, this.n2), this.ni); g.userData.core = this.ni; g.setIndex(new THREE.BufferAttribute(n > 65535 ? I : new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    this.p = this.nr = this.uv = this.c = this.g = this.t = this.i = this.i2 = null; return g;
  }
}

// ── 벽면 좌표계: 바깥에서 볼 때 왼쪽 끝 L 에서 오른쪽으로 u, 위로 y, 바깥으로 d ──
export class Face {
  constructor(g, L, R, n) { this.g = g; this.ox = L[0]; this.oz = L[1]; this.w = Math.hypot(R[0] - L[0], R[1] - L[1]); this.rx = (R[0] - L[0]) / this.w; this.rz = (R[1] - L[1]) / this.w; this.nx = n[0]; this.nz = n[1]; this.uo = rnd(); }
  on(g) { const f = Object.create(this); f.g = g; return f; }
  x(u, d) { return this.ox + this.rx * u + this.nx * d; }
  z(u, d) { return this.oz + this.rz * u + this.nz * d; }
  // 정면을 보는 네모
  q(a, b, s, t, d, uv, col, col2) { const x = this.x(a, d), z = this.z(a, d), x2 = this.x(b, d), z2 = this.z(b, d); this.g.quad(x, s, z, x2, s, z2, x2, t, z2, x, t, z, uv, col, col2); }
  // 띠 벽: 물자국이 위에서 시작하도록 위쪽을 맞춘다
  strip(a, b, s, t, d, k, col, col2) { const m = stripM(k), y1 = Math.max(0, m - (t - s)); this.q(a, b, s, t, d, [a / WRAP + this.uo, stripV(k, y1), b / WRAP + this.uo, stripV(k, m)], col, col2); }
  // 바깥으로 나온(d2 > d1) 상자: 앞 · 옆 · 위 · 아래
  bx(a, b, s, t, d1, d2, col, o = {}) {
    const g = this.g, uv = o.uv || UV.white, k = o.strip, fu = k ? [a / WRAP + this.uo, stripV(k, Math.max(0, stripM(k) - (t - s))), b / WRAP + this.uo, stripV(k, 99)] : uv, su = o.side || (k ? [fu[0], fu[1], fu[0] + (d2 - d1) / WRAP, fu[3]] : UV.white), sc = o.sideCol || col, s0 = g.soft, ax = this.x(a, d1), az = this.z(a, d1), ax2 = this.x(a, d2), az2 = this.z(a, d2), bx = this.x(b, d1), bz = this.z(b, d1), bx2 = this.x(b, d2), bz2 = this.z(b, d2);
    if (!g.em && Math.min(b - a, t - s) < .3) g.soft = true; if (o.front !== false) this.q(a, b, s, t, d2, fu, col); const E = g.em; if (o.sideCol || o.dark) g.em = 0;
    if (o.sides !== false) { g.quad(ax, s, az, ax2, s, az2, ax2, t, az2, ax, t, az, su, sc); g.quad(bx2, s, bz2, bx, s, bz, bx, t, bz, bx2, t, bz2, su, sc); }
    if (o.top !== false) g.quad(ax2, t, az2, bx2, t, bz2, bx, t, bz, ax, t, az, o.topUV || su, o.topCol || sc); if (o.bottom) g.quad(ax, s, az, bx, s, bz, bx2, s, bz2, ax2, s, az2, su, mulc(sc, .6)); g.em = E; g.soft = s0;
  }
  // 창 구멍이 난 벽 한 층. ops = [{ a, b, s, t }] (왼쪽부터, 높이는 절대값)
  cut(u0, u1, y0, y1, k, col, ops, d = 0) {
    const m = stripM(k), V = y => stripV(k, m - (y1 - y)), Q = (a, b, s, t) => { if (b - a > .004 && t - s > .004) this.q(a, b, s, t, d, [a / WRAP + this.uo, V(s), b / WRAP + this.uo, V(t)], col); }; let c = u0;
    for (const o of ops) { Q(c, o.a, y0, y1); Q(o.a, o.b, y0, o.s); Q(o.a, o.b, o.t, y1); c = o.b; }
    Q(c, u1, y0, y1);
  }
  // 창: 벽 두께(옆 · 위 · 아래) + 안쪽 유리. day/night = 아틀라스 칸
  win(o, dep, day, night, em, col, uvd = null) {
    const g = this.g, { a, b, s, t } = o, d = o.d || 0, x = (u, e) => this.x(u, e), z = (u, e) => this.z(u, e), w = UV.white, dk = mulc(col, .36), e = d - dep; g.lit();
    g.quad(x(a, d), s, z(a, d), x(a, e), s, z(a, e), x(a, e), t, z(a, e), x(a, d), t, z(a, d), w, dk); g.quad(x(b, e), s, z(b, e), x(b, d), s, z(b, d), x(b, d), t, z(b, d), x(b, e), t, z(b, e), w, dk);
    g.quad(x(a, d), s, z(a, d), x(b, d), s, z(b, d), x(b, e), s, z(b, e), x(a, e), s, z(a, e), w, mulc(col, .5)); if (s > 4) g.quad(x(a, e), t, z(a, e), x(b, e), t, z(b, e), x(b, d), t, z(b, d), x(a, d), t, z(a, d), w, mulc(col, .22));
    g.lit(night ? em : 0, night ? nightOf(day, night) : null, 1); this.q(a, b, s, t, e, uvd || UV[day], WHITE); g.lit();
  }
}
// 네 옆면 [L, R, n] (바깥에서 볼 때 왼 → 오른)
export const sides = (x1, x2, z1, z2) => ({ s: [[x1, z2], [x2, z2], [0, 1]], n: [[x2, z1], [x1, z1], [0, -1]], w: [[x1, z1], [x1, z2], [-1, 0]], e: [[x2, z2], [x2, z1], [1, 0]] });
export const faceSeen = (x1, x2, z1, z2, k) => k === 's' ? z2 < VZ2 : k === 'n' ? z1 > VZ1 : k === 'w' ? x1 > VX1 : x2 < VX2;

// ── 재질: Lambert 하나에 밤 창 · 구운 불빛 · 먼 안개 상한을 얹는다 (값은 전부 uniform — 재질이 몇이든 셰이더는 한 벌) ──
export const TU = { night: { value: 1 } };
// WebGPU 는 아래 셰이더 조각(onBeforeCompile)을 읽지 않는다 → 같은 식을 노드로. 이게 없으면 밤에 창 · 간판 · 가로등이 모두 꺼진 동네가 된다
function townNodeMaterial(map, { dim, cap, amb, gain, taper }) {
  const T = ENGINE.TSL, m = new ENGINE.W.MeshLambertNodeMaterial({ map, vertexColors: true }); m.userData.surface = 'asphalt'; m.userData.townNode = true;
  const night = T.uniform(1).onRenderUpdate(() => TU.night.value), dens = T.uniform(0).onRenderUpdate(f => (f.scene && f.scene.fog && f.scene.fog.density) || 0), fogC = T.uniform(new THREE.Color()).onRenderUpdate((f, self) => { if (f.scene && f.scene.fog) self.value.copy(f.scene.fog.color); });
  const tex = T.texture(map).rgb, base = tex.mul(T.vertexColor().rgb), gl = T.attribute('aGlow', 'vec4'), nt = T.attribute('aNight', 'vec4');
  m.colorNode = tex.mul(T.mix(1, T.mix(1, .42, nt.z).mul(dim), night));   // 정점 색은 엔진이 곱한다 (vertexColors)
  m.emissiveNode = base.mul(gl.rgb.mul(1.5).add(T.vec3(.05 * amb, .032 * amb, .02 * amb))).add(T.texture(map, T.uv().add(nt.xy)).rgb.mul(gl.a).mul(gain)).mul(night).add(base.mul(T.vec3(.11, .115, .13)).mul(T.float(1).sub(night)));
  m.setupFog = (b, out) => { const z = T.positionView.z.negate(), f = T.float(1).sub(T.exp(dens.mul(z).mul(dens.mul(z)).negate())); return T.vec4(T.mix(out.rgb, fogC, T.min(f, T.mix(cap, 1, T.smoothstep(105, 165, z).mul(taper)))), out.a); };
  return m;
}
export function townMaterial(map, { dim = .6, cap = 1, amb = 1, gain = 1.15, taper = 1 } = {}) {
  if (ENGINE.webgpu && ENGINE.W && ENGINE.TSL) return townNodeMaterial(map, { dim, cap, amb, gain, taper });
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, userData: { surface: 'asphalt' } }), U = { townDim: { value: dim }, townCap: { value: cap }, townAmb: { value: new THREE.Vector3(.05, .032, .02).multiplyScalar(amb) }, townGain: { value: gain }, townTaper: { value: taper } };
  m.userData.town = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { townNight: TU.night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aGlow;\nattribute vec3 aNight;\nvarying vec4 vGlow;\nvarying vec3 vNight;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vNight = aNight;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGlow;\nvarying vec3 vNight;\nuniform float townDim, townCap, townGain, townTaper, townNight;\nuniform vec3 townAmb;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 townBase = diffuseColor.rgb;\ndiffuseColor.rgb *= mix( 1.0, townDim * mix( 1.0, 0.42, vNight.z ), townNight );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += townNight * ( townBase * ( townAmb + vGlow.rgb * 1.5 ) + texture2D( map, vMapUv + vNight.xy ).rgb * vGlow.a * townGain ) + ( 1.0 - townNight ) * townBase * vec3( 0.11, 0.115, 0.13 );')
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n#ifdef FOG_EXP2\nfloat townFog = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n#else\nfloat townFog = smoothstep( fogNear, fogFar, vFogDepth );\n#endif\ngl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, min( townFog, mix( townCap, 1.0, townTaper * smoothstep( 105.0, 165.0, vFogDepth ) ) ) );\n#endif');
  };
  // 안개 상한(cap)은 불 켜진 동네가 밤안개 너머로도 보이게 — 성능 안정기가 먼 메시를 끄는 거리(안개 97%) 앞에서는 다시 안개에 묻혀 툭 사라지지 않는다
  m.customProgramCacheKey = () => 'town08'; return m;
}

// ── 아틀라스 올리기: 먼저 작은 임시 그림으로 시작(셰이더는 그대로), 받아지면 갈아 끼운다. 저사양은 절반 크기 ──
export function townTexture(low) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#77736b'; x.fillRect(0, 0, 32, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 4; t.wrapS = THREE.RepeatWrapping; t.name = 'T_town_atlas'; t.userData.text = 1;
  const url = new URL('./assets/tex/town_atlas.webp', import.meta.url).href, out = { tex: t, low, bytes: 0, ready: null };
  out.load = lo => { out.low = lo; const W = lo ? ATLAS.w / 2 : ATLAS.w, H = lo ? ATLAS.h / 2 : ATLAS.h; out.bytes = W * H * 4 * 4 / 3; return out.ready = new Promise(done => {
    if (typeof Image === 'undefined') return done(false); const im = new Image();
    im.onload = () => { if (out.low !== lo) return done(false); const k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, W, H); t.dispose(); t.image = k; t.needsUpdate = true; done(true); };
    im.onerror = () => done(false); im.src = url;
  }); };
  out.load(low); return out;
}
