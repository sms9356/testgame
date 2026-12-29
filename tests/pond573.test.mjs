// 청운호 (v573): 물가 선 · 깊이장 · 돌과 수련의 자리 · 물 셰이더 · 옛 모형 제거
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
globalThis.document ||= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => null }) };
const Q = await import('../pondPlan.js'), W = await import('../pondWater.js'), THREE = await import('../vendor/three.module.js'), src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, '');
test('물가는 난간 안쪽에 있고 데크 · 정자 · 목교가 물에 닿는다', () => {
  for (const [x, z] of Q.shoreline(.3)) assert.ok(Q.railDist(x, z) < -.2, x + ',' + z); assert.ok(Q.shoreDist(-9, -87) > 3); assert.ok(Q.shoreDist(-20.9, -86) < 0); assert.ok(Q.shoreDist(-16, -85) > 1, '데크 앞은 물'); assert.ok(Q.shoreDist(Q.PAVILION.x, Q.PAVILION.z) > 1);
});
test('돌 · 수련 · 창포: 돌은 물가를 두르고, 수련은 물 위에만, 어느 것도 난간 밖이나 바닥 위로 나오지 않는다', () => {
  const R = Q.rocks(), P = Q.planting(); assert.ok(R.length > 70 && R.length < 130, R.length); const S = Q.shoreline(1).filter(([x, z]) => !Q.onStruct(x, z, .7)), far = S.filter(([x, z]) => !R.some(r => Math.hypot(r[0] - x, r[2] - z) < .95)); assert.ok(far.length < S.length * .06, '돌이 빈 물가 ' + far.length + '/' + S.length);
  for (const [x, , z] of R) { assert.ok(Q.railDist(x, z) < -.15); assert.ok(Math.hypot(x - Q.PAVILION.x, z - Q.PAVILION.z) > Q.PAVILION.r); } for (const [k, , x, y, z] of P) { assert.ok(Q.railDist(x, z) < 0, k); if (k === 'lily') { assert.ok(Q.shoreDist(x, z) > .5, 'lily ' + x + ',' + z); assert.ok(!Q.onStruct(x, z, .35), 'lily 구조물 ' + x + ',' + z); assert.ok(y > Q.WY && y < Q.WY + .05); } if (k === 'reed') assert.ok(Math.abs(Q.shoreDist(x, z)) < .9, 'reed ' + x + ',' + z + ' ' + Q.shoreDist(x, z)); }
});
test('물은 불투명 한 장 · 추가 그리기 없음 · 텍스처 3장 · 실시간 조명 없음', () => {
  const p = W.buildPond(), m = p.water.material; assert.equal(m.transparent, false); assert.equal(Object.values(p.U).filter(u => u.value && u.value.isTexture).length, 3); let light = 0, tris = 0, meshes = 0; p.root.traverse(o => { if (o.isLight) light++; if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count || 1); for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(o.name); } }); assert.equal(light, 0); assert.ok(meshes <= 10 && tris < 16000, meshes + ' ' + tris);
  const n = m.fragmentShader; assert.match(n, /refract\(/); assert.match(n, /pow\( 1\.0 - nv, 5\.0 \)/); assert.doesNotMatch(n, /WebGLRenderTarget/);
  const F = W.pondField(); for (const v of F) assert.ok(Number.isFinite(v)); const at = (x, z, c) => F[(Math.floor((z - W.FIELD.z) / W.FIELD.d * W.FIELD.nz) * W.FIELD.nx + Math.floor((x - W.FIELD.x) / W.FIELD.w * W.FIELD.nx)) * 4 + c]; assert.ok(at(-9, -87, 0) > 2); assert.ok(at(-2, -88.5, 3) < 0, '정자 밑은 비침이 막힌다');
});
test('물결은 움직임 줄이기에서 멎고, 멀면 셈하지 않고, 손전등 · 낮밤을 따른다', () => {
  const p = W.buildPond(), cam = new THREE.PerspectiveCamera(), flash = { color: new THREE.Color(1, .9, .8), intensity: 45 }; p.tick(.1, { near: false }); assert.equal(p.t, 0); p.tick(.1, { near: true, camera: cam, flash }); assert.ok(p.t > 0 && p.U.uFlC.value.r > 10); for (let i = 0; i < 80; i++) p.tick(.1, { near: true, still: true }); const t = p.t; p.tick(.1, { near: true, still: true }); assert.ok(p.t - t < 1e-4);
  const n = p.U.uSkyT.value.b; p.tick(.1, { near: true, day: 1 }); assert.ok(p.U.uSkyT.value.b > n * 5); p.tick(.1, { near: true, hi: false }); assert.equal(p.U.uHi.value, 0);
});
test('옛 물 · 원판 연잎 · 다면체 돌 · 분수 물기둥이 없고, 충돌 상자와 조사 지점은 그대로다', () => {
  const m = src('megaCampus15000.js'), a = m.indexOf("g.name = 'chunk_lake'"), l = m.slice(a, m.indexOf("chunks.push({ id: 'chunk_lake'", a)); assert.match(l, /buildPond\(/); assert.doesNotMatch(l, /padM|lotusM|DodecahedronGeometry|waterM|spF/); assert.match(l, /\[lx0, lx1, lz0, -91\], \[lx0, -4\.5, -91, -88\]/); assert.match(l, /k: 'lake_capsule'/); assert.match(src('game.js'), /pondTick\(dt\)/);
});
