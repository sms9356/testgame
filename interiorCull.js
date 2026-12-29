// 성능 6차: 건물 안 · 층 가시성 컬링 (interiorCull) — ?nopass6 로 끈다
//   측정(v533, 보통 · GTX 1650 Max-Q): 본관 복도 · 매점에서 한 프레임 130만~150만 삼각형, 프레임 시간의 90%가 renderer.render.
//   실내에 있어도 바깥 캠퍼스 · 같은 건물의 다른 층(병합 메시가 건물 하나에 한 덩어리) · 다른 층 가구 인스턴스를 거의 다 그렸다.
//   건물 안이면 그릴 때만(레이어 게이트 — lateBatch 와 같은 GatedLayers) 다음을 뺀다. 레이캐스트 · 충돌 · 게임 로직은 그대로.
//     · 같은 건물의 다른 층 실내 조각 (계단실 안이면 위아래 한 층은 연다)
//     · 다른 건물의 실내 (바깥 출입구 · 구름다리 근처에 있으면 연다)
//     · 공개 반경(기본 26m) 밖의 바깥 칸 — 바깥 출입문(같은 층)에 다가갈수록 반경을 넓혀 문을 나서기 전에 바깥이 다 그려져 있게
//   늘 그리는 것(창밖이 비지 않게): 하늘 · 안개를 안 받는 재질 · 넓고 낮은 판(땅 · 길 · 운동장) · 지금 건물의 외벽 쪽 조각 · 반경 안 다른 건물 외벽.
//   층 판정 · 건물 안팎 판정은 히스테리시스(문턱 0.35m · 층 경계 0.3m)로 문턱에서 깜빡이지 않게 한다.
import { makeGatedLayersClass, renderDepth } from './lateBatch.js?v=573';

export const P6C = { R_IN: 26, R_OPEN: 140, R_DOOR: 9, NEAR_IN: 14, EDGE: 1.0, CELL: 16, FLAT_H: 1.5, FLAT_W: 36, Y_HYS: .3, BOX_HYS: .35, TOL: .004, INSET: .45, STAIR_PAD: 1.5, MOVE: .5 };

// ── 순수 함수 (테스트)
// 병합 전 조각 목록을 층별로: [{ st, ext, list }] — st -1 = 나머지(층 경계면에 닿거나 · 여러 층에 걸친 것: 슬래브 · 벽 · 기둥 · 계단)
//   ext: 외벽 쪽(실내 상자 밖 — 창틀 · 외벽 마감 · 외벽에 붙은 것). 건물 안 다른 층에서는 빼고, 밖에서는 거리와 상관없이 그린다
//   b: { FH, n, x0, x1, z0, z1 } — 건물 로컬 좌표의 실내 상자 (외벽에서 inset 만큼 안쪽)
export function splitStoreys(list, b, tol = P6C.TOL) {
  const by = new Map(), q = { base: 0, fh: b.FH, n: b.n, ix0: b.x0, ix1: b.x1, iz0: b.z0, iz1: b.z1 };
  for (const g of list) {
    if (!g.boundingBox) g.computeBoundingBox();
    const st = storeyOf(g.boundingBox, q, tol, true), ext = st >= 0 && storeyOf(g.boundingBox, q, tol) < 0, k = st < 0 ? '-1' : st + (ext ? 'e' : '');
    let e = by.get(k); if (!e) by.set(k, e = { st, ext, list: [] }); e.list.push(g);
  }
  return [...by.values()].sort((a, c) => a.st - c.st || a.ext - c.ext);
}
// 상자가 한 층 안(경계면에서 tol 넘게 떨어져)에만 있고 실내 상자 안이면 그 층, 아니면 -1
//   anyXZ: 실내 상자 밖(외벽 쪽)이어도 층만 본다
export function storeyOf(bb, q, tol = P6C.TOL, anyXZ = false) {
  if (!(q.n > 0)) return -1;
  if (!anyXZ && (bb.min.x < q.ix0 || bb.max.x > q.ix1 || bb.min.z < q.iz0 || bb.max.z > q.iz1)) return -1;
  const k = Math.floor((bb.min.y - q.base) / q.fh);
  if (k < 0 || k >= q.n) return -1;
  return bb.min.y >= q.base + k * q.fh + tol && bb.max.y <= q.base + (k + 1) * q.fh - tol ? k : -1;
}
// 물체 하나(월드 상자)의 자리: in(건물 실내 · 층) / shell(그 건물 외벽 쪽) / flat(넓고 낮은 판) / out(바깥)
export function classifyBox(B, bb, T = P6C) {
  const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), h = bb.max.y - bb.min.y;
  for (let i = 0; i < B.length; i++) {
    const q = B[i];
    if (bb.min.x >= q.ix0 && bb.max.x <= q.ix1 && bb.min.z >= q.iz0 && bb.max.z <= q.iz1 && bb.min.y >= q.y0 && bb.max.y <= q.y1) return { k: 'in', bi: i, st: storeyOf(bb, q, T.TOL) };
  }
  if (h < T.FLAT_H && w > T.FLAT_W) return { k: 'flat' };
  for (let i = 0; i < B.length; i++) {
    const q = B[i];
    if (w < 80 && bb.max.x > q.x0 - .5 && bb.min.x < q.x1 + .5 && bb.max.z > q.z0 - .5 && bb.min.z < q.z1 + .5 && bb.min.y < q.y1 + 2 && bb.max.y > q.y0) return { k: 'shell', bi: i };
  }
  return { k: 'out' };
}
// 떨어진 공간(예전 층: 지하 −30 · 체육관 60 · 수영장 100 · 식당 140 …)은 높이 띠로 나눈다 — 다른 띠에 있는 것은 그리지 않는다
//   Y: 띠 기준 높이(오름차순, 땅 = 0 포함) · 경계는 위 띠 기준 −8m
export function bandOf(Y, y) { let b = 0; for (let i = 0; i < Y.length; i++) if (y >= Y[i] - 8) b = i; return b; }
export function bandList(floors) { const s = new Set([0]); for (const F of floors || []) if (F && typeof F.y0 === 'number' && Math.abs(F.y0) >= 25) s.add(F.y0); return [...s].sort((a, b) => a - b); }
// 수평 거리: 점 → 상자(x0..x1, z0..z1)
export const hdist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
// 카메라 자리 → 구역 { bi, st, stair, rev(바깥 공개 반경), open(출입구 · 외벽 근처) } — prev 로 히스테리시스
export function zoneOf(B, x, y, z, prev, T = P6C) {
  let bi = -1, lift = false;
  for (let i = 0; i < B.length; i++) {
    const q = B[i], m = prev && prev.bi === i ? T.BOX_HYS : -T.BOX_HYS;   // 들어갈 땐 문턱을 0.35m 넘어야, 나갈 땐 0.35m 더 나가야 바뀐다
    if (x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m && y > q.y0 - .5 && y < q.y1 + 1.5) { bi = i; break; }
    if (q.lift && x > q.lift.x0 && x < q.lift.x1 && z > q.lift.z0 && z < q.lift.z1 && y > q.y0 - .5 && y < q.y1 + 1.5) { bi = i; lift = true; break; }   // 엘리베이터 칸은 외벽 바깥 승강로에 있지만 그 건물 안이다 (밖으로 치면 다른 층 실내가 한꺼번에 켜진다)
  }
  if (bi < 0) return { bi: -1, st: -1, stair: false, rev: Infinity, open: true };
  const q = B[bi]; let st = -1;
  if (q.n > 0) {
    const f = (y - q.base) / q.fh; st = Math.max(0, Math.min(q.n - 1, Math.floor(f)));
    if (prev && prev.bi === bi && prev.st >= 0 && prev.st !== st && Math.abs(f - Math.round(f)) * q.fh < T.Y_HYS) st = prev.st;
  }
  const stair = q.stairs.some(s => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1);
  const fy = q.n > 0 ? q.base + st * q.fh : q.base;
  let dDoor = Infinity; for (const d of q.doors) if (Math.abs(d.y - fy) < 1.2) dDoor = Math.min(dDoor, Math.hypot(d.x - x, d.z - z));
  const dEdge = lift ? 4 : Math.min(x - q.x0, q.x1 - x, z - q.z0, q.z1 - z);
  let rev = T.R_IN;
  if (dDoor < T.R_DOOR) rev = Math.max(rev, T.R_IN + (T.R_OPEN - T.R_IN) * (1 - dDoor / T.R_DOOR));
  if (!q.doors.length && dEdge < 4) rev = Math.max(rev, T.R_IN + (T.R_OPEN - T.R_IN) * (1 - Math.max(0, dEdge) / 4));   // 문 정보가 없는 시설: 외벽에 가까울수록
  if (dEdge < T.EDGE) rev = T.R_OPEN;
  const roof = q.n > 0 && y > q.base + q.n * q.fh + .9;   // 눈높이가 옥상 슬래브 위: 옥상에 서 있다 — 교정이 다 내려다보이게 연다 (예전엔 맨 위층 실내로 쳐서 26m 밖이 비었다)
  if (roof) rev = T.R_OPEN;
  return roof ? { bi, st, stair, rev, open: true, roof } : { bi, st, stair, rev, open: rev > T.R_IN + .5 };
}
// 구역 → 각 게이트 켜고 끄기. G: { bld: [{ gs:[{off}], gAll:{off}, gShell:{off} }], cells: [{ x0,x1,z0,z1, off }], flat:{off}, bands:[{off}], ground: 땅 띠 번호 }
export function applyZone(B, G, Z, x, z, T = P6C, band = G.ground ?? 0) {
  for (let i = 0; i < G.bands.length; i++) G.bands[i].off = i !== band;   // 떨어진 공간 띠: 카메라가 있는 띠만
  if (band !== (G.ground ?? 0)) { for (const g of G.bld) { g.gAll.off = true; g.gShell.off = true; for (const s of g.gs) s.off = true; for (const s of g.gf || []) s.off = true; } for (const c of G.cells) c.off = true; G.flat.off = true; return; }
  G.flat.off = false;
  for (let i = 0; i < B.length; i++) {
    const q = B[i], g = G.bld[i], me = Z.bi === i, d = hdist(x, z, q.x0, q.x1, q.z0, q.z1);
    const near = Z.bi < 0 ? d <= T.NEAR_IN : Z.open && d <= T.NEAR_IN;   // 바깥(구름다리 포함)이면 14m 안 건물 실내를 미리 연다 · 다른 건물 안이면 출입구 근처일 때만
    for (let k = 0; k < g.gs.length; k++) { const other = me && (Z.stair ? Math.abs(k - Z.st) > 1 : k !== Z.st); g.gs[k].off = me ? other : !near; if (g.gf) g.gf[k].off = other; }   // gf: 층 외벽 쪽 조각 — 그 건물 안 다른 층에서만 뺀다
    g.gAll.off = me ? false : !near;
    g.gShell.off = Z.bi >= 0 && !me && d > Z.rev;
  }
  for (const c of G.cells) c.off = Z.bi >= 0 && hdist(x, z, c.x0, c.x1, c.z0, c.z1) > Z.rev;
}

// ── 장면에 붙이기
// buildings(): 새 본관 · 별관(층 · 계단실 · 바깥 출입문 · 구름다리 끝) + 신축 시설(FAC_*, 층 나눔 없음)
function collectBuildings(THREE, scene, R, T) {
  const B = [], bb = new THREE.Box3();
  const walks = []; scene.traverse(o => { if (/^REBUILD_WALKWAY/.test(o.name || '')) { bb.setFromObject(o); if (!bb.isEmpty()) walks.push(bb.clone()); } });
  if (R) for (const b of [R.MAIN, R.ANX]) {
    if (!b || !b.layout || !b.toWorld || !b.spec) continue;
    const L = b.layout, c = [[-L.L / 2, L.zN], [L.L / 2, L.zS]].map(([a, d]) => b.toWorld(a, d)), FH = b.spec.FH || 3.6, n = b.spec.floors || 1;
    const x0 = Math.min(c[0][0], c[1][0]), x1 = Math.max(c[0][0], c[1][0]), z0 = Math.min(c[0][1], c[1][1]), z1 = Math.max(c[0][1], c[1][1]);
    const stairs = (b.stairwells || []).map(s => { const p = [b.toWorld(s.x1, s.z1), b.toWorld(s.x2, s.z2)]; return { x0: Math.min(p[0][0], p[1][0]) - T.STAIR_PAD, x1: Math.max(p[0][0], p[1][0]) + T.STAIR_PAD, z0: Math.min(p[0][1], p[1][1]) - T.STAIR_PAD, z1: Math.max(p[0][1], p[1][1]) + T.STAIR_PAD }; });
    const doors = [];
    for (const d of b.doors || []) { const lx = d.px + (d.axisZ ? 0 : d.ox || 0), lz = d.pz + (d.axisZ ? d.oz || 0 : 0);
      if (Math.abs(lz - L.zN) < .9 || Math.abs(lz - L.zS) < .9 || Math.abs(Math.abs(lx) - L.L / 2) < .9) { const [wx, wz] = b.toWorld(lx, lz); doors.push({ x: wx, z: wz, y: d.py || 0 }); } }
    for (const w of walks) if (w.max.x > x0 - 1 && w.min.x < x1 + 1 && w.max.z > z0 - 1 && w.min.z < z1 + 1) {   // 구름다리 · 연결 통로 끝 = 출입구
      const ox = (Math.max(w.min.x, x0) + Math.min(w.max.x, x1)) / 2, oz = (Math.max(w.min.z, z0 - 1) + Math.min(w.max.z, z1 + 1)) / 2, ey = Math.round(Math.max(0, w.min.y + .3) / FH) * FH;
      doors.push({ x: Math.min(Math.max(ox, x0), x1), z: Math.abs(oz - z0) < Math.abs(oz - z1) ? z0 : z1, y: ey }); }
    let lift = null; if (b.elevX != null) { const p = [b.toWorld(b.elevX - .97, L.zN - 2.1), b.toWorld(b.elevX + .97, L.zN + .1)]; lift = { x0: Math.min(p[0][0], p[1][0]), x1: Math.max(p[0][0], p[1][0]), z0: Math.min(p[0][1], p[1][1]), z1: Math.max(p[0][1], p[1][1]) }; }
    B.push({ lift, name: b.root && b.root.name, x0, x1, z0, z1, ix0: x0 + T.INSET, ix1: x1 - T.INSET, iz0: z0 + T.INSET, iz1: z1 - T.INSET, y0: b === R.MAIN ? -4.5 : -.5, y1: n * FH + .2, base: 0, fh: FH, n, stairs, doors });   // 본관: 지하 계단실 바닥(−3.6m)까지 건물 안
  }
  scene.traverse(o => { const b = o.userData && o.userData.p6Box; if (!b) return;   // 그 밖의 건물(매점 등): userData.p6Box = { x0, x1, z0, z1, H, doors }
    B.push({ name: o.name, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, ix0: b.x0 + T.INSET, ix1: b.x1 - T.INSET, iz0: b.z0 + T.INSET, iz1: b.z1 - T.INSET, y0: -.5, y1: (b.H || 4) + .2, base: 0, fh: b.H || 4, n: 0, stairs: [], doors: b.doors || [] }); });
  for (const g of scene.children) {
    const fb = g.userData && g.userData.facBox; if (!fb || !/^FAC_/.test(g.name)) continue;
    B.push({ name: g.name, x0: fb.x0, x1: fb.x1, z0: fb.z0, z1: fb.z1, ix0: fb.x0 + T.INSET, ix1: fb.x1 - T.INSET, iz0: fb.z0 + T.INSET, iz1: fb.z1 - T.INSET, y0: -.5, y1: fb.H + .2, base: 0, fh: fb.fh || 3.6, n: 0, stairs: [], doors: [] });
  }
  return B;
}

export function createInteriorCull({ THREE, renderer, scene, floors, camera, getRBG, whenIdle = f => f(), T = P6C }) {
  const GatedLayers = makeGatedLayersClass(THREE);
  const gateOf = o => { if (!(o.layers instanceof GatedLayers)) { const g = new GatedLayers(o.layers.mask); g.lbOff = false; o.layers = g; } return o.layers; };
  let B = [], G = { bld: [], cells: [], flat: { off: false }, bands: [], ground: 0 }, on = true, Y = [0];
  const cellMap = new Map(), ents = [], seen = new WeakSet(), zones = new WeakMap(), bb = new THREE.Box3();
  const S = { scans: 0, gated: 0, moved: 0, skipped: 0, last: null, renders: 0 };
  function setup() {
    B = collectBuildings(THREE, scene, getRBG ? getRBG() : null, T);
    G.bld = B.map(q => ({ gs: Array.from({ length: q.n }, () => ({ off: false })), gf: Array.from({ length: q.n }, () => ({ off: false })), gAll: { off: false }, gShell: { off: false } }));
    Y = bandList(floors); G.ground = Y.indexOf(0); G.bands = Y.map(() => ({ off: false }));
  }
  const cellFor = (x0, x1, z0, z1) => {
    const cx = Math.floor((x0 + x1) / 2 / T.CELL), cz = Math.floor((z0 + z1) / 2 / T.CELL), k = cx + ',' + cz;
    let c = cellMap.get(k); if (!c) { c = { x0, x1, z0, z1, off: false }; cellMap.set(k, c); G.cells.push(c); }
    else { c.x0 = Math.min(c.x0, x0); c.x1 = Math.max(c.x1, x1); c.z0 = Math.min(c.z0, z0); c.z1 = Math.max(c.z1, z1); }
    return c;
  };
  function place(e) {
    const o = e.o; bb.setFromObject(o); e.e = o.matrixWorld.elements.slice(12, 15);
    if (bb.isEmpty()) { e.g = null; gateOf(o).p6 = null; return; }
    const bd = bandOf(Y, (bb.min.y + bb.max.y) / 2);
    if (bd !== G.ground) { e.g = G.bands[bd]; gateOf(o).p6 = e.g; S.gated++; return; }
    const u = o.userData, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    if (u.rbStorey >= 0) { const i = B.findIndex(q => q.n > u.rbStorey && cx > q.x0 - .5 && cx < q.x1 + .5 && cz > q.z0 - .5 && cz < q.z1 + .5);   // 본관 · 별관 병합 메시의 층 조각 (rebuild/mainBuilding storeySplit)
      if (i >= 0) { e.g = u.rbFacade ? G.bld[i].gf[u.rbStorey] : G.bld[i].gs[u.rbStorey]; gateOf(o).p6 = e.g; S.gated++; return; } }
    const c = classifyBox(B, bb, T); let g = null;
    if (c.k === 'flat') g = G.flat;
    else if (c.k === 'in') { const q = G.bld[c.bi]; g = c.st >= 0 && q.gs[c.st] ? q.gs[c.st] : q.gAll; }
    else if (c.k === 'shell') g = G.bld[c.bi].gShell;
    else if (c.k === 'out') g = cellFor(bb.min.x, bb.max.x, bb.min.z, bb.max.z);
    e.g = g; gateOf(o).p6 = g; if (g) S.gated++;
  }
  // 움직이는 인물(스킨 메시 · LOD)의 묶음은 건드리지 않는다: 스킨 메시의 조상 3단계(큰 묶음 · 씬 바로 아래는 제외)
  function charRoots() {
    const roots = new Set(), big = new Set(scene.children);
    scene.traverse(o => { if (!o.isSkinnedMesh && !o.isLOD && !o.isBone) return; let a = o.parent; for (let i = 0; i < 3 && a && a !== scene && !big.has(a); i++) { roots.add(a); a = a.parent; } });
    return roots;
  }
  function scan() {
    if (!B.length) setup(); if (!B.length) return;
    const chars = charRoots(); let n = 0;
    const visit = (o, skip) => {
      if (o.isCamera || o.isLight) return;
      const u = o.userData || {}; if (u.noCull || u.perfPool || u.noP6) skip = true; if (chars.has(o) || o.isSkinnedMesh) skip = true;
      if (o.isMesh && !seen.has(o)) { seen.add(o);
        const ms = [].concat(o.material); const sky = ms.some(m => !m || m.fog === false);
        if (o.isInstancedMesh && !skip && !sky && o.geometry) adoptIm(o);
        if (skip || o.isInstancedMesh || o.isSkinnedMesh || sky || !o.geometry) S.skipped++;
        else { const e = { o, g: null, e: null }; place(e); ents.push(e); n++; } }
      for (const c of o.children) visit(c, skip);
    };
    for (const top of scene.children) visit(top, false);
    S.scans++; S.added = n;
  }
  // 움직인 것은 다시 자리를 잡는다 (문짝 · 옮긴 소품 · 늦게 자리를 잡는 모델) — 프레임마다 1,500개씩
  let wi = 0;
  function watch() {
    const n = ents.length; if (!n) return;
    for (let k = 0; k < 1500 && k < n; k++) { if (wi >= ents.length) wi = 0; const e = ents[wi++], o = e.o;
      if (!o.parent) { if (o.layers.p6) o.layers.p6 = null; ents[wi - 1] = ents[ents.length - 1]; ents.pop(); seen.delete(o); wi--; continue; }
      const m = o.matrixWorld.elements; if (e.e && Math.abs(m[12] - e.e[0]) + Math.abs(m[13] - e.e[1]) + Math.abs(m[14] - e.e[2]) > T.MOVE) { place(e); S.moved++; } }
  }
  // 바깥 인스턴스(가로등 · 벤치 등 수십~수백 개를 한 메시로): 건물 안이면 공개 반경 안 개체만 앞으로 모은다 (perfStabilizer 의 실내 인스턴스와 같은 방식)
  //   원본 행렬은 따로 들고 있고, 다른 코드(예전 건물 정리)가 고칠 때는 window.__perfInst 로 원본을 고치게 한다
  const IMS = [], imOf = new WeakMap();
  function adoptIm(im) {
    if (imOf.has(im) || im.count < 2 || im.count > 6000) return;
    if (typeof window !== 'undefined' && window.__perfInstBase && window.__perfInstBase(im)) return;   // 실내 가구 인스턴스는 perfStabilizer 몫
    { let top = im; while (top.parent && top.parent !== scene) top = top.parent; if (/^(REBUILD|FAC_)/.test(top.name || '') || (floors || []).some(F => F && F.interior === top)) return; }   // perfStabilizer 가 맡을 수 있는 묶음 (같은 배열을 둘이 고치지 않게)
    im.updateWorldMatrix(true, false); if (!im.boundingBox) im.computeBoundingBox(); bb.copy(im.boundingBox).applyMatrix4(im.matrixWorld); if (bb.isEmpty()) return;
    const bd = bandOf(Y, (bb.min.y + bb.max.y) / 2); if (bd !== G.ground) return;
    const c = classifyBox(B, bb, T); if (c.k === 'in') return;
    const n = im.count, src = im.instanceMatrix.array.slice(0, n * 16), col = im.instanceColor ? im.instanceColor.array.slice(0, n * 3) : null;
    if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
    const e = { im, n, src, col, r: im.geometry.boundingSphere.radius * im.matrixWorld.getMaxScaleOnAxis(), k: n, R: Infinity };
    imOf.set(im, e); IMS.push(e); S.ims = IMS.length;
  }
  function compactIms(R, x, z, force) {
    for (let j = IMS.length - 1; j >= 0; j--) {
      const e = IMS[j], im = e.im;
      if (!im.parent || im.count !== e.k) { IMS.splice(j, 1); imOf.delete(im); if (im.parent && e.k !== e.n) S.imLost = (S.imLost || 0) + 1; continue; }   // 다른 코드가 개수를 바꿨다 → 손 뗀다 (그 뒤로는 건드리지 않는다)
      if (!force && e.R === R && R === Infinity) continue;
      const arr = im.instanceMatrix.array, col = im.instanceColor && im.instanceColor.array, w = im.matrixWorld.elements; let k = 0;
      for (let i = 0; i < e.n; i++) {
        const o = i * 16, s = e.src; if (s[o] === 0 && s[o + 5] === 0 && s[o + 10] === 0 && s[o + 1] === 0 && s[o + 2] === 0) continue;
        if (R !== Infinity) { const lx = s[o + 12], ly = s[o + 13], lz = s[o + 14];   // 원본 행렬로 매번 (다른 코드가 원본을 옮길 수 있다)
          if (Math.hypot(w[0] * lx + w[4] * ly + w[8] * lz + w[12] - x, w[2] * lx + w[6] * ly + w[10] * lz + w[14] - z) - e.r > R) continue; }
        if (k !== i || e.k !== e.n) { arr.set(s.subarray(o, o + 16), k * 16); if (col && e.col) col.set(e.col.subarray(i * 3, i * 3 + 3), k * 3); }
        k++;
      }
      e.R = R; e.k = k; im.count = k; im.instanceMatrix.needsUpdate = true; if (col) im.instanceColor.needsUpdate = true;
    }
  }
  const IMQ = { at: 0, x: 0, z: 0, R: Infinity };
  function imTick(Z, x, z) {
    const R = !on ? Infinity : Z.bi >= 0 ? Math.round(Z.rev / 2) * 2 : Infinity, now = performance.now();
    if (R === IMQ.R && (R === Infinity || (Math.hypot(x - IMQ.x, z - IMQ.z) < 2 && now - IMQ.at < 1000))) return;
    if (R !== Infinity && now - IMQ.at < 250 && R === IMQ.R) return;
    IMQ.at = now; IMQ.x = x; IMQ.z = z; const force = R !== IMQ.R || R !== Infinity; IMQ.R = R; compactIms(R, x, z, force);
  }
  function gate(cam, main) {
    if (!on || !B.length) return;
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
    const Z = zoneOf(B, x, y, z, zones.get(cam) || null, T); zones.set(cam, Z);
    applyZone(B, G, Z, x, z, T, bandOf(Y, y));
    if (main) { S.last = Z; S.band = bandOf(Y, y); imTick(Z, x, z); }
  }
  function clearAll() { for (const g of G.bld) { g.gAll.off = false; g.gShell.off = false; for (const s of g.gs) s.off = false; for (const s of g.gf || []) s.off = false; } for (const c of G.cells) c.off = false; G.flat.off = false; for (const b of G.bands) b.off = false; compactIms(Infinity, 0, 0, true); IMQ.R = Infinity; }
  // 나무(vegModels 공용 풀): 건물 안이면 그리는 거리 상한 = 공개 반경 (4m 단위)
  const vegCap = () => { if (!on || !S.last || S.last.bi < 0) return Infinity; return Math.ceil(S.last.rev / 4) * 4; };
  // 가구 인스턴스(perfStabilizer 의 실내 인스턴스 거리 컬링)에 같은 규칙: 이 점(인스턴스 원점)을 지금 숨겨야 하나
  const onRoof = (q, y) => q.n > 0 && y > q.base + q.n * q.fh - .05;
  function instGate(p) {
    if (!on || !B.length) return null;
    const Z = zoneOf(B, p.x, p.y, p.z, S.instZ || null, T); S.instZ = Z; if (Z.bi < 0) {
      // 바깥: 가까운 건물만 연다
      return (x, y, z) => { for (let i = 0; i < B.length; i++) { const q = B[i]; if (x >= q.ix0 && x <= q.ix1 && z >= q.iz0 && z <= q.iz1 && y >= q.y0 && y <= q.y1 && !onRoof(q, y)) return hdist(p.x, p.z, q.x0, q.x1, q.z0, q.z1) > T.NEAR_IN; } return false; };
    }
    return (x, y, z) => {
      for (let i = 0; i < B.length; i++) { const q = B[i]; if (!(x >= q.ix0 && x <= q.ix1 && z >= q.iz0 && z <= q.iz1 && y >= q.y0 && y <= q.y1)) continue;
        if (i !== Z.bi) return !(Z.open && hdist(p.x, p.z, q.x0, q.x1, q.z0, q.z1) <= T.NEAR_IN);
        if (!(q.n > 0)) return false;
        if (onRoof(q, y)) return !Z.roof && !(Z.stair && Z.st === q.n - 1);   // 옥상 설비: 옥상이나 맨 위층 계단실에서만
        const k = Math.max(0, Math.floor((y + .05 - q.base) / q.fh)); return Z.stair ? Math.abs(k - Z.st) > 1 : k !== Z.st; }
      return false; };
  }
  // renderer.render 감싸기: 그 카메라 자리로 게이트를 맞추고, 그리는 동안만 게이트가 먹게(renderDepth)
  if (renderer && !renderer.__p6Wrapped) {
    const r0 = renderer.render;
    renderer.render = function (sc, cam) {
      if (sc !== scene || !cam || !cam.matrixWorld) return r0.call(this, sc, cam);
      gate(cam, cam === camera); S.renders++; if (on) watch();
      renderDepth.depth++;
      try { return r0.call(this, sc, cam); } finally { renderDepth.depth--; }
    };
    renderer.__p6Wrapped = true;
  }
  const API = {
    scan: () => whenIdle(scan, 6000), scanNow: scan, setup,
    set(v) { on = !!v; if (!on) clearAll(); return on; },
    get on() { return on; },
    instGate, vegCap, instSource: im => imOf.get(im) || null,
    info: () => ({ on, buildings: B.map(q => ({ name: q.name, n: q.n, doors: q.doors.length, stairs: q.stairs.length })), ents: ents.length, cells: G.cells.length, offCells: G.cells.filter(c => c.off).length, offStoreys: G.bld.map(g => g.gs.map(s => s.off ? 0 : 1).join('')), ...S, last: S.last }),
    _B: () => B, _G: () => G,
  };
  return API;
}
