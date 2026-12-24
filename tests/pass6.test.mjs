import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { splitStoreys, storeyOf, classifyBox, zoneOf, applyZone, bandOf, bandList, hdist, P6C, createInteriorCull } from '../interiorCull.js';

const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const box3 = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
const geoAt = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
// 건물 하나: x −20..20 · z −5..5 · 4층(3.6m) · 서쪽 끝 계단실 · 남쪽 1층 출입문(x 0)
const bld = (o = {}) => ({ name: 'B', x0: -20, x1: 20, z0: -5, z1: 5, ix0: -19.55, ix1: 19.55, iz0: -4.55, iz1: 4.55, y0: -.5, y1: 14.6, base: 0, fh: 3.6, n: 4,
  stairs: [{ x0: -20, x1: -14, z0: -5, z1: 5 }], doors: [{ x: 0, z: 5, y: 0 }], ...o });
const gates = B => ({ bld: B.map(q => ({ gs: Array.from({ length: q.n }, () => ({ off: false })), gf: Array.from({ length: q.n }, () => ({ off: false })), gAll: { off: false }, gShell: { off: false } })), cells: [], flat: { off: false }, bands: [{ off: false }], ground: 0 });

test('층 나누기: 한 층 안 조각은 그 층(실내 / 외벽 쪽) · 경계면(슬래브 · 벽 · 바닥)에 닿거나 여러 층에 걸치면 나머지(-1)', () => {
  const b = { FH: 3.6, n: 4, x0: -19.55, x1: 19.55, z0: -4.55, z1: 4.55 };
  const desk = geoAt(0, 3.61, 0, 1, 4.4, 1), slab = geoAt(-19, 3.35, -4, 19, 3.6, 4), wall = geoAt(2, 3.6, 0, 2.2, 7.2, 3), outer = geoAt(0, 3.7, 4.7, 1, 4.5, 4.9), stair = geoAt(-18, 0, 0, -16, 7.2, 2), ceil = geoAt(-5, 6.7, -3, 5, 6.72, 3);
  const r = splitStoreys([desk, slab, wall, outer, stair, ceil], b);
  assert.deepEqual(r.map(p => [p.st, p.ext, p.list.length]), [[-1, false, 3], [1, false, 2], [1, true, 1]]);
  assert.deepEqual(r[0].list, [slab, wall, stair]); assert.deepEqual(r[1].list, [desk, ceil]); assert.deepEqual(r[2].list, [outer], '외벽 쪽 층 조각 (안에서 다른 층일 때만 뺀다)');
  assert.equal(storeyOf(box3(0, 0, 0, 1, 1, 1), { n: 0, base: 0, fh: 3.6, ix0: -9, ix1: 9, iz0: -9, iz1: 9 }), -1, '층 없는 시설은 나누지 않는다');
});

test('자리 판정: 실내(층) · 외벽 쪽 · 넓고 낮은 판(땅) · 바깥', () => {
  const B = [bld()];
  assert.deepEqual(classifyBox(B, box3(0, 3.7, 0, 1, 4.5, 1)), { k: 'in', bi: 0, st: 1 });
  assert.deepEqual(classifyBox(B, box3(-18, 0, 0, -16, 7.2, 2)), { k: 'in', bi: 0, st: -1 }, '계단처럼 여러 층에 걸친 실내');
  assert.deepEqual(classifyBox(B, box3(-20.3, 0, -5.3, 20.3, 14, -4.9)), { k: 'shell', bi: 0 }, '외벽');
  assert.deepEqual(classifyBox(B, box3(-100, -.1, -100, 100, .05, 100)), { k: 'flat' }, '땅 · 운동장 판은 늘 그린다');
  assert.deepEqual(classifyBox(B, box3(40, 0, 40, 42, 6, 42)), { k: 'out' });
});

test('구역: 건물 문턱 히스테리시스 0.35m · 층 경계 0.3m · 계단실', () => {
  const B = [bld()];
  assert.equal(zoneOf(B, 0, 1.6, 4.8, null).bi, -1, '밖에서 들어올 땐 문턱을 0.35m 넘어야');
  assert.equal(zoneOf(B, 0, 1.6, 4.5, null).bi, 0);
  const inside = zoneOf(B, 0, 1.6, 0, null);
  assert.equal(zoneOf(B, 0, 1.6, 5.2, inside).bi, 0, '안에서 나갈 땐 0.35m 더 나가야');
  assert.equal(zoneOf(B, 0, 1.6, 5.4, inside).bi, -1);
  const s1 = zoneOf(B, 0, 3.6 + 1.6, 0, null); assert.equal(s1.st, 1);
  assert.equal(zoneOf(B, 0, 3.5, 0, s1).st, 1, '층 경계 0.3m 안에서는 이전 층 유지');
  assert.equal(zoneOf(B, 0, 3.2, 0, s1).st, 0);
  assert.equal(zoneOf(B, -17, 1.6, 0, null).stair, true);
});

test('구역: 바깥 출입문(같은 층)에 다가갈수록 바깥 공개 반경이 넓어진다 · 위층에서는 1층 문이 안 연다', () => {
  const B = [bld()];
  const deep = zoneOf(B, 10, 1.6, -2, null), near = zoneOf(B, 0, 1.6, 1, null), at = zoneOf(B, 0, 1.6, 4.3, null), up = zoneOf(B, 0, 5.2, 1, null);
  assert.equal(deep.rev, P6C.R_IN); assert.equal(deep.open, false);
  assert.ok(near.rev > P6C.R_IN + 50 && near.open, '문 4m 앞: 반경이 크게 넓어진다 (나서기 전에 바깥이 그려진다)');
  assert.ok(at.rev > near.rev, '문턱에 가까울수록 더 넓게');
  assert.equal(up.rev, P6C.R_IN, '2층에서는 1층 출입문이 영향 없음');
  assert.equal(zoneOf(B, 0, 1.6, -4.4, null).rev, P6C.R_OPEN, '외벽(창) 바로 앞 1m 안은 다 연다');
});

test('게이트: 지금 층만 · 계단실이면 위아래 한 층 · 다른 건물 실내는 끄고 · 반경 밖 바깥 칸 끄기 · 밖이면 다 켠다', () => {
  const B = [bld(), bld({ name: 'C', x0: -20, x1: 20, z0: -30, z1: -20, ix0: -19.55, ix1: 19.55, iz0: -29.55, iz1: -20.45, doors: [] })], G = gates(B);
  G.cells.push({ x0: 0, x1: 4, z0: 10, z1: 14, off: false }, { x0: 0, x1: 4, z0: 60, z1: 64, off: false });
  let Z = zoneOf(B, 10, 5.2, 0, null); applyZone(B, G, Z, 10, 0);
  assert.deepEqual(G.bld[0].gs.map(g => g.off), [true, false, true, true]);
  assert.deepEqual(G.bld[0].gf.map(g => g.off), [true, false, true, true], '외벽 쪽 층 조각도 (건물 안에서는 밖이 안 보인다)');
  assert.ok(G.bld[1].gf.every(g => !g.off), '다른 건물 외벽 쪽 층 조각은 그린다 (창밖)');
  assert.equal(G.bld[0].gAll.off, false); assert.equal(G.bld[0].gShell.off, false);
  assert.equal(G.bld[1].gAll.off, true, '다른 건물 실내'); assert.ok(G.bld[1].gs.every(g => g.off));
  assert.equal(G.bld[1].gShell.off, false, '반경 안 다른 건물 외벽은 그린다 (창밖이 비지 않게)');
  assert.deepEqual(G.cells.map(c => c.off), [false, true]);
  Z = zoneOf(B, -17, 5.2, 0, Z); applyZone(B, G, Z, -17, 0);
  assert.deepEqual(G.bld[0].gs.map(g => g.off), [false, false, false, true], '계단실: 위아래 한 층');
  Z = zoneOf(B, 0, 1.6, 12, Z); applyZone(B, G, Z, 0, 12);
  assert.ok(G.cells.every(c => !c.off) && G.bld[0].gs.every(g => !g.off) && !G.bld[0].gAll.off, '밖: 바깥은 다 · 14m 안 건물 실내는 미리 연다');
  assert.ok(G.bld[1].gAll.off && !G.bld[1].gShell.off && G.bld[1].gf.every(g => !g.off), '멀리 있는 건물: 실내만 끈다 (외벽 쪽 층 조각은 거리와 상관없이 그린다)');
  Z = zoneOf(B, 0, 1.6, 80, Z); applyZone(B, G, Z, 0, 80);
  assert.ok(G.bld[0].gAll.off && G.bld[0].gs.every(g => g.off), '멀리 떨어진 건물 실내는 밖에서도 끈다 (14m 안에서 미리 켠다)');
  assert.ok(G.cells.every(c => !c.off) && !G.flat.off);
});

test('떨어진 공간 띠: 지하(−30) · 비워 둔 옛 층 번호 5 · 6 · 7(60 · 100 · 140) — 다른 띠는 끈다', () => {
  const Y = bandList([{ y0: 0 }, { y0: 0 }, { y0: -30 }, { y0: 60 }, { y0: 100 }, { y0: 140 }, null]);
  assert.deepEqual(Y, [-30, 0, 60, 100, 140]);
  assert.equal(Y[bandOf(Y, 1.6)], 0); assert.equal(Y[bandOf(Y, 15)], 0); assert.equal(Y[bandOf(Y, -28)], -30); assert.equal(Y[bandOf(Y, 98.4)], 100); assert.equal(Y[bandOf(Y, 67)], 60); assert.equal(Y[bandOf(Y, 141.6)], 140);
  const B = [bld()], G = gates(B); G.bands = Y.map(() => ({ off: false })); G.ground = 1; G.cells.push({ x0: 0, x1: 1, z0: 0, z1: 1, off: false });
  applyZone(B, G, zoneOf(B, 36, 61.6, 19, null), 36, 19, P6C, 2);
  assert.deepEqual(G.bands.map(b => b.off), [true, true, false, true, true]);
  assert.ok(G.flat.off && G.cells[0].off && G.bld[0].gShell.off && G.bld[0].gAll.off, '떨어진 띠에서는 땅 위 건물 · 캠퍼스 · 땅판도 안 그린다');
  assert.ok(G.bld[0].gs.every(s => s.off) && G.bld[0].gf.every(s => s.off), '층 조각(안쪽 · 외벽 쪽)도 모두 뺀다');
});

test('새 체육관 · 수영장은 땅 위 띠(0)의 건물이라 안에 서도 땅 띠가 켜져 있다 (관중석 맨 위 · 수조 바닥 눈높이 포함)', async () => {
  const Y = bandList([{ y0: 0 }, { y0: -30 }, { y0: 60 }, { y0: 100 }, { y0: 140 }]), { STAND, D } = await import('../gymPlan.js'), POOL = await import('../poolPlan.js'); for (const y of [STAND.rise * STAND.tiers + 1.6, D.RIDGE, POOL.BASIN.yN + 1.6, POOL.Y + 1.6]) assert.equal(Y[bandOf(Y, y)], 0, String(y));
});
// 장면에 붙인 전체 동작: 그리는 동안만 빠지고(레이캐스트 · 로직 그대로) · 밖으로 나오면 다 그린다 · 끄면 원래대로
const rig = () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); scene.add(camera);
  const root = new THREE.Group(); root.name = 'REBUILD_MAIN'; scene.add(root);
  const mesh = (x0, y0, z0, x1, y1, z1, par = scene) => { const m = new THREE.Mesh(geoAt(x0, y0, z0, x1, y1, z1), new THREE.MeshStandardMaterial()); par.add(m); return m; };
  const deskF0 = mesh(0, .01, 0, 1, .8, 1, root), deskF2 = mesh(0, 7.21, 0, 1, 8, 1, root), wall = mesh(-20, 0, -5.3, 20, 14, -4.9, root), tree = mesh(60, 0, 60, 62, 7, 62), near = mesh(3, 0, 8, 4, 2, 9), ground = mesh(-200, -.1, -200, 200, 0, 200);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500), new THREE.MeshBasicMaterial({ fog: false })); scene.add(sky);
  const MAIN = { layout: { L: 40, zN: -5, zS: 5 }, spec: { FH: 3.6, floors: 4 }, toWorld: (x, z) => [x, z], stairwells: [{ x1: -19, x2: -15, z1: -4, z2: 4 }], doors: [{ px: 0, pz: 4.85, py: 0, ox: 0, oz: 0 }], root };
  const seen = []; const renderer = { render(sc, cam) { seen.length = 0; sc.traverse(o => { if (o.isMesh && o.layers.test(cam.layers)) seen.push(o); }); } };
  const IC = createInteriorCull({ THREE, renderer, scene, floors: [{ y0: 0 }], camera, getRBG: () => ({ MAIN }) });
  scene.updateMatrixWorld(true); IC.scanNow();
  const at = (x, y, z) => { camera.position.set(x, y, z); camera.updateMatrixWorld(true); renderer.render(scene, camera); return new Set(seen); };
  return { scene, camera, IC, at, deskF0, deskF2, wall, tree, near, ground, sky };
};

test('장면: 1층 안 — 3층 책상 · 먼 나무는 그릴 때만 빠지고, 벽 · 가까운 바깥 · 땅 · 하늘은 그린다', () => {
  const r = rig(), s = r.at(5, 1.6, -2);
  assert.ok(s.has(r.deskF0) && s.has(r.wall) && s.has(r.near) && s.has(r.ground) && s.has(r.sky));
  assert.ok(!s.has(r.deskF2), '다른 층 실내'); assert.ok(!s.has(r.tree), '공개 반경(26m) 밖 바깥');
  assert.equal(r.deskF2.layers.test(r.camera.layers), true, '그리기 밖(레이캐스트 · 로직)에서는 그대로');
  const out = r.at(0, 1.6, 30); assert.ok(out.has(r.tree) && out.has(r.deskF2) === false, '밖: 바깥은 다 · 14m 넘게 떨어진 건물 실내는 끈다');
  const door = r.at(0, 1.6, 7); assert.ok(door.has(r.deskF0) && door.has(r.deskF2) && door.has(r.tree), '문 앞(밖 2m): 건물 실내를 미리 연다');
  r.at(5, 1.6, -2); r.IC.set(false); const all = r.at(5, 1.6, -2); assert.ok(all.has(r.deskF2) && all.has(r.tree), '?nopass6 와 같은 상태로 되돌린다');
});

test('장면: 움직인 물체는 다시 자리를 잡는다 (3층 책상을 1층으로 옮기면 1층에서 보인다)', () => {
  const r = rig(); assert.ok(!r.at(5, 1.6, -2).has(r.deskF2));
  r.deskF2.position.y = -7.2; r.scene.updateMatrixWorld(true);
  r.at(5, 1.6, -2); assert.ok(r.at(5, 1.6, -2).has(r.deskF2));
});

test('장면: 바깥 인스턴스(가로등 등)는 건물 안이면 반경 안 개체만 · 밖이면 원래대로 · 다른 코드가 개수를 바꾸면 손 뗀다', () => {
  const r = rig(), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, 4, .3), new THREE.MeshStandardMaterial(), 3), m = new THREE.Matrix4();
  [[2, 10], [50, 50], [-60, 0]].forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, 2, z)));
  r.scene.add(im); r.scene.updateMatrixWorld(true); r.IC.scanNow();
  r.at(5, 1.6, -2); assert.equal(im.count, 1); const p = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(im.instanceMatrix.array, 0)); assert.deepEqual([p.x, p.z], [2, 10]);
  r.at(0, 1.6, 40); assert.equal(im.count, 3, '밖으로 나오면 다 되돌린다');
  assert.ok(r.IC.instSource(im) && r.IC.instSource(im).src.length === 48, '예전 건물 정리용 원본 (window.__perfInst)');
  im.count = 2; r.at(5, 1.6, -2); assert.equal(im.count, 2, '바깥에서 개수가 바뀌면 건드리지 않는다'); assert.equal(r.IC.instSource(im), null);
});

test('장면: 가구 인스턴스 규칙(perfStabilizer) · 나무 그리는 거리 상한', () => {
  const r = rig(); r.at(15, 1.6, -2);
  const hide = r.IC.instGate(new THREE.Vector3(15, 1.6, -2));
  assert.equal(hide(3, 7.2, 0), true, '3층 책상'); assert.equal(hide(3, 0, 0), false, '1층 책상'); assert.equal(hide(40, 0, 40), false, '바깥은 이 규칙 밖');
  assert.equal(r.IC.vegCap(), Math.ceil(P6C.R_IN / 4) * 4);
  r.at(0, 1.6, 40); assert.equal(r.IC.vegCap(), Infinity);
  assert.equal(r.IC.instGate(new THREE.Vector3(0, 1.6, 40))(3, 7.2, 0), true, '밖에서 멀면(14m 넘게) 건물 가구도 뺀다');
});

test('연결: ?nopass6 · 병합 메시 층 나누기(이름 그대로) · 가구 인스턴스 · 나무 · 원본 공유', () => {
  const g = src('game.js');
  assert.match(g, /const P6 = P5 && !\/\[\?&\]nopass6\\b\/\.test\(location\.search\); window\.__pass6 = P6;/);
  assert.match(g, /createInteriorCull\(\{ THREE, renderer, scene, floors, camera, getRBG: \(\) => RBG, whenIdle \}\)/);
  assert.match(g, /setInstanceGate\(IC\.instGate\); setVegFarCap\(IC\.vegCap\);/);
  assert.match(g, /window\.__perfInst = im => perfInstanceSource\(im\) \|\| IC\.instSource\(im\)/);
  const mb = src('rebuild/mainBuilding.js');
  assert.match(mb, /const split = opt\.storeySplit \?\? \(typeof globalThis !== 'undefined' && globalThis\.__pass6 === true\);/); assert.match(mb, /split \? \[\.\.\.geo\]\.flatMap/);
  assert.match(mb, /m\.name = 'RB_' \+ key;/, '이름은 그대로 (발소리 · 정리 코드가 이름으로 찾는다)');
  assert.ok(g.indexOf('window.__pass6 = P6') < g.indexOf('installRebuild({'), '본관을 짓기 전에 정한다');
  assert.match(src('perfStabilizer.js'), /!\(hide && hide\(dx \+ p\.x, dy \+ p\.y, dz \+ p\.z\)\)/);
  assert.match(src('vegModels.js'), /far = Math\.min\(cap,/);
  assert.match(src('lateBatch.js'), /this\.p6 !== null && this\.p6\.off/);
  assert.equal(hdist(0, 0, -1, 1, -1, 1), 0); assert.equal(hdist(4, 0, -1, 1, -1, 1), 3);
});
