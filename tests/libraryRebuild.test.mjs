import test from 'node:test';
import assert from 'node:assert/strict';
import { field } from './hallWalk.mjs';
import { readFile, access } from 'node:fs/promises';

// 중앙학술정보관 재건축 (libraryPlan.js 설계 · libraryBuild.js 시공 · libraryLife.js 상호작용 · 전기 · 소방)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../libraryPlan.js'), BUILD = await import('../libraryBuild.js'), { elecPlan, brkOf } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), LIFE = await import('../libraryLife.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { D, IX, IZ, ROOMS, room, ST, ANCHORS, WINS, LIGHTS, PANELS, OUTLETS, DETECT, HYDRANT } = PLAN, KIT = PLAN.KIT.filter(k => k.m !== 'COL'), Z = { cx: 84, cz: 39, W: 22, D: 18 }, FH = D.FH;
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

// 실제 충돌 상자로 걷는다 (game.js 충돌 규칙과 같은 식): 반지름 .27 · 한 번에 오르는 높이 .34
const COLS = BUILD.libraryCols().map(([x1, x2, z1, z2, o]) => { const l = o.lvl || 0, r = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }; if (o.h != null) r.h = l * FH + o.h; if (!o.wall) { if (l === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = l * FH - .1; } return r; });
const G = .05, R = .27, STEP = .34, near = field(COLS).near;   // 자리마다 가까운 상자만 본다 (hallWalk)
function walk(x0, z0) {   // (x, z, 발높이) 너비 우선
  const key = (i, j, f) => i + ',' + j + ',' + Math.round(f * 20), seen = new Map(), q = [[Math.round(x0 / G), Math.round(z0 / G), 0]]; seen.set(key(...q[0]), 0);
  const ground = (x, z, f) => { let g = 0; for (const c of near(x, z)) if (c.h != null && c.h <= f + STEP && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 && c.h > g) g = c.h; return g; };
  const free = (x, z, f) => !near(x, z).some(c => !((c.h != null && c.h <= f + STEP) || (c.y0 != null && f + 1.5 < c.y0) || (c.maxY != null && f > c.maxY)) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
  while (q.length) { const [i, j, f] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (Math.abs(x) > 14 || Math.abs(z) > 12 || !free(x, z, f)) continue; const g = ground(x, z, f), k = key(a, b, g); if (seen.has(k)) continue; seen.set(k, [x, z, g]); q.push([a, b, g]); } }
  return [...seen.values()].filter(Boolean);
}
const REACH = walk(-12.6, 0);   // 서쪽 현관 앞

test('동선: 현관 밖에서 걸어 들어가 계단으로 2층까지, 열린 방은 모두 닿고 잠긴 방은 닿지 않는다', () => {
  assert.ok(REACH.some(p => p[2] > 3.55), '2층'); assert.ok(REACH.some(p => Math.abs(p[2] - ST.land) < .01), '계단참');
  for (const r of ROOMS) { const n = REACH.filter(p => Math.abs(p[2] - r.lvl * FH) < .05 && p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; r.lock ? assert.equal(n, 0, r.name) : assert.ok(n > .6, `${r.name} ${n.toFixed(2)}`); }
  assert.ok(REACH.some(p => p[0] > 11.3 && p[2] > 3.4), '2층 비상구 밖 철제 계단참'); assert.ok(REACH.some(p => p[0] > 11.3 && p[1] < -6 && p[2] < .1), '옥외계단으로 땅까지');
  assert.ok(!REACH.some(p => p[1] > IZ && p[2] < .1 && Math.abs(p[0]) < 1 && p[1] < 9), '남쪽 벽에는 문이 없다');
});
test('조사: 기존 증거 2곳과 모든 상호작용 자리에 손이 닿는다', () => {
  for (const [k, [x, z, , l]] of Object.entries(ANCHORS)) assert.ok(REACH.some(p => Math.abs(p[2] - l * FH) < .05 && Math.hypot(p[0] - x, p[1] - z) < .9), k);
  const bad = LIFE.spots().filter(s => { const m = s.k, c = Math.cos(m.ry), n = Math.sin(m.ry), v = m.v || [1, 1, 1], x = m.x + s.fx * v[0] * c + s.fz * v[2] * n, z = m.z - s.fx * v[0] * n + s.fz * v[2] * c; return !REACH.some(p => Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ && p[2] > m.f * FH - .05 && p[2] < m.f * FH + .45 && Math.hypot(p[0] - x, p[1] - z) < s.r + .05); }).map(s => s.k.t);
  assert.deepEqual(bad, []);
});
test('구조: 계단 치수 · 위아래 물 쓰는 방 · 창이 칸막이에 걸리지 않는다', () => {
  assert.ok(Math.abs(ST.N * 2 * ST.RISE - FH) < 1e-9); assert.ok(ST.RISE <= .1801 && ST.RUN >= .26); assert.ok(IZ + ST.zl >= 1.2);
  for (const r of ROOMS.filter(r => r.lvl && r.fin === 'wet')) assert.ok(ROOMS.some(q => !q.lvl && q.fin === 'wet' && q.b[0] === r.b[0] && q.n === r.n), r.name);
  for (const w of WINS.filter(w => /[NS]/.test(w.s))) assert.ok(ROOMS.some(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c - w.w / 2 > r.x1 && w.c + w.w / 2 < r.x2), JSON.stringify(w));
  assert.ok(room('ref').lvl === 0 && room('stk').lvl === 1 && IZ > 8); assert.equal(PLAN.EXTDOORS.find(e => e.k === 'main').s, 'W');
});
test('배치: 모델 파일 · 크기표가 있고 벽을 뚫거나 천장에 닿지 않는다', async () => {
  const bad = [], cr = JSON.parse(await read('assets/models/fac/credits.json'));
  for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; if (k.m === 'sf_magazine_room08') continue; assert.ok(b, k.m); if (k.m.startsWith('fac/')) { assert.ok(cr.assets.includes(k.m.slice(4)), k.m); await access(new URL(`../assets/models/${k.m}.glb`, import.meta.url)); }
    const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); }
    const x1 = Math.min(...xs), x2 = Math.max(...xs), z1 = Math.min(...zs), z2 = Math.max(...zs), r = ROOMS.concat(PLAN.CORRS).find(r => r.lvl === k.f && k.x >= r.x1 - .01 && k.x <= r.x2 + .01 && k.z >= r.z1 - .01 && k.z <= r.z2 + .01); assert.ok(r, k.m);
    if (/_EXL[DLR]/.test(k.m)) continue; if (x1 < r.x1 - .05 || x2 > r.x2 + .05 || z1 < r.z1 - .05 || z2 > r.z2 + .05 || k.y + b[4] * v[1] > D.CEIL + .02) bad.push([k.m, r.id, (x1 - r.x1).toFixed(2), (r.x2 - x2).toFixed(2), (z1 - r.z1).toFixed(2), (r.z2 - z2).toFixed(2), (k.y + b[4] * v[1]).toFixed(2)].join(' ')); }
  assert.deepEqual(bad, []);
});
test('방향: 보이는 모델과 충돌 상자가 같은 쪽을 향한다 (칸막이가 90도 돌아가 있던 일)', () => {
  const bad = []; for (const k of KIT) { if (!k.c || /SHWB|RM_CIRC/.test(k.m)) continue;   // 대출대는 ㄱ자라 몸통 + 날개 상자 둘로 막는다
    const b = MODEL_BOUNDS[k.m], v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); }
    const m = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], X = k.cx || 0, Z = k.cz || 0, q = [X - k.c[0], X + k.c[0], Z - k.c[1], Z + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`${k.m} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});
test('철거: 옛 건물 코드와 옛 유리문은 없고, 기존 조사 2곳은 남아 새 자리로 옮겨진다', async () => {
  const m = await read('megaCampus15000.js'), f = await read('facilityRebuild.js'), g = await read('game.js'); assert.doesNotMatch(m, /g\.name = 'chunk_library'/); assert.doesNotMatch(m, /중앙학술정보관 정문/); assert.match(f, /library: buildLibrary2\(/); assert.match(f, /TWO_STORY = \['dorm', 'union', 'library'/); assert.match(g, /installLibraryLife\(\{/);
  for (const k of ['lib_desk', 'lib_microfilm']) { assert.equal(m.split(`k: '${k}'`).length, 2, k); assert.ok(ANCHORS[k], k); assert.ok(g.includes(`k === '${k}'`), k); }
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.ok(a.every(s => s.length > 1), k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1], /[가-힣]/, k); assert.doesNotMatch(a[2] + a[3], /[가-힣]/, k); }
  for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind);
});
test('전기: 회로마다 차단기가 있고, 등기구 · 스위치 · 콘센트가 자기 방 안에 있다', () => {
  const plan = elecPlan(Z, PLAN, 'fac:library'), rows = new Set(plan.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`))); assert.equal(plan.panels.length, 3); assert.ok(rows.size >= 20);
  for (const L of LIGHTS) { assert.ok(rows.has(brkOf(L)), L.id); const [x1, x2, z1, z2] = L.rect, q = L.rect2; for (const [x, z] of L.lamps) assert.ok((x > x1 && x < x2 && z > z1 && z < z2) || (q && x > q[0] && x < q[1] && z > q[2] && z < q[3]), L.id + ' ' + x + ',' + z); assert.ok(REACH.some(p => Math.abs(p[2] - L.lvl * FH) < .05 && Math.hypot(p[0] - L.sw[0], p[1] - L.sw[1]) < 1.2), '스위치 ' + L.id); }
  assert.equal(new Set(LIGHTS.map(L => L.id)).size, LIGHTS.length); for (const o of OUTLETS) assert.ok(rows.has(`LP-${o[0] + 1} ${o[4]}`), String(o));
  for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(rows.has(c), c); } assert.ok(PANELS.every(p => p.rows.every(r => r[2] <= 50)));
});
test('소방: 방마다 감지기, 층마다 소화전 · 발신기, 어디서나 소화기 20m · 비상구까지 걸어간다', () => {
  for (const r of ROOMS) if (!r.stair) assert.ok(DETECT.some(d => d[0] === r.lvl && d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.deepEqual(HYDRANT.map(h => h[0]), [0, 1]);
  for (const p of REACH.filter((_, i) => i % 400 === 0)) if (Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ) assert.ok(PLAN.EXTS.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 20));
});
function stage({ power = true, off = [] } = {}) {
  const scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, S = { power, snd: [] }, q = [], P = { fear: .5, x: Z.cx, z: Z.cz }, cols = []; let now = 1000; group.name = 'FAC_library'; scene.add(group);
  const rigs = group.userData.rigs = {}; for (const k of KIT) { if (BUILD.RIGGED.test(k.m)) { group.add(rigs[k.t] = new THREE.Group()); continue; } const m = kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); if (/STLF/.test(m.name)) cols.push({ x1: m.x - .475, x2: m.x + .475, z1: m.z - .03, z2: m.z + .03, h: 1.95, ...(k.f ? { y0: 3.5 } : {}) }); }
  const n = LIFE.installLibraryLife({ THREE, scene, world, Z, cols, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, elec: c => S.power && !off.includes(c), lang: () => 'ko', raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { scene, world, S, P, n, q, cols, play, of: k => world.props.find(p => p.life === k) };
}
test('상호작용: 종류마다 눌리고 글이 나오며, 끝나면 반복이 멈춘다', async () => {
  const s = stage(); assert.ok(s.n > 70, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 38, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5, k); }
  s.of('recv').fn(s.of('recv')); s.of('recv').fn(s.of('recv')); await s.play(3); s.S.power = false; for (const k of ['stall', 'hyd', 'cdr']) s.of(k).fn(s.of(k)); await s.play(60); assert.equal(s.q.length, 0);
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(c.fn(c), /이미/); assert.match(r.label, /정지/); assert.match(r.fn(r), /멎었다/); const n = s.S.snd.filter(k => k === 'alarmBell').length; await s.play(6); assert.equal(s.S.snd.filter(k => k === 'alarmBell').length, n); assert.match(r.label, /복구/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
test('목록 카드 서랍: 30cm 빠졌다가 제자리로, 화장실 칸 문은 길을 터 준다', async () => {
  const s = stage(), p = s.of('cdr'), g = s.scene.getObjectByName('FAC_library').userData.rigs.ccad0, l = p.label; assert.ok(p.fn(p).length > 5); assert.notEqual(p.label, l); await s.play(3); assert.ok(Math.abs(g.position.z - .30) < .003); p.fn(p); await s.play(3); assert.ok(Math.abs(g.position.z) < .003); assert.equal(p.label, l);
  const q = s.of('stall'); q.fn(q); await s.play(3); assert.equal(s.cols.filter(c => c.off).length, 1); q.fn(q); await s.play(3); assert.equal(s.cols.filter(c => c.off).length, 0); assert.equal(s.q.length, 0);
});
test('차단기: 판독기 회로만 내리면 판독기만 꺼진다', async () => {
  const s = stage({ off: ['LP-1 R3'] }), f = s.of('film'), g = s.of('gate'); assert.match(f.fn(f), /전기/); assert.doesNotMatch(g.fn(g), /전원이 꺼져/); await s.play(3); assert.ok(s.S.snd.includes('beep'));
  const t = stage(), h = t.of('film'); h.fn(h); await t.play(4); assert.match(h.label, /끄기/); h.fn(h); await t.play(1); assert.equal(t.q.length, 0);
});
test('이야기: 본문에 2008년 밖의 연도와 몸을 뜻하는 말이 없다', () => {
  const all = JSON.stringify([LIFE.TXT, LIFE.MSG]); assert.doesNotMatch(all, /시신|주검|사체|1998|10년|ten years/); assert.ok(!KIT.some(k => /매점/.test(k.t || '')));
});
test('덧붙은 상자: 재건축한 시설의 소화기 · 분전반 위에 옛 보정용 회색 상자를 달지 않는다', async () => {
  const g = await read('game.js'), f = g.slice(g.indexOf('async function fixWallMounts('), g.indexOf('[벽걸이 설비]')); assert.match(f, /q\.life \|\| (inGuard\(q\.x, q\.z, \.3\) \|\| )?inTwoStory\(q\.x, q\.z\)/);
});
test('녹음 3줄(v557): 자막 · 대본 · 음성 정보가 같은 시간표를 말하고 세 언어 번역이 있다', async () => {
  const st = await read('story.js'), M = JSON.parse(await read('voice/manifest.json')); assert.doesNotMatch(st, /하늘이 없이 졸업|10월 12일 \(오늘\)|열 시 반쯤 하늘이가 지하/); assert.ok(st.includes(M.ts_auditor.text));
  assert.match(M.nv_n26.text, /10월 19일 \(오늘\)/); assert.match(M.nv_n28.text, /일주일이 지났어/); for (const l of ['en', 'ja', 'zh']) { const L = JSON.parse(await read(`lang/${l}.json`)); for (const k of ['ts_auditor', 'nv_n26', 'nv_n28']) assert.ok(L[M[k].text] && !/[가-힣]/.test(L[M[k].text]), l + k); }
});
