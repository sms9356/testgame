import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { boxes, walk, touch, area, spotAt, fakeDom, noBounds, outside, askew, badText, stager, wiring, runItems, oldSaves, shellFit, STEP } from './hallWalk.mjs';

// 실내 수영장 재건축 (poolPlan.js 설계 · poolBuild.js + hallBuild.js 시공 · poolLife.js 상호작용 · world.js buildPool 이야기 자리). 물 · 배수 퍼즐은 poolRemodel.test.mjs
fakeDom();
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../poolPlan.js'), BUILD = await import('../poolBuild.js'), LIFE = await import('../poolLife.js'), { RIGGED } = await import('../hallBuild.js'), { innerDoors, hallCols } = await import('../hallKit.js'), { elecPlan } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { SITE, D, IX, IZ, Y, BASIN, ROOMS, room, roomAt, EXTDOORS, ANCHORS, DETECT, HYDRANT, OUTLETS, PANELS, EXITS } = PLAN, read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const COLS = boxes(BUILD.poolCols2()), DRY = COLS.filter(c => !c.water), BOX = [-17, 17, -23, 25], START = [1.8, 23.7];   // 남쪽 현관 계단 앞
const REACH = walk(COLS, START, BOX), DRIED = walk(DRY, START, BOX), basin = p => p[0] > BASIN.x1 && p[0] < BASIN.x2 && p[1] > BASIN.z1 && p[1] < BASIN.z2;

test('공간: 현관 계단을 올라 모든 방에 걸어 들어가고, 바깥문 네 곳이 모두 드나들 수 있다', () => {
  for (const id of ['hall', 'lobby', 'men', 'women', 'staff', 'mech', 'gear', 'warm']) { const r = room(id); assert.ok(r, id); const n = area(REACH, r, r.y); assert.ok(n > r.area * .3, `${r.name} ${n.toFixed(1)} / ${r.area.toFixed(1)}㎡`); assert.equal(r.y, id === 'mech' ? 0 : Y, id); }
  assert.equal(EXTDOORS.length, 4); for (const e of EXTDOORS) for (const s of [-1, 1]) { const o = s * .75, [x, z] = e.s === 'E' ? [D.W / 2 + o, e.c] : e.s === 'N' ? [e.c, -D.D / 2 + o] : [e.c, D.D / 2 + o]; assert.ok(REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < .35 && Math.abs(p[2] - (e.y || 0)) < .01), `${e.s} ${e.c} ${s}`); }
  const R = PLAN.RAMP; assert.ok(REACH.some(p => p[0] > R.x2 - .8 && p[0] < R.x2 && p[1] > R.z1 + .3 && p[1] < R.z2 - .3 && p[2] > 0 && p[2] < .2), '휠체어 경사로 아래쪽');
  { const c = COLS.find(c => Math.abs((c.x1 + c.x2) / 2 - ANCHORS.shaft[0]) < .02 && Math.abs((c.z1 + c.z2) / 2 - ANCHORS.shaft[1]) < .02); assert.ok(c && c.h > .5, '열린 바닥 뚜껑은 밟고 지나갈 수 없다'); }
  assert.ok(walk(DRY, [-9.0, 17.6], BOX).some(p => p[2] === Y && Math.hypot(p[0] - 1.8, p[1] - 10.2) < .2), '기계실(땅 높이) → 홀 계단');
});
test('수조: 물이 찬 동안은 한 발도 들어가지 못하고, 물을 빼면 남서 모서리 계단으로 바닥 끝까지 걸어 내려갔다가 다시 올라온다', () => {
  assert.equal(COLS.filter(c => c.water).length, 1); assert.equal(REACH.filter(p => basin(p) && p[2] < Y).length, 0); assert.equal(REACH.filter(p => p[0] > BASIN.x1 + .4 && p[0] < BASIN.x2 - .4 && p[1] > BASIN.z1 + .4 && p[1] < BASIN.z2 - .4).length, 0);
  const B = { x1: BASIN.x1, x2: BASIN.x2, z1: BASIN.z1, z2: BASIN.z2 }, low = DRIED.filter(p => basin(p) && p[2] < .3); assert.ok(area(low, B) > 210, String(area(low, B))); const h = [...new Set(low.map(p => p[2]))].sort((a, b) => a - b); assert.equal(h.length, 4, '바닥 네 토막'); assert.ok(h[0] < h[3] && h[3] < BASIN.yS);
  for (const [x, z] of [[-2.8, -15.5], [6.4, -15.5], [6.4, 8.7], [1.8, 0]]) assert.ok(low.some(p => Math.hypot(p[0] - x, p[1] - z) < .15), `${x},${z}`); assert.ok(walk(DRY, [1.8, -13.2, .06], BOX).some(p => p[1] > 21), '배수구에서 바깥까지 돌아 나온다');
  const deep = Y - .1 - h[0], shallow = Y - .1 - BASIN.yS; assert.ok(deep > shallow && deep < 1.3); assert.ok(Y > h[0] + STEP * 2, '계단이 아니면 오르내릴 수 없는 높이');
});
test('조사: 증거 · 임무 자리와 모든 상호작용 자리에 손이 닿는다 — 배수구 · 열쇠는 물을 뺀 뒤에만', () => {
  const bad = [], at = (k, r, W = REACH, C = COLS) => { const a = ANCHORS[k]; if (!touch(C, W, a[0], a[1], a[2] ?? (roomAt(a[0], a[1]) || {}).y + 1, r)) bad.push(k); };
  for (const [k, r] of Object.entries({ note10: 1.5, foot: 1.2, tape4: 1.5, tapePool: 1.2, medkit: 1.5, battery: 1.5, valve: 1.5, fuse: 1.5, q3: 1.2, shaft: 1.45, guard: 1.5, drainDeck: 1.2 })) at(k, r);
  for (const k of ['key', 'drain', 'photo']) { at(k, 1.2, DRIED, DRY); assert.ok(!touch(COLS, REACH, ANCHORS[k][0], ANCHORS[k][1], ANCHORS[k][2] ?? 1, 1.2), '물이 찼을 때 ' + k); }
  for (const a of [...ANCHORS.search, ...ANCHORS.lockers]) if (!touch(COLS, REACH, a[0], a[1], (roomAt(a[0], a[1], .25)?.y || 0) + 1, 1.3)) bad.push('수색 · 사물함 ' + a);
  for (const [tag, C, W] of [['물 참', COLS, REACH], ['물 뺌', DRY, DRIED]]) { for (const s of LIFE.spots()) { const [x, z, y] = spotAt(s); if (!touch(C, W, x, z, y, s.r - .03)) bad.push(`${tag} ${s.kind}/${s.k.t}`); } for (const e of LIFE.EXTRA) if (!touch(C, W, e.lx, e.lz, e.h, e.r)) bad.push(e.kind); } assert.deepEqual(bad, []);
});
test('배치: 가구가 벽을 뚫거나 천장에 닿지 않고, 보이는 모양과 충돌 상자가 같은 쪽을 향한다', () => {
  assert.deepEqual(outside(PLAN, MODEL_BOUNDS), []); assert.deepEqual(askew(PLAN, MODEL_BOUNDS, /PLAD$/), []); const legs = innerDoors(PLAN.WALLS); assert.ok(legs.length >= 6); for (const d of legs) assert.ok(BUILD.DOORN[d.of], d.of);
});
test('모델: 본체 · 기구 모델 파일 · 크기표 · 출처가 모두 있다', async () => {
  const cr = JSON.parse(await read('assets/models/fac/credits.json')), miss = []; for (const m of new Set(PLAN.KIT.map(k => k.m))) if (m.startsWith('fac/')) { if (!cr.assets.includes(m.slice(4))) miss.push('출처 ' + m); await access(new URL(`../assets/models/${m}.glb`, import.meta.url)).catch(() => miss.push('파일 ' + m)); }
  await access(new URL(`../assets/models/fac/${PLAN.META.file}.glb`, import.meta.url)).catch(() => miss.push('본체 ' + PLAN.META.file)); await access(new URL(`../assets/tex/${PLAN.META.ao}.webp`, import.meta.url)).catch(() => miss.push('그늘 ' + PLAN.META.ao)); assert.deepEqual([...noBounds(PLAN, MODEL_BOUNDS).map(m => '크기표 ' + m), ...miss], []);
});
test('본체: 눈에 보이는 바닥 · 벽 · 문 구멍이 걷는 충돌과 맞고, 몸이 뚫고 지나가는 것이 없다', async () => {
  const { bad, n } = await shellFit(PLAN, hallCols, DRIED); assert.deepEqual(bad, { floor: [], door: [], wall: [], pass: [] }); assert.ok(n.floor > 5000 && n.door > 30 && n.wall > 500, JSON.stringify(n));
});
test('철거 · 이사: 옛 6번 층은 빈 번호로 남고, 줍는 물건은 옛 순서 · 옛 이름표로 새 건물에 온다', async () => {
  const [w, f, g, h, e] = await Promise.all(['world.js', 'facilityRebuild.js', 'game.js', 'index.html', 'electrical.js'].map(read)), b = w.slice(w.indexOf('  const GYM_RND'), w.indexOf('  /* ---------- 본관 지하 1층 (v559')), S = await runItems(b, 'buildPool');
  assert.deepEqual(S.burn, [85580]); assert.deepEqual(S.list.map(o => o.k), ['key:pool:4', 'note:n10', 'medkit', 'locker', 'locker', 'tape:tape4', 'battery']); assert.deepEqual(S.list.map(o => o.uid).filter(Boolean), ['medkit:6:-352:410', 'tape:tape4:6:-382:283', 'battery:6:-468:488']);
  for (const o of S.list) { const [x, z] = [o.x - SITE.cx, o.z - SITE.cz], key = o.k === 'key:pool:4'; assert.equal(o.floor, 0, o.k); assert.ok(PLAN.inPool(o.x, o.z), o.k); assert.ok(o._rl, o.k); assert.ok(touch(key ? DRY : COLS, key ? DRIED : REACH, x, z, o.k === 'locker' ? Y + 1 : o.y, 1.6), o.k); if (!key) assert.ok(o.y + .1 >= Y - .01, o.k + ' 바닥 밑'); }
  assert.doesNotMatch(w + f, /floor: 6\b/); assert.doesNotMatch(g, /P\.floor === 6\b/); assert.match(f, /poolB = new Fac\(ctx, ZONES\.pool/); assert.match(f, /buildPool2\(poolB,/); assert.doesNotMatch(f, /buildShellOnly\(ctx, ZONES\.pool/); assert.match(g, /installPoolLife\(\{/); assert.doesNotMatch(h, /data-f="6"/); assert.doesNotMatch(e, /bld\('pool'/);
  for (const u of ['drain::6:-415:461', 'footprints::6:-466:469', 'hairpin:6:-376:283']) assert.ok(g.includes(`'${u}'`), u);
});
test('옛 저장: 6번 층에서 저장한 자리는 새 건물의 같은 방으로 오고, 수조 안에 저장한 자리는 물이 차 있으면 현관으로 간다', async () => {
  const S = await oldSaves(await read('game.js')); for (const [x, z, id] of [[-40, 40, 'hall'], [-37, 28, 'women'], [-46, 26, 'men'], [-55, 25, 'warm'], [-40, 48.5, 'mech'], [-55, 40, 'mech']]) { const r = S(6, x, z); assert.equal(r.floor, 0); assert.equal(r.room, id, `${x},${z}`); assert.equal(r.jy, room(id).y); assert.ok(!r.blocked, id); }
  const [bx, bz] = PLAN.siteAt([1.8, -3]), wet = S(0, bx, bz), dry = S(0, bx, bz, true); assert.equal(wet.room, 'lobby'); assert.equal(wet.jy, Y); assert.equal(dry.room, 'hall'); assert.ok(dry.jy < .3 && !dry.blocked); const k = S.keyRoom({ f: 6 }); assert.equal(k.f, 0); assert.ok(PLAN.inPool(k.x, k.z)); assert.deepEqual(S.keyRoom({ f: 8, x: 1, z: 2 }), { f: 8, x: 1, z: 2 });
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  assert.deepEqual(badText([LIFE.TXT, LIFE.MSG]), []); for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind); assert.doesNotMatch(JSON.stringify([LIFE.TXT, LIFE.MSG]), /시신|주검|사체|1998|10년|ten years/);
});
const EL = elecPlan({ ...SITE }, PLAN, 'fac:pool'), ROWS = new Set(EL.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`)));
test('전기: 회로마다 차단기가 있고, 등 · 스위치 · 콘센트가 제자리에 있으며, 물가 회로는 모두 누전차단기다', () => {
  assert.equal(EL.panels.length, 2); assert.deepEqual(wiring(PLAN, ROWS, COLS, REACH), []); for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(ROWS.has(c), s.kind + ' ' + c); }
  for (const p of PANELS) for (const r of p.rows) assert.equal(r[3], 'ELB', p.id + ' ' + r[0]); const br = new Set(PANELS.flatMap(p => p.rows.map(r => r[0]))); for (const o of OUTLETS) { assert.ok(roomAt(o[1], o[2], .02), o.join()); assert.ok(br.has(o[4]), o[4]); assert.notEqual((roomAt(o[1], o[2], .02) || {}).id, 'hall', '젖은 홀에는 콘센트가 없다'); }
  for (const [k, [x, z]] of Object.entries(PLAN.PANEL_AT)) assert.ok(touch(COLS, REACH, x, z, 1.4, 1.2), k);
});
test('소방: 방마다 감지기, 어디서나 소화기 20m · 소화전 25m, 바깥문마다 유도등', () => {
  for (const r of ROOMS) assert.ok(DETECT.some(d => d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.equal(HYDRANT.length, 2);
  for (const p of DRIED.filter((p, i) => i % 400 === 0 && Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ)) { assert.ok(PLAN.EXTS.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 20)); assert.ok(HYDRANT.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 25), p.join()); }
  for (const e of EXTDOORS) { const [x, z] = e.s === 'E' ? [IX, e.c] : e.s === 'N' ? [e.c, -IZ] : [e.c, IZ]; assert.ok(EXITS.some(q => Math.hypot(q[1] - x, q[2] - z) < .3), `${e.s} ${e.c}`); } assert.ok(PLAN.EMLS.length >= 5);
});
test('급수 · 여과: 물 쓰는 곳마다 급수관이 오고, 펌프와 여과기가 굵은 관으로 이어지고, 물 쓰는 방에 바닥 배수구가 있다', () => {
  for (const f of PLAN.FIXTURES) assert.ok(PLAN.PIPES.some(p => p.k === 'cold' && p.pts.some(q => Math.hypot(q[0] - f.x, q[2] - f.z) < .35)), f.id); assert.ok(PLAN.PIPES.some(p => p.k === 'hot')); assert.ok(PLAN.PIPES.filter(p => /^(pool|ret)$/.test(p.k) && p.r > .05).length >= 3);
  const near = (t, r) => { const k = PLAN.KIT.find(k => k.t === t); return PLAN.PIPES.some(p => /^(pool|ret)$/.test(p.k) && p.pts.some(q => Math.hypot(q[0] - k.x, q[2] - k.z) < r)); }; for (const t of ['filterA', 'filterB', 'pumpA', 'pumpB']) assert.ok(near(t, .95), t); for (const id of ['men', 'women', 'gear', 'mech']) assert.ok(PLAN.DRAINS.some(([x, z]) => (roomAt(x, z) || {}).id === id), id);
});
const make = stager({ THREE, PLAN, kitItem, RIGGED, root: 'FAC_pool', install: LIFE.installPoolLife }), stage = (o = {}) => make({ ...o, more: { water: () => ({ level: o.level ?? BASIN.full, y: o.level ?? BASIN.full }) } });
test('상호작용: 종류마다 눌리고 글이 나온다', async () => {
  const s = stage(); assert.ok(s.n > 55, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 30, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5, k); await s.play(.1); }
});
test('물에 손 넣기: 물이 있을 때와 빠졌을 때 말이 다르다', async () => {
  const w = stage(), d = stage({ level: BASIN.empty }), a = w.of('ladr'), b = d.of('ladr'), dry = LIFE.MSG.ladrDry[0]; assert.notEqual(a.fn(a), dry); assert.ok(w.S.snd.includes('drip')); assert.equal(b.fn(b), dry); await w.play(5); assert.equal(w.q.length, 0, '물결이 사라지면 반복도 끝난다');
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(r.fn(r), /멎었다/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
test('차단기: 순환 펌프 1 회로만 내리면 그 펌프만 멈춘다 · 온기실 난로는 자기 회로를 쓴다', () => {
  const s = stage({ off: ['LP-2 P1'] }), [a, b] = s.all('pump').sort((p, q) => p.z - q.z), no = LIFE.MSG.noPow[0]; assert.equal(a.fn(a), no); assert.notEqual(b.fn(b), no); const w = stage({ off: ['LP-2 P4'] }).of('warm'); assert.equal(w.fn(w), no);
});
