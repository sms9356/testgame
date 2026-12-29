// 파고든 깊이: 진짜 삼각형이 서로 만나는 덩어리끼리만, 떼어 놓는 데 필요한 가장 짧은 거리를 잰다
//   ① 덩어리 상자가 2cm 넘게 겹치고 ② 볼록 껍질도 겹치고 ③ 겹친 자리의 삼각형이 정말 만날 때만 센다 — 바닥에 선 의자 · 벽에 붙은 시계는 ①에서 끝난다
import { THREE, ExtendedTriangle } from './env.mjs'; import { worldPts, axesOf, mtd, EPS } from './objects.mjs';
const UP = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], inv = new THREE.Matrix4(), qb = new THREE.Box3();
// 덩어리 월드 상자 (부품 인스턴스마다 한 번)
export const boxesOf = p => { if (p.cb) return p.cb; const C = p.info.comps, R = new Float32Array(C.length * 6), e = p.m.elements; C.forEach((c, i) => { const q = c.box, cx = (q[0] + q[3]) / 2, cy = (q[1] + q[4]) / 2, cz = (q[2] + q[5]) / 2, hx = (q[3] - q[0]) / 2, hy = (q[4] - q[1]) / 2, hz = (q[5] - q[2]) / 2; for (let k = 0; k < 3; k++) { const m = e[k] * cx + e[k + 4] * cy + e[k + 8] * cz + e[k + 12], h = Math.abs(e[k]) * hx + Math.abs(e[k + 4]) * hy + Math.abs(e[k + 8]) * hz; R[i * 6 + k] = m - h; R[i * 6 + 3 + k] = m + h; } }); return p.cb = R; };
const near = (p, L, x) => { const R = boxesOf(p), o = []; for (const c of L || p.info.comps.keys()) { const k = c * 6; if (R[k] < x[3] && R[k + 3] > x[0] && R[k + 1] < x[4] && R[k + 4] > x[1] && R[k + 2] < x[5] && R[k + 5] > x[2]) o.push(c); } return o; };
// 상자 b 안을 지나는 삼각형들 (월드 좌표 9개씩)
function trisIn(p, ci, b, max = 1500) { const c = p.info.comps[ci], out = [], w = new Float64Array(9); const { P, T } = p.info, e = p.m.elements; const test = t => { const i = T[t * 3] * 3, j = T[t * 3 + 1] * 3, k = T[t * 3 + 2] * 3; for (let a = 0; a < 3; a++) { const e0 = e[a], e1 = e[a + 4], e2 = e[a + 8], e3 = e[a + 12], u = e0 * P[i] + e1 * P[i + 1] + e2 * P[i + 2] + e3, v = e0 * P[j] + e1 * P[j + 1] + e2 * P[j + 2] + e3, q = e0 * P[k] + e1 * P[k + 1] + e2 * P[k + 2] + e3; if ((u > b[a + 3] && v > b[a + 3] && q > b[a + 3]) || (u < b[a] && v < b[a] && q < b[a])) return; w[a] = u; w[a + 3] = v; w[a + 6] = q; } out.push(w.slice()); };
  inv.copy(p.m).invert(); qb.min.set(b[0], b[1], b[2]); qb.max.set(b[3], b[4], b[5]); qb.applyMatrix4(inv);
  if (c.tris.length <= 600) { const { x: x1, y: y1, z: z1 } = qb.min, { x: x2, y: y2, z: z2 } = qb.max; for (const t of c.tris) { const i = T[t * 3] * 3, j = T[t * 3 + 1] * 3, k = T[t * 3 + 2] * 3;   // 물건 제 좌표에서 먼저 거른다
    if ((P[i] < x1 && P[j] < x1 && P[k] < x1) || (P[i] > x2 && P[j] > x2 && P[k] > x2) || (P[i + 1] < y1 && P[j + 1] < y1 && P[k + 1] < y1) || (P[i + 1] > y2 && P[j + 1] > y2 && P[k + 1] > y2) || (P[i + 2] < z1 && P[j + 2] < z1 && P[k + 2] < z1) || (P[i + 2] > z2 && P[j + 2] > z2 && P[k + 2] > z2)) continue; test(t); } return out; }
  const x = qb.clone(), ib = p.info.tree._indirectBuffer; p.info.tree.shapecast({ intersectsBounds: q => q.intersectsBox(x), intersectsRange: (o, n) => { for (let i = o; i < o + n; i++) if (p.info.comp[ib[i]] === ci) test(ib[i]); return out.length > max; } }); return out; }
const nrm = W => { const a = W[3] - W[0], b = W[4] - W[1], c = W[5] - W[2], d = W[6] - W[0], e = W[7] - W[1], f = W[8] - W[2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = Math.hypot(x, y, z); return l > 1e-10 ? [x / l, y / l, z / l] : null; };
const T1 = new ExtendedTriangle(), T2 = new ExtendedTriangle(), setT = (t, w) => { t.a.set(w[0], w[1], w[2]); t.b.set(w[3], w[4], w[5]); t.c.set(w[6], w[7], w[8]); t.needsUpdate = true; };
const apart = (a, b) => { for (let k = 0; k < 3; k++) if (Math.min(a[k], a[k + 3], a[k + 6]) > Math.max(b[k], b[k + 3], b[k + 6]) || Math.min(b[k], b[k + 3], b[k + 6]) > Math.max(a[k], a[k + 3], a[k + 6])) return true; return false; };
const hull = (p, c) => { const C = p.cw ||= new Map(); let W = C.get(c); if (!W) C.set(c, W = worldPts(p.info.comps[c], p.m)); return W; };
export const dropW = o => { for (const p of o.parts) { p.cw = null; } };
// A · B = { parts, box, L? } — L 이 있으면 그 덩어리만 [[부품, 덩어리] …]
export function pairDepth(A, B, eps = EPS) {   // → [{ d, dir, at, ca, cb, pa, pb }] 깊은 순
  const o = []; for (let k = 0; k < 3; k++) { const x = 'xyz'[k], lo = Math.max(A.box.min[x], B.box.min[x]), hi = Math.min(A.box.max[x], B.box.max[x]); if (Math.min(A.box.max[x] - B.box.min[x], B.box.max[x] - A.box.min[x]) <= eps) return []; o[k] = lo; o[k + 3] = hi; } const out = [];
  for (const pa of A.parts) { const LA = near(pa, null, o); if (!LA.length) continue; const ra = boxesOf(pa), axA = axesOf(pa.m);
    for (const pb of B.parts) { const LB = near(pb, B.L && B.L.get ? B.L.get(pb) : null, o); if (!LB.length) continue; const rb = boxesOf(pb), axB = axesOf(pb.m), dirs = [...UP, ...axA, ...axB];
      for (const ka of LA) for (const kb of LB) { const x = []; let ok = true; for (let q = 0; q < 3 && ok; q++) { const a1 = ra[ka * 6 + q], a2 = ra[ka * 6 + 3 + q], b1 = rb[kb * 6 + q], b2 = rb[kb * 6 + 3 + q]; if (Math.min(a2 - b1, b2 - a1) <= eps) ok = false; x[q] = Math.max(a1, b1) - 1e-4; x[q + 3] = Math.min(a2, b2) + 1e-4; } if (!ok) continue;
        const WA = hull(pa, ka), WB = hull(pb, kb); let [d, dir] = mtd(WA, WB, dirs, eps); if (d <= eps) continue;
        const ta = trisIn(pa, ka, x), tb = ta.length ? trisIn(pb, kb, x) : []; if (!tb.length) continue; const ha = new Set(), hb = new Set(); let n = 0;
        for (let i = 0; i < ta.length && n < 400; i++) { let set = false; for (let j = 0; j < tb.length; j++) { if (apart(ta[i], tb[j]) || (ha.has(i) && hb.has(j))) continue; if (!set) { setT(T1, ta[i]); set = true; } setT(T2, tb[j]); if (T1.intersectsTriangle(T2)) { n++; ha.add(i); hb.add(j); } } } if (!n) continue;
        // 만난 면 하나하나가 상대 속으로 얼마나 들어갔나 — 벽에 딱 붙은 물건 · 모서리만 스친 것은 여기서 걸러진다
        for (const [S, L, W, ax] of [[hb, tb, WA, axA], [ha, ta, WB, axB]]) { let best = 0, bd = null; for (const t of S) { const q = L[t], m = nrm(q); if (!m) continue; const [v, dd] = mtd(W, q, [m, ...UP, ...ax], best); if (v > best) { best = v; bd = dd; } } if (best < d) { d = best; dir = bd; } if (d <= eps) break; }
        if (d <= eps) continue; const q = ta[ha.values().next().value]; out.push({ d, dir, at: [(q[0] + q[3] + q[6]) / 3, (q[1] + q[4] + q[7]) / 3, (q[2] + q[5] + q[8]) / 3], ca: pa.info.comps[ka], cb: pb.info.comps[kb], pa, pb }); } } }
  return out.sort((a, b) => b.d - a.d);
}
// 물건 상자 찾기: 1.5m 칸 (큰 것은 따로)
export function broad(objs, cell = 1.5) { const M = new Map(), big = [], K = (x, y, z) => x + 4000 + (z + 4000) * 8192 + (y + 60) * 67108864, f = v => Math.floor(v / cell), stamp = new Int32Array(objs.length); let tick = 0;
  objs.forEach((o, i) => { const { min: a, max: b } = o.box, n = (f(b.x) - f(a.x) + 1) * (f(b.y) - f(a.y) + 1) * (f(b.z) - f(a.z) + 1); if (!(n < 200)) { big.push(i); return; } for (let x = f(a.x); x <= f(b.x); x++) for (let y = f(a.y); y <= f(b.y); y++) for (let z = f(a.z); z <= f(b.z); z++) { const k = K(x, y, z); (M.get(k) || M.set(k, []).get(k)).push(i); } });
  return (box, fn) => { const { min: a, max: b } = box, S = []; tick++; for (let x = f(a.x); x <= f(b.x); x++) for (let y = f(a.y); y <= f(b.y); y++) for (let z = f(a.z); z <= f(b.z); z++) { const L = M.get(K(x, y, z)); if (L) for (const i of L) if (stamp[i] !== tick) { stamp[i] = tick; if (objs[i].box.intersectsBox(box)) S.push(i); } } for (const i of big) if (objs[i].box.intersectsBox(box)) S.push(i); S.forEach(fn); }; }
