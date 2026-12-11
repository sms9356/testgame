import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { isLowEndDiscrete } from '../engine.js';
import { installPerf } from '../perfStabilizer.js';
import { createLateBatch } from '../lateBatch.js';

const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('보급형 외장 GPU 판별: 최소 사양급만 보통으로, 더 강한 GPU · 내장은 건드리지 않는다', () => {
  for (const n of ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 with Max-Q Design Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce GTX 1050 Ti', 'NVIDIA GeForce MX450', 'AMD Radeon RX 5500M'])
    assert.equal(isLowEndDiscrete(n), true, n);
  for (const n of ['NVIDIA GeForce RTX 3060 Laptop GPU', 'NVIDIA GeForce GTX 1660 Ti', 'NVIDIA GeForce GTX 1060 6GB', 'NVIDIA GeForce GTX 1080', 'AMD Radeon RX 6700 XT', 'Intel(R) UHD Graphics 620', ''])
    assert.equal(isLowEndDiscrete(n), false, n);
});

test('점조명 풀 크기: poolSize 로 정하고, 없으면 기본 6', () => {
  const hadWin = 'window' in globalThis; if (!hadWin) globalThis.window = {};
  const mk = (o) => { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
    const renderer = { info: { programs: [] }, extensions: { has: () => true }, getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => Promise.resolve(), compile() {} };
    installPerf({ THREE, renderer, scene, camera: cam, floors: [], world: { OUT: new THREE.Group(), props: [], items: [] }, ...o });
    return scene.getObjectByName('perfLightPool').children.filter(l => l.userData.perfPool).length; };
  assert.equal(mk({ poolSize: 3 }), 3); assert.equal(mk({}), 6);
  if (!hadWin) delete globalThis.window;
});

const fakeRenderer = () => ({ render() {} });
const scatter = (world, n, step) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: 0x777777 })); m.position.set(i * step, .2 + (i % 3) * 3, 2); world.OUT.add(m); } };

test('늦은 배칭(4차): 건물 밖은 64m 칸 · 16m 높이 띠로 묶어 드로콜을 줄인다 (끄면 24m · 4m)', async () => {
  const run = async (pass4) => { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
    const OUT = new THREE.Group(); scene.add(OUT); const world = { OUT, items: [], doors: [], props: [] };
    scatter(world, 12, 5);   // x 0~55m, 높이 0.2~6.2m
    const lb = createLateBatch({ THREE, renderer: fakeRenderer(), scene, camera: cam, world, floors: [], pass4 });
    return lb.run(); };
  const a = await run(true), b = await run(false);
  assert.equal(a.cells, 1, '한 칸'); assert.equal(a.merged, 12); assert.ok(b.cells > a.cells, '예전 방식은 여러 칸');
});

test('늦은 배칭(4차): 소품 목록은 참조 검사에서 빼서(병합 후보로) 남긴다', async () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const OUT = new THREE.Group(); scene.add(OUT); const ms = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshStandardMaterial({ color: 0x777777 })); m.position.set(i * .7, .2, 2); OUT.add(m); ms.push(m); }
  const world = { OUT, items: [], doors: [], props: ms.map(mesh => ({ mesh })) };
  const st4 = await createLateBatch({ THREE, renderer: fakeRenderer(), scene, camera: cam, world, floors: [], pass4: true }).run();
  assert.equal(st4.merged, 4);
  const sc2 = new THREE.Scene(), O2 = new THREE.Group(); sc2.add(cam.clone(), O2); const ms2 = ms.map(m => { const c = new THREE.Mesh(m.geometry, m.material.clone()); c.position.copy(m.position); O2.add(c); return c; });
  const st3 = await createLateBatch({ THREE, renderer: fakeRenderer(), scene: sc2, camera: cam, world: { OUT: O2, items: [], doors: [], props: ms2.map(mesh => ({ mesh })) }, floors: [] }).run();
  assert.equal(st3.merged, 0, '3차 방식은 소품 목록을 참조로 보고 뺀다');
});

test('성능 4차 배선: ?nopass4 · 준비 중 렌더 멈춤 · 늦은 설치 먼저 실행 · 보통 프리셋', () => {
  const g = src('game.js'), fx = src('fx.js');
  assert.match(g, /const P4 = P3 && !\/\[\?&\]nopass4\\b\/\.test\(location\.search\);/);
  assert.match(g, /!\(P4 && window\.__gateProgress != null\)\) staticLOD\.render/, '준비 화면 동안 씬을 그리지 않는다');
  assert.match(g, /T\.lateRun = await flushLate\(\)/, '부팅 꼬리 설치를 기다리지 않고 바로 실행');
  assert.match(g, /const LOW_DGPU = P4 && DGPU && isLowEndDiscrete\(/);
  assert.match(g, /QUAL\.mid\.pr = \.75/, '보통: 렌더 배율 0.75');
  assert.match(g, /fx\.setQuality\(q3, P4 && q3 === 'mid' \? \{ msaa: 0, fxaa: P5 \} : undefined\)/, '보통: MSAA 끔');
  assert.match(g, /poolSize: P4 && \/\^\(mid\|low\|igpu\)\$\/\.test\(qCur\) \? 3 : 6/, '보통 이하 점조명 3개');
  assert.match(g, /pass4: P4/);
  assert.match(fx, /const ms = o && o\.msaa != null \? o\.msaa :[^;]*; setMSAA\(ms\);/);
});
