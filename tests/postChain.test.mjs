// 후처리 뼈대(v569): 가짜 렌더러로 실제 createFX 를 돌려 패스마다 무엇을 읽고 어디에 쓰는지 · 모션 블러를 끄는 규칙 · 되돌리기(?nopass7) · 저장된 설정
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { createFX } from '../fx.js';
import { wantPass7, aoSnap, createMotion, setHero, MB, BLUR_TAPS } from '../postChain.js';
import { DEF, parseSET, migrateSET } from '../settings.js';

// 그리기마다 { 대상, 재질, 읽은 텍스처들 } 을 적는 렌더러
function fake(ext = true) {
  let rt = null; const log = [], comp = [];
  const r = { log, comp, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, toneMappingExposure: 1.3, autoClear: true, state: { buffers: { stencil: { setTest() {} } } },
    getSize: v => v.set(800, 400), getPixelRatio: () => .75, getRenderTarget: () => rt, setRenderTarget: t => { rt = t; }, clear() {}, clearDepth() {}, getClearColor: c => c, setClearColor() {}, getClearAlpha: () => 1, setClearAlpha() {}, extensions: { has: () => ext },
    render(o) { const m = o.material, reads = []; if (m && m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) reads.push([k, v]); } log.push({ rt, m, reads, scene: !!o.isScene }); },
    compileAsync(o) { comp.push({ rt, m: o.material }); return Promise.resolve(o); } };
  return r;
}
const cam = () => { const c = new THREE.PerspectiveCamera(72, 2, .05, 320); c.position.set(0, 1.6, 0); c.updateMatrixWorld(); return c; };
const ctx = (now, o = {}) => ({ floor: 0, fear: 0, flash: 0, outdoors: false, floorY: 0, lum: .5, now, play: true, ...o });
const mk = (pass7, q, o) => { const r = fake(), s = new THREE.Scene(), c = cam(); s.add(c); const fx = createFX(r, s, c, { pass7 }); fx.resize(800, 400, .75); fx.setQuality(q, o); fx.setOpts({ mblur: true }); return { r, s, c, fx }; };
const MID = { msaa: 0, fxaa: true };
// 읽는 텍스처(깊이 포함)가 지금 쓰는 버퍼의 것이면 피드백 고리
const loops = log => log.filter(d => d.rt && d.reads.some(([, t]) => t === d.rt.texture || (d.rt.depthTexture && t === d.rt.depthTexture)));

for (const [name, q, o, ao] of [['보통(FXAA)', 'mid', MID, false], ['보통 + AO', 'mid', MID, true], ['높음 + AO', 'high', undefined, true], ['높음', 'high', undefined, false]]) test(`새 사슬 ${name}: 장면은 늘 RT1, resolve 만 RT1 → RT2, 피드백 고리 없음`, async () => {
  const { r, c, fx } = mk(true, q, o), { renderTarget1: A, renderTarget2: B } = fx.composer; await fx.setAO(ao);
  for (let f = 0; f < 3; f++) { r.log.length = 0; c.rotation.y += .02; fx.render(.016, ctx(1000 + f * 16));
    assert.deepEqual(loops(r.log), [], '읽는 버퍼에 쓰지 않는다'); const L = r.log, find = n => L.filter(d => d.m && d.m.name === n);
    assert.equal(L[0].scene, true); assert.equal(L.filter(d => d.scene).length, 1, '장면은 한 번만 그린다'); assert.equal(L[0].rt, A, `프레임 ${f}: 장면은 RT1`);
    const [rs] = find('fxResolve'), [fi] = find('fxFinal'); assert.equal(find('fxResolve').length, 1); assert.equal(rs.rt, B); assert.ok(rs.reads.some(([k, t]) => k === 'tDiffuse' && t === A.texture)); assert.ok(rs.reads.some(([k, t]) => k === 'tDepth' && t === A.depthTexture));
    assert.ok(fi.reads.some(([k, t]) => k === 'tDiffuse' && t === B.texture)); assert.equal(fi.rt, q === 'mid' ? A : null, 'final 은 화면으로, FXAA 가 뒤에 있으면 RT1 로'); assert.equal(L.at(-1).rt, null, '마지막은 화면');
    // 깊이를 읽는 패스는 어느 것도 RT1 에 쓰지 않는다
    for (const d of L) if (d.reads.some(([, t]) => t === A.depthTexture)) assert.notEqual(d.rt, A, d.m.name);
    const aoDraws = L.filter(d => fx.post.ao && [fx.post.ao.gtaoMaterial, fx.post.ao.pdMaterial].includes(d.m)); assert.equal(aoDraws.length, ao ? 2 : 0, 'AO 는 계산 · 잡음 제거 두 번뿐 (복사 · 곱하기 패스 없음)');
    assert.equal(rs.m.uniforms.uAo.value, ao ? 1 : 0); assert.equal(rs.m.uniforms.uMb.value.z, f ? 1 : 0, '첫 프레임만 블러 끔'); assert.equal(rs.m.uniforms.uTaps.value, q === 'high' ? 8 : 5); }
  if (ao) { const a = fx.post.ao; assert.deepEqual([a.pdRenderTarget.width, a.pdRenderTarget.height], [300, 150], 'AO 버퍼는 화면(600x300)의 절반'); await fx.setAO(true, true); assert.equal(a.pdRenderTarget.width, 600, '최고는 같은 크기'); }
});

test('버퍼: 깊이 텍스처는 처음부터 RT1 에만 · RT2 는 한 표본 · 깊이 해상은 읽는 프레임에만 · 블룸 크기는 창 크기 기준 한 번', async () => {
  const { r, fx } = mk(true, 'high'), { renderTarget1: A, renderTarget2: B } = fx.composer; const d0 = A.depthTexture; assert.ok(d0); assert.equal(B.depthTexture, null); assert.equal(B.depthBuffer, false); assert.equal(A.samples, 4); assert.equal(B.samples, 0);
  await fx.setAO(true); assert.equal(A.depthTexture, d0, 'AO 를 켜도 버퍼를 갈아 끼우지 않는다');
  fx.render(.016, ctx(0)); assert.equal(A.resolveDepthBuffer, true); await fx.setAO(false); fx.render(.016, ctx(16)); assert.equal(A.resolveDepthBuffer, false, 'AO · 블러가 다 쉬면 깊이 해상도 쉰다');
  const br = fx.post.bloom.renderTargetBright; assert.deepEqual([br.width, br.height], [200, 100]); let n = 0; const s0 = br.dispose.bind(br); br.dispose = () => { n++; s0(); };
  fx.resize(800, 400, .6); fx.resize(800, 400, .5); assert.equal(n, 0, '동적 해상도 단계마다 블룸 버퍼를 다시 만들지 않는다'); fx.resize(1000, 500, .5); assert.equal(n, 1); assert.deepEqual([br.width, br.height], [250, 125]);
  const old = mk(false, 'high').fx.composer.passes[2].renderTargetBright; assert.deepEqual([old.width, old.height], [200, 100], '예전 사슬과 같은 블룸 크기'); assert.ok(r.log.length);
});

test('?nopass7 · ?perfbase · 소프트웨어 GL → 예전 사슬 그대로 / 낮음은 합성기 없이 화면 직접 · 준비 작업 0', async () => {
  assert.equal(wantPass7('', false), true); assert.equal(wantPass7('?a=1&nopass7', false), false); assert.equal(wantPass7('?perfbase', false), false); assert.equal(wantPass7('?nopass70', false), true); assert.equal(wantPass7('', true), false);
  const { r, c, fx } = mk(false, 'high'); assert.equal(fx.pass7, false); assert.equal(fx.composer.renderTarget1.depthTexture, null); assert.equal(fx.composer.renderTarget2.samples, 4);
  assert.deepEqual(fx.composer.passes.map(p => p.constructor.name), ['RenderPass', 'ShaderPass', 'UnrealBloomPass', 'ShaderPass', 'OutputPass', 'ShaderPass']); const fin = fx.composer.passes[3];
  fx.render(.016, { ...ctx(0), yaw: 0, pitch: 0 }); c.rotation.y = .05; fx.render(.016, { ...ctx(16), yaw: .05, pitch: 0 }); assert.ok(fin.uniforms.uBlur.value.x > 0, '예전 회전 블러도 그대로'); assert.equal(fin.material.isRawShaderMaterial, undefined); assert.equal('MERGED_OUT' in fin.material.defines, false); assert.equal(await fx.warm('high', { ao: true }), 0); assert.equal(r.comp.length, 0);
  for (const p7 of [true, false]) { const L = mk(p7, 'low'); L.r.log.length = 0; L.fx.render(.016, ctx(0)); assert.equal(L.r.log.length, 1); assert.equal(L.r.log[0].rt, null); assert.equal(await L.fx.warm('low'), 0); assert.equal(await L.fx.warm('igpu'), 0); assert.equal(L.r.comp.length, 0); }
});

test('fx.warm: 그 품질에서 실제로 그리는 후처리 재질을 빠짐없이, 같은 종류의 대상으로 컴파일한다', async () => {
  for (const [q, o, w] of [['mid', MID, { ao: false, fxaa: true }], ['high', undefined, { ao: true, fxaa: false }]]) {
    const { r, c, fx } = mk(true, q, o); const keep = { keep: 1 }; r.setRenderTarget(keep); const n = await fx.warm(q, w); assert.equal(r.getRenderTarget(), keep, '그리던 대상을 되돌린다'); r.setRenderTarget(null); assert.equal(n, r.comp.length);
    assert.equal(!!(fx.post.ao && fx.post.ao.enabled), false, '준비만 하고 켜지는 않는다'); await fx.setAO(w.ao); r.log.length = 0; c.rotation.y = .01; fx.render(.016, ctx(0));
    for (const d of r.log.filter(d => !d.scene)) assert.ok(r.comp.some(k => k.m === d.m && (d.m.isRawShaderMaterial || !k.rt === !d.rt)), '준비 안 된 재질 ' + (d.m.name || d.m.type)); }
  const r = fake(false), s = new THREE.Scene(), c = cam(), fx = createFX(r, s, c, { pass7: true }); assert.equal(await fx.warm('high', { ao: true }), 0, '병렬 컴파일이 없으면 건너뛴다');
});

test('모션 블러를 끄는 프레임: 순간이동 · 컷 · 층 이동 · 멈칫 · 시야각 점프 · 플레이 아님(그다음 프레임까지) · 설정', () => {
  const run = (change, c1 = {}, dt = .016, on = true) => { const m = createMotion(), c = cam(); m.step(c, ctx(0), .016, true); c.position.x += .03; c.updateMatrixWorld(); assert.equal(m.step(c, ctx(16), .016, true), true, '걷는 중에는 켜짐');
    c.position.x += .03; change && change(c); c.updateProjectionMatrix(); c.updateMatrixWorld(); const r = m.step(c, ctx(32, c1), dt, on), why = m.why; c.position.x += .03; c.updateMatrixWorld(); return [r, why, m.step(c, ctx((c1.now ?? 32) + 16, { floor: c1.floor ?? 0 }), .016, true)]; };
  assert.deepEqual(run(), [true, '', true]);
  assert.deepEqual(run(c => { c.position.x += 1.3; }), [false, 'move', true]); assert.deepEqual(run(c => { c.rotation.y += .7; }), [false, 'turn', true]); assert.deepEqual(run(c => { c.fov = 60; }), [false, 'fov', true]); assert.deepEqual(run(c => { c.aspect = 1.5; }), [false, 'fov', true]);
  assert.deepEqual(run(null, { floor: 1 }), [false, 'floor', true]); assert.deepEqual(run(null, {}, .12), [false, 'gap', true]); assert.deepEqual(run(null, { now: 500 }, .066), [false, 'gap', true], '게임 dt 는 .066 에서 잘린다 → 프레임 시각으로 잰다');
  assert.deepEqual(run(null, { play: false }), [false, 'state', false], '메뉴 · 컷에서 돌아온 첫 프레임도'); assert.deepEqual(run(null, {}, .016, false), [false, 'off', true]); assert.equal(run(c => { c.position.x = NaN; })[0], false, '값이 깨지면 끔');
  const m = createMotion(), c = cam(); m.step(c, ctx(0), .016, true); assert.equal(m.step(c, ctx(16), .016, true), false); assert.equal(m.why, 'still', '멈춰 있으면 표본도 뽑지 않는다'); c.position.x = .1; c.updateMatrixWorld(); m.cut(); assert.equal(m.step(c, ctx(32), .016, true), false);
});

test('시야 확대(Z)를 당기고 놓는 동안 블러가 깜빡이지 않는다 (20 · 30 · 60fps) · 진짜 시야각 컷은 끈다', () => {
  for (const fps of [20, 30, 60]) { const m = createMotion(), c = cam(), dt = 1 / fps; let k = 0, now = 0; m.step(c, ctx(0), dt, true);
    for (let i = 0; i < fps * 3; i++) { const z = i < fps * 1.5 ? 1 : 0; k += (z - k) * Math.min(1, dt * (z ? 4.5 : 7)); c.fov += (72 * (1 - .55 * k) - c.fov) * Math.min(1, dt * 6); c.position.x += 1.5 * dt; c.updateProjectionMatrix(); c.updateMatrixWorld(); now += dt * 1000; assert.equal(m.step(c, ctx(now), dt, true), true, `${fps}fps ${i} ${m.why}`); }
    if (fps >= 30) { c.fov = 60; c.updateProjectionMatrix(); assert.equal(m.step(c, ctx(now + dt * 1000), dt, true), false); assert.equal(m.why, 'fov'); } }
});

test('절반 크기 AO: 계산 · 잡음 제거 · 확대가 같은 깊이 칸을 쓴다 (모서리를 읽어 구석이 더 어두워지지 않게)', async () => {
  const { fx } = mk(true, 'high'); await fx.setAO(true); const a = fx.post.ao, SNAP = 'floor(vUv * dSize + .25) + .5) / dSize';
  for (const m of [a.gtaoMaterial, a.pdMaterial]) { const main = m.fragmentShader.slice(m.fragmentShader.lastIndexOf('void main() {')); assert.ok(main.includes(SNAP)); for (const s of ['getDepth(dUv.xy)', 'getViewNormal(dUv)', 'getViewPosition(dUv, depth)', 'vUv * resolution / noiseResolution']) assert.ok(main.includes(s), s); assert.ok(!/get(Depth|ViewNormal|ViewPosition)\(vUv/.test(main)); }
  assert.match(fx.post.resolve.material.fragmentShader, /texelFetch\(tDepth, ivec2\(\(vec2\(q\) \+ \.5\) \/ sz \* ds \+ \.25\), 0\)/);
  for (const m of [fx.post.resolve.material, fx.post.final.material, a.gtaoMaterial, a.pdMaterial]) { const code = m.fragmentShader.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), n = c => code.split(c).length; assert.equal(n('{'), n('}'), '주석이 코드를 삼키지 않았다'); assert.equal(n('('), n(')')); }
  const up = fx.post.resolve.material.fragmentShader.replace(/\/\/.*/g, ''); for (const s of ['ivec2 b = ivec2(floor(p))', 'hi = ivec2(sz) - 1', 'float s = 0.0, w = 0.0']) assert.ok(up.includes(s), s);
  const pick = (i, n, d) => Math.floor(Math.fround((i + .5) / n) * d + .25);   // 셰이더와 같은 식 (n AO 칸 · d 깊이 칸)
  for (let i = 0; i < 480; i++) { assert.equal(pick(i, 480, 960), 2 * i + 1); assert.equal(pick(i, 480, 480), i, '같은 크기면 자기 칸'); } for (let i = 0, p = -1; i < 230; i++) { const t = pick(i, 230, 459); assert.ok(t > p && t < 459); p = t; }
  assert.equal(aoSnap('x'), 'x'); assert.equal(a.pdMaterial.uniforms.radius.value, 3); await fx.setAO(true, true); assert.equal(a.pdMaterial.uniforms.radius.value, 6);
});

test('재투영: 옆으로 걸으면 가까운 것이 더 많이, 돌리면 거리와 상관없이 같이 움직인다', () => {
  const shift = (move, z) => { const m = createMotion(), c = cam(), w = new THREE.Vector3(0, 1.6, -z); m.step(c, ctx(0), .016, true); const a = w.clone().project(c); move(c); c.updateMatrixWorld(); m.step(c, ctx(16), .016, true);
    const b = w.clone().project(c), q = new THREE.Vector4(b.x, b.y, b.z, 1).applyMatrix4(m.reproj); assert.ok(Math.abs(q.x / q.w - a.x) < 1e-4 && Math.abs(q.y / q.w - a.y) < 1e-4, '지난 프레임 자리와 같다'); return Math.abs(b.x - a.x); };
  const st = c => { c.position.x += .08; }, yaw = c => { c.rotation.y += .03; }; assert.ok(shift(st, 1) > shift(st, 10) * 8); assert.ok(Math.abs(shift(yaw, 1) - shift(yaw, 10)) < 1e-3); assert.equal(MB.shutter, .5); assert.equal(BLUR_TAPS('mid'), 5); assert.equal(BLUR_TAPS('high'), 8);
});

test('3인칭 주인공 캡슐: 발 · 머리가 뷰 공간으로 · 1인칭이면 꺼짐', () => {
  const A = new THREE.Vector4(), B = new THREE.Vector4(), c = cam(); c.position.set(0, 1.6, 3); c.updateMatrixWorld(); setHero(A, B, { p: { x: .4, y: 0, z: 0 }, h: 1.75, r: .42 }, c);
  assert.ok(Math.abs(A.x - .4) < 1e-6 && Math.abs(A.y + 1.6) < 1e-6 && Math.abs(A.z + 3) < 1e-6); assert.equal(A.w, .42); assert.ok(Math.abs(B.y - .15) < 1e-6); assert.equal(B.w, 1); setHero(A, B, null, c); assert.equal(B.w, 0);
});

test('설정: 처음 하는 플레이어만 켜짐 · 저장된 값은 그대로 · 이 항목이 없던 저장은 그때 화면(꺼짐)대로', () => {
  assert.equal(DEF.motionBlur, true); const load = o => migrateSET(parseSET(o == null ? null : JSON.stringify(o))).motionBlur;
  assert.equal(load(null), true); assert.equal(load({}), true); assert.equal(load({ motionBlur: false, fov: 80 }), false); assert.equal(load({ motionBlur: true }), true); assert.equal(load({ fov: 80 }), false); assert.equal(load({ fxv: 2, quality: 'high', motionBlur: false, flashReduce: true }), false);
});

test('게임 배선: 접근성 설정이면 끔 · 보통↔높음도 준비 뒤에 전환 · 로딩 끝 준비와 세 번 그리기 · 번역', () => {
  const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), g = src('game.js');
  const expr = g.match(/mblur: (.+?) \}\);/)[1], on = new Function('SET', 'REDUCED', 'return ' + expr), S = { motionBlur: true };
  assert.equal(on(S, { on: false }), true); assert.equal(on(S, { on: true }), false); for (const k of ['flashReduce', 'reduceMotion']) assert.equal(on({ ...S, [k]: true }, { on: false }), false, k); assert.equal(on({ motionBlur: false }, { on: false }), false);
  assert.match(g, /play: SET\.motionBlur && qCur !== 'low' && state === 'playing' && !P\.inElev/); assert.match(g, /self: heroCapsule\(\)/); assert.match(g, /RBG\.elevRide\(P\.x, P\.z\)/); assert.match(src('rebuildGame.js'), /R\.elevRide = /);
  const q = g.slice(g.indexOf('let qPending = null'), g.indexOf('function perfTick(dt)')); assert.ok(q.indexOf('fx.warm(f.to') > 0); assert.match(q, /lowNow === lowNext\) return void fx\.warm\(f\.to, postOpt\(f\.to\)\)/);
  const p = g.slice(g.indexOf('async function prepareWorld'), g.indexOf('window.__prepareNow')); assert.ok(p.indexOf('warmBatches(') < p.indexOf('fx.warm(qCur') && p.indexOf('fx.warm(qCur') < p.indexOf('i < 3') && p.indexOf('i < 3') < p.indexOf('prog(1, 1, 1)'));
  // 저사양(IGPU 켜짐)에서 높음으로 바꾸기 직전에도 AO 셰이더까지 준비한다 · WebGPU 는 아직 효과가 없으니 설정을 잠그고 알린다
  const af = g.match(/const aoFor = (.+?), postOpt = /)[1], aoFor = (dg, ig) => new Function('SET', 'DGPU', 'IGPU', 'return ' + af)({ quality: 'high' }, dg, ig); assert.equal(aoFor(true, true)('high'), true); assert.equal(aoFor(false, false)('high'), false); assert.equal(aoFor(true, true)('low'), false);
  const wg = g.match(/if \(ENGINE\.webgpu\) \{ const c = \$\('setMBlur'\); c\.disabled = true; c\.nextSibling\.nodeValue = ' ([^']+)'/)[1]; for (const l of ['en', 'ja', 'zh']) assert.ok(JSON.parse(src(`lang/${l}.json`))[wg], l);
  assert.match(src('fx.js'), /#ifdef MERGED_OUT\s+precision highp float; precision highp int; precision highp sampler2D;/);
  const key = src('index.html').match(/id="setMBlur"> ([^<]+)</)[1]; assert.match(key, /보통 이상/); for (const l of ['en', 'ja', 'zh']) { const j = JSON.parse(src(`lang/${l}.json`)); const t = JSON.stringify(j); assert.ok(t.includes(JSON.stringify(key) + ':'), l); assert.ok(!t.includes('흐림 (높음 이상)'), l); }
});

test('손전등 광선: 테두리에서 음수의 거듭제곱(NaN)이 나오지 않는다 (높음 화질의 검은 점선 동그라미)', async () => {
  const { readFileSync } = await import('node:fs'), rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), a = rd('fx.js'), cone = a.slice(a.indexOf('const coneM ='), a.indexOf('const cone = new THREE.Mesh'));
  for (const m of cone.matchAll(/pow\((.*?), [\d.]+\)/g)) assert.match(m[1], /^(max\(0\.0, |abs\()/, m[0]);
  assert.match(rd('fxWebGPU.js'), /pow\(vA\.oneMinus\(\)\.max\(0\), 1\.7\)/);
});
