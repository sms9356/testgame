import test from 'node:test';
import assert from 'node:assert/strict';
import { field } from './hallWalk.mjs';
import { readFile, access } from 'node:fs/promises';

// 청운학사 재건축 (dormPlan.js 설계 · dormBuild.js 시공 · dormLife.js 상호작용)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../dormPlan.js'), BUILD = await import('../dormBuild.js'), LIFE = await import('../dormLife.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { D, IX, IZ, ROOMS, room, ST, DORM_KIT, ANCHORS, WINS } = PLAN, Z = { cx: -86, cz: -42, W: 22, D: 14 }, FH = D.FH;
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

// 실제 충돌 상자로 걷는다 (game.js 충돌 규칙과 같은 식): 반지름 .27 · 한 번에 오르는 높이 .34
const COLS = BUILD.dormCols().map(([x1, x2, z1, z2, o]) => { const l = o.lvl || 0, r = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }; if (o.h != null) r.h = l * FH + o.h; if (!o.wall) { if (l === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = l * FH - .1; } return r; });
const G = .05, R = .27, STEP = .34, near = field(COLS).near;   // 자리마다 가까운 상자만 본다 (hallWalk)
function walk(x0, z0) {   // (x, z, 발높이) 너비 우선
  const key = (i, j, f) => i + ',' + j + ',' + Math.round(f * 20), seen = new Map(), q = [[Math.round(x0 / G), Math.round(z0 / G), 0]]; seen.set(key(...q[0]), 0);
  const ground = (x, z, f) => { let g = 0; for (const c of near(x, z)) if (c.h != null && c.h <= f + STEP && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 && c.h > g) g = c.h; return g; };
  const free = (x, z, f) => !near(x, z).some(c => !((c.h != null && c.h <= f + STEP) || (c.y0 != null && f + 1.5 < c.y0) || (c.maxY != null && f > c.maxY)) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
  while (q.length) { const [i, j, f] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (Math.abs(x) > 14 || Math.abs(z) > 10 || !free(x, z, f)) continue; const g = ground(x, z, f), k = key(a, b, g); if (seen.has(k)) continue; seen.set(k, [x, z, g]); q.push([a, b, g]); } }
  return [...seen.values()].filter(Boolean);
}
const REACH = walk(0, 8.6);

test('동선: 현관 밖에서 걸어 들어가 계단으로 2층까지, 열린 방은 모두 닿고 잠긴 방은 닿지 않는다', () => {
  assert.ok(REACH.some(p => p[2] > 3.55), '2층'); assert.ok(REACH.some(p => Math.abs(p[2] - ST.land) < .01), '계단참');
  for (const r of ROOMS) { const n = REACH.filter(p => Math.abs(p[2] - r.lvl * FH) < .05 && p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; r.lock ? assert.equal(n, 0, r.name) : assert.ok(n > .6, `${r.name} ${n.toFixed(2)}`); }
  assert.ok(REACH.some(p => p[0] < -11.3 && p[2] > 3.4), '2층 비상구 밖 철제 계단참'); assert.ok(REACH.some(p => p[0] > 11.4 && p[2] === 0), '1층 비상구 밖');
});
test('조사: 기존 증거 4곳과 모든 상호작용 자리에 손이 닿는다', () => {
  for (const [k, [x, z, , l]] of Object.entries(ANCHORS)) assert.ok(REACH.some(p => Math.abs(p[2] - l * FH) < .05 && Math.hypot(p[0] - x, p[1] - z) < .9), k);
  const bad = LIFE.spotsOf().filter(s => { const m = s.k, c = Math.cos(m.ry), n = Math.sin(m.ry), v = m.v || [1, 1, 1], x = m.x + s.fx * v[0] * c + s.fz * v[2] * n, z = m.z - s.fx * v[0] * n + s.fz * v[2] * c; return !REACH.some(p => Math.abs(p[2] - m.f * FH) < .05 && Math.hypot(p[0] - x, p[1] - z) < s.r + .05); }).map(s => s.k.t);
  assert.deepEqual(bad, []);
});
test('구조: 계단 치수 · 위아래 물 쓰는 방 · 창이 칸막이에 걸리지 않는다', () => {
  assert.ok(Math.abs(ST.N * 2 * ST.RISE - FH) < 1e-9); assert.ok(ST.RISE <= .1801 && ST.RUN >= .26); assert.ok(IZ + ST.zl >= 1.2);
  for (const r of ROOMS.filter(r => r.lvl && r.fin === 'wet')) assert.ok(ROOMS.some(q => !q.lvl && q.fin === 'wet' && q.b[0] === r.b[0] && q.n === r.n), r.name);
  for (const w of WINS.filter(w => /[NS]/.test(w.s))) assert.ok(ROOMS.some(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c - w.w / 2 > r.x1 && w.c + w.w / 2 < r.x2), JSON.stringify(w));
  assert.ok(room('r204') && room('std').lvl === 1 && IX > 10);
});
test('배치: 모델 파일 · 크기표가 있고 벽을 뚫거나 천장에 닿지 않는다', async () => {
  const bad = [], cr = JSON.parse(await read('assets/models/fac/credits.json'));
  for (const k of DORM_KIT) { const b = MODEL_BOUNDS[k.m]; assert.ok(b, k.m); if (k.m.startsWith('fac/')) { assert.ok(cr.assets.includes(k.m.slice(4)), k.m); await access(new URL(`../assets/models/${k.m}.glb`, import.meta.url)); }
    const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); }
    const x1 = Math.min(...xs), x2 = Math.max(...xs), z1 = Math.min(...zs), z2 = Math.max(...zs), r = ROOMS.concat(PLAN.CORRS).find(r => r.lvl === k.f && k.x >= r.x1 - .01 && k.x <= r.x2 + .01 && k.z >= r.z1 - .01 && k.z <= r.z2 + .01); assert.ok(r, k.m);
    if (/_EXL[DLR]/.test(k.m)) continue; if (x1 < r.x1 - .05 || x2 > r.x2 + .05 || z1 < r.z1 - .05 || z2 > r.z2 + .05 || k.y + b[4] * v[1] > D.CEIL + .02) bad.push([k.m, r.id, (x1 - r.x1).toFixed(2), (r.x2 - x2).toFixed(2), (z1 - r.z1).toFixed(2), (r.z2 - z2).toFixed(2), (k.y + b[4] * v[1]).toFixed(2)].join(' ')); }
  assert.deepEqual(bad, []);
});
test('방향: 보이는 모델과 충돌 상자가 같은 쪽을 향한다 (칸막이가 90도 돌아가 있던 일)', () => {
  const bad = []; for (const k of DORM_KIT) { if (!k.c || /SHWB/.test(k.m)) continue; const b = MODEL_BOUNDS[k.m], v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); }
    const m = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], X = k.cx || 0, Z = k.cz || 0, q = [X - k.c[0], X + k.c[0], Z - k.c[1], Z + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`${k.m} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});
test('철거: 옛 건물 코드와 모델이 남아 있지 않다', async () => {
  const m = await read('megaCampus15000.js'), f = await read('facilityRebuild.js'); assert.doesNotMatch(m, /assets\/models\/sf\/sf_pro_dorm|g\.name = 'chunk_dorm'/); for (const k of ['dorm_log', 'dorm_locker', 'dorm_study']) assert.match(m, new RegExp(k)); assert.match(f, /buildDorm2\(new Fac/);
  const g = JSON.parse((b => b.subarray(20, 20 + b.readUInt32LE(12)).toString())(await readFile(new URL('../assets/models/fac/SM_FAC_DORM.glb', import.meta.url)))); assert.ok(g.materials.length > 30); assert.ok(g.meshes[0].primitives.every(p => p.attributes.TEXCOORD_0 != null && p.attributes.TEXCOORD_1 != null)); assert.ok(g.materials.some(q => q.name === 'in:W01G'));
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.ok(a.every(s => s.length > 1), k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1], /[가-힣]/, k); assert.doesNotMatch(a[2] + a[3], /[가-힣]/, k); }
  for (const s of LIFE.spotsOf()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind);
});
function stage({ power = true } = {}) {
  const scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, S = { power, snd: [] }, q = [], P = { fear: .5 }, cols = []; let now = 1000; group.name = 'FAC_dorm'; scene.add(group);
  for (const k of DORM_KIT) { const m = BUILD.kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); if (/STLF/.test(m.name)) cols.push({ x1: m.x - .03, x2: m.x + .03, z1: m.z - .475, z2: m.z + .475, h: 1.95, ...(k.f ? { y0: 3.5 } : {}) }); }
  const n = LIFE.installDormLife({ THREE, scene, world, Z, cols, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, power: () => S.power, lang: () => 'ko', raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { scene, world, S, P, n, q, cols, play, of: k => world.props.find(p => p.life === k) };
}
test('상호작용: 종류마다 눌리고 글이 나오며, 끝나면 반복이 멈춘다', async () => {
  const s = stage(); assert.ok(s.n > 100, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 38, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); if (k === 'bed') { assert.ok(p.bed.hx !== p.bed.x || p.bed.hz !== p.bed.z); assert.match(p.bed.say, /이불/); continue; } const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5, k); }
  await s.play(3); s.S.power = false; for (const k of ['lock', 'fridge', 'stall']) s.of(k).fn(s.of(k)); await s.play(60); assert.equal(s.q.length, 0);
});
test('문: 관물함 · 화장실 칸 · 냉장고가 열리고, 칸 문은 길을 터 준다', async () => {
  const s = stage(); for (const [k, n, v] of [['lock', 'fac/SM_FAC_DLKD', -1.75], ['stall', 'fac/SM_FAC_STLD', -1.45], ['fridge', 'staff/SM_STF_FRD', -1.62]]) { const p = s.of(k), l = p.label; p.fn(p); assert.notEqual(p.label, l); await s.play(3); assert.ok(Math.abs(s.scene.getObjectByName(n).rotation.y - v) < .02, k); if (k === 'stall') assert.equal(s.cols.filter(c => c.off).length, 1); p.fn(p); await s.play(3); assert.equal(p.label, l); if (k === 'stall') assert.equal(s.cols.filter(c => c.off).length, 0); }
});
test('전기: 정전이면 스탠드 · 난로 · TV · 독서대 · 세탁기가 켜지지 않는다', () => { const s = stage({ power: false }); for (const k of ['lamp', 'heat', 'tv', 'carr', 'wash']) { const p = s.of(k), l = p.label; assert.ok(p.fn(p).length > 5); assert.equal(p.label, l, k); } assert.equal(s.q.length, 0); });
