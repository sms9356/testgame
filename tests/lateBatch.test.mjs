import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { createLateBatch, mergeInto, materialKey, paramSig, outdoorCasts, indoorCasts, renderDepth } from '../lateBatch.js';

const fakeRenderer = () => { const r = { calls: [], render(s, c) { r.calls.push(c); if (r.onRender) r.onRender(s, c); } }; return r; };
const world0 = (scene) => { const OUT = new THREE.Group(); scene.add(OUT); return { OUT, items: [], doors: [], props: [] }; };

test('정점 병합: 위치 · 법선 변환, 색 굽기, 음수 크기면 감김 순서를 뒤집는다', () => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const m1 = new THREE.Matrix4().makeTranslation(10, 0, 0), m2 = new THREE.Matrix4().makeScale(-1, 1, 1);
  const out = mergeInto(THREE, [{ g, m: m1, c: [1, 0, 0], vc: false, rm: [.5, 0] }, { g, m: m2, c: [0, 0, 1], vc: false, rm: [.9, 1] }], { color: true, rm: true });
  const n = g.attributes.position.count;
  assert.equal(out.attributes.position.count, n * 2);
  assert.ok(Math.abs(out.attributes.position.getX(0) - (g.attributes.position.getX(0) + 10)) < 1e-6, '첫 상자는 x+10');
  assert.deepEqual([out.attributes.color.getX(0), out.attributes.color.getZ(0)], [1, 0]);
  assert.deepEqual([out.attributes.color.getX(n), out.attributes.color.getZ(n)], [0, 1]);
  assert.deepEqual([out.attributes.lbRM.getX(n), out.attributes.lbRM.getY(n)], [Math.fround(.9), 1]);
  const i0 = g.index.array, k = g.index.count;
  assert.deepEqual([...out.index.array.slice(k, k + 3)], [i0[0] + n, i0[2] + n, i0[1] + n], '거울상은 삼각형 순서를 뒤집는다');
});

test('재질 서명: 색만 다른 일반 재질은 한 묶음, 발광 · 투명 · 패치 재질은 재질 자체', () => {
  const a = new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: .5 }), b = new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: .5 }), c = new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: .9 });
  assert.equal(materialKey(a).key, materialKey(b).key);
  assert.notEqual(materialKey(a).key, materialKey(c).key, 'rm 없으면 거칠기가 다르면 따로');
  assert.equal(materialKey(a, { rm: true }).key, materialKey(c, { rm: true }).key, 'rm 이면 거칠기도 정점으로');
  // 성능 3차: 발광 재질은 색을 굽지 않지만, 설정이 모두 같은 다른 재질 객체끼리는 같은 서명(p…)
  const e = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x332200 }), e2 = e.clone(), e3 = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x332201 });
  assert.equal(materialKey(e).simple, false); assert.match(materialKey(e).key, /^p\d+$/); assert.equal(materialKey(e).key, materialKey(e2).key, '같은 설정 · 다른 객체');
  assert.notEqual(materialKey(e).key, materialKey(e3).key, '발광색이 다르면 따로');
  const t = new THREE.MeshStandardMaterial({ transparent: true, opacity: .5 }); assert.equal(materialKey(t).simple, false);
  const p = new THREE.MeshStandardMaterial(); p.onBeforeCompile = () => {}; assert.equal(materialKey(p).simple, false); assert.equal(materialKey(p).key, 'u:' + p.uuid, '직접 만든 셰이더 패치는 재질 자체');
  // 거시 변이 패치(앞선 패치 없음)는 uniform 값(macroU)까지 같으면 합친다
  const mk = u => { const m = new THREE.MeshStandardMaterial({ color: 0x808080 }); m.userData.macroU = new THREE.Vector3(...u); m.userData.macroPrev = false; m.onBeforeCompile = function () {}; m.customProgramCacheKey = () => '|mc1'; return m; };
  assert.equal(materialKey(mk([1, 1, 0])).key, materialKey(mk([1, 1, 0])).key); assert.notEqual(materialKey(mk([1, 1, 0])).key, materialKey(mk([.6, .22, 1])).key);
  assert.equal(paramSig(new THREE.ShaderMaterial()), null);
});

test('늦은 배칭: 설정이 같은 발광 재질(다른 객체)끼리 한 칸 · 하나만 바뀌어도 푼다', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const world = world0(scene), r = fakeRenderer(), ms = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x223344 })); m.position.set(i * .7, .2, 2); world.OUT.add(m); ms.push(m); }
  const lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world, floors: [] });
  const st = await lb.run(); assert.equal(st.cells, 1); assert.equal(st.merged, 6);
  ms[3].material.emissiveIntensity = 2; for (let k = 0; k < 3; k++) lb.check();
  assert.equal(lb.info().live, 0, '한 재질의 발광 세기가 바뀌면 칸을 푼다');
});

test('늦은 배칭: 한 번 옮겨진 물체는 45초 조용하면 다시 후보 (자주 움직이면 계속 뺀다)', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const world = world0(scene), r = fakeRenderer(), ms = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: 0x777777 })); m.position.set(i * .7, .2, 2); world.OUT.add(m); ms.push(m); }
  const lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world, floors: [] });
  await lb.run(); ms[0].position.y += .1; scene.updateMatrixWorld(); for (let k = 0; k < 3; k++) lb.check(); assert.equal(lb.info().live, 0);
  const now0 = performance.now; let fake = now0.call(performance);
  try {
    performance.now = () => fake; let st = await lb.run(); assert.equal(st.merged, 4 + 3, '방금 움직인 것은 빼고 3개');
    lb.dissolveAll(); fake += 46000; st = await lb.run(); assert.equal(lb.info().live, 1, '45초 뒤엔 다시 넷 다'); assert.equal(st.merged - 7, 4);
  } finally { performance.now = now0; }
});

test('그림자 규칙: 바깥은 큰(1.5m+) 납작하지 않은 물체만, 실내는 0.18~2.2m', () => {
  assert.equal(outdoorCasts(.6, 1), false); assert.equal(outdoorCasts(3, 4), true); assert.equal(outdoorCasts(20, .1), false, '바닥판'); assert.equal(outdoorCasts(3, 3, true), false);
  assert.equal(indoorCasts(.1), false); assert.equal(indoorCasts(1), true); assert.equal(indoorCasts(3), false);
});

test('늦은 배칭: 색만 다른 소품을 한 메시로 · 원본은 그릴 때만 빠지고 레이캐스트는 그대로 · 움직이면 바로 풀린다', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1.6, 0); scene.add(cam);
  const world = world0(scene), r = fakeRenderer();
  const ms = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / 12, .5, .5), roughness: .8 })); m.position.set(i * .7, .2, 2); world.OUT.add(m); ms.push(m); }
  const item = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshStandardMaterial()); item.position.set(1, .2, 2.5); world.OUT.add(item); world.items.push({ mesh: item });
  const lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world, floors: [] });
  const st = await lb.run();
  assert.equal(st.cells, 1, '한 칸'); assert.equal(st.merged, 12, '아이템은 빼고 12개');
  const merged = world.OUT.children.find(o => o.userData.lateBatch); assert.ok(merged);
  assert.equal(merged.material.vertexColors, true); assert.equal(merged.geometry.attributes.position.count, 12 * 24);
  for (const k in merged.geometry.attributes) assert.ok(merged.geometry.attributes[k].onUploadCallback.toString().indexOf('null') < 0 && merged.geometry.attributes[k].array, '정점 배열을 남긴다 (surfaceDetail 등이 읽는다)');
  // 그리는 동안: 원본 빠짐 · 아이템 · 합친 메시는 보임
  r.onRender = () => { assert.equal(ms[0].layers.test(cam.layers), false); assert.equal(item.layers.test(cam.layers), true); assert.equal(merged.layers.test(cam.layers), true); };
  r.render(scene, cam); assert.equal(renderDepth.depth, 0);
  // 평소: 레이캐스트는 원본에 맞는다 (합친 메시는 레이캐스트 안 함)
  const rc = new THREE.Raycaster(new THREE.Vector3(0, .2, 0), new THREE.Vector3(0, 0, 1)); const hits = rc.intersectObject(scene, true);
  assert.equal(hits[0].object, ms[0]);
  // 원본 하나가 움직이면 칸이 풀리고 원본이 다시 그려진다
  ms[3].position.x += .5; scene.updateMatrixWorld(); lb.check();
  assert.equal(world.OUT.children.includes(merged), false); assert.equal(lb.info().dissolved, 1);
  r.onRender = () => assert.equal(ms[0].layers.test(cam.layers), true); r.render(scene, cam);
  // 다시 배칭하면 움직인 것만 뺀다
  const st2 = await lb.run(); assert.equal(st2.merged, 12 + 11);
  // 색이 바뀌면(정전 연출 등) 풀린다
  ms[5].material.color.setRGB(0, 0, 0); lb.check(); assert.equal(lb.info().live, 0);
});

test('늦은 배칭: 숨김 · 떼어냄 · 레이어 · 재질 교체도 감시하고, 투명 · 스킨 · 이름 붙은 문은 처음부터 뺀다', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const world = world0(scene), r = fakeRenderer(), M = new THREE.MeshLambertMaterial({ color: 0x888888 });
  const g = new THREE.Group(); world.OUT.add(g); const ms = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), M); m.position.set(i, 0, 0); g.add(m); ms.push(m); }
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .02), new THREE.MeshStandardMaterial({ transparent: true, opacity: .3 })); world.OUT.add(glass);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 2, .05), M); door.name = 'door_leaf'; world.OUT.add(door);
  const lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world, floors: [] });
  const st = await lb.run(); assert.equal(st.merged, 6);
  const merged = world.OUT.children.find(o => o.userData.lateBatch); assert.equal(merged.material, M, '한 재질뿐이면 원래 재질을 그대로');
  g.visible = false; lb.check(); assert.equal(lb.info().live, 0, '부모를 숨기면 풀린다'); g.visible = true;
  await lb.run(); assert.equal(lb.info().live, 0, '한 번 바뀐 묶음은 다시 합치지 않는다');
});

test('건물 실내 컬링: 멀면 실내만 그리지 않고, 안에서는 다른 층을, 계단실에서는 두 층 이상 떨어진 층만 뺀다', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const root = new THREE.Group(); root.name = 'REBUILD_MAIN'; const RB = new THREE.Group(); RB.name = 'REBUILD'; RB.add(root); scene.add(RB);
  const MAIN = { root, layout: { L: 40, zN: -5, zS: 5 }, spec: { FH: 3.6, floors: 3 }, toWorld: (x, z) => [x, z], stairwells: [{ x1: 15, x2: 18, z1: -4, z2: 4, f: 0 }] };
  const desk = f => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .8, .6), new THREE.MeshStandardMaterial({ color: 0x8a6a4a })); m.position.set(0, f * 3.6 + .4, 0); root.add(m); return m; };
  const d0 = desk(0), d1 = desk(1), d2 = desk(2);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 10, .3), new THREE.MeshStandardMaterial()); wall.position.set(0, 5, -5); root.add(wall);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1, .05, .2), new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 1 })); lamp.position.set(2, 3, 0); root.add(lamp);
  const r = fakeRenderer(), lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world: { OUT: new THREE.Group(), items: [] }, floors: [], getRBG: () => ({ MAIN }) });
  await lb.run();
  const seen = () => { let s; r.onRender = () => { s = [d0, d1, d2, wall, lamp].map(o => o.layers.test(cam.layers) ? 1 : 0).join(''); }; cam.updateMatrixWorld(); r.render(scene, cam); return s; };
  cam.position.set(0, 1.6, 60); assert.equal(seen(), '00011', '멀리: 책상 없음 · 외벽 · 형광등 남김');
  cam.position.set(0, 1.6, 12); assert.equal(seen(), '11111', '근처(12m 안)');
  cam.position.set(0, 1.6 + 3.6, 0); assert.equal(seen(), '01011', '2층 안: 다른 층 책상 없음');
  cam.position.set(16, 1.6, 0); assert.equal(seen(), '11011', '1층 계단실: 한 층 위까지');
  cam.position.set(0, 1.6, 60); r.onRender = null; assert.equal(d0.layers.test(cam.layers), true, '그리기 밖에서는 늘 보통 레이어');
});

test('글로우 스프라이트: 같은 텍스처의 가산 스프라이트를 인스턴스 하나로 · 투명도 · 숨김을 매 프레임 따라간다', () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const tex = new THREE.Texture(), r = fakeRenderer(), sps = [];
  for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })); sp.position.set(i, 2, 0); sp.scale.set(2, 1, 1); scene.add(sp); sps.push(sp); }
  const normal = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, opacity: .1 })); scene.add(normal);
  scene.updateMatrixWorld();
  const lb = createLateBatch({ THREE, renderer: r, scene, camera: cam, world: { OUT: new THREE.Group() }, floors: [] });
  lb.glowScan(); lb.glowTick();
  const inst = scene.children.find(o => o.name === 'LB_glow'); assert.ok(inst); assert.equal(inst.geometry.instanceCount, 5);
  assert.deepEqual([...inst.geometry.attributes.iScale.array.slice(0, 2)], [2, 1]); assert.equal(inst.geometry.attributes.iCol.array[3], .5);
  sps[1].visible = false; sps[2].material.opacity = 0; lb.glowTick(); assert.equal(inst.geometry.instanceCount, 3);
  r.onRender = () => { assert.equal(sps[0].layers.test(cam.layers), false); assert.equal(normal.layers.test(cam.layers), true, '일반 혼합은 그대로'); }; r.render(scene, cam);
  sps[3].material.blending = THREE.NormalBlending; lb.glowTick(); assert.equal(inst.geometry.instanceCount, 2, '조건이 바뀐 것은 원래대로');
  r.onRender = () => assert.equal(sps[3].layers.test(cam.layers), true); r.render(scene, cam);
});
