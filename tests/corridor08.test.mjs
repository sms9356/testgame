import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// v571 복도 · 교실문: 문 구멍 · 고정 짝 · 복도 창 자리와, 새 창 · 문틀에 걸려 옮긴 게시물 · 시계 · 걸이의 자리를 실제 buildMainBuilding() 을 지어 본다. ?nocorr8 = 옛 복도
// 자리 적는 법: 칸 서쪽 경계에서 잰 u(m) · 그 층 바닥에서 잰 y(m). 복도 남쪽 벽 z = 0(±.1), 복도 북쪽 벽 z = zN
const { build, MB } = await import('../tools/rooms/plan.mjs'), THREE = await import('../vendor/three.module.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), V = '?v=' + /VERSION\s*=\s*['"]?(\d+)/.exec(read('version.js'))[1];
const D8 = await import('../rebuild/doors08.js' + V), { MODEL_BOUNDS } = await import('../modelBounds.js' + V), { invAnchor, INV_AT } = await import('../invAnchors.js');
const W = ['main', 'annex'], PLAN = { main: MB.ROOM_PLAN, annex: MB.ANNEX_PLAN }, FH = 3.6, f2 = v => v.toFixed(2);
const flat = B => { B.root.position.set(0, 0, 0); B.root.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true); return B; };   // 건물 안쪽 좌표로 본다
const ON = Object.fromEntries(W.map(w => [w, flat(build(w))])), OFF = Object.fromEntries(W.map(w => [w, flat(build(w, '?nocorr8'))]));
const bays = w => ON[w].layout.rooms.filter(r => r.kind === 'class');
const eachBay = fn => { for (const w of W) bays(w).forEach((r, i) => PLAN[w].forEach((row, f) => { if (row[i]) fn({ w, r, i, f, y0: f * FH, type: row[i], first: row[i - 1] !== 'bcast', at: `${w} ${f + 1}층 ${i + 1}칸 ${row[i]}` }); })); };
const FRAME = .05, over = (a, b, e = 0) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > e;

// ── 벽 가까이 있는 것 모으기: 모형은 상자로, 합쳐진 메시는 이어진 삼각형 묶음으로 [x1, x2, y1, y2, z1, z2] ──
const STRUCT = /^RB_(wall|wain|wainC|skirt|ceil|terr|terrC|conc|brick|glass|frost|jamb|band|trim|timberM|pvcA|filmA|lamp|tile|tileW|paint|base|plaster|trc\d)$/;   // 벽 · 마감 · 문틀 · 유리 · 얼룩 자국은 게시물이 아니다
const OPENING = /(MFRM|AFRM|MWNC|MWNH|AWNH|MSDL|ASDL|SSDL|TLTD|FDLF|FDFR)$/;
function gather(B) {
  const L = [], walls = [], skirts = [], signs = [], own = new Set(), v = [0, 1, 2].map(() => new THREE.Vector3()); B.doors.forEach(d => d.group?.traverse(o => own.add(o)));
  for (const m of B.models) { const b = MODEL_BOUNDS[m.name]; if (!b || OPENING.test(m.name)) continue; const s = m.s || 1, [sx, sy, sz] = m.v || [s, s, s], c = Math.cos(m.ry || 0), n = Math.sin(m.ry || 0), X = [], Z = [];
    for (const x of [b[0], b[3]]) for (const z of [b[2], b[5]]) { X.push(m.x + x * sx * c + z * sz * n); Z.push(m.z - x * sx * n + z * sz * c); }
    let y1 = m.y + b[1] * sy, y2 = m.y + b[4] * sy; if (m.rx) { const h = (b[5] - b[2]) / 2 * sz; y1 = m.y - h; y2 = m.y + h; }   // 눕힌 모형(벽에 건 결재판)
    L.push({ n: m.name.split('/').pop() + (m.t ? '#' + m.t : ''), b: [Math.min(...X), Math.max(...X), y1, y2, Math.min(...Z), Math.max(...Z)] }); }
  B.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || own.has(o) || !o.geometry?.attributes.position) return; const wall = /^RB_wall$/.test(o.name), skirt = o.name === 'RB_skirt', sign = o.name === 'RB_signC'; if (STRUCT.test(o.name) && !wall && !skirt) return;
    const p = o.geometry.attributes.position, I = o.geometry.index, N = I ? I.count : p.count; let last = null;
    for (let t = 0; t < N; t += 3) { const b = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9]; for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(p, I ? I.getX(t + k) : t + k).applyMatrix4(o.matrixWorld); [v[k].x, v[k].y, v[k].z].forEach((q, i) => { b[i * 2] = Math.min(b[i * 2], q); b[i * 2 + 1] = Math.max(b[i * 2 + 1], q); }); }
      if (wall) { if (b[5] - b[4] < .001 && Math.abs(b[4]) < .13) walls.push(v.map(q => [q.x, q.y])); continue; }
      if (skirt) { if (b[4] < .2 && b[5] > -.2) skirts.push(b); continue; } if (sign) signs.push(b);
      if (last && [0, 2, 4].every(i => b[i] < last[i + 1] + .004 && b[i + 1] > last[i] - .004)) for (const i of [0, 2, 4]) { last[i] = Math.min(last[i], b[i]); last[i + 1] = Math.max(last[i + 1], b[i + 1]); } else L.push({ n: o.name || '그림', b: last = b }); } });
  return { L, walls, skirts, signs };
}
const SEE = Object.fromEntries(W.map(w => [w, gather(ON[w])]));
const inTri = (T, x, y) => { const s = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]), p = [s(T[0], T[1]), s(T[1], T[2]), s(T[2], T[0])]; return p.every(q => q >= 0) || p.every(q => q <= 0); };
const walled = (w, x, y) => SEE[w].walls.some(T => inTri(T, x, y));

test('(1) 본관 · 별관이 새 복도 · 옛 복도(?nocorr8) 모두 지어진다', () => {
  for (const w of W) for (const B of [ON[w], OFF[w]]) { assert.ok(B.doors.length > 20, w); assert.ok(B.models.length > 500, w); assert.ok(B.lights.length > 20, w); }
  assert.ok(ON.main.root.getObjectByName('RB_timberM') || ON.main.models.some(m => /MFRM$/.test(m.name)), '본관 새 문틀'); assert.ok(!OFF.main.root.getObjectByName('RB_timberM') && !OFF.main.models.some(m => OPENING.test(m.name)), '옛 복도에는 새 문틀이 없다');
});

test('(2) 문 기록: 개수 · 순서 · 이름표 · 자리 · 처음 열림이 옛 복도와 같다 (저장 · 이벤트가 차례와 자리로 찾는다)', () => {
  for (const w of W) { const a = ON[w].doors, b = OFF[w].doors; assert.equal(a.length, b.length, w);
    a.forEach((d, i) => { for (const k of ['kind', 'label', 'floor', 'open', 'dir']) assert.equal(d[k], b[i][k], `${w} 문 ${i} ${b[i].label} ${k}`); for (const k of ['px', 'py', 'mx', 'mz', 'cx1', 'cx2', 'w']) if (b[i][k] != null) assert.ok(Math.abs(d[k] - b[i][k]) < 1e-6, `${w} 문 ${i} ${b[i].label} ${k} ${d[k]} ≠ ${b[i][k]}`); }); }
});

test('(3) 구멍 · 문틀 · 창 · 실명판이 한 칸 안에서 서로 겹치지 않는다', () => {
  let n = 0; eachBay(({ w, r, y0, type, first, at }) => { const H = D8.holes(type, r, first), O = [...H.doors, ...H.wins].sort((a, b) => a.a - b.a); n += O.length;
    O.forEach((o, i) => { assert.ok(o.a > r.x1 + .3 && o.b < r.x2 - .3, at + ' 기둥 자리까지 나온 구멍'); assert.ok(o.b > o.a && o.y2 <= 2.6, at); if (i) assert.ok(o.a - O[i - 1].b >= FRAME * 2 - 1e-6, `${at} 문틀끼리 겹침 ${f2(o.a - O[i - 1].b)}`); });
    for (const s of SEE[w].signs) if (over([s[2], s[3]], [y0, y0 + 3.1]) && s[5] > -.7) for (const o of O) if (over([s[0], s[1]], [o.a - FRAME, o.b + FRAME], .001) && over([s[2], s[3]], [y0 + o.y1 - FRAME, y0 + o.y2 + FRAME], .001)) assert.fail(`${at} 실명판이 문틀과 겹침 u ${f2(s[0] - r.x1)}~${f2(s[1] - r.x1)}`); });
  assert.ok(n > 120, '구멍 ' + n); assert.ok(SEE.main.signs.length && SEE.annex.signs.length, '실명판');
});

test('(4) 고정 짝은 막혀 있고 여닫는 쪽 통로는 95cm 이상 비어 있다', () => {
  let n = 0; eachBay(({ w, r, y0, type, first, at }) => { for (const o of D8.holes(type, r, first).doors) { const C = ON[w].col.filter(c => !c.door && !c.off && !ON[w].doors.some(d => d.col === c) && c.z1 < .1 && c.z2 > -.1 && c.y1 < y0 + 1.7 && c.y2 > y0 + .3 && c.x2 > o.a && c.x1 < o.b), hit = x => C.some(c => x > c.x1 && x < c.x2);
    let open = 0, run = 0; for (let x = o.a + .005; x < o.b; x += .01) { run = hit(x) ? 0 : run + .01; open = Math.max(open, run); } assert.ok(open >= .95, `${at} 통로 ${f2(open)}`); assert.ok(!hit((o.ma + o.mb) / 2), at + ' 통로 가운데');
    if (o.b - o.a > 1.5) { const fx = o.k ? (o.a + o.ma) / 2 : (o.mb + o.b) / 2; assert.ok(C.some(c => fx > c.x1 && fx < c.x2 && c.y2 >= y0 + 2 && c.x2 - c.x1 >= .85), at + ' 고정 짝 충돌'); n++; } } });
  assert.ok(n > 80, '고정 짝 ' + n);
});

test('(5) 문 자리를 가로지르는 걸레받이가 없다', () => {
  for (const w of W) { assert.ok(SEE[w].skirts.length > 100, w); for (const d of ON[w].doors.filter(d => d.kind === 'slide' || /화장실/.test(d.label))) { const c = [d.cx1 + .03, d.cx2 - .03], s = SEE[w].skirts.find(s => over([s[0], s[1]], c) && s[2] < d.py + .15 && s[3] > d.py + .01 && s[2] > d.py - .1); assert.ok(!s, `${w} ${d.label} 걸레받이 ${s && s.map(f2)}`); } }
  eachBay(({ w, r, y0, type, first, at }) => { for (const o of D8.holes(type, r, first).doors) { const m = (o.a + o.b) / 2; assert.ok(!SEE[w].skirts.some(s => s[0] < m && s[1] > m && s[2] < y0 + .15 && s[2] > y0 - .1 && s[3] > y0 + .01), at + ' 문 가운데 걸레받이'); } });
});

test('(6) 형광등 자리가 옛 복도와 같다 (정전 · 어둠 덮개가 이 목록을 쓴다. a · b · tube · louver · cb 는 등기구 모양이라 다를 수 있다)', () => { const L = B => B.lights.map(l => Object.fromEntries(Object.entries(l).filter(([k]) => !['a', 'b', 'tube', 'louver', 'cb'].includes(k)).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v]))); for (const w of W) assert.deepEqual(L(ON[w]), L(OFF[w]), w); });

test('(7) 창 없는 방 · 두 화장실 칸막이 위는 벽이고, 창 자리는 실제로 뚫려 있다', () => {
  let n = 0; eachBay(({ w, r, f, y0, type, first, at }) => { const H = D8.holes(type, r, first);
    if (['study', 'library', 'history', 'bcast'].includes(type)) { assert.equal(H.wins.length, 0, at); for (const u of [3, 4.5, 6]) assert.ok(walled(w, r.x1 + u, y0 + 2.31), `${at} 벽이 비었다 u ${u}`); return; }
    assert.ok(H.wins.length > 0, at + ' 창'); for (const q of H.wins) { n++; const y = y0 + (q.y1 + q.y2) / 2; for (const x of [q.a + .1, q.b - .1]) assert.ok(!walled(w, x, y), `${at} 창 자리가 벽으로 막힘`); assert.ok(walled(w, q.a + .4, y0 + q.y1 - .1), at + ' 창 밑 벽'); }
    if (/^toilet/.test(type)) { assert.ok(H.wins.every(q => !over([q.a, q.b], [r.x1 + 4.38, r.x1 + 4.62])), at + ' 칸막이'); assert.ok(walled(w, r.x1 + 4.5, y0 + 2.31), at + ' 칸막이 위 벽'); } });
  assert.ok(n > 35, '창 ' + n);
});

const SRC = read('rebuild/doors08.js') + read('rebuild/corridor08.js'), NEWG = [...new Set(SRC.match(/SM_FAC_\w+/g))].filter(n => OPENING.test(n)), NEWT = [...new Set(SRC.match(/\w+08_\w+\.webp/g))];
test('(8) 새 모형 이름에 묶기 제외 낱말이 없다 (있으면 합쳐지지 않아 그리기 횟수가 는다)', () => {
  const m = /NAME_SKIP = (\/.*\/i);/.exec(read('lateBatch.js')); assert.ok(m); const skip = Function('return ' + m[1])(); assert.ok(NEWG.length >= 10, NEWG.join()); for (const n of [...NEWG, 'wainC', 'terrC', 'timberM', 'pvcA', 'filmA', 'signC', 'lockerC']) assert.doesNotMatch(n, skip);
});

test('(9) 새 파일(모형 · 텍스처)이 모두 있고 합쳐서 6MB 를 넘지 않는다', () => {
  assert.ok(NEWT.length >= 4, NEWT.join()); const F = [...NEWG.map(n => `assets/models/fac/${n}.glb`), ...NEWT.map(n => 'assets/tex/' + n)], U = f => new URL('../' + f, import.meta.url);
  assert.deepEqual(F.filter(f => !fs.existsSync(U(f))), [], '없는 파일'); const s = F.reduce((a, f) => a + fs.statSync(U(f)).size, 0); assert.ok(s <= 6 * 1024 * 1024, (s / 1048576).toFixed(2) + 'MB');
});

// ── 옮긴 물건 ── [건물, 층(0~), 방, 이름, u1, u2, y1, y2, 면]  면: 방 = 남쪽 방 안 벽 · 복 = 복도 쪽 남벽 · 북 = 복도 북벽
const MOVED = [
  ['main', 1, 'principal', /^RB_dkwood$/, 4.17, 4.83, 2.60, 3.06], ['main', 1, 'principal', /^wall_clock$/, 5.69, 6.01, 2.60, 2.92], ['main', 0, 'nurse+counsel', /^RB_lockerM$/, 5.51, 5.83, 1.12, 1.40],
  ['main', 2, 'career', /^rs_p1dday$/, 2.70, 3.16, 1.07, 1.41], ['main', 1, 'library', /^rs_l2_libN$/, 5.155, 6.325, 1.655, 2.275],
  ['main', 2, 'study', /^wall_clock$/, 6.02, 6.34, 2.12, 2.44], ['main', 2, 'study', /^SM_BC_SPKW/, 7.71, 7.89, 2.62, 2.90], ['main', 2, 'study', /^rs_l2_seatN$/, 2.68, 3.28, 1.436, 1.884], ['main', 2, 'study', /^rs_l2_dday$/, 5.74, 6.30, 1.38, 2.10],
  ['main', 2, 'council', /^rs_l1_cnor$/, 2.68, 4.42, .937, 1.513], ['main', 2, 'council', /^rs_l1_clost$/, 5.83, 6.27, 1.24, 1.54],
  ['main', 3, 'computer', /^(RB_(cork|wood)|rs_l2_cmpN)$/, 4.505, 6.325, .92, 1.51], ['main', 3, 'computer', /^RB_atl08$/, 2.82, 2.98, 1.23, 1.55],
  ['main', 3, 'avroom', /^rs_avPrints$/, 4.02, 4.26, 1.22, 1.56], ['main', 3, 'avroom', /^rs_avPrints$/, 4.30, 5.02, 1.04, 1.54], ['main', 3, 'avroom', /^rs_avPrints$/, 5.07, 5.45, 1.25, 1.52],
  ['main', 3, 'archive', /^SM_FAC_SNGL/, 5.70, 6.30, .75, 1.55], ['main', 3, 'club', /^SM_FAC_SNGL/, 5.72, 6.32, .74, 1.54],
  ['annex', 0, 'art', /^SM_FAC_SNGL/, 5.70, 6.30, .75, 1.55], ['annex', 0, 'art', /^RB_(wood|clutter)$/, 2.70, 3.87, .72, 1.55],
  ['annex', 0, 'home', /^RB_(cork|white|book3|deco\w*|yellow|red)$/, 2.72, 6.28, .87, 1.53], ['annex', 1, 'science', /^RB_(cork|white|book3|deco\w*|yellow|red)$/, 2.72, 6.28, .87, 1.53],
  ['annex', 1, 'prep', /MIRN/, 5.385, 5.585, .89, 1.54], ['annex', 2, 'dance', /^SM_BC_SPKW/, 2.06, 2.24, 2.62, 2.90], ['annex', 2, 'dance', /^SM_BC_SPKW/, 6.86, 7.04, 2.62, 2.90],
  ['annex', 1, 'prep', /^RB_(wood|clutter)$/, 2.66, 4.14, .42, 1.50], ['annex', 1, 'math', /^RB_(wood|clutter|steelG)$/, 4.81, 6.28, .47, .91],
  ['annex', 2, 'dance', /^rs_dncPrints$/, 2.89, 3.11, 1.26, 1.56], ['annex', 2, 'dance', /^rs_dncPrints$/, 5.55, 6.27, 1.01, 1.51], ['annex', 2, 'dance', /^RB_(white|emergLamp|exitG)$/, 2.42, 2.78, 2.65, 2.84], ['main', 3, 'avroom', /^RB_(white|emergLamp|exitG)$/, 1.90, 2.26, 2.67, 2.85],
  ['annex', 2, 'history', /^rs_hisPanels$/, 2.72, 6.28, 2.42, 2.90], ['annex', 2, 'history', /^rs_hisPrints$/, 5.84, 6.26, 2.12, 2.24], ['annex', 2, 'lounge', /^RB_(cork|wood|deco09)$/, 2.71, 5.87, .94, 1.54], ['annex', 2, 'lounge', /^rs_p1net$/, 5.90, 6.32, 1.41, 1.54],
  ...[0, 1, 2, 6, 7].map(i => ['main', 0, i, /^(SM_DEC_B01|RB_decx0)$/, 8.386, 8.714, 1.27, 1.73]), ...[1, 6].map(i => ['main', 0, i, /^(SM_DEC_B02|RB_decx1)$/, 4, 5, 2.65, 2.95, '복']),
  ...[[0, 1], [0, 2], [0, 7], [1, 1], [1, 2], [1, 7], [2, 1], [2, 2], [2, 5]].map(([f, i]) => ['main', f, i, /_sbatch$/, 1.01, 1.43, 1.45, 1.75, '북']),
  ...[0, 1, 2].map(f => ['annex', f, 2, /^그림$/, .50, 1.42, 1.22, 2.08, '북']),
];
const RECT = MOVED.map(([w, f, room, n, u1, u2, y1, y2, side = '방']) => { const i = typeof room === 'number' ? room : PLAN[w][f].indexOf(room); assert.ok(i >= 0, w + ' ' + room); const x = bays(w)[i].x1; return { w, at: `${w} ${f + 1}층 ${room} ${n.source} u ${u1}`, n, side, b: [x + u1, x + u2, f * FH + y1, f * FH + y2] }; });
// 화장실 문 옆 점검표 · 금연 · 표어: 두 건물 여섯 층 (남 · 여가 마주 보게 놓여 이름표로 찾는다)
for (const w of W) for (const c of SEE[w].L.filter(c => /^SM_STF_CLIP/.test(c.n) && c.b[4] < .1 && c.b[5] > .1)) RECT.push({ w, at: `${w} 화장실 점검표 x ${f2(c.b[0])}`, n: /^(SM_STF_CLIP|rs_wcN_A|RB_clutter)/, side: '방', b: c.b.slice(0, 4) });
const onWall = (c, side, zN) => side === '방' ? c.b[5] > .1 && c.b[4] < .16 && c.b[4] > -.05 : side === '복' ? c.b[4] < -.1 && c.b[5] > -.16 && c.b[5] < .05 : c.b[4] < zN + .06 && c.b[5] > zN;
const isIn = (c, q, e) => c.b[0] > q.b[0] - e && c.b[1] < q.b[1] + e && c.b[2] > q.b[2] - e && c.b[3] < q.b[3] + e;
const near = q => SEE[q.w].L.filter(c => onWall(c, q.side, ON[q.w].layout.zN));

test('(10) 옮긴 것이 새 자리에 있고, 같은 벽의 다른 게시물 · 문틀 · 창틀과 겹치지 않는다', () => {
  const bad = []; for (const q of RECT) { const L = near(q), mine = L.filter(c => q.n.test(c.n) && isIn(c, q, .02)); if (!mine.length) { bad.push(q.at + ' 새 자리에 없다'); continue; }
    [[0, Math.min], [1, Math.max], [2, Math.min], [3, Math.max]].forEach(([k, fn]) => { const v = fn(...mine.map(c => c.b[k])); if (Math.abs(v - q.b[k]) > (/^\^RB_|cork|sbatch|그림/.test(q.n.source) ? .06 : .02)) bad.push(`${q.at} 크기가 다르다 ${k} ${f2(v)} ≠ ${f2(q.b[k])}`); });
    for (const c of L) if (!isIn(c, q, .02) && (c.b[5] - c.b[4] < .08 || mine.some(m => over(c.b.slice(4), m.b.slice(4), .003))) && mine.some(m => over(c.b.slice(0, 2), m.b.slice(0, 2), .005) && over(c.b.slice(2, 4), m.b.slice(2, 4), .005))) bad.push(`${q.at} × ${c.n} x ${f2(c.b[0])}~${f2(c.b[1])} y ${f2(c.b[2])}~${f2(c.b[3])} z ${f2(c.b[4])}~${f2(c.b[5])}`); }
  assert.deepEqual([...new Set(bad)], []);
});

test('(10) 옮긴 것이 새 문틀 · 창틀에 걸치지 않는다', () => {
  for (const q of RECT) if (q.side !== '북') eachBay(({ w, r, y0, type, first, at }) => { if (w === q.w) for (const o of D8.holes(type, r, first).doors.concat(D8.holes(type, r, first).wins)) if (type !== 'bcast') assert.ok(!(over(q.b.slice(0, 2), [o.a - FRAME, o.b + FRAME], .001) && over(q.b.slice(2, 4), [y0 + o.y1 - FRAME, y0 + o.y2 + FRAME], .001)), `${q.at} × ${at} 틀`); });
});

test('(10) 옮긴 것 앞(벽에서 2 ~ 70cm)을 가구가 20% 넘게 가리지 않는다', () => {
  const N = 24, bad = [], zN = ON.main.layout.zN; for (const q of RECT) { const F = SEE[q.w].L.filter(c => !isIn(c, q, .02) && !q.n.test(c.n) && (q.side === '방' ? c.b[4] > .115 && c.b[4] < .8 : q.side === '복' ? c.b[5] < -.115 && c.b[5] > -.8 : c.b[4] > zN + .015 && c.b[4] < zN + .7)); let hid = 0;
    const by = new Map(); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = q.b[0] + (i + .5) / N * (q.b[1] - q.b[0]), y = q.b[2] + (j + .5) / N * (q.b[3] - q.b[2]), c = F.find(c => x > c.b[0] && x < c.b[1] && y > c.b[2] && y < c.b[3]); if (c) { hid++; by.set(c.n, (by.get(c.n) || 0) + 1); } }
    if (hid / N / N > .2) bad.push(`${q.at} ${Math.round(hid / N / N * 100)}% ← ${[...by].map(([n, k]) => n + ' ' + Math.round(k / N / N * 100)).join(', ')}`); }
  assert.deepEqual(bad, []);
});

test('(11) 이야기 단서 게시판(invAnchors.js) 자리와 1cm 넘게 떨어져 있다', () => {
  const M = ON.main, B = { props: M.props, models: M.models, toWorld: (x, z) => [x, z] }; let n = 0;
  for (const id of Object.keys(INV_AT)) { const s = invAnchor(B, id); assert.ok(s, id); if (Math.abs(s.local[3]) < .5) continue;   // 남 · 북벽에 걸리는 판만 옮긴 것과 만날 수 있다
    n++; const y0 = INV_AT[id][1] * FH, x = [s.local[0] - .76 - .01, s.local[0] + .76 + .01], y = [y0 + 1.05 - .01, y0 + 2.05 + .01], q = { b: [...x, ...y] };
    for (const m of RECT) if (m.w === 'main' && m.side === '방') assert.ok(!(over(m.b.slice(0, 2), x) && over(m.b.slice(2, 4), y)), `${id} × ${m.at}`);
    eachBay(({ w, r, f, type, first, at }) => { if (w === 'main' && f === INV_AT[id][1]) for (const o of D8.holes(type, r, first).doors.concat(D8.holes(type, r, first).wins)) assert.ok(!over([o.a - FRAME, o.b + FRAME], x), `${id} × ${at} 틀`); }); }
  assert.ok(n >= 1);
});

test('(12) 복도 형광등이 계단실 칸막이벽을 뚫고 지나가지 않는다 (본관 동쪽 끝 등이 벽 한가운데 있었다)', () => {
  for (const w of W) for (const B of [ON[w], OFF[w]]) { const X = B.layout.rooms.filter(r => r.kind === 'stair').map(r => r.x1 < 0 ? r.x2 : r.x1), L = B.lights.filter(l => l.a && Math.abs(l.z - B.layout.zN / 2) < .01); assert.ok(L.length > 20, w);
    for (const l of L) for (const x of X) assert.ok(Math.abs(l.x - x) > l.a + .1 + .03, `${w} 등 ${l.x} ${l.y.toFixed(1)} × 벽 ${x}`); }
});
