import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

// 본관 4층 방송실 재설계 (bcastPlan.js 설계 · bcastBuild.js 시공 · bcastLife.js 불빛과 상호작용 · bcastUI.js 조작 화면 · bcastText.js 글)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const PLAN = await import('../bcastPlan.js'), BUILD = await import('../bcastBuild.js'), LIFE = await import('../bcastLife.js'), UIM = await import('../bcastUI.js'), TX = await import('../bcastText.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const { SITE, EQ, ROOMS, room, roomAt, DOOR, GLASS, STAGE, KIT, CON, UNITS, PA_STACK, AV_STACK, RACK, U, stackY, SELX, ZONES, SPOT, ITEMS, TOPS, SIT, SEATS, FREE, ONAIR, LEAF, zoneOn, zoneTap, zoneName, walkable, safeSpot, toWorld } = PLAN;
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8'), W = walkable(), of = t => KIT.find(k => k.t === t);
const reach = (x, z, r, id) => W.cells.some(([a, b]) => Math.hypot(a - x, b - z) < r && (!id || roomAt(a, b).id === id)), hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const boxOf = k => { const b = MODEL_BOUNDS[k.m], s = k.s || 1, v = k.v || [1, 1, 1], c = Math.cos(k.ry), n = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0], b[3]]) for (const z of [b[2], b[5]]) { const X = x * v[0] * s, Z = z * v[2] * s; xs.push(k.x + X * c + Z * n); zs.push(k.z + Z * c - X * n); } return { x1: Math.min(...xs), x2: Math.max(...xs), z1: Math.min(...zs), z2: Math.max(...zs), y1: k.y + b[1] * v[1] * s, y2: k.y + b[4] * v[1] * s }; };

test('공간: 복도 문에서 조정실 · 스튜디오로 이어지고, 장비실 철문 앞뒤에 설 수 있다', () => {
  for (const [id, m] of [['ctrl', 26], ['studio', 36], ['store', 1.6]]) { const n = W.cells.filter(([x, z]) => roomAt(x, z).id === id).length * .01; assert.ok(n > m, `${id} ${n.toFixed(1)}㎡`); }
  for (const [x, z] of [[1.1, .6], [8.55, .95], [9.6, .95], [6.55, 6.85], [6.55, 7.75]]) assert.ok(W.has(x, z), `${x},${z}`);
  const wide = walkable(.3); for (const [x, z] of [[3.4, 7.2], [12, 6.4], [7.7, 8.3], [15.6, 8.9]]) assert.ok(wide.has(x, z), `인물이 지나갈 폭 ${x},${z}`);
  for (const [x, z] of FREE) assert.ok(wide.has(x, z), `민아가 서는 자리 ${x},${z}`);
});
test('배치: 모델 파일 · 크기표 · 출처가 있고, 벽을 뚫거나 천장에 닿지 않는다', async () => {
  const bad = [], cr = JSON.parse(await read('assets/models/bcast/credits.json')); assert.equal(cr.license, 'original');
  for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; assert.ok(b, k.m); if (k.m.startsWith('bcast/')) { assert.ok(cr.assets.includes(k.m.slice(6)), k.m); await access(new URL(`../assets/models/${k.m}.glb`, import.meta.url)); }
    const r = roomAt(k.x, k.z), q = boxOf(k), lim = { x1: r.id === 'store' ? EQ.x1 : r.x1, x2: r.x2, z1: r.id === 'store' ? EQ.z1 : SITE.Z1, z2: SITE.Z2 }; if (q.x1 < lim.x1 - .06 || q.x2 > lim.x2 + .06 || q.z1 < lim.z1 - .06 || q.z2 > lim.z2 + .06 || q.y2 > SITE.CEIL + .02) bad.push(`${k.t || k.m} ${Object.values(q).map(v => v.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});
test('배치: 충돌 상자가 보이는 모델을 덮고, 가구끼리 파고들지 않는다', () => {
  const bad = []; for (const k of KIT) { if (!k.c || /^(ch[A-Z]|cam|mstand|sstand|radio)/.test(k.t || '')) continue; const q = boxOf(k), a = [q.x1, q.x2, q.z1, q.z2], e = [k.x - k.c[0], k.x + k.c[0], k.z - k.c[1], k.z + k.c[1]]; if (a.some((v, i) => Math.abs(v - e[i]) > .17)) bad.push(`${k.t} ${a.map(v => v.toFixed(2))} / ${e.map(v => v.toFixed(2))}`); }
  assert.deepEqual(bad, []);
  const S = KIT.filter(k => k.c && k.y < .5 && !/^ch/.test(k.t || '')); for (const [i, a] of S.entries()) for (const b of S.slice(i + 1)) { const dx = a.c[0] + b.c[0] - Math.abs(a.x - b.x), dz = a.c[1] + b.c[1] - Math.abs(a.z - b.z); if (dx > .02 && dz > .02 && a.y < b.y + b.c[2] && b.y < a.y + a.c[2]) bad.push(`${a.t} × ${b.t} ${dx.toFixed(2)} ${dz.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
test('고증: 콘솔은 녹음실 창 바로 밑, 랙은 운영자 오른쪽 끝, 의자는 콘솔 · 책상을 본다', () => {
  assert.ok(CON.z - CON.w / 2 > GLASS.a - .7 && CON.z + CON.w / 2 < GLASS.b + .1); assert.ok(of('console').c[2] <= GLASS.y0 + .05, '콘솔이 창턱보다 낮다'); assert.ok(SITE.XP - of('console').x < .7);
  for (const t of ['chA', 'chB']) { const k = of(t); assert.ok(Math.sin(k.ry) > .7, `${t} 가 동쪽(창)을 본다`); assert.ok(k.x < CON.x - .5 && Math.abs(k.z - CON.z) < CON.w / 2); }
  for (const t of ['pa', 'av']) { const k = of(t); assert.ok(Math.cos(k.ry) < -.9 && k.z > CON.z + CON.w / 2 && k.x > 6.5, t); }
  for (const t of ['chN0', 'chN1']) { const k = of(t); assert.ok(Math.sin(k.ry) < -.7 && k.y === STAGE.h && k.x > of('desk').x); } for (const t of ['cam0', 'cam1']) assert.ok(Math.sin(of(t).ry) > .7 && of(t).x < STAGE.x1, `${t} 가 단상을 본다`);
  assert.ok(DOOR.stud.b < GLASS.a && LEAF.z + LEAF.len < GLASS.a, '열어 둔 방음문이 창을 가리지 않는다'); assert.ok(!/HDMI|LED 패널/.test(JSON.stringify(TX)));
});
test('장비: 두 랙 모두 39U 를 꽉 채우고, 앞판의 단추 · 불빛이 판 안에 있으며 서로 겹치지 않는다', () => {
  for (const L of [PA_STACK, AV_STACK]) { assert.equal(L.reduce((a, n) => a + UNITS[n].u, 0), 39); const y = stackY(L); assert.equal(y.at(-1).y, RACK.y0); } assert.equal(SELX.length, 19); assert.equal(ZONES.length, 18);   // 마지막 한 칸은 예비
  for (const [n, u] of Object.entries(UNITS)) { const h = u.u * U, R = u.c.map(c => c.x1 != null && c.y1 != null ? [c.x1, c.x2, c.y1, c.y2] : c.t === 'strip' || c.t === 'fader' ? null : [c.x - (c.w ? c.w / 2 : c.r || 0), c.x + (c.w ? c.w / 2 : c.r || 0), c.y - (c.h ? c.h / 2 : c.r || 0), c.y + (c.h ? c.h / 2 : c.r || 0)]);
    R.forEach((q, i) => { if (!q || q.some(v => Number.isNaN(v))) return; assert.ok(q[0] > 0 && q[1] < 482.6 && q[2] >= 0 && q[3] <= h + .1, `${n} ${u.c[i].id}`); });
    const K = u.c.map((c, i) => [c, R[i]]).filter(([c, q]) => q && ['key', 'knob', 'rocker'].includes(c.t)); for (const [i, [a, p]] of K.entries()) for (const [b, q] of K.slice(i + 1)) assert.ok(p[1] <= q[0] + .6 || q[1] <= p[0] + .6 || p[3] <= q[2] + .6 || q[3] <= p[2] + .6, `${n} ${a.id} × ${b.id}`); }
  const L = LIFE.ledList(); assert.ok(L.length > 200); for (const e of L) assert.ok(e.y > .1 && e.y < 1.95 && Math.abs(e.x) < .2413 && LIFE.RGB[e.c], e.u + e.id);
});
test('불빛: 화면에서 켠 것이 방 안의 랙에도 켜진다 (전원 → 앰프 보호등 → 정상 · 구역 · 전기 없음)', () => {
  let t = 1000; const BC = UIM.makeBC(() => t), S = { lv: 0 }, L = LIFE.ledList(), st = (p = true) => LIFE.panelState(BC, { p, air: false, av: false, clock: '23:05', S }, t), lit = (u, id, s) => L.filter(e => e.u === u && e.id === id).map(e => LIFE.ledOn(e, s));
  assert.ok(L.every(e => { const v = LIFE.ledOn(e, st()); return e.u === 'EMG' || e.u === 'PDS' || e.u === 'UPS' || e.u === 'MOD' || e.u === 'VTR' || e.u === 'TIM' || !v; }), '전원 분배기가 꺼져 있으면 장비 불도 꺼져 있다'); assert.deepEqual(lit('PDS', 'ldc', st()), [0]);
  BC.power = true; assert.deepEqual(lit('PDS', 'ldc', st()), [1]); assert.ok(lit('PAM', 'prot', st()).every(v => !v)); BC.at = t; t += 600; assert.ok(lit('PAM', 'prot', st()).every(v => v === 1), '예열 중 보호등'); t += 3000; assert.equal(BC.amp, 1); assert.ok(lit('PAM', 'prot', st()).every(v => !v)); assert.ok(lit('PAM', 'm10', st()).every(v => v > 0));
  zoneTap(BC.zones, 'all'); assert.ok(L.filter(e => e.u === 'SEL' && /^sel/.test(e.id)).every(e => LIFE.ledOn(e, st()) === (e.id === 'sel18' ? 0 : 1))); const off = st(false); assert.ok(L.every(e => !LIFE.ledOn(e, off) || e.u === 'EMG' || e.u === 'UPS'), '정전이면 배터리로 사는 것만');
});
test('조작 순서: 전원 → 앰프 예열 → 전체 → 페이더 60 → 방송 · 전원을 끄면 처음으로', () => {
  let t = 5000; const BC = UIM.makeBC(() => t), s = () => UIM.stepOf(BC); assert.equal(s(), 1); BC.power = true; assert.equal(s(), 2); BC.at = t; assert.equal(s(), 2.5); t += UIM.WARM; assert.equal(s(), 3); BC.zones.add('z1'); assert.equal(s(), 3); BC.ch = 'all'; assert.equal(s(), 4); BC.fader = UIM.NEED - 1; assert.equal(s(), 4); BC.fader = 70; assert.equal(s(), 5); BC.power = false; assert.equal(s(), 1); assert.equal(BC.amp, 0);
  const A = UIM.makeBC(() => 9); A.power = true; A.amp = 1; A.ch = 'all'; A.fader = 70; assert.equal(UIM.stepOf(A), 5, '자동 준비(__g.bcAuto)도 같은 상태를 만든다'); assert.equal(A.ch, 'all');
  const Z = new Set(); zoneTap(Z, 'main'); assert.equal(zoneName(Z), 'main'); assert.ok(zoneOn(Z, 'z3') && !zoneOn(Z, 'all')); zoneTap(Z, 'z3'); assert.equal(zoneName(Z), 'mix'); zoneTap(Z, 'all'); assert.equal(zoneName(Z), 'all'); zoneTap(Z, 'all'); assert.equal(Z.size, 0);
});
test('앰프: 예열하는 동안 한 번 더 눌러도 꺼지지 않고, 다 데워진 뒤에 누르면 꺼진다', () => {
  let t = 5000; const BC = UIM.makeBC(() => t), pn = performance.now; performance.now = () => t; try { const ui = UIM.makeBcastUI({ BC, setT: noop }); ui.act.amp(); assert.equal(BC.at, 0, '전원이 없으면 켜지지 않는다'); ui.act.pow(); ui.act.amp(); assert.ok(BC.at > 0); t += 900; ui.act.amp(); ui.act.talk(); ui.act.air(); assert.ok(BC.at > 0 && BC.amp > .2, '예열 중'); t += UIM.WARM; assert.equal(BC.amp, 1); ui.act.amp(); assert.equal(BC.amp, 0); } finally { performance.now = pn; }
});
test('조작 화면: 누르는 자리마다 이름이 있고 겹치지 않으며, 다른 코드가 찾는 단추 이름을 지킨다', async () => {
  const H = UIM.HOTS, src = await read('bcastUI.js'); for (const h of H) { assert.equal(h.n.length, 4, h.a); assert.ok(h.x - h.w / 2 >= -1 && h.x + h.w / 2 <= 1179 && h.y - h.h / 2 >= -1 && h.y + h.h / 2 <= UIM.H + 1, h.a + h.v); assert.ok(h.w * h.h > 270, `${h.a} ${h.v} 가 너무 작다`); }
  for (const [i, a] of H.entries()) for (const b of H.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1.5 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1.5, `${a.a}${a.v} × ${b.a}${b.v}`);
  assert.deepEqual(H.filter(h => h.ch).map(h => h.ch), ZONES.map(z => z[0])); for (const id of ['bcPow', 'bcAmp', 'bcTape']) assert.ok(H.some(h => h.id === id), id); for (const id of ['bcFad', 'bcMeter', 'bcTest', 'bcAir', 'bcMsg', 'bcTip']) assert.match(src, new RegExp(`id="${id}"`)); await access(new URL('../assets/img/bc_console.webp', import.meta.url));
  for (const a of new Set([...H.map(h => h.a), 'talk', 'air', 'go'])) assert.match(src, new RegExp(`\\n    ?.*\\b${a}\\(`), a);
});
test('손 닿는 자리: 조사 지점 · 쪽지 · 물건 · 상호작용이 모두 같은 방에서 닿고, 놓인 것끼리 떨어져 있다', () => {
  const near = (n, x, z, r = 1.1) => assert.ok(reach(x, z, r, roomAt(x, z).id), `${n} ${x},${z}`); for (const k of ['console', 'cctvRec', 'mina', 'recorder', 'scope', 'read', 'deck', 'cue']) near(k, ...SPOT[k]); SPOT.tape.forEach((p, i) => near('tape' + i, p[0], p[1])); SPOT.sq.forEach(p => near('sq', ...p, .1)); for (const [k, p] of Object.entries(SPOT.search)) near('search ' + k, ...p); for (const [k, p] of Object.entries(ITEMS)) near(k, p[0], p[1]); TOPS.forEach(p => near('top', p[0], p[1]));
  const S = LIFE.lifeSpots(); assert.equal(S.length, 41); for (const s of S) near(s.kind + s.i, s.x, s.z, Math.min(1.7, s.r + .1));
  const P = [...SPOT.tape, ...Object.values(ITEMS), ...TOPS, ...SPOT.sq]; for (const [i, a] of P.entries()) for (const b of P.slice(i + 1)) assert.ok(hyp(a, b) >= .88, `${a} ~ ${b} ${hyp(a, b).toFixed(2)}`);
  for (const p of [...Object.values(ITEMS), ...TOPS, SPOT.tape[0], SPOT.tape[1]]) { const k = KIT.find(q => q.c && Math.abs(q.x - p[0]) < q.c[0] + .01 && Math.abs(q.z - p[1]) < q.c[1] + .01 && Math.abs(q.y + q.c[2] - p[2]) < .06); assert.ok(k, `가구 윗면 위 ${p}`); }
});
test('콘솔 앞: 의자 사이에서도, 바짝 붙어 서도 방송 장비가 먼저 잡히고, 데크 · 큐시트는 그쪽을 볼 때 잡힌다', () => {
  const L = [['console', SPOT.console, 1.6], ['deck', SPOT.deck, .85], ['cue', SPOT.cue, .85]];   // game.js findInteract 의 셈: 앞쪽에 있는 것 가운데 f − .1d 가 가장 큰 것
  const pick = (x, z, fx = 1, fz = 0) => L.map(([n, p, r]) => { const dx = p[0] - x, dz = p[1] - z, d = Math.hypot(dx, dz), f = (dx * fx + dz * fz) / Math.max(d, .01); return [n, d <= r && f > (d < .8 ? .2 : .55) ? f - d * .1 : -9]; }).sort((a, b) => b[1] - a[1])[0];
  const k = of('console'); assert.ok(Math.abs(SPOT.console[0] - k.x) < k.c[0] && Math.abs(SPOT.console[1] - k.z) < k.c[1], '조사 지점은 콘솔 몸체 위'); const front = k.x - k.c[0] - .3;
  for (let x = 6.7; x <= front + .001; x += .05) for (const z of [4.30, 4.43, 4.55]) { const p = pick(x, z); assert.ok(p[0] === 'console' && p[1] > 0, `${x.toFixed(2)},${z} → ${p}`); }
  for (const [n, p] of L.slice(1)) { const d = Math.hypot(p[0] - front, p[1] - 4.43); assert.equal(pick(front, 4.43, (p[0] - front) / d, (p[1] - 4.43) / d)[0], n, n + ' 쪽을 보면'); }
});
test('저사양: 남는 조사 지점 · 켜지는 화면마다 물건이 서 있고, 뺀 물건의 조사 지점은 함께 빠진다', async () => {
  const lo = LIFE.lifeSpots(true), hi = LIFE.lifeSpots(), shown = KIT.filter(PLAN.inLite), hid = KIT.filter(k => !PLAN.inLite(k)); assert.ok(hid.length >= 10 && hid.every(k => /^(cur[WS]|spk\d|clutter)$/.test(k.t || '')), hid.map(k => k.t || k.m).join());
  for (const s of lo) if (s.m) assert.ok(shown.some(k => k.m === s.m.name && k.x === s.m.x && k.z === s.m.z), s.kind); assert.equal(hi.length - lo.length, 2); assert.ok(!lo.some(s => s.kind === 'cur'));
  for (const t of ['wall4', 'crt', 'pc', 'nle', 'nle2', 'lights', 'pa', 'av', 'console', 'talent', 'cctv', 'cam0', 'cam1']) assert.ok(shown.includes(of(t)), `${t}: 불빛만 떠 있다`);
  assert.match(await read('bcastBuild.js'), /LITE && !PLAN\.inLite\(k\)/); assert.match(await read('bcastLife.js'), /of lifeSpots\(LITE\)/);
});
test('민아 깨우기: 장비실 안에서만 잡힌다 (랙 앞에서 벽 너머로 뜨지 않는다)', async () => {
  const [x, z] = SPOT.mina; assert.equal(roomAt(x, z).id, 'store'); assert.notEqual(roomAt(8.35, 6.15).id, 'store'); assert.ok(W.cells.some(([a, b]) => roomAt(a, b).id === 'store' && Math.hypot(a - x, b - z) < 1.2), '장비실 안에서 손이 닿는다');
  assert.match(await read('game.js'), /p\.kind === 'mina' && RBG && p\.rbY != null && bcRoom\(P\.x - BC_SITE\.x0, P\.z\)\.id !== 'store'\) continue;/);
});
test('겹친 조사 지점: 교무실 · 교실용 상호작용(staffLife · roomLife)은 방송실 가구에 붙지 않는다', async () => {
  const S = await import('../staffLife.js'), R = await import('../roomLife.js'), M = bc => KIT.map(k => ({ name: k.m, x: k.x, y: 10.8 + k.y, z: k.z, ry: k.ry, bc })), at = m => ({ spec: { FH: 3.6 }, models: m, props: [{ kind: 'room', floor: 3, x1: 0, x2: 17.8, z1: 0, z2: 10, type: 'bcast' }], col: [] });
  assert.match(await read('bcastBuild.js'), /mdl\(k\.m,[^;]*\bbc: 1\b/); assert.equal(S.planStaff(M(1)).length + R.planRooms(at(M(1))).length, 0); assert.ok(S.planStaff(M(0)).length > 0, '표시가 없으면 캐비닛 · 책상에 겹쳐 붙는다');
});
test('의자: 예전 의자 여섯과 이야기 의자가 모두 새 의자에 앉고, 앉은 사람은 책상 · 탁자를 본다', () => {
  assert.ok(SIT.length >= 7 && new Set(SIT).size === SIT.length); for (const t of [...SIT, ...SEATS.map(s => s[0])]) { const k = of(t); assert.ok(k && k.c, t); assert.ok(reach(k.x, k.z, 1.0, roomAt(k.x, k.z).id), t); }
  const T = { chA: 'console', chB: 'console', chE0: 'ed0', chR0: 'radio', chR1: 'radio', chM1: 'mt0', chN0: 'desk', chN1: 'desk' }; for (const t of SIT) { const k = of(t), d = of(T[t]), dx = d.x - k.x, dz = d.z - k.z, l = Math.hypot(dx, dz); assert.ok((Math.sin(k.ry) * dx + Math.cos(k.ry) * dz) / l > .5, `${t} → ${T[t]}`); }
});
test('저장 자리: 새 가구 속에서 저장된 자리는 같은 구역의 빈 바닥으로, 괜찮은 자리는 그대로', () => {
  assert.equal(safeSpot(...toWorld(1.1, .7)), null); assert.equal(safeSpot(0, 0), null); assert.equal(safeSpot(...toWorld(7.7, 8.3)), null);
  for (const [x, z] of [[8.42, 4.42], [3.6, 4.5], [7.4, 6.8], [15.72, 3.2], [6.68, 9.75], [.3, 7.9]]) { const p = safeSpot(...toWorld(x, z)); assert.ok(p, `${x},${z}`); const a = p[0] - SITE.x0; assert.ok(W.has(a, p[1]) && roomAt(a, p[1]).id === roomAt(x, z).id && Math.hypot(a - x, p[1] - z) < 1.5, `${x},${z} → ${a.toFixed(2)},${p[1]}`); }
});
test('글: 네 언어가 모두 있고 금지 낱말 · 숨은 사실을 말하지 않는다', () => {
  const walk = (v, k, out = []) => { if (Array.isArray(v) && typeof v[0] === 'string') out.push([k, v]); else if (Array.isArray(v)) v.forEach((q, i) => walk(q, `${k}.${i}`, out)); else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) walk(b, `${k}.${a}`, out); return out; };
  const L = [...walk(TX.TXT, 'TXT'), ...walk(TX.MSG, 'MSG'), ...walk(TX.UI, 'UI')]; assert.ok(L.length > 150); for (const [k, a] of L) { assert.equal(a.length, 4, k); assert.ok(a.every(s => typeof s === 'string' && s.length), k); assert.doesNotMatch(a.slice(1).join(''), /[가-힣]/, k); assert.doesNotMatch(a.join(' '), /시신|주검|사체|1998|10년|ten years|3층 방송실/, k); assert.doesNotMatch(a[2], /[一-龥]*[이가을를]\s/, k); }
  for (const s of LIFE.lifeSpots()) assert.ok(TX.TXT[s.kind], s.kind); assert.doesNotMatch(L.map(([, a]) => a[0]).join('\n'), /하늘아, 오늘 밤도|23시 40분 타이머/);
});
test('게시물 · 벽 물건: 창 · 문 · 다른 물건을 가리지 않고, 이야기의 이름 · 날짜와 맞는다', async () => {
  const L = BUILD.paperList(); assert.ok(L.length > 10); for (const q of L) assert.ok(q.w > 0 && q.h > 0 && q.at && q.at.every?.(Number.isFinite) !== false, JSON.stringify(q));
  const src = await read('bcastBuild.js'), txt = await read('bcastText.js'); assert.doesNotMatch(src, /'민아'|음향 민아/, '민아(서현고)는 서린고 방송부 당번이 아니다'); assert.match(src, /'D-34'/); assert.equal((Date.UTC(2008, 10, 13) - Date.UTC(2008, 9, 10)) / 864e5, 34); assert.match(txt, /수능 D-34/); assert.match(txt, /비상 방송은 이십 분/);
  for (const [x, z, y, ry] of ONAIR) assert.ok(y > 2.1 && y + .15 < SITE.CEIL && Number.isFinite(ry) && x > 0 && z > -.2);
});
test('이야기 자리: 예전 코드가 새 배치표를 읽고, 옛 장비 화면 · 장식 코드는 남아 있지 않다', async () => {
  const [g, r, m, i, w] = await Promise.all(['game.js', 'rebuildGame.js', 'rebuild/mainBuilding.js', 'interactionsPlus.js', 'world.js'].map(read));
  assert.match(g, /installBcastLife\(\{/); assert.match(g, /makeBcastUI\(\{/); assert.match(g, /bcSafe\(/); assert.doesNotMatch(g, /installBcastDetail|bc3dOpen|bcSqueal|const BC_CH\b/); assert.match(g, /import \{ cloneModel \} from '\.\/rebuild\/models\.js/);
  assert.match(r, /from '\.\/bcastPlan\.js/); assert.doesNotMatch(r, /BC_FZ/); assert.match(m, /buildBcast\(\{/); assert.doesNotMatch(m, /era08Bcast|Since 1987/); assert.match(i, /BC_SPOT/);
  for (const [f, s] of [['game.js', g], ['world.js', w], ['minigames.js', await read('minigames.js')], ['smartObjects.js', await read('smartObjects.js')], ['streetV2.js', await read('streetV2.js')]]) assert.doesNotMatch(s, /3F · 방송실|3F 방송실|3F \(방송실|3층 방송실(?! 장비| 내부|\(x)|방송부 창립 40주년|별관 \(특별실 · 방송실\)/, f);
});
