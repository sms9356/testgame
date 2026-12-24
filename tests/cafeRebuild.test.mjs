import test from 'node:test';
import assert from 'node:assert/strict';
import { field } from './hallWalk.mjs';
import { readFile, access } from 'node:fs/promises';

// 급식실 재건축 (cafePlan.js 설계 · cafeBuild.js 시공 · cafeLife.js 상호작용 · 수도 · 가스 · 전기 · 소방)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../cafePlan.js'), BUILD = await import('../cafeBuild.js'), { elecPlan, brkOf } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), LIFE = await import('../cafeLife.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { D, IX, IZ, ROOMS, room, roomAt, ANCHORS, LIGHTS, PANELS, OUTLETS, DETECT, HYDRANT, YARD, SITE, KIT } = PLAN, Z = { ...SITE };
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

const COLS = BUILD.cafeCols().map(([x1, x2, z1, z2, o]) => ({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), h: o.h })), G = .05, R = .27;
function walk(x0, z0) {
  const near = field(COLS).near, free = (x, z) => !near(x, z).some(c => !(c.h != null && c.h <= .34) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R), seen = new Map(), q = [[Math.round(x0 / G), Math.round(z0 / G)]];
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = a + ',' + b, x = a * G, z = b * G; if (seen.has(k) || Math.abs(x) > 10 || z < -20 || z > 16 || !free(x, z)) continue; seen.set(k, [x, z]); q.push([a, b]); } }
  return [...seen.values()];
}
const REACH = walk(9, 1.05);   // 동쪽 현관 앞

test('공간: 식당 · 조리실 · 영양사실 · 보관 공간(식품창고 · 냉장 · 냉동) · 세척실 · 전처리실이 있고 모두 걸어 들어간다', () => {
  for (const id of ['hall', 'cook', 'nut', 'dry', 'cold', 'frz', 'wash', 'prep', 'rest']) { const r = room(id); assert.ok(r, id); const n = REACH.filter(p => p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; assert.ok(n > .5, `${r.name} ${n.toFixed(2)}`); }
  assert.ok(REACH.some(p => p[1] > D.D / 2 + .5 && Math.abs(p[0]) < 1)); assert.ok(REACH.some(p => p[1] < YARD.z2 - .5 && p[1] > YARD.z1), '검수 마당');
});
test('조사: 기존 증거 · 임무 자리와 모든 상호작용 자리에 손이 닿는다', () => {
  for (const [k, r] of Object.entries({ vat: 1.5, stove: 1.3, ice: 1.25, lever: 1.2, note: 1.2, tape: 1.2, medkit: 1.2, battery: 1.2, locker: 1.2, lockerIn: .9, gacha: 1.3 })) { const [x, z] = ANCHORS[k]; assert.ok(REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < r - .05), k); }
  const f = room('frz'); for (const k of ['ice', 'lever']) assert.ok(REACH.some(p => p[0] > f.x1 && p[0] < f.x2 && p[1] > f.z1 && p[1] < f.z2 && Math.hypot(p[0] - ANCHORS[k][0], p[1] - ANCHORS[k][1]) < 1.15), '냉동실 안에서 ' + k);
  const bad = LIFE.spots().filter(s => { const m = s.k, c = Math.cos(m.ry), n = Math.sin(m.ry), v = m.v || [1, 1, 1], x = m.x + s.fx * v[0] * c + s.fz * v[2] * n, z = m.z - s.fx * v[0] * n + s.fz * v[2] * c, A = roomAt(m.x, m.z); return !REACH.some(p => (!A || roomAt(p[0], p[1]) === A || !roomAt(p[0], p[1])) && Math.hypot(p[0] - x, p[1] - z) < s.r + .05); }).map(s => s.k.t);
  assert.deepEqual(bad, []);
});
test('배치: 모델 파일 · 크기표가 있고 벽을 뚫거나 천장에 닿지 않는다', async () => {
  const bad = [], cr = JSON.parse(await read('assets/models/fac/credits.json'));
  for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; assert.ok(b, k.m); if (k.m.startsWith('fac/')) { assert.ok(cr.assets.includes(k.m.slice(4)), k.m); await access(new URL(`../assets/models/${k.m}.glb`, import.meta.url)); }
    const r = roomAt(k.x, k.z); if (!r) continue; const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); }
    const x1 = Math.min(...xs), x2 = Math.max(...xs), z1 = Math.min(...zs), z2 = Math.max(...zs); if (/_EXL[DLR]|KHOD|KSLN|KTSK|KRTN/.test(k.m) || k.t === 'hand2') continue;   // 배식구 · 퇴식구를 메우는 대 · 벽 없이 트인 전실 | 조리실 경계의 손 세정대
    if (x1 < r.x1 - .07 || x2 > r.x2 + .07 || z1 < r.z1 - .07 || z2 > r.z2 + .07 || k.y + b[4] * v[1] > D.CEIL + .02) bad.push([k.m, r.id, (x1 - r.x1).toFixed(2), (r.x2 - x2).toFixed(2), (z1 - r.z1).toFixed(2), (r.z2 - z2).toFixed(2), (k.y + b[4] * v[1]).toFixed(2)].join(' ')); }
  assert.deepEqual(bad, []);
});
test('방향: 보이는 모델과 충돌 상자가 같은 쪽을 향한다', () => {
  const bad = []; for (const k of KIT) { if (!k.c || /KTBL/.test(k.m)) continue;   // 식탁은 상판만 막는다 (붙박이 의자에는 앉는다)
    const b = MODEL_BOUNDS[k.m], v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); }
    const m = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], X = k.cx || 0, W = k.cz || 0, q = [X - k.c[0], X + k.c[0], W - k.c[1], W + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`${k.t} ${k.m} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});
test('철거 · 이사: 7층 급식실 방은 없고 줍는 물건 · 사물함 · 감시카메라 · 옛 저장 자리가 새 건물로 온다', async () => {
  const [w, f, g, h, e] = await Promise.all(['world.js', 'facilityRebuild.js', 'game.js', 'index.html', 'electrical.js'].map(read));
  const b = w.slice(w.indexOf('  function buildCafeteria() {'), w.indexOf('/* ---------- 별관 방 가구 ---------- */')); assert.match(b, /burnRnd\(17376\)/); assert.match(b, /addMedkit\([^;]+; addNote\('n13'[^;]+; tapeRecorder\('ts_cook'[^;]+; addBattery/); assert.match(b, /lockers\.push\(\{ floor: 0/); assert.match(b, /facKeep = true/);
  assert.doesNotMatch(w + f + g, /floor: 7\b/); assert.match(f, /buildCafe2\(new Fac\(ctx, ZONES\.cafe/); assert.doesNotMatch(f, /buildShellOnly\(ctx, ZONES\.cafe/); assert.match(g, /if \(P\.floor === 7\)/); assert.match(g, /installCafeLife\(\{/); assert.doesNotMatch(h, /data-f="7"/); assert.doesNotMatch(e, /bld\('cafe'/);
  for (const k of ['cafeteria_vat', 'cafeteria_gas_stove', 'cafeteria_frozen_key', 'cafeteria_freezer_lever']) assert.match(g, new RegExp(`'${k}'\\), 0,`), k);
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.ok(a.every(s => s.length > 1), k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1] + a[2] + a[3], /[가-힣]/, k); }
  for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind);
  assert.doesNotMatch(JSON.stringify([LIFE.TXT, LIFE.MSG]), /시신|주검|사체|1998|10년|ten years/);
});
test('전기: 회로마다 차단기가 있고, 등기구 · 스위치 · 콘센트가 자기 방 안에 있다', () => {
  const plan = elecPlan(Z, PLAN, 'fac:cafe'), rows = new Set(plan.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`))); assert.equal(plan.panels.length, 2);
  for (const L of LIGHTS) { assert.ok(rows.has(brkOf(L)), L.id); const rm = new Set(L.lamps.map(([x, z]) => (roomAt(x, z) || {}).id)); assert.ok(rm.size === 1 && !rm.has(undefined), L.id); assert.ok(REACH.some(p => Math.hypot(p[0] - L.sw[0], p[1] - L.sw[1]) < 1.2), '스위치 ' + L.id); }
  assert.equal(new Set(LIGHTS.map(L => L.id)).size, LIGHTS.length); for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(rows.has(c), c); } assert.ok(OUTLETS.length > 8 && PANELS.length === 2);
});
test('소방 · 수도: 방마다 감지기, 어디서나 소화기 20m, 물 쓰는 곳마다 급수 · 배수', () => {
  for (const r of ROOMS) assert.ok(DETECT.some(d => d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.equal(HYDRANT.length, 1);
  for (const p of REACH.filter((_, i) => i % 400 === 0)) if (Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ) assert.ok(PLAN.EXTS.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 20));
  assert.ok(PLAN.FIXTURES.length >= 8 && PLAN.PIPES.length >= 4 && PLAN.TRENCH.length === 3 && PLAN.DRAINS.length >= 4); for (const k of ['main', 'tank', 'trap', 'meter', 'riser']) assert.ok(PLAN.WATER[k], k);
});
function stage({ power = true, off = [] } = {}) {
  const scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, S = { power, snd: [] }, q = [], P = { fear: .5, x: Z.cx, z: Z.cz }, cols = []; let now = 1000; group.name = 'FAC_cafe'; scene.add(group);
  const rigs = group.userData.rigs = {}; for (const k of KIT) { if (BUILD.RIGGED.test(k.m)) { group.add(rigs[k.t] = new THREE.Group()); continue; } const m = kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); }
  const n = LIFE.installCafeLife({ THREE, scene, world, Z, cols, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, elec: c => S.power && !off.includes(c), lang: () => 'ko', raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { world, S, P, n, q, play, of: k => world.props.find(p => p.life === k) };
}
test('상호작용: 종류마다 눌리고 글이 나온다', async () => {
  const s = stage(); assert.ok(s.n > 85, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 55, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5, k); await s.play(.1); }
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(r.fn(r), /멎었다/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
test('수도 · 가스: 급수 주밸브를 잠그면 물이 안 나오고, 가스 밸브를 잠그면 불이 붙지 않는다', async () => {
  const s = stage(), h = s.of('hand'), w = s.of('wval'), k = s.of('kett'), g = s.of('gas'), M = LIFE.MSG;
  w.fn(w); await s.play(4); assert.equal(h.fn(h), M.noWater[0]); w.fn(w); await s.play(4); assert.notEqual(h.fn(h), M.noWater[0]);
  g.fn(g); assert.equal(k.fn(k), M.noGas[0]); g.fn(g); assert.notEqual(k.fn(k), M.noGas[0]); g.fn(g); await s.play(1); assert.equal(k.label, LIFE.TXT.kett[0]);
});
test('차단기: 세척기 회로만 내리면 세척기만 멈춘다', () => { const s = stage({ off: ['LP-2 P1'] }), d = s.of('dish'), u = s.of('uv'); assert.equal(d.fn(d), LIFE.MSG.noPow[0]); assert.notEqual(u.fn(u), LIFE.MSG.noPow[0]); });
test('덧붙은 상자: 새 급식실 벽 설비 위에 옛 보정용 회색 상자를 달지 않는다', async () => { const g = await read('game.js'), f = g.slice(g.indexOf('async function fixWallMounts('), g.indexOf('[벽걸이 설비]')); assert.match(f, /inCafe\(q\.x, q\.z\)/); assert.match(f, /inGym\(q\.x, q\.z\)/); assert.match(f, /inPool\(q\.x, q\.z\)/); });
