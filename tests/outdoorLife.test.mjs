// 야외 시설 짓기 · 손대기 (outdoorBuild.js · outdoorLife.js): 지점 열 가지 넘게 · 네 언어 · 눈에 보이는 움직임 · 시계 = 게임 시각 · 정전이면 부스가 어둡다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.js';
const rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
THREE.TextureLoader.prototype.load = () => new THREE.Texture();   // 그림은 읽지 않는다
const life = rd('outdoorLife.js'), tag = life.match(/outdoorBuild\.js(\?v=\d+)/)[1];   // 게임과 같은 모듈 한 벌 (판 번호는 적지 않는다)
const O = await import('../outdoorPlan.js' + tag), B = await import('../outdoorBuild.js' + tag), L = await import('../outdoorLife.js' + tag);
const mesh = (n, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), new THREE.MeshStandardMaterial()); m.name = n; m.material.name = mat; for (const k of ['color']) m.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(1), 3)); return m; };
const load = async n => { const g = new THREE.Group(); g.add(mesh('SM_OUT_' + n, 'MI_OUT_' + n)); if (n === 'CLOCK') g.add(mesh('HAND_H', 'MI_OUT_CLOCK'), mesh('HAND_M', 'MI_OUT_CLOCK')); return g; };
let now = 23 * 60 + 40; const Q = [], step = (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { const q = Q.splice(0); T += dt * 1000; q.forEach(f => f(T)); } }; let T = 0;
const scene = new THREE.Scene(), floors = Array.from({ length: 5 }, () => ({ col: [], group: new THREE.Group() })), world = { props: [{ t: 'robj', k: 'east_payphone', x: O.BOOTH.x + .1, z: O.BOOTH.z + .15, label: '공중전화 걸어 보기' }], floors }, P = { x: O.BOOTH.x, z: O.BOOTH.z }, heard = [], sat = [];
const od = B.installOutdoor({ scene, world, floors, load, clock: () => now }); await od.ready;
const LF = L.installOutdoorLife({ scene, world, P, sfx: new Proxy({}, { get: (_, k) => () => heard.push(k) }), sit: s => { sat.push(s); return true; }, raf: f => Q.push(f) });
const use = k => { const p = LF.props.find(q => q.life === k || q.k === k); assert.ok(p, k); return p.fn(p); };

test('손댈 곳: 열 가지가 넘고, 이름 · 글이 네 언어이며 lang 표에도 있다', () => {
  assert.ok(LF.kinds.length >= 7, LF.kinds.join()); assert.ok(LF.kinds.length + O.PROPS.filter(p => p.text || p.old).length >= 14); assert.ok(LF.props.length >= 24);
  const d = ['en', 'ja', 'zh'].map(l => JSON.parse(rd(`lang/${l}.json`))), all = [...Object.values(L.LTXT), ...Object.values(L.LMSG).flat()]; assert.ok(all.length >= 24, String(all.length));
  for (const t of all) { assert.equal(t.length, 4, t[0]); t.forEach(s => assert.ok(s.trim(), t[0])); assert.match(t[0], /[가-힣]/); assert.doesNotMatch(t[1], /[가-힣]|\bbody\b|\bbone/i, t[1]); assert.doesNotMatch(t[2] + t[3], /[가-힣]/, t[0]); assert.doesNotMatch(t[0], /1998|10년|해마다|매년|시체|시신|유골/); d.forEach((j, i) => assert.equal(j[t[0]], t[i + 1], t[0])); }
});
test('공중전화: 들면 수화기가 움직이고 줄이 따라가며, 다시 누르면 걸린다', () => {
  const p = world.props[0], h = od.handset, y0 = h.position.clone(), L0 = p.label; assert.equal(od.use(p), null, '옛 글은 게임이 그대로 띄운다'); step(1); assert.ok(od.lifted && h.position.distanceTo(y0) > .1); assert.notEqual(p.label, L0); assert.ok(heard.includes('dialTone'));
  assert.ok(od.use(p).length > 3); step(1); assert.ok(!od.lifted && h.position.distanceTo(y0) < 1e-6); assert.equal(p.label, L0);
});
test('눌러 본 것은 눈에 보이게 움직이고 제자리로 돌아온다', () => {
  const g = n => { let r; world.OD.root.traverse(o => { if (o.name === n) r = o; }); return r; };
  assert.ok(use('od_coin')); step(1.2); assert.ok(g('ODL_coin').visible); assert.ok(g('ODL_return').children[0].rotation.x < -.5, '덮개'); step(3); assert.equal(g('ODL_return').children[0].rotation.x, 0);
  assert.ok(use('od_book')); step(1.2); assert.ok(g('ODL_pages').visible); assert.ok(LF.pages[4].geometry.attributes.position.getY(9) > .1, '책장이 선다'); step(4); assert.ok(!g('ODL_pages').visible);
  const w = LF.wet.map(o => o.position.y); assert.ok(use('od_girlbook')); step(3); assert.ok(LF.wet.some((o, i) => o.position.y < w[i] - .5), '젖은 잎이 떨어진다');
  assert.ok(use('od_vine')); step(2); const fl = g('ODL_leaf_vine0') || g('ODL_leaf_vine1'); assert.ok(fl && fl.visible); assert.ok(use('od_tag'));
  od.use({ k: 'plazaboard' }); step(1.5); assert.ok(LF.panes[1].position.x < 0, '유리문'); od.use({ k: 'plazawater' }); step(1); assert.ok(LF.stream.visible, '물줄기'); step(8); assert.ok(!LF.stream.visible); assert.ok(Math.abs(LF.panes[1].position.x - .7) < 1e-6);
  assert.equal(use('od_sit') === '', false); assert.equal(sat.length, 1); assert.ok(L.SEATS().length >= 12);
  for (const p of O.PROPS) if (p.text) assert.equal(od.use({ t: 'od', text: p.text, k: p.k }), O.TEXT[p.text].say[0], p.k);
});
test('시계탑: 네 면의 바늘이 게임 시각을 가리킨다', () => {
  const ang = (im, k) => { const m = new THREE.Matrix4(); im.getMatrixAt(k, m); const r = new THREE.Matrix4().makeRotationY(-(O.CLOCK.ry + k * Math.PI / 2)), u = new THREE.Vector3(0, 1, 0).transformDirection(m).transformDirection(r); return (Math.atan2(u.x, u.y) / (2 * Math.PI) + 1) % 1; };
  for (const t of [23 * 60 + 40, 5, 6 * 60 + 15]) { now = t; od.setHands(); for (let k = 0; k < 4; k++) { assert.ok(Math.abs(ang(od.hands[0], k) - (t % 720) / 720) < 1e-4, '시침 ' + t); assert.ok(Math.abs(ang(od.hands[1], k) - (t % 60) / 60) < 1e-4, '분침 ' + t); } }
});
test('외등 회로가 나가면 부스 · 문자판도 꺼진다. 진짜 등은 하나도 더하지 않는다', () => {
  const o = { x: O.BOOTH.x, z: O.BOOTH.z, day: 0, calm: true }; for (let i = 0; i < 40; i++) od.tick(.05, { ...o, live: true }); const lit = od.tube.color.g, dl = od.dial.emissiveIntensity; assert.ok(lit > 1.2 && dl > .3);
  for (let i = 0; i < 40; i++) od.tick(.05, { ...o, live: false }); assert.ok(od.tube.color.g < .1); assert.equal(od.dial.emissiveIntensity, 0); scene.traverse(q => assert.ok(!q.isLight, q.name)); od.root.traverse(q => assert.ok(!q.isLight, q.name));
});
test('합치기 · 치우기 손질이 건드리지 않게 표시가 있고, 옛 것은 코드에서 사라졌다', () => {
  od.root.traverse(o => { if (o.isMesh && /^OD_|^ODL_/.test(o.name)) { let q = o, ok = false; while (q) { if (q.userData.rbKeep && q.userData.noBatch) ok = true; q = q.parent; } assert.ok(ok, o.name); } });
  const src = ['game.js', 'megaCampus15000.js', 'campusGrounds2008.js', 'world.js', 'facilityRebuild.js'].map(rd).join('\n'); for (const r of O.REMOVE) assert.ok(!src.includes(r.find), r.id + ' ' + r.find);
});
