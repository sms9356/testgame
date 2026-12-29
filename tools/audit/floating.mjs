// 뜬 물건: ① 아무것에도 2cm 안에서 닿지 않은 무리 ② 같은 모델은 다 바닥에 섰는데 혼자 2cm 넘게 뜬 것
import { THREE } from './env.mjs'; import { worldPts, axesOf, mtd } from './objects.mjs'; import { firstHit } from './zfight.mjs';
const UP = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// 매듭(node) = 물건 하나, 합친 · 낱개 메시는 조각(덩어리)마다 하나
export function nodesOf(objs) { const N = []; objs.forEach((o, oi) => { if (o.kind === 'model' || o.kind === 'inst') { N.push({ oi, L: o.parts.flatMap((p, pi) => p.info.comps.map((c, ci) => [pi, ci])), box: o.box }); return; }
  o.parts.forEach((p, pi) => { const by = new Map(); p.info.comps.forEach((c, ci) => { const k = c.part >= 0 ? c.part : 'c' + ci; (by.get(k) || by.set(k, []).get(k)).push([pi, ci]); }); for (const L of by.values()) { const b = new THREE.Box3(); for (const [, ci] of L) { const q = p.info.comps[ci].box; b.union(new THREE.Box3(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Vector3(q[3], q[4], q[5])).applyMatrix4(p.m)); } N.push({ oi, L, box: b }); } }); }); return N; }
const q9 = new Float64Array(9), qb = new THREE.Box3(), inv = new THREE.Matrix4();
export function touching(objs, A, B, tol = .02) {
  const oa = objs[A.oi], ob = objs[B.oi], bb = B.box;
  for (const [pi, ci] of A.L) { const p = oa.parts[pi], c = p.info.comps[ci], W = worldPts(c, p.m), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < W.length; i++) { const a = i % 3; if (W[i] < b[a]) b[a] = W[i]; if (W[i] > b[a + 3]) b[a + 3] = W[i]; }
    if (b[0] - tol > bb.max.x || b[1] - tol > bb.max.y || b[2] - tol > bb.max.z || b[3] + tol < bb.min.x || b[4] + tol < bb.min.y || b[5] + tol < bb.min.z) continue; const ax = axesOf(p.m);
    for (const [pj, cj] of B.L) { const r = ob.parts[pj], d = r.info.comps[cj], e = r.m.elements, { P, T } = r.info; let hit = false;
      const tri = t => { for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3, x = P[i], y = P[i + 1], z = P[i + 2]; q9[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; q9[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q9[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
        for (let a = 0; a < 3; a++) { const u = q9[a], v = q9[a + 3], w = q9[a + 6]; if (Math.min(u, v, w) > b[a + 3] + tol || Math.max(u, v, w) < b[a] - tol) return false; }
        const A1 = q9[3] - q9[0], B1 = q9[4] - q9[1], C1 = q9[5] - q9[2], D1 = q9[6] - q9[0], E1 = q9[7] - q9[1], F1 = q9[8] - q9[2], nx = B1 * F1 - C1 * E1, ny = C1 * D1 - A1 * F1, nz = A1 * E1 - B1 * D1, l = Math.hypot(nx, ny, nz) || 1; return mtd(W, q9, [[nx / l, ny / l, nz / l], ...ax, ...UP], -tol)[0] >= -tol; };
      if (d.tris.length <= 400) { for (const t of d.tris) if (tri(t)) return true; continue; }
      inv.copy(r.m).invert(); qb.min.set(b[0] - tol, b[1] - tol, b[2] - tol); qb.max.set(b[3] + tol, b[4] + tol, b[5] + tol); qb.applyMatrix4(inv); const ib = r.info.tree._indirectBuffer, bx = qb.clone();
      r.info.tree.shapecast({ intersectsBounds: x => x.intersectsBox(bx), intersectsRange: (o, n) => { for (let i = o; i < o + n; i++) { const t = ib[i]; if (r.info.comp[t] === cj && tri(t)) { hit = true; return true; } } return false; } }); if (hit) return true; } }
  return false; }
export function floatClusters(objs, broad) {
  const N = nodesOf(objs), find = broad(N), par = Int32Array.from(N, (_, i) => i), root = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, bx = new THREE.Box3();
  const ord = N.map((_, i) => i); for (const i of ord) { bx.copy(N[i].box).expandByScalar(.02); const c = []; find(bx, j => { if (j !== i) c.push(j); }); for (const j of c) { const a = root(i), b = root(j); if (a === b) continue; const small = N[i].L.length <= N[j].L.length ? [N[i], N[j]] : [N[j], N[i]]; if (touching(objs, small[0], small[1])) par[a] = b; } }
  const by = new Map(); ord.forEach(i => { const r = root(i); (by.get(r) || by.set(r, []).get(r)).push(i); }); const G = [...by.values()].sort((a, b) => b.length - a.length);
  return { nodes: N, main: G[0].length, list: G.slice(1).map(L => { const b = new THREE.Box3(); L.forEach(i => b.union(N[i].box)); return { L, box: b, objs: [...new Set(L.map(i => N[i].oi))] }; }) }; }
// 모델의 밑: 가장 낮은 덩어리 점 여러 개에서 아래로 쏘아 가장 가까운 받침까지
export function gaps(objs, find) { const out = []; objs.forEach((o, i) => { if (o.kind !== 'model') return; const y = o.box.min.y, P = []; for (const p of o.parts) for (const c of p.info.comps) { const W = worldPts(c, p.m); for (let k = 0; k < W.length; k += 3) if (W[k + 1] < y + .015) P.push([W[k], W[k + 1], W[k + 2]]); }
    const st = Math.max(1, Math.floor(P.length / 10)); let g = 3; const c = [0, 0, 0]; for (let k = 0; k < P.length; k += st) { const q = P[k], cx = (o.box.min.x + o.box.max.x) / 2, cz = (o.box.min.z + o.box.max.z) / 2, h = firstHit(objs, find, [q[0] + (cx - q[0]) * .06, q[1] + .03, q[2] + (cz - q[2]) * .06], [0, -1, 0], 3, j => j === i); if (h) g = Math.min(g, h.d - .03); } out.push({ i, g }); }); return out; }
