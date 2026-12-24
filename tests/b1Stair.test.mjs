import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

// 본관 지하 계단실 재설계 (v560): 1층 쪽 1.8m 구덩이 · 순간이동 철문 · 지하 쪽 콘크리트 계단을 철거하고, 1층 복도에서 지하 1층 전실까지 이어진 계단 한 벌로 다시 지었다
//   설계 b1Stair.js · 시공 b1StairBuild.js — 실제로 걸어 보는 시험은 b1StairWalk.test.mjs
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), ST = await import('../b1Stair.js'), PLAN = await import('../b1Plan.js'), BUILD = await import('../b1StairBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { S, DOOR, GATE, GATE_COL, PASS, KIT, SIGNS, LAMPS, RAILS, PIPES, OFF, toB1, toMain } = ST, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8'), [g, rg, w, geo] = await Promise.all(['game.js', 'rebuildGame.js', 'world.js', 'b1StairGeom.js'].map(read));
const fn = (src, name) => { const i = src.indexOf(`function ${name}(`); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}', i) + 2); };

test('치수: 한 층(3.6m)을 열두 단씩 두 번에 잇고, 학교 계단 기준(단 높이 16cm 이하 · 너비 26cm 이상)을 지킨다', () => {
  near(2 * S.N * S.RISE, S.H); near(S.BOT, -S.H); near(S.LAND, S.BOT / 2); near(S.N * S.RUN, S.zB - S.zA); near(OFF.y, S.BOT); assert.ok(S.RISE <= .16 && S.RUN >= .26); const p = 2 * S.RISE + S.RUN; assert.ok(p >= .6 && p <= .66);
  assert.ok(S.p1 - S.x1 >= 1.5 && S.x2 - S.p2 >= 1.5 && S.zS - S.zB >= 1.5); near(ST.step1(S.zA + .01), -S.RISE); near(ST.step1(S.zB), S.LAND); near(ST.step2(S.zB - .01), S.LAND - S.RISE); near(ST.step2(S.zA), S.BOT);
  for (const r of RAILS) for (const [z, y] of r.pts) { const f = r.x > 4.5 ? ST.nose1(Math.min(S.zB, Math.max(S.zA, z))) : ST.nose2(Math.min(S.zB, Math.max(S.zA, z))); near(y - f, .85, .02); }   // 손스침 높이
});
test('자리: 지하 1층은 본관을 옮기기만 한 좌표라, 전실 방화문과 지하 복도 방화문이 같은 문이다', () => {
  assert.deepEqual(toB1(DOOR.x, DOOR.z), [PLAN.STAIR_DOOR.x, PLAN.STAIR_DOOR.z]); assert.deepEqual(toMain(...toB1(3.21, -.4)), [3.21, -.4]); assert.equal(DOOR.w, PLAN.STAIR_DOOR.w); assert.equal(DOOR.h, PLAN.STAIR_DOOR.h);
  const a = BUILD.doorStand('hall'), b = BUILD.doorStand('corr'); assert.equal(a.floor, 0); assert.equal(a.sh, S.BOT); assert.equal(b.floor, 4); near(toB1(a.x, a.z)[0], b.x);
  assert.ok(a.z - DOOR.z > .7 && toB1(DOOR.x, DOOR.z)[1] - b.z > .6, '문 앞뒤로 갈라 선다'); assert.notEqual(a.yaw, b.yaw);   // 지나온 문을 바라보는 방향 (등지고 눌렀을 때만 쓴다)
  const q = PLAN.STAIR, [x1, z1] = toB1(S.x1, S.zN), [x2, z2] = toB1(S.x2, S.zS); assert.ok(q.x1 <= x1 && q.x2 >= x2 && q.z1 <= z1 && q.z2 >= z2, '지하 평면의 계단실 칸'); assert.equal(PLAN.b1RoomAt(0, 5).type, 'stair');
});
test('철거: 구덩이 · 순간이동 문 · 지하 쪽 콘크리트 계단 · 바닥 오려내기 코드가 남아 있지 않다', () => {
  for (const [n, s] of Object.entries({ g, rg, w, geo })) assert.doesNotMatch(s.replace(/(^|\s)\/\/[^\n]*/g, ''), /b1PourBoxes|B1PIT|pitClip|clipFloor|R\.b1Door\b|RBG\.b1Door\b|b1Return|stairSpawnB1|B1D\.newGate|stairRoom\(0/, n);
  assert.doesNotMatch(g.match(/const STAIRS = \{[^\n]*/)[0], /\b4\b/); assert.match(rg, /const inWell|inWell, below/);
});
test('쇠창살 문: 닫히면 동쪽 비행 너비를 다 막고, 열리면 한 사람이 지나갈 틈이 남는다', () => {
  const c = GATE_COL.closed[0]; assert.ok(c.x1 <= S.p2 && c.x2 >= S.x2 && c.z1 < GATE.z && c.z2 > GATE.z && c.y2 > 2 && c.y1 < 0); assert.ok(GATE.z < S.zA, '첫 단 앞');
  const [fix, leaf] = GATE_COL.open; assert.ok(fix.x1 - leaf.x2 >= 1.0, `열린 폭 ${(fix.x1 - leaf.x2).toFixed(2)}`); assert.ok(GATE.len < S.zB - GATE.z && leaf.z2 < S.zB, '문짝은 비행 안에 머문다');
  assert.match(g, /const inside = RBG && RBG\.inPit\(P\.x, P\.z\) && P\.z > B1_GATE\.z;/); assert.match(g, /if \(!got\[0\] && !inside\) \{ sfx\.clank\(\);/, '열쇠 없이는 1층에서 열리지 않는다'); assert.match(g, /Object\.assign\(FL, d\.progress\.FL \|\| \{\}\); B1D\.sync\(\);/, '저장을 불러오면 문 상태를 맞춘다');
  const prop = g.match(/const prop = \{ kind: 'b1door'[^\n]*/)[0]; for (const k of ['floor: 0', 'rbY: 0', '_rb: true', '_rf: true', '_eq: true']) assert.ok(prop.includes(k), k);
});
test('방화문: 누르면 문짝이 열리고 같은 문의 건너편에 선다 (보던 방향 그대로) · 등지고 눌렀을 때만 돌려 세운다', () => {
  const src = fn(g, 'passFireDoor'), run = (side, yaw) => { const T = [], log = [], P = { x: 0, z: 0, floor: side === 'hall' ? 0 : 4, yaw, pitch: .1 }, sfx = { doorHinge: () => log.push('hinge'), doorBang: () => log.push('bang') }, el = { style: {} };
    const f = new Function('P', 'RBG', '$', 'sfx', 'triggerInteractAnim', 'arriveAt', 'setTimeout', `let state = 'playing'; ${src}; return { go: passFireDoor, st: () => state };`)(P, { b1: { swing: (...a) => log.push(a.join()) } }, () => el, sfx, noop, (to, l) => { Object.assign(P, { floor: to.floor, x: to.x, z: to.z, sh: to.sh ?? null }); log.push('arrive ' + l); }, (q, ms) => T.push([ms, q]));
    const to = BUILD.doorStand(side === 'hall' ? 'corr' : 'hall'); f.go({ fire: side, to }); assert.equal(f.st(), 'trans'); let now = 0; while (T.length) { T.sort((a, b) => a[0] - b[0]); const [ms, q] = T.shift(), n = T.length; now = ms; q(); for (let i = n; i < T.length; i++) T[i][0] += now; } assert.equal(f.st(), 'playing'); return { P, log }; };
  const a = run('hall', .3); assert.equal(a.P.floor, 4); near(a.P.x, PASS.corr.x); near(a.P.z, PASS.corr.z); assert.equal(a.P.yaw, .3); assert.ok(a.log.indexOf('hall,true') < a.log.indexOf('arrive null') && a.log.includes('corr,true,true') && a.log.includes('corr,false') && a.log.at(-1) === 'bang', a.log.join(' | '));
  const b = run('corr', 0); assert.equal(b.P.floor, 0); assert.equal(b.P.sh, S.BOT); assert.equal(b.P.yaw, PASS.hall.yaw, '문을 등지고 눌렀다'); assert.ok(b.log.includes('arrive 본관 지하 계단실'));
  assert.match(g, /if \(d\.fire\) \{ passFireDoor\(d\); return; \}/); const p = rg.match(/R\.b1Pass = \{[^\n]*/)[0]; assert.match(p, /hall: \{ floor: 0,[^}]*_rb: true/); assert.match(p, /rbY: h\.sh/); assert.match(p, /fire: 'hall'/); assert.match(p, /fire: 'corr'/);
});
test('길 안내: 1층에서는 쇠창살 문, 계단실에서는 방화문이나 올라가는 쪽, 지하에서 나갈 때는 지하 쪽 방화문을 가리킨다', () => {
  const src = fn(g, 'b1Way'), at = (P, l, open = true, key = true) => new Function('P', 'RBG', 'FL', 'got', 'floors', 'FLOOR_LABEL', 'B1_CORR', 'B1_GATE', 'B1_FIRE', 'B1_ST', `${src}; return b1Way(${JSON.stringify(l)});`)(P, { b1: {}, b1Stairs: (x, z, y) => ST.below(x, z, y) }, { b1Open: open }, [key], { 4: { y0: -30 } }, { 4: '지하 B1' }, PLAN.STAIR_DOOR, GATE, DOOR, S);
  const down = { f: 4, x: 20, z: 0 }, up = { f: 0, x: 0, z: 40 }; let q = at({ floor: 0, x: 0, z: -2, sh: 0 }, down); near(q.x, GATE.x); near(q.z, GATE.z); assert.match(q.t, /내려가기/); assert.match(at({ floor: 0, x: 0, z: -2, sh: 0 }, down, false, false).t, /잠겨 있다/); assert.match(at({ floor: 0, x: 0, z: -2, sh: 0 }, down, false, true).t, /철문 열기/);
  q = at({ floor: 0, x: 5, z: -1, sh: S.BOT }, down); near(q.x, DOOR.x); near(q.z, DOOR.z); q = at({ floor: 0, x: 5, z: -1, sh: S.BOT }, up); near(q.z, GATE.z); assert.match(q.t, /올라가기/); q = at({ floor: 4, x: 20, z: 0, sh: 0 }, up); near(q.x, PLAN.STAIR_DOOR.x); assert.equal(at({ floor: 4, x: 20, z: 0, sh: 0 }, down), null); assert.equal(at({ floor: 0, x: 0, z: 30, sh: 0 }, up), null);
});
test('저장 자리: 옛 구덩이나 그 둘레 바닥에서 저장한 파일은 새 단 위로, 열쇠로 열기 전이면 철문 앞 복도로 옮긴다', () => {
  const src = g.slice(g.indexOf("  if (P.floor === 0 && ((P.sh || 0) < -.05"), g.indexOf('  { const s = P.floor === 4 && b1Safe('));
  const go = (P, open) => { new Function('P', 'RBG', 'd', 'b1StairFloor', 'B1_GATE', 'B1_ST', src)(P, { inPit: ST.inWell }, { progress: { FL: { b1Open: open } } }, ST.floorAt, GATE, S); return P; }, at = (x, z, sh) => ({ floor: 0, x, z, sh });
  for (const [x, z, sh] of [[5.4, 2.4, -1.1], [5.4, 3.6, -1.8], [6.6, 1.4, 0], [5.4, .8, 0], [3, 4.9, 0]]) { const o = go(at(x, z, sh), true); assert.ok(o.sh <= 0 && Math.abs(o.sh - ST.floorAt(o.x, o.z)) < 1e-9, `${x},${z} → ${o.sh}`); assert.ok(ST.inWell(o.x, o.z)); const c = go(at(x, z, sh), false); assert.equal(c.sh, 0); assert.ok(c.z < GATE.z - .5 && !ST.below(c.x, c.z, c.sh), `잠긴 채 ${c.x},${c.z}`); }
  for (const z of [.425, .44, .449]) { const o = go(at(5.3, z, 0), true); assert.deepEqual([o.x, o.z, o.sh], [5.3, z, 0], '열린 창살문 문턱은 1층 바닥'); const b = go(at(5.3, z, S.BOT), true); assert.equal(b.sh, S.BOT, '그 아래 전실은 전실'); }
  for (const [x, z, sh] of [[3, 1.2, .45], [5.4, -1, 0], [3, 4.9, 1.8], [5.8, 2, 2.7]]) { const o = go(at(x, z, sh), false); assert.deepEqual([o.x, o.z, o.sh], [x, z, sh], '위층 계단 · 복도는 그대로'); }
});
test('민아가 올라올 때: 걸을 수 있는 복도 칸에 설 때까지 발자취로 걷고, 위층 등은 한 단에 확 바뀌지 않는다', async () => {
  const { climbing } = await import('../npcAI.js'), at = (x, y, z, free = false) => climbing({ x, y, z }, ST.inWell, () => free);
  assert.ok(at(6, -1.8, 4.5) && at(6, -.15, .6) && at(6, -.15, .6, true), '단 위'); assert.ok(at(6, 0, .42), '창살문 문턱'); assert.ok(!at(6, 0, -.3, true), '복도 칸'); assert.ok(!at(3, .6, 1.5) && !at(3, 1.8, 5), '위층 계단'); assert.ok(!at(12, 0, 0), '다른 복도'); assert.ok(!climbing({ x: 6, y: -1, z: 2 }, null, () => true));
  assert.equal(ST.lampDim(0), 0); assert.equal(ST.lampDim(S.BOT), 1); assert.equal(ST.lampDim(S.LAND), 0, '복도가 보이는 첫째 비행 · 계단참'); let p = 0; for (let i = 0; i <= 24; i++) { const v = ST.lampDim(-S.RISE * i); assert.ok(v >= p && v - p < .17, `${i}단 ${p} → ${v}`); p = v; } assert.match(rg, /l\.userData\.dim = dim/); const gm = await read('game.js'); assert.match(gm, /p\.intensity = 7 \* k \* \(1 - b1Dim\)/, '예전 등도 같은 만큼 줄인다'); assert.match(gm, /baseLamps = b1Dim >= 1 \? \[\]/); const pf = await read('perfStabilizer.js'); assert.match(pf, /l\.intensity \* \(1 - \(l\.userData\.dim \|\| 0\)\)/); assert.doesNotMatch(pf + rg, /userData\.mute/);
});
test('시공: 모델 · 크기표 · 본체 · 그늘 그림이 모두 있고, 소품이 전실 벽을 뚫거나 문 여는 자리를 막지 않는다', async () => {
  const cr = JSON.parse(await read('assets/models/fac/credits.json')); for (const f of ['fac/SM_FAC_GATF', 'fac/SM_FAC_GATL', 'fac/SM_FAC_GATK', DOOR.m, ...KIT.map(k => k.m)]) { assert.ok(MODEL_BOUNDS[f], f); if (f.includes('/')) await access(new URL(`../assets/models/${f}.glb`, import.meta.url)); if (f.startsWith('fac/')) assert.ok(cr.assets.includes(f.slice(4)), f); }
  await access(new URL('../assets/models/fac/SM_FAC_B1ST.glb', import.meta.url)); await access(new URL('../assets/tex/b1st_ao.webp', import.meta.url));
  for (const k of KIT) assert.ok(k.c || k.t, `${k.m}: 저사양에서 빠지면 조사 지점만 남는다`);
  for (const k of KIT) { const b = MODEL_BOUNDS[k.m], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0], b[3]]) for (const z of [b[2], b[5]]) { xs.push(k.x + x * c + z * s); zs.push(k.z + z * c - x * s); } const q = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    assert.ok(q[0] > S.x1 - .03 && q[1] < S.x2 + .03 && q[2] > S.zN - .03 && q[3] < S.zS + .03, `${k.m} ${q.map(v => v.toFixed(2))}`); if (k.c) assert.ok(!(q[0] < DOOR.x + DOOR.w / 2 && q[1] > DOOR.x - DOOR.w / 2 && q[2] < DOOR.z + DOOR.lw + .06), `${k.m} 방화문 앞`); }
  for (const p of PIPES) for (const [x, y, z] of p.pts) assert.ok(x > S.x1 && x < S.x2 && y >= S.BOT && z >= S.zN && z <= S.zS, `${p.k} ${x},${y},${z}`);
});
test('표지 · 얼룩: 글자판과 얼룩이 벽면 안에 붙고 문 구멍 위로 넘어가지 않는다 · 글은 네 나라 말', async () => {
  for (const [t, , sw, sh, x, y, z] of SIGNS) { assert.ok(x - sw / 2 > S.x1 && x + sw / 2 < S.x2, t); if (Math.abs(z - S.zN) < .05) assert.ok(y - sh / 2 > S.BOT + DOOR.h || x + sw / 2 < DOOR.x - DOOR.w / 2 || x - sw / 2 > DOOR.x + DOOR.w / 2, t); }
  for (const q of BUILD.stainQuads()) for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = [0, 1, 2].map(i => q.c[i] + q.u[i] * a * q.w / 2 + q.v[i] * b * q.h / 2); assert.ok(p[0] > S.x1 - .02 && p[0] < S.x2 + .02 && p[2] > S.zN - .02 && p[2] < S.zS + .02 && p[1] > S.BOT - .02 && p[1] < S.UP + .05, `${q.k} ${q.f} ${p.map(v => v.toFixed(2))}`); if (q.f === 'N') assert.ok(!(Math.abs(p[0] - DOOR.x) < DOOR.w / 2 && p[1] < S.BOT + DOOR.h), `${q.k} 방화문 위`); }
  for (const q of BUILD.stainQuads()) if (q.k === 'mould') { const cut = q.c[2] - q.u[2] * Math.sign(q.uv[2]) * q.w / 2; assert.ok('WE'.includes(q.f) && Math.min(Math.abs(cut - S.zN), Math.abs(cut - S.zS)) < .03 && Math.abs(q.c[1] - q.h / 2 - S.BOT) < .06, `곰팡이의 잘린 변이 구석에 있다 ${cut.toFixed(2)}`); }
  const src = await read('b1StairBuild.js'); assert.doesNotMatch(src + await read('b1Stair.js'), /시신|주검|사체|1998|10년|ten years/); assert.equal(LAMPS.length, 2);
});
test('상호작용: 전실 여섯 자리가 모두 눌리고, 등 스위치가 전실 등만 끄고 켠다', async () => {
  const world = { props: [] }, hall = { q: { id: 'hall' }, on: true, k: 1, T: 0 }, land = { q: { id: 'land' }, on: true }, snd = [], HG = /[가-힣]/;
  for (const lg of ['ko', 'en', 'ja', 'zh']) { world.props.length = 0; const n = BUILD.installB1StairLife({ scene: new THREE.Scene(), world, sfx: new Proxy({}, { get: (t, k) => () => snd.push(k) }), lang: () => lg, S: { lamps: [land, hall] }, raf: noop }); assert.equal(n, BUILD.SPOTS.length); assert.equal(world.props.length, n);
    for (const p of world.props) { assert.equal(p.floor, 0); assert.ok(p.rbY < 0 && p._rb, p.kind + ' 는 1층 복도에서 보이지 않는다'); assert.ok(ST.inWell(p.x, p.z)); assert.ok(p.label.length > 3); const m = p.fn(p); assert.ok(typeof m === 'string' && m.length > 5, p.label); assert.equal(HG.test(m + p.label), lg === 'ko'); } }
  assert.ok(land.on); hall.on = true; const sw = world.props.find(p => Math.abs(p.x - 4.98) < .01 && p.z < -1); sw.fn(sw); assert.equal(hall.on, false); sw.fn(sw); assert.equal(hall.on, true);
});
