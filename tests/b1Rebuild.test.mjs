import test from 'node:test';
import assert from 'node:assert/strict';
import { field } from './hallWalk.mjs';
import { readFile, access } from 'node:fs/promises';

// 본관 지하 1층 재설계 (b1Plan.js 설계 · b1Build.js 시공 · b1Life.js 상호작용 · world.js buildB1 이야기 자리)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../b1Plan.js'), BUILD = await import('../b1Build.js'), { elecPlan, brkOf } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), LIFE = await import('../b1Life.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { D, IX, IZ, ROOMS, room, planRoom, b1RoomAt, ANCHORS, LIGHTS, PANELS, OUTLETS, DETECT, HYDRANT, SITE, KIT, DOORS, STAIR, LOCKERS } = PLAN, Z = { ...SITE };
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

const COLS = BUILD.b1Cols(true).map(([x1, x2, z1, z2, o]) => ({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), h: o.h })), G = .05, R = .27;
COLS.push({ x1: 12, x2: 17.4, z1: -14, z2: -13.68 }, { x1: 18.6, x2: 24, z1: -14, z2: -13.68 });   // 방공호 남벽 (game.js)
for (const x of LOCKERS) COLS.push({ x1: x - .97, x2: x + .97, z1: -1.49, z2: -.99 });   // 숨는 사물함
function walk(x0, z0) {
  const near = field(COLS).near, free = (x, z) => !near(x, z).some(c => !(c.h != null && c.h <= .34) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R), seen = new Map(), q = [[Math.round(x0 / G), Math.round(z0 / G)]];
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = a + ',' + b, x = a * G, z = b * G; if (seen.has(k) || Math.abs(x) > IX || z < -16.5 || z > IZ || (z < -13.6 && Math.abs(x - 18) > 1.6) || !free(x, z)) continue; seen.set(k, [x, z]); q.push([a, b]); } }
  return [...seen.values()];
}
const REACH = walk(...PLAN.STAIR_DOOR.stand), near = (x, z, r, f = () => true) => REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < r && f(p));   // 중앙 계단실 방화문 앞

test('공간: 계단에서 모든 방 · 방폭 전실 · 방공호 앞까지 걸어서 이어진다', () => {
  for (const r of ROOMS) { const n = REACH.filter(p => p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; assert.ok(n > r.area * .16, `${r.name} ${n.toFixed(1)}㎡`); }
  assert.ok(near(18, -15.35, .3), '방공호 안'); for (const d of DOORS) for (const s of [-1, 1]) assert.ok(near(d.x, d.z + s * .75, .12), `${d.id} 앞뒤`);
});
test('계단실 칸: 가구 · 배관 · 등 · 전기 · 소방 기구가 계단이 지나가는 자리에 들어가지 않고, 옛 콘크리트 계단 자리는 대피 홀이 되었다', () => {
  const inS = (x, z) => x > STAIR.x1 - .9 && x < STAIR.x2 + .9 && z > STAIR.z1 && z < STAIR.z2 + .8, bad = [];   // 양옆 0.9m = 설비 샤프트 (막힌 벽)
  for (const k of KIT) if (inS(k.x, k.z)) bad.push(k.m); for (const p of PLAN.PIPES) for (let i = 1; i < p.pts.length; i++) for (let t = 0; t <= 1; t += .02) { const [x, , z] = p.pts[i].map((v, j) => p.pts[i - 1][j] + (v - p.pts[i - 1][j]) * t); if (inS(x, z)) { bad.push(p.id); break; } }
  for (const l of LIGHTS) for (const [x, z] of [...l.lamps, l.sw]) if (inS(x, z)) bad.push(l.id); for (const o of [...OUTLETS, ...DETECT, ...HYDRANT, ...PLAN.EXTS, ...PLAN.EXITS, ...PLAN.GUIDES]) if (inS(o[1], o[2])) bad.push(o.join()); assert.deepEqual(bad, []);
  const H = room('hall'); assert.ok(H.area > 50, String(H.area)); for (const t of ['BNCH', 'CRTS', 'GSMK', 'WCHR', 'EMLT', 'water_cooler']) assert.ok(KIT.some(k => k.m.endsWith(t) && k.x > H.x1 && k.x < H.x2 && k.z > H.z1 && k.z < H.z2), t); const n = REACH.filter(p => p[0] > H.x1 && p[0] < H.x2 && p[1] > H.z1 && p[1] < H.z2).length * G * G; assert.ok(n > H.area * .4, n.toFixed(1));
});
test('안전: 연료 · 보일러 · 발전기 · 고압 전기 · 저수조가 서로 다른 방이고 유류탱크는 방유제 안에 있다', () => {
  const of = t => { const k = KIT.find(q => q.t === t); return planRoom(k.x, k.z).id; }; assert.equal(new Set(['oiltank', 'boilA', 'genset', 'hvA', 'wtank', 'gascyl'].map(of)).size, 6);
  const o = KIT.find(q => q.t === 'oiltank'), b = PLAN.BUND; assert.ok(o.x - o.c[0] > b.x1 + b.t && o.x + o.c[0] < b.x2 - b.t && o.z - o.c[1] > b.z1 + b.t && o.z + o.c[1] < b.z2 - b.t); assert.ok((b.x2 - b.x1 - .3) * (b.z2 - b.z1 - .3) * b.h * 1000 >= PLAN.WATER.oilL * .8);
});
test('조사: 기존 증거 · 임무 자리와 모든 상호작용 자리에 손이 닿는다', () => {
  for (const [k, r] of Object.entries({ n11: 1.1, battA: 1, battB: 1, blower: 1.6, breaker: 1.4, tapeE: 1.2, medkit: 1.1, fuse: 1.1, nx_ups: 1.2, mop: 1.1, battC: 1, nametag: 1, paper: 2.2, ilbo: 1.2, nx_slip: 1, hatch: 1, ladder: 1.2, sump: 1.6, box: 1.4, shelf: 1.5, battD: 1, cards: 1.4, n12: 1.1, tape3: 1.2, ts_junho: 1.2, ts_reporter2: 1.2, n22: 1.1, np_9811: 1, exit: 1.4 })) { const [x, z] = ANCHORS[k], A = planRoom(x, z); assert.ok(near(x, z, r, p => !A || (planRoom(...p) || {}).id === A.id), k); }
  const bad = LIFE.spots().filter(s => { const m = s.k, c = Math.cos(m.ry), n = Math.sin(m.ry), v = m.v || [1, 1, 1], x = m.x + s.fx * v[0] * c + s.fz * v[2] * n, z = m.z - s.fx * v[0] * n + s.fz * v[2] * c, A = planRoom(m.x, m.z); return !near(x, z, Math.min(1.7, s.r + .05), p => !A || (planRoom(...p) || {}).id === A.id || A.id === 'hall'); }).map(s => `${s.k.t} (${s.kind}) ${s.k.x},${s.k.z}`);
  assert.deepEqual(bad.filter(t => !/^(crateS|bunkS)/.test(t)), []);   // 방공호 것 둘은 걸어 본 범위(문 앞) 밖
});
test('장소 판정: 방마다 이름이 있고 복도 · 홀 · 방공호 · 비밀 자료실은 방이 아니다', () => {
  for (const r of ROOMS) { const q = b1RoomAt(r.cx + .3, r.z1 > 0 ? r.z2 - .1 : r.cz); if (['corr', 'hall'].includes(r.id)) assert.equal(q, null); else assert.equal(q.name, r.name); }
  assert.equal(b1RoomAt(18, -24), null); assert.equal(b1RoomAt(32, 6), null); assert.equal(b1RoomAt(.8, -5.2), null); assert.equal(b1RoomAt(.8, 5.2).type, 'stair'); assert.equal(b1RoomAt(-28, -5).type, 'boiler');
  const n = PLAN.nav(); for (const p of n.nodes) assert.ok(near(p.x, p.z, .35), `노드 ${p.x},${p.z}`); for (const [a, b] of n.edges) assert.ok(n.nodes[a] && n.nodes[b]);
});
test('배치: 모델 파일 · 크기표가 있고 벽을 뚫거나 천장에 닿지 않는다', async () => {
  const bad = [], cr = JSON.parse(await read('assets/models/fac/credits.json'));
  for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; assert.ok(b, k.m); if (k.m.startsWith('fac/')) { assert.ok(cr.assets.includes(k.m.slice(4)), k.m); await access(new URL(`../assets/models/${k.m}.glb`, import.meta.url)); }
    const r = planRoom(k.x, k.z); if (!r) continue; const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); }
    const x1 = Math.min(...xs), x2 = Math.max(...xs), z1 = Math.min(...zs), z2 = Math.max(...zs); if (/_EXL[DLR]/.test(k.m)) continue;
    if (x1 < r.x1 - .07 || x2 > r.x2 + .07 || z1 < r.z1 - .07 || z2 > r.z2 + .07 || k.y + b[4] * v[1] > D.CEIL + .02) bad.push([k.m, r.id, (x1 - r.x1).toFixed(2), (r.x2 - x2).toFixed(2), (z1 - r.z1).toFixed(2), (r.z2 - z2).toFixed(2), (k.y + b[4] * v[1]).toFixed(2)].join(' ')); }
  assert.deepEqual(bad, []);
});
test('방향: 보이는 모델과 충돌 상자가 같은 쪽을 향한다', () => {
  const bad = []; for (const k of KIT) { if (!k.c || k.t === 'wtank') continue;   // 저수조는 앞 사다리 · 수위계가 상자 밖으로 나온다 (걸리지 않는다)
    const b = MODEL_BOUNDS[k.m], v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); }
    const m = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], X = k.cx || 0, W = k.cz || 0, q = [X - k.c[0], X + k.c[0], W - k.c[1], W + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`${k.t} ${k.m} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});
test('배관: 관 끝이 허공에서 끝나지 않는다 — 설비 · 다른 관 · 벽이나 천장에 닿는다', () => {
  const box = k => { const b = MODEL_BOUNDS[k.m], v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); } return [Math.min(...xs), Math.max(...xs), k.y + b[1] * v[1], k.y + b[4] * v[1], Math.min(...zs), Math.max(...zs)]; };
  const kit = KIT.filter(k => MODEL_BOUNDS[k.m] && !/WOUT|FIXD|HETD|SMKD|_EXL[DLR]/.test(k.m)).map(box), seg = (p, a, b) => { const d = a.map((v, i) => b[i] - v), l = d.reduce((q, v) => q + v * v, 0) || 1, t = Math.max(0, Math.min(1, p.reduce((q, v, i) => q + (v - a[i]) * d[i], 0) / l)); return Math.hypot(...p.map((v, i) => v - a[i] - d[i] * t)); };
  const bad = []; for (const p of PLAN.PIPES) for (const e of [p.pts[0], p.pts.at(-1)]) { const [x, y, z] = e;
    if (y > 3.35 || Math.abs(x) > 35.3 || Math.abs(z) > 9.5) continue; if (kit.some(b => x > b[0] - .03 && x < b[1] + .03 && y > b[2] - .03 && y < b[3] + .03 && z > b[4] - .03 && z < b[5] + .03)) continue;
    if (PLAN.PIPES.some(q => q !== p && q.pts.slice(1).some((b, i) => seg(e, q.pts[i], b) < p.r + q.r + .01))) continue; bad.push(`${p.id} ${e}`); }
  assert.deepEqual(bad, []);
});
test('이야기 자리: 옮긴 물건은 옛 저장 이름표를 그대로 달고, 난수 흐름과 옛 설비 코드가 정리되어 있다', async () => {
  const [w, g, f, e, m] = await Promise.all(['world.js', 'game.js', 'facilityRebuild.js', 'electrical.js', 'map.js'].map(read)), b = w.slice(w.indexOf('  function buildB1() {'), w.indexOf('  buildB1();'));
  for (const u of ['breaker::4:-134:-60', 'tape:ts_electric:4:-144:-34', 'medkit:4:-135:-32', 'robj::4:53:-18', 'bell::4:-125:-8']) assert.ok(b.includes(u), u); for (const u of ["'47:-36'", "'47:-32'", "'47:-29'", "'-320:-24'", "'-270:-25'", "'-108:-30'", "'186:-30'"]) assert.ok(b.includes(u), u);
  for (const u of ['fuse:4:225:-41', 'mop:4:150:-68', 's37_4_-8_1_0', 'n37_4_-24_1_0', 'n37_4_32_1_0']) assert.ok(g.includes(u), u); assert.match(b, /secretRoom\(32\)/); assert.match(w, /setRnd\(3050652333\);[^\n]*지하/);
  assert.doesNotMatch(g, /refinishB1|B_BOIL|x: 13\.5, z: -1\.1/); assert.match(g, /installB1Life\(\{/); assert.match(g, /if \(f === 4\) return b1RoomAt\(x, z\)/); assert.match(f, /buildB1Fac\(new Fac\(ctx, B1_SITE/); assert.match(e, /for \(const f of \[4\]\)/); assert.doesNotMatch(e, /floors\[[56]\]|\[5, 6\]/, '옛 체육관 · 수영장 층의 등은 새 건물 분전반이 맡는다'); assert.match(m, /B1_ROOMS/); assert.match(g, /id: 'secretRoom', g: 'ev', f: 4, box: \[28, Infinity, 2\.1, Infinity\], once: true/);   // 자리 방아쇠 표 (triggers.js)
  assert.doesNotMatch(w, /function (boiler|electric|storage|cleaning|generator|pump|exitRoom)\(/);
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.ok(a.every(s => s.length > 1), k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1] + a[2] + a[3], /[가-힣]/, k); }
  for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind], s.kind); assert.doesNotMatch(JSON.stringify([LIFE.TXT, LIFE.MSG, BUILD.b1Signs()]), /시신|주검|사체|1998|10년|ten years/);
});
test('전기: 회로마다 차단기가 있고, 등기구 · 스위치 · 콘센트가 자기 방 안에 있다', () => {
  const plan = elecPlan(Z, PLAN, 'fac:b1'), rows = new Set(plan.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`))); assert.equal(plan.panels.length, 2); assert.equal(plan.floor, 4); assert.equal(plan.y0, -30);
  for (const L of LIGHTS) { assert.ok(rows.has(brkOf(L)), L.id); const rm = new Set(L.lamps.map(([x, z]) => (planRoom(x, z) || {}).id)); assert.ok(rm.size === 1 && !rm.has(undefined), L.id); assert.ok(near(L.sw[0], L.sw[1], 1.0), '스위치 ' + L.id); }
  assert.equal(new Set(LIGHTS.map(L => L.id)).size, LIGHTS.length); for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, 0, s.k.x, s.k.z); if (c) assert.ok(rows.has(c) || c === 'LP-2', c); } assert.equal(LIFE.circuitOf('pbx', 0, 0, 0), LIFE.circuitOf('phone', 0, 0, 0));   // 'LP-2' = 동력반 전원만 · 교환기는 전화와 함께 산다
  assert.ok(OUTLETS.length > 8 && PANELS.length === 2);
});
test('소방: 방마다 감지기, 소화전 25m · 소화기 20m, 대피 유도등', () => {
  for (const r of ROOMS) assert.ok(DETECT.some(d => d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.equal(HYDRANT.length, 3);
  for (const p of REACH.filter((_, i) => i % 400 === 0)) { assert.ok(PLAN.EXTS.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 20)); assert.ok(HYDRANT.some(h => Math.hypot(h[1] - p[0], h[2] - p[1]) < 25), p.join()); } assert.ok(PLAN.EXITS.length >= 2 && PLAN.GUIDES.length >= 4 && PLAN.EMLS.length >= 5);
});
test('표지: 글자판이 방 안 벽에 붙어 있고 문 이름이 모두 있다', () => {
  const S = BUILD.b1Signs(), bad = S.filter(q => { const n = Math.abs(Math.sin(q.ry)) > .5, r = planRoom(q.x + Math.sin(q.ry) * .05, q.z + Math.cos(q.ry) * .05); if (!r) return true; const e = n ? Math.min(q.x - r.x1, r.x2 - q.x) : Math.min(q.z - r.z1, r.z2 - q.z); return Math.abs(e) > .02 && !(r.id === 'hall' && Math.abs(q.z - 1.5) < .02); }).map(q => `${q.t} ${q.x},${q.z}`); assert.deepEqual(bad, []);
  assert.ok(S.length > 40); assert.ok(S.every(q => q.y - q.h / 2 > .3 && q.y + q.h / 2 < 3.0));
});
function stage({ power = true, off = [] } = {}) {
  const scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, S = { power, snd: [] }, q = [], P = { fear: .5, x: Z.cx, z: Z.cz, floor: 4 }, cols = []; let now = 1000; group.name = 'FAC_b1'; scene.add(group);
  const rigs = group.userData.rigs = {}; for (const k of KIT) { if (BUILD.RIGGED.test(k.m)) { group.add(rigs[k.t] = new THREE.Group()); continue; } const m = kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); }
  const n = LIFE.installB1Life({ THREE, scene, world, Z, cols, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, elec: c => S.power && !off.includes(c), lang: () => 'ko', raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { scene, world, S, P, n, q, play, of: k => world.props.find(p => p.life === k) };
}
test('세월의 때: 얼룩 · 포스터가 자기 방 벽 · 바닥 · 천장에 붙고 문 · 보 · 안내판을 가로지르지 않는다', async () => {
  const { STAINS, POSTERS, STAIN_UV, WALLS } = PLAN, bad = [], signs = BUILD.b1Signs(), list = [...STAINS.map((q, i) => ({ ...q, g: BUILD.stainList()[i] })), ...POSTERS.map(([k, id, s, u, y, w], i) => ({ k, id, s, u, y, w, h: w * 4 / 3, g: BUILD.posterList()[i], poster: 1 }))];
  assert.ok(STAINS.length > 60 && STAINS.every(q => STAIN_UV[q.k])); for (const [a, b, w, h] of Object.values(STAIN_UV)) assert.ok(a + w <= 1024 && b + h <= 1024);
  for (const q of list) { const r = room(q.id), n = `${q.k} ${q.id} ${q.s} ${q.u}`, p = [-1, 1].flatMap(a => [-1, 1].map(b => [0, 1, 2].map(i => q.g.c[i] + q.g.u[i] * a * q.w / 2 + q.g.v[i] * b * q.h / 2))); if (p.some(v => v[0] < r.x1 - .01 || v[0] > r.x2 + .01 || v[2] < r.z1 - .01 || v[2] > r.z2 + .01 || v[1] < -.02 || v[1] > D.CEIL + .02)) bad.push(n + ' 방 밖');
    if (q.s === 'C' && q.id === 'corr' && [-32, -24, -16, -8, 0, 8, 16, 24, 32].some(b => Math.abs(q.u[0] - b) < q.w / 2 + .15)) bad.push(n + ' 보'); if (q.s === 'F' || q.s === 'C') continue;
    const ax = 'NS'.includes(q.s) ? 'z' : 'x', at = ax === 'z' ? q.g.c[2] : q.g.c[0], W = WALLS.filter(w => w.ax === ax && Math.abs(w.at - at) < .35 && q.u > w.a - .1 && q.u < w.b + .1); if (!W.length) bad.push(n + ' 벽 없음');
    for (const w of W) for (const o of w.op) if (Math.abs(o.c - q.u) < (o.w + q.w) / 2 + .06 && q.y - q.h / 2 < o.y1 + .08 && q.y + q.h / 2 > o.y0 - .08) bad.push(n + ' 문 ' + (o.id || o.k));
    if (q.poster) for (const g of signs) if (Math.abs((ax === 'z' ? g.z : g.x) - at) < .05 && Math.abs((ax === 'z' ? g.x : g.z) - q.u) < (g.w + q.w) / 2 && Math.abs(g.y - q.y) < (g.h + q.h) / 2) bad.push(n + ' 안내판 ' + g.t); }
  // 곰팡이 그림은 왼쪽 · 아래가 반듯하게 잘려 있다: 그 두 변은 벽 구석 · 바닥(뒤집으면 천장)에 닿아야 한다
  for (const [i, q] of STAINS.entries()) if (q.k === 'mould') { const g = BUILD.stainList()[i], r = room(q.id), j = 'NS'.includes(q.s) ? 0 : 2, cut = g.c[j] - g.u[j] * (q.flip ? -1 : 1) * q.w / 2, lo = q.up ? D.CEIL - (q.y + q.h / 2) : q.y - q.h / 2; if (Math.min(...(j ? [r.z1, r.z2] : [r.x1, r.x2]).map(e => Math.abs(cut - e))) > .03 || lo > .06) bad.push(`mould ${q.id} ${q.s} ${q.u} 잘린 변 ${cut.toFixed(2)}`); }
  assert.deepEqual(bad, []); for (const f of ['b1_stain', 'b1_poster', 'b1_floor']) await access(new URL(`../assets/tex/${f}.webp`, import.meta.url)); assert.equal(new Date(2008, 9, 1).getDay(), 3);   // 달력: 2008년 10월 1일 = 수요일
});
test('상호작용: 종류마다 눌리고 글이 나온다 · 모두 지하층에 있다', async () => {
  const s = stage(); assert.ok(s.n > 100, String(s.n)); assert.equal(s.n, s.world.props.length); assert.ok(s.world.props.every(p => p.floor === 4)); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 58, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5, k); await s.play(.1); }
});
test('표시등: 켜진 기계의 불빛이 모델 앞면에 붙어 있다 (허공에 뜨지 않는다)', async () => {
  const s = stage(), bad = []; for (const k of ['cpmp', 'bst', 'fpm', 'opm', 'drl', 'dhm', 'bms']) { const p = s.of(k); p.fn(p); await s.play(.2); const e = KIT.find(q => LIFE.RULES.some(r => r[1] === k && r[0].test(q.t || ''))), b = MODEL_BOUNDS[e.m]; let n = 0;
    s.scene.updateMatrixWorld(true); s.scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.parameters?.width || o.geometry.parameters.width > .021) return; const v = o.getWorldPosition(new THREE.Vector3()), dx = v.x - Z.cx - e.x, dz = v.z - Z.cz - e.z, c = Math.cos(e.ry), q = Math.sin(e.ry), lx = dx * c - dz * q, lz = dx * q + dz * c, ly = v.y < -10 ? v.y - Z.y0 : v.y; if (Math.abs(lx) > 3 || Math.abs(lz) > 3) return; n++;
      if (lx < b[0] || lx > b[3] || ly < b[1] || ly > b[4] + .03 || lz < b[2] || lz > b[5] + .02) bad.push([k, lx.toFixed(2), ly.toFixed(2), lz.toFixed(2)].join(' ')); }); assert.ok(n > 0, k + ' 표시등 없음'); }
  assert.deepEqual(bad, []);
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(r.fn(r), /멎었다/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
test('급수: 주밸브를 잠그면 걸레 수도와 급수 펌프가 물을 내지 못한다', async () => {
  const s = stage(), h = s.of('msnk'), w = s.of('wvB'), b = s.of('bst'), M = LIFE.MSG; w.fn(w); await s.play(4); assert.equal(h.fn(h), M.noWater[0]); assert.equal(b.fn(b), M.noWater[0]); w.fn(w); await s.play(4); assert.notEqual(h.fn(h), M.noWater[0]); assert.notEqual(b.fn(b), M.noWater[0]);
});
test('차단기: 보일러 회로만 내리면 보일러만 켜지지 않고, 정전이면 발전기 글이 바뀐다', () => {
  const s = stage({ off: ['LP-2 P1'] }), d = s.of('blrM'), u = s.of('drl'); assert.equal(d.fn(d), LIFE.MSG.noPow[0]); assert.notEqual(u.fn(u), LIFE.MSG.noPow[0]);
  const a = stage(), b = stage({ power: false }), x = a.of('gen'), y = b.of('gen'); assert.equal(x.fn(x), LIFE.MSG.genOff[0]); assert.notEqual(y.fn(y), LIFE.MSG.genOff[0]);
});
test('증거: 책상 위에 앉힌 쪽지 · 테이프 · 퓨즈는 받침 윗면에 놓이고, 늦은 위치 보정이 옮기지 않는다', async () => {
  const top = (x, z) => Math.max(0, ...KIT.filter(k => k.c && Math.abs(x - k.x - (k.cx || 0)) < k.c[0] && Math.abs(z - k.z - (k.cz || 0)) < k.c[1]).map(k => k.y + (k.y ? 0 : .012) + MODEL_BOUNDS[k.m][4] * (k.v || [1, 1, 1])[1]));   // 바닥에 선 가구는 마감 두께(FL .012)만큼 올라간다
  for (const id of ['n11', 'n12', 'n22', 'tape3', 'ts_junho', 'ts_reporter2', 'fuse']) { const [x, z, y] = ANCHORS[id], d = y + (id === 'n22' ? .012 : 0) - top(x, z); assert.ok(d > -.0025 && d < .025, `${id} ${d.toFixed(3)}`); }   // 상판에서 뜨거나 묻히지 않는다 (퓨즈는 가운데가 원점이라 반지름만큼 높다)
  const w = await read('world.js'), g = await read('game.js'), part = (a, b) => g.slice(g.indexOf(a), g.indexOf(b, g.indexOf(a)));
  for (const id of ['n11', 'n12']) assert.match(w, new RegExp(`addNote\\('${id}'[^\\n]*pin\\(items\\)`)); assert.match(w, /tapeRecorder\(id, A\[id\]\[0\][^\n]*pin\(props\)/); assert.match(g, /addNoteAt\('n22'[^\n]*\.onTop = true/); assert.match(g, /uid: 'fuse:4:225:-41', onTop: true/);
  assert.match(part('async function itemUnbury', '\n}\n'), /it\.onTop\) continue/); assert.match(part('async function settleFloating', '\n}\n'), /o\.onTop\) continue/); const d = part('function declutterInteractables', '\n}\n'); assert.match(d, /!MOV\.has\(e\.kind\) \|\| e\.o\.onTop\) continue/); assert.match(d, /MOV\.has\(c\.kind\) && !c\.o\.onTop/); assert.match(d, /MOV\.has\(a\.kind\) && !a\.o\.onTop/);
});
test('책상 위 물건: 늦은 위치 보정이 인스턴스로 그린 가구 윗면도 받침으로 본다', async () => {
  const g = await read('game.js'), f = g.slice(g.indexOf('async function settleFloating'), g.indexOf('\n}\n', g.indexOf('async function settleFloating'))); assert.match(f, /top = await instTops\(st\)/); assert.match(f, /const y = top\(from\.x, from\.y, from\.z, far\)/); assert.match(g, /async function instTops\(st\)[\s\S]{0,400}isInstancedMesh/);
  assert.match(g, /if \(!\(window\.__modelsDone && !window\.__furn\)[^\n]*idleTimeout\(sf, ms\)/); assert.match(await read('rebuild/models.js'), /tally\(1\); return Promise\.all\(jobs\)\.finally\(\(\) => tally\(-1\)\)/);   // 가구가 다 놓인 뒤에만 잰다
  const d = g.slice(g.indexOf('function declutterInteractables'), g.indexOf('const reachAt', g.indexOf('function declutterInteractables'))); assert.ok(!/surf\(cx, cz/.test(d), '벌리기는 물건을 내리지 않는다');
  // 벌리기는 가구가 놓인 뒤 내려놓기 바로 앞에서만 (먼저 하면 받칠 면을 몰라 선반 위 쪽지를 바닥으로 옮겼다)
  assert.equal(g.split('declutterInteractables(').length - 1, 2); assert.match(g, /const sf = async \(\) => \{ if \(on\) \{ again = true; return; \}[^\n]*const n = await declutterInteractables\(await instTops\([^\n]*await settleFloating\(\)[^\n]*while \(again\)/);
  // 윗면에 조금 묻힌 것은 떨어뜨리지 않고 올린다 · 받칠 가구가 없어진 쪽지 · 아이템은 가까운 가구의 평평한 윗면으로 (벽 너머 · 모서리 · 다른 물건 옆은 안 됨)
  assert.match(f, /gap > \.3 && \(tape \|\| !prop\)/); assert.match(f, /if \(wall\) continue/); assert.match(f, /busy\(px, pz\)/); assert.equal(f.split('if (o.taken || spot() !== at0) { SETTLED.delete(o); continue; }').length - 1, 2);   // 동작 자체는 seatItems.test.mjs 가 작은 방에서 돌려 본다
});
test('저장 자리: 서 있을 수 있던 자리 · 문간은 그대로 두고, 벽 · 설비 속이면 같은 구역의 걸을 수 있는 자리로 옮긴다', async () => {
  const rect = (x1, x2, z1, z2) => ({ x1, x2, z1, z2 }), dw = DOORS.map(d => rect(d.x - d.w / 2, d.x + d.w / 2, d.z - .1, d.z + .1)), F = { col: [...COLS, ...dw, rect(27.7, 28, 2.05, 9.9), rect(36, 36.3, 2.05, 9.9), rect(28, 36, 9.9, 10.2), rect(28, 36, 1.75, 2.05)], doorWalls: dw, nodes: PLAN.nav().nodes }, { safeSpot, zoneAt } = PLAN;
  for (let i = 0; i < REACH.length; i += 1499) assert.equal(safeSpot(F, ...REACH[i]), null, REACH[i].join()); for (const d of DOORS) assert.equal(safeSpot(F, d.x, d.z), null, d.id); for (const [x, z] of [[18, -15.35], [18, -7.7], [29.8, 3.1], ANCHORS.spawnStair]) assert.equal(safeSpot(F, x, z), null, `${x},${z}`);
  let n = 0; for (const k of KIT.filter(k => k.c && k.c[2] > .6 && Math.min(k.c[0], k.c[1]) > .3)) { const x = k.x + (k.cx || 0), z = k.z + (k.cz || 0), s = safeSpot(F, x, z); assert.ok(s, k.t); assert.equal(safeSpot(F, ...s), null, k.t); assert.equal(zoneAt(...s), zoneAt(x, z), k.t); n++; } assert.ok(n > 12, String(n));
  assert.deepEqual(safeSpot({ ...F, col: [...F.col, rect(17, 19, -25, -24)] }, 18, -24.5), [18, -15.35]); assert.equal(zoneAt(32, 6), 'secret'); assert.equal(zoneAt(18, -24), 'bunker'); assert.match(await read('game.js'), /P\.floor === 4 && b1Safe\(floors\[4\], P\.x, P\.z\)/);
  assert.match(await read('game.js'), /p\.k !== 'light_switch' \|\| p\.floor !== P\.floor/);   // 1층에 있는 동행이 바로 아래 지하 스위치를 켜러 가지 않는다
  assert.match(await read('world.js'), /col\(x0, x1, 1\.75, z0, true\)/);   // 비밀 자료실 북벽: 보이는 벽에 충돌이 있다
});
test('안내: 발신기 글이 그 건물 수신기 자리를 가리키고, 차단기 · 방 이름이 네 언어로 나온다', async () => {
  const D3 = await Promise.all(['en', 'ja', 'zh'].map(async l => JSON.parse(await read(`lang/${l}.json`)))), HG = /[가-힣]/, ok = (s, d) => d[s] != null || s.split(' · ').every(q => d[q] != null || !HG.test(q)), miss = [];
  for (const [id, where, bld] of [['union', '관리실', '학생회관'], ['library', '사서실', '중앙학술정보관'], ['cafe', '영양사실', '급식실'], ['b1', '소방시설실', '본관 지하 1층']]) { const P = await import(`../${id}Plan.js`), L = await import(`../${id}Life.js`), r = P.KIT.find(k => /^recv/.test(k.t || '')); assert.match(L.MSG.callOn[0], new RegExp(where)); assert.ok(L.MSG.callOn.every(s => s.length > 8));
    const fx = r.x + Math.sin(r.ry) * .5, fz = r.z + Math.cos(r.ry) * .5, rm = [].concat(P.ROOMS).find(q => (q.lvl || 0) === (r.f || 0) && fx > q.x1 && fx < q.x2 && fz > q.z1 && fz < q.z2);   // 수신기 앞에 선 자리의 방 assert.ok(rm.name.includes(where), `${id} ${rm.name}`);
    const S = [...P.PANELS.flatMap(p => [`${bld} ${p.name.replace(/ \(.*/, '')}`, ...p.rows.map(q => `${q[0]} · ${q[1]}`)]), ...P.LIGHTS.map(l => l.name), ...[].concat(P.ROOMS).map(q => q.name)].filter(s => s && !/^[12]층 |[12]층 분전반$|^L1 · 복도 전등 \(서\)$/.test(s)); for (const s of S) D3.forEach((d, i) => { if (!ok(s, d)) miss.push(['en', 'ja', 'zh'][i] + ' ' + s); }); }
  assert.deepEqual(miss, []);
});
test('안내 화살표는 계단 쪽을 가리키고, 저사양에서도 마지막 출구 · 집수정이 보이고, 스위치가 사물함에 가리지 않는다', () => {
  const S = BUILD.b1Signs().filter(q => /[→←]/.test(q.t)); assert.ok(S.length >= 2); for (const q of S) assert.equal(Math.sign((q.t.includes('→') ? 1 : -1) * Math.cos(q.ry)), Math.sign(-q.x), q.t);
  for (const n of ['EDOR', 'SUMP']) assert.ok(BUILD.liteKeep(KIT.find(k => k.m.endsWith(n))), n); assert.ok(KIT.some(k => !BUILD.liteKeep(k)));
  for (const L of LIGHTS) for (const x of LOCKERS) assert.ok(!(L.sw[1] < -1.4 && L.sw[1] > -1.6 && Math.abs(L.sw[0] - x) < 1.02), `${L.id} ${L.sw[0]}`);
});
