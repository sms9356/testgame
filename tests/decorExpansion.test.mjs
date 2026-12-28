import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

// 생활 소품 시범 10종 (본관 1층): 실제 buildMainBuilding() 을 노드에서 켠 채 / 끈 채(?nodecor60) 지어 비교한다
// ── 그리기 없는 최소 DOM (pass6Build 와 같다) ──
const noop = () => {};
const ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }),
  createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }),
  getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = {}; this.width = 300; this.height = 150; this.dataset = {}; }
  getContext(k) { return k === '2d' ? (this._c || (this._c = ctx2d(this))) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} appendChild(c) { return c; } }
if (!globalThis.document) globalThis.document = { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), documentElement: new El('html'), addEventListener: noop, querySelector: () => null, getElementById: () => null };
if (!globalThis.window) globalThis.window = globalThis;
globalThis.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.Image ??= class extends El { constructor() { super('img'); } };
globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };   // 복도 시계 1초 틱: 테스트 프로세스를 붙잡지 않게
const MB = await import('../rebuild/mainBuilding.js'), DX = await import('../seorinDecorExpansion.js');
const OPT = { southEntry: true, roofStair: true, centerStair: 'east', bridge: true };
const build = q => { globalThis.location.search = q; const b = MB.buildMainBuilding({ ...OPT }); globalThis.location.search = ''; return b; };
const on = build(''), off = build('?nodecor60'), S = on.root.userData.decorSet;
const flat = l => JSON.stringify(l, (k, v) => (k === 'door' ? 'door' : v));
const glb = async n => { const b = await readFile(new URL(`../assets/models/${n}.glb`, import.meta.url)); return { j: JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')), kb: b.length / 1024 }; };

test('검사 함수: 중복 · 없는 에셋 · 실측 없는 자리 · 잘못된 위치 · 통과를 가려낸다', () => {
  const A = { r: { a: { x: 1, y: 0, z: 1, box: { x1: .5, x2: 1.5, y1: -.1, y2: .1, z1: .5, z2: 1.5 } }, bad: { x: NaN, y: 0, z: 0 } } }, row = o => ({ instanceId: 'i', assetId: 'C05', roomId: 'r', anchorId: 'a', localOffset: [0, 0, 0], yawRadians: 0, ...o }), v = (o, ids = []) => DX.validateCandidate(row(o), DX.CATALOG, A, new Set(ids));
  assert.equal(v({}), 'CANDIDATE'); assert.equal(v({}, ['i']), 'DUPLICATE_ID'); assert.equal(v({ assetId: 'Z99' }), 'ASSET_NOT_FOUND'); assert.equal(v({ anchorId: 'none' }), 'SCAN_REQUIRED'); assert.equal(v({ anchorId: 'bad' }), 'SCAN_REQUIRED');
  assert.equal(v({ localOffset: [0, NaN, 0] }), 'INVALID_OFFSET'); assert.equal(v({ localOffset: [2, 0, 0] }), 'INVALID_OFFSET'); assert.equal(v({ yawRadians: undefined }), 'INVALID_OFFSET');
});

test('시범 10종이 모두 놓이고 건너뛴 자리가 없다 · instanceId 는 하나뿐 · 다시 지어도 똑같다(고정 시드)', () => {
  assert.deepEqual(S.skipped.map(s => s.instanceId + ' ' + s.reason), []);
  const n = {}; S.rows.forEach(r => { n[r.assetId] = (n[r.assetId] || 0) + 1; });
  assert.deepEqual(Object.keys(n).sort(), Object.keys(DX.CATALOG).sort()); assert.equal(n.C05, 5); assert.equal(n.B01, 5); assert.equal(n.B02, 2); assert.equal(n.B04, 1); assert.equal(n.A04, 1); assert.equal(n.D01, 16); assert.equal(n.D02, 1); assert.equal(n.D05, 1); assert.equal(n.I01, 1); assert.ok(n.C03 > 40 && n.C03 < 120, '가방 ' + n.C03);
  assert.equal(new Set(S.rows.map(r => r.instanceId)).size, S.rows.length);
  assert.deepEqual(build('').root.userData.decorSet.rows, S.rows);
  assert.equal(n.C03, on.decorDbg.filter(d => d.k === 'bag' && d.y === 0).length, '가방 수는 예전과 같다'); assert.equal(on.decorDbg.length, off.decorDbg.length);
});

test('순수 장식: 상호작용 · 충돌 · 문 · 조명 · 걷는 바닥이 하나도 바뀌지 않는다 (추격 · 이동 경로가 쓰는 자료 그대로)', () => {
  for (const k of ['props', 'col', 'walk', 'lights', 'seats']) assert.equal(flat(on[k]), flat(off[k]), k);
  assert.equal(on.doors.length, off.doors.length); assert.equal(off.root.userData.decorSet, null);
  assert.ok(!off.models.some(m => m.name.startsWith('decor/') && !m.set)); assert.equal(on.models.length - off.models.length, S.models.length);
  for (const c of Object.values(DX.CATALOG)) { assert.equal(c.collisionMode, 'none'); assert.equal(c.interactMode, 'none'); }
});

test('저장 · 증거 · 임무 코드에 손대지 않는다', async () => {
  const m = await readFile(new URL('../seorinDecorExpansion.js', import.meta.url), 'utf8'); assert.doesNotMatch(m, /localStorage|\bFL\b|addItem|clueNote|props\.push|col\.push|PointLight|SpotLight/);
});

test('자리: 문 개구부 · 조사 지점 · 서로를 피하고 벽걸이는 방 안쪽 벽에서 12cm 이하만 나온다', () => {
  const over = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.z1 < b.z2 && a.z2 > b.z1 && a.y1 < b.y2 && a.y2 > b.y1;
  const doors = on.doors.filter(d => d.floor === 0 && d.cx1 != null).map(d => ({ x1: d.cx1 - .05, x2: d.cx2 + .05, z1: d.cz1 - .3, z2: d.cz2 + .3, y1: 0, y2: 2.1 })); assert.ok(doors.length > 10);
  const clues = on.props.filter(p => p.floor === 0 && p.x != null && p.y != null && !['room', 'panel', 'hydrant'].includes(p.kind));
  S.boxes.forEach((b, i) => { for (const d of doors) assert.ok(!over(b, d), b.id + ' 문'); S.boxes.forEach((c, j) => { if (j > i) assert.ok(!over(b, c), b.id + ' × ' + c.id); });
    if (!/(C03|D01)$/.test(b.id)) for (const p of clues) { const d = Math.hypot(Math.max(b.x1 - p.x, 0, p.x - b.x2), Math.max(b.y1 - p.y, 0, p.y - b.y2), Math.max(b.z1 - p.z, 0, p.z - b.z2)); assert.ok(d > .5, `${b.id} ↔ ${p.kind} ${p.label || ''} ${d.toFixed(2)}m`); } });
  const hyd = on.props.filter(p => p.kind === 'hydrant' && p.floor === 0), g = S.boxes.find(b => /B04$/.test(b.id)); for (const h of hyd) assert.ok(h.x + .35 < g.x1 || h.x - .35 > g.x2, '안내판이 소화전과 겹치지 않는다');
});

test('벽걸이 뒤는 맨벽이다: 끈 건물에 광선을 쏘아 표지 · 게시물 · 창 · 스위치를 가리지 않는지 본다', async () => {
  const THREE = await import('../vendor/three.module.js'); off.root.updateMatrixWorld(true); const ms = []; off.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); ms.push(o); } });
  const bad = []; for (const r of S.rows.filter(r => DX.CATALOG[r.assetId].type === 'wall')) { const b = S.boxes.find(q => q.id === r.instanceId), n = [Math.sin(r.yawRadians), Math.cos(r.yawRadians)], c = [(b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, (b.z1 + b.z2) / 2], hw = DX.CATALOG[r.assetId].sizeMeters[0] / 2 + .03, hh = DX.CATALOG[r.assetId].sizeMeters[2] / 2 + .03;
    const bx = new THREE.Box3(new THREE.Vector3(b.x1 - .6, b.y1 - .1, b.z1 - .6), new THREE.Vector3(b.x2 + .6, b.y2 + .1, b.z2 + .6)), near = ms.filter(m => bx.intersectsBox(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))).map(m => {   // 큰 병합 메시에서 이 자리 둘레 삼각형만 뽑는다
      const P = m.geometry.attributes.position, I = m.geometry.index, N = I ? I.count : P.count, out = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], tb = new THREE.Box3(); for (let t = 0; t < N; t += 3) { for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(P, I ? I.getX(t + q) : t + q).applyMatrix4(m.matrixWorld); if (bx.intersectsBox(tb.setFromPoints(v))) out.push(...v[0], ...v[1], ...v[2]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); const k = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); k.name = m.name; return k; });
    for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++) { const u = i / 8 * hw, o = new THREE.Vector3(c[0] + n[1] * u + n[0] * .3, c[1] + k / 8 * hh, c[2] - n[0] * u + n[1] * .3); const h = new THREE.Raycaster(o, new THREE.Vector3(-n[0], 0, -n[1]), 0, .6).intersectObjects(near, false)[0]; const nm = h ? h.object.name || 'plane' : 'none'; if (r.assetId === 'B04' ? !/^(RB_(wall|wain|trc\d|lockerM)|plane)/.test(nm) : !/^RB_(wall|wain|trc\d|skirt)/.test(nm)) bad.push(r.instanceId + ' ← ' + nm); } }
  assert.deepEqual([...new Set(bad)], []); const g = S.boxes.find(q => /B04$/.test(q.id)); assert.ok(g.x1 > -8.5 - .43 && g.x2 < -8.5 + .43, 'B04 는 예전 안내도(중심 x −8.5) 자리 안');
});

test('추격 · 이동 경로: 1층 모든 방 가운데까지 게임의 길찾기(A*)로 닿고, 소품을 켜도 끈 때와 경로가 같다', async () => {
  const { createNavGrid, buildNavGrid, astar } = await import('../npcAI.js'), L = on.layout;
  const grid = b => { const dc = new Set(b.doors.map(d => d.col)), C = b.col.filter(c => !dc.has(c) && !c.off && (c.y1 ?? 0) < 1.6 && (c.y2 ?? 9) > .3), G = createNavGrid({ x0: -L.L / 2, z0: L.zN, x1: L.L / 2, z1: L.zS, cell: .2 });
    buildNavGrid(G, (x, z) => !C.some(c => x > c.x1 - .25 && x < c.x2 + .25 && z > c.z1 - .25 && z < c.z2 + .25)); return G; };
  const A = grid(on), B = grid(off); assert.deepEqual(A.w, B.w, '걷는 칸이 같다'); let n = 0;
  for (const r of on.props.filter(p => p.kind === 'room' && p.floor === 0 && p.z1 >= -.2 && p.x2 - p.x1 > 2 && !/계단/.test(p.label))) {
    let g = null; for (let q = 0; q < 400 && !g; q++) { const x = (r.x1 + r.x2) / 2 + ((q % 20) - 10) * .2, z = (r.z1 + r.z2) / 2 + ((q / 20 | 0) - 10) * .2; if (x > r.x1 + .3 && x < r.x2 - .3 && z > r.z1 + .5 && z < r.z2 - .3 && A.w[Math.floor((z - A.z0) / A.cell) * A.nx + Math.floor((x - A.x0) / A.cell)]) g = [x, z]; }
    assert.ok(g, r.label); const o = new Float32Array(256), len = astar(A, -20, -1.8, g[0], g[1], o, 128); assert.ok(len > 0, r.label + ' 경로 없음'); const e = Math.hypot(o[len * 2 - 2] - g[0], o[len * 2 - 1] - g[1]); assert.ok(e < .6, `${r.label} 끝점 ${e.toFixed(2)}m`); n++; }
  assert.ok(n >= 9, '방 ' + n);
});

test('모델: 파일 있음 · 재질 1~2 · 텍스처 1024 이하 · 삼각형 한도 · 실제 크기가 목록과 맞다', async () => {
  for (const c of Object.values(DX.CATALOG)) for (const p of c.variantPaths || [c.modelPath]) {
    await access(new URL(`../assets/models/${p}.glb`, import.meta.url)); const { j, kb } = await glb(p), pr = j.meshes.flatMap(m => m.primitives), T = pr.reduce((s, q) => s + j.accessors[q.indices].count / 3, 0);
    assert.ok(j.materials.length <= 2, p + ' 재질 ' + j.materials.length); assert.ok(T >= 40 && T <= 3000, p + ' 삼각형 ' + T); assert.ok(kb < 400, p + ' ' + kb + 'KB');
    const lo = [9, 9, 9], hi = [-9, -9, -9]; pr.forEach(q => { const a = j.accessors[q.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } });
    const [w, d, h] = c.sizeMeters; [[0, w], [1, h], [2, d]].forEach(([i, v]) => assert.ok(Math.abs(hi[i] - lo[i] - v) < .035, `${p} 축${i} ${(hi[i] - lo[i]).toFixed(3)} ≠ ${v}`));
    if (c.type === 'wall') assert.ok(Math.abs(lo[2]) < .002, p + ' 뒷면 원점'); else assert.ok(Math.abs(lo[1]) < .004, p + ' 밑면 원점 ' + lo[1]);
  }
});

test('글씨 칸: 서로 겹치지 않고 각 쪽 안 (한 변 1024 이하) · 모든 판이 있는 칸을 쓴다 · 출처 기록', async () => {
  const L = Object.entries(DX.CELLS); for (const p of DX.PAGES) assert.ok(Math.max(...p) <= 1024); L.forEach(([k, [p, x, y, w, h]], i) => { assert.ok(x >= 0 && y >= 0 && x + w <= DX.PAGES[p][0] && y + h <= DX.PAGES[p][1], k); L.slice(i + 1).forEach(([q, c]) => assert.ok(p !== c[0] || x + w <= c[1] || c[1] + c[3] <= x || y + h <= c[2] || c[2] + c[4] <= y, k + ' × ' + q)); });
  for (const q of S.quads) { assert.ok(DX.CELLS[q.cell], q.cell); const [, , , w, h] = DX.CELLS[q.cell], r = (w / h) / (q.w / q.h); assert.ok(r > .85 && r < 1.18, `${q.cell} 비율 ${r.toFixed(2)}`); }
  const cr = JSON.parse(await readFile(new URL('../assets/models/decor/credits.json', import.meta.url), 'utf8')); for (const c of Object.values(DX.CATALOG)) for (const p of c.variantPaths || [c.modelPath]) assert.ok(cr.assets[p.split('/')[1]], p);
});
