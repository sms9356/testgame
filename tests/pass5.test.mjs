import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { fillWhiteMaps, whiteTex } from '../shaderWarm.js';
import { createLateBatch } from '../lateBatch.js';
import { createStaticDistanceLOD } from '../staticDistanceLOD.js';
import { FXAAShader } from '../fx.js';

const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const fake = () => ({ render() {} });
const setup = () => { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam); const OUT = new THREE.Group(); scene.add(OUT); return { scene, cam, OUT, world: { OUT, items: [], doors: [], props: [] } }; };
const box = (col = 0x777777, s = .4) => new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: col }));
const lb = (w, o = {}) => createLateBatch({ THREE, renderer: fake(), scene: w.scene, camera: w.cam, world: w.world, floors: [], pass4: true, pass5: true, ...o });

test('흰 맵 채우기: 맵 없는 기본 재질만 (결과 같음) · 패치 · 투명 · 기존 맵은 그대로', () => {
  const s = new THREE.Scene(), tex = new THREE.Texture();
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshBasicMaterial(), c = new THREE.MeshStandardMaterial({ map: tex }), d = new THREE.MeshStandardMaterial({ transparent: true, opacity: .5 }), e = new THREE.MeshStandardMaterial();
  e.onBeforeCompile = () => {};
  for (const m of [a, b, c, d, e]) s.add(new THREE.Mesh(new THREE.BoxGeometry(), m));
  assert.equal(fillWhiteMaps(s, THREE), 3);
  const w = whiteTex(THREE); assert.equal(a.map, w); assert.equal(a.roughnessMap, w); assert.equal(a.metalnessMap, w); assert.equal(a.normalMap, null, '노멀맵은 채우지 않는다');
  assert.equal(b.map, w); assert.equal(c.map, tex); assert.equal(c.roughnessMap, w); assert.equal(d.map, null); assert.equal(e.map, null);
  assert.deepEqual([...w.image.data], [255, 255, 255, 255]); assert.equal(w.userData.whiteMap, true);
});

test('흰 맵 채우기: uv 없는 지오메트리가 쓰는 재질은 건너뛴다 (같은 재질을 uv 있는 메시가 같이 써도)', () => {
  const s = new THREE.Scene(), noUV = new THREE.BufferGeometry(); noUV.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial();
  s.add(new THREE.Mesh(noUV, a), new THREE.Mesh(new THREE.BoxGeometry(), b), new THREE.Mesh(noUV, b));
  assert.equal(fillWhiteMaps(s, THREE), 0); assert.equal(a.map, null); assert.equal(b.map, null);
});

test('흰 맵을 "맵 없음"으로 보는 곳: 재질 보강 · 소품 질감 · 표면 거시 변이 · 표면 디테일', () => {
  assert.match(src('plainUpgrade.js'), /\(m\.map && !m\.map\.userData\.whiteMap\)/);
  assert.match(src('propTextureDetail.js'), /!m\.map \|\| \(m\.map\.userData && m\.map\.userData\.whiteMap\)/);
  assert.match(src('surfaceMacro.js'), /!m\.map \|\| m\.map\.userData\.whiteMap/);
  assert.match(src('surfaceDetail.js'), /\(!m\.map \|\| m\.map\.userData\.whiteMap\)/);
});

test('늦은 배칭(5차): 칸에 혼자 남은 같은 재질 메시는 128m 안에서 다시 모은다 (4차는 못 합침)', async () => {
  const run = async p5 => { const w = setup(), m = new THREE.MeshStandardMaterial({ color: 0x777777 });
    for (const x of [2, 70]) { const o = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), m); o.position.set(x, 1.5, 2); w.OUT.add(o); }
    return (await lb(w, { pass5: p5 }).run()).cells; };
  assert.equal(await run(true), 1); assert.equal(await run(false), 0);
});

test('늦은 배칭(5차): 바깥 작은 소품 칸은 lbSmall (먼 거리 생략 대상) · 큰 물체 칸은 아님', async () => {
  const w = setup();
  for (let i = 0; i < 3; i++) { const o = box(); o.position.set(i, .2, 2); w.OUT.add(o); }
  for (let i = 0; i < 3; i++) { const o = box(0x777777, 4); o.position.set(i * 5, 2, 10); w.OUT.add(o); }
  await lb(w).run();
  const ms = w.OUT.children.filter(o => o.userData.lateBatch); assert.equal(ms.length, 2);
  assert.deepEqual(ms.map(o => !!o.userData.lbSmall).sort(), [false, true]);
});

test('늦은 배칭(5차): 풀린 칸은 바뀐 것만 빼고 바로 다시 묶는다 · 그리지 않는 원본은 행렬 자동 갱신을 끄고, 풀면 되돌린다', async () => {
  const w = setup(), ms = [];
  for (let i = 0; i < 4; i++) { const o = box(); o.position.set(i * .7, .2, 2); w.OUT.add(o); ms.push(o); }
  const L = lb(w); await L.run();
  assert.ok(ms.every(o => o.matrixAutoUpdate === false), '원본 행렬 고정');
  ms[1].position.y += .5;   // 행렬 자동 갱신이 꺼져 있어도 위치 변화를 잡는다
  L.check(); assert.equal(L.info().live, 0); assert.ok(ms.every(o => o.matrixAutoUpdate === true), '풀면 되돌린다');
  L.redoStep(); assert.equal(L.info().live, 1, '나머지 셋으로 다시'); assert.equal(L.info().redone, 1);
  assert.equal(ms[1].matrixAutoUpdate, true); assert.equal(ms[0].matrixAutoUpdate, false);
});

test('늦은 배칭(5차): needsUpdate 만으로는 풀지 않고, 맵이 바뀌면 푼다', async () => {
  const w = setup(), ms = [];
  for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: 0x100000 * (i + 1) })); o.position.set(i * .7, .2, 2); w.OUT.add(o); ms.push(o); }
  const L = lb(w); await L.run(); assert.equal(L.info().live, 1);
  ms[0].material.needsUpdate = true; L.check(); assert.equal(L.info().live, 1);
  ms[0].material.map = new THREE.Texture(); L.check(); assert.equal(L.info().live, 0);
});

test('늦은 배칭(5차): 문 기록이 쥔 물체도 합친다 (움직이면 감시가 푼다)', async () => {
  const w = setup(), ms = [];
  for (let i = 0; i < 3; i++) { const o = box(); o.position.set(i * .7, .2, 2); w.OUT.add(o); ms.push(o); }
  w.world.doors.push({ mesh: ms[0], pivot: ms[1] });
  assert.equal((await lb(w).run()).merged, 3);
  const w4 = setup(), m4 = []; for (let i = 0; i < 3; i++) { const o = box(); o.position.set(i * .7, .2, 2); w4.OUT.add(o); m4.push(o); }
  w4.world.doors.push({ mesh: m4[0], pivot: m4[1] }); assert.equal((await lb(w4, { pass5: false }).run()).merged, 0, '4차는 문 둘을 빼서 하나만 남는다');
});

test('먼 거리 생략: lbSmall 칸은 12m 넘어도 대상 · 먼 것만 매 프레임 돈다', () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const g = new THREE.BoxGeometry(30, 1, 30), near = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), far = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), big = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  for (const m of [near, far, big]) { m.userData.baked = true; scene.add(m); } near.userData.lbSmall = far.userData.lbSmall = true;
  far.position.set(200, 0, 0); big.position.set(200, 0, 0); scene.updateMatrixWorld();
  const lod = createStaticDistanceLOD(scene); let seen = null;
  lod.render(cam, 0, 'mid', () => { seen = [near, far, big].map(m => m.layers.test(cam.layers)); });
  assert.deepEqual(seen, [true, false, true]); assert.equal(far.layers.test(cam.layers), true, '그린 뒤 되돌린다');
});

test('성능 5차 배선: ?nopass5 · 흰 맵 · FXAA(보통) · 늦게 붙은 물체 20초 · 변형 진단', () => {
  const g = src('game.js'), fx = src('fx.js');
  assert.match(g, /const P5 = P4 && !\/\[\?&\]nopass5\\b\/\.test\(location\.search\);/);
  assert.match(g, /if \(P5 && !ENGINE\.webgpu\) try \{ T\.whiteMaps = fillWhiteMaps\(scene, THREE\); \}/, 'WebGPU 에서는 채우지 않는다 (파이프라인 오류)');
  assert.ok(g.indexOf('T.alphaTestOff = normalizeMaterials(scene)') < g.indexOf('T.whiteMaps = fillWhiteMaps'), 'alphaTest 정리 뒤에');
  assert.match(g, /\{ msaa: 0, fxaa: P5 \}/); assert.match(g, /pass5: P5/); assert.match(g, /EVERY = P5 \? 20000 : 45000/); assert.match(g, /window\.__variants = /);
  assert.match(fx, /fxaa\.enabled = !!\(o && o\.fxaa\) && q !== 'low' && ms === 0;/); assert.match(fx, /composer\.addPass\(output\); composer\.addPass\(fxaa\);/);
  assert.match(FXAAShader.fragmentShader, /gl_FragColor = vec4\(\(lb < lo \|\| lb > hi\) \? a : b, cM\.a\);/);
});
