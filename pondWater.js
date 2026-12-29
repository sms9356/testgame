// 청운호 연못 (v573): 물 · 둑 · 데크 · 정자 · 목교 · 난간 · 등 — 자리는 pondPlan.js, 돌 · 수련 · 창포는 plantBeds.js 가 공용 식물 풀에 심는다
//   · 물은 불투명한 면 한 장이다. 눈길을 굴절시켜 깊이만큼 옮긴 바닥 그림을 읽고 물이 삼킨 만큼 어둡게 한다 → 투명 정렬 · 추가 그리기(반사 패스)가 없고 땅도 파지 않는다
//   · 비침: 하늘 · 나무 줄 · 둑 · 정자는 식으로 세우고(거리장 텍스처를 두 걸음 따라간다), 등 7개 · 달은 물결 따라 세로로 늘어진다. 실시간 조명은 더하지 않는다
//   · 낮은 품질(hi 0)은 비침 추적 · 등 반복을 건너뛴다. 움직임 줄이기면 물결이 멎는다
import * as THREE from './vendor/three.module.js';
import { WY, LAKE, SITE, DECK, PAVILION, BRIDGE, ISLET, DEPTH, LAMPS, LAMP_Y, shoreline, shoreDist, railDist, onDeck, onStruct, bankY, rocks, planting } from './pondPlan.js?v=573';
import { outTex, outMat, sharedOutMat } from './outdoorTex.js?v=573';
const V = (x, y, z) => new THREE.Vector3(x, y, z), rng = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const PAV_LAMP_Y = 2.52;   // 정자 천장에서 늘어뜨린 공 등
// ── 거리장: r 물가까지(물속 +) · g 돌 · 말뚝 곁 어둠 · b 그쪽 둑의 높이 · a 비침을 가로막는 것까지 (둑 · 데크 · 정자 바닥) ──
export const FIELD = { x: -22, z: -93, w: 26, d: 14, nx: 208, nz: 112 };
export function pondField() {
  const F = FIELD, n = F.nx * F.nz, A = new Float32Array(n * 4), R = rocks(), P = planting().filter(o => o[0] === 'reed'), ao = new Float32Array(n), hb = new Float32Array(n).fill(.26);
  const splat = (x, z, r, fn) => { const i0 = Math.max(0, Math.floor((x - r - F.x) / F.w * F.nx)), i1 = Math.min(F.nx - 1, Math.ceil((x + r - F.x) / F.w * F.nx)), j0 = Math.max(0, Math.floor((z - r - F.z) / F.d * F.nz)), j1 = Math.min(F.nz - 1, Math.ceil((z + r - F.z) / F.d * F.nz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = F.x + (i + .5) / F.nx * F.w, pz = F.z + (j + .5) / F.nz * F.d; fn(j * F.nx + i, Math.hypot(px - x, pz - z) / r); } };
  for (const [x, y, z, , s] of R) if (y < .1) { const r = .33 * s[0] + .28; splat(x, z, r, (k, d) => { if (d < 1) ao[k] = Math.max(ao[k], Math.min(1, (1 - d) * 1.9)); }); splat(x, z, 1.1, (k, d) => { if (d < 1) hb[k] = Math.max(hb[k], .22 + .18 * s[1] * (1 - d * .5)); }); }
  for (const o of P) { splat(o[2], o[4], .42, (k, d) => { if (d < 1) ao[k] = Math.max(ao[k], (1 - d) * .9); }); splat(o[2], o[4], .9, (k, d) => { if (d < 1) hb[k] = Math.max(hb[k], .3 + .55 * (1 - d * d)); }); }
  for (let j = 0; j < F.nz; j++) for (let i = 0; i < F.nx; i++) { const k = j * F.nx + i, x = F.x + (i + .5) / F.nx * F.w, z = F.z + (j + .5) / F.nz * F.d, s = shoreDist(x, z), dk = Math.sqrt(((x - DECK.x) / DECK.rx) ** 2 + ((z - DECK.z) / DECK.rz) ** 2), pv = Math.hypot(x - PAVILION.x, z - PAVILION.z) - PAVILION.r, st = Math.min((dk - 1) * DECK.rz, pv);
    A[k * 4] = s; A[k * 4 + 1] = Math.max(ao[k], st < 0 ? 1 : Math.max(0, .8 - st * 1.6)); A[k * 4 + 2] = st < s ? .30 : hb[k]; A[k * 4 + 3] = Math.min(s, st); }
  return A;
}

const NL = LAMPS.length, WATER_VS = `
#include <common>
#include <fog_pars_vertex>
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const WATER_FS = `
uniform sampler2D uN; uniform sampler2D uBed; uniform sampler2D uSdf; uniform vec4 uO; uniform vec4 uRc; uniform vec3 uCamF; uniform vec3 uSkyT; uniform vec3 uSkyH; uniform vec3 uTree; uniform vec3 uAmb; uniform vec3 uSunD; uniform vec3 uSunC; uniform vec3 uFlC; uniform vec3 uLampC; uniform vec3 uLamp[ ${NL} ]; uniform float uHi; uniform float uNS; uniform float uDep;
varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
vec4 sdf( vec2 p ) { return texture2D( uSdf, ( p - uRc.xy ) * uRc.zw ); }
float depthAt( float s ) { return uDep * ( 1.0 - exp( -0.85 * max( s, 0.0 ) ) ); }
float streak( vec3 r, vec3 l, float a, float b ) { vec2 h = normalize( r.xz ), k = normalize( l.xz ); float e = r.y - l.y; return exp( ( dot( h, k ) - 1.0 ) * a - e * e * b ); }   // 비친 등: 옆으로는 좁고 위아래로 길다
void main() {
  vec3 toC = cameraPosition - vW; float dist = length( toC ); vec3 V = toC / dist; vec2 p = vW.xz; vec4 s = sdf( p );
  float gust = smoothstep( 0.38, 0.62, texture2D( uN, p * 0.031 + uO.xy * 0.35 ).x ), edge = smoothstep( 0.0, 0.7, s.a );
  vec2 d1 = texture2D( uN, p * 0.115 + uO.xy ).xy * 2.0 - 1.0, d2 = texture2D( uN, p.yx * 0.57 + uO.zw ).yx * 2.0 - 1.0;   // 두 겹: 너른 너울 + 잔물결
  vec2 d = ( d1 * 0.42 + d2 * ( 0.16 + 0.62 * gust ) ) * uNS * ( 0.25 + 0.75 * edge );
  vec3 N = normalize( vec3( d.x, 1.0, d.y ) );
  // 물속: 굴절한 눈길이 닿는 바닥 (한 번 어림 → 한 번 고침)
  vec3 T = refract( -V, N, 0.752 ); vec2 k = T.xz / max( -T.y, 0.35 ); float h = depthAt( s.r ); vec2 q = p + k * h; h = depthAt( sdf( q ).r ); q = p + k * h;
  vec3 bed = texture2D( uBed, q * 0.625 ).rgb; bed *= 0.62 + 0.9 * texture2D( uBed, q.yx * 0.083 + 0.3 ).g;
  vec3 ab = exp( -h * ( 1.0 / max( -T.y, 0.35 ) + 1.1 ) * vec3( 1.35, 1.75, 3.3 ) );
  float cone = smoothstep( 0.847, 0.9996, dot( -V, uCamF ) );
  vec3 fl = uFlC * cone * pow( max( dist, 0.6 ), -1.3 );
  vec3 li = uAmb * ( 1.0 - 0.72 * s.g ) + fl * max( -T.y, 0.0 ) * ( 1.0 + ( d2.x + d2.y ) * 0.9 );
  vec3 rl = vec3( 0.0 ), R = reflect( -V, N ); R.y = max( R.y, 0.015 );
  float nv = clamp( dot( N, V ), 0.0, 1.0 ), f = 0.02 + 0.98 * pow( 1.0 - nv, 5.0 );
  if ( uHi > 0.5 ) {
    for ( int i = 0; i < ${NL}; i ++ ) { vec3 L = uLamp[ i ] - vW; float D = length( L ); L /= D; li += uLampC * L.y * 0.55 / ( 1.0 + D * D );
      rl += uLampC * ( streak( R, L, 9000.0 / ( 1.0 + D * 0.25 ), 900.0 ) * 7.0 + streak( R, L, 700.0, 26.0 ) * 0.28 ); }
  }
  vec3 under = bed * li * ab + vec3( 0.026, 0.024, 0.0105 ) * li * ( 1.0 - ab.g );
  // 비침
  float az = atan( R.z, R.x ) * 0.15915494, tr = 0.12 + 0.30 * textureLod( uN, vec2( az * 3.0, 0.37 ), 1.0 ).x + 0.16 * textureLod( uN, vec2( az * 13.0, 0.71 ), 0.0 ).y;
  vec3 sky = mix( uSkyH, uSkyT, smoothstep( 0.0, 0.8, R.y ) ); float g = max( dot( R, uSunD ), 0.0 ); sky += uSunC * ( 0.045 * pow( g, 6.0 ) + 0.10 * pow( g, 48.0 ) );
  vec3 env = mix( uTree, sky, smoothstep( tr - 0.05, tr + 0.05, R.y ) );
  if ( uHi > 0.5 ) {
    float hl = length( R.xz ), sl = R.y / hl; vec2 dn = R.xz / hl; float t = max( s.a, 0.02 ); vec4 a = sdf( p + dn * t ); t += max( a.a, 0.0 ); a = sdf( p + dn * t ); t += max( a.a, 0.0 );   // 둑까지 두 걸음
    vec2 e = p + dn * t; float bh = a.b + ( texture2D( uBed, vec2( e.x + e.y, 0.5 ) * 0.7 ).g - 0.32 ) * 0.5; vec3 bank = texture2D( uBed, vec2( e.x - e.y, t * sl * 1.5 ) * 0.9 ).rgb * uAmb * 0.55;
    env = mix( bank, env, max( smoothstep( bh - 0.03, bh + 0.05, t * sl ), step( 11.0, t ) ) );
    vec2 pc = vec2( ${PAVILION.x.toFixed(1)}, ${PAVILION.z.toFixed(1)} ) - p; float b = dot( pc, dn ), pr = length( pc - dn * b ), y = b * sl;   // 정자: 지붕 · 기둥 · 바닥
    if ( b > 0.0 ) { float roof = smoothstep( 3.5, 3.3, pr ) * smoothstep( 2.72, 2.80, y ) * smoothstep( 4.62, 4.42, y + pr * 0.45 ), post = ( smoothstep( 0.2, 0.12, abs( pr - 2.05 ) ) + smoothstep( 0.2, 0.12, abs( pr - 0.75 ) ) ) * step( 0.3, y ) * step( y, 2.75 ); env = mix( env, vec3( 0.10, 0.065, 0.045 ) * uAmb, clamp( roof + post, 0.0, 1.0 ) ); }
  }
  rl += uSunC * ( streak( R, uSunD, 5200.0, 700.0 ) * 5.0 + streak( R, uSunD, 420.0, 22.0 ) * 0.22 ) * smoothstep( tr - 0.02, tr + 0.02, uSunD.y );
  vec3 col = mix( under, env, f * ( 1.0 - 0.55 * s.g ) ) + rl * f + fl * ( 0.5 * pow( nv, 90.0 ) + 0.010 * gust * pow( max( d2.x, 0.0 ), 2.0 ) );
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// ── 모양 도구: 결을 따라 UV 를 미터로 까는 상자 모음 ──
class Wood {
  constructor(seed) { this.r = rng(seed); this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(P, n, UV, c) { const o = this.p.length / 3; P.forEach((q, k) => { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.u.push(...UV[k]); this.c.push(...c); }); const f = V().subVectors(P[1], P[0]).cross(V().subVectors(P[2], P[0])).dot(n) >= 0; this.i.push(o, o + (f ? 1 : 2), o + (f ? 2 : 1), o, o + (f ? 2 : 3), o + (f ? 3 : 2)); }
  // a → b 로 뻗은 각재 (w 너비 · h 높이). up = 높이 방향
  beam(a, b, w, h, { c = 1, up = V(0, 1, 0), ends = true, tile = 1.3 } = {}) {
    const D = V().subVectors(b, a), L = D.length(); D.divideScalar(L); const S = V().crossVectors(D, up).normalize(), U = V().crossVectors(S, D), o = [this.r(), this.r()], t = (.86 + this.r() * .28), col = Array.isArray(c) ? c.map(q => q * t) : [c * t, c * t, c * t];
    const at = (l, s, u) => a.clone().addScaledVector(D, l).addScaledVector(S, s * w / 2).addScaledVector(U, u * h / 2), F = (n, e, W) => this.quad([at(0, ...e[0]), at(0, ...e[1]), at(L, ...e[1]), at(L, ...e[0])], n, [[o[0], o[1]], [o[0] + W / tile, o[1]], [o[0] + W / tile, o[1] + L / tile], [o[0], o[1] + L / tile]], col);
    F(U, [[-1, 1], [1, 1]], w); F(U.clone().negate(), [[1, -1], [-1, -1]], w); F(S, [[1, 1], [1, -1]], h); F(S.clone().negate(), [[-1, -1], [-1, 1]], h);
    if (ends) for (const [l, s] of [[0, -1], [L, 1]]) this.quad([at(l, -1, -1), at(l, 1, -1), at(l, 1, 1), at(l, -1, 1)], D.clone().multiplyScalar(s), [[0, 0], [w / tile, 0], [w / tile, h / tile], [0, h / tile]], col.map(q => q * .7));
  }
  tube(a, b, r0, r1, { c = 1, seg = 8, tile = 1.3 } = {}) { const D = V().subVectors(b, a), L = D.length(); D.divideScalar(L); const X = Math.abs(D.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), S = V().crossVectors(D, X).normalize(), U = V().crossVectors(S, D), o = this.r(), col = Array.isArray(c) ? c : [c, c, c], b0 = this.p.length / 3; for (let k = 0; k <= seg; k++) { const q = k / seg * 6.2832, n = S.clone().multiplyScalar(Math.cos(q)).addScaledVector(U, Math.sin(q)); for (const [l, r] of [[0, r0], [L, r1]]) { const e = a.clone().addScaledVector(D, l).addScaledVector(n, r); this.p.push(e.x, e.y, e.z); this.n.push(n.x, n.y, n.z); this.u.push(o + k / seg * Math.max(1, Math.round(r0 * 6.28 / tile * 4)) / 4, l / tile); this.c.push(...col); } } for (let k = 0; k < seg; k++) { const q = b0 + k * 2; this.i.push(q, q + 1, q + 3, q, q + 3, q + 2); } const A = V(), m = (this.i.length - 6 * seg); A.fromArray(this.p, this.i[m] * 3); const B = V().fromArray(this.p, this.i[m + 1] * 3), C = V().fromArray(this.p, this.i[m + 2] * 3); if (B.sub(A).cross(C.sub(A)).dot(V().fromArray(this.n, this.i[m] * 3)) < 0) for (let k = m; k < this.i.length; k += 3) { const t = this.i[k + 1]; this.i[k + 1] = this.i[k + 2]; this.i[k + 2] = t; } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const rect = (P, x, z, y, t, hole) => { const s = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, -b))); if (hole) s.holes.push(new THREE.Path(hole.map(([a, b]) => new THREE.Vector2(a, -b)))); const g = new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { u.setXY(i, p.getX(i) / t, -p.getZ(i) / t); p.setY(i, y); } return g; };
export const roundLine = (x1, x2, z1, z2, r, n = 8) => { const o = []; for (const [cx, cz, a0] of [[x2 - r, z1 + r, -.25], [x2 - r, z2 - r, 0], [x1 + r, z2 - r, .25], [x1 + r, z1 + r, .5]]) for (let k = 0; k <= n; k++) { const a = (a0 + k / n * .25) * 6.2832; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return o; };

// 난간 토막들: 둥근 네모를 돌되 데크 · 목교 접속부는 비운다 (충돌 상자는 예전 물 상자가 맡는다)
export function railRuns() { const q = .15, L = roundLine(LAKE.x1 - q, LAKE.x2 + q, LAKE.z1 - q, LAKE.z2 + q, LAKE.r, 3), P = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  const open = p => (p[0] < LAKE.x1 && Math.abs(p[1] - DECK.z) < DECK.rz + .02) || (p[0] > LAKE.x2 && p[1] > BRIDGE.z1 - .02 && p[1] < BRIDGE.z2 + .02), runs = []; let cur = null; const s0 = P.findIndex(open); for (let k = 1; k <= P.length; k++) { const p = P[(s0 + k) % P.length]; if (open(p)) { cur = null; continue; } if (!cur) runs.push(cur = []); cur.push(p); }
  // 끝은 목교 · 데크 모서리까지 잇는다
  for (const r of runs) for (const e of [0, 1]) { const p = e ? r[r.length - 1] : r[0], t = p[0] > LAKE.x2 ? [LAKE.x2 + q, p[1] < BRIDGE.z1 ? BRIDGE.z1 - .06 : BRIDGE.z2 + .06] : p[0] < LAKE.x1 ? [LAKE.x1 - q, p[1] < DECK.z ? DECK.z - 2.62 : DECK.z + 2.62] : null; if (t && Math.hypot(t[0] - p[0], t[1] - p[1]) > .25) e ? r.push(t) : r.unshift(t); } return runs; }

export function buildPond({ engine = null, lite = false } = {}) {
  const eng = engine ? engine() : null, hasDoc = typeof document !== 'undefined' && typeof Image !== 'undefined', root = new THREE.Group(); root.name = 'SM_POND'; Object.assign(root.userData, { dynamic: true, noBatch: true, detailed: true });
  const put = (g, m, name, o = {}) => { g.computeBoundingSphere(); const e = new THREE.Mesh(g, m); e.name = name; e.castShadow = !!o.cast; e.receiveShadow = o.recv !== false; Object.assign(e.userData, { dynamic: true, noBatch: true, noMacro: true, detailed: true }); root.add(e); return e; };
  // 1) 둘레 잔디 · 산책로 (가운데는 뚫려 있다) · 둑
  const hole = roundLine(LAKE.x1 + .05, LAKE.x2 - .05, LAKE.z1 + .05, LAKE.z2 - .05, LAKE.r - .05), outer = roundLine(SITE.x1 + 1, SITE.x2 - 1, SITE.z1 + 1, SITE.z2 - 1, 3);
  put(rect([[SITE.x1, SITE.z1], [SITE.x2, SITE.z1], [SITE.x2, SITE.z2], [SITE.x1, SITE.z2]], 0, 0, .055, 8, roundLine(SITE.x1 + 1.05, SITE.x2 - 1.05, SITE.z1 + 1.05, SITE.z2 - 1.05, 3)), sharedOutMat('lawn'), 'SM_POND_Grass'); put(rect(outer, 0, 0, .07, 2, hole), sharedOutMat('masato'), 'SM_POND_Path');
  const bankM = outMat('pond_bank', { vertexColors: true, roughness: .96 }); bankM.name = 'MI_POND_Bank'; bankM.userData.noMacro = bankM.userData.detailed = true; bankM.userData.surface = 'dirt';
  { const S = shoreline(.3), n = S.length, K = [-1, -.35, .12, .3, .5, .75, 1], p = [], u = [], c = [], I = []; for (let i = 0; i < n; i++) { const a = S[(i + 1) % n], b = S[(i + n - 1) % n], l = Math.hypot(a[0] - b[0], a[1] - b[1]), nx = (a[1] - b[1]) / l, nz = -(a[0] - b[0]) / l; let t = 0; while (t < 5 && railDist(S[i][0] + nx * t, S[i][1] + nz * t) < .02) t += .04;
      for (const k of K) { const d = k < 0 ? k * .30 : k * t, x = S[i][0] + nx * d, z = S[i][1] + nz * d, y = bankY(x, z), m = Math.max(0, Math.min(1, .5 + .9 * Math.sin(x * 2.3 + z) * Math.sin(z * 2.9 - x * .8))), w = Math.max(0, Math.min(1, (y - .01) / .06)), e = (.46 + .54 * w) * (.86 + .28 * Math.abs(Math.sin(x * 5.1 + z * 3.3) * Math.sin(z * 4.7 - x * 2.1))); p.push(x, y, z); u.push(x / 1.6, -z / 1.6); c.push(e, e * (.97 + .05 * m), e * (.96 - .06 * m)); } }
    const m = K.length; for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = ((i + 1) % n) * m + k; I.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(2) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } put(g, bankM, 'SM_POND_Bank'); }
  // 2) 데크 · 목교 · 정자 · 난간 (목재 한 묶음)
  const W = new Wood(41), wood = new THREE.MeshStandardMaterial({ map: outTex('timber'), normalMap: outTex('timber', 'normal'), vertexColors: true, roughness: .84 }); wood.name = 'MI_POND_Wood'; wood.userData.noMacro = wood.userData.detailed = true; wood.userData.surface = 'wood'; const post = [.50, .50, .49], deckC = [.74, .75, .74];   // 비바람에 바랜 회갈색
  { const D = DECK, oct = [...Array(8)].map((_, k) => { const a = Math.PI / 8 + k * Math.PI / 4; return [D.x + Math.cos(a) * D.rx, D.z + Math.sin(a) * D.rz]; }), span = x => { let a = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const [p, q] = [oct[i], oct[(i + 1) % 8]]; if ((p[0] - x) * (q[0] - x) > 0 || p[0] === q[0]) continue; const z = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); a = Math.min(a, z); b = Math.max(b, z); } return [a, b]; }, X = D.rx * Math.cos(Math.PI / 8), n = Math.floor(2 * X / .15);
    for (let i = 0; i < n; i++) { const x = D.x - X + (i + .5) * 2 * X / n, [a, b] = span(x), [a2, b2] = span(x + .066), [a3, b3] = span(x - .066); W.beam(V(x, D.top - .018, Math.max(a, a2 || a, a3 || a) + .01), V(x, D.top - .018, Math.min(b, b2 || b, b3 || b) - .01), .138, .036, { c: deckC }); }   // 마루널: 틈 6mm
    for (let i = 0; i < 8; i++) { const [p, q] = [oct[i], oct[(i + 1) % 8]]; W.beam(V(p[0], D.top - .13, p[1]), V(q[0], D.top - .13, q[1]), .05, .19, { c: post }); W.tube(V(D.x + (p[0] - D.x) * .97, -.05, D.z + (p[1] - D.z) * .97), V(D.x + (p[0] - D.x) * .97, D.top - .04, D.z + (p[1] - D.z) * .97), .07, .07, { c: [.36, .33, .29] }); if (i === 3) continue;
      const A = V(p[0] + (D.x - p[0]) * .025, 0, p[1] + (D.z - p[1]) * .025), Bq = V(q[0] + (D.x - q[0]) * .025, 0, q[1] + (D.z - q[1]) * .025); rail([[A.x, A.z], [(A.x + Bq.x) / 2, (A.z + Bq.z) / 2], [Bq.x, Bq.z]], D.top - .02); }
    for (const x of [-16, -11, -3, 2]) seat(x, SITE.z2 - 1.62, .0);   // 산책로 남쪽 벤치 (물을 바라본다)
    for (const a of [-1.6, 1.6]) { for (const e of [-.15, 0, .15]) W.beam(V(D.x + a - .9, D.top + .44, D.z + 1.4 + e), V(D.x + a + .9, D.top + .44, D.z + 1.4 + e), .13, .035, { c: deckC }); W.beam(V(D.x + a - .9, D.top + .74, D.z + 1.66), V(D.x + a + .9, D.top + .74, D.z + 1.66), .035, .16, { c: deckC }); for (const e of [-.7, .7]) { W.beam(V(D.x + a + e, D.top, D.z + 1.26), V(D.x + a + e, D.top + .42, D.z + 1.26), .06, .06, { c: post, up: V(0, 0, 1) }); W.beam(V(D.x + a + e, D.top, D.z + 1.62), V(D.x + a + e, D.top + .84, D.z + 1.68), .06, .06, { c: post, up: V(0, 0, 1) }); } } }
  function seat(x, z, y) { for (const e of [-.16, 0, .16]) W.beam(V(x - .9, y + .45, z + e), V(x + .9, y + .45, z + e), .14, .035, { c: deckC }); for (const h of [.66, .82]) W.beam(V(x - .9, y + h, z + .27), V(x + .9, y + h, z + .29), .03, .12, { c: deckC }); for (const e of [-.68, .68]) { W.beam(V(x + e, y, z - .14), V(x + e, y + .43, z - .14), .07, .07, { c: post, up: V(0, 0, 1) }); W.beam(V(x + e, y, z + .24), V(x + e, y + .88, z + .32), .07, .07, { c: post, up: V(0, 0, 1) }); W.beam(V(x + e, y + .39, z - .17), V(x + e, y + .39, z + .26), .06, .08, { c: post }); } }
  function rail(P, y) { P.forEach(([x, z], i) => { W.beam(V(x, y, z), V(x, y + 1.08, z), .095, .095, { c: post, up: V(0, 0, 1) }); W.beam(V(x, y + 1.08, z), V(x, y + 1.10, z), .12, .12, { c: post, up: V(0, 0, 1) }); if (!i) return; const [a, b] = P[i - 1]; for (const [h, w, t] of [[1.0, .085, .045], [.62, .035, .06], [.28, .035, .06]]) W.beam(V(a, y + h, b), V(x, y + h, z), w, t, { c: post, ends: false }); }); }
  for (const r of railRuns()) rail(r, .03);
  { const B = BRIDGE, x0 = PAVILION.x + PAVILION.r * .866 + .035, n = Math.round((B.x2 - x0) / .15); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (B.x2 - x0) / n; W.beam(V(x, B.top - .02, B.z1), V(x, B.top - .02, B.z2), .138, .04, { c: deckC }); } for (const z of [B.z1 + .12, (B.z1 + B.z2) / 2, B.z2 - .12]) W.beam(V(x0, B.top - .12, z), V(B.x2, B.top - .12, z), .1, .16, { c: post }); for (const z of [B.z1 + .06, B.z2 - .06]) rail([[B.x1 + .1, z], [(B.x1 + B.x2) / 2, z], [B.x2 - .06, z]], B.top - .02); W.beam(V(B.x2 + .16, .06, B.z1), V(B.x2 + .16, .06, B.z2), .32, .14, { c: deckC }); }
  { const Q = PAVILION, HA = Math.PI / 6, hex = (r, y, a0 = HA) => [...Array(6)].map((_, k) => V(Q.x + Math.cos(a0 + k * Math.PI / 3) * r, y, Q.z + Math.sin(a0 + k * Math.PI / 3) * r)), H = hex(Q.r, Q.top), X = Q.r * .866, n = Math.floor(2 * X / .15);   // 동쪽 변이 목교를 마주 본다 (예전에는 꼭짓점 기둥이 다리 한가운데를 막았다)
    for (let i = 0; i < n; i++) { const x = -X + (i + .5) * 2 * X / n, z = Q.r - (Math.abs(x) + .075) / 1.732 - .02; if (z > .08) W.beam(V(Q.x + x, Q.top - .018, Q.z - z), V(Q.x + x, Q.top - .018, Q.z + z), .138, .036, { c: deckC }); }
    const P = hex(2.3, 0), T = hex(2.3, 2.9); for (let k = 0; k < 6; k++) { const a = H[k], b = H[(k + 1) % 6]; W.beam(V(a.x, Q.top - .13, a.z), V(b.x, Q.top - .13, b.z), .06, .2, { c: post }); W.tube(V(P[k].x, -.05, P[k].z), V(P[k].x, 2.98, P[k].z), .115, .10, { c: [.54, .44, .38], seg: 10 }); W.beam(V(T[k].x, 2.9 - k % 2 * .003, T[k].z), V(T[(k + 1) % 6].x, 2.9 - k % 2 * .003, T[(k + 1) % 6].z), .10, .20, { c: [.50, .42, .37] }); W.beam(V(T[k].x, 2.62, T[k].z), V(T[(k + 1) % 6].x, 2.62, T[(k + 1) % 6].z), .05, .09, { c: [.50, .42, .37] });
      const m = [.25, .5, .75].map(t => P[k].clone().lerp(P[(k + 1) % 6], t)); for (const e of m) W.beam(V(e.x, 2.62, e.z), V(e.x, 2.86, e.z), .04, .04, { c: [.50, .42, .37], up: V(0, 0, 1), ends: false });
      if (k < 1 || k > 3) continue; const A = P[k].clone().lerp(V(Q.x, 0, Q.z), .13), C = P[(k + 1) % 6].clone().lerp(V(Q.x, 0, Q.z), .13); W.beam(V(A.x, Q.top + .43 - k % 2 * .003, A.z), V(C.x, Q.top + .43 - k % 2 * .003, C.z), .36, .045, { c: deckC }); W.beam(V(P[k].x, Q.top + .82, P[k].z), V(P[(k + 1) % 6].x, Q.top + .82, P[(k + 1) % 6].z), .045, .12, { c: deckC }); for (const t of [.2, .8]) { const e = A.clone().lerp(C, t); W.beam(V(e.x, Q.top, e.z), V(e.x, Q.top + .41, e.z), .07, .07, { c: post, up: V(0, 0, 1) }); } }
    // 지붕: 처마가 살짝 들린 여섯모 — 골강판 위 · 널 아래
    const rows = [[3.35, 3.02], [2.5, 3.32], [1.5, 3.82], [.16, 4.55]], roofM = outMat('roofmetal', { color: 0x9a6a52, roughness: .7 }); roofM.name = 'MI_POND_Roof'; roofM.userData.noMacro = roofM.userData.detailed = true; const G = new Wood(7), U = new Wood(8);
    for (let k = 0; k < 6; k++) { const a0 = HA + k * Math.PI / 3, dir = r => [V(Q.x + Math.cos(a0) * r, 0, Q.z + Math.sin(a0) * r), V(Q.x + Math.cos(a0 + Math.PI / 3) * r, 0, Q.z + Math.sin(a0 + Math.PI / 3) * r)]; for (let i = 0; i < 3; i++) { const [a, b] = dir(rows[i][0]), [c, d] = dir(rows[i + 1][0]); a.y = b.y = rows[i][1] + (i ? 0 : .06); c.y = d.y = rows[i + 1][1]; const n = V().subVectors(b, a).cross(V().subVectors(c, a)).normalize(); if (n.y < 0) n.negate(); const h0 = rows[i][0] / 2, h1 = rows[i + 1][0] / 2, v0 = rows[i][0] * 1.1, v1 = rows[i + 1][0] * 1.1; G.quad([a, b, d, c], n, [[-h0 / 1.2, v0 / 1.2], [h0 / 1.2, v0 / 1.2], [h1 / 1.2, v1 / 1.2], [-h1 / 1.2, v1 / 1.2]], [1, 1, 1]); }
      const [e0, e1] = dir(3.30); e0.y = e1.y = 3.02; const c = V(Q.x, 3.12, Q.z); W.beam(V(e0.x, 3.02, e0.z), V(e1.x, 3.02, e1.z), .05, .13, { c: [.60, .42, .33] }); W.quad([e0, e1, c, c], V(0, -1, 0), [[0, 0], [2.6, 0], [1.3, 2.2], [1.3, 2.2]], [.42, .33, .27]);
      for (let i = 0; i < 3; i++) { const [a] = dir(rows[i][0]), [b] = dir(rows[i + 1][0]); a.y = rows[i][1] + (i ? .02 : .08); b.y = rows[i + 1][1] + .02; U.tube(a, b, .05, .05, { seg: 6 }); } }
    U.tube(V(Q.x, 4.5, Q.z), V(Q.x, 4.72, Q.z), .17, .10, { seg: 8 }); U.tube(V(Q.x, 4.72, Q.z), V(Q.x, 4.95, Q.z), .07, .015, { seg: 8 }); G.u.length = G.u.length; const add = (A, B) => { const o = A.p.length / 3; A.p.push(...B.p); A.n.push(...B.n); A.u.push(...B.u); A.c.push(...B.c); A.i.push(...B.i.map(q => q + o)); }; add(G, U); put(G.geo(), roofM, 'SM_POND_Roof', { cast: true }); }
  put(W.geo(), wood, 'SM_POND_Wood', { cast: true });
  let globeM = null;
  // 3) 등 (기둥 3 m · 우윳빛 공 등) — 빛은 보여 주기만 한다. 물에 비친 모습은 셰이더가 맡는다
  { const P = new Wood(9), pm = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: .5, metalness: .5 }); pm.name = 'MI_POND_Pole'; for (const [x, z] of LAMPS) { P.tube(V(x, 0, z), V(x, .22, z), .12, .09); P.tube(V(x, .2, z), V(x, LAMP_Y - .15, z), .042, .036); P.tube(V(x, LAMP_Y - .19, z), V(x, LAMP_Y - .12, z), .05, .10); } P.tube(V(PAVILION.x, PAV_LAMP_Y + .11, PAVILION.z), V(PAVILION.x, 3.14, PAVILION.z), .012, .012); put(P.geo(), pm, 'SM_POND_Pole', { cast: false });
    const gm = new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffd898, emissiveIntensity: 1.5, roughness: .4 }); gm.name = 'MI_POND_Globe'; globeM = gm; const gg = new THREE.InstancedMesh(new THREE.SphereGeometry(.15, 18, 12), gm, LAMPS.length + 1), m = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => gg.setMatrixAt(i, m.makeTranslation(x, LAMP_Y, z))); gg.setMatrixAt(LAMPS.length, m.makeScale(.8, .8, .8).setPosition(PAVILION.x, PAV_LAMP_Y, PAVILION.z)); gg.name = 'SM_POND_Globe'; Object.assign(gg.userData, { dynamic: true, noBatch: true, noMacro: true }); root.add(gg);
    P.p.length = P.n.length = P.u.length = P.c.length = P.i.length = 0; P.tube(V(ISLET.x, .1, ISLET.z), V(ISLET.x, .52, ISLET.z), .022, .018); P.tube(V(ISLET.x, .5, ISLET.z), V(ISLET.x, .57, ISLET.z), .035, .05); const nz = new THREE.MeshStandardMaterial({ color: 0x8a7440, roughness: .38, metalness: .85 }); nz.name = 'MI_POND_Brass'; put(P.geo(), nz, 'SM_POND_Nozzle'); }
  // 4) 물
  const tl = hasDoc ? new THREE.TextureLoader() : null, tex = (url, data) => { const t = tl ? tl.load(url) : new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t; };
  const A = pondField(), H = new Uint16Array(A.length); for (let i = 0; i < A.length; i++) H[i] = THREE.DataUtils.toHalfFloat(A[i]); const sdf = new THREE.DataTexture(H, FIELD.nx, FIELD.nz, THREE.RGBAFormat, THREE.HalfFloatType); sdf.minFilter = sdf.magFilter = THREE.LinearFilter; sdf.wrapS = sdf.wrapT = THREE.ClampToEdgeWrapping; sdf.generateMipmaps = false; sdf.needsUpdate = true;
  const wn = tex('assets/models/pool/pool_water_n.webp', true), bed = tex('assets/tex/pond_bed_map.webp', false), C = h => new THREE.Color(h);
  const U = { uN: { value: wn }, uBed: { value: bed }, uSdf: { value: sdf }, uO: { value: new THREE.Vector4() }, uRc: { value: new THREE.Vector4(FIELD.x, FIELD.z, 1 / FIELD.w, 1 / FIELD.d) }, uCamF: { value: V(0, 0, -1) }, uSkyT: { value: C(0x03050b) }, uSkyH: { value: C(0x0c1424) }, uTree: { value: C(0x020304) }, uAmb: { value: C(0x1c2436) }, uSunD: { value: V(-.26, .58, -.77) }, uSunC: { value: C(0x7f9ae0) }, uFlC: { value: C(0) }, uLampC: { value: C(0xffd898) }, uLamp: { value: LAMPS.map(([x, z]) => V(x, LAMP_Y, z)) }, uHi: { value: lite ? 0 : 1 }, uNS: { value: .15 }, uDep: { value: DEPTH } };
  let wm, NW = null;
  if (eng && eng.webgpu && eng.W && eng.TSL) {   // WebGPU: 수영장 물(poolWater.js)에서 쓰는 노드만으로 짠 간추린 판 — 바닥 · 하늘 비침 · 손전등 · 달. 색 · 벡터 유니폼은 같은 객체를 나눠 쓴다
    const T = eng.TSL, u = k => T.uniform(U[k].value); NW = { o: u('uO'), camF: u('uCamF'), sT: u('uSkyT'), sH: u('uSkyH'), amb: u('uAmb'), sD: u('uSunD'), sC: u('uSunC'), fl: u('uFlC') };
    wm = new eng.W.MeshBasicNodeMaterial(); const wp = T.positionWorld, p = wp.xz, s = T.texture(sdf, p.sub(T.vec2(FIELD.x, FIELD.z)).mul(T.vec2(1 / FIELD.w, 1 / FIELD.d))), t1 = T.texture(wn, p.mul(.115).add(NW.o.xy)), t2 = T.texture(wn, T.vec2(p.y, p.x).mul(.57).add(NW.o.zw)), d = t1.xy.sub(.5).mul(.84).add(t2.yx.sub(.5).mul(.9)).mul(.15);
    const Nn = T.normalize(T.vec3(d.x, 1, d.y)), dv = T.cameraPosition.sub(wp), dist = T.length(dv), Vv = T.normalize(dv), r = T.reflect(Vv.negate(), Nn), nv = T.clamp(T.dot(Nn, Vv), 0, 1), f = T.pow(T.float(1).sub(nv), 5).mul(.98).add(.02);
    const sn = T.clamp(s.x, 0, 9), h = T.float(1).sub(T.exp(sn.mul(-.85))).mul(DEPTH), q = p.sub(Vv.xz.mul(h).mul(.75)), b = T.texture(bed, q.mul(.625)).rgb, ab = T.exp(T.vec3(1.35, 1.75, 3.3).mul(h).mul(-2.3)), cone = T.smoothstep(.847, .9996, T.dot(Vv.negate(), NW.camF)), li = NW.amb.mul(T.float(1).sub(s.y.mul(.72))).add(NW.fl.mul(cone).mul(.8).div(dist.mul(dist).mul(.18).add(1)));
    const sky = T.mix(NW.sH, NW.sT, T.smoothstep(0, .8, r.y)).add(NW.sC.mul(T.pow(T.clamp(T.dot(r, NW.sD), 0, 1), 48).mul(.2))); wm.colorNode = T.mix(b.mul(li).mul(ab).add(T.vec3(.026, .024, .0105).mul(li).mul(T.float(1).sub(ab.y))), sky.mul(T.smoothstep(.1, .35, r.y).mul(.8).add(.2)), f);
  } else { wm = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: WATER_VS, fragmentShader: WATER_FS, fog: true }); Object.assign(wm.uniforms, U); }   // merge 는 텍스처를 복제하므로 같은 객체를 나중에 건다
  wm.name = 'MI_POND_Water'; wm.userData.noMacro = wm.userData.detailed = true; const water = put(rect(shoreline(.3).map(([x, z], i, S) => { const a = S[(i + 1) % S.length], b = S[(i + S.length - 1) % S.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [x + (a[1] - b[1]) / l * .10, z - (a[0] - b[0]) / l * .10]; }), 0, 0, WY, 1), wm, 'SM_POND_Water', { recv: false });
  const N = { t: C(0x03050b), h: C(0x0c1424), tr: C(0x020304) }, D = { t: C(0x7f92b0), h: C(0xc4b4a4), tr: C(0x1a1a12) }, api = { root, water, U, t: 0, near: false }; let still = 0;
  // o: { camera, flash(손전등), hemi, sun(달 · 해 빛), day 0~1, still, hi, near }
  api.tick = (dt, o = {}) => { if (o.near !== undefined) api.near = !!o.near; if (!api.near) return; still += ((o.still ? 1 : 0) - still) * Math.min(1, dt * 2); api.t += dt * (1 - still); const t = api.t, k = o.day || 0; U.uO.value.set(Math.sin(t * .021) * .22 + t * .0035, t * .0062, t * -.0125 + Math.sin(t * .17) * .012, Math.cos(t * .13) * .02 + t * .009);
    if (o.hi !== undefined) U.uHi.value = o.hi ? 1 : 0; if (o.camera) o.camera.getWorldDirection(U.uCamF.value); if (o.flash) U.uFlC.value.copy(o.flash.color).multiplyScalar((o.flash.visible === false ? 0 : o.flash.intensity) / Math.PI);
    U.uSkyT.value.copy(N.t).lerp(D.t, k); U.uSkyH.value.copy(N.h).lerp(D.h, k); U.uTree.value.copy(N.tr).lerp(D.tr, k); { const on = o.lit === false ? 0 : 1; U.uLampC.value.setHex(0xffd898).multiplyScalar((1 - .9 * k) * on); if (globeM) globeM.emissiveIntensity = on ? 1.5 : .02; if (api.glow) api.glow.visible = !!on; }
    if (o.sun && o.hemi) { const d = U.uSunD.value.copy(o.sun.position).sub(o.sun.target ? o.sun.target.position : V(0, 0, 0)).normalize(); U.uSunC.value.copy(o.sun.color).multiplyScalar(o.sun.intensity / 1.6); U.uAmb.value.copy(o.hemi.color).multiplyScalar(o.hemi.intensity / Math.PI); const c = o.sun.color, q = o.sun.intensity * Math.max(0, d.y) * .8 / Math.PI; U.uAmb.value.r += c.r * q; U.uAmb.value.g += c.g * q; U.uAmb.value.b += c.b * q; } };
  return api;
}
// 등 풀(가까운 등 몇 칸만 실제 빛)에 얹는 자리: 산책로 가로등과 똑같이 광센서 · 외등 차단기를 따른다. 실시간 빛의 수는 늘지 않는다
export const pondLights = () => [...LAMPS.map(([x, z]) => ({ x, y: LAMP_Y - .12, z, kind: 'street', street: true, post: true, pond: true, color: 0xffcf94 })), { x: PAVILION.x, y: PAV_LAMP_Y - .1, z: PAVILION.z, kind: 'street', street: true, pond: true, color: 0xffcf94, dist: 8 }];
export const pondNear = (x, z, m = 30) => x > SITE.x1 - m && x < SITE.x2 + m && z > SITE.z1 - m && z < SITE.z2 + m;
