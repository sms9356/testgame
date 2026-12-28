import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { ZONES, ENV_GAIN, IBL_DIFFUSE, ROOM_MEAN, RGBM_RANGE, decodeRGBM, pickZone, zoneGain, lumAround, dimIBLDiffuse, undimIBLDiffuse, initEnv, loadEnv, tickEnv, envInfo } from '../envZones.js';
import { envRoom } from '../surfaceDetail.js';
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), half = THREE.DataUtils.fromHalfFloat;

test('RGBM 왕복: 부호화 → 해독 오차가 작고 위아래가 뒤집혀 담긴다', () => {
  const w = 4, h = 3, val = (x, y, c) => [0, .002, .05, .7, 1, 3.3, 9, 20, 32][(x + y * 2 + c * 3) % 9], px = new Uint8ClampedArray(w * h * 8).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = [0, 1, 2].map(c => Math.sqrt(val(x, y, c) / RGBM_RANGE)), M = Math.max(1, Math.ceil(Math.max(...s) * 255)) / 255, i = (y * w + x) * 4;
    for (let c = 0; c < 3; c++) { px[i + c] = Math.round(s[c] / M * 255); px[i + w * h * 4 + c] = M * 255; } }
  const out = decodeRGBM(px, w, h); assert.equal(out.length, w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((h - 1 - y) * w + x) * 4; assert.equal(half(out[o + 3]), 1); for (let c = 0; c < 3; c++) { const v = val(x, y, c), top = Math.max(...[0, 1, 2].map(k => val(x, y, k))); assert.ok(Math.abs(half(out[o + c]) - v) <= .012 * Math.sqrt(v * top) + .001, `${x},${y},${c}: ${half(out[o + c])} ≠ ${v}`); } }
});

// 회색 방 평균을 실제 장면에서 잰다: 원점(예전과 같은 자리)에서 구 전체로 광선을 쏘아 입체각 평균 휘도
test('어두운 곳은 밝아지지 않는다: 이득 × 확산 배율 ≤ 지금 회색 방의 평균', () => {
  const env = envRoom(); env.updateMatrixWorld(true); const rc = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(), .1, 100), N = 6000; let sum = 0;
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; rc.ray.direction.set(r * Math.cos(a), y, r * Math.sin(a)); const h = rc.intersectObjects(env.children, false)[0]; if (h) { const c = h.object.material.color; sum += .2126 * c.r + .7152 * c.g + .0722 * c.b; } }
  const mean = sum / N; assert.ok(Math.abs(mean - ROOM_MEAN) < .004, '회색 방 평균 ' + mean.toFixed(4));
  for (const z of ['dark', 'hall', 'moon']) assert.ok(ENV_GAIN[z] * IBL_DIFFUSE <= Math.min(mean, ROOM_MEAN) + 1e-9, z);
  for (const z of ['gym', 'hall']) assert.equal(zoneGain(z, false), ENV_GAIN.dark, '불 꺼진 ' + z);
  assert.deepEqual(Object.keys(ENV_GAIN).sort(), [...ZONES].sort()); assert.ok(Math.max(...Object.values(ENV_GAIN)) === ENV_GAIN.dusk && ENV_GAIN.dusk <= .22); assert.equal(zoneGain('room'), 1);
});

test('구역 고르기: 바깥 · 지하 · 홀 · 교실, 문턱 떨림 막기, 정전', () => {
  const z = (s, p) => pickZone(s, p).zone;
  assert.equal(z({ out: true, day: .92 }), 'dusk'); assert.equal(z({ out: true, day: 0 }), 'moon'); assert.equal(z({ floor: 4, lum: 9 }), 'dark'); assert.equal(z({ floor: 0, hall: true }), 'hall'); assert.equal(z({ floor: 0, gym: true }), 'gym'); assert.equal(z({ floor: 0, lum: 2 }), 'class'); assert.equal(z({ floor: 1, lum: 0 }), 'dark'); assert.equal(z({}), 'dark');
  assert.equal(z({ floor: 0, lum: 2, blackout: true }, { lit: true }), 'dark', '정전이면 바로 어둡게');
  // 문턱 사이(.55 ~ .67)에서는 바로 전 상태를 지킨다
  assert.equal(z({ lum: .6 }, { lit: false }), 'dark'); assert.equal(z({ lum: .6 }, { lit: true }), 'class'); assert.equal(z({ lum: .4 }, { lit: true }), 'dark'); assert.equal(z({ lum: .75 }, { lit: false }), 'class');
  assert.equal(z({ out: true, day: .35 }, { day: true }), 'dusk'); assert.equal(z({ out: true, day: .35 }, { day: false }), 'moon');
  const L = (x, y, z2, i = 1.6) => ({ intensity: i, position: { x, y, z: z2 } });
  assert.ok(lumAround([L(1, 2.8, 1)], 0, 1.6, 0, null, 3) > .75, '불 켠 교실 등 하나 아래'); assert.ok(lumAround([L(0, 2.8, 5)], 0, 1.6, 0, null, 3) < .3, '벽 너머 5m'); assert.equal(lumAround([L(0, -.8, 0), L(0, 6.4, 0), L(0, 2.8, 0, 0)], 0, 1.6, 0, null, 3), 0, '아래층 · 위층 · 꺼진 등'); assert.ok(lumAround([L(2, 7, 2, 7), L(-3, 7, 2, 7)], 0, 1.6, 0, null, 2, .4, 9) > .75, '체육관 고천장등');
  assert.equal(lumAround([{ ...L(9.2, 2.8, 0, 50), distance: 9 }], 0, 1.6, 0), 0, '빛이 닿지 않는 거리'); assert.equal(lumAround([L(1, 2.8, 0)], 0, 1.6, 0, () => false), 0, '벽 너머 등');
});

test('확산 줄이기: 화면에 바로 그리는 낮음 품질은 그대로, 문자열이 없으면 경고하고 건너뛴다', () => {
  const c = { lights_fragment_maps: THREE.ShaderChunk.lights_fragment_maps }; assert.equal(dimIBLDiffuse(c), true);
  assert.match(c.lights_fragment_maps, /#ifdef TONE_MAPPING\s+iblIrradiance \+= getIBLIrradiance\( geometryNormal \);\s+#else\s+iblIrradiance \+= getIBLIrradiance\( geometryNormal \) \* 0?\.35;\s+#endif/);
  undimIBLDiffuse(c); assert.equal(c.lights_fragment_maps, THREE.ShaderChunk.lights_fragment_maps, '실패하면 예전 확산으로 되돌린다'); undimIBLDiffuse(c); assert.equal(c.lights_fragment_maps, THREE.ShaderChunk.lights_fragment_maps);
  const said = [], w = console.warn; console.warn = m => said.push(m); try { const d = { lights_fragment_maps: 'x' }; assert.equal(dimIBLDiffuse(d), false); assert.equal(d.lights_fragment_maps, 'x'); } finally { console.warn = w; } assert.equal(said.length, 1);
});

// 가짜 렌더러: 섞기 결과를 숫자 하나로 흉내 낸다 (대상 텍스처 → 값)
function fake() {
  const val = new Map(), r = { autoClear: true, xr: { enabled: true }, gone: false, rt: 'main', face: 2, mip: 1, n: 0, getContext: () => ({ isContextLost: () => r.gone }), getRenderTarget: () => r.rt, getActiveCubeFace: () => r.face, getActiveMipmapLevel: () => r.mip, setRenderTarget(t, f = 0, m = 0) { r.rt = t; r.face = f; r.mip = m; },
    render(o) { const u = o.material.uniforms; assert.equal(r.autoClear, false); assert.equal(r.xr.enabled, false); assert.ok(u.tA.value !== r.rt.texture && u.tB.value !== r.rt.texture, '제 자신을 읽지 않는다'); r.n++; val.set(r.rt.texture, (val.get(u.tA.value) || 0) * u.g.value.x + (val.get(u.tB.value) || 0) * u.g.value.y); } };
  const rt = v => { const t = new THREE.WebGLRenderTarget(384, 512); val.set(t.texture, v); return t; };
  return { r, val, pm: { made: 0, fromScene: (s, a, n, f, o) => { assert.equal(o.size, 128); return rt(.029); }, fromEquirectangular() { this.made++; return rt(1); }, dispose() { this.gone = true; } } };
}
test('환경맵은 끝까지 한 장: 구역을 돌아도 같은 텍스처 · 내용만 이득대로 · 멈춰 있으면 그리지 않는다', async () => {
  const { r, val, pm } = fake(), scene = new THREE.Scene(), live = initEnv(r, scene, { pm }), state = () => [r.rt, r.face, r.mip, r.autoClear, r.xr.enabled], st0 = state();
  assert.equal(scene.environment, live); assert.equal(scene.userData.envReady, true, 'setupEnv 가 다시 붙이지 않는다'); assert.ok(Math.abs(val.get(live) - .029) < 1e-9); assert.deepEqual(state(), st0);
  // 받기 실패: 회색 방 그대로
  tickEnv(.016, 'moon'); const w = console.warn; let said = ''; console.warn = m => { said += m; };
  let frames = 0; const n1 = await loadEnv(async () => { frames++; }, { get: async z => { if (z === 'gym') throw new Error('HTTP 404'); if (z === 'hall') return new Promise(() => {}); return new Uint16Array(8); }, timeout: 30 }); console.warn = w;
  assert.equal(n1, 4); assert.equal(frames, 4, '한 장 굽고 한 프레임'); assert.match(said, /회색 방/); assert.equal(pm.gone, true, '굽는 도구는 정리한다');
  const run = (z, lit, s, fast) => { for (let t = 0; t < s; t += 1 / 60) { tickEnv(1 / 60, z, lit, fast); assert.equal(scene.environment, live); } };
  tickEnv(1 / 60, 'moon'); assert.ok(Math.abs(val.get(live) - ENV_GAIN.moon) < 1e-9, '처음은 바로');
  run('gym', true, 3); assert.ok(Math.abs(val.get(live) - .029) < 1e-9, '못 받은 구역은 회색 방');
  for (const [z, lit] of [['dark', false], ['class', true], ['dusk', false], ['dark', false]]) { const d0 = r.n; run(z, lit, 2.2); assert.ok(Math.abs(val.get(live) - ENV_GAIN[z]) < 1e-9, z); assert.ok(r.n - d0 <= 28, z + ' 전환 그리기 ' + (r.n - d0)); }
  const d1 = r.n; run('dark', false, 5); assert.equal(r.n, d1, '멈춰 있으면 비용 0');
  // 경계에서 잠깐(0.4초 미만) 바뀐 것은 무시
  run('class', true, .3); run('dark', false, .3); assert.equal(r.n, d1);
  // 전환 도중 되돌아가도 튀지 않는다
  let prev = val.get(live), jump = 0; for (const [z, lit, s] of [['class', true, 1], ['dark', false, 1], ['class', true, 2]]) for (let t = 0; t < s; t += 1 / 60) { tickEnv(1 / 60, z, lit); jump = Math.max(jump, Math.abs(val.get(live) - prev)); prev = val.get(live); } assert.ok(jump < .02, '한 번에 ' + jump);
  run('dark', false, .35, true); assert.ok(Math.abs(val.get(live) - ENV_GAIN.dark) < 1e-9, '정전은 기다리지 않고 빨리');
  r.gone = true; const d2 = r.n; run('class', true, 2); assert.equal(r.n, d2, '컨텍스트를 잃으면 그리지 않는다'); r.gone = false;
  assert.deepEqual(state(), st0, '렌더러 상태를 되돌린다');
  run('room', false, .5, true); assert.ok(Math.abs(val.get(live) - .029) < 1e-9, '낮음으로 내려가면 예전 방');
  assert.equal(envInfo().k, 1);
});

test('배선: 낮음 · 저사양 · WebGPU · ?noenvz 는 예전 회색 방, 첫 셰이더 전에 붙이고 로딩에서 굽는다', () => {
  const g = src('game.js'), at = s => { const i = g.indexOf(s); assert.ok(i > 0, s); return i; };
  const m = g.match(/let ENVZ = (.*?); if \(ENVZ\) dimIBLDiffuse\(THREE\.ShaderChunk\);/); assert.ok(m);
  const on = (q, s = '', o = {}) => new Function('P3', 'ENGINE', 'NORENDER', 'window', 'SET', 'location', 'return ' + m[1])(o.P3 ?? true, { webgpu: !!o.gpu }, false, { __gpuSoftware: !!o.soft }, { quality: q }, { search: s });
  for (const q of ['auto', 'mid', 'high', 'ultra']) assert.equal(on(q), true, q); for (const q of ['low', 'igpu']) assert.equal(on(q), false, q); assert.equal(on('high', '?debug&noenvz'), false); assert.equal(on('high', '', { gpu: true }), false); assert.equal(on('high', '', { soft: true }), false); assert.equal(on('high', '', { P3: false }), false);
  assert.ok(at('let ENVZ = ') < at('const fx = ENGINE.webgpu') && at('initEnv(renderer, scene)') < at('if (P3) try { setupEnv(renderer, scene)'));
  assert.match(g, /catch \(e\) \{ ENVZ = false; undimIBLDiffuse\(THREE\.ShaderChunk\);/);
  assert.ok(at('scene.environmentIntensity = Math.min(.3') < at('if (ENVZ) envZoneTick(dt, indoors);')); assert.ok(at('await loadEnv(frame)') < at('sw = await warmBatches('));
  assert.ok(!/scene\.environment = (?!S\.live)/.test(src('envZones.js')) && !/scene\.environment\s*=[^=]/.test(g), '환경맵을 갈아 끼우는 곳이 없다');
  for (const z of ZONES) { const b = fs.readFileSync(new URL(`../assets/env/${z}.webp`, import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); assert.ok(b.length > 5000 && b.length < 60000, z + ' ' + b.length); }
});
