// 파고든 깊이: 진짜 삼각형이 서로 만나는 덩어리끼리만, 떼어 놓는 데 필요한 가장 짧은 거리를 잰다
import { THREE, ExtendedTriangle } from './env.mjs'; import { worldPts, axesOf, mtd, EPS } from './objects.mjs';
const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), bx = new THREE.Box3(), UP = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const compW = (p, k) => { const C = p.cw ||= new Map(); let r = C.get(k); if (!r) { const W = worldPts(p.info.comps[k], p.m), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < W.length; i++) { const a = i % 3; if (W[i] < b[a]) b[a] = W[i]; if (W[i] > b[a + 3]) b[a + 3] = W[i]; } C.set(k, r = { W, b }); } return r; };
const tw = new Float64Array(9), triPts = (p, t) => { const { P, T } = p.info, e = p.m.elements; for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3, x = P[i], y = P[i + 1], z = P[i + 2]; tw[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; tw[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; tw[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return tw; };
const nrm = W => { const a = W[3] - W[0], b = W[4] - W[1], c = W[5] - W[2], d = W[6] - W[0], e = W[7] - W[1], f = W[8] - W[2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = Math.hypot(x, y, z); return l > 1e-10 ? [x / l, y / l, z / l] : null; };
const T1 = new ExtendedTriangle(), T2 = new ExtendedTriangle(), load = (t, p, i, m) => { const { P, T } = p.info; [t.a, t.b, t.c].forEach((v, k) => { const q = T[i * 3 + k] * 3; v.set(P[q], P[q + 1], P[q + 2]); if (m) v.applyMatrix4(m); }); t.needsUpdate = true; };
export function pairDepth(A, B, eps = EPS) {   // → [{ d, dir, at, ca, cb, pa, pb }] 깊은 순
  const hits = [];
  for (const pa of A.parts) for (const pb of B.parts) {
    inv.copy(pa.m).invert(); rel.multiplyMatrices(inv, pb.m); bx.copy(pb.info.box).applyMatrix4(rel); if (!bx.intersectsBox(pa.info.box)) continue; const M = new Map(), nb = pb.info.comps.length; let n = 0;
    const ta = pa.info.tree, tb = pb.info.tree, ia = ta._indirectBuffer, ib = tb._indirectBuffer;
    ta.bvhcast(tb, rel, { intersectsRanges(o1, c1, o2, c2) { for (let u = o2; u < o2 + c2; u++) { const i2 = ib[u], kb = pb.info.comp[i2]; let got = false;
      for (let v = o1; v < o1 + c1; v++) { const i1 = ia[v], ka = pa.info.comp[i1], k = ka * nb + kb; let L = M.get(k);
        if (L === undefined) { const a = compW(pa, ka).b, b = compW(pb, kb).b; let ok = true; for (let q = 0; q < 3; q++) if (Math.min(a[q + 3] - b[q], b[q + 3] - a[q]) <= eps) ok = false; M.set(k, L = ok ? { pa, pb, ka, kb, n: 0, ta: new Set(), tb: new Set() } : null); if (L) hits.push(L); }
        if (!L || L.n > 400) continue; if (!got) { got = true; load(T2, pb, i2, rel); } load(T1, pa, i1, null); if (!T1.intersectsTriangle(T2)) continue;
        L.n++; if (L.ta.size < 80) L.ta.add(i1); if (L.tb.size < 80) L.tb.add(i2); if (++n > 20000) return true; } } return false; } });
  }
  const out = [];
  for (const h of hits) { if (!h.n) continue; const ca = h.pa.info.comps[h.ka], cb = h.pb.info.comps[h.kb], WA = compW(h.pa, h.ka).W, WB = compW(h.pb, h.kb).W, axA = axesOf(h.pa.m), axB = axesOf(h.pb.m);
    let [d, dir] = mtd(WA, WB, [...UP, ...axA, ...axB], eps); if (d <= eps) continue; let at = null;
    // 만난 면 하나하나가 상대 속으로 얼마나 들어갔나 — 벽에 딱 붙은 물건 · 모서리만 스친 것은 여기서 걸러진다
    for (const [p, ts, W, ax] of [[h.pb, h.tb, WA, axA], [h.pa, h.ta, WB, axB]]) { let best = 0, bd = null, bt = -1; for (const t of ts) { const q = triPts(p, t), n = nrm(q); if (!n) continue; const [m, dd] = mtd(W, q, [n, ...UP, ...ax], best); if (m > best) { best = m; bd = dd; bt = t; } } if (best < d) { d = best; dir = bd; } if (!at && bt >= 0) { const q = triPts(h.pa, h.ta.values().next().value); at = [(q[0] + q[3] + q[6]) / 3, (q[1] + q[4] + q[7]) / 3, (q[2] + q[5] + q[8]) / 3]; } if (d <= eps) break; }
    if (d <= eps) continue; out.push({ d, dir, at, ca, cb, pa: h.pa, pb: h.pb }); }
  return out.sort((a, b) => b.d - a.d);
}
export const dropW = o => { for (const p of o.parts) p.cw = null; };
// 물건 상자 찾기: 1.5m 칸 (큰 것은 따로)
export function broad(objs, cell = 1.5) { const M = new Map(), big = [], K = (x, y, z) => x + 4000 + (z + 4000) * 8192 + (y + 60) * 67108864; const f = v => Math.floor(v / cell);
  objs.forEach((o, i) => { const { min: a, max: b } = o.box, n = (f(b.x) - f(a.x) + 1) * (f(b.y) - f(a.y) + 1) * (f(b.z) - f(a.z) + 1); if (!(n < 200)) { big.push(i); return; } for (let x = f(a.x); x <= f(b.x); x++) for (let y = f(a.y); y <= f(b.y); y++) for (let z = f(a.z); z <= f(b.z); z++) { const k = K(x, y, z); (M.get(k) || M.set(k, []).get(k)).push(i); } });
  return (box, fn) => { const S = new Set(), { min: a, max: b } = box; for (let x = f(a.x); x <= f(b.x); x++) for (let y = f(a.y); y <= f(b.y); y++) for (let z = f(a.z); z <= f(b.z); z++) { const L = M.get(K(x, y, z)); if (L) for (const i of L) S.add(i); } for (const i of big) if (objs[i].box.intersectsBox(box)) S.add(i); for (const i of S) if (objs[i].box.intersectsBox(box)) fn(i); }; }
