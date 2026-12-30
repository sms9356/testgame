import { VERSION } from '../version.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from '../tools/rooms/plan.mjs';
import * as THREE from '../vendor/three.module.js';
const { installElevators } = await import('../elevatorSys.js?v=' + VERSION);
const { DIM: D, MIRROR: MR } = await import('../rebuild/elevator08.js?v=' + VERSION);
const { createLiftMirror, inView, bodyRect, unionRect, aimMirror, bounce, weakest, TIERS, FAR } = await import('../elevatorMirror.js?v=' + VERSION);
// 승강기 뒷벽 거울 속 사람: 진짜 승강기(본관 · 별관) 앞에 가짜 그리개를 두고, 누구를 어디에 어떤 순서로 그리는지 본다
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const MAIN = build('main'), ANX = build('annex'), R = { MAIN, ANX, BLD: [MAIN, ANX], lamps: [], groundAt: () => 0, blocked: () => false }; installElevators({ THREE, R, MAIN, ANX, LITE: false });
const tick = () => new Promise(r => setImmediate(r)), near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m} ${a} ≠ ${b}`);

// 가짜 장면: 주인공 몸(1인칭이라 숨김) · 보이는 일행 · 목소리만 있는 일행. 그리개는 부를 때의 장면 상태를 적어 둔다
function stage({ tier = 'mid', shadowMap = true, warm = async () => {} } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 16 / 9, .05, 200), root = new THREE.Group(); scene.add(camera, root); for (const E of R.lifts) { root.add(E.v.root.parent && E.v.root.parent !== root ? E.v.root.parent : E.v.root); E.v.mirror.u.uMK.value = 0; }
  const sun = new THREE.DirectionalLight(0xffffff, .2); sun.castShadow = true; if (shadowMap) sun.shadow.map = {}; const weak = new THREE.PointLight(0x4060ff, .1, 3, 2), lamp = new THREE.PointLight(0xffffff, 4, 6, 2), off = new THREE.PointLight(0xffffff, 9); weak.position.set(400, 2, 400); off.visible = false; scene.add(sun, weak, lamp, off); scene.background = new THREE.Color(0x223344);
  const body = id => { const h = new THREE.Group(), m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(.4, 1.7, .3), new THREE.MeshStandardMaterial())); h.add(m); h.name = id; h.userData.characterModel = m; scene.add(h); return h; };
  const me = body('seoyeon'), mina = body('mina'), voice = body('jihun'); me.visible = false; mina.visible = false; voice.visible = false;
  const log = [], tgt = new Set(); let cur = null, bg = 0x101010, ba = 1; const renderer = { shadowMap: { enabled: true, autoUpdate: true }, xr: { enabled: false }, autoClear: false, getRenderTarget: () => cur, setRenderTarget: t => { cur = t; }, getClearAlpha: () => ba, getClearColor: c => c.setHex(bg), setClearColor(c, a) { bg = c.isColor ? c.getHex() : c; ba = a; },
    render(s, cam) { tgt.add(cur); log.push({ kids: [...s.children], vis: s.children.filter(o => o.userData.characterModel).map(o => [o.name, o.visible]), rt: cur, bg: s.background, sh: renderer.shadowMap.autoUpdate, a: ba, vp: cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), lend: { i: weak.intensity, p: new THREE.Vector3().setFromMatrixPosition(weak.matrixWorld) } }); } };
  const P = { floor: 0, x: 0, z: 0, sh: 0 }, o = { tier, warms: [], self: true }, folk = [{ holder: me, self: true }, { holder: mina, self: false }, { holder: voice, self: false }];
  const M = createLiftMirror({ THREE, renderer, scene, camera, lifts: R.lifts, P, people: () => folk, selfOn: () => o.self, tier: () => o.tier, prepare: () => {}, restore: () => {}, nextFrame: tick, warm: q => { o.warms.push(q); return warm(q); } });
  // 칸 좌표로 세운다: 거울을 보고 선 사람은 yaw 가 칸의 뒤(-u) 쪽
  const put = (E, h, lx, u, up = 0) => { const [x, z] = E.world(lx, u); h.position.set(x, floorY(E) + up, z); h.updateMatrixWorld(true); return h; };
  const floorY = E => { E.v.car.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(E.v.car.matrixWorld).y; };
  const look = (E, lx, u, tx, tu, { crouch = 0, ty = 1.4 } = {}) => { const [x, z] = E.world(lx, u), [ax, az] = E.world(tx, tu), y = floorY(E); P.x = x; P.z = z; P.sh = E.y; put(E, me, lx, u); camera.position.set(x, y + 1.62 - crouch, z); camera.lookAt(ax, y + ty, az); scene.updateMatrixWorld(true); };
  const settle = async () => { for (let i = 0; i < 12; i++) { M.tick(); await tick(); } log.length = 0; };
  return { scene, camera, M, P, o, log, tgt, renderer, me, mina, voice, weak, lamp, off, sun, put, look, settle, floorY };
}
const A = R.lifts[0], B = R.lifts[1];
const face = (S, E, x = 0, u = -1.0) => S.look(E, x, u, 0, D.D2);

test('거울 속 자리: 되비친 사람은 거울 뒤로 같은 거리에, 좌우가 거울처럼 놓인다', () => {
  // 카메라로 옮긴 점 = 눈에서 '되비친 점'으로 그은 선이 거울 면에 닿는 자리와 같아야 한다
  const cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = false; const car = new THREE.Matrix4().makeRotationY(.7).setPosition(12, 3, -5), e = { x: .2, y: 1.6, u: -.7 }, q = [-.6, .97, .5, 1.8]; aimMirror(cam, car, e, q);
  const vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
  for (const p of [[-.3, 1.6, -1.1], [.4, 1.2, -.9], [.1, 1.75, .8]]) { const n = new THREE.Vector3(...p).applyMatrix4(car).applyMatrix4(vp), de = e.u - MR.z, dp = p[2] - MR.z, t = de / (de + dp), hx = e.x + (p[0] - e.x) * t, hy = e.y + (p[1] - e.y) * t;
    near(1 - (n.x + 1) / 2, (hx - q[0]) / (q[2] - q[0]), 1e-4, '가로'); near((n.y + 1) / 2, (hy - q[1]) / (q[3] - q[1]), 1e-4, '세로'); assert.ok(n.z > -1 && n.z < 1); }
  assert.ok(new THREE.Vector3(0, 1.5, MR.z - .1).applyMatrix4(car).applyMatrix4(cam.matrixWorldInverse).z > -cam.near, '거울 뒤 물건은 앞 자르기면이 잘라 낸다');
  assert.ok(cam.matrixWorld.determinant() > 0, '좌우를 뒤집은 카메라가 아니다 (앞뒷면이 그대로)');
});
test('누가 비칠 수 있나: 칸 안은 늘, 복도는 문이 열렸을 때만', () => {
  assert.ok(inView(.3, 0, -1, 0)); assert.ok(!inView(0, 0, .8, 0), '닫힌 문 앞'); assert.ok(inView(0, 0, .8, 1)); assert.ok(!inView(0, 0, 8, 1)); assert.ok(!inView(0, 3.5, -1, 1), '다른 층'); assert.ok(!inView(4, 0, 0, 1), '복도 옆 멀리');
  const e = { x: 0, y: 1.6, u: -.9 }, a = bodyRect(e, { x: -.35, y: 0, u: -1 }, 1.8), b = bodyRect(e, { x: .35, y: 0, u: -1 }, 1.8); assert.ok((a[0] + a[2]) / 2 < 0 && (b[0] + b[2]) / 2 > 0, '왼쪽 사람은 왼쪽에'); assert.equal(bodyRect({ x: 0, y: 1.6, u: MR.z }, { x: 0, y: 0, u: -1 }, 1.8), null);
  const tall = bodyRect(e, { x: 0, y: 0, u: 0 }, 1.8), low = bodyRect(e, { x: 0, y: 0, u: 0 }, 1.3); assert.ok(low[3] < tall[3], '키가 작으면 머리 자리도 낮다'); const q = unionRect([a, null, b]); assert.ok(q[0] <= a[0] && q[2] >= b[2] && q[0] >= MR.x1 && q[3] <= MR.y2); assert.equal(unionRect([null]), null);
});
test('1인칭 주인공이 본관 · 별관 거울에 비친다: 본 화면에서는 그대로 숨어 있고, 장면 상태는 모두 제자리로 돌아온다', async () => {
  const S = stage(); for (const E of [A, B]) { face(S, E); await S.settle(); const kids = S.scene.children, bg = S.scene.background, w0 = S.weak.matrixWorld.clone(); S.M.tick();
    assert.equal(S.log.length, 1); const g = S.log[0]; assert.deepEqual(g.vis, [['seoyeon', true]]); assert.equal(E.v.mirror.u.uMK.value, 1); assert.equal(E.v.mirror.u.tM.value, S.M.target.texture); assert.equal(g.rt, S.M.target);
    assert.ok(g.kids.includes(S.lamp) && g.kids.includes(S.sun) && !g.kids.includes(S.off), '켜진 등은 전부, 꺼진 등은 빼고'); assert.ok(!g.kids.some(o => o === E.v.root), '방은 다시 그리지 않는다'); assert.equal(g.bg, null); assert.equal(g.a, 0); assert.equal(g.sh, false);
    assert.equal(S.me.visible, false); assert.equal(S.scene.children, kids); assert.equal(S.scene.background, bg); assert.equal(S.renderer.shadowMap.autoUpdate, true); assert.equal(S.renderer.autoClear, false); assert.equal(S.renderer.getRenderTarget(), null); assert.equal(S.renderer.getClearAlpha(), 1); assert.equal(S.weak.intensity, .1); assert.equal(S.weak.color.getHex(), 0x4060ff); assert.ok(S.weak.matrixWorld.equals(w0)); assert.equal(S.weak.distance, 3); }
  assert.equal(S.tgt.size, 1, '두 건물이 그림 한 장을 같이 쓴다'); assert.equal(A.v.mirror.u.uMK.value, 0, '떠난 건물 거울은 비운다');
});
test('머리 자리: 거울 앞에 서면 내 얼굴이 내 눈높이에 비치고, 웅크리면 그만큼 내려간다', async () => {
  const S = stage(), at = (E, y) => { const [x, z] = E.world(0, -1), v = new THREE.Vector3(x, S.floorY(E) + y, z).applyMatrix4(S.log[0].vp), q = E.v.mirror.u.uMR.value; return q.y + (v.y + 1) / 2 * (q.w - q.y); };
  face(S, A); await S.settle(); S.M.tick(); near(at(A, 1.62), 1.62, .01, '선 눈'); S.look(A, 0, -1, 0, D.D2, { crouch: .5, ty: 1.12 }); S.log.length = 0; S.M.tick(); near(at(A, 1.12), 1.12, .01, '웅크린 눈');
  const [x, z] = A.world(-.3, -1), v = new THREE.Vector3(x, S.floorY(A) + 1.5, z).applyMatrix4(S.log[0].vp), q = A.v.mirror.u.uMR.value, X = q.x + (1 - (v.x + 1) / 2) * (q.z - q.x); assert.ok(X < -.1 && X > -.2, '왼쪽에 선 것은 거울에서도 왼쪽 ' + X);
});
test('일행: 실제로 보이는 사람만 비친다 — 목소리만 있는 일행 자리에 사람 모양을 만들지 않는다', async () => {
  const S = stage(); S.put(A, S.mina, .4, -.6); S.put(A, S.voice, -.4, -.6); face(S, A); await S.settle(); S.M.tick(); assert.deepEqual(S.log[0].vis.map(v => v[0]), ['seoyeon']);
  S.mina.visible = true; S.M.tick(); assert.deepEqual(S.log[1].vis.map(v => v[0]).sort(), ['mina', 'seoyeon']); assert.equal(S.voice.visible, false); assert.equal(S.mina.visible, true);
  const door = k => Object.defineProperty(A, 'door', { get: () => k, configurable: true }); door(0); S.put(A, S.mina, 0, 1.2); S.M.tick(); assert.deepEqual(S.log[2].vis.map(v => v[0]), ['seoyeon'], '닫힌 문 밖'); door(1); A.v.carR.position.x = D.DW; S.M.tick(); assert.equal(S.log[3].vis.length, 2, '열린 문 밖 복도'); door(0); A.v.carR.position.x = 0;
});
test('안 보이면 그리지 않는다: 등 돌림 · 멀리 · 다른 장소 · 다른 층 · 쓰러짐', async () => {
  const S = stage(), none = m => { S.log.length = 0; for (let i = 0; i < 4; i++) S.M.tick(); assert.equal(S.log.length, 0, m); assert.equal(A.v.mirror.u.uMK.value, 0, m); }; face(S, A); await S.settle(); S.M.tick(); assert.equal(S.log.length, 1);
  S.look(A, 0, -1, 0, 3); none('등 돌림'); S.look(A, 0, FAR + 1, 0, D.D2); none('멀리'); assert.equal(S.M.near, false); face(S, A); S.P.floor = 4; none('다른 장소'); S.P.floor = 0; S.P.sh = A.y + 3.6; none('다른 층'); face(S, A); S.o.self = false; none('쓰러짐'); S.o.self = true; S.M.tick(); assert.equal(S.log.length, 1);
});
test('모델이 없거나 준비가 실패하면 아무도 비추지 않는다', async () => {
  const S = stage(); const m = S.me.userData.characterModel; S.me.userData.characterModel = null; face(S, A); await S.settle(); S.M.tick(); assert.equal(S.log.length, 0); assert.equal(A.v.mirror.u.uMK.value, 0); S.me.userData.characterModel = m; S.M.tick(); assert.equal(S.log.length, 0, '준비가 끝나기 전에는 아무도 없다'); await S.settle(); S.M.tick(); assert.equal(S.log.length, 1);
  const warn = console.warn; console.warn = () => {}; try { const F = stage({ warm: async () => { throw new Error('x'); } }); face(F, A); await F.settle(); F.M.tick(); assert.equal(F.log.length, 0); assert.equal(F.M.st.fail, 3, '사람마다 한 번만 시도한다'); } finally { console.warn = warn; }
  const N = stage({ shadowMap: false }); face(N, A); await N.settle(); N.M.tick(); assert.equal(N.log.length, 0, '손전등 그림자 그림이 생기기 전에는 그리지 않는다'); N.sun.shadow.map = {}; for (let i = 0; i < 4; i++) await tick(); N.M.tick(); assert.ok(N.log.length > 0);
});
test('비용: 낮은 화질은 작은 그림을 몇 프레임에 한 번, 준비는 모델마다 한 번, 그림은 늘 한 장', async () => {
  for (const [t, every] of [['igpu', 3], ['low', 2], ['mid', 1]]) { const S = stage({ tier: t }); face(S, A); await S.settle(); for (let i = 0; i < 12; i++) S.M.tick(); assert.equal(S.log.length, 12 / every, t); const w = S.o.warms.length; for (let k = 0; k < 20; k++) { face(S, k % 2 ? A : B); for (let i = 0; i < 3; i++) S.M.tick(); await tick(); } assert.equal(S.o.warms.length, w, '다시 타도 준비를 되풀이하지 않는다'); assert.equal(S.tgt.size, 1); }
  let last = 0; for (const k of ['igpu', 'low', 'mid', 'high', 'ultra']) { assert.ok(TIERS[k].w * TIERS[k].h > last); last = TIERS[k].w * TIERS[k].h; } const S = stage(); face(S, A); await S.settle(); const old = S.M.target; let gone = 0; old.addEventListener('dispose', () => gone++); S.o.tier = 'low'; await S.settle(); assert.notEqual(S.M.target, old); assert.equal(gone, 1, '화질을 바꾸면 예전 그림은 버린다'); let end = 0; S.M.target.addEventListener('dispose', () => end++); S.M.dispose(); assert.equal(end, 1); S.M.tick(); assert.equal(A.v.mirror.u.tM.value, null);
});
test('빛: 새 등 없이 가장 약한 점조명을 빌리고, 정전이면 되쏘는 빛도 사라진다', async () => {
  assert.ok(bounce(1, 0, 0) > .3 && bounce(0, 1, 0) < .1 && bounce(0, 0, 0) === 0); const S = stage(); face(S, A); A.v.mirror.u.uL.value = 1; await S.settle(); assert.equal(weakest([S.sun, S.weak, S.lamp], S.camera.position), S.weak); S.M.tick(); assert.ok(S.log[0].lend.i > .3); const l = S.log[0].lend.p.clone().applyMatrix4(A.v.car.matrixWorld.clone().invert()); assert.ok(l.z < MR.z, '거울 뒤쪽');
  A.v.mirror.u.uL.value = 0; A.v.mirror.u.uE.value = 1; A.v.mirror.u.uFlash.value = 0; S.M.tick(); assert.ok(S.log[1].lend.i < .1); A.v.mirror.u.uE.value = 0; S.M.tick(); assert.equal(S.log[2].lend.i, 0);
});
test('흐린 타원 사람은 없다: 셰이더에 사람을 식으로 그리는 부분이 남아 있지 않다', () => {
  const s = read('rebuild/elevator08.js'), y = read('elevatorSys.js'); assert.ok(!/\bwho\(|\buP\b|float el\(/.test(s)); assert.ok(!/\buP\b/.test(y)); assert.ok(/uniform sampler2D tM/.test(s));
  const g = read('game.js'); assert.ok(/LIFTM = createLiftMirror\(/.test(g)); const i = g.indexOf('LIFTM.tick()'), j = g.indexOf('staticLOD.render', i); assert.ok(i > 0 && j > i, '본 화면보다 먼저 그린다'); assert.ok(/!ENGINE\.webgpu\) LIFTM/.test(g)); assert.ok(/mirrorLive/.test(read('npcVisuals.js')));
});
