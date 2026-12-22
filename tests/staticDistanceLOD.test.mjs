import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { createStaticDistanceLOD } from '../staticDistanceLOD.js';

test('정적 거리 LOD: 높음에서도 60m 밖 작은 구운 조각은 그리는 동안만 숨기고, 큰 묶음 · 가까운 것 · 동적은 그대로', () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const mk = (x, s = 1, ud = { baked: true }) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s)); m.position.set(x, 0, 0); m.userData = ud; scene.add(m); return m; };
  const far = mk(80), near = mk(30), big = mk(90, 14), dyn = mk(85, 1, { baked: true, dynamic: true }), mid = mk(50);
  scene.updateMatrixWorld(true); const lod = createStaticDistanceLOD(scene);
  let seen = null; lod.render(cam, 0, 'high', () => { seen = { far: far.layers.test(cam.layers), near: near.layers.test(cam.layers), big: big.layers.test(cam.layers), dyn: dyn.layers.test(cam.layers), mid: mid.layers.test(cam.layers) }; });
  assert.deepEqual(seen, { far: false, near: true, big: true, dyn: true, mid: true }, '높음: 60m');
  assert.ok(far.layers.test(cam.layers), '그린 뒤엔 되돌린다');
  lod.render(cam, 300, 'mid', () => { seen = mid.layers.test(cam.layers); }); assert.equal(seen, false, '보통: 40m');
});

test('다른 카메라(CCTV)를 그린 직후에도 내 카메라 앞의 벽이 사라지지 않는다', () => {
  const scene = new THREE.Scene(), wall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, .2), new THREE.MeshBasicMaterial()); wall.userData.baked = true; scene.add(wall); scene.updateMatrixWorld(true);
  const lod = createStaticDistanceLOD(scene), me = new THREE.PerspectiveCamera(), cctv = new THREE.PerspectiveCamera(); me.position.set(0, 1.6, 3); cctv.position.set(200, 3, 0); me.updateMatrixWorld(); cctv.updateMatrixWorld();
  const drawn = (c, now) => { let v; lod.render(c, now, 'high', () => { v = wall.layers.isEnabled(0); }); return v; };
  assert.equal(drawn(me, 1000), true); assert.equal(drawn(cctv, 1010), false); assert.equal(drawn(me, 1020), true); assert.equal(wall.layers.isEnabled(0), true);
});
