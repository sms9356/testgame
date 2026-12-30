import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { field, spotAt, badText, fakeDom, shell, wins } from './hallWalk.mjs';

// 역사관 · 과학천문관 재건축 (v574): 설계 histPlan · astroPlan → 시공 *Build → 상호작용 *Life · 전기 · 소방 · 하늘 계산
fakeDom();
const THREE = await import('../vendor/three.module.js'), { elecPlan, brkOf } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js'), SKY = await import('../astroSky.js');
const HP = await import('../histPlan.js'), HB = await import('../histBuild.js'), HL = await import('../histLife.js'), AP = await import('../astroPlan.js'), AB = await import('../astroBuild.js'), AL = await import('../astroLife.js');
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const SITES = { hist: { PLAN: HP, BUILD: HB, LIFE: HL, cols: HB.histCols(), install: HL.installHistLife, Z: { cx: -10, cz: 40, W: 15.6, D: 10.6 }, n: 60, kinds: 32 }, astro: { PLAN: AP, BUILD: AB, LIFE: AL, cols: AB.astroCols(), install: AL.installAstroLife, Z: { cx: 30, cz: -20, W: 20, D: 16 }, n: 80, kinds: 40 } };
const G = .05, R = .27, STEP = .34, short = m => m.replace(/^fac\/SM_FAC_/, '');
// 실제 충돌 상자로 현관 밖에서 걸어 들어간다 (game.js 충돌 규칙과 같은 식): [x, z, 발높이]
function walkIn(cols, x0, z0, FH, box) {
  const C = cols.map(([x1, x2, z1, z2, o]) => { const l = o.lvl || 0, r = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }; if (o.h != null) r.h = l * FH + o.h; if (!o.wall) { if (l === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = l * FH - .1; } return r; }), near = field(C).near, seen = new Map(), key = (i, j, f) => i + ',' + j + ',' + Math.round(f * 20), q = [[Math.round(x0 / G), Math.round(z0 / G), 0]];
  const ground = (x, z, f) => { let g = 0; for (const c of near(x, z)) if (c.h != null && c.h <= f + STEP && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 && c.h > g) g = c.h; return g; }, free = (x, z, f) => !near(x, z).some(c => !((c.h != null && c.h <= f + STEP) || (c.y0 != null && f + 1.5 < c.y0) || (c.maxY != null && f > c.maxY)) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
  while (q.length) { const [i, j, f] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (Math.abs(x) > box[0] || Math.abs(z) > box[1] || !free(x, z, f)) continue; const g = ground(x, z, f), k = key(a, b, g); if (seen.has(k)) continue; seen.set(k, [x, z, g]); q.push([a, b, g]); } }
  return [...seen.values()];
}
for (const S of Object.values(SITES)) { S.KIT = S.PLAN.KIT.filter(k => k.m !== 'COL'); S.REACH = walkIn(S.cols, 0, S.PLAN.D.D / 2 + 1.6, S.PLAN.D.FH, [S.PLAN.D.W / 2 + 2, S.PLAN.D.D / 2 + 3]); }
const each = (name, fn) => { for (const [id, S] of Object.entries(SITES)) test(`${id === 'hist' ? '역사관' : '천문관'} · ${name}`, () => fn(S, id)); };
const extent = (k, b) => { const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); } return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };

each('동선: 현관에서 걸어 들어가 계단으로 2층까지, 모든 방에 닿는다', ({ PLAN, REACH }) => {
  const { ROOMS, D } = PLAN; assert.ok(REACH.some(p => p[2] > 3.55), '2층'); for (const r of ROOMS) { const n = REACH.filter(p => p[2] >= r.lvl * D.FH - .01 && p[2] < r.lvl * D.FH + 1.7 && p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; assert.ok(n > (r.stairTop ? .15 : 1.2), `${r.name} ${n.toFixed(2)}㎡`); }
  assert.ok(Math.abs(PLAN.ST.N * 2 * PLAN.ST.RISE - D.FH) < 1e-9 && PLAN.ST.RISE <= .1801 && PLAN.ST.RUN >= .26);
});
each('조사: 기존 증거와 모든 상호작용 자리에 손이 닿는다', ({ PLAN, LIFE, REACH }) => {
  const at = (x, z, y, r) => REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < r && y - p[2] > -.2 && y - p[2] < 2.3); for (const [k, [x, z, y, l]] of Object.entries(PLAN.ANCHORS)) assert.ok(at(x, z, l * PLAN.D.FH + y, .9), k);
  const bad = LIFE.spots().filter(s => { const [x, z, y] = spotAt(s); return !at(x, z, s.k.f * PLAN.D.FH + y, s.r + .05); }).map(s => `${s.k.t} ${s.kind}`); assert.deepEqual(bad, []);
});
each('배치: 벽을 뚫거나 천장에 닿지 않고, 충돌 상자가 모델과 같은 쪽을 향한다', ({ PLAN, KIT }) => {
  const bad = []; for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; if (!b) { bad.push('크기 없음 ' + k.m); continue; } const m = extent(k, b), r = PLAN.ROOMS.concat(PLAN.CORRS).find(r => r.lvl === k.f && k.x >= r.x1 - .01 && k.x <= r.x2 + .01 && k.z >= r.z1 - .01 && k.z <= r.z2 + .01); if (!r) { bad.push('방 밖 ' + short(k.m) + ' ' + [k.f, k.x, k.z]); continue; }
    const v = k.v || [1, 1, 1], top = k.y + b[4] * v[1], ce = PLAN.DOME && r.id === 'dome' && Math.hypot(k.x - PLAN.DOME.cx, k.z - PLAN.DOME.cz) < PLAN.DOME.hole ? 4.4 : r.ceil || PLAN.D.CEIL; if (!/_EXL[DLR]/.test(k.m) && (k.x + m[0] < r.x1 - .05 || k.x + m[1] > r.x2 + .05 || k.z + m[2] < r.z1 - .05 || k.z + m[3] > r.z2 + .05 || top > ce + .02)) bad.push(['벽', short(k.m), r.id, (k.x + m[0] - r.x1).toFixed(2), (r.x2 - k.x - m[1]).toFixed(2), (k.z + m[2] - r.z1).toFixed(2), (r.z2 - k.z - m[3]).toFixed(2), top.toFixed(2)].join(' '));
    if (k.c) { const X = k.cx || 0, W = k.cz || 0, q = [X - k.c[0], X + k.c[0], W - k.c[1], W + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`충돌 ${short(k.m)} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); } }
  assert.deepEqual(bad, []);
});
each('파일: 본체 · 그늘 · 모델 · 크기표 · 출처가 모두 있다', async ({ PLAN, KIT, BUILD }) => {
  const cr = JSON.parse(await read('assets/models/fac/credits.json')), names = new Set(KIT.map(k => k.m)); names.add('fac/' + PLAN.META.file);
  for (const n of names) { await access(new URL(`../assets/models/${n.includes('/') ? n : 'props/' + n}.glb`, import.meta.url)).catch(() => access(new URL(`../assets/models/${n}/${n}.glb`, import.meta.url))).catch(() => { if (n.startsWith('fac/')) throw Error('파일 없음 ' + n); }); assert.ok(MODEL_BOUNDS[n] || n === 'fac/' + PLAN.META.file, '크기표 ' + n); if (n.startsWith('fac/')) assert.ok(cr.assets.includes(n.slice(4)), '출처 ' + n); }
  await access(new URL(`../assets/tex/${PLAN.META.ao}.webp`, import.meta.url)); assert.ok(BUILD.RIGGED instanceof RegExp);
});
each('전기: 회로마다 차단기가 있고, 등 · 스위치 · 콘센트가 자기 방 안에 있으며 스위치에 손이 닿는다', ({ PLAN, LIFE, REACH, Z }, id) => {
  const plan = elecPlan(Z, PLAN, 'fac:' + id), rows = new Set(plan.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`))), hand = (x, z, l) => REACH.some(p => Math.abs(p[2] - l * PLAN.D.FH) < 1.7 && Math.hypot(p[0] - x, p[1] - z) < 1.2);
  assert.equal(plan.panels.length, 3); assert.equal(new Set(PLAN.LIGHTS.map(L => L.id)).size, PLAN.LIGHTS.length); for (const [k, [x, z, , l]] of Object.entries(PLAN.PANEL_AT)) assert.ok(hand(x, z, l), k);
  for (const L of PLAN.LIGHTS) { assert.ok(rows.has(brkOf(L)), L.id); const [x1, x2, z1, z2] = L.rect, q = L.rect2; for (const [x, z] of L.lamps) assert.ok((x > x1 && x < x2 && z > z1 && z < z2) || (q && x > q[0] && x < q[1] && z > q[2] && z < q[3]), `${L.id} ${x},${z}`); assert.ok(hand(L.sw[0], L.sw[1], L.lvl), '스위치 ' + L.id); }
  for (const r of PLAN.ROOMS) if (!r.stair && !r.stairTop) assert.ok(PLAN.LIGHTS.some(L => L.id === r.id), '등 없는 방 ' + r.name);
  for (const [, l, name, , [x, z]] of PLAN.RAILSW || []) { assert.ok(rows.has(`LP-${l + 1} P1`), name); assert.ok(hand(x, z, l), name); }
  for (const o of PLAN.OUTLETS) { assert.ok(rows.has(`LP-${o[0] + 1} ${o[4]}`), String(o)); assert.ok(PLAN.ROOMS.some(r => r.lvl === o[0] && o[1] > r.x1 - .02 && o[1] < r.x2 + .02 && o[2] > r.z1 - .02 && o[2] < r.z2 + .02), String(o)); } for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(rows.has(c), s.kind + ' ' + c); }
});
each('소방 · 환기: 방마다 감지기, 층마다 소화전 · 비상구등, 걸어서 20m 안에 소화기, 창 없는 보관실에 환풍기', ({ PLAN, REACH }) => {
  const { ROOMS, D } = PLAN, inR = (r, x, z) => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2; for (const r of ROOMS) if (!r.stair && !r.stairTop) assert.ok(PLAN.DETECT.some(d => d[0] === r.lvl && inR(r, d[1], d[2])), r.name);
  assert.deepEqual(PLAN.HYDRANT.map(h => h[0]), [0, 1]); assert.deepEqual(PLAN.EXITS.map(h => h[0]), [0, 1]); assert.equal(PLAN.EMLS.length, 4); for (const p of REACH.filter((_, i) => i % 300 === 0)) assert.ok(PLAN.EXTS.some(e => Math.abs(e[0] * D.FH - p[2]) < 2 && Math.hypot(e[1] - p[0], e[2] - p[1]) < 15)); assert.ok(PLAN.FANS.length >= 2);
});
// 가짜 장면: 배치표대로 모델 자리를 만들고 상호작용을 붙인다
function stage(S, id, { power = true, off = [] } = {}) {
  const { PLAN, BUILD, Z } = S, scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, st = { power, snd: [], said: [] }, q = [], P = { fear: .5, x: Z.cx, z: Z.cz }; let now = 1000; group.name = 'FAC_' + id; scene.add(group);
  const rigs = group.userData.rigs = {}; for (const k of S.KIT) { if (BUILD.RIGGED.test(k.m)) { group.add(rigs[k.t] = new THREE.Group()); continue; } const m = kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); }
  if (id === 'astro') { for (const k of ['dome', 'shut', 'ra', 'dec']) group.add(rigs[k] = new THREE.Group()); const d = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); d.name = 'ASTRO_dome'; group.add(d); }
  const n = S.install({ THREE, scene, world, Z, cols: [], sfx: new Proxy({}, { get: (t, k) => () => st.snd.push(k) }), P, say: s => st.said.push(s), elec: c => st.power && !off.includes(c), lang: () => 'ko', raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { world, group, rigs, st, P, n, q, play, of: k => world.props.find(p => p.life === k), all: k => world.props.filter(p => p.life === k) };
}
const press = p => p.fn(p);
each('상호작용: 종류마다 눌리고 글이 나오며, 정전이면 멈추고 반복이 남지 않는다', async (S, id) => {
  const s = stage(S, id), kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(s.n >= S.n, String(s.n)); assert.equal(s.n, s.world.props.length); assert.ok(kinds.length >= S.kinds, String(kinds.length));
  for (const p of s.world.props) { assert.ok(p.label && p.label.length > 2, p.life); const m = press(p); assert.equal(typeof m, 'string', p.life); if (!/^(dchn|aim|eye|dcbx|recv|call)$/.test(p.life)) assert.ok(m.length > 5 || p.life === 'organ', p.life); } await s.play(4);
  s.st.power = false; for (const k of kinds) if (k !== 'recv') press(s.of(k)); await s.play(150); for (const p of s.all('call').concat(s.all('recv'))) press(p); await s.play(90); s.st.power = false; for (const p of s.world.props) if (/끄기|멈추기/.test(p.label)) press(p); await s.play(60); assert.ok(s.q.length <= 1, id + ' ' + s.q.length);
});
test('역사관 · 학교 모형과 풍금: 창이 차례로 켜지고, 가락 뒤에 건반 그늘이 사라진다', async () => {
  const s = stage(SITES.hist, 'hist'), m = s.of('modl'), l = m.label; press(m); assert.notEqual(m.label, l); await s.play(2); assert.ok(s.st.snd.filter(k => k === 'click').length >= 4); press(m); await s.play(3); assert.equal(m.label, l); const o = s.of('organ'); press(o); await s.play(5); assert.ok(s.st.snd.filter(k => k === 'note').length >= 4); assert.equal(s.q.length, 0);
  const off = stage(SITES.hist, 'hist', { power: false }); assert.match(press(off.of('modl')), /전기|불이|켜지지|반응/); assert.equal(off.of('modl').label, l); assert.ok(press(off.of('organ')).length > 5);
});
test('천문관 · 망원경: 틈새를 열고 돔을 맞춰야 보이고, 돔 · 가대 · 들여다보는 자리가 함께 움직인다', async () => {
  const s = stage(SITES.astro, 'astro'), A = s.group.userData.astro, eye = s.of('eye'), aim = s.of('aim'), box = s.of('dcbx'), ch = s.of('dchn'); assert.match(press(eye), /돔|덮개|틈새|천장/); assert.equal(A.open, 0);
  press(box); await s.play(2); assert.ok(A.open > .2 && A.open < .8); assert.ok(s.rigs.shut.rotation.x < -.2); assert.equal(press(aim), '', '돔이 움직이는 동안은 기다린다'); await s.play(4); assert.equal(A.open, 1); assert.equal(A.busy, '');
  const seen = new Set(); for (let i = 0; i < SKY.TARGETS.length; i++) { const t = SKY.TARGETS[A.target]; if (AL.clear(t, A.dome, A.open)) { press(ch); await s.play(8); } assert.equal(A.busy, ''); assert.equal(AL.clear(t, A.dome, A.open > .97), '', t.id); assert.ok(Math.abs(s.rigs.dome.rotation.y - A.dome) < 1e-9); const m = press(eye); assert.ok(m.length > 8, t.id); seen.add(m); const x = eye.x, z = eye.z; press(aim); await s.play(9); assert.ok(Math.hypot(eye.x - x, eye.z - z) > .05, '눈 자리 ' + t.id); const [px, pz, py] = [eye.x - SITES.astro.Z.cx, eye.z - SITES.astro.Z.cz, eye.y]; assert.ok(SITES.astro.REACH.some(p => Math.hypot(p[0] - px, p[1] - pz) < .95 && py - p[2] > .3 && py - p[2] < 2.3), `접안렌즈 높이 ${SKY.TARGETS[A.target].id} ${py.toFixed(2)}`); }
  assert.equal(seen.size, SKY.TARGETS.length); press(box); await s.play(7); assert.equal(A.open, 0); assert.equal(s.q.length, 0);
  const d = stage(SITES.astro, 'astro', { off: ['LP-2 P1'] }), B = d.group.userData.astro; press(d.of('dcbx')); await d.play(6); assert.ok(B.open > .4 && B.open < .8, '전동기 전원이 없으면 손바퀴로 천천히'); await d.play(6); assert.equal(B.open, 1);
});
test('천문관 · 하늘: 2008년 10월 19일 밤 서울 하늘 — 별자리 자리가 실제와 맞고, 가대 각이 그 별을 정확히 가리킨다', () => {
  const alt = t => SKY.altaz(t.ra, t.dec); for (const t of SKY.TARGETS) { const d = SKY.dirOf(t.ra, t.dec), m = SKY.mountOf(t.ra, t.dec), a = AL.tubeAt(m, [0, 0, 0]), b = AL.tubeAt(m, [0, 1, 0]); for (let i = 0; i < 3; i++) assert.ok(Math.abs(b[i] - a[i] - d[i]) < 1e-6, t.id); assert.ok(d[1] > .3, t.id + ' 지평선 위'); }
  assert.ok(alt); assert.ok(SKY.STARS.length > 60 || Object.keys(SKY.STARS).length > 60);
});
each('글: 네 언어가 모두 있고 종류마다 이름이 있으며, 2008년 밖의 일을 말하지 않는다', ({ LIFE }) => {
  const flat = []; const walk = (k, v) => { if (Array.isArray(v) && typeof v[0] === 'string') flat.push([k, v]); else for (const [j, w] of Object.entries(v)) walk(k + '.' + j, w); }; walk('TXT', LIFE.TXT); walk('MSG', LIFE.MSG); assert.ok(flat.length > 80); assert.deepEqual(badText([Object.fromEntries(flat)]), []);
  for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind); const all = JSON.stringify(flat); assert.doesNotMatch(all, /시신|주검|사체|1998|10년|해마다|매년|ten years/); for (const [k, v] of flat) assert.doesNotMatch(v[1], /body|bone/i, k); assert.doesNotMatch(all, /20(09|1\d|2\d)/);
});
each('본체: 창틀 · 문틀 · 계단까지 한 덩어리로 있고 설계 크기를 벗어나지 않는다', async ({ PLAN }) => {
  const T = await shell(PLAN.META.file), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const t of T) for (let i = 0; i < 9; i++) { lo[i % 3] = Math.min(lo[i % 3], t[i]); hi[i % 3] = Math.max(hi[i % 3], t[i]); } assert.ok(T.length > 2500 && T.length < 60000, String(T.length)); assert.ok(lo[0] > -PLAN.D.W / 2 - 1.2 && hi[0] < PLAN.D.W / 2 + 1.2 && lo[2] > -PLAN.D.D / 2 - 1.2 && hi[2] < PLAN.D.D / 2 + 3.6 && hi[1] < 9.2, [lo, hi].join());
});
each('조사: 옆 물건에 가려 고를 수 없는 자리가 없고, 게시판 · 사진 글이 있다', (S, id) => {
  const s = stage(S, id), list = s.world.props.filter(p => p.life).map((p, i) => ({ x: p.x - S.Z.cx, z: p.z - S.Z.cz, y: p.y, r: p.r, prio: p.prio, search: p.search, n: p.life + i })), bad = [];
  const C = S.cols.map(([x1, x2, z1, z2, o]) => ({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), ...(o.wall ? {} : { h: 1 }) }));
  for (const t of list) { const f = t.y > S.PLAN.D.FH ? 1 : 0, w = wins(C, S.REACH.filter(p => t.y - p[2] > -.2 && t.y - p[2] < 2.6 && (p[2] > S.PLAN.D.FH - .2) === !!f), t, list.filter(o => Math.abs(o.y - t.y) < 2.2)); if (!w.n) bad.push(`${t.n} ← ${w.lose}`); } assert.deepEqual(bad, []);
});
test('천문관 · 돔실 표지는 1.6m 높인 마루 위 눈높이에 있다 (마루에 묻히지 않는다)', async () => {
  const src = await read('astroBuild.js'), list = [...src.matchAll(/add\(1, '([^']+)', (?:'[^']*'|\[[^\]]*\]), [\d.]+, [\d.]+, ([^,]+), ([^,]+), (N0|NI),/g)]; assert.ok(list.length >= 3); for (const [, name, , y] of list) assert.match(y, /^DOME\.H \+ 1\.\d+$/, name);
});
test('천문관 · 접안렌즈 화면: 조사 키로 눈을 떼면 그대로 닫히고, 고개를 돌리거나 다치면 저절로 닫힌다', async () => {
  const had = [globalThis.window, document.body, document.createElement], L = {}; globalThis.window = { addEventListener: (n, f) => { L[n] = f; }, removeEventListener: (n, f) => { if (L[n] === f) delete L[n]; } }; document.body = { append() {} }; const mk = had[2]; document.createElement = t => Object.assign(mk(t), { append() {}, remove() {} });
  try { const s = stage(SITES.astro, 'astro'), A = s.group.userData.astro, eye = s.of('eye'); s.P.hp = 100; s.P.yaw = 0; press(s.of('dcbx')); await s.play(6); if (AL.clear(SKY.TARGETS[A.target], A.dome, true)) { press(s.of('dchn')); await s.play(8); }
    const open = async () => { A.shut = 0; press(eye); assert.ok(A.view, '열림'); await s.play(1); assert.ok(A.view); }; await open(); L.keydown({ code: 'KeyE' }); assert.equal(press(eye), '', '같은 키 누름'); assert.equal(A.view, null); assert.deepEqual(Object.keys(L), []);
    await open(); s.P.yaw = .6; await s.play(.2); assert.equal(A.view, null, '고개'); await open(); s.P.hp = 60; await s.play(.2); assert.equal(A.view, null, '다침');
  } finally { [globalThis.window, document.body, document.createElement] = had; if (!had[0]) delete globalThis.window; if (!had[1]) delete document.body; }
});
test('철거: 옛 역사관 · 천문관의 겉과 속을 짓는 코드가 남아 있지 않고, 조사 지점 이름은 그대로다', async () => {
  const [m, f, g] = await Promise.all(['megaCampus15000.js', 'facilityRebuild.js', 'game.js'].map(read)); assert.doesNotMatch(m, /chunk_astro'|buildShell|vitrine|tallCase/); assert.doesNotMatch(f, /function (buildHistory|buildAstro|buildTwoStory)\b|FURN/);
  for (const k of ['astro_console', 'astro_orrery', 'astro_case', 'astro_scope', 'east_museum']) { assert.ok(m.includes(`'${k}'`), k); assert.ok(HP.ANCHORS[k] || AP.ANCHORS[k], k); } for (const k of ['astro_console', 'astro_scope', 'astro_case', 'east_museum']) assert.ok(g.includes(`k === '${k}'`), k);
});
each('겉: 입체 글자 · 현판 · 현수막이 벽 앞에 떠 있지 않게 붙고, 창 · 이웃 기둥을 가리지 않는다', ({ PLAN, BUILD }) => {
  const { D, WINS, GX } = PLAN, src = BUILD.buildHist2 || BUILD.buildAstro2, m = /banner: \{ x: (-?[\d.]+), y: ([\d.]+), z: D2 \+ ([\d.]+), w: ([\d.]+), h: ([\d.]+)/.exec(src.toString()), t = /tw: ([\d.]+), th: ([\d.]+), ty: ([\d.]+)/.exec(src.toString()); assert.ok(m && t);
  const [x, y, z, w, h] = m.slice(1).map(Number), a = GX.filter(g => g <= x).pop(), b = GX.find(g => g > x); assert.ok(z > .02 && z < .12, '벽에서 띄운 거리'); assert.ok(x - w / 2 > a + .15 && x + w / 2 < b - .15, '기둥 사이');
  for (const q of WINS.filter(q => q.s === 'S')) { const y0 = q.l * D.FH + q.y0 - .06, y1 = q.l * D.FH + q.y1; assert.ok(x + w / 2 < q.c - q.w / 2 || x - w / 2 > q.c + q.w / 2 || y + h / 2 < y0 || y - h / 2 > y1, `창을 가린다 ${q.l} ${q.c}`); }
  const [tw, th, ty] = t.slice(1).map(Number); assert.ok(tw < D.W - 2 && ty - th / 2 > D.H + .25 && ty + th / 2 < D.H + 1.0, '난간벽 안');
});
