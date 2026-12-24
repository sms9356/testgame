import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { boxes, walk, touch, area, spotAt, wins, fakeDom, noBounds, outside, askew, badText, stager, wiring, runItems, oldSaves, shellFit, G } from './hallWalk.mjs';

// 체육관 재건축 (gymPlan.js 설계 · gymBuild.js + hallBuild.js 시공 · gymLife.js 상호작용 · world.js buildGym 이야기 자리)
fakeDom();
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../gymPlan.js'), BUILD = await import('../gymBuild.js'), LIFE = await import('../gymLife.js'), { RIGGED } = await import('../hallBuild.js'), { innerDoors, hallCols } = await import('../hallKit.js'), { elecPlan } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { SITE, D, IX, IZ, LN, ROOMS, room, roomAt, STAND, EXTDOORS, ANCHORS, DETECT, HYDRANT, OUTLETS, PANELS, EXITS } = PLAN, read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const COLS = boxes(BUILD.gymCols()); COLS.push({ x1: ANCHORS.dial[0] - .16, x2: ANCHORS.dial[0] + .16, z1: ANCHORS.dial[1] - .22, z2: ANCHORS.dial[1] + .22, h: 1.16 });   // 다이얼 기구함 받침대 (game.js)
const BOX = [-17, 17, -23, 23], REACH = walk(COLS, [-15.2, 15.3], BOX);   // 서쪽 현관 앞에서 출발

test('공간: 현관에서 모든 방에 걸어 들어가고, 바깥문 다섯 곳이 모두 드나들 수 있다', () => {
  for (const id of ['hall', 'stg', 'swg', 'ctl', 'lobby', 'pe', 'wcm', 'wcf', 'chg', 'sto']) { const r = room(id); assert.ok(r, id); const n = area(REACH, r, r.y); assert.ok(n > r.area * .3, `${r.name} ${n.toFixed(1)} / ${r.area.toFixed(1)}㎡`); }
  assert.ok(area(REACH, room('hall'), 0) > 500, '코트'); assert.equal(room('stg').y, LN.SH); assert.equal(EXTDOORS.length, 5);
  for (const e of EXTDOORS) for (const s of [-1, 1]) { const o = s * .8, [x, z] = e.s === 'W' ? [-D.W / 2 + o, e.c] : e.s === 'E' ? [D.W / 2 + o, e.c] : e.s === 'N' ? [e.c, -D.D / 2 + o] : [e.c, D.D / 2 + o]; assert.ok(REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < .3), `${e.s} ${e.c} ${s}`); }
});
test('관중석: 네 단을 단마다 세 구역 모두 걸어 올라가고, 맨 위에서 코트까지 걸어 내려온다', () => {
  const Z = [[STAND.z1, STAND.ais[0][0]], [STAND.ais[0][1], STAND.ais[1][0]], [STAND.ais[1][1], STAND.z2]]; assert.equal(STAND.tiers, 4);
  for (let i = 1; i <= 4; i++) for (const [z1, z2] of Z) { const y = STAND.rise * i, P = REACH.filter(p => p[0] > STAND.x0 && p[0] < IX && p[1] > z1 + .3 && p[1] < z2 - .3 && Math.abs(p[2] - y) < .01), len = new Set(P.map(p => p[1].toFixed(2))).size * G; assert.ok(len > (z2 - z1) * .8, `${i}단 z ${z1}: ${len.toFixed(1)}m`); }
  const back = walk(COLS, [IX - .72, 0, STAND.rise * 4], BOX); assert.ok(back.some(p => p[2] === 0 && Math.hypot(p[0] - PLAN.COURT.cx, p[1] - PLAN.COURT.cz) < .2)); assert.ok(!REACH.some(p => p[2] > STAND.rise * 4 + .01), '좌석 위로 걸어 올라서지 않는다');
});
test('조사: 증거 · 임무 자리와 모든 상호작용 자리에 손이 닿는다 (벽 너머가 아니고, 걷는 사람 반지름 .32)', () => {
  const bad = []; for (const [k, r] of Object.entries({ key: 1.5, note: 1.5, tapePe: 1.5, tapePe2: 1.5, photo: 1.5, medkit: 1.5, battery: 1.5, dial: 1.5, hoop: 1.5, booth: 1.5, guardBox: 1.35, vent: 1.2, under: 1.2, stage: 1.2, locker: 1.3, lockerIn: 1.0 })) { const a = ANCHORS[k]; if (!touch(COLS, REACH, a[0], a[1], k === 'photo' ? LN.SH : a[2] ?? 1, r)) bad.push(k); }
  ANCHORS.search.forEach((a, i) => { if (!touch(COLS, REACH, a[0], a[1], (roomAt(a[0], a[1], .25)?.y || 0) + 1, 1.3)) bad.push('수색 ' + i); });
  for (const s of LIFE.spots()) { const [x, z, y] = spotAt(s); if (!touch(COLS, REACH, x, z, y, s.r - .03)) bad.push(`${s.kind}/${s.k.t}`); } for (const e of LIFE.EXTRA) if (!touch(COLS, REACH, e.lx, e.lz, e.h, e.r)) bad.push(e.kind); assert.deepEqual(bad, []);
});
test('고르기: 붙어 있는 자리끼리 가리지 않는다 — 이야기 물건을 먼저 줍고 나면 녹음기 · 책상 · 사물함도 눌린다', () => {
  const t = (n, a, y, o = {}) => ({ n, x: a[0], z: a[1], y, ...o }), items = [t('key', ANCHORS.key, .746, { item: 1 }), t('n9', ANCHORS.note, .756, { item: 1 }), t('p2', ANCHORS.photo, 1, { item: 1 })], tapes = [t('tape_pe', [-10.9, 8.04], .754), t('ts_pe2', [-10.95, 8.44], .754)], dial = t('dial', ANCHORS.dial, 1, { prio: .2 }), rest = [t('guardBox', [-9.4, 6.265], 1.35, { r: 1.4, prio: .2 }), ...ANCHORS.search.map((a, i) => t('search' + i, a, (roomAt(a[0], a[1], .25)?.y || 0) + 1, { search: 1, prio: .3 }))];
  const life = LIFE.spots().filter(s => /^(pdesk|pcP|phoneP|files|lockP|sofaP|plan|rackS|vent|podium|broom|chairs)/.test(s.k.t)).map(s => { const [x, z, y] = spotAt(s); return { n: s.k.t, x, z, y, r: s.r }; });
  const first = [...items, ...tapes, dial, ...rest, ...life], bad = [...items, dial, ...rest].filter(o => wins(COLS, REACH, o, first).n < 4).map(o => o.n), later = [...tapes, ...life]; bad.push(...later.filter(o => wins(COLS, REACH, o, later).n < 2).map(o => o.n + ' (뒤)')); assert.deepEqual(bad, []);
});
test('배치: 가구가 벽을 뚫거나 천장에 닿지 않고, 보이는 모양과 충돌 상자가 같은 쪽을 향한다', () => {
  assert.deepEqual(outside(PLAN, MODEL_BOUNDS), []); assert.deepEqual(askew(PLAN, MODEL_BOUNDS, /GSE[AYD]$/), []); const legs = innerDoors(PLAN.WALLS); assert.ok(legs.length >= 9); for (const d of legs) assert.ok(BUILD.DOORN[d.of], d.of);
});
test('모델: 본체 · 기구 모델 파일 · 크기표 · 출처가 모두 있다', async () => {
  const cr = JSON.parse(await read('assets/models/fac/credits.json')), miss = []; for (const m of new Set(PLAN.KIT.map(k => k.m))) if (m.startsWith('fac/')) { if (!cr.assets.includes(m.slice(4))) miss.push('출처 ' + m); await access(new URL(`../assets/models/${m}.glb`, import.meta.url)).catch(() => miss.push('파일 ' + m)); }
  await access(new URL(`../assets/models/fac/${PLAN.META.file}.glb`, import.meta.url)).catch(() => miss.push('본체 ' + PLAN.META.file)); await access(new URL(`../assets/tex/${PLAN.META.ao}.webp`, import.meta.url)).catch(() => miss.push('그늘 ' + PLAN.META.ao)); assert.deepEqual([...noBounds(PLAN, MODEL_BOUNDS).map(m => '크기표 ' + m), ...miss], []);
});
test('본체: 눈에 보이는 바닥 · 벽 · 문 구멍이 걷는 충돌과 맞고, 몸이 뚫고 지나가는 것이 없다', async () => {
  const { bad, n } = await shellFit(PLAN, hallCols, REACH); assert.deepEqual(bad, { floor: [], door: [], wall: [], pass: [] }); assert.ok(n.floor > 6000 && n.door > 45 && n.wall > 600, JSON.stringify(n));
});
test('철거 · 이사: 옛 5번 층은 빈 번호로 남고, 줍는 물건은 옛 순서 · 옛 이름표로 새 건물에 온다', async () => {
  const [w, f, g, h, e] = await Promise.all(['world.js', 'facilityRebuild.js', 'game.js', 'index.html', 'electrical.js'].map(read)), b = w.slice(w.indexOf('  const GYM_RND'), w.indexOf('  /* ---------- 본관 지하 1층 (v559')); assert.match(b, /GYM_RND = 17351, POOL_RND = 85580;/, '뒤에 짓는 것들의 난수 흐름');
  const S = await runItems(b, 'buildGym'); assert.deepEqual(S.burn, [17351]); assert.deepEqual(S.list.map(o => o.k), ['key:gym:3', 'note:n9', 'tape:tape_pe', 'tape:ts_pe2', 'photo:p2', 'locker', 'medkit', 'battery']); assert.deepEqual(S.list.map(o => o.uid).filter(Boolean), ['tape:tape_pe:5:296:217', 'tape:ts_pe2:5:291:224', 'medkit:5:335:280', 'battery:5:425:284']);
  for (const o of S.list) { assert.equal(o.floor, 0, o.k); assert.ok(PLAN.inGym(o.x, o.z), o.k); assert.ok(o._rl, o.k + ' 옛 구역 옮기기에서 뺀다'); const y = o.k === 'locker' ? 1 : o.y; assert.ok(touch(COLS, REACH, o.x - SITE.cx, o.z - SITE.cz, y, 1.6), o.k); }
  assert.doesNotMatch(w + f + g, /floor: 5\b/); assert.doesNotMatch(g, /P\.floor === 5\b/); assert.match(f, /gymB = new Fac\(ctx, ZONES\.gym/); assert.match(f, /buildGym2\(gymB,/); assert.doesNotMatch(f, /buildShellOnly\(ctx, ZONES\.gym/); assert.match(g, /installGymLife\(\{/); assert.doesNotMatch(h, /data-f="5"/); assert.doesNotMatch(e, /bld\('gym'/); assert.match(g, /uid: 'lock::5:292:206'/); assert.match(g, /code: '2247'/);
});
test('옛 저장: 5번 층에서 저장한 자리는 새 건물의 같은 방, 막히지 않은 바닥 위로 온다', async () => {
  const S = await oldSaves(await read('game.js')); for (const [x, z, id] of [[38, 10, 'stg'], [45, 27, 'ctl'], [24, 15, 'pe'], [24, 22, 'sto'], [38, 20, 'hall'], [30, 30, 'hall']]) { const r = S(5, x, z); assert.equal(r.floor, 0); assert.equal(r.room, id, `${x},${z}`); assert.equal(r.jy, room(id).y); assert.ok(!r.blocked, id); }
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  assert.deepEqual(badText([LIFE.TXT, LIFE.MSG]), []); for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind); assert.doesNotMatch(JSON.stringify([LIFE.TXT, LIFE.MSG]), /시신|주검|사체|1998|10년|ten years/);
});
const PLANE = elecPlan({ ...SITE }, PLAN, 'fac:gym'), ROWS = new Set(PLANE.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`)));
test('전기: 회로마다 차단기가 있고, 등 · 스위치 · 콘센트 · 분전반이 제자리에 있다', () => {
  assert.equal(PLANE.panels.length, 2); assert.deepEqual(wiring(PLAN, ROWS, COLS, REACH), []); for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(ROWS.has(c), s.kind + ' ' + c); }
  const br = new Set(PANELS.flatMap(p => p.rows.map(r => r[0]))); for (const o of OUTLETS) { assert.ok(roomAt(o[1], o[2], .02), o.join()); assert.ok(br.has(o[4]), o[4]); } for (const [k, [x, z]] of Object.entries(PLAN.PANEL_AT)) assert.ok(touch(COLS, REACH, x, z, 1.4, 1.2), k);
  assert.ok(PLAN.LIGHTS.filter(l => l.hi).length === 3 && PLAN.LIGHTS.filter(l => l.hi).every(l => l.br[0] === 'H'), '홀 고천장등은 세 회로');
});
test('소방: 방마다 감지기, 어디서나 소화기 20m · 소화전 25m, 비상구마다 유도등', () => {
  for (const r of ROOMS) assert.ok(DETECT.some(d => d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.equal(HYDRANT.length, 2);
  for (const p of REACH.filter((p, i) => i % 400 === 0 && Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ)) { assert.ok(PLAN.EXTS.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 20)); assert.ok(HYDRANT.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 25), p.join()); }
  for (const e of EXTDOORS) { const [x, z] = e.s === 'W' ? [-IX, e.c] : e.s === 'E' ? [IX, e.c] : e.s === 'N' ? [e.c, -IZ] : [e.c, IZ]; assert.ok(EXITS.some(q => Math.hypot(q[1] - x, q[2] - z) < .3), `${e.s} ${e.c}`); } assert.ok(PLAN.EMLS.length >= 6);
});
test('급수 · 배수: 물 쓰는 곳마다 급수관이 오고 물 쓰는 방마다 바닥 배수구가 있다', () => {
  for (const f of PLAN.FIXTURES) assert.ok(PLAN.PIPES.some(p => p.k === 'cold' && p.pts.some(q => Math.hypot(q[0] - f.x, q[2] - f.z) < .35)), f.id); assert.ok(PLAN.PIPES.some(p => p.k === 'hot')); for (const r of ROOMS.filter(r => r.fin === 'wet')) assert.ok(PLAN.DRAINS.some(([x, z]) => roomAt(x, z) === r), r.name);
});
const stage = stager({ THREE, PLAN, kitItem, RIGGED, root: 'FAC_gym', install: LIFE.installGymLife });
test('상호작용: 종류마다 눌리고 글이 나온다', async () => {
  const s = stage(); assert.ok(s.n > 60, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 40, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5 || s.S.said.length, k + ' ' + m); await s.play(.1); }
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(r.fn(r), /멎었다/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
test('차단기: 전광판 회로만 내리면 전광판만 꺼진다 · 던진 공은 굴러 멈추고 반복이 끝난다', async () => {
  const s = stage({ off: ['LP-2 F1'] }), e = s.of('esb'), m = s.of('mixg'); assert.equal(e.fn(e), LIFE.MSG.noPow[0]); assert.notEqual(m.fn(m), LIFE.MSG.noPow[0]);
  const b = stage(), h = b.of('hoop'), a = b.of('ball'); assert.equal(h.fn(h), LIFE.MSG.hoopNo[0], '공을 꺼내야 던진다'); a.fn(a); h.fn(h); await b.play(.1); assert.equal(b.scene.getObjectByName('GYM_ball').visible, true); await b.play(30); assert.equal(b.scene.getObjectByName('GYM_ball').visible, false); assert.equal(b.q.length, 0);
});
