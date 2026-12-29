import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 물건 자리 보정 회귀 (v559): game.js 의 settleFloating 을 그대로 꺼내 작은 방에서 돌려 본다
//   예전: 거리 컬링이 먼 메시를 레이어 7 로 옮기는데 광선은 레이어 0 만 봐서, 멀리 있는 책상 위 쪽지 · 녹음기가 바닥까지 떨어졌다
const THREE = await import('../vendor/three.module.js');
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8').then(s => s.replace(/\r\n/g, '\n'));   // 윈도우 체크아웃(CRLF)에서도 같은 결과
const G = (await read('game.js')).replace(/\r\n/g, '\n'), cut = (a, b) => { const i = G.indexOf(a); assert.ok(i >= 0, a); return G.slice(i, G.indexOf(b, i) + b.length); };
const SRC = cut('function placeRay()', '\n') + cut('const partsOf = ', '\n') + cut('function nearSolids(', '\n}\n') + cut('async function instTops(', '\n}\n') + cut('const SETTLED = ', '\n') + cut('const _sbT = ', '\n') + cut('function solidBox(', '\n') + cut('async function settleFloating()', '\n}\n');
const HIDE = 7, mat = () => new THREE.MeshStandardMaterial();
function room() {
  const scene = new THREE.Scene(), interior = new THREE.Group(), floors = [{ y0: 0, interior }], world = { props: [], items: [] };
  const box = (w, h, d, x, y, z, far = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat()); m.position.set(x, y + h / 2, z); if (far) { m.layers.disable(0); m.layers.enable(HIDE); } scene.add(m); return m; };   // far: 멀어서 그리지 않는 메시
  box(20, .1, 20, 0, -.1, 0);
  const thing = (w, h, d, x, y, z) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat()); m.position.y = h / 2; g.add(m); g.position.set(x, y, z); scene.add(g); return g; };
  const item = (kind, x, y, z, o = {}) => { const mesh = thing(.2, o.h || .02, .14, x, y, z), it = { kind, floor: 0, pos: new THREE.Vector3(x, y, z), mesh, taken: false, ...o }; world.items.push(it); return it; };
  const tape = (x, y, z, o = {}) => { const g = thing(.26, .1, .15, x, y, z), p = { kind: 'tape', id: 't' + world.props.length, floor: 0, x, y: y + .1, z, anim: { g }, ...o }; world.props.push(p); return p; };
  let settle = null, wait = null; const run = async (pause = async () => {}) => { scene.updateMatrixWorld(true); wait = pause; const w = {}, log = console.info; console.info = () => {}; try { return await (settle ||= new Function('THREE', 'scene', 'camera', 'floors', 'world', 'window', 'sliceYield', SRC + '\nreturn settleFloating;')(THREE, scene, new THREE.PerspectiveCamera(), floors, world, w, () => wait()))(); } finally { console.info = log; } };
  return { scene, box, item, tape, thing, run, world, floors };
}
const near = (a, b, m, e = .006) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a.toFixed(3)} ≠ ${b}`);

test('멀리 있어 그리지 않는 책상 위 쪽지 · 녹음기는 바닥으로 떨어지지 않는다', async () => {
  const r = room(); r.box(.7, .76, .5, 0, 0, 0); const n = r.item('note', 0, .9, 0), t = r.tape(3, .8, 0); r.box(.7, .76, .5, 3, 0, 0); await r.run();
  near(n.mesh.position.y, .765, '쪽지'); near(n.pos.y, .765, '쪽지 프롬프트'); near(t.anim.g.position.y, .765, '녹음기'); });   // 녹음기는 4cm 떠 있던 것까지 상판에 내려놓는다
test('상판에 묻힌 쪽지는 윗면으로 올라오고, 얕게(1.6cm) 묻힌 것도 드러난다', async () => {
  const r = room(); r.box(.7, .76, .5, 0, 0, 0); r.box(.7, .02, .5, 4, 0, 0); const a = r.item('note', 0, .7, 0), b = r.item('note', 4, .004, 0); await r.run(); near(a.mesh.position.y, .764, '묻힌 쪽지'); near(b.mesh.position.y, .024, '바닥 마감에 묻힌 쪽지'); });
test('맞붙인 책상 사이 틈에 걸친 것은 그대로 둔다', async () => {
  const r = room(); r.box(.7, .76, .5, -.36, 0, 0); r.box(.7, .76, .5, .36, 0, 0); const a = r.item('note', 0, .764, 0); await r.run(); near(a.mesh.position.y, .764, '틈 위 쪽지', .001); });
test('줍는 물건은 오르내림(0~3cm)을 뺀 밑면으로 잰다', async () => {
  const r = room(); r.box(.7, .76, .5, 0, 0, 0); const a = r.item('medkit', 0, .74, 0, { h: .2 }); a.mesh.position.y = a.pos.y + .03; await r.run(); near(a.pos.y, .764, '구급상자 자리'); near(a.mesh.position.y - a.pos.y, .03, '흔들림은 그대로'); });
test('받치던 책상이 사라진 녹음기는 가까운 책상으로 — 벽 너머로는 가지 않는다', async () => {
  const r = room(); r.box(1.2, .76, .8, 1.4, 0, 0); const t = r.tape(0, .8, 0); await r.run(); assert.ok(Math.abs(t.x - 1.4) < .55, String(t.x)); near(t.anim.g.position.y, .765, '녹음기'); near(t.anim.g.position.x, t.x, '프롬프트와 모형');
  const q = room(); q.box(1.2, .76, .8, 1.4, 0, 0); q.box(.1, 2.6, 8, .6, 0, 0); const u = q.tape(0, .8, 0); await q.run(); near(u.x, 0, '벽 너머'); near(u.anim.g.position.y, .005, '바닥'); });
test('증언 카세트(wantTop)는 바닥에 놓였으면 옆 책상 위로 올린다 · 두 부품은 함께 움직인다', async () => {
  const r = room(); r.box(1.4, .74, .7, 0, 0, 1); const g = r.thing(.26, .1, .15, 0, .01, 0); r.world.props.push({ kind: 'tape', id: 'x', floor: 0, x: 0, z: 0, y: .1, visMesh: g, wantTop: true }); const p = r.world.props[0]; await r.run(); near(g.position.y, .745, '카세트'); near(p.z, g.position.z, '프롬프트');
  const q = room(), a = q.thing(.1, .02, .07, 0, .5, 0), b = q.thing(.09, .004, .05, 0, .52, 0); q.world.props.push({ kind: 'tape', id: 'y', floor: 0, x: 0, z: 0, y: .5, mesh: a, visMesh: b }); q.box(1, .76, 1, 1.1, 0, 0); await q.run(); near(b.position.y - a.position.y, .02, '딱지'); near(b.position.x, a.position.x, '딱지 x'); });
test('가려진 증거: 얕은 책은 그 위로 · 약상자에 덮이면 같은 책상 빈 자리로 · 의자 밑 녹음기는 빈 바닥으로 · 위 선반이 있는 선반 물건은 그대로', async () => {
  const r = room(); r.box(1.2, .76, .7, 0, 0, 0); r.box(.22, .03, .16, 0, .76, 0); const a = r.item('note', 0, .764, 0); await r.run(); near(a.mesh.position.y, .794, '책 위'); near(a.pos.x, 0, '책 위 x');
  const q = room(); q.box(1.2, .76, .7, 0, 0, 0); q.box(.26, .1, .2, 0, .76, 0); const b = q.item('note', 0, .762, 0, { h: .01 }); await q.run(); near(b.mesh.position.y, .764, '같은 책상'); assert.ok(Math.abs(b.pos.x) > .2 || Math.abs(b.pos.z) > .16, `${b.pos.x}, ${b.pos.z}`); assert.ok(Math.abs(b.pos.x) < .52 && Math.abs(b.pos.z) < .29, '모서리에 걸치지 않는다'); near(b.mesh.position.x, b.pos.x, '프롬프트와 모형'); const x = b.pos.x; await q.run(); assert.equal(b.pos.x, x, '한 번만');
  const c = room(); c.box(.42, .05, .42, 0, .43, 0); const t = c.tape(0, .005, 0); await c.run(); near(t.anim.g.position.y, .004, '바닥'); assert.ok(Math.hypot(t.x, t.z) > .25, `${t.x}, ${t.z}`); near(t.x, t.anim.g.position.x, '프롬프트');
  const u = room(); u.box(1.2, .04, .7, 0, .81, 0); u.box(1.1, .03, .6, 0, .2, 0); u.box(.2, .12, .2, 0, .85, 0); const w = u.tape(0, .005, 0, { wantTop: false }); await u.run(); near(w.anim.g.position.y, .854, '조리대 밑 → 조리대 위'); assert.ok(Math.hypot(w.x, w.z) > .2 && Math.abs(w.x) < .5, `${w.x}, ${w.z}`);
  const k = room(); k.box(1.8, .04, .75, 0, .81, 0); k.box(1.7, .03, .6, 0, .2, 0); k.box(.24, .018, .2, 0, .85, 0); const v = k.tape(.08, .005, 0); await k.run(); near(v.anim.g.position.y, .854, '바로 위가 도마여도 상판 높이에 앉는다'); assert.ok(Math.abs(v.x) < .75 && Math.abs(v.z) < .3, `${v.x}, ${v.z}`);
  const hid = room(), hg = new THREE.Group(); hid.scene.add(hg); hid.box(.7, .76, .5, 0, 0, 0); const hn = hid.item('note', 0, .9, 0); hg.add(hn.mesh); hg.visible = false; await hid.run(); near(hn.mesh.position.y, .9, '감춰진 동안'); hg.visible = true; await hid.run(); near(hn.mesh.position.y, .765, '보이면 다시');
  const d = room(); d.box(1, .02, .4, 0, .8, 0); d.box(1, .02, .4, 0, 1.12, 0); const e = d.item('photo', 0, .82, 0); await d.run(); near(e.pos.x, 0, '선반 위 사진'); near(e.pos.y, .824, '선반 높이', .035); });
test('두 번 돌려도 자리가 바뀌지 않고, 맞춘 자리는 표시해 둔다', async () => {
  const r = room(); r.box(.7, .76, .5, 0, 0, 0); const a = r.item('note', 0, .7, 0); await r.run(); assert.deepEqual(a._rest, [0, 0]); const y = a.mesh.position.y; await r.run(); assert.equal(a.mesh.position.y, y); });

test('자리를 재는 광선은 모두 레이어 7 도 본다 · 녹음기 모형은 한 대뿐', async () => {
  assert.match(G, /function placeRay\(\) \{ const r = new THREE\.Raycaster\(\); r\.layers\.enable\(7\)/);
  for (const f of ['function settleOutdoorProps', 'function seatHistoryCaseItems', 'function placeSiteTapes', 'async function placeClassReps', 'function invSpot', 'function repairStrayInteractables', 'async function declutterInteractables', 'async function itemUnbury', 'async function settleFloating', 'async function fixPhantoms', 'async function fixWallMounts']) { const b = cut(f, '\n}\n'); assert.match(b, /placeRay\(\)/, f); assert.ok(!/new (THREE|T)\.Raycaster/.test(b), f); }
  const rg = await read('rebuildGame.js'), v = rg.slice(rg.indexOf('R.fixVisible = '), rg.indexOf('R.principalTidy = ')); assert.equal(v.split('new THREE.Raycaster').length, v.split('.layers.enable(7)').length, 'rebuildGame 자리 보정 광선');
  assert.match(rg, /rested\(p, p\.x, p\.z\)\) continue/); assert.match(rg, /rested\(it, it\.pos\.x, it\.pos\.z\)\) continue/); assert.equal(rg.split('if (dy < -.3) continue;').length - 1, 2, '가구가 놓이기 전에 도는 단계는 바닥까지 떨어뜨리지 않는다'); assert.match(rg, /if \(self && self\._rest && Math\.hypot\(self\._rest\[0\] - x, self\._rest\[1\] - z\) < \.02\) return;/, '앉힌 것은 다시 끌어올리지 않는다'); assert.match(cut('async function declutterInteractables', '\n}\n'), /!flat\(x, z, s, own\)\) continue/); assert.match(cut('async function declutterInteractables', '\n}\n'), /if \(high && Math\.abs\(s - h0\) > \.14\) continue/, '책상 위 증거를 바닥으로 내리지 않는다');
  assert.match(cut('function repairStrayInteractables', '\n}\n'), /if \(partsOf\(p\)\.some\(/); const { partsOf } = new Function('THREE', SRC.slice(SRC.indexOf('const partsOf'), SRC.indexOf('function nearSolids')) + 'return { partsOf };')(THREE), g = new THREE.Group(), k = new THREE.Mesh(); g.add(k); assert.deepEqual(partsOf({ anim: { g } }), [g]); assert.deepEqual(partsOf({ mesh: g, visMesh: k }), [g]);
});
test('증언 카세트: 새 역사관 · 천문관 안에 놓은 것은 옛 구역 이동에 휩쓸리지 않는다 · 수영장 카세트는 데크 위', async () => {
  const b = cut('function placeSiteTapes', '\n}'); assert.match(b, /g\.userData\.relaid = /); assert.match(b, /wantTop: SITE_TOP\.has\(id\)/); assert.match(await read('campusRelayout.js'), /a\.userData\.relaid \|\| a\.userData\.facNew/);
  const { BASIN, ANCHORS, Y, roomAt } = await import('../poolPlan.js'), [x, z, y] = ANCHORS.tapePool; assert.match(G, /'ts_pool2', \(\) => \{ const \[x, y, z\] = plAt\('tapePool'\); return \[0, x, z, y\]; \}/); assert.ok(z > BASIN.z2 + .6 || z < BASIN.z1 - .6 || x < BASIN.x1 - .6 || x > BASIN.x2 + .6, `${x}, ${z}`); assert.equal(roomAt(x, z).id, 'hall'); assert.ok(Math.abs(y - Y) < .05, '데크 윗면 ' + y);
});
test('교실 책걸상: 책상 윗면 .76m — 충돌 상자 · 이름표 · 낙서 · 악보대 높이가 모두 같다', async () => {
  const { MODEL_BOUNDS } = await import('../modelBounds.js'), mb = await read('rebuild/mainBuilding.js'), S = +/SCH_V = \[1, ([\d.]+), 1\]/.exec(mb)[1], T = +/DESK_TOP = ([\d.]+)/.exec(mb)[1];
  near(MODEL_BOUNDS.SchoolDesk_01[4] * S, T, '책상 윗면', .003); near(MODEL_BOUNDS.SchoolChair_01[4] * S, .865, '등받이', .01); assert.equal(+/DESK_STICK = \[[^,]+, ([\d.]+),/.exec(mb)[1], T + .002);
  assert.match(mb, /\/\^School\(Desk\|Chair\)_01\$\/\.test\(name\) \? \{ v: SCH_V \}/); assert.equal(mb.split("models.push({ name: 'SchoolChair_01'").length - 1, mb.split(', v: SCH_V }); ').length - 1, '직접 놓는 의자도 같은 배율'); assert.match(mb, /y1: y0, y2: y0 \+ \.76 \}\);\r?\n[^\n]*SchoolChair_01/);
  assert.match(await read('rebuildGame.js'), /p\.y \+ DESK_TOP/); assert.match(G, /m\.scale\.y = \.8615/);
});
test('반장 녹음기는 옛 건물 물건으로 다시 옮기지 않는다 · 탁자가 하나뿐인 방의 둘째 녹음기도 바닥이 아니라 상판에', async () => {
  const rg = (await read('rebuildGame.js')).replace(/\r\n/g, '\n'); assert.match(rg, /if \(p\.floor === 0 && p\.rbY != null\) \{ p\._rb = true; continue; \}/);
  const cutR = (a, b) => { const i = rg.indexOf(a); assert.ok(i >= 0, a); return rg.slice(i, rg.indexOf(b, i) + b.length); }, src = cutR('const topsIn = ', '\n    return cands; };') + '\n' + cutR('const coveredAt = ', '\n') + cutR('const tightTop = ', '\n    return best; };');
  const R = { _relocWorld: { props: [{ kind: 'tape', x: 10, z: 5, rbY: 3.6, floor: 0 }], items: [] } }, tight = new Function('R', 'FH', src + '\nreturn tightTop;')(R, 3.6);
  const b = { col: [{ x1: -.6, x2: .6, z1: -.6, z2: .6, y1: 3.6, y2: 4.34 }], toWorld: (x, z) => [x + 10, z + 5] }, rm = { x1: -3, x2: 3, z1: -3, z2: 3 }, s = tight(b, rm, 1);
  assert.ok(s && s.top === 4.34 && s.h === 3.6 && Math.hypot(s.x - 10, s.z - 5) >= .4, JSON.stringify(s)); assert.ok(Math.abs(s.x - 10) < .5 && Math.abs(s.z - 5) < .5, '상판 안쪽');
  b.col.push({ x1: -.7, x2: .7, z1: -.7, z2: .7, y1: 4.5, y2: 5 }); assert.equal(tight(b, rm, 1), null, '덮인 상판에는 놓지 않는다'); assert.equal(tight({ col: [], toWorld: b.toWorld }, rm, 1), null);
});
test('식탁 위 5cm 허공의 건전지는 식탁에 내려앉는다 · 재는 사이 다른 보정이 옮긴 물건은 두 번 밀지 않는다', async () => {
  const r = room(); r.box(1.4, .752, .8, 0, 0, 0); const a = r.item('battery', 0, .804, 0, { h: .07 }); await r.run(); near(a.mesh.position.y, .757, '건전지', .008); near(a.pos.y, a.mesh.position.y, '프롬프트');
  const n = r.item('note', .4, .9, 0); await r.run(); near(n.mesh.position.y, .757, '쪽지'); n.mesh.position.y = .9; n.pos.y = .9; await r.run(); near(n.mesh.position.y, .757, '누가 같은 높이로 다시 들어 올려도 내려놓는다');
  // 구급약 통에 덮인 쪽지: 재는 도중(여러 프레임) 20초 보정이 먼저 옮겨 놓으면, 옛 자리에서 잰 만큼을 더 밀지 않는다
  const q = room(); q.box(1.2, .76, .7, 0, 0, 0); q.box(.26, .1, .2, 0, .76, 0); const b = q.item('note', 0, .762, 0, { h: .01 }); let k = 0; await q.run(async () => { if (++k === 4) { b.pos.x += .4; b.mesh.position.x += .4; } }); assert.ok(k >= 4, '여러 번 쉰다'); near(b.pos.x, .4, '옮겨 놓은 자리 그대로'); near(b.mesh.position.x, .4, '모형도');
  const at = G.indexOf('const sf = async () => {'), sf = G.slice(at, G.indexOf('idleTimeout(sf, ms)', at)); assert.match(sf, /if \(on\) \{ again = true; return; \}/, '정리는 겹쳐 돌지 않는다'); assert.match(sf, /finally \{ on = false; \}/);
  const runs = []; let open = 0, max = 0; const job = new Function('declutterInteractables', 'instTops', 'settleFloating', 'performance', 'console', 'let on = false, again = false; ' + sf.slice(0, sf.indexOf(', t0 = performance.now()')) + '; return sf;')(async () => 0, async () => null, async () => { max = Math.max(max, ++open); runs.push(1); await new Promise(ok => setTimeout(ok, 20)); open--; }, performance, console);
  await Promise.all([job(), job(), job()]); assert.equal(max, 1, '한 번에 하나'); assert.equal(runs.length, 2, '겹친 요청은 끝난 뒤 한 번으로 모은다');
});
test('옛 1층 자리에 있던 증거는 새 방으로 옮길 때 속 메시까지 다시 보인다 · 조사 게시판은 옛 건물 정리가 감추지 않는다', async () => {
  const rg = (await read('rebuildGame.js')).replace(/\r\n/g, '\n'), line = k => { const i = rg.indexOf('  const ' + k + ' = o =>'); assert.ok(i > 0, k); return rg.slice(i, rg.indexOf('\n', i)); };
  const { hideOne, unhide } = new Function(line('hideOne') + '\n' + line('unhide') + '\nreturn { hideOne, unhide };')();
  const g = new THREE.Group(), body = new THREE.Mesh(), lamp = new THREE.Mesh(), glow = new THREE.Sprite(); lamp.visible = false; glow.scale.setScalar(.34); g.add(body, lamp, glow);
  hideOne(body); glow.userData.rbSc = glow.scale.toArray(); hideOne(glow); glow.scale.setScalar(0); assert.equal(body.visible, false);
  assert.equal(unhide(g), 2); assert.ok(body.visible && glow.visible, '몸체 · 빛무리'); assert.equal(+glow.scale.x.toFixed(2), .34); assert.equal(lamp.visible, false, '원래 꺼져 있던 표시등은 그대로'); assert.equal(unhide(g), 0, '한 번만');
  const h = rg.slice(rg.indexOf('  const hideIn = '), rg.indexOf('  const clearOld = ')); assert.ok(!/visible = false/.test(h), '감출 때는 늘 표시를 남긴다'); assert.ok(h.split('hideOne(o)').length - 1 >= 5); assert.match(h, /rbSc = o\.scale\.toArray\(\); hideOne\(o\); o\.scale\.setScalar\(0\)/);
  const rel = rg.slice(rg.indexOf('  const moveObj = '), rg.indexOf('  R.settleMoved = ')); assert.equal(rel.split('o.visible = true;').length, rel.split('o.visible = true; unhide(o);').length, '옮긴 것은 모두 되살린다');
  assert.match(rg.slice(rg.indexOf('R.fixVisible = '), rg.indexOf('R.principalTidy = ')), /for \(const o of objsOf\(q\)\) if \(unhide\(o\)\) re\+\+;/);
  assert.match(cut('async function declutterInteractables', '\n}\n'), /const dk = e\.item && !rested\(e\) &&/, '상판에 앉힌 물건은 충돌 상자 높이로 다시 들어 올리지 않는다');
  assert.match(G, /grp\.name = 'INV_BOARD_' \+ B\.id; grp\.userData\.rbKeep = true;/);
});
