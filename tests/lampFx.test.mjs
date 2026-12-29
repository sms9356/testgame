// 등 불빛 효과(v570): 등 지도(방 번호 · 높이 · 켜진 등) · 다시 그리는 때 · 가까운 네 개 고르기 · 셰이더 여덟 갈래 · 되돌리기(?nolampfx) · 낮음
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { VERSION } from '../version.js';
// 게임과 같은 주소(?v=)로 불러야 같은 uniform 객체를 본다
const im = f => import(`../${f}?v=${VERSION}`), { wantLampFx, LAMPFX, LR, OUT, REFLECT, REFLECT_PARS, glossOf, paintRooms, paintLamps, schoolSpec, facilitySpec, createLampReflect, nearPeople, nearHalo } = await im('lampReflect.js');
const { applyMacroDetail, setMacroLevel } = await im('surfaceMacro.js'), { paramSig } = await im('lateBatch.js'), { createFX } = await im('fx.js'), { resolveMaterials, resolveKey } = await im('postChain.js'), { tagLampRooms } = await im('rebuildGame.js'), { SITE: POOL_AT, ROOMS: POOL } = await im('poolPlan.js'), { SITE: GYM_AT } = await im('gymPlan.js');
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// 본관 흉내: 복도 z -2.4~0, 북쪽 교실 둘(하나는 앞이 트인 현관), 옆 계단실은 방 목록에 없다
const mk = () => { const light = (x, y, z) => { const p = new THREE.PointLight(0xffffff, 1.6); p.position.set(x, y, z); p.userData = { hx: .6, hz: .15 }; return p; };
  const b = { name: '본관', spec: { FH: 3.6, floors: 2 }, layout: { L: 24, zN: -2.4, zS: 7 }, toWorld: (x, z) => [x, z], toLocal: (x, z) => [x, z], props: [{ kind: 'room', label: '1반', floor: 0, x1: -9, x2: 0, z1: .1, z2: 7 }, { kind: 'room', label: '2반', floor: 0, x1: .2, x2: 6, z1: .1, z2: 7 }, { kind: 'room', label: '중앙 현관', floor: 0, x1: 6.2, x2: 10, z1: 0, z2: 7 }] };
  const lamps = [light(-4, 2.6, -1.2), light(-4, 2.6, 3), light(3, 2.6, 3), light(8, 2.6, 3), light(-4, 6.2, -1.2)]; tagLampRooms([b], lamps); return { b, lamps, RBG: { BLD: [b], lamps, _pk: 1, inBuilding: (x, z) => Math.abs(x) < 12 && z > -2.5 && z < 7.1 } }; };
// 등 지도에서 그 자리 방의 칸
const lamp = (s, px, x, z) => { const [i, j] = s.at(x, z).map(Math.floor), k = (j * 1024 + i) * 4; return px[k + (s.rm[k] & 3)]; };
const read = (s, px, x, z) => { const [i, j] = s.at(x, z).map(Math.floor), k = (j * 1024 + i) * 4; return [...px.slice(k, k + 4)]; };

test('본관 지도: 방마다 번호가 다르고 복도 · 현관 · 계단은 하나, 위층 등은 섞이지 않는다', () => {
  const { b, lamps } = mk(), s = schoolSpec(b, 0, lamps, () => 1), px = paintRooms(s, new Uint8Array(1024 * 256 * 4)); assert.equal(s.lamps.length, 4);
  const id = (x, z) => read(s, px, x, z)[0]; assert.equal(id(-4, -1.2), 1); assert.equal(id(8, 3), 1, '앞이 트인 현관'); assert.equal(id(11.5, 4), 1, '적히지 않은 계단실'); assert.notEqual(id(-4, 3), 1); assert.notEqual(id(3, 3), 1); assert.notEqual(id(-4, 3), id(3, 3));
  assert.ok(Math.abs(read(s, px, -4, 3)[1] * .05 - 2.7) < .06, '등 높이'); assert.ok(Math.abs(read(s, px, -4, 3)[2] * .04 - 2) < .03, '바닥 높이');
  assert.notEqual(id(-4, 3) & 3, id(3, 3) & 3, '붙은 방은 다른 칸'); assert.ok((id(-4, 3) & 3) !== 1 && (id(3, 3) & 3) !== 1, '1번 칸은 복도 것');
  const lx = paintLamps(s, [1, 0, 1, 1], new Uint8Array(px.length)); assert.equal(lamp(s, lx, -4, -1.2), 255); assert.equal(lamp(s, lx, -4, 3), 0, '끈 등'); assert.equal(lamp(s, lx, 3, 3), 255);
  let sum = 0; paintLamps(s, [0, 0, 1, 0], lx); for (let i = 0; i < lx.length; i++) sum += lx[i] / 255; const m2 = sum * (s.w / 1024) * (s.d / 256); assert.ok(Math.abs(m2 - .36) < .02, `등 넓이 ${m2}㎡`);
});

test('시설 지도: 물기 있는 방 표시 · 방마다 다른 바닥 높이 · 긴 쪽을 가로로 담는다', () => {
  const hall = POOL.find(r => r.id === 'hall'), men = POOL.find(r => r.id === 'men'), mech = POOL.find(r => r.id === 'mech'), l = { fac: true, hi: true, x: POOL_AT.cx, y: 4.6, vy: 5.77, z: POOL_AT.cz, hx: .3, hz: .3, off: false };
  const s = facilitySpec('pool', POOL_AT, 0, [l, { street: true, x: POOL_AT.cx, y: 4, z: POOL_AT.cz }]), px = paintRooms(s, new Uint8Array(1024 * 256 * 4)), at = r => read(s, px, POOL_AT.cx + (r.x1 + r.x2) / 2, POOL_AT.cz + (r.z1 + r.z2) / 2);
  assert.equal(s.lamps.length, 1, '가로등은 넣지 않는다'); assert.equal(s.swap, true); assert.ok(at(hall)[3] === 255 && at(men)[3] === 255 && at(mech)[3] === 0); assert.ok(Math.abs(at(hall)[2] * .04 - 2 - hall.y) < .03); assert.ok(Math.abs(at(mech)[2] * .04 - 2) < .03); assert.ok(Math.abs(at(hall)[1] * .05 - (5.77 - hall.y)) < .06);
});

test('지도는 스위치 · 정전 · 층이 바뀔 때만 다시 그리고, 켜진 등이 없으면 세기 0', () => {
  const { b, lamps, RBG } = mk(), g = { fac: true, hi: true, x: GYM_AT.cx, y: 4.6, vy: 6.5, z: GYM_AT.cz, hx: .3, hz: .3, off: false }, r = createLampReflect({ RBG, zones: { gym: GYM_AT }, lights: () => [g] }), at = { x: -4, z: -1.2, feet: 0 }, run = (n, o = at) => { for (let i = 0; i < n; i++) r.tick(.05, o); return r.st.redraw; };
  const n0 = run(20); assert.ok(n0 > 0 && LR.uLrK.value.y > 0); assert.equal(run(200), n0, '가만히 있으면 그리지 않는다'); assert.equal(r.st.key, '본관|0');
  lamps[1].intensity = 0; assert.equal(run(5), n0 + 1, '스위치 하나 = 한 번'); run(3, { ...at, blackout: true }); assert.equal(LR.uLrK.value.y, 0, '정전이면 0'); assert.equal(r.st.redraw, n0 + 2); run(3); assert.ok(LR.uLrK.value.y > 0);
  for (const l of lamps) l.intensity = 0; run(3); assert.equal(LR.uLrK.value.y, 0, '다 끄면 0'); lamps[4].intensity = 1.6; run(8, { ...at, feet: 3.6 }); assert.equal(r.st.key, '본관|1'); assert.equal(LR.uLrK.value.x, 3.6); assert.ok(LR.uLrK.value.y > 0);
  run(8, { x: GYM_AT.cx, z: GYM_AT.cz }); assert.equal(r.st.key, 'gym|0'); const n1 = r.st.redraw; run(20, { x: 0, z: 60 }); assert.equal(r.st.redraw, n1, '바깥으로 나가면 마지막 지도 그대로'); run(1, { ...at, low: true }); assert.equal(LR.uLrK.value.y, 0, '낮음'); run(1, { ...at, floor: 4 }); assert.equal(LR.uLrK.value.y, 0); assert.ok(b);
});

test('바닥 재질에만 붙는다: 니스 나무 · 인조석 · 타일 / 카펫 · 콘크리트 · 바깥 땅 · 벽은 예전 셰이더 · 배칭 서명이 다르다', () => {
  const root = new THREE.Group(), map = () => new THREE.DataTexture(new Uint8Array(4), 1, 1), M = s => new THREE.MeshStandardMaterial({ map: map(), userData: s ? { surface: s } : {} }), add = (m, w = 8, d = 8) => { root.add(new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), m)); return m; };
  const on = ['terrazzo', 'wood', 'stage', 'ceramic', 'tile', 'pvc'].map(s => add(M(s))), off = ['carpet', 'concrete', 'asphalt', 'rubber', 'stairs', null].map(s => add(M(s))), out = add(M('paver'), 40, 40); on.push(add(M('stage'), 28, 40)); applyMacroDetail(root, { level: 2 });
  for (const m of on) assert.match(m.customProgramCacheKey(), /mc2/); for (const m of [...off, out]) { assert.match(m.customProgramCacheKey(), /mc1/); assert.equal(m.userData.macroGloss, 0); } assert.equal(glossOf(off[0]), 0);
  const std = () => ({ uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }), a = std(), c = std(); on[0].onBeforeCompile(a); off[0].onBeforeCompile(c);
  assert.ok(a.uniforms.uLrTex === LR.uLrTex, '모든 바닥이 같은 지도'); assert.ok(a.fragmentShader.indexOf('uLrK.y > 0.0') < a.fragmentShader.indexOf('#include <opaque_fragment>') && a.fragmentShader.indexOf('uLrK.y > 0.0') > a.fragmentShader.indexOf('float mcRough')); assert.ok(!c.fragmentShader.includes('uLr') && !c.uniforms.uLrTex);
  for (const s of [REFLECT, REFLECT_PARS]) { const t = s.trim(); assert.ok(t.startsWith('#ifndef TONE_MAPPING') && t.endsWith('#endif'), '화면에 바로 그리는 재질(낮음)에서는 통째로 빠진다'); } assert.match(REFLECT_PARS, /uniform sampler2D uLrTex, uLrRm;/); assert.equal((REFLECT_PARS.match(/sampler2D/g) || []).length, 1, '텍스처는 두 장만');
  // 낮음: 예전 셰이더 · 예전 프로그램을 나눠 쓴다. uniform 은 남겨 둔다 (three 는 만들어 둔 프로그램을 다시 쓸 때 uniform 목록을 새로 만들지 않는다)
  const v0 = on[0].version, w0 = off[0].version; setMacroLevel(1); assert.match(on[0].customProgramCacheKey(), /mc1/); assert.ok(on[0].version > v0 && off[0].version === w0); const e = std(); on[0].onBeforeCompile(e); assert.ok(!e.fragmentShader.includes('uLr') && e.uniforms.uLrTex === LR.uLrTex); assert.equal(e.fragmentShader, c.fragmentShader); setMacroLevel(0); assert.equal(on[0].version, v0 + 1); setMacroLevel(2); assert.match(on[0].customProgramCacheKey(), /mc2/);
  const t = on[0].map, p = new THREE.MeshStandardMaterial({ map: t, userData: { surface: 'terrazzo' } }), q = new THREE.MeshStandardMaterial({ map: t, userData: { surface: 'pvc' } }), g2 = new THREE.Group(); for (const m of [p, q]) g2.add(new THREE.Mesh(new THREE.BoxGeometry(8, .1, 8), m)); applyMacroDetail(g2, { level: 2 }); assert.ok(paramSig(p)); assert.notEqual(paramSig(p), paramSig(q));
});

const EYE = { x: 0, y: 1.6, z: 0 }, FWD = { x: 1, y: 0, z: 0 };
test('사람 그늘: 가까운 넷까지 · 뒤 · 다른 층 · 숨은 사람은 빼고 · 바뀔 때는 서서히', () => {
  const sc = new THREE.Scene(), at = (x, y = 0, vis = true) => { const o = new THREE.Group(); sc.add(o); o.position.set(x, y, 0); o.visible = vis; o.updateMatrixWorld(); return o; }, xs = () => OUT.people.slice(0, OUT.np).map(p => p.x).sort((a, b) => a - b);
  nearPeople([1, 2, 3, 4, 5, 6].map(x => at(x)).concat(at(.5, 0, false)), EYE, FWD, 0); assert.deepEqual(xs(), [1, 2, 3, 4]); nearPeople([], EYE, FWD, 0); assert.equal(OUT.np, 0);
  nearPeople([at(3), at(20), at(-3), at(4, 3.6), new THREE.Group()], EYE, FWD, 0); assert.deepEqual(xs(), [3], '뒤 3m · 위층 · 장면 밖'); assert.equal(OUT.people[0].w, 1); nearPeople([at(-.8)], EYE, FWD, 0); assert.equal(OUT.np, 1, '발밑 바로 뒤는 그늘이 화면에 걸칠 수 있다');
  nearPeople([], EYE, FWD, 0); const a = at(2); nearPeople([a], EYE, FWD, 0, .1); assert.ok(Math.abs(OUT.people[0].w - .2) < 1e-6); nearPeople([], EYE, FWD, 0, .05); assert.ok(Math.abs(OUT.people[0].w - .1) < 1e-6); nearPeople([], EYE, FWD, 0, .1); assert.equal(OUT.np, 0);
});

test('등 무리: 고개만 돌려도 세기가 그대로 · 가까운 넷 · 켜지고 꺼질 때는 서서히', () => {
  const S = [5, 9, 12, 20, 30].map(x => ({ street: true, x, y: 4.6, z: 0 })), at = x => OUT.halo.slice(0, OUT.nh).find(h => h.x === x), yaw = d => ({ x: Math.cos(d * Math.PI / 180), y: 0, z: Math.sin(d * Math.PI / 180) });
  nearHalo([...S, { street: true, off: true, x: 1, y: 4, z: 0 }, { fac: true, hi: true, x: 2, y: 4.6, z: 0 }], 'out', 1, EYE, FWD); assert.equal(OUT.nh, 4); assert.ok(at(5) && at(9) && at(12) && at(20) && !at(30));
  for (const d of [0, 20, 40, 60, 80]) { nearHalo(S, 'out', 1, EYE, yaw(d), .016); for (const x of [5, 9, 12, 20]) assert.equal(at(x).k, 1, `${d}도`); } nearHalo(S, 'out', 1, EYE, yaw(150)); assert.equal(OUT.nh, 0, '뒤');
  nearHalo(S, 'out', 1, EYE, FWD, .1); assert.ok(Math.abs(at(5).k - .2) < 1e-6); nearHalo(S, 'out', 1, EYE, FWD); { const c = { x: 26, y: 1.6, z: 0 }; let p = at(5).k; for (let i = 0; i < 12; i++) { nearHalo(S, 'out', 1, c, { x: -1, y: 0, z: 0 }, .05); for (const h of OUT.halo.slice(0, OUT.nh)) assert.ok(h.k >= 0 && h.k <= 1); const q = at(5)?.k || 0; assert.ok(Math.abs(q - p) <= .1001); p = q; } }
  nearHalo([], 'out', 1, EYE, FWD); nearHalo([{ street: true, x: 52.5, y: 1.6, z: 0 }], 'out', 1, EYE, FWD); assert.ok(Math.abs(OUT.halo[0].k - .5) < .01, '먼 등은 옅게');
  nearHalo([], '', 0, EYE, FWD); nearHalo(S, 'hi', 1, EYE, FWD); assert.equal(OUT.nh, 0); nearHalo([{ fac: true, hi: true, x: 2, y: 4.6, vy: 6.5, z: 0, lit: true }], 'hi', .3, EYE, FWD); assert.equal(OUT.nh, 1); assert.equal(OUT.halo[0].y, 6.5); assert.equal(OUT.halo[0].k, .3); nearHalo(S, 'out', 0, EYE, FWD); assert.equal(OUT.nh, 0);
});

test('resolve 여덟 갈래: 앞 넷은 예전 셰이더 그대로 · 괄호가 맞고 음수의 거듭제곱이 없다', () => {
  const m = resolveMaterials(true); assert.equal(m.length, 8); assert.equal(resolveMaterials().length, 4); for (let k = 0; k < 8; k++) { assert.equal('USE_LAMP' in m[k].defines, k > 3); assert.ok(m[k].uniforms === m[0].uniforms); } assert.equal(resolveKey(true, true, true), 7); assert.equal(resolveKey(true, false), 1);
  for (const s of [m[0].fragmentShader, REFLECT, REFLECT_PARS]) { const c = s.replace(/\/\/.*/g, ''); assert.equal(c.split('{').length, c.split('}').length); assert.equal(c.split('(').length, c.split(')').length); for (const q of c.matchAll(/pow\(([^,]*)/g)) assert.match(q[1], /^(max\(0\.0|abs\()/, q[0]);
    for (const q of c.matchAll(/smoothstep\((-?[\d.]+), (-?[\d.]+),/g)) assert.ok(+q[1] < +q[2], `뒤집힌 smoothstep(정의되지 않음) ${q[0]}`); }
});

const fake = () => { let rt = null; const log = [], comp = []; return { log, comp, toneMapping: 4, toneMappingExposure: 1, autoClear: true, state: { buffers: { stencil: { setTest() {} } } }, getSize: v => v.set(800, 400), getPixelRatio: () => 1, getRenderTarget: () => rt, setRenderTarget: t => { rt = t; }, clear() {}, clearDepth() {}, getClearColor: c => c, setClearColor() {}, getClearAlpha: () => 1, setClearAlpha() {}, extensions: { has: () => true }, render(o) { log.push({ rt, m: o.material, scene: !!o.isScene }); }, compileAsync(o) { comp.push(o.material); return Promise.resolve(o); } }; };
test('fx: 보통 이상은 빛줄기가 원뿔을 대신하고, 낮음 · ?nolampfx 는 예전 원뿔 · 예전 네 갈래', async () => {
  const cam = new THREE.PerspectiveCamera(72, 2, .05, 320); cam.updateMatrixWorld(); const go = async (lampfx, q, c = {}) => { const r = fake(), s = new THREE.Scene(); s.add(cam); const fx = createFX(r, s, cam, { pass7: true, lampfx }); fx.resize(800, 400, 1); fx.setQuality(q); fx.render(.016, { floor: 0, fear: 0, flash: .47, outdoors: false, floorY: 0, lum: .5, now: 0, play: false, ...c }); const n = await fx.warm(q, {}); return { fx, r, n, m: r.log.find(d => d.m && d.m.name === 'fxResolve')?.m }; };
  const a = await go(true, 'high'); assert.equal(a.fx.cone.visible, false); assert.ok('USE_LAMP' in a.m.defines); assert.ok(a.m.uniforms.uBO.value.w > 0); assert.ok(a.m.uniforms.uBD.value.z < -.99); assert.equal(a.fx.composer.renderTarget1.resolveDepthBuffer, true); assert.ok(a.r.comp.includes(a.m), '준비한 셰이더를 쓴다');
  const off = await go(true, 'high', { flash: 0 }); assert.ok(!('USE_LAMP' in off.m.defines), '손전등 · 사람 · 등이 없으면 예전 셰이더'); assert.equal(off.fx.composer.renderTarget1.resolveDepthBuffer, false);
  { const g = new THREE.Group(); new THREE.Scene().add(g); nearPeople([g], EYE, FWD, 0); } const pp = await go(true, 'high', { flash: 0, lamps: OUT }); assert.ok('USE_LAMP' in pp.m.defines); assert.equal(pp.m.uniforms.uFootN.value, 1);
  const old = await go(false, 'high'); assert.equal(old.fx.cone.visible, true); assert.ok(!('USE_LAMP' in old.m.defines)); assert.equal(a.n - old.n, 2); const low = await go(true, 'low'); assert.equal(low.fx.cone.visible, true); assert.equal(low.m, undefined);
});

test('되돌리기 · 배선', () => {
  assert.equal(wantLampFx(''), true); assert.equal(wantLampFx('?a&nolampfx'), false); assert.equal(wantLampFx('?perfbase'), false); assert.equal(wantLampFx('?nolampfxx'), true); assert.equal(LAMPFX.want, true);
  const g = src('game.js'); assert.match(g, /lampReflectTick\(dt\)/); assert.match(g, /lamps: lampsNear\(dt, outdoorsNow\)/); assert.match(g, /fx\.cone\.visible=flash\.intensity>\.95/, 'CCTV 는 예전 원뿔'); assert.match(src('lampReflect.js'), /LAMPFX\.want \|\| !LAMPFX\.on/);
});
