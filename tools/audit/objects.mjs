// 장면 → 물건 목록: 인스턴스 하나 · 합친 메시의 조각 하나 · 낱개 메시 하나를 각각 물건으로 본다
//   덩어리(comp): 꼭짓점이 이어진 삼각형 묶음 (의자 다리 하나 · 상판 하나 …) — 깊이는 덩어리끼리 잰다
import { THREE, MeshBVH } from './env.mjs';
const V3 = THREE.Vector3, _v = new V3();
export const EPS = .0205;   // 2cm (소수점 어림까지)
// 볼록 껍질 대신: 여러 방향의 끝점만 모은다 (깊이를 재는 데 충분하다)
const DIRS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { const l = Math.hypot(x, y, z); DIRS.push([x / l, y / l, z / l]); }
const gcache = new Map();
export function geomInfo(g) {   // 지오메트리마다 한 번: 삼각형 색인 · 덩어리 · BVH
  let r = gcache.get(g); if (r) return r;
  const pos = g.attributes.position, idx = g.index, start = g.drawRange.start || 0, nI = Math.min(idx ? idx.count : pos.count, start + g.drawRange.count) - start, nT = Math.floor(nI / 3), at = i => (idx ? idx.getX(start + i) : start + i);
  const own = pos.isBufferAttribute && pos.array instanceof Float32Array && pos.itemSize === 3 && !pos.isInterleavedBufferAttribute, P = own ? pos.array : new Float32Array(pos.count * 3); if (!own) for (let i = 0; i < pos.count; i++) { P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i); }
  const same = idx && idx.array instanceof Uint32Array && !start, T = same ? idx.array.subarray(0, nT * 3) : new Uint32Array(nT * 3); if (!same) for (let i = 0; i < nT * 3; i++) T[i] = at(i);
  const parts = g.userData.parts, comp = new Int32Array(nT).fill(-1), comps = [];
  const addComp = (tris, src, part) => { const id = comps.length; for (const t of tris) comp[t] = id; const best = new Float64Array(DIRS.length).fill(-Infinity), bi = new Int32Array(DIRS.length); let x1 = 1e9, y1 = 1e9, z1 = 1e9, x2 = -1e9, y2 = -1e9, z2 = -1e9;
    for (const t of tris) for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3, x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; if (z < z1) z1 = z; if (z > z2) z2 = z;
      if (tris.length > 12) for (let d = 0; d < DIRS.length; d++) { const D = DIRS[d], q = x * D[0] + y * D[1] + z * D[2]; if (q > best[d]) { best[d] = q; bi[d] = i; } } }
    const S = new Set(); if (tris.length > 12) bi.forEach(i => S.add(i)); else { const seen = new Set(); for (const t of tris) for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3, h = P[i] + ',' + P[i + 1] + ',' + P[i + 2]; if (!seen.has(h)) { seen.add(h); S.add(i); } } }
    const pts = new Float32Array(S.size * 3); let q = 0; S.forEach(i => { pts[q++] = P[i]; pts[q++] = P[i + 1]; pts[q++] = P[i + 2]; }); comps.push({ id, pts, box: [x1, y1, z1, x2, y2, z2], tris: Uint32Array.from(tris), src, part }); };
  const split = (from, n, src, part) => { if (n <= 12) { const L = []; for (let t = from; t < from + n; t++) L.push(t); addComp(L, src, part); return; }
    const HN = 1 << Math.ceil(Math.log2(n * 3 + 8) + 1), tab = new Int32Array(HN).fill(-1), par = new Int32Array(n * 3), vi = new Int32Array(n * 3), q = new Int32Array(n * 9), find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }; let nv = 0;
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const i = T[(from + t) * 3 + k] * 3, x = Math.round(P[i] * 5000), y = Math.round(P[i + 1] * 5000), z = Math.round(P[i + 2] * 5000); let h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (HN - 1), v;
      while ((v = tab[h]) >= 0 && (q[v * 3] !== x || q[v * 3 + 1] !== y || q[v * 3 + 2] !== z)) h = (h + 1) & (HN - 1); if (v < 0) { v = tab[h] = nv++; q[v * 3] = x; q[v * 3 + 1] = y; q[v * 3 + 2] = z; par[v] = v; } vi[t * 3 + k] = v; }
    for (let t = 0; t < n; t++) { const a = find(vi[t * 3]), b = find(vi[t * 3 + 1]); if (a !== b) par[a] = b; const c = find(vi[t * 3 + 2]), d = find(vi[t * 3 + 1]); if (c !== d) par[c] = d; }
    const by = new Map(); for (let t = 0; t < n; t++) { const a = find(vi[t * 3]); (by.get(a) || by.set(a, []).get(a)).push(from + t); }
    for (const L of by.values()) addComp(L, src, part); };
  if (parts && !g.userData.noParts) parts.forEach(([s, n, src], i) => { if (s / 3 < nT) split(s / 3 | 0, Math.min(n / 3 | 0, nT - (s / 3 | 0)), src, i); }); else split(0, nT, g.userData.src || '', -1);
  const bg = new THREE.BufferGeometry(); bg.__seen = 1; /* 메모리 비우기(slim)에서 뺀다 */ bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setIndex(new THREE.BufferAttribute(T, 1)); bg.computeBoundingBox();
  r = { P, T, nT, comp, comps, geo: bg, box: bg.boundingBox, bvh: null, get tree() { return this.bvh ||= new MeshBVH(bg, { indirect: true, maxLeafTris: 8 }); } };
  gcache.set(g, r); return r;
}
export const clearGeom = () => gcache.clear();
const mname = m => m && (m.name || m.userData?.key || '') || '';
// 장면에서 보이는 메시를 모아 물건으로: { name, kind: 'model' | 'merged' | 'mesh', parts: [{ info, m (월드 행렬) }], box, asm }
export function collect(S, { skip = () => false } = {}) {
  const { scene } = S; scene.updateMatrixWorld(true); const out = [], groups = new Map(), batch = new Map();
  scene.traverseVisible(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isSprite || !o.geometry?.attributes?.position || skip(o)) return; for (let a = o; a; a = a.parent) if (a.isCamera || a.userData.noAudit) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat || mat.visible === false || mat.blending === THREE.AdditiveBlending || mat.colorWrite === false) return;
    const info = geomInfo(o.geometry); if (!info.nT) return; let root = o; const path = []; while (root.parent && root.parent !== scene) { path.unshift(root.name || root.type); root = root.parent; } path.unshift(root.name || root.type);
    if (o.isInstancedMesh) {
      const model = /^(RBM_|model:)/.test(o.name); let bat = ''; if (model) { const bk = o.parent.uuid + o.name + '|' + o.userData.rbFloor, b = batch.get(bk) || { n: 0, c: 0, g: new Set() }; if (b.c !== o.count || b.g.has(o.geometry.uuid)) { b.n++; b.c = o.count; b.g = new Set(); } b.g.add(o.geometry.uuid); batch.set(bk, b); bat = bk + '|' + b.n; }   // 같은 모델이라도 층 · 놓은 묶음이 다르면 다른 물건
      const nm = o.name || mname(mat) || o.parent?.name || 'inst';
      for (let i = 0; i < o.count; i++) { const im = new THREE.Matrix4(); o.getMatrixAt(i, im); const e = im.elements, d = Math.abs(im.determinant()); if (!(d > 1e-12)) continue; const m = im.premultiply(o.matrixWorld);
        const key = model ? bat + '#' + i : null; let ob = key && groups.get(key); if (!ob) { ob = { name: nm.replace(/^RBM_/, ''), kind: model ? 'model' : 'inst', parts: [], i, mesh: o, asm: null, path }; out.push(ob); if (key) groups.set(key, ob); } ob.parts.push({ info, m, mat, o }); }
      return; }
    const merged = !!o.geometry.userData.parts && o.geometry.userData.parts.length > 1;
    out.push({ name: o.name || mname(mat) || o.parent?.name || '', kind: merged ? 'merged' : 'mesh', parts: [{ info, m: o.matrixWorld.clone(), mat, o }], mesh: o, asm: o.parent, path });
  });
  for (const ob of out) { const b = ob.box = new THREE.Box3(); for (const p of ob.parts) { const q = p.info.box.clone().applyMatrix4(p.m); b.union(q); } }
  return out;
}
const pt = (a, i, e, o) => { const x = a[i], y = a[i + 1], z = a[i + 2]; o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
export function worldPts(comp, m) { const P = comp.pts, W = new Float64Array(P.length), t = [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { pt(P, i, m.elements, t); W[i] = t[0]; W[i + 1] = t[1]; W[i + 2] = t[2]; } return W; }
export const axesOf = m => { const e = m.elements, L = []; for (let k = 0; k < 3; k++) { const l = Math.hypot(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]) || 1; L.push([e[k * 4] / l, e[k * 4 + 1] / l, e[k * 4 + 2] / l]); } return L; };
const span = (W, d) => { let a = Infinity, b = -Infinity; for (let i = 0; i < W.length; i += 3) { const q = W[i] * d[0] + W[i + 1] * d[1] + W[i + 2] * d[2]; if (q < a) a = q; if (q > b) b = q; } return [a, b]; };
// 두 덩어리를 떼어 놓는 데 필요한 가장 짧은 거리 (여러 방향 가운데 최소) — 음수면 떨어져 있는 거리
export function mtd(WA, WB, dirs, cut = -Infinity) { let best = Infinity, bd = null; for (const d of dirs) { const a = span(WA, d), b = span(WB, d), q = Math.min(a[1] - b[0], b[1] - a[0]); if (q < best) { best = q; bd = d; if (best < cut) return [best, bd]; } } return [best, bd]; }
