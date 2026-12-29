// 효과 키트(v570 · fxKit.js · fxScenes.js): 닫힌 식 · 고리 버퍼 · 등급별 양 · 비었을 때 그리기 0 · 번쩍임/동작 줄이기 · 예전 emit · spark 호출 · 되돌리기
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { createFX } from '../fx.js';
import { wantKit, STRIDE, NOFLOOR, T, TIERS, PRESET, RESTITUTION, dragE, dragG, bounceAt, posAt, createCore, legacyKit, noisePixels } from '../fxKit.js';
import { createFxScenes } from '../fxScenes.js';
import { lifeFx, makeLife } from '../lifeKit.js';

const src = n => fs.readFileSync(new URL('../' + n, import.meta.url), 'utf8');
const rnd = (s = 7) => () => (s = s * 16807 % 2147483647) / 2147483647;   // 늘 같은 순서의 난수
const mkC = (q = 'high') => { const w = [], C = createCore({ rng: rnd(), onWrite: (p, i) => w.push([p.name, i, [...p.data.slice(i * STRIDE, (i + 1) * STRIDE)]]) }); C.setTier(q); C.w = w; return C; };
const run = (C, sec, dt = 1 / 60, cam = null) => { for (let n = Math.round(sec / dt); n > 0; n--) C.tick(dt, cam); };

test('닫힌 식: 잘게 적분한 값과 같다 (저항 0 · 아주 작음 · 보통 · 큼)', () => {
  for (const k of [0, .001, .3, 1.8, 3.4]) for (const g of [0, 3.2, 9.8]) { const d = new Float32Array(STRIDE); d.set([1, 5, 2, 0, .8, 1.5, -.6, 3, 1, 1, 1, 1, .02, 0, g, k, 0, 0, NOFLOOR, 0]); const p = [1, 5, 2], v = [.8, 1.5, -.6], h = 1e-4;
    for (let t = 0; t < 1.2 - h / 2; t += h) { for (let i = 0; i < 3; i++) { const a = -k * v[i] - (i === 1 ? g : 0); p[i] += v[i] * h + a * h * h / 2; v[i] += a * h; } } const q = posAt(d, 0, 1.2); for (let i = 0; i < 3; i++) assert.ok(Math.abs(q[i] - p[i]) < .01, `저항 ${k} 중력 ${g} 축 ${i}: ${q[i]} / ${p[i]}`); }
});
test('작은 저항은 단정밀도에서도 뭉개지지 않는다 · 급수와 지수 식이 이어진다', () => {
  const f = Math.fround; for (const k of [.001, .01]) for (const t of [.3, 1, 4]) { const q = f(k * t), e = q < .05 ? f(t * f(1 - f(q * f(.5 - f(q / 6))))) : f(f(1 - f(Math.exp(-q))) / k); assert.ok(Math.abs(e - (1 - Math.exp(-k * t)) / k) < 1e-3, `${k} ${t}`); }
  for (const k of [.5, 2]) { const t = .05 / k; assert.ok(Math.abs(dragE(k, t - 1e-7) - dragE(k, t + 1e-7)) < 1e-5); assert.ok(Math.abs(dragG(k, t - 1e-7) - dragG(k, t + 1e-7)) < 1e-6); }
});
test('튐: 바닥 밑으로 내려가지 않고 한 번 튄 뒤 멈춘다', () => {
  let top = 0, hit = false; for (let t = 0; t < 3; t += .002) { const y = bounceAt(1, .5, 9.8, RESTITUTION, t); assert.ok(y >= -1e-9); if (y < 1e-3) hit = true; else if (hit) top = Math.max(top, y); } assert.ok(top > .05 && top < .15, `두 번째 높이 ${top}`); assert.equal(bounceAt(1, .5, 9.8, RESTITUTION, 3), 0);
  const C = mkC(); C.burst('spark', 0, 1.3, 0, { floorY: .2 }); C.burst('plaster', 0, 1.3, 0, { floorY: .2 }); C.burst('leaf', 0, .25, 0, { floorY: .2 }); for (const [, , d] of C.w) for (let t = 0; t < d[7]; t += .05) assert.ok(posAt(d, 0, t)[1] >= .2 - 1e-6);
  for (const h of [-1, 0]) assert.ok(Number.isFinite(bounceAt(h, 0, 9.8, RESTITUTION, .5)));
});
test('셰이더는 같은 상수 · 같은 급수를 쓰고, 음수가 될 수 있는 pow 가 없다', () => {
  const s = src('fxKit.js'); assert.match(s, /\$\{RESTITUTION\} \* max\(0\., g \* t1 - v\)/); assert.match(s, /q < \.05 \? t \* \(1\. - q \* \(\.5 - q \/ 6\.\)\)/); assert.match(s, /k < 1\.2 && g > 4\./);
  const pows = [...s.matchAll(/\bpow\(([^,]+),/g)].map(m => m[1].trim()).filter(a => !/negative/.test(a)); for (const a of pows) assert.ok(/^(abs\(x\)|r)$/.test(a), 'pow 밑수: ' + a); assert.match(s, /r = max\(\.05, length\(d\)\)/);   // r 은 .05 이상
});

test('고리 버퍼: 순간 칸은 가장 오래된 것을 덮고, 상시 칸은 가득 차면 새것을 버리며 서로 건드리지 않는다', () => {
  const C = mkC('mid'), [e, s] = TIERS.mid.soft, put = (st, x) => C.put('soft', st, x, 0, 0, 0, 0, 0, 5, [1, 1, 1], 1, .1, 0, 0, 0, 0);
  for (let i = 0; i < e + 3; i++) assert.equal(put(0, i), true); const d = C.P.soft.data; assert.equal(d[0], e); assert.equal(d[2 * STRIDE], e + 2); assert.equal(d[3 * STRIDE], 3); assert.equal(C.count('soft'), e);
  let ok = 0; for (let i = 0; i < s + 9; i++) ok += put(1, 1000 + i); assert.equal(ok, s); assert.equal(C.count('soft'), e + s); assert.equal(d[0], e, '상시가 순간 칸을 덮지 않는다'); const b = C.P.soft.base[1]; assert.equal(d[b * STRIDE], 1000);
});
test('상시 칸: 오래 사는 안개 한 칸이 짧은 분사를 막지 않는다', () => {
  const C = mkC('mid'), S = [C.stream('steamJet', { x: 0, y: 2, z: 0, dir: [1, 0, 0], rate: 42 }), C.stream('steam', { x: 0, y: 2, z: 0, dir: [1, 0, 0], rate: 14 }), C.stream('floorMist', { x: 0, y: 0, z: 0, rate: 4 })]; run(C, 6); const n = C.w.length; for (let k = 0; k < 20; k++) { const a = C.w.length; run(C, .25); assert.ok(C.w.length - a >= 11, `${k}: ${C.w.length - a}`); } assert.ok(C.count('soft') <= TIERS.mid.soft[1]); assert.ok(n > 300); S.forEach(s => s.stop()); run(C, 6); assert.equal(C.live('soft'), false);
});
test('등급: 칸 합계 384 · 640 · 900 · 값이 늘 유한하고 색 · 크기가 양수 · 프리셋의 키는 그릴 수 있는 종류', () => {
  assert.deepEqual(['mid', 'high', 'ultra'].map(q => [...TIERS[q].soft, ...TIERS[q].hard].reduce((a, b) => a + b)), [384, 640, 900]);
  for (const q of ['mid', 'high', 'ultra']) { const C = mkC(q); for (const n in PRESET) { C.burst(n, 1, 1, 1, { dir: [0, 0, 1], floorY: 0 }); C.stream(n, { x: 1, y: 1, z: 1, dir: [1, 0, 0], rate: 30 }); } run(C, 3); for (const p of ['soft', 'hard']) { assert.ok(C.count(p) <= TIERS[q][p][0] + TIERS[q][p][1]); } for (const [, , d] of C.w) { assert.ok(d.every(Number.isFinite)); assert.ok(d[7] > 0 && d[12] > 0 && d[8] > 0 && d[11] <= 1.0001); } }
});
// 셰이더가 실제로 보는 것: render() 와 같은 칸 범위에서 0 <= 나이 < 1 인 칸
const seen = C => ['soft', 'hard'].flatMap(p => { const q = C.P[p], n = q.used[1] ? q.base[1] + q.used[1] : q.used[0], a = []; for (let i = 0; i < n; i++) { const d = q.data.slice(i * STRIDE, (i + 1) * STRIDE), u = (C.time - d[3]) / d[7]; if (u >= 0 && u < 1) a.push([p, d]); } return a; });
test('다 비었다가 다시 시작해도 끝난 입자 · 빛얼룩이 되살아나지 않는다 (시계 되감기)', () => {
  for (const q of ['mid', 'high', 'ultra']) for (const calm of [false, true]) { const C = mkC(q); C.calm = calm; C.fault(100, 1, 0, { floorY: 0 }); C.burst('doorDust', 100, 2, 0, { floorY: 0 }); C.stream('steam', { x: 100, y: 1, z: 0, rate: 30, sec: 1 }); run(C, .5); assert.ok(seen(C).length > 20); run(C, 9); assert.equal(C.time, 0); assert.equal(C.P.soft.reset && C.P.hard.reset, true, '통째로 다시 올리라는 표시');
    C.stream('tapSplash', { x: 0, y: 1, z: 0, rate: 26 }); C.stream('bath', { x: 0, y: 1, z: 0, rate: 14 }); let n = 0; for (let i = 0; i < 180; i++) { C.tick(1 / 60); const L = seen(C); n = Math.max(n, L.length); assert.equal(L.filter(([, d]) => d[0] > 50).length, 0, `${q} ${C.time}`); assert.equal(L.length, C.count('soft') + C.count('hard')); } assert.ok(n > 5); }
});
test('상시 분사: 초당 개수가 프레임 수와 무관하고 등급 상한을 넘지 않는다 · 멀면 쉰다', () => {
  const n = (dt, rate, q = 'high', cam) => { const C = mkC(q); C.stream('kettle', { x: 0, y: 0, z: 0, rate }); run(C, 3, dt, cam); return C.w.length; };
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) assert.ok(Math.abs(n(dt, 20) - 60) <= 1, `${n(dt, 20)}`); assert.ok(Math.abs(n(1 / 60, 400, 'mid') - TIERS.mid.rate * 3) <= 2 || n(1 / 60, 400, 'mid') < TIERS.mid.rate * 3); assert.equal(n(1 / 60, 20, 'high', { x: 40, y: 0, z: 0 }), 0);
});
test('물방울: 떨어지는 시간 뒤에 고리가 태어난다 · 합선: 불꽃 · 빛얼룩 · 연기', () => {
  const C = mkC(), t = C.drip(0, 2, 0, 0); assert.ok(Math.abs(t - Math.sqrt(4 / 9.8)) < 1e-6); const by = k => C.w.filter(w => w[2][16] === k && w[0] === 'hard'); assert.ok(by(T.ring).length >= 1); for (const r of by(T.ring)) assert.ok(r[2][3] >= t - 1e-6); assert.ok(posAt(by(T.drop)[0][2], 0, t)[1] < .002);
  C.w.length = 0; C.fault(0, 1, 0, { floorY: 0 }); assert.equal(by(T.glow).length, 1); assert.ok(by(T.spark).length >= 20); assert.ok(C.w.some(w => w[0] === 'soft'));
});

test('번쩍임 줄이기 · 동작 줄이기: 빛얼룩은 1초 3번(줄이면 더 드물게 · ¼ 세기) · 종이와 잎 없음 · 양이 준다', () => {
  const flashes = calm => { const C = mkC(); C.calm = calm; const at = []; for (let i = 0; i < 300; i++) { const g = C.glows; C.fault(0, 1, 0); if (C.glows > g) at.push(C.time); C.tick(1 / 60); } return at; };
  for (const c of [false, true]) { const a = flashes(c); for (let i = 3; i < a.length; i++) assert.ok(a[i] - a[i - 3] >= 1, `${c} ${a[i] - a[i - 3]}`); assert.ok(a.length >= 5); } assert.ok(flashes(true).length < flashes(false).length);
  const g = calm => { const C = mkC(); C.calm = calm; C.glow(0, 0, 0, 1, [1, 1, 1], .2, 1); return C.w[0][2]; }; assert.ok(Math.abs(g(true)[11] - g(false)[11] * .25) < 1e-6); assert.ok(g(true)[7] > .69); assert.equal(g(true)[19], 0, '천천히 부푸는 쪽');
  const n = (name, still) => { const C = mkC(); C.still = still; return C.burst(name, 0, 1, 0); }; assert.equal(n('paper', true), 0); assert.equal(n('leaf', true), 0); assert.ok(n('paper', false) > 0); assert.ok(n('plaster', true) < n('plaster', false));
  const r = still => { const C = mkC(); C.still = still; C.stream('steam', { x: 0, y: 0, z: 0, rate: 30 }); run(C, 3); return C.w.length; }; assert.ok(Math.abs(r(true) / r(false) - .6) < .06);
});

// ── 실제 createFX 에 끼웠을 때 ──
function fake() { let rt = null; const log = []; return { log, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, toneMappingExposure: 1.3, autoClear: true, state: { buffers: { stencil: { setTest() {} } } }, getSize: v => v.set(800, 400), getPixelRatio: () => .75, getRenderTarget: () => rt, setRenderTarget: t => { rt = t; }, clear() {}, clearDepth() {}, getClearColor: c => c, setClearColor() {}, getClearAlpha: () => 1, setClearAlpha() {}, extensions: { has: () => true },
  render(o) { const m = o.material, reads = []; if (m && m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) reads.push(v); } log.push({ rt, name: o.isScene ? 'scene' : m && m.name, reads, n: o.geometry && o.geometry.instanceCount }); }, compileAsync: o => Promise.resolve(o) }; }
const ctx = o => ({ floor: 0, fear: 0, flash: 0, outdoors: false, floorY: 0, lum: .5, now: 0, play: true, ...o });
const mk = (q, o = {}) => { const r = fake(), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(72, 2, .05, 320); c.position.set(0, 1.6, 0); s.add(c); c.updateMatrixWorld(); const n0 = s.children.length, fx = createFX(r, s, c, { pass7: true, ...o }); fx.resize(800, 400, .75); fx.setQuality(q, q === 'mid' ? { msaa: 0, fxaa: true } : undefined); const f = (n = 1, k) => { for (; n > 0; n--) { r.log.length = 0; fx.render(1 / 60, ctx(k)); } return r.log; }; return { r, s, c, fx, f, n0 }; };
const kitDraws = L => L.filter(d => /^fx(Soft|Hard|Merge)$/.test(d.name || ''));
const oldAlive = s => s.children.filter(o => o.isPoints && o.geometry.attributes.size).some(o => o.visible);   // 예전 입자 구름

for (const q of ['mid', 'high']) test(`${q}: 비었을 때 그리기 +0 · 살아 있으면 최대 셋 · resolve 뒤 같은 버퍼 · 피드백 고리 없음 · 끝나면 다시 0`, () => {
  const { r, fx, f, s } = mk(q), bare = mk(q, { kit: false }), n = f(2).length; assert.equal(n, bare.f(2).length); assert.equal(kitDraws(f()).length, 0); assert.equal(fx.kit.pass.enabled, false);
  const ms = () => fx.composer.renderTarget1.resolveDepthBuffer, was = ms(); fx.spark(0, 1.2, -1); fx.dust(0, 2, -1, 40); fx.kit.stream('steam', { x: 0, y: 1, z: -2, rate: 20, sec: .5 }); const L = f(3), K = kitDraws(L); assert.deepEqual(K.map(d => d.name), ['fxSoft', 'fxMerge', 'fxHard']); assert.equal(L.length, n + 3); assert.equal(ms(), true, '키트가 깊이를 읽는 프레임');
  const { renderTarget1: A, renderTarget2: B } = fx.composer; assert.equal(K[1].rt, B); assert.equal(K[2].rt, B); assert.ok(L.findIndex(d => d.name === 'fxResolve') < L.indexOf(K[0]) && L.indexOf(K[2]) < L.findIndex(d => d.name === 'fxFinal')); for (const d of L) if (d.rt) assert.ok(!d.reads.includes(d.rt.texture) && !(d.rt.depthTexture && d.reads.includes(d.rt.depthTexture)), d.name); for (const d of K) assert.ok(d.reads.includes(A.depthTexture));
  assert.ok(K[0].n > 0 && K[2].n > 0); f(600); assert.equal(f().length, n); assert.equal(ms(), was); assert.equal(fx.kit.core.time, 0, '다 비면 시계를 되감는다'); assert.ok(!fx.kit.core.P.soft.reset && !fx.kit.core.P.hard.reset); fx.kit.burst('tapSplash', 0, 1, -1); f(); for (const m of r.log) assert.ok(m); for (const p of ['soft', 'hard']) assert.ok(fx.kit.core.P[p].data.filter((v, i) => i % STRIDE === 7 && v > 0).length <= 1, '묵은 칸의 수명이 남아 있지 않다'); f(120); assert.equal(oldAlive(s), false); let inScene = 0; s.traverse(o => { if (/^fx(Soft|Hard|Merge)$/.test(o.material?.name || '')) inScene++; }); assert.equal(inScene, 0, '장면에 없으므로 CCTV · 거울에 나오지 않는다'); assert.ok(r);
});
test('예전 호출: 인자 순서 그대로 칸에 적히고 모두 보인다 (emit · spark · dust · ghostSmoke · breath)', () => {
  const { fx, f } = mk('high'), C = fx.kit.core, get = p => [...C.P[p].data.slice(0, STRIDE)], near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-5, `${i}: ${v} ${b[i]}`));
  fx.emit(1, 2, 3, 4, 5, 6, 7, [.1, .2, .3], .4, .2, .5, .6, .7); near(get('soft').slice(0, 3), [1, 2, 3]); near(get('soft').slice(4, 12), [4, 5, 6, 7, .1, .2, .3, .4]); near(get('soft').slice(12, 16), [.05, .175, .5, .6]);
  fx.emit(1, 2, 3, 4, 5, 6, 7, [.1, .2, .3], .4, .03, 9.8, .1); assert.equal(get('hard')[16], T.grain); near(get('hard').slice(14, 16), [9.8, .1]); assert.equal(C.count('soft') + C.count('hard'), 2);
  for (const [n, go] of [['spark', () => fx.spark(0, 1, -1)], ['dust', () => fx.dust(0, 1, -1, 6)], ['ghostSmoke', () => fx.ghostSmoke({ x: 0, y: 0, z: -2 }, .2)], ['breath', () => fx.breath(true, 9)]]) { const w = C.P.soft.writes + C.P.hard.writes; go(); assert.ok(C.P.soft.writes + C.P.hard.writes > w, n); } f(); assert.ok(kitDraws(f()).length === 3);
});
test('낮음 · ?nofxkit · 예전 사슬: 예전 입자 그대로, 키트 그리기 없음', () => {
  assert.equal(wantKit('?nofxkit'), false); assert.equal(wantKit('?a=1&nofxkit=1'), false); assert.equal(wantKit('?nofxkitx'), true); assert.equal(wantKit(''), true);
  for (const [n, o, q] of [['낮음', {}, 'low'], ['nofxkit', { kit: false }, 'high'], ['nopass7', { pass7: false }, 'high']]) { const { fx, f, s } = mk(q, o); assert.equal(!!(fx.kit && fx.kit.on()), false, n); fx.emit(0, 1, -1, 0, .1, 0, 2, [1, 1, 1], .5, .1); fx.spark(0, 1, -1); const L = f(2); assert.equal(kitDraws(L).length, 0, n); assert.equal(oldAlive(s), true, n + ': 예전 입자가 보인다'); const K = createFxScenes({ fx, P: { floor: 0, x: 0, z: 0, yaw: 0 }, y0: () => 0 }); assert.equal(K.on(), false); assert.equal(K.step('dirt', 0, 0, 0, 'run'), false); assert.equal(K.steam(0, 0), false); assert.equal(K.life.stream('bath', {}), null); assert.equal(K.life.burst('chalk', 0, 0, 0), 0); assert.equal(K.fault(0, 1, 0), false); }
  const { fx, f } = mk('high'); fx.spark(0, 1, -1); fx.setQuality('low'); assert.equal(fx.kit.on(), false); assert.equal(kitDraws(f()).length, 0); fx.setQuality('high'); assert.equal(kitDraws(f()).length, 0, '품질을 바꾸면 남은 입자가 되살아나지 않는다');
});
test('설정: 번쩍임 줄이기(flash<1) · 동작 줄이기(still) 가 키트까지 간다', () => { const { fx } = mk('high'); fx.setOpts({ flash: .25, still: true }); assert.equal(fx.kit.core.calm, true); assert.equal(fx.kit.core.still, true); fx.setOpts({ flash: 1, still: false }); assert.equal(fx.kit.core.calm, false); assert.equal(fx.kit.core.still, false); assert.match(src('game.js'), /still: !!SET\.reduceMotion \|\| REDUCED\.on/); });

// ── 놓는 자리 ──
const scenes = (o = {}) => { const C = mkC(), fx = { kit: { ...C, on: () => !!C.tier } }, P = { floor: 0, x: 0, z: 1, yaw: 0, ...o }; return { C, P, S: createFxScenes({ fx, P, y0: f => f === 4 ? -4 : 0, rng: () => .1, outside: (x, z) => z < -1 }) }; };
test('문: 첫 프레임 · 불러오기는 조용 · 열리면 윗틀, 닫히면 문턱 · 두 번째는 적게 · 먼 문 · 다른 층은 없음 · 뛰어들 때만 잎', () => {
  const { C, P, S } = scenes(), d = { floor: 0, open: 0, target: 0, rect: { x1: -.5, x2: .5, z1: -.05, z2: .05 } }, n = () => { const k = C.w.length; C.w.length = 0; return k; };
  S.door(d); d.open = 1; S.door(d); assert.equal(n(), 0); d.open = .9; S.door(d); d.open = .5; S.door(d); d.open = 0; S.door(d); n();
  const swing = to => { d.target = to; for (let i = 0; i < 20; i++) { d.open = to ? Math.min(1, d.open + .06) : Math.max(0, d.open - .06); S.door(d); } return n(); }, a = swing(1); assert.ok(a > 10); swing(0); const b = swing(1); assert.ok(b < a * .6, `${a} → ${b}`); assert.equal(swing(0), 0, '살살 닫은 가벼운 문은 처음 한 번만'); d.slam = true; assert.ok(swing(0) === 0); d.open = .9; S.door(d); assert.ok(swing(0) > 10, '쾅 닫히면 늘'); d.slam = false;
  P.sprinting = true; P.z = .8; d.target = 1; d.open = .06; S.door(d); assert.ok(C.w.some(w => w[2][16] === T.leaf && w[0] === 'hard')); n(); P.x = 60; d.open = 0; S.door(d); d.open = .06; S.door(d); assert.equal(n(), 0); P.x = 0; P.sh = 3.6; d.open = 0; S.door(d); d.open = .06; S.door(d); assert.equal(n(), 0, '위층에서는 아래층 문이 안 보인다');
});
test('재건축 건물 문 · 시설 문도 같은 규칙으로 (층 높이 = P.sh)', () => {
  const { C, P, S } = scenes({ sh: 3.6 }), d = { t01: 0, target: 0, py: 3.6, h: 2.1, w: .9, axisZ: true, cx1: -.1, cx2: .1, cz1: -.45, cz2: .45 }, b = { doors: [d], toWorld: (x, z) => [z, -x] }; S.bldDoors(b); d.target = 1; d.t01 = .05; assert.equal(S.bldDoors(b), 1); assert.ok(C.w.length > 5); for (const [, , r] of C.w) { assert.ok(Math.abs(r[0]) <= .5 && Math.abs(r[2]) < .2 && r[2] * P.z > 0, '사람 쪽 벽면 · 돌려 놓은 건물에서는 문틀이 x 방향'); assert.ok(r[1] > 5.5 && r[1] < 5.9); }
  C.w.length = 0; P.sh = 0; const D = { t: 0, target: 1, col: { x1: -.4, x2: .4, z1: -.04, z2: .04 }, sync() {}, pivot: { matrixWorld: { elements: Array(16).fill(0) } } }; S.facDoor(D); D.t = .06; assert.equal(S.facDoor(D), 1); assert.ok(C.w.length > 5);
});
test('시설 문: 열린 채 처음 본 문(냉동실 · 저장)도 문틀 자리를 쓴다 · 문은 건드리지 않는다', () => {
  const mk = t => { const D = { t, target: t, n: 0, col: {}, pivot: { matrixWorld: { elements: Array(16).fill(0) } }, sync() { const a = Math.PI / 2 * this.t, ex = .84 * Math.cos(a), ez = -.84 * Math.sin(a), c = this.col; c.x1 = Math.min(0, ex) - .03; c.x2 = Math.max(0, ex) + .03; c.z1 = Math.min(0, ez) - .03; c.z2 = Math.max(0, ez) + .03; } }; D.sync(); return D; };
  const { C, S } = scenes(), A = mk(0), B = mk(1), was = { ...B.col }; S.facDoor(A); S.facDoor(B); assert.deepEqual(B._fx0, A._fx0); assert.ok(Math.abs(B._fx0[0] - .42) < 1e-9 && Math.abs(B._fx0[1]) < 1e-9 && B._fx0[2] > .8 && B._fx0[3] < .1); assert.equal(B.t, 1); assert.deepEqual(B.col, was);
  B.target = 0; for (let i = 0; i < 20; i++) { B.t = Math.max(0, B.t - .06); B.sync(); S.facDoor(B); } C.w.length = 0; B.target = 1; B.t = .06; B.sync(); assert.equal(S.facDoor(B), 1); assert.ok(C.w.length > 3); for (const [, , r] of C.w) assert.ok(r[0] > -.1 && r[0] < .95 && Math.abs(r[2]) < .25, `${r[0]} ${r[2]}`);
});
test('사물함: 뒤지기 · 문 열기에서 사람 쪽 문 앞에 떨어진다 · 두 번째는 적게', () => {
  const { C, S } = scenes(), d = { x: .1, z: .4 }, s = { x: 0, z: 0 }; assert.equal(S.lockerAt(d, s), true); const a = C.w.length; for (const [, , r] of C.w) assert.ok(r[2] > .1 && r[2] < .5 && r[1] > 1.6 && r[1] < 1.9); C.w.length = 0; S.lockerAt(d, s); assert.ok(C.w.length < a, `${a} → ${C.w.length}`);
  const g = src('game.js'); assert.match(g, /FXS\.lockerAt\(p, XT\.search\.steel\)/); assert.match(g, /FXS\.lockerAt\(p\.after, s\)/);
});
test('마른 바닥에 떨어지는 물방울은 고리가 없다 · 빛얼룩은 벽 앞쪽으로 나와 있고 등진 면에 안 번진다 · 반지름은 음수가 안 된다', () => {
  const rings = ring => { const { C, S } = scenes({ floor: 4 }); S.addDrip(4, 0, 0, -.6, -4, [1, 2], 1, ring); for (let i = 0; i < 200; i++) S.dripTick(1 / 60); assert.ok(C.w.length > 3); return C.w.filter(w => w[2][16] === T.ring).length; }; assert.equal(rings(false), 0); assert.ok(rings(true) > 0);
  const C = mkC(); C.fault(0, 1, 0, { dir: [0, 0, 1] }); const g = C.w.find(w => w[0] === 'hard' && w[2][16] === T.glow)[2]; assert.ok(Math.abs(g[2] - .08) < 1e-6); const s = src('fxKit.js'); assert.match(s, /if \(dot\(N, P\) > 0\.\) N = -N/); assert.match(s, /R = max\(0\., iD\.x \+ iD\.y \* t\)/);
});
test('입김: 손전등을 켜면 옅어진다', () => { const { fx } = mk('high'), a = i => { const l = new THREE.SpotLight(0xffffff, i); fx.kit.setFlash(l); fx.kit.core.P.soft.head[0] = 0; fx.breath(true, 9, { k: 1 }); return fx.kit.core.P.soft.data[11]; }; assert.ok(Math.abs(a(45) / a(0) - .75) < 1e-5); });
test('발: 걷기 0 · 달리기 · 착지만 먼지 · 물은 걸어도 튄다', () => { const { C, S } = scenes(), n = (s, m) => { C.w.length = 0; assert.equal(S.step(s, 0, 0, 0, m), true); return C.w.length; }; for (const s of ['dirt', 'wood', 'concrete', 'leaves']) { assert.equal(n(s, 'walk'), 0); assert.ok(n(s, 'run') > 0); } assert.ok(n('concrete', 'land') > n('concrete', 'run')); assert.equal(n('grass', 'run'), 0); assert.ok(n('puddle', 'walk') > 0); });
test('물 새는 곳: 가까운 두 곳만 · 같은 층 · 간격을 지킨다', () => { const { C, S, P } = scenes({ floor: 4 }); for (const x of [0, 1, 2, 30]) S.addDrip(4, x, 0, -.6, -4, [1, 2]); S.addDrip(0, 0, 0, 3, 0, [1, 2]); let n = 0; for (let i = 0; i < 600; i++) n += S.dripTick(1 / 60); assert.ok(n >= 10 && n <= 20, `${n}`); assert.ok(C.w.every(w => w[2][0] < 1.5 && w[2][1] < 0)); P.floor = 0; P.sh = 7.2; assert.equal(Array.from({ length: 300 }, () => S.dripTick(1 / 60)).reduce((a, b) => a + b), 0, '다른 층 높이'); });
test('증기 · 새는 김: 켜면 분사기 셋, 끄면 멈춘다', () => { const { C, S } = scenes(); S.steam(0, 0); S.steam(0, 0); assert.equal(C.streams.length, 3); S.steamOff(); run(C, .1); assert.equal(C.streams.length, 0); S.steam(5, 6, 3.6, -1); assert.ok(C.streams.every(e => e.x <= 5 && e.z === 6 && e.y > 3.6)); assert.ok(C.streams[0].dir[0] < 0 && C.streams[0].y > 6, '위층 통로 · 반대쪽 벽'); S.steamOff(); run(C, .1); S.leak(0, 1, 0, [0, 0, 1], 1); run(C, 1.2); assert.equal(C.streams.length, 0); });

test('신규 엔진(WebGPU): 같은 프리셋이 예전 emit · spark 로 흐르고 태어날 때를 지킨다 · 낮음이면 꺼진다', () => {
  const out = [], K = legacyKit((...a) => out.push(a), (...a) => out.push(['spark', ...a]), { rng: rnd() }), go = n => { for (; n > 0; n--) K.update(1 / 60, { lum: .5, day: 0 }, { position: { x: 0, y: 0, z: 0 } }); }; K.setTier('low'); assert.equal(K.on(), false); K.burst('plaster', 0, 1, 0); go(2); assert.equal(out.length, 0);
  K.setTier('high'); K.fault(0, 1, 0, {}); go(1); assert.ok(out.filter(a => a[0] === 'spark').length >= 20); const n = out.length; go(60); assert.equal(out.length > n, true, '늦게 태어나는 연기'); const m = out.length; go(60); assert.equal(out.length, m, '한 번만 옮긴다'); assert.ok(out.filter(a => a[0] !== 'spark').every(a => a.length === 13 && a[9] > 0 && a.slice(0, 7).every(Number.isFinite)));
  const w = src('fxWebGPU.js'); assert.match(w, /legacyKit\(emit, spark\)/); assert.match(w, /kit: KIT/);
});
test('노이즈는 이어 붙고 두 채널이 다르다 · 쓰는 프리셋 이름이 모두 있다', () => {
  const p = noisePixels(32); assert.equal(p.length, 32 * 32 * 4); let d = 0; for (let i = 0; i < p.length; i += 4) d += Math.abs(p[i] - p[i + 1]); assert.ok(d / 1024 > 8);
  for (const f of ['game.js', 'fxScenes.js', 'dormLife.js', 'roomLife.js', 'cafeLife.js', 'interactionsPlus.js', 'fx.js']) for (const m of src(f).matchAll(/(?:K|KIT|life|lifeFx\.kit)\.(?:burst|stream)\('(\w+)'|K\.(?:puff|flow)\([^\]]*\], '(\w+)'|K\.flow\(b, s\.m, boil, '(\w+)'/g)) { const n = m[1] || m[2] || m[3]; assert.ok(PRESET[n], `${f}: ${n}`); }
});
test('생활 상호작용: puff · flow 는 모델 지역 좌표를 세계로 옮기고, 키트가 꺼져 있으면 null', () => {
  const K = makeLife({ THREE, scene: new THREE.Scene(), world: { props: [] }, raf: null }), host = new THREE.Group(); host.position.y = 3; const b = { toWorld: (x, z) => [z + 10, -x], host }, m = { x: 1, y: .5, z: 2, ry: 0 }, got = [], old = lifeFx.kit; try { lifeFx.kit = null; assert.equal(K.puff(b, m, [0, 1, 0], 'chalk'), null); lifeFx.kit = { on: () => true, burst: (...a) => { got.push(a); return 3; }, stream: (n, o) => o };
    assert.equal(K.puff(b, m, [0, 1, .5], 'chalk', { n: 2 }), 3); const [n, x, y, z, o] = got[0]; assert.equal(n, 'chalk'); for (const [v, w] of [[x, 12.5], [y, 4.5], [z, -1], [o.dir[0], 1], [o.dir[2], 0]]) assert.ok(Math.abs(v - w) < 1e-6, `${v} ${w}`); assert.equal(o.n, 2); assert.equal(K.flow(b, m, [0, 0, 0], 'bath', { rate: 3 }).rate, 3); } finally { lifeFx.kit = old; }
});
