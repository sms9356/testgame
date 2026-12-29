// 빛의 바탕 (v569): 손전등 그림자 거리 · 눈의 적응이 보는 등 · 손전등 무늬. 글자가 아니라 동작을 본다 —
//   예전 시험은 game.js 에 '14' 라는 글자가 있는지만 봐서, 그 코드가 주석 안에 있던 몇 달 동안 통과했다. 그래서 game.js 의 줄을 떼어 실제 SpotLight 로 돌려 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import * as FL from '../flashlight.js';
import '../tools/rooms/plan.mjs';
const G = (await readFile(new URL('../game.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const line = (a, s = G) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(s.lastIndexOf('\n', i) + 1, s.indexOf('\n', i)); };
// 가짜 문서는 건물 도구(plan.mjs)의 것을 쓰고, 캔버스에 찍은 무늬(putImageData)만 남겨 둔다 — 여기서 따로 만들면 실행 순서에 따라(Node 22) 건물 시험이 모자란 문서를 물려받았다
const mk = document.createElement; document.createElement = t => { const e = mk(t); if (t === 'canvas') { const g = e.getContext('2d'); g.putImageData = id => { g.id = id; }; } return e; };
// game.js 가 손전등을 만드는 부분을 그대로 실행한다
function gameFlash({ off = false, webgpu = false } = {}) {
  const src = G.slice(G.indexOf('const flash = new THREE.SpotLight'), G.indexOf('const pool = []; let envLum')), camera = new THREE.PerspectiveCamera();
  const N = Object.keys(FL), { flash, flashCookie } = new Function('THREE', 'camera', 'ENGINE', ...N, src + '\nreturn { flash, flashCookie };')(THREE, camera, { webgpu }, ...N.map(k => FL[k]));
  camera.updateMatrixWorld(true); flash.distance = 32;
  const tick = new Function('flash', 'LIGHT7', 'qCur', 'indoors', 'dt', 'stepShadowFar', 'SHADOW_IN', 'SHADOW_OUT', line('stepShadowFar(flash.shadow')), step = (indoors, dt = 1 / 60, q = 'high') => { tick(flash, !off, q, indoors, dt, FL.stepShadowFar, FL.SHADOW_IN, FL.SHADOW_OUT); flash.shadow.updateMatrices(flash); return flash.shadow.camera.far; };
  const setQ = new Function('flash', 'flashCookie', 'LIGHT7', 'q', line('flash.map = flashCookie(!LIGHT7')); return { flash, flashCookie, step, camera, setQ: q => { setQ(flash, flashCookie, !off, q); return flash.map; } };
}
// 셰이더가 보는 그림자 좌표 (앞으로 d 미터): z ≤ 1 이면 그림자 맵을 읽고, 넘으면 빛 받음
const coord = (flash, d) => { const p = new THREE.Vector3().setFromMatrixPosition(flash.matrixWorld), t = new THREE.Vector3().setFromMatrixPosition(flash.target.matrixWorld).sub(p).normalize(); const v = p.addScaledVector(t, d); return new THREE.Vector4(v.x, v.y, v.z, 1).applyMatrix4(flash.shadow.matrix); };

test('three 는 그림자 거리를 매번 빛 거리로 덮어쓴다 (이 보정이 필요한 까닭)', () => {
  const l = new THREE.SpotLight(0xffffff, 1, 32, .56); l.shadow.camera.far = 14; l.shadow.updateMatrices(l); assert.equal(l.shadow.camera.far, 32);
});
test('게임 손전등: 그림자는 안 14m · 바깥 10m 까지만, 빛의 거리는 그대로', () => {
  const F = gameFlash(); assert.equal(F.step(true), 14); assert.equal(F.flash.distance, 32); assert.equal(F.flash.shadow.camera.near, .45);
  for (let i = 0; i < 120; i++) F.step(false); assert.equal(F.step(false), 10); assert.equal(F.flash.distance, 32);
  F.flash.distance = 8; assert.equal(F.step(false), 8, '빛이 더 짧으면 빛 거리'); F.flash.distance = 0; assert.equal(F.step(false), 10, '거리 제한 없는 빛'); assert.equal(F.flash.distance, 0);
  const B = gameFlash({ off: true }); assert.equal(B.step(true), 32, '?nopass7 은 예전 그대로'); assert.equal(B.step(false), 32);
});
test('낮음(그림자를 켜 둔 자동 낮음 · 저사양)은 그림자 거리도 끝도 예전 그대로다', () => {
  const F = gameFlash(), I = F.flash.shadow.intensity; assert.equal(I, .72); assert.equal(FL.SHADOW_I, I, '기준 세기가 game.js 와 같다');
  for (const ind of [true, false]) { assert.equal(F.step(ind, 1 / 60, 'low'), 32); assert.equal(F.flash.shadow.intensity, I, '세기가 그대로면 셰이더의 옅어짐도 꺼진다'); }
  for (const q of ['mid', 'high', 'ultra']) { F.step(true, 1 / 60, 'low'); assert.equal(F.step(true, 1 / 60, q), 14); assert.equal(F.flash.shadow.intensity, FL.FADE_I); assert.ok(FL.FADE_I - I > 0 && FL.FADE_I - I < .001, '눈에는 같은 세기'); }
  assert.equal(F.step(false, 1 / 60, 'low'), 32); assert.equal(F.flash.shadow.intensity, I); const B = gameFlash({ off: true }); B.step(true); assert.equal(B.flash.shadow.intensity, I);
});
test('그림자 절두체도 줄어든다: 14m 너머 물건은 그림자 패스에서 빠지고, 도중에 오류가 나도 빛 거리는 돌아온다', () => {
  const F = gameFlash(); F.step(true); const fr = F.flash.shadow.getFrustum(), at = d => fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3(.12, -.08, -d), .4)); assert.ok(at(6) && at(13)); assert.ok(!at(16) && !at(25));
  const l = new THREE.SpotLight(0xffffff, 1, 32); l.shadow.updateMatrices = () => { throw Error('x'); }; FL.limitShadow(l.shadow, 14); assert.throws(() => l.shadow.updateMatrices(l), /x/); assert.equal(l.distance, 32);
});
test('문을 드나들 때 그림자 끝이 뛰지 않는다 (한 화면에 10cm 남짓, 1초 안에 끝남)', () => {
  const F = gameFlash(); let e = F.step(true), worst = 0, n = 0; while (F.flash.shadow.maxFar > 10 && n < 200) { const f = F.step(false); worst = Math.max(worst, e - f); e = f; n++; } assert.ok(worst <= .11, worst); assert.ok(n < 60, n); for (let i = 0; i < 60; i++) F.step(true); assert.equal(F.step(true), 14);
});
test('무늬 투영(xy)은 그림자 거리와 상관없다 — 그림자 없는 낮음 품질의 화면이 그대로다', () => {
  const F = gameFlash(); F.flash.shadow.maxFar = 0; F.flash.shadow.updateMatrices(F.flash); const a = F.flash.shadow.matrix.elements.slice(); F.step(true); const b = F.flash.shadow.matrix.elements; for (const i of [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15]) assert.equal(a[i], b[i], 'm' + i);
});
test('범위 너머는 빛 받음(z > 1)이고, 끝 20% 에서 그림자가 서서히 옅어진다', () => {
  const F = gameFlash(), c = THREE.ShaderChunk.lights_fragment_begin, out = FL.fadeShadowEnd(c), m = out.match(/ \* \( abs\( spotLightShadow\.shadowIntensity - ([\d.]+) \) < ([\d.]+) \? smoothstep\( 0\.0, 0\.2, \( vSpotLightCoord\[ i \]\.w - vSpotLightCoord\[ i \]\.z \) \* ([\d.]+) \) : 1\.0 \)/); assert.ok(m, '지금 three 셰이더에 들어간다'); assert.equal(FL.fadeShadowEnd('다른 셰이더'), null);
  assert.equal(out.split('getShadow(').length, c.split('getShadow(').length); assert.equal(out.replace(m[0], ''), c, '다른 곳은 그대로'); assert.ok(Math.abs(1 / m[3] - F.flash.shadow.camera.near) < 1e-3);
  F.step(true); const keyed = v => Math.abs(Math.fround(v) - Math.fround(m[1])) < +m[2]; assert.ok(keyed(F.flash.shadow.intensity), '손전등은 옅어진다'); assert.ok(!keyed(.72) && !keyed(1), '낮음 · 미니게임 조명은 예전 식');
  const fade = d => { const q = coord(F.flash, d), t = Math.max(0, Math.min(1, (q.w - q.z) * m[3] / .2)); return t * t * (3 - 2 * t); };
  F.step(true); assert.ok(coord(F.flash, 13.9).z / coord(F.flash, 13.9).w < 1); assert.ok(coord(F.flash, 14.1).z / coord(F.flash, 14.1).w > 1); assert.equal(fade(4), 1); assert.ok(fade(10.5) > .99, fade(10.5)); assert.ok(fade(12.6) > .3 && fade(12.6) < .7, fade(12.6)); assert.ok(fade(13.95) < .01); assert.equal(fade(20), 0);
  const i = G.indexOf('fadeShadowEnd(THREE.ShaderChunk'); assert.ok(i > 0 && i < G.indexOf('const fx = ENGINE.webgpu ? await createFXWebGPU'), '셰이더를 만들기 전에 고친다');
  const T = { ShaderChunk: { ...THREE.ShaderChunk } }, run = on => new Function('THREE', 'LIGHT7', 'fadeShadowEnd', line('fadeShadowEnd(THREE.ShaderChunk'))(T, on, FL.fadeShadowEnd); run(false); assert.equal(T.ShaderChunk.lights_fragment_begin, c); run(true); assert.equal(T.ShaderChunk.lights_fragment_begin, out);
});

const K = Math.tan(.56 * 1.16) / Math.tan(.56), lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
// 무늬의 총 밝기: 선형 휘도의 합(plain)과, 빛 원뿔 감쇠(각 .56 · penumbra .95) · 기울기까지 곱한 벽 위의 총량(flux)
function light(kind) { const { n, data } = FL.cookiePixels(kind, K), w0 = Math.cos(.56), w1 = Math.cos(.56 * .05); let plain = 0, flux = 0, edge = 0, max = 0; const Y = new Float32Array(n * n), at = (x, y) => { const h = n / 2; return [(x - h + .5) / h * K, (y - h + .5) / h * K]; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, v = .2126 * lin(data[o]) + .7152 * lin(data[o + 1]) + .0722 * lin(data[o + 2]), c = 1 / Math.hypot(1, Math.hypot(...at(x, y)) * Math.tan(.56)), t = Math.max(0, Math.min(1, (c - w0) / (w1 - w0))); Y[y * n + x] = v; plain += v / n / n; flux += v * t * t * (3 - 2 * t) * c ** 3 / n / n; max = Math.max(max, v); if (!x || !y || x === n - 1 || y === n - 1) edge = Math.max(edge, v); } return { n, data, plain, flux, edge, max, Y, px: (dx, dy) => { const i = q => Math.round((q / K + 1) * n / 2 - .5); return (i(dy) * n + i(dx)) * 4; } }; }
test('무늬: 새 256 의 총 밝기는 옛 128 과 3% 안 · 가장 밝은 곳은 더 밝지 않고 · 틀 끝은 완전한 검정', () => {
  const a = light('old'), b = light('new'); assert.equal(a.n, 128); assert.equal(b.n, 256); for (const k of ['plain', 'flux']) assert.ok(Math.abs(b[k] / a[k] - 1) < .03, `${k} ${(b[k] / a[k]).toFixed(4)}`); assert.ok(b.max <= a.max + 1e-9); assert.equal(a.edge, 0); assert.equal(b.edge, 0);
});
test('무늬: 바깥으로 갈수록 붉고 · 중심은 비스듬히 길쭉하고 · 먼지는 옅은 점 3~5개', () => {
  const b = light('new'), rb = r => { let R = 0, B = 0; for (let k = 0; k < 24; k++) { const o = b.px(r * Math.cos(k), r * Math.sin(k)); R += b.data[o]; B += b.data[o + 2]; } return B / R; }; assert.ok(rb(.1) > rb(.5) + .03 && rb(.5) > rb(.75) + .05, [rb(.1), rb(.5), rb(.75)].join());
  const f = 25 * Math.PI / 180, v = a => [0, Math.PI].reduce((t, q) => t + b.data[b.px(.03 + .2 * Math.cos(a + q), -.02 + .2 * Math.sin(a + q))] / 2, 0); assert.ok(v(f) > v(f + Math.PI / 2) + 10, '필라멘트 방향이 더 길다');
  assert.ok(FL.DUST.length >= 3 && FL.DUST.length <= 5); for (const [x, y, s, a] of FL.DUST) { assert.ok(a <= .16 && s < .07); const r = Math.hypot(x, y), t = Math.atan2(y, x), q = b.data[b.px(x, y)], m = [-.3, .3].map(d => b.data[b.px(r * Math.cos(t + d), r * Math.sin(t + d))]); assert.ok(q < (m[0] + m[1]) / 2 - 3, `먼지 ${x},${y}: ${q} < ${m}`); assert.ok(q > Math.min(...m) * .75, '옅게'); }
});
test('낮음은 옛 무늬를 화소까지 그대로, 보통부터 새 무늬 · flash.map 은 비는 때가 없다', () => {
  const o = new Uint8ClampedArray(128 * 128 * 4), FLASH_K = K; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const dx = (x - 63.5) / 64 * FLASH_K, dy = (y - 63.5) / 64 * FLASH_K, r = Math.hypot(dx, dy), r2 = Math.hypot(dx - .05, dy + .03);   // v568 코드 그대로
    let v = .5 * Math.exp(-r * r * 9) + .55 * Math.exp(-Math.pow((r - .42) / .07, 2)) * .35 + .42 * Math.max(0, 1 - r * 1.05) + .5 * Math.exp(-r2 * r2 * 40); v *= 1 - .06 * Math.sin(Math.atan2(dy, dx) * 7 + r * 9); v *= r < .98 ? 1 : 0; const t = Math.min(1, v), i = (y * 128 + x) * 4; o[i] = 255 * t; o[i + 1] = 246 * t; o[i + 2] = 222 * t; o[i + 3] = 255; }
  assert.deepEqual(FL.cookiePixels('old', K).data, o); const F = gameFlash(); assert.ok(F.flash.map?.isTexture, '처음부터 있다'); const low = F.setQ('low'), mid = F.setQ('mid'), hi = F.setQ('high'); assert.equal(low.image.width, 128); assert.equal(mid.image.width, 256); assert.equal(mid, hi); assert.equal(F.setQ('low'), low, '다시 만들지 않는다'); assert.equal(low.colorSpace, mid.colorSpace); assert.equal(gameFlash({ webgpu: true }).flash.map, null); assert.equal(gameFlash({ off: true }).setQ('high').image.width, 128, '?nopass7');
});

const { table, makeSite } = await import('../tools/lightLum.mjs'), PS = await import('../perfStabilizer.js?v=' + (await import('../version.js')).VERSION);
test('노출: 어느 자리도 예전보다 밝아지지 않고, 켠 교실 < 켠 복도 < 어두운 곳 순서다', () => {
  for (const pool of [6, 3]) { const T = table(pool), g = k => T.find(r => r.n.startsWith(k)); for (const r of T) { assert.ok(r.expNew <= r.expOld + 1e-9, r.n); assert.ok(r.expNew >= .8 && r.expNew <= 1.2, r.n); }
    const dark = g('불 꺼진 복도'), lit = g('불 켠 교실 안 (가운데)'), hall = g('불 켠 복도'), next = g('불 켠 교실 앞 복도'); assert.equal(dark.lumNew, 0); assert.ok(lit.expNew < hall.expNew && hall.expNew < dark.expNew && lit.expNew < 1.1); assert.ok(next.lumNew > .05 && next.lumNew < lit.lumNew * .3, '벽 너머 교실 등은 조금만');
    for (const k of ['불 꺼진 교실 · 옆 교실', '불 꺼진 교실 · 아래층', '불 꺼진 교실 · 위층', '지하 복도']) assert.equal(g(k).lumNew, g(k).lumOld, k); }
});
test('조도: 끈 등 · 층 등 풀과 산란광(noLum) · 줄여 둔 등은 세지 않는다', () => {
  const S = makeSite(6), in2 = p => p.y > 3.6 && p.y < 7.2 && p.x > -34.4 && p.x < -25.6 && p.z > 0, a = S.at(-30, 5.2, 5, in2); assert.ok(a > 1); const on = S.lamps.filter(l => l.intensity > 0); on.forEach(l => { l.userData.dim = .5; }); assert.ok(Math.abs(PS.poolLum(-30, 5.2, 5) - a / 2) < 1e-9); on.forEach(l => { l.userData.dim = 0; l.userData.noLum = true; }); assert.equal(PS.poolLum(-30, 5.2, 5), 0); on.forEach(l => { l.userData.noLum = false; }); assert.equal(S.at(-30, 5.2, 5, () => false), 0);
  const src = G.slice(G.indexOf('const pool = []; let envLum'), G.indexOf('const lampCells')), spill = new THREE.PointLight(), scene = new THREE.Scene(), pool = new Function('THREE', 'scene', 'spill', src + '\nreturn pool;')(THREE, scene, spill); assert.equal(pool.length, 4); assert.ok(pool.every(l => l.userData.noLum) && spill.userData.noLum, '두 번 세지 않는다');
  const F = new Function('pool', 'P', 'floors', 'indoors', 'qCur', 'poolLum', 'LIGHT7', 'let envLum; ' + line('envLum = L + (indoors') + '\nreturn envLum;'), P = { x: 1, z: 2, floor: 0, sh: 3.6 }; let at = null; const pl = (...v) => { at = v; return .7; }; assert.ok(Math.abs(F([], P, [{ y0: 0 }], true, 'mid', pl, true) - .7) < 1e-9); assert.deepEqual(at.map(v => +v.toFixed(3)), [1, 5.2, 2], '위층(P.sh)의 눈높이'); at = null; assert.equal(F([], P, [{ y0: 0 }], false, 'low', pl, true), .6); assert.equal(F([], P, [{ y0: 0 }], false, 'high', pl, false), .6); assert.equal(at, null, '낮음 · ?nopass7 은 계산하지 않는다');
});
// 표(lightLum.mjs)는 방 표시와 노출 식을 스스로 부른다 → 게임 쪽 줄이 꺼져도 표는 맞는다. 그래서 게임의 줄을 떼어 따로 돌린다
const src = async f => (await readFile(new URL('../' + f, import.meta.url), 'utf8')).replace(/\r\n/g, '\n'), runWith = (env, code) => new Function('env', 'with (env) { ' + code + '\n }')(env);
test('게임이 만드는 등: 본관 · 별관 교실 등과 복도 등에 방 표시가 달린다 (installRebuild 의 줄을 그대로 실행)', async () => {
  const RB = await src('rebuildGame.js'), { build } = await import('../tools/rooms/plan.mjs'), { tagLampRooms } = await import('../rebuildGame.js?v=' + (await import('../version.js')).VERSION), i = RB.indexOf('const lamps = [];'), code = RB.slice(i, RB.indexOf('// 형광등 스위치', i)); assert.ok(i > 0 && code.length < 900);
  const MAIN = build('main'), ANX = build('annex'), group = new THREE.Group(), lamps = new Function('THREE', 'BLD', 'MAIN', 'ANX', 'group', 'tagLampRooms', code + '\nreturn lamps;')(THREE, [MAIN, ANX], MAIN, ANX, group, tagLampRooms); assert.equal(group.children.length, lamps.length); assert.equal(lamps.length, MAIN.lights.length + ANX.lights.length);
  let k = 0; for (const B of [MAIN, ANX]) { const mine = lamps.slice(k, k += B.lights.length), rooms = mine.filter(l => l.userData.room && l.userData.room !== l.userData.room.hall), halls = mine.filter(l => l.userData.room && l.userData.room === l.userData.room.hall); assert.ok(rooms.length > mine.length * .5, B.root.name + ' 방 등 ' + rooms.length + '/' + mine.length); assert.ok(halls.length > 10, B.root.name + ' 복도 등 ' + halls.length); assert.ok(mine.filter(l => !l.userData.room).length < mine.length * .1, '표시 없는 등은 계단실 · 현관 정도');
    for (const l of rooms) { const r = l.userData.room, p = l.position; assert.ok(p.x > r.x1 && p.x < r.x2 && p.z > r.z1 && p.z < r.z2 && r.hall); } }
  // 표시가 하는 일: 옆 교실에서 켠 등은 0, 같은 방이면 다 센다
  const l = lamps.find(l => l.position.y > 3.6 && l.position.y < 7.2 && l.position.x > -34.4 && l.position.x < -25.6 && l.position.z > 0), r = l.userData.room, z = (r.z1 + r.z2) / 2; l._wp = l.position; assert.equal(PS.lampSeen(l, (r.x1 + r.x2) / 2, 5.2, z), 1); assert.equal(PS.lampSeen(l, r.x2 + 1, 5.2, z), 0); assert.equal(PS.lampSeen(l, l.position.x, 5.2, -1.8), PS.LUM_HALL);
});
test('되돌리기: ?nopass7 · ?perfbase 는 그림자 · 무늬 · 조도 · 노출 상한을 모두 v568 로', async () => {
  const sw = new Function('PERFBASE', 'location', line('const LIGHT7 =') + '\nreturn LIGHT7;'), { expMax, expTarget } = await import('../fx.js?v=' + (await import('../version.js')).VERSION);
  for (const [q, on] of [['', true], ['?x=1', true], ['?nopass7', false], ['?a=1&nopass7', false]]) { assert.equal(sw(false, { search: q }), on, q); assert.equal(expMax(q), on ? 1.2 : 1.35, q); } assert.equal(sw(true, { search: '?perfbase' }), false); assert.equal(expMax('?perfbase'), 1.35);
  for (const l of [0, .1, .3, .6, 1.3, 3, 50]) assert.equal(expTarget(l, 1.35), Math.min(1.35, Math.max(.8, 1.12 / Math.pow(.25 + l, .22))));
});
test('게임이 쓰는 노출: envLum → fx.render → adapt 가 어두운 곳에서 1.2 에 멈추고(예전 1.35), 낮음은 늘 1', async () => {
  const FX = await src('fx.js'), { expTarget } = await import('../fx.js?v=' + (await import('../version.js')).VERSION), a = FX.indexOf('  function adapt(dt, lum)'), body = FX.slice(a, FX.indexOf('\n  }\n', a) + 4); assert.ok(a > 0 && body.length < 600);
  const eye = (mode, adaptOn = true) => new Function('mode', 'opt', 'expTarget', 'let expCur = 1;\n' + body + '\nreturn adapt;')(mode, { adapt: adaptOn }, expTarget), rest = (f, lum) => { let v; for (let i = 0; i < 3000; i++) v = f(1 / 60, lum); return v; };
  for (const q of ['mid', 'high', 'ultra']) { const f = eye(q); assert.ok(Math.abs(rest(f, 0) - 1.2) < 1e-3, q); assert.ok(Math.abs(rest(f, 1.32) - expTarget(1.32)) < 1e-3 && expTarget(1.32) < 1.05); assert.ok(Math.abs(rest(f, 1e4) - .8) < 1e-3); }
  assert.equal(rest(eye('low'), 0), 1, '낮음'); assert.equal(rest(eye('high', false), 0), 1, '설정에서 끔');
  // fx.render 가 받은 lum 을 adapt 에 넘겨 uExp 에 넣는가 · game.js 가 envLum 을 넘기는가
  const u = new Proxy({}, { get: (t, k) => (t[k] ||= { value: 0 }) }), seen = []; new Function('u', 'dt', 'c', 'adapt', line('u.uExp.value = adapt(', FX))(u, 1 / 60, { lum: .37 }, (dt, lum) => { seen.push(lum); return .9; }); assert.deepEqual(seen, [.37]); assert.equal(u.uExp.value, .9);
  let got = null; runWith({ NORENDER: false, P4: false, window: {}, staticLOD: { render: (c, n, q, f) => f() }, camera: 0, now: 0, qCur: 'high', dt: 1 / 60, fx: { render: (dt, c) => { got = c; } }, P: { floor: 0 }, flash: { intensity: 0 }, outdoorsNow: false, facHere: () => false, floors: [{ y0: 0 }], hurtFx: 0, envLum: .37, DAY: { k: 0 }, state: 'play', SET: {}, heroCapsule: () => null, lampsNear: () => null }, line('fx.render(dt, { floor: P.floor')); assert.equal(got?.lum, .37);
});
