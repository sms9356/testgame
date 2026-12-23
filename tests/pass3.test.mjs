import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { collectWarm, warmBatches, objSig, normalizeMaterials } from '../shaderWarm.js';
import { planBudget, dedupeSources, shrinkCanvasSource, auditTextures, summarize, texBytes, disposeOrphans } from '../vramBudget.js';
import { createTextureBudget } from '../textureBudget.js';
import { installPerf, installLightAddHook, setWarmTargets, prewarmFloors } from '../perfStabilizer.js';

test('셰이더 준비 목록: 같은 재질 · 같은 물체 종류는 한 번, 건너뛰기 조건은 아래까지', () => {
  const s = new THREE.Scene(), m = new THREE.MeshStandardMaterial(), g = new THREE.BoxGeometry();
  for (let i = 0; i < 5; i++) s.add(new THREE.Mesh(g, m));
  const im = new THREE.InstancedMesh(g, m, 3); s.add(im);
  const hidden = new THREE.Group(); hidden.userData.noWarm = true; hidden.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial())); s.add(hidden);
  const out = collectWarm(s, { skip: o => o.userData.noWarm });
  assert.equal(out.length, 2, '일반 메시 1 + 인스턴스 1'); assert.notEqual(objSig(out[0]), objSig(out[1]));
});

test('셰이더 준비: 작은 묶음마다 한 대상으로 compile · 진행률 · 원래 대상 복원 · 그림자 조명 상태 준비/복원', async () => {
  const s = new THREE.Scene(), objs = []; for (let i = 0; i < 10; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); s.add(o); objs.push(o); }
  const RT = { rt: 1 }, calls = []; let cur = 'orig';
  const r = { info: { programs: [] }, extensions: { has: () => true }, getRenderTarget: () => cur, setRenderTarget: t => { cur = t; },
    compileAsync: (proxy) => { const seen = []; proxy.traverse(o => seen.push(o)); calls.push({ n: seen.length, target: cur, flag: st.flag }); r.info.programs.push({}); return Promise.resolve(); }, compile() {} };
  const st = { flag: 0 }, prog = [];
  const res = await warmBatches({ renderer: r, scene: s, camera: new THREE.PerspectiveCamera(), target: RT, objects: objs, batch: 4, onProgress: f => prog.push(f), prepare: () => { st.flag = 1; return 0; }, restore: v => { st.flag = v; } });
  assert.deepEqual(calls.map(c => c.n), [4, 4, 2]); assert.ok(calls.every(c => c.target === RT && c.flag === 1), '모두 렌더 타깃 하나 · 준비 상태에서');
  assert.equal(cur, 'orig'); assert.equal(st.flag, 0); assert.equal(prog[prog.length - 1], 1); assert.equal(res.progs, 3); assert.equal(res.timedOut, false);
});

test('결과가 같은 alphaTest 끄기: 맵 없는 불투명 재질만', () => {
  const s = new THREE.Scene(), a = new THREE.MeshStandardMaterial({ alphaTest: .5 }), b = new THREE.MeshStandardMaterial({ alphaTest: .5, map: new THREE.Texture() }), c = new THREE.MeshStandardMaterial({ alphaTest: .5, transparent: true, opacity: .5 });
  [a, b, c].forEach(m => s.add(new THREE.Mesh(new THREE.BoxGeometry(), m)));
  assert.equal(normalizeMaterials(s), 1); assert.equal(a.alphaTest, 0); assert.equal(b.alphaTest, .5); assert.equal(c.alphaTest, .5);
});

const R = (o) => ({ source: o.source || {}, tex: new Set(), kind: 'image', w: 1024, h: 1024, mip: true, hero: false, users: 1, bytes: texBytes(o.w || 1024, o.h || 1024), ...o });
test('VRAM 예산: 큰 것부터 반씩, 주인공(2K)은 나머지를 다 줄인 뒤에만 · 예산 안', () => {
  const MiB = 1048576, list = [R({ w: 2048, h: 2048, hero: true }), ...Array.from({ length: 12 }, () => R({}))];
  // 1K 12장(밉맵 포함 ≈ 64MiB) + 주인공 2K(≈ 21MiB) = 85MiB → 예산 48MiB
  const p = planBudget(list, { budgetBytes: 48 * MiB, cap: 1024, heroCap: 2048 });
  assert.ok(p.fits); assert.ok(p.totalBytes <= 48 * MiB);
  assert.equal(p.plan.get(list[0].source), 2048, '주인공은 2K 유지'); assert.ok([...list.slice(1)].some(r => p.plan.get(r.source) === 512));
  const q = planBudget([R({ w: 4096, h: 4096 })], { budgetBytes: 1e12, cap: 1024 }); assert.equal([...q.plan.values()][0], 1024, '기본 상한 1K');
  const z = planBudget(list, { budgetBytes: 1 * MiB, cap: 1024, minDim: 256 }); assert.ok(!z.fits); assert.ok([...z.plan.values()].every(d => d >= 256), '최소 256');
  const col = R({ w: 1024, h: 1024 }), nor = R({ w: 1024, h: 1024, aux: true }), s2 = planBudget([col, nor], { budgetBytes: 7 * MiB, cap: 1024 });
  assert.equal(s2.plan.get(col.source), 1024, '색 그림은 그대로'); assert.equal(s2.plan.get(nor.source), 512, '같은 크기면 요철 그림부터 줄인다');
});

class FakeCanvas { constructor() { this.width = 0; this.height = 0; this.draws = []; } getContext() { const c = this; return { drawImage(src, x, y, w, h) { c.draws.push([src, w, h]); }, imageSmoothingQuality: '' }; } }
test('정적 캔버스 줄이기: 작은 캔버스로 바꾸고, 나중에 다시 그리면(needsUpdate) 원래 캔버스로', () => {
  globalThis.HTMLCanvasElement = FakeCanvas;
  try {
    const orig = new FakeCanvas(); orig.width = 1024; orig.height = 512;
    const t = new THREE.Texture(orig), t2 = t.clone(); let disp = 0; t.addEventListener('dispose', () => disp++);
    const r = { source: t.source, tex: new Set([t, t2]), kind: 'canvas', w: 1024, h: 512, mip: true };
    assert.equal(shrinkCanvasSource(r, 256, () => new FakeCanvas()), true);
    assert.equal(t.source.data.width, 256); assert.equal(t.source.data.height, 128); assert.equal(t2.image, t.image, '같은 원본을 쓰는 텍스처도'); assert.ok(disp >= 1, 'GPU 쪽 정리');
    const v0 = t.version; t.needsUpdate = true; assert.equal(t.source.data, orig, '다시 그리면 원래 캔버스'); assert.equal(t.version, v0 + 1);
    t2.needsUpdate = true; assert.equal(t2.source.data, orig); assert.equal(t2.version, 2, '훅이 풀려 보통 needsUpdate');
  } finally { delete globalThis.HTMLCanvasElement; }
});

test('같은 그림 합치기: 미리보기 키가 같고 전체 비교도 같을 때만 · 캔버스는 다시 그리면 자기 원본으로', () => {
  const mk = (id, kind = 'image') => { const t = new THREE.Texture({ width: 512, height: 512, id }); return { source: t.source, tex: new Set([t]), kind, w: 512, h: 512, users: 1, bytes: 1, t }; };
  const a = mk('A'), b = mk('A'), c = mk('B'), d = mk('A2'), e = mk('A', 'canvas'), list = [a, b, c, d, e];
  const res = dedupeSources(list, { thumb: r => r.source.data.id[0], same: (x, y) => x.source.data.id === y.source.data.id });
  assert.equal(res.merged, 2, 'b · e → a (d 는 미리보기만 같음)'); assert.equal(b.t.source, a.source); assert.equal(e.t.source, a.source); assert.notEqual(d.t.source, a.source);
  e.t.needsUpdate = true; assert.notEqual(e.t.source, a.source, '캔버스를 다시 그리면 자기 원본으로');
});

test('텍스처 예산 모듈: 원본별 한도(limit)는 품질 상한과 둘 중 작은 쪽 · 합친 텍스처 다시 등록', async () => {
  class Img { constructor(w, h) { this.width = w; this.height = h; } }
  const made = []; const tb = createTextureBudget({ quality: 'high', isStaticImage: i => i instanceof Img, yieldTask: () => Promise.resolve(), makeCanvas: () => { const c = new FakeCanvas(); made.push(c); return c; } });
  const t = new THREE.Texture(new Img(2048, 2048)), u = new THREE.Texture(new Img(2048, 1024));
  await tb.prepareTextures([t, u]); assert.equal(t.image.width, 1024, '높음 상한 1K');
  assert.equal(tb.originalDim(t.source), 2048); assert.ok(tb.has(t.source));
  await tb.setLimits(new Map([[t.source, 512]])); assert.equal(t.image.width, 512);
  const old = u.source; u.source = t.source; tb.relink(u, old); assert.equal(tb.has(old), false, '빈 기록은 지운다');
});

test('씬 텍스처 감사: 원본별 · 종류별 · 업로드된 것 따로 · 안 쓰는 것 정리', () => {
  const s = new THREE.Scene(), t1 = new THREE.Texture({ width: 256, height: 256 }), t2 = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  s.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: t1, normalMap: t1.clone() })));
  s.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.ShaderMaterial({ uniforms: { u: { value: t2 } } })));
  const A = auditTextures(s, { uploaded: t => t === t1 }); assert.equal(A.list.length, 2, '복제는 같은 원본');
  const S = summarize(A.list); assert.equal(S.sources, 2); assert.ok(S.uploadedMiB >= 0); assert.ok(S.byKind.data);
  const gone = new THREE.Texture(); let d = 0; gone.addEventListener('dispose', () => d++);
  assert.equal(disposeOrphans(new Set([gone, t1]), new Set([t1]), () => true), 1); assert.equal(d, 1);
});

test('점조명: 메인 씬에 붙는 즉시 풀로 흡수(카메라 레이어에서 뺀다) · 다른 씬(미니게임)은 그대로 · 예열 대상 하나', async () => {
  const hadWin = 'window' in globalThis; if (!hadWin) globalThis.window = {};
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.add(cam);
  const targets = [];
  const renderer = { info: { programs: [] }, extensions: { has: () => true }, getRenderTarget: () => null, setRenderTarget: t => targets.push(t), compileAsync: () => Promise.resolve(), compile() {} };
  installPerf({ THREE, renderer, scene, camera: cam, floors: [], world: { OUT: new THREE.Group(), props: [], items: [] } });
  installLightAddHook(THREE);
  const g = new THREE.Group(), L = new THREE.PointLight(); g.add(L); scene.add(g);
  assert.equal(L.layers.test(cam.layers), false, '붙자마자 숨김 (풀이 대신 비춘다)');
  const L2 = new THREE.PointLight(); scene.add(L2); assert.equal(L2.layers.test(cam.layers), false);
  const other = new THREE.Scene(), L3 = new THREE.PointLight(); other.add(L3); assert.equal(L3.layers.test(cam.layers), true, '미니게임 씬 조명은 그대로');
  const RT = { rt: true }; setWarmTargets(() => [RT]); await prewarmFloors(true, null);
  assert.deepEqual(targets.filter(t => t !== null), [RT]); assert.equal(targets.filter(t => t === RT).length, 1, '렌더 타깃 하나로만');
  if (!hadWin) delete globalThis.window;
});

test('성능 3차 배선: ?nopass3 로 끌 수 있고, 시작 전 준비 · 셰이더 대상 하나 · 상수 대신 uniform', () => {
  const g = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(g, /const P3 = P2 && !\/\[\?&\]nopass3\\b\/\.test\(location\.search\);/);
  assert.match(g, /const warmTargets = \(\) => P3 \? \[warmTarget\(\)\] :/, '셰이더 대상 하나');
  assert.match(g, /if \(P3 && !TEST && !NORENDER\) \{ const ov = \$\('loading'\);[\s\S]{0,300}prepareWorld\(\{ ui: true \}\)/, '시작 전 준비 화면');
  assert.match(g, /if \(P3\) \{ setWarmTargets\(warmTargets\); installLightAddHook\(THREE\); \}/);
  assert.match(g, /getTargets: P3 \? warmTargets : undefined/, '늦은 배칭 예열도 대상 하나');
  assert.match(g, /if \(!P3 \|\| ENGINE\.webgpu\) \[25000, 60000\]\.forEach\(ms => setTimeout\(menuPrewarm, ms\)\);/, '메뉴 전체 예열은 3차에서 준비 단계로');
  for (const k of ['content', 'models', 'materials', 'textures', 'batch', 'shaders', 'upload']) assert.match(g, new RegExp(`mark\\('${k}'\\)`), '준비 단계 ' + k);
  const h = fs.readFileSync(new URL('../neighborhood2008.js', import.meta.url), 'utf8'); assert.doesNotMatch(h, /\$\{amb|\$\{dim|\$\{cap/, '동네 셰이더 상수 → uniform');
  const n = fs.readFileSync(new URL('../npcVisuals.js', import.meta.url), 'utf8'); assert.doesNotMatch(n, /'sway' \+ top|skinScatterFace' \+ warm/);
  const t = fs.readFileSync(new URL('../tex.js', import.meta.url), 'utf8'); assert.match(t, /\? 512 \* 512 : 256 \* 256/, '캔버스 2배는 256² 이하만');
  const l = fs.readFileSync(new URL('../loadingV2.js', import.meta.url), 'utf8'); assert.match(l, /__gateProgress/, '진행 막대는 실제 준비 단계');
});
