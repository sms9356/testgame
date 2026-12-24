import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { boxes, walk, touch, area, spotAt, wins, fakeDom, noBounds, outside, askew, badText, stager, wiring, oldSaves, shellFit, STEP } from './hallWalk.mjs';

// 대강당 재건축 (audPlan.js 설계 · audBuild.js + hallBuild.js 시공 · audLife.js 상호작용). 콘솔 · 명찰 · 테이프 · 숨는 자리는 facilityRebuild.js 가 ANCHORS 로 옮긴다
fakeDom();
const THREE = await import('../vendor/three.module.js'), PLAN = await import('../audPlan.js'), BUILD = await import('../audBuild.js'), LIFE = await import('../audLife.js'), { RIGGED } = await import('../hallBuild.js'), { innerDoors, hallCols } = await import('../hallKit.js'), { elecPlan } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { SITE, D, IX, IZ, Y, SH, SEATS, tierH, tierX, RAMP, ROOMS, room, roomAt, floorY, EXTDOORS, ANCHORS, DETECT, HYDRANT, OUTLETS, PANELS, EXITS } = PLAN, read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const COLS = boxes(BUILD.audCols()), BOX = [-20, 24, -15, 15], REACH = walk(COLS, [22.4, 0], BOX);   // 동쪽 현관 계단 앞에서 출발

test('공간: 현관 계단을 올라 모든 방에 걸어 들어가고, 바깥문 다섯 곳이 모두 드나들 수 있다', () => {
  for (const id of ['hall', 'stg', 'wait', 'dim', 'prop', 'booth', 'lobby', 'off', 'sto', 'wcf', 'wcm']) { const r = room(id); assert.ok(r, id); const n = area(REACH, r, id === 'hall' ? null : r.y); assert.ok(n > r.area * .25, `${r.name} ${n.toFixed(1)} / ${r.area.toFixed(1)}㎡`); }
  assert.equal(EXTDOORS.length, 5); for (const e of EXTDOORS) for (const s of [-1, 1]) { const o = s * .75, [x, z] = e.s === 'W' ? [-D.W / 2 + o, e.c] : e.s === 'E' ? [D.W / 2 + o, e.c] : e.s === 'N' ? [e.c, -D.D / 2 + o] : [e.c, D.D / 2 + o]; assert.ok(REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < .35 && Math.abs(p[2] - (e.y || 0)) < .01), `${e.s} ${e.c} ${s}`); }
});
test('객석: 아홉 단을 줄마다 세 구역 모두 걸어 들어가고, 맨 위에서 무대 앞을 지나 무대 위까지 이어진다', () => {
  for (let i = 0; i < SEATS.n; i++) for (const [z0, n] of SEATS.blocks) { const P = REACH.filter(p => p[0] > tierX(i) && p[0] < tierX(i) + .55 && p[1] > z0 && p[1] < z0 + n * SEATS.pitch && Math.abs(p[2] - tierH(i)) < .01), len = new Set(P.map(p => p[1].toFixed(2))).size * .05; assert.ok(len > n * SEATS.pitch * .8, `${i + 1}줄 z ${z0}: ${len.toFixed(1)}m`); }
  assert.equal(SEATS.blocks.reduce((a, [, n]) => a + n, 0) * SEATS.n, 288); assert.ok(tierH(0) < STEP && Math.abs(tierH(SEATS.n - 1) - Y) < .001, '맨 위 단 = 로비 바닥');
  const down = walk(COLS, [14, 0, Y], BOX); assert.ok(down.some(p => p[2] === 0 && Math.hypot(p[0] + 5.5, p[1] - 3) < .2), '객석 앞'); assert.ok(down.some(p => p[2] === SH && Math.hypot(p[0] + 11, p[1]) < .3), '무대');
  const seats = PLAN.KIT.filter(k => k.sit); assert.ok(seats.length > 80); for (const k of seats) assert.ok(REACH.some(p => Math.hypot(p[0] - k.x, p[1] - k.z) < .8 && Math.abs(p[2] - k.y) < .05), `${k.x},${k.z}`);
});
test('경사로: 휠체어가 오를 수 있게 한 뼘(0.11m) 안쪽으로만 높아지고 현관 단까지 이어진다', () => {
  const x = (RAMP.x1 + RAMP.x2) / 2, L = REACH.filter(p => Math.abs(p[0] - x) < .03 && p[1] > RAMP.z1 - .6 && p[1] < RAMP.z2 + .3).sort((a, b) => a[1] - b[1]); assert.ok(L.length > 150, String(L.length)); assert.ok(L[0][2] === Y && L.at(-1)[2] < .06); for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i][2] - L[i - 1][2]) < .11, L[i].join());
  assert.ok(Y / (RAMP.z2 - RAMP.z1) <= 1 / 8 + .001, '기울기 1/8');
});
test('조사: 이야기 물건과 모든 상호작용 자리에 손이 닿는다 (벽 너머가 아니고, 걷는 사람 반지름 .32)', () => {
  const bad = []; for (const [k, r] of Object.entries({ lectern: 1.5, tag: 1.2, tape04: 1.5, auditor: 1.3, curtain: 1.0 })) { const a = ANCHORS[k]; if (!touch(COLS, REACH, a[0], a[1], k === 'curtain' ? SH + 1 : a[2], r)) bad.push(k); }
  ANCHORS.search.forEach((a, i) => { if (!touch(COLS, REACH, a[0], a[1], floorY(a[0], a[1]) + 1, 1.3)) bad.push('수색 ' + i); });
  for (const s of LIFE.spots()) { const [x, z, y] = spotAt(s); if (!touch(COLS, REACH, x, z, y, s.r - .03)) bad.push(`${s.kind}/${s.k.t}`); } for (const e of LIFE.EXTRA) if (!touch(COLS, REACH, e.lx, e.lz, e.h, e.r)) bad.push(e.kind); assert.deepEqual(bad, []);
});
test('고르기: 콘솔 · 명찰 · 테이프 · 녹음기가 옆자리에 가리지 않고, 줍고 나면 연단 · 조작대도 눌린다', () => {
  const t = (n, a, y, o = {}) => ({ n, x: a[0], z: a[1], y, r: 1.6, ...o }), S = [t('console', ANCHORS.lectern, ANCHORS.lectern[2], { r: 1.8 }), t('tag_11', ANCHORS.tag, ANCHORS.tag[2], { r: 1.8 }), t('tape_04', ANCHORS.tape04, ANCHORS.tape04[2], { r: 1.8 }), t('ts_auditor', ANCHORS.auditor, ANCHORS.auditor[2] + .1)];
  const life = LIFE.spots().filter(s => /^(podm|mixr|dimd|srck|tapes|chairS|seat|micS|mstd|cue)/.test(s.k.t)).map(s => { const [x, z, y] = spotAt(s); return { n: s.k.t, x, z, y, r: s.r }; }), all = [...S, ...life], bad = S.filter(o => wins(COLS, REACH, o, all).n < 4).map(o => o.n); bad.push(...life.filter(o => wins(COLS, REACH, o, [S[0], S[3], ...life]).n < 2).map(o => o.n)); assert.deepEqual(bad, []);
});
test('배치: 가구가 벽을 뚫거나 천장에 닿지 않고, 보이는 모양과 충돌 상자가 같은 쪽을 향한다', () => {
  assert.deepEqual(outside(PLAN, MODEL_BOUNDS), []); assert.deepEqual(askew(PLAN, MODEL_BOUNDS, /(ASE[AD]|FCHR)$/), []); const legs = innerDoors(PLAN.WALLS); assert.ok(legs.length >= 10); for (const d of legs) assert.ok(BUILD.DOORN[d.of], d.of);
});
test('모델: 본체 · 기구 모델 파일 · 크기표 · 출처가 모두 있다', async () => {
  const cr = JSON.parse(await read('assets/models/fac/credits.json')), miss = []; for (const m of new Set(PLAN.KIT.map(k => k.m))) if (m.startsWith('fac/')) { if (!cr.assets.includes(m.slice(4))) miss.push('출처 ' + m); await access(new URL(`../assets/models/${m}.glb`, import.meta.url)).catch(() => miss.push('파일 ' + m)); }
  await access(new URL(`../assets/models/fac/${PLAN.META.file}.glb`, import.meta.url)).catch(() => miss.push('본체 ' + PLAN.META.file)); await access(new URL(`../assets/tex/${PLAN.META.ao}.webp`, import.meta.url)).catch(() => miss.push('그늘 ' + PLAN.META.ao)); assert.deepEqual([...noBounds(PLAN, MODEL_BOUNDS).map(m => '크기표 ' + m), ...miss], []);
});
test('본체: 눈에 보이는 바닥 · 벽 · 문 구멍이 걷는 충돌과 맞고, 몸이 뚫고 지나가는 것이 없다', async () => {
  const { bad, n } = await shellFit(PLAN, hallCols, REACH); assert.deepEqual(bad, { floor: [], door: [], wall: [], pass: [] }); assert.ok(n.floor > 3500 && n.door > 40 && n.wall > 400, JSON.stringify(n));
});
test('철거 · 이사: 옛 대강당을 걷고 콘솔 · 명찰 · 테이프 · 숨는 자리를 새 자리로 옮긴다', async () => {
  const [f, g, l, m, s] = await Promise.all(['facilityRebuild.js', 'game.js', 'facLife.js', 'map.js', 'streetPlan.js'].map(read)); assert.match(f, /aud: AUD_SITE,/); assert.match(f, /aud: buildAud2\(audB,/); assert.match(f, /audB\.doorY = AUD_D\.Y/); assert.doesNotMatch(f, /buildAuditorium/); for (const k of ['lectern', 'tag', 'tape04', 'curtain']) assert.match(f, new RegExp('AUD_AT\\.' + k), k);
  assert.match(g, /installAudLife\(\{/); assert.doesNotMatch(l, /FAC_aud|'aud'/); assert.match(m, /box3D\(-67\.7, 29\.7, -33\.7, 53\.7/); assert.match(s, /\[-33\.7, -29\.6, 34\.6, 48\.8, 'plaza'\]/); for (const [x, z] of Object.values(ANCHORS).flatMap(a => Array.isArray(a[0]) ? a : [a]).filter((a, i) => i !== 1)) assert.ok(PLAN.inAud(x + SITE.cx, z + SITE.cz), `${x},${z}`);
});
test('자리 읽기: 객석 단 · 무대 · 로비의 바닥 높이가 맞고, 옛 대강당 안에서 저장한 자리도 막히지 않은 바닥 위로 온다', async () => {
  for (const [x, z, y] of [[-3, 0, 0], [tierX(0) + .3, 0, tierH(0)], [tierX(4) + .3, -5, tierH(4)], [10.2, 8, Y], [-11, 0, SH], [14, 0, Y], [10, 0, Y], [-12, -9.5, 0], [-15, 9.5, 0]]) assert.equal(floorY(x, z), y, `${x},${z}`);
  const S = await oldSaves(await read('game.js')); for (const [x, z] of [[-50, 36], [-50, 41], [-55, 45], [-44, 45], [-50, 51], [-57, 50]]) { const r = S(0, x, z); assert.equal(r.bld, '대강당', `${x},${z}`); assert.ok(!r.blocked, `${x},${z}`); assert.ok(r.jy >= 0 && r.jy <= Y + .01); }
});
test('글: 네 언어가 모두 있고 종류마다 이름이 있다', () => {
  assert.deepEqual(badText([LIFE.TXT, LIFE.MSG]), []); for (const s of LIFE.spots()) assert.ok(LIFE.TXT[s.kind === 'sink' ? 'tap' : s.kind], s.kind); assert.doesNotMatch(JSON.stringify([LIFE.TXT, LIFE.MSG]), /시신|주검|사체|1998|10년|ten years/);
});
const PLANE = elecPlan({ ...SITE }, PLAN, 'fac:aud'), ROWS = new Set(PLANE.panels.flatMap(p => p.rows.map(r => `${p.id} ${r[0]}`)));
test('전기: 회로마다 차단기가 있고, 등 · 스위치 · 콘센트 · 분전반이 제자리에 있다', () => {
  assert.equal(PLANE.panels.length, 2); assert.deepEqual(wiring(PLAN, ROWS, COLS, REACH), []); for (const s of LIFE.spots()) { const c = LIFE.circuitOf(s.kind, s.k.f, s.k.x, s.k.z); if (c) assert.ok(ROWS.has(c), s.kind + ' ' + c); }
  const br = new Set(PANELS.flatMap(p => p.rows.map(r => r[0]))); for (const o of OUTLETS) { assert.ok(roomAt(o[1], o[2], .02), o.join()); assert.ok(br.has(o[4]), o[4]); } for (const [k, [x, z]] of Object.entries(PLAN.PANEL_AT)) assert.ok(touch(COLS, REACH, x, z, 1.4, 1.2), k);
});
test('소방: 방마다 감지기, 어디서나 소화기 20m · 소화전 25m, 비상구마다 유도등', () => {
  for (const r of ROOMS) assert.ok(DETECT.some(d => d[1] > r.x1 && d[1] < r.x2 && d[2] > r.z1 && d[2] < r.z2), r.name); assert.equal(HYDRANT.length, 2);
  for (const p of REACH.filter((p, i) => i % 400 === 0 && Math.abs(p[0]) < IX && Math.abs(p[1]) < IZ)) { assert.ok(PLAN.EXTS.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < 20)); assert.ok(HYDRANT.some(e => Math.hypot(e[1] - p[0], e[2] - p[1]) < 25), p.join()); }
  for (const e of EXTDOORS.filter(e => e.k !== 'load')) { const [x, z] = e.s === 'W' ? [-IX, e.c] : e.s === 'E' ? [IX, e.c] : e.s === 'N' ? [e.c, -IZ] : [e.c, IZ]; assert.ok(EXITS.some(q => Math.hypot(q[1] - x, q[2] - z) < .3), `${e.s} ${e.c}`); } assert.ok(PLAN.EMLS.length >= 6);
});
test('급수 · 배수: 물 쓰는 곳마다 급수관이 오고 화장실마다 바닥 배수구가 있다', () => {
  for (const f of PLAN.FIXTURES) assert.ok(PLAN.PIPES.some(p => p.k === 'cold' && p.pts.some(q => Math.hypot(q[0] - f.x, q[2] - f.z) < .35)), f.id); for (const r of ROOMS.filter(r => r.fin === 'wet')) assert.ok(PLAN.DRAINS.some(([x, z]) => roomAt(x, z) === r), r.name);
});
const stage = stager({ THREE, PLAN, kitItem, RIGGED, root: 'FAC_aud', install: LIFE.installAudLife });
test('상호작용: 종류마다 눌리고 글이 나온다', async () => {
  const s = stage(); assert.ok(s.n > 60, String(s.n)); assert.equal(s.n, s.world.props.length); const kinds = [...new Set(s.world.props.map(p => p.life))]; assert.ok(kinds.length >= 35, String(kinds.length));
  for (const k of kinds) { const p = s.of(k); assert.ok(p.label.length > 2, k); const m = p.fn(p); assert.equal(typeof m, 'string', k); assert.ok(m.length > 5 || s.S.said.length, k + ' ' + m); await s.play(.1); }
});
test('무대 조명: 조작대를 올리면 빛이 켜지고 연단 마이크 · 스피커가 살아나며, 무대 회로를 내리면 꺼진다', async () => {
  const s = stage(), m = s.of('mixr'), p = s.of('podm'), off = p.label; m.fn(m); await s.play(4); const b = s.scene.getObjectByName('AUD_beams'); assert.ok(b.visible); assert.notEqual(p.label, off, '연단 이름이 마이크로 바뀐다'); p.fn(p); assert.ok(s.S.snd.includes('thump')); m.fn(m); await s.play(8); assert.equal(b.visible, false); assert.equal(s.q.length, 0);
  const d = stage({ off: ['LP-2 S2'] }), k = d.of('mixr'); assert.equal(k.fn(k), LIFE.MSG.noPow[0]); assert.ok(!d.scene.getObjectByName('AUD_beams')?.visible);
});
test('화재 경보: 발신기 → 경종 → 음향 정지 → 복구, 정전에도 예비전원으로 돈다', async () => {
  const s = stage({ power: false }), c = s.of('call'), r = s.of('recv'), l = r.label; assert.match(r.fn(r), /예비전원/); assert.match(c.fn(c), /경종/); await s.play(3); assert.ok(s.S.snd.includes('alarmBell')); assert.match(r.fn(r), /멎었다/); r.fn(r); assert.equal(r.label, l); await s.play(1); assert.equal(s.q.length, 0);
});
