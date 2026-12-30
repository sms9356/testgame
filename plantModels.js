// 10월 화단 · 산울타리 식물 모형 (v573): 회양목 · 철쭉 · 쥐똥나무 · 코스모스 · 국화 · 메리골드 · 샐비어 · 창포 · 낙엽 · 벽돌 테두리
//   · 잎 · 꽃 = 알파 조각 카드(plant_leaf 아틀라스 한 장), 줄기 · 가지 · 잎 속 · 벽돌 · 흙 = 막힌 면(plant_base 아틀라스 한 장) → 재질 둘뿐
//   · 종마다 모양 3~4 벌(씨앗 고정 난수 — world.js 전역 난수는 쓰지 않는다) × 거리 단계 2. 모양마다 InstancedMesh 하나를 공용 풀로 쓰고, 카메라가 움직일 때만 다시 나눈다
//   · 바람: 정점마다 흔들리는 몫(aSway)을 갖고 셰이더가 민다. 움직임 줄이기 설정이면 잔잔히 멎는다. WebGPU 엔진에서는 onBeforeCompile 을 안 쓰므로 흔들리지 않는다
//   · 잎 카드 법선은 덤불 바깥을 향한다 (카드 면 법선을 쓰면 뒤집힌 카드가 까맣게 죽는다)
import * as THREE from './vendor/three.module.js';
import { outTex } from './outdoorTex.js?v=576';
import { ROCK } from './pondPlan.js?v=576';

// 칸 [x, y, 너비, 높이] / 1024 (위에서부터) — tools/yard/mk_plant_tex.py 가 쓴 cells.json 과 같다 (시험이 대조)
export const CELL = {
  leaf: { box0: [4, 19, 154, 237], box1: [167, 4, 158, 252], aza0: [336, 4, 178, 252], aza1: [524, 17, 172, 239], pri0: [704, 7, 154, 249], pri1: [866, 11, 154, 245], cosP: [4, 266, 148, 143], cosW: [160, 266, 148, 143], cosM: [317, 264, 146, 148], mumY: [472, 268, 140, 140], mumR: [620, 268, 140, 140], mar0: [768, 283, 124, 110], mar1: [900, 290, 120, 95],
    cosS: [4, 511, 148, 85], mumS: [160, 521, 136, 75], mumT: [304, 521, 136, 75], marS: [448, 517, 108, 79], mumO: [564, 470, 122, 126], salv: [694, 475, 102, 121], salu: [804, 431, 104, 165], salF: [916, 431, 104, 165], cosL: [4, 607, 176, 203], cosN: [206, 604, 151, 206], mumL: [388, 604, 134, 206], mumM: [553, 605, 123, 205], marL: [724, 604, 102, 206], salL: [897, 604, 79, 206],
    leafG: [4, 848, 142, 142], leafC: [154, 863, 112, 112], leafZ: [274, 863, 112, 112], dry: [394, 825, 122, 187], reed0: [548, 816, 44, 206], reed1: [608, 816, 44, 206], lily0: [668, 833, 172, 172], lily1: [848, 833, 172, 172] },
  base: { matBox: [0, 0, 512, 256], matAza: [512, 0, 512, 256], matPri: [0, 256, 512, 256], soil: [512, 256, 512, 512], brick0: [0, 512, 256, 128], brick1: [256, 512, 256, 128], bark: [0, 640, 512, 64], stem: [0, 704, 512, 64], rock: [0, 768, 512, 256], moss: [512, 768, 256, 256], mud: [768, 768, 256, 256] },
};
export const cellUV = (sheet, k, u, v, inset = 1) => { const [x, y, w, h] = CELL[sheet][k]; return [(x + inset + u * (w - 2 * inset)) / 1024, 1 - (y + h - inset - v * (h - 2 * inset)) / 1024]; };   // u 왼 → 오른, v 아래 → 위

// ── 재질 ──
const WIND = { uPT: { value: 0 }, uPW: { value: 1 } };
let MATS = null;
export function plantMaterials() {
  if (MATS) return MATS;
  const mk = (n, o) => { const m = new THREE.MeshStandardMaterial({ map: outTex('plant_' + n), vertexColors: true, metalness: 0, ...o }); m.name = 'MI_PLANT_' + n[0].toUpperCase() + n.slice(1); m.userData.noMacro = true; m.userData.detailed = true; return m; };
  const leaf = mk('leaf', { alphaTest: .45, roughness: .86, side: THREE.DoubleSide }), base = mk('base', { normalMap: outTex('plant_base', 'normal'), roughness: .95 });
  const VS = `#include <begin_vertex>
	#ifdef USE_INSTANCING
		vec3 plO = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
	#else
		vec3 plO = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
	#endif
	float plP = plO.x * 0.55 + plO.z * 0.83, plF = position.x * 5.1 + position.z * 4.3 + position.y * 2.0;
	float plG = 0.45 + 0.55 * sin( uPT * 0.31 + plP * 0.12 );
	transformed.x += max( aSway, 0.0 ) * uPW * ( ( 0.030 + 0.030 * plG ) * sin( uPT * 1.25 + plP ) + 0.009 * sin( uPT * 4.1 + plF ) );
	transformed.z += max( aSway, 0.0 ) * uPW * ( 0.022 * plG * sin( uPT * 1.03 + plP * 1.3 ) + 0.009 * cos( uPT * 3.7 + plF ) );`;
  for (const m of [leaf, base]) {
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, WIND); sh.vertexShader = 'attribute float aSway; uniform float uPT; uniform float uPW;' + (m === base ? ' varying float vWet;' : '') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', VS + (m === base ? '\n\tvWet = max( - aSway, 0.0 );' : ''));
      if (m === base) sh.fragmentShader = 'varying float vWet;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, 0.16, min( vWet, 1.0 ) );');   // 음수 aSway = 젖은 정도 (물가 돌)
      if (m === leaf) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0; { vec3 plV = normalize( vViewPosition ); normal = normalize( normal + plV * max( 0.0, 0.42 - dot( normal, plV ) ) ); }');   // 뒷면도 덤불 바깥 법선 그대로 + 얇은 잎 · 꽃잎은 빛이 비쳐서 등지고 있어도 까맣게 죽지 않는다
    }; m.customProgramCacheKey = () => 'plant573' + (m === leaf ? 'L' : 'B'); }
  leaf.userData.surface = base.userData.surface = 'grass'; return (MATS = { leaf, base });
}

// ── 모양 도구 ──
const V = (x, y, z) => new THREE.Vector3(x, y, z), rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export class Build {
  constructor(seed) { this.r = rng(seed); this.g = { leaf: { p: [], n: [], u: [], c: [], s: [], i: [] }, base: { p: [], n: [], u: [], c: [], s: [], i: [] } }; }
  rr(a, b) { return a + (b - a) * this.r(); }
  v(k, p, n, uv, c, s) { const B = this.g[k]; B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); B.u.push(uv[0], uv[1]); if (typeof c === 'number') B.c.push(c, c, c); else B.c.push(c[0], c[1], c[2]); B.s.push(s); return B.p.length / 3 - 1; }
  tri(k, a, b, c) { this.g[k].i.push(a, b, c); }
  // 카드: 밑동 o 에서 up 쪽으로 h, 옆 side. bend = 끝이 아래로 처지는 양 · seg 마디 · n 법선
  card(cell, o, up, side, h, { w, bend = 0, seg = 1, n, c = 1, c0 = null, s0 = 0, s1 = 0 } = {}) {
    const [, , cw, ch] = CELL.leaf[cell], W = w || h * cw / ch, N = n || V(0, 1, 0), U = up.clone().normalize(), S = side.clone().addScaledVector(U, -side.dot(U)).normalize(), F = V().crossVectors(S, U), id = [], mul = (q, k) => (typeof q === 'number' ? q * k : q.map(x => x * k));
    for (let i = 0; i <= seg; i++) { const t = i / seg, q = o.clone().addScaledVector(U, h * t).addScaledVector(F, -bend * h * t * t).add(V(0, -Math.abs(bend) * h * t * t * .5, 0)), col = c0 == null ? c : typeof c === 'number' && typeof c0 === 'number' ? c0 + (c - c0) * t : mul(c, .62 + .38 * t);
      for (const e of [0, 1]) id.push(this.v('leaf', q.clone().addScaledVector(S, (e - .5) * W), N, cellUV('leaf', cell, e, t), col, s0 + (s1 - s0) * t)); }
    for (let i = 0; i < seg; i++) { const a = id[i * 2], b = id[i * 2 + 1], d = id[i * 2 + 2], e = id[i * 2 + 3]; this.tri('leaf', a, b, e); this.tri('leaf', a, e, d); }
  }
  // 꽃: 얕은 접시 (가운데가 꺼지고 가장자리가 dir 쪽으로 cup 만큼) · dome 이면 반대로 볼록
  bloom(cell, o, dir, r, { cup = .3, seg = 8, c = 1, s = 0, n } = {}) {
    const D = dir.clone().normalize(), A = V(0, 1, 0).addScaledVector(D, -D.y); if (A.lengthSq() < .01) A.set(1, 0, 0).addScaledVector(D, -D.x); A.normalize(); const Bv = V().crossVectors(D, A), t0 = this.r() * 6.28, N = (n || D).clone().lerp(V(0, 1, 0), .25).normalize(), m = this.v('leaf', o.clone().addScaledVector(D, cup < 0 ? -cup * r : 0), N, cellUV('leaf', cell, .5, .5), c, s), id = [];
    for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, ca = Math.cos(a), sa = Math.sin(a), rot = a + t0, p = o.clone().addScaledVector(A, Math.cos(rot) * r).addScaledVector(Bv, Math.sin(rot) * r).addScaledVector(D, cup > 0 ? cup * r : 0), nn = N.clone().addScaledVector(p.clone().sub(o).normalize(), cup < 0 ? .7 : -.15).normalize(); id.push(this.v('leaf', p, nn, cellUV('leaf', cell, .5 + ca * .5, .5 + sa * .5), c, s)); }
    for (let i = 0; i < seg; i++) this.tri('leaf', m, id[i], id[(i + 1) % seg]);
  }
  // 줄기 · 가지: 점들을 잇는 가는 대롱 (seg 각)
  stem(pts, r0, r1, { cell = 'stem', seg = 4, c = 1, s0 = 0, s1 = 0 } = {}) {
    let N = V(1, 0, 0), prev = null, L = 0; const n = pts.length;
    for (let i = 0; i < n; i++) { const T = V().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); const Bn = V().crossVectors(T, N), t = i / (n - 1), r = r0 + (r1 - r0) * t, ring = []; if (i) L += pts[i].distanceTo(pts[i - 1]);
      for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a)); ring.push(this.v('base', pts[i].clone().addScaledVector(d, r), d, cellUV('base', cell, Math.min(1, L * .8), k / seg, 2), c, s0 + (s1 - s0) * t * t)); }
      if (prev) for (let k = 0; k < seg; k++) { this.tri('base', prev[k], prev[k + 1], ring[k + 1]); this.tri('base', prev[k], ring[k + 1], ring[k]); } prev = ring; }
  }
  // 네모 조각 (막힌 면): 점 넷 · 법선 · uv 는 칸 안 0~1
  quad(cell, P, n, UV, c = 1, s = 0) { const id = P.map((p, i) => this.v('base', p, Array.isArray(n) ? n[i] : n, cellUV('base', cell, UV[i][0], UV[i][1]), Array.isArray(c) && c.length === 4 ? c[i] : c, s)); const f = V().subVectors(P[1], P[0]).cross(V().subVectors(P[2], P[0])), m = Array.isArray(n) ? n[0] : n; if (f.dot(m) >= 0) { this.tri('base', id[0], id[1], id[2]); this.tri('base', id[0], id[2], id[3]); } else { this.tri('base', id[0], id[2], id[1]); this.tri('base', id[0], id[3], id[2]); } }
  // 잎 속 면: 잎 무늬(한 칸 = 1.0 × .5 m)에서 면 크기만큼 아무 데나 오려 붙인다 — 늘어나지 않고, 이은 자리는 잎이 겹쳐 안 보인다
  patch(cell, P, n, cs, m = 1) { const du = Math.min(1, (P[0].distanceTo(P[1]) + P[3].distanceTo(P[2])) / 2 / m), dv = Math.min(1, (P[0].distanceTo(P[3]) + P[1].distanceTo(P[2])) / m), a = this.r() * (1 - du), b = this.r() * (1 - dv); this.quad(cell, P, n, [[a, b], [a + du, b], [a + du, b + dv], [a, b + dv]], cs); }
  // 둥근 잎 속: surf(u, v) → { p, n } 격자
  shell(cell, surf, nu, nv, cf) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => surf(a / nu, b / nv)); this.patch(cell, q.map(e => e.p), q.map(e => e.n), [cf(j / nv), cf(j / nv), cf((j + 1) / nv), cf((j + 1) / nv)]); } }
  // 겉가지: 덤불 바깥 N 을 보게 세우되 끝이 조금 밖으로 벌어진다 (open 0 = 벽에 붙음 · 1 = 곧장 밖으로)
  sprig(cell, o, N, h, open, o2) { const T = V(-N.z, 0, N.x); if (T.lengthSq() < .05) { const a = this.rr(0, 6.28); T.set(Math.cos(a), 0, Math.sin(a)); } T.normalize(); const Y = V().crossVectors(N, T); if (Y.y < 0) Y.negate(); const a = this.rr(-.85, .85), up = Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(T, Math.sin(a)), sd = T.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, -Math.sin(a)); up.multiplyScalar(1 - open).addScaledVector(N, open).normalize(); sd.addScaledVector(N, this.rr(-.45, .45)); this.card(cell, o.clone().addScaledVector(up, -h * .35), up, sd, h, { n: N, ...o2 }); }
  out() { const o = {}; for (const k of ['base', 'leaf']) { const B = this.g[k]; if (!B.i.length) continue; const q = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; q.setAttribute('position', new F(B.p, 3)); q.setAttribute('normal', new F(B.n, 3)); q.setAttribute('uv', new F(B.u, 2)); q.setAttribute('color', new F(B.c, 3)); q.setAttribute('aSway', new F(B.s, 1)); q.setIndex(B.i); q.computeBoundingSphere(); q.computeBoundingBox(); o[k] = q; } return o; }
}

// ── 산울타리 한 칸 1.0 m (다듬은 네모) ── 회양목 .55 × .50, 쥐똥나무 1.05 × .52
const HEDGE = { box: { w: .52, h: .56, mat: 'matBox', cells: ['box0', 'box1'], size: [.13, .19], n: 300 }, pri: { w: .54, h: 1.06, mat: 'matPri', cells: ['pri0', 'pri1'], size: [.17, .27], n: 330 } };
function hedge(kind, vr, lod) {
  const K = HEDGE[kind], B = new Build(9001 + vr * 77 + (kind === 'pri' ? 500 : 0)), L = 1.0, W = K.w / 2 - .07, H = K.h - .06, y0 = kind === 'pri' ? .16 : .09, ph = vr * 2.1;
  const bump = (x, t) => 1 + .05 * Math.sin(x * 6.2832 + ph) * Math.sin(t * 5 + ph);   // 칸 끝(x = ±.5)에서 값이 같아 이어진다
  // 속: 앞 · 위 · 뒤를 한 장으로 말아 덮는다 (밑은 비어 줄기가 보인다)
  const ring = [[-.80, 0], [-1, .14], [-1, .62], [-.92, .92], [-.62, 1], [.62, 1], [.92, .92], [1, .62], [1, .14], [.80, 0]], gd = -(y0 + .02) / (H - y0), R = lod ? [[-.62, gd], ring[1], ring[3], ring[6], ring[8], [.62, gd]] : ring, nx = lod ? 1 : 4;   // 먼 단계는 줄기가 없으므로 속을 땅까지 내린다 (멀리서 떠 보이지 않게)
  const P = (i, x) => { const [a, t] = R[i], k = bump(x, t); return V(x * L, y0 + t * (H - y0) * (.985 + .015 * k), a * W * k); }, nn = q => V(0, R[q][1] === 1 ? 2.6 : (R[q][1] - .35) * 1.1, R[q][0]).normalize(), dk = q => Math.max(.12, .30 + .40 * R[q][1]);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < nx; j++) { const xa = j / nx - .5, xb = (j + 1) / nx - .5; B.patch(K.mat, [P(i, xa), P(i, xb), P(i + 1, xb), P(i + 1, xa)], [nn(i), nn(i), nn(i + 1), nn(i + 1)], [dk(i), dk(i), dk(i + 1), dk(i + 1)]); }
  for (const e of [-1, 1]) for (let i = 0, m = R.length - 1; i < (m - 1) / 2; i++) B.patch(K.mat, [P(i, e * .5), P(m - i, e * .5), P(m - i - 1, e * .5), P(i + 1, e * .5)], V(e, 0, 0), [dk(i), dk(i), dk(i + 1), dk(i + 1)]);   // 마구리: 단면 모양 그대로 막는다
  // 줄기: 땅에서 여러 갈래
  if (!lod) for (let i = 0; i < 5; i++) { const x = -.42 + i * .21 + B.rr(-.04, .04), z = B.rr(-.05, .05); for (let k = 0; k < 2; k++) B.stem([V(x, -.03, z), V(x + B.rr(-.05, .05), y0 * .8, z + B.rr(-.06, .06)), V(x + B.rr(-.14, .14), y0 + .16, z + B.rr(-.14, .14))], .012, .006, { cell: 'bark', seg: 4, c: .8 }); }
  // 겉가지: 면마다 고르게 흩어 바깥 위로
  const n = lod ? 30 : K.n, cnt = [0, 0, 0, 0], ev = q => { const j = cnt[q + 1]++; return [(.5 + j * .75488) % 1, (.5 + j * .56984) % 1]; };   // 고른 수열: 제비로 뿌리면 뭉친 줄과 맨 속이 번갈아 보인다
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, side = kind === 'pri' ? (t < .37 ? -1 : t < .74 ? 1 : t < .87 ? 0 : 2) : (t < .30 ? -1 : t < .60 ? 1 : t < .86 ? 0 : 2), sc = lod ? 1.75 : 1, h = B.rr(...K.size) * sc, tint = B.rr(.78, 1.14), hot = B.rr(.92, 1.1); let o, N;
    const [eu, ew] = ev(side); if (side === 0) { o = V(eu - .5, H + .012 - .05 * Math.pow(Math.abs(ew * 2 - 1), 3), (ew * 2 - 1) * W * .95); N = V(B.rr(-.25, .25), 1, o.z / W * .5); } else if (side === 2) { const e = B.r() < .5 ? -1 : 1; o = V(e * .47, B.rr(y0 + .05, H - .08), B.rr(-W, W)); N = V(e, .35, 0); } else { const y = y0 + ew * (H - .04 - y0); o = V(eu - .5, y, side * (W - .012)); N = V(0, .30 + .5 * (y / H), side); }
    N.normalize(); const lit = (.50 + .5 * Math.min(1, o.y / H)) * tint; B.sprig(K.cells[B.r() < .5 ? 0 : 1], o, N, h, side === 0 ? B.rr(.35, .85) : B.rr(.12, .55), { c: [lit * hot, lit, lit * .92], c0: 1, s0: .02, s1: side === 0 && kind === 'pri' ? .5 : .22 }); }
  for (const e of [-1, 1]) for (let i = 0, m = lod ? 5 : 20; i < m; i++) { const y = y0 + .02 + (H - y0 - .04) * ((i % 5) + .5) / 5, z = lod ? (i - 2) * W * .4 : ((i / 5 | 0) - 1.5) / 1.5 * W * .96 + B.rr(-.03, .03), lit = (.46 + .5 * y / H) * B.rr(.8, 1.12); B.sprig(K.cells[i & 1], V(e * .518, y, z), V(e, .4, z / W * .4).normalize(), B.rr(...K.size) * (lod ? 1.8 : 1.12), B.rr(.12, .4), { c: [lit, lit, lit * .92], c0: 1, s0: .02, s1: .2 }); }   // 줄 끝: 마구리도 잎으로 덮는다
  if (kind === 'pri' && !lod) for (let i = 0; i < 9; i++) { const h = B.rr(.26, .42), o = V(B.rr(-.48, .48), H - .1, B.rr(-W * .8, W * .8)), up = V(B.rr(-.35, .35), 1, B.rr(-.35, .35)); B.card(K.cells[i % 2], o, up, V(B.rr(-1, 1), 0, B.rr(-1, 1)), h, { n: V(up.x, 1, up.z).normalize(), c: B.rr(.9, 1.15), c0: .7, s0: .1, s1: 1 }); }   // 웃자란 새순
  return B.out();
}
// ── 둥근 덤불: 회양목 공(지름 .9 · 높이 .74) · 철쭉(너비 1.15 · 높이 .72 — 아래에서 여러 줄기가 벌어진다) ──
const MOUND = { ball: { rx: .45, h: .74, mat: 'matBox', cells: ['box0', 'box1'], size: [.13, .19], n: 270, y0: .07 }, aza: { rx: .56, h: .72, mat: 'matAza', cells: ['aza0', 'aza1'], size: [.13, .21], n: 270, y0: .13 } };
function mound(kind, vr, lod) {
  const K = MOUND[kind], B = new Build(7100 + vr * 131 + (kind === 'aza' ? 900 : 0)), ph = B.rr(0, 6), az = kind === 'aza', el = 1 + (vr - 1) * .07;
  const at = (a, t, k = 1) => { const wob = 1 + .06 * Math.sin(a * 3 + ph) + .05 * Math.sin(a * 5 - ph * 2 + t * 4), e = az ? .30 : .42, ta = (t - e) / (t > e ? 1 - e : e), r = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ta), t > e ? 2.3 : 2.0) * (t > e ? 1 : az ? .5 : .42)), .55) * K.rx * wob * k, y = K.y0 + t * (K.h - K.y0) * (k > .99 ? 1 : .93) * (1 + .04 * Math.sin(a * 2 + ph)); return V(Math.cos(a) * r * el, y, Math.sin(a) * r / el); };
  const nor = (p, t) => V(p.x, (t - .32) * K.rx * 1.7, p.z).normalize(), nu = lod ? 7 : 14, nv = lod ? 3 : 7;
  B.shell(K.mat, (u, v) => { const a = -u * 6.2832, p = at(a, v * .985, .80); if (lod && v === 0) p.y = -.02; return { p, n: nor(p, v) }; }, nu, nv, v => (az ? .30 : .2) + .42 * v);
  if (!lod) { const n = az ? 9 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + B.rr(-.3, .3), q = at(a, az ? .34 : .2, .8), b = V(Math.cos(a) * .05, -.03, Math.sin(a) * .05); B.stem([b, V(q.x * .45, K.y0 * .75, q.z * .45), q], az ? .013 : .016, .006, { cell: 'bark', seg: 5, c: .85 });
    if (az) { const m = V(q.x * .45, K.y0 * .75, q.z * .45), q2 = at(a + .5, .22, .86); B.stem([m, m.clone().lerp(q2, .55).add(V(0, .02, 0)), q2], .008, .004, { cell: 'bark', seg: 4, c: .85 }); } } }
  const n = lod ? 40 : K.n; for (let i = 0; i < n; i++) { const t = Math.pow((i + .5) / n, .86) * .99, a = i * 2.39996 + B.rr(-.25, .25), p = at(a, t, .90), N = nor(p, t), sc = lod ? 1.7 : 1, h = B.rr(...K.size) * sc, lit = (.50 + .52 * Math.min(1, p.y / K.h)) * B.rr(.8, 1.14); let col = [lit, lit, lit * .95]; if (az) { const q = B.r(); col = q < .3 ? [lit * .86, lit * 1.02, lit * .8] : q > .8 ? [lit * 1.2, lit * .84, lit * .74] : col; }
    B.sprig(K.cells[B.r() < .5 ? 0 : 1], p, N, h, az ? B.rr(.25, .8) : B.rr(.15, .6), { c: col, c0: 1, s0: .02, s1: .24 }); }
  return B.out();
}
// ── 코스모스: 가는 줄기 여럿 · 실 같은 잎 · 가지 끝마다 꽃 (0 분홍 · 1 흰 · 2 자주 · 3 섞임, 끝물) ──
function cosmos(vr, lod) {
  const B = new Build(3300 + vr * 57), pal = [['cosP', 'cosP', 'cosM'], ['cosW', 'cosW', 'cosP'], ['cosM', 'cosP', 'cosM'], ['cosP', 'cosW', 'cosM']][vr], late = vr === 3, n = lod ? 5 : 8;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + B.rr(-.4, .4), H = B.rr(.78, 1.22) * (i ? 1 : 1.06), lean = B.rr(.05, .24), b = V(Math.cos(a) * .05, -.02, Math.sin(a) * .05), dir = V(Math.cos(a) * lean, 1, Math.sin(a) * lean), pt = t => V(b.x + dir.x * H * t * (0.4 + .6 * t), H * t, b.z + dir.z * H * t * (.4 + .6 * t)), sg = B.rr(1.0, 1.35), stemC = late ? [sg * 1.25, sg * .95, sg * .7] : [sg, sg, sg * .9];
    if (!lod) B.stem([0, .22, .45, .7, 1].map(pt), 0.0036, .0019, { seg: 3, c: stemC, s1: 1.0 }); else B.stem([0, .5, 1].map(pt), .0042, .003, { seg: 3, c: stemC, s1: 1.0 });
    const nl = lod ? 4 : 10; for (let k = 0; k < nl; k++) { const t = .06 + .68 * (k + .5) / nl, p = pt(t), la = a + k * 2.4, d = V(Math.cos(la), B.rr(.45, .95), Math.sin(la)), h = B.rr(.19, .30) * (1 - t * .35) * (lod ? 1.5 : 1), g = B.rr(.7, 1.0) * (.58 + .5 * t); B.card(B.r() < .5 ? 'cosL' : 'cosN', p, d, V(-Math.sin(la), B.rr(-.3, .3), Math.cos(la)), h, { bend: .18, seg: lod ? 1 : 2, n: V(d.x * .5, 1, d.z * .5).normalize(), c: late && t < .4 ? [g * 1.2, g * .88, g * .5] : [g * .84, g * .92, g * .72], s0: t * t, s1: t * t + .15 }); }
    const nb = lod ? 1 : 3; for (let k = 0; k <= nb; k++) { const t0 = k === nb ? 1 : .55 + k * .14, p = pt(t0), ba = a + k * 2.2 + 1, e = k === nb ? p : p.clone().add(V(Math.cos(ba) * B.rr(.08, .17), B.rr(.12, .26), Math.sin(ba) * B.rr(.08, .17))), sw = .75 + t0 * .4; if (k < nb && !lod) B.stem([p, p.clone().lerp(e, .5).add(V(Math.cos(ba) * .02, 0, Math.sin(ba) * .02)), e], .0026, .0018, { seg: 3, c: stemC, s0: t0 * t0, s1: sw });
      const bud = (late ? .42 : .16) > B.r(); if (bud) { B.bloom('cosM', e, V(0, 1, 0), .010, { cup: -1.2, seg: 5, c: [.45, .62, .25], s: sw }); continue; }
      const f = V(Math.cos(ba) * B.rr(.2, 1.1), B.rr(.45, 1.1), Math.sin(ba) * B.rr(.2, 1.1)), c = pal[(B.r() * 3) | 0]; B.bloom(c, e, f, B.rr(.030, .041) * (lod ? 1.25 : 1), { cup: B.rr(.14, .42), seg: lod ? 4 : 8, c: B.rr(.9, 1.04), s: sw }); } }
  return B.out();
}
// ── 국화 (0 노랑 · 1 자주 · 2 노랑 끝물 · 3 자주 끝물): 둥근 포기 ──
function mum(vr, lod) {
  const B = new Build(4400 + vr * 91), red = vr % 2 === 1, late = vr > 1, R = .25 * B.rr(.92, 1.1), H = .33 * B.rr(.92, 1.12), f = red ? 'mumR' : 'mumY', fs = red ? 'mumT' : 'mumS';
  const at = (a, t, k = 1) => { const y = H * (.18 + .82 * t), r = R * Math.pow(Math.max(0, 1 - t * t * .98), .5) * (1 + .1 * Math.sin(a * 3 + vr)) * k; return V(Math.cos(a) * r, y, Math.sin(a) * r); };
  B.shell('matBox', (u, v) => { const p = at(-u * 6.2832, v, .46); p.y *= .8; return { p, n: V(p.x, .12, p.z).normalize() }; }, lod ? 5 : 8, lod ? 2 : 3, v => .13 + .2 * v);
  if (!lod) for (let i = 0; i < 6; i++) { const a = i * 1.05 + B.rr(-.2, .2), q = at(a, .15, .75); B.stem([V(Math.cos(a) * .02, -.02, Math.sin(a) * .02), V(q.x * .5, H * .12, q.z * .5), q], .005, .003, { seg: 4, c: [.95, .8, .6] }); }
  const nl = lod ? 20 : 84; for (let i = 0; i < nl; i++) { const t = Math.pow((i + .5) / nl, 1.25) * .86, a = i * 2.4 + B.rr(-.3, .3), p = at(a, t, B.rr(.55, .8)), N = V(p.x, .16, p.z).normalize(), up = V(p.x * 3, B.rr(.0, 1.5), p.z * 3).normalize(), g = B.rr(.72, 1.05) * (.55 + .5 * t), dry = late ? .35 : .12, h = B.rr(.085, .13) * (lod ? 1.6 : 1); const cell = t < .25 && B.r() < dry * 1.6 ? 'dry' : B.r() < .5 ? 'mumL' : 'mumM'; if (i % 5 < 3) B.sprig(cell, at(a, t, B.rr(.62, .8)), N, h, B.rr(.1, .6), { bend: B.rr(-.1, .25), c: [g * .92, g, g * .84], s0: .04, s1: .16 }); else B.card(cell, p, up, V(-up.z, B.rr(-.4, .4), up.x), h, { bend: B.rr(.1, .4), seg: lod ? 1 : 2, n: N, c: [g * .92, g, g * .84], s0: .04, s1: .16 }); }
  const nf = lod ? 18 : 44; for (let i = 0; i < nf; i++) { const t = .34 + .66 * Math.pow((i + .5) / nf, .8), a = i * 2.4 + B.rr(-.35, .35), p = at(a, Math.min(1, t), B.rr(.98, 1.12)); p.y += B.rr(-.005, .035); const N = V(p.x * 1.6, .22 + t * .2, p.z * 1.6).normalize(), dead = late && B.r() < .4, r = B.rr(.022, .033) * (lod ? 1.4 : 1); if (!lod && i % 2) B.card(fs, p.clone().addScaledVector(N, -r * .7), N, V(-N.z, .1, N.x + .01), r * 1.15, { n: N, c: dead ? [.62, .5, .42] : .8, s0: .2, s1: .22 }); B.bloom(dead ? 'mumO' : f, p, N, r, { cup: -.42, seg: lod ? 5 : 8, c: dead ? B.rr(.7, .95) : B.rr(.86, 1.04), s: .22 }); }
  return B.out();
}
// ── 메리골드 (3 벌): 낮고 빽빽한 깃꼴 잎 · 주황 꽃 ──
function marigold(vr, lod) {
  const B = new Build(5500 + vr * 61), H = .24 * B.rr(.9, 1.12), R = .15;
  B.shell('matPri', (u, v) => { const a = -u * 6.2832, r = R * .4 * Math.sqrt(Math.max(0, 1 - v * v)); const p = V(Math.cos(a) * r, .02 + H * .66 * v, Math.sin(a) * r); return { p, n: V(p.x, .06, p.z).normalize() }; }, lod ? 5 : 7, lod ? 1 : 2, v => .12 + .14 * v);
  const nl = lod ? 14 : 58; for (let i = 0; i < nl; i++) { const t = (i + .5) / nl, a = i * 2.4 + B.rr(-.3, .3), y = .02 + H * .62 * t, o = V(Math.cos(a) * R * .25, y, Math.sin(a) * R * .25), d = V(Math.cos(a), .25 + t * 1.3, Math.sin(a)), g = B.rr(.62, .9) * (.62 + .45 * t); if (i % 2) B.sprig('marL', V(Math.cos(a) * R * .5, y + .02, Math.sin(a) * R * .5), V(Math.cos(a), .3 + t * .8, Math.sin(a)).normalize(), B.rr(.10, .15) * (lod ? 1.45 : 1), B.rr(.2, .7), { c: [g * .85, g, g * .7], s0: .05, s1: .2 }); else B.card('marL', o, d, V(-Math.sin(a), B.rr(-.35, .35), Math.cos(a)), B.rr(.10, .16) * (lod ? 1.45 : 1), { bend: B.rr(.05, .4), seg: lod ? 1 : 2, n: V(Math.cos(a) * .6, 1, Math.sin(a) * .6).normalize(), c: [g * .85, g, g * .7], s0: .05, s1: .2 }); }
  const nf = lod ? 6 : 10; for (let i = 0; i < nf; i++) { const a = i * 2.4 + vr, k = Math.sqrt((i + .3) / nf), e = V(Math.cos(a) * R * k * 1.05, H * B.rr(.86, 1.12) * (1.08 - k * .28), Math.sin(a) * R * k * 1.05), d = V(e.x * 3.2, .8, e.z * 3.2).normalize(), r = B.rr(.024, .032) * (lod ? 1.3 : 1), c = (i + vr) % 3 ? 'mar1' : 'mar0', q = B.rr(.88, 1.05);
    if (!lod) { B.stem([V(e.x * .4, H * .35, e.z * .4), e.clone().addScaledVector(d, -.01)], .0022, .0034, { seg: 3, s1: .2 }); B.card('marS', e.clone().addScaledVector(d, -r * .9), d, V(-d.z, 0, d.x + .01), r * 1.5, { n: d, c: q * .9, s0: .2, s1: .22 }); B.card('marS', e.clone().addScaledVector(d, -r * .9), d, V(d.x, -.3, d.z + .01), r * 1.5, { n: d, c: q * .9, s0: .2, s1: .22 }); }
    B.bloom(c, e, d, r, { cup: -.5, seg: lod ? 5 : 8, c: q, s: .22 }); }
  return B.out();
}
// ── 샐비어 (0 · 1 한창 · 2 끝물): 곧은 대 끝에 붉은 꽃 이삭 ──
function salvia(vr, lod) {
  const B = new Build(6600 + vr * 43), n = lod ? 3 : 5, late = vr === 2;
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + vr, k = i ? 1 : .2, b = V(Math.cos(a) * .035 * k, -.02, Math.sin(a) * .035 * k), H = B.rr(.30, .42) * (i ? .92 : 1.08), tip = V(b.x + Math.cos(a) * .075 * k, H, b.z + Math.sin(a) * .075 * k), pt = t => b.clone().lerp(tip, t); B.stem([pt(0), pt(.5), pt(1)], .0045, .0028, { seg: lod ? 3 : 4, s1: .35 });
    const nl = lod ? 4 : 10; for (let j = 0; j < nl; j++) { const t = .12 + .5 * j / nl, p = pt(t), la = a + j * 1.57 + (j >> 1) * .5, g = B.rr(.40, .60) * (.72 + .4 * t); B.card('salL', p, V(Math.cos(la), B.rr(.15, .6), Math.sin(la)), V(-Math.sin(la), B.rr(-.2, .2), Math.cos(la)), B.rr(.085, .125) * (lod ? 1.35 : 1), { bend: .42, seg: lod ? 1 : 2, n: V(Math.cos(la) * .5, 1, Math.sin(la) * .5).normalize(), c: late && t < .3 ? [g * 1.3, g * 1.05, g * .5] : [g * .8, g, g * .72], s0: t * .3, s1: t * .3 + .06 }); }
    const c = late ? (i % 2 ? 'salF' : 'salv') : i % 2 ? 'salv' : 'salu', h = c === 'salv' ? .115 : .165, u = V().subVectors(tip, b).normalize(); for (let q = 0; q < (lod ? 2 : 3); q++) { const s = q * 1.05 + a; B.card(c, tip.clone().addScaledVector(u, -h * .62), u, V(Math.cos(s), 0, Math.sin(s)), h, { n: V(Math.cos(a) * .6, .7, Math.sin(a) * .6).normalize(), c: ((q) => (c === 'salF' ? q : [q, q * .66, q * .6]))(B.rr(.82, 1)), s0: .3, s1: .5 }); } }
  return B.out();
}
// ── 다 진 화초: 꺾인 마른 줄기와 잎 ──
function withered(vr, lod) { const B = new Build(8800 + vr * 17); for (let i = 0; i < (lod ? 5 : 11); i++) { const a = i * 2.4, l = B.rr(.12, .26), h = B.rr(.08, .2), k = V(Math.cos(a) * l * .45, h, Math.sin(a) * l * .45), e = V(Math.cos(a + .3) * l, .015, Math.sin(a + .3) * l); B.stem([V(Math.cos(a) * .02, -.01, Math.sin(a) * .02), k, e], .004, .002, { cell: 'bark', seg: 3, c: [1.5, 1.25, .85] }); B.card('dry', k, V(e.x, -.6, e.z).normalize(), V(-Math.sin(a), .3, Math.cos(a)), B.rr(.07, .11), { n: V(0, 1, 0), c: B.rr(.7, 1.05), s1: .1 }); } return B.out(); }
// ── 바닥 낙엽 한 줌 (1.3 m 안에 흩어짐) ──
function litter(vr) { const B = new Build(9900 + vr * 13), K = [['leafG', 'leafG', 'leafZ'], ['leafC', 'leafZ', 'leafC'], ['leafZ', 'leafG', 'leafC']][vr % 3]; for (let i = 0; i < 13; i++) { const a = B.rr(0, 6.28), r = Math.sqrt(B.r()) * .72, d = B.rr(0, 6.28), h = B.rr(.05, .085), up = V(Math.cos(d), B.rr(-.05, .22), Math.sin(d)); B.card(K[(B.r() * 3) | 0], V(Math.cos(a) * r, .006 + B.r() * .008, Math.sin(a) * r), up, V(-Math.sin(d), B.rr(-.25, .25), Math.cos(d)), h, { n: V(0, 1, 0), c: B.rr(.6, .98) }); } return B.out(); }
// ── 창포 포기: 칼 같은 잎, 몇 가닥은 꺾여 물에 눕는다 ──
function reed(vr, lod) { const B = new Build(1200 + vr * 71), n = lod ? 14 : 40; for (let i = 0; i < n; i++) { const a = i * 2.39996 + B.rr(-.3, .3), q = Math.sqrt((i + .5) / n), o = V(Math.cos(a) * q * .15, -.12, Math.sin(a) * q * .15), h = B.rr(.55, .98) * (1.05 - q * .25), fold = !lod && B.r() < .16, up = V(Math.cos(a) * q * (fold ? .9 : .42), 1, Math.sin(a) * q * (fold ? .9 : .42)); B.card(B.r() < .52 ? 'reed0' : 'reed1', o, up, V(-Math.sin(a), 0, Math.cos(a)), h, { w: B.rr(.030, .046) * (lod ? 1.6 : 1), bend: fold ? .62 : B.rr(.08, .42), seg: lod ? 2 : 4, n: V(Math.cos(a) * .7, .75, Math.sin(a) * .7).normalize(), c: B.rr(.78, 1.12), c0: .45, s0: 0, s1: 1.1 }); } return B.out(); }
// ── 호안 돌 (원점 = 물 높이): 모난 데가 닳은 자연석. 젖은 띠는 정점 색 + 음수 aSway(거칠기), 등에는 이끼 ──
function rock(vr, lod) {
  const B = new Build(5100 + vr * 97), N = lod ? 3 : 7, [hx, hy, hz] = ROCK.half, cy = hy * .42, ph = [B.rr(0, 6), B.rr(0, 6), B.rr(0, 6)], ex = 3.4 + vr % 3, cut = [...Array(5)].map(() => { const n = V(B.rr(-1, 1), B.rr(-.15, 1), B.rr(-1, 1)).normalize(); return [n, B.rr(.74, .92)]; });
  const at = d => { const k = Math.pow(Math.pow(Math.abs(d.x), ex) + Math.pow(Math.abs(d.y), ex) + Math.pow(Math.abs(d.z), ex), -1 / ex), q = d.clone().multiplyScalar(k); for (const [n, t] of cut) { const e = q.dot(n) - t; if (e > 0) q.addScaledVector(n, -e * .86); }
    const w = 1 + .055 * Math.sin(q.x * 4.1 + ph[0]) * Math.sin(q.z * 3.7 + ph[1]) + .030 * Math.sin(q.y * 9 + q.x * 7 + ph[2]) + (lod ? 0 : .016 * Math.sin(q.x * 19 + ph[1]) * Math.sin(q.z * 17 + q.y * 15 + ph[0])); return V(q.x * hx * w, q.y * hy * w + cy, q.z * hz * w); };
  const nor = d => { const a = V(d.y, d.z, d.x).cross(d).normalize(), b = d.clone().cross(a), e = .06, p = at(d), pa = at(d.clone().addScaledVector(a, e).normalize()), pb = at(d.clone().addScaledVector(b, e).normalize()), n = pa.sub(p).cross(pb.sub(p)).normalize(); return n.dot(d) < 0 ? n.negate() : n; };
  const mossy = p => vr % 3 === 2 ? 0 : (p.y - hy * .75) * 4.5 + .55 * Math.sin(p.x * 9 + ph[1]) + .4 * Math.sin(p.z * 13 + ph[2]) - .12, tone = B.rr(.40, .56), warm = B.rr(.94, 1.0);
  for (let f = 0; f < 6; f++) { const ax = f >> 1, sg = f & 1 ? 1 : -1, D = (i, j) => { const u = Math.tan((i / N * 2 - 1) * .7854), v = Math.tan((j / N * 2 - 1) * .7854), a = [0, 0, 0]; a[ax] = sg; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; return V(...a).normalize(); }, u0 = B.rr(0, .42), v0 = B.rr(0, .1);
    if (ax === 1 && sg < 0) continue;   // 밑면은 흙 · 물속
    const G = [], M = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const d = D(i, j), p = at(d), n = nor(d), wl = .045 + .016 * Math.sin(p.x * 21 + ph[0]) + .010 * Math.sin(p.z * 31), wet = 1 - Math.min(1, Math.max(0, (p.y - wl) / .035)), sh = tone * (.50 + .5 * Math.min(1, Math.max(0, (p.y + .02) / (hy * 1.1)))) * (.86 + .22 * Math.max(0, n.y)) * (1 - .52 * wet), g = Math.min(1, Math.max(0, .2 + (.12 - p.y) * 3)) * .12;
      G.push(B.v('base', p, n, cellUV('base', 'rock', u0 + i / N * .56, v0 + j / N * .88, 3), [sh * warm * (1 - g), sh * (1 - g * .2), sh * (2 - warm) * .95 * (1 - g * 1.5)], -wet * .85)); M.push({ p, n, m: mossy(p), u: i / N, v: j / N }); }
    const face = (id, k) => { const [a, b, c, e] = k, P = id; if (V().subVectors(M[b].p, M[a].p).cross(V().subVectors(M[c].p, M[a].p)).dot(M[a].n) > 0) { B.tri('base', P[a], P[b], P[c]); B.tri('base', P[a], P[c], P[e]); } else { B.tri('base', P[a], P[c], P[b]); B.tri('base', P[a], P[e], P[c]); } };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, k = [a, a + 1, a + N + 2, a + N + 1]; face(G, k);
      if (!lod && k.some(e => M[e].m > .3)) { const id = []; for (const e of k) { const q = M[e], t = Math.max(-.5, Math.min(1, (q.m - .3) * 1.5)), l = .5 + .5 * Math.max(0, t);   // 이끼 자락은 돌 속으로 잠겨 경계가 부드러운 선이 된다
        id[e] = B.v('base', q.p.clone().addScaledVector(q.n, .024 * t), q.n, cellUV('base', 'moss', .04 + q.u * .9, .04 + q.v * .9, 2), [l * .95, l, l * .8], 0); } face(id, k); } } }
  return B.out();
}
// ── 수련 한 무더기 (잎 18 장 · 지름 .13~.21 · 반의 반은 누렇다) · 물에 뜬 낙엽 · 돌 틈 풀포기 ──
function lily(vr) { const B = new Build(6100 + vr * 37), P = []; for (let i = 0; i < 520 && P.length < 27; i++) { const a = B.rr(0, 6.28), d = Math.sqrt(B.r()) * .62, h = B.rr(.13, .21), x = Math.cos(a) * d, z = Math.sin(a) * d * .85; if (P.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + h) * .43)) continue; P.push([x, z, h]);
    const t = B.rr(0, 6.28), old = B.r() < .27, up = V(Math.cos(t), B.rr(-.02, .05), Math.sin(t)), sd = V(-Math.sin(t), B.rr(-.04, .04), Math.cos(t)), g = B.rr(.62, .9); B.card(old ? 'lily1' : 'lily0', V(x - Math.cos(t) * h / 2, P.length * .0006, z - Math.sin(t) * h / 2), up, sd, h, { w: h, n: V(sd.y * -2, 1, up.y * -2).normalize(), c: old ? [g, g * .9, g * .7] : [g * .82, g, g * .74], s0: .12, s1: .12 }); } return B.out(); }
function floats(vr) { const B = new Build(6400 + vr * 41), K = ['leafG', 'leafC', 'leafZ']; for (let i = 0; i < 8; i++) { const a = B.rr(0, 6.28), d = Math.sqrt(B.r()) * .6, t = B.rr(0, 6.28), h = B.rr(.05, .09), g = B.rr(.6, .95); B.card(K[(i + vr) % 3], V(Math.cos(a) * d, i * .0006, Math.sin(a) * d), V(Math.cos(t), B.rr(0, .10), Math.sin(t)), V(-Math.sin(t), B.rr(-.08, .08), Math.cos(t)), h, { n: V(0, 1, 0), c: g, s0: .2, s1: .2 }); } return B.out(); }
function tuft(vr, lod) { const B = new Build(6700 + vr * 53), n = lod ? 6 : 16; for (let i = 0; i < n; i++) { const a = i * 2.4 + B.rr(-.3, .3), q = B.rr(.2, 1), h = B.rr(.10, .26) * (lod ? 1.2 : 1); B.card(B.r() < .4 ? 'reed0' : 'reed1', V(Math.cos(a) * .05 * q, -.015, Math.sin(a) * .05 * q), V(Math.cos(a) * q * .8, 1, Math.sin(a) * q * .8), V(-Math.sin(a), 0, Math.cos(a)), h, { w: B.rr(.007, .011) * (lod ? 2 : 1), bend: B.rr(.2, .7), seg: lod ? 1 : 3, n: V(Math.cos(a) * .5, .9, Math.sin(a) * .5).normalize(), c: B.rr(.7, 1.05), c0: .5, s1: .35 }); }
  if (vr) for (let i = 0; i < (lod ? 2 : 6); i++) { const a = i * 2.1, d = V(Math.cos(a), B.rr(.4, 1), Math.sin(a)); B.card(vr === 1 ? 'box0' : 'mumL', V(Math.cos(a) * .03, 0, Math.sin(a) * .03), d, V(-Math.sin(a), 0, Math.cos(a)), B.rr(.08, .14), { bend: .2, n: V(d.x * .5, 1, d.z * .5).normalize(), c: B.rr(.55, .85), s1: .1 }); } return B.out(); }
// ── 벽돌 톱니 테두리 1.2 m: 비스듬히 반쯤 묻은 벽돌 12 장 (높이 약 .11) ──
export const EDGE = { len: 1.2, n: 12, h: .115, d: .09 };
function edge(vr, lod) {
  const B = new Build(2100 + vr * 29), L = .19, T = .057, D = EDGE.d;
  for (let i = 0; i < EDGE.n; i++) { const x = -EDGE.len / 2 + (i + .5) * EDGE.len / EDGE.n, miss = vr === 2 && i === 7, th = .82 + B.rr(-.07, .07) + (miss ? .55 : 0), c = Math.cos(th), s = Math.sin(th), sh = B.rr(.52, .84), y = .028 + B.rr(-.008, .008) - (miss ? .03 : 0), z = B.rr(-.008, .008), P = (a, b, e) => V(x + a * c - b * s, y + a * s + b * c, z + e), cell = B.r() < .5 ? 'brick0' : 'brick1', X = [-L / 2, L / 2], Y = [-T / 2, T / 2], Z = [-D / 2, D / 2], col = [sh * 1.02, sh * .96, sh * .92], lo = col.map(v => v * .55);
    const ax = V(c, s, 0), ay = V(-s, c, 0);
    B.quad(cell, [P(X[0], Y[0], Z[1]), P(X[1], Y[0], Z[1]), P(X[1], Y[1], Z[1]), P(X[0], Y[1], Z[1])], V(0, 0, 1), [[0, 0], [1, 0], [1, .6], [0, .6]], [lo, col, col, lo]);
    B.quad(cell, [P(X[0], Y[0], Z[0]), P(X[1], Y[0], Z[0]), P(X[1], Y[1], Z[0]), P(X[0], Y[1], Z[0])], V(0, 0, -1), [[0, 0], [1, 0], [1, .6], [0, .6]], [lo, col, col, lo]);
    B.quad(cell, [P(X[1], Y[0], Z[0]), P(X[1], Y[1], Z[0]), P(X[1], Y[1], Z[1]), P(X[1], Y[0], Z[1])], ax, [[0, 0], [.6, 0], [.6, .9], [0, .9]], col);
    if (!lod) { B.quad(cell, [P(X[0], Y[1], Z[0]), P(X[1], Y[1], Z[0]), P(X[1], Y[1], Z[1]), P(X[0], Y[1], Z[1])], ay, [[0, 0], [1, 0], [1, 1], [0, 1]], [lo, col, col, lo]); B.quad(cell, [P(X[0], Y[0], Z[0]), P(X[1], Y[0], Z[0]), P(X[1], Y[0], Z[1]), P(X[0], Y[0], Z[1])], ay.clone().negate(), [[0, 0], [1, 0], [1, 1], [0, 1]], [lo, lo, lo, lo]); } }
  return B.out();
}

// 종 → [모양 수, 만드는 함수(모양, 단계), 가까운 단계 거리, 안 그리는 거리]
export const SPECIES = {
  hbox: [3, (v, l) => hedge('box', v, l), 13, 74], hpri: [3, (v, l) => hedge('pri', v, l), 15, 80], ball: [3, (v, l) => mound('ball', v, l), 14, 74], azalea: [3, (v, l) => mound('aza', v, l), 14, 74],
  cosmos: [4, cosmos, 12, 52], mum: [4, mum, 9, 46], marigold: [3, marigold, 8, 42], salvia: [3, salvia, 8, 42], withered: [2, withered, 7, 24], litter: [3, litter, 0, 20], reed: [2, reed, 14, 60], edge: [3, edge, 9, 46],
  rock: [ROCK.n, rock, 13, 95], lily: [4, lily, 0, 60], floats: [3, floats, 0, 22], tuft: [3, tuft, 9, 30],
};
export const PLANT_KO = { hbox: '회양목 산울타리', hpri: '쥐똥나무 산울타리', ball: '회양목 (둥근 전정)', azalea: '철쭉', cosmos: '코스모스', mum: '국화', marigold: '메리골드', salvia: '샐비어', reed: '창포', lily: '수련' };
const GEO = new Map(), ONE = /^(hbox|hpri|ball|azalea|marigold|edge|withered|rock)$/, FLAT = /^(litter|lily|floats)$/, TRIM = /^(litter|withered|floats|tuft)$/;   // 멀리서는 모양 한 벌만 (그리기 호출 절약)
export function plantGeo(k, v, lod) { const id = `${k}_${v}_${lod}`; if (!GEO.has(id)) GEO.set(id, SPECIES[k][1](v, FLAT.test(k) ? 0 : lod)); return GEO.get(id); }

// ── 공용 풀 ──
//   심기: add(종, 모양, x, y, z, ry, 크기 | [sx, sy, sz], 색). 그리기는 tick 이 카메라 거리로 나눈다. 그림자는 가까운 관목의 막힌 속만 드리운다
export function createPlants({ lite = false } = {}) {
  const root = new THREE.Group(); root.name = 'SM_PLANTS'; Object.assign(root.userData, { dynamic: true, noBatch: true, relaid: true, facNew: true, facKeep: true, rbKeep: true, noCull: true });
  const M = plantMaterials(), list = [], pools = new Map(), at = new THREE.Vector3(1e9, 0, 0), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(); let dirty = true, cap = null, lastCap = Infinity, still = 0, quality = lite ? 0 : 1, sink = [];
  const api = { root, list, M, WIND, pools, stats: {} };
  api.add = (k, v, x, y, z, ry = 0, s = 1, c = null) => { const S = Array.isArray(s) ? s : [s, s, s]; mx.compose(p3.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), s3.set(...S)); list.push({ k, v: v % SPECIES[k][0], x, z, m: Float32Array.from(mx.elements), c }); dirty = true; };
  api.setCap = fn => { cap = fn; dirty = true; }; api.setQuality = v => { if (v !== quality) { quality = v; dirty = true; } }; api.sink = L => { sink = L; dirty = true; };   // vegModels 의 옛 관목 자리를 받아 같이 그린다
  const pool = (id, n) => { let P = pools.get(id); if (P && P.cap >= n) return P; const [k, v, l] = id.split('_'), G = plantGeo(k, +v, +l), n2 = Math.max(4, n); if (P) P.ims.forEach(i => { root.remove(i); i.dispose(); });
    P = { cap: n2, ims: Object.keys(G).map(part => { const im = new THREE.InstancedMesh(G[part], M[part], n2); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n2 * 3).fill(1), 3); im.name = `SM_PLANT_${id}_${part}`; im.count = 0; im.visible = false; im.receiveShadow = true; im.castShadow = part === 'base' && l === '0' && /^(hbox|hpri|ball|azalea|rock)$/.test(k); im.userData.noDetail = im.userData.noBatch = im.userData.dynamic = im.userData.noMacro = true; root.add(im); return im; }) }; pools.set(id, P); return P; };
  // 심기를 마친 뒤 한 번: 모든 모양의 그릇을 미리 만든다 (놀이 중에 새 그릇 · 새 셰이더가 생기지 않게)
  api.ready = () => { const n = {}; for (const o of list) n[o.k + '_' + o.v] = (n[o.k + '_' + o.v] || 0) + 1; const far = {}; for (const id in n) { const [k, v] = id.split('_'), f = `${k}_${ONE.test(k) ? 0 : v}_1`; if (!lite || FLAT.test(k)) pool(id + '_0', n[id]); if (!FLAT.test(k)) far[f] = (far[f] || 0) + n[id]; } for (const f in far) pool(f, far[f]); return api; };
  const fill = cam => { const far0 = cap ? cap() : Infinity, by = new Map(), put = (k, v, m, c, x, z) => { const S = SPECIES[k], dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz, far = Math.min(far0, S[3] * (quality ? 1 : .55)); if (d2 > far * far || (!quality && TRIM.test(k))) return; const l = FLAT.test(k) ? 0 : quality && d2 < S[2] * S[2] ? 0 : 1, id = `${k}_${l && ONE.test(k) ? 0 : v}_${l}`; let a = by.get(id); if (!a) by.set(id, a = []); a.push(m, c); };
    for (const o of list) put(o.k, o.v, o.m, o.c, o.x, o.z); for (const o of sink) put(o.k, o.v, o.m, o.c, o.m[12], o.m[14]);
    for (const [id, a] of by) { const n = a.length / 2, P = pool(id, n); for (const im of P.ims) { const A = im.instanceMatrix.array, C = im.instanceColor.array; for (let i = 0; i < n; i++) { A.set(a[i * 2], i * 16); const c = a[i * 2 + 1]; C[i * 3] = c ? c[0] : 1; C[i * 3 + 1] = c ? c[1] : 1; C[i * 3 + 2] = c ? c[2] : 1; } im.count = n; im.visible = true; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); } }
    for (const [id, P] of pools) if (!by.has(id)) for (const im of P.ims) { im.count = 0; im.visible = false; } };
  // vegModels 의 옛 관목 자리(중정 · 필로티 화단 · 야외음악당)를 받는다: [이름, 월드 행렬 16] — 키를 맞춘다
  api.takeShrubs = L => { api.sink(L.map(([k, w]) => { const az = k === 'shrub_azalea', f = az ? 1.06 : 1.27, m = Float32Array.from(w); for (let i = 0; i < 12; i++) if (i % 4 < 3) m[i] *= f; const v = Math.abs(Math.round(w[12] * 7 + w[14] * 13)) % 3; return { k: az ? 'azalea' : 'ball', v, m, c: null }; })); };
  // o: { cam: 카메라 월드 자리, still: 움직임 줄이기 }
  api.tick = (dt, o) => { still += ((o.still ? 1 : 0) - still) * Math.min(1, dt * 2); WIND.uPW.value = quality ? 1 - still : 0; if (WIND.uPW.value > .001) WIND.uPT.value += dt * (1 - still * .7);
    const c = cap ? cap() : Infinity; if (c !== lastCap) { lastCap = c; dirty = true; } const dx = o.cam.x - at.x, dz = o.cam.z - at.z; if (!dirty && dx * dx + dz * dz < 2.2) return; at.copy(o.cam); dirty = false; fill(at); };
  return api;
}
