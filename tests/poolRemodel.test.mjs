// 수영장의 물 (poolWater.js) · 배수 퍼즐 (game.js 11절): 예산 · 셰이더(WebGL/WebGPU) · 수위 · 물빛 · 거리 끄기 · 밸브 → 배수 → 열쇠. 건물은 poolRebuild.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { boxes, fakeDom } from './hallWalk.mjs';
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { installPoolWater, poolNear, POOL_DIR } from '../poolWater.js';
import * as POOLP from '../poolPlan.js';
import { poolCols2 } from '../poolBuild.js';

const { BASIN, SITE, Y } = POOLP, rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8'), [game, world, src, fd2, fac] = await Promise.all(['game.js', 'world.js', 'poolWater.js', 'facilityDetail2.js', 'facilityRebuild.js'].map(rd)), make = (floorY = 0) => installPoolWater({ root: new THREE.Group(), floorY });

test('예산: 그리기 네 번(수면 · 수중등 빛무리 · 안개 · 레인 줄) · 삼각형 40k 안쪽 · 광원 없음 · 자체 컬링이라 배칭 제외', () => {
  const a = make(), M = []; a.root.traverse(o => { assert.ok(!o.isLight); if (o.isMesh) M.push(o); }); assert.equal(M.length, 4); assert.ok(M.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0) < 40000);
  assert.ok(a.root.userData.noBatch && a.root.userData.dynamic); for (const m of M) assert.ok(!m.castShadow && m.userData.dynamic && m.userData.noBatch, m.name);
});
test('텍스처: 물이 쓰는 그림 세 장이 있고 다른 것은 부르지 않는다', async () => {
  const n = [...src.matchAll(/tex\('(pool_[a-z_]+)'/g)].map(m => m[1]).sort(); assert.deepEqual(n, ['pool_caustic', 'pool_env', 'pool_water_n']); for (const f of n) await access(new URL('../' + POOL_DIR + f + '.webp', import.meta.url));
});
test('물속 타일: 코스틱 + 수심 색이 붙고 (WebGL onBeforeCompile), WebGPU 는 노드로 같은 일을 한다', () => {
  const a = make(), m = a.waterShade(new THREE.MeshStandardMaterial()), sh = { uniforms: {}, vertexShader: 'void main() {\n#include <worldpos_vertex>\n}', fragmentShader: 'void main() {\n#include <color_fragment>\n#include <emissivemap_fragment>\n}' }; m.onBeforeCompile(sh);
  assert.match(sh.vertexShader, /vPoolW = \( modelMatrix \* vec4\( transformed, 1\.0 \) \)\.xyz/); assert.match(sh.fragmentShader, /poolCaustic\( vPoolW\.xz \)/); assert.match(sh.fragmentShader, /uDeep/); assert.ok(sh.uniforms.uCaus && sh.uniforms.uWY && sh.uniforms.uT); assert.match(src, /16\.0/, '코스틱 16프레임 순환'); assert.match(src, /T\.positionWorld/, 'WebGPU 는 TSL 노드');
  assert.equal(m.customProgramCacheKey(), a.waterShade(new THREE.MeshStandardMaterial()).customProgramCacheKey(), '셰이더는 하나만 짓는다'); assert.ok(a.U.deep.value.g < .4 && a.U.deep.value.b < .4); const b = a.WU.uBody.value; assert.ok(b.r + b.g + b.b < .05, '수면 몸통색은 거의 검다');
});
test('수면 비용: 조명 반복문 없는 셰이더 · 물결 법선 한 장 두 번 · 반사 한 번 · 코스틱 두 번', () => {
  const w = make().water.material, fs = w.fragmentShader; assert.ok(w.isShaderMaterial && !w.lights && w.fog); assert.equal((fs.match(/texture2D\( uN,/g) || []).length, 2); assert.equal((fs.match(/texture2D\(|textureLod\(/g) || []).length, 3); assert.doesNotMatch(fs + w.vertexShader, /\bfor\s*\(|\bwhile\s*\(|NUM_.*LIGHTS/);
  const g = src.slice(src.indexOf('vec3 poolCaustic('), src.indexOf('}`;', src.indexOf('vec3 poolCaustic('))); assert.equal((g.match(/poolCausS\(/g) || []).length, 2);
});
test('수위: 가득 → 빠짐에 따라 수면이 내려가고 옅어지며, 레인 줄은 물에 뜨다가 바닥에 내려앉는다 · 빠진 물 높이도 바닥보다 높다', () => {
  const a = make(5), low = () => { const p = a.rope.geometry.attributes.position; let m = 9; for (let i = 0; i < p.count; i++) m = Math.min(m, p.getY(i)); return m; }; a.tick(.1, { level: BASIN.full, near: true }); const op = a.water.material.opacity, r0 = low(); assert.equal(a.U.wy.value, 5 + BASIN.full); assert.equal(a.water.position.y, BASIN.full);
  a.tick(.1, { level: BASIN.empty, near: true }); assert.ok(a.water.material.opacity < op); assert.equal(a.water.position.y, BASIN.empty); assert.ok(low() < r0 - .7 && low() >= Math.min(BASIN.yN, BASIN.yS), String(low())); assert.ok(BASIN.full < Y && BASIN.full > BASIN.yS && BASIN.empty < BASIN.yN && BASIN.empty > 0, '빠지면 수면이 바닥 타일 아래로 사라진다');
  assert.ok(Math.abs(a.botAt(BASIN.z1) - BASIN.yN) < 1e-9 && Math.abs(a.botAt(BASIN.z2) - BASIN.yS) < 1e-9); const q = new THREE.PerspectiveCamera(); a.tick(.5, { level: BASIN.full, flash: 45, camera: q, near: true }); assert.equal(a.WU.uFl.value, 1); const t = a.U.t.value; a.tick(.5, { near: false }); assert.equal(a.root.visible, false); assert.equal(a.U.t.value, t, '멀면 셈도 멈춘다');
  assert.ok(poolNear(SITE.cx, SITE.cz) && !poolNear(0, 60) && !poolNear(SITE.cx + SITE.W / 2 + 6, SITE.cz, 5));
});
// 배수 퍼즐: game.js 11절을 가짜 게임에서 실제로 돌린다
function puzzle() {
  const cut = (a, b) => { const i = game.indexOf(a), j = game.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return game.slice(i, j); }, line = a => { const i = game.indexOf(a); assert.ok(i >= 0, a); return game.slice(i, game.indexOf('\n', i)); };
  const scene = new THREE.Scene(), FAC = new THREE.Group(); FAC.name = 'FAC_pool'; scene.add(FAC); for (const n of ['MOSA', 'LINEB', 'W01']) { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.name = 'pool_in_' + n; FAC.add(m); }
  const col = boxes(poolCols2()).map(({ water, ...c }) => ({ ...c, x1: c.x1 + SITE.cx, x2: c.x2 + SITE.cx, z1: c.z1 + SITE.cz, z2: c.z2 + SITE.cz })), F0 = { y0: 0, col, walls: col.filter(c => c.h == null), doorWalls: [] }, key = { kind: 'key', idx: 4, floor: 6, pos: new THREE.Vector3(), mesh: new THREE.Group(), baseY: 0 }, log = [];
  const env = { THREE, POOLP, mergeGeometries, installPoolWater, poolNear, scene, floors: [F0], world: { items: [key], props: [] }, FL: {}, P: { x: SITE.cx + 8, z: SITE.cz, floor: 0, jy: Y, yaw: 0 }, PLG: new THREE.Group(), ENGINE: {}, camera: new THREE.PerspectiveCamera(), flash: { intensity: 10 }, window: {}, state: 'playing', qCur: 'high', IGPU: false, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), at: () => new Proxy({}, { get: (_, k) => () => log.push(k) }), fx: { emit: () => log.push('fx') }, feet: [], footM: new THREE.MeshBasicMaterial(), MG: {}, sfx: {}, giveItem() {}, pk: a => a[0], runMini: () => Promise.resolve(), say() {} };
  const drain = cut("  const it = world.items.find(i => i.kind === 'key' && i.idx === 4);", '\n}'), body = [line('const plAt = '), line('const plSeat = '), '{' + drain + '\n}', cut('const PL = { water: null', '// 홀 살펴보기 두 가지'), 'return { PL, installPoolPuzzle, poolShade, poolGate, poolRestore, poolStep, poolTick };'].join('\n');
  return { ...new Function(...Object.keys(env), body)(...Object.values(env)), ...env, F0, FAC, key, log, drain: env.world.props.find(p => p.kind === 'drain') };
}
test('배수: 물이 찬 동안 막는 상자가 남고 8초쯤에 걸쳐 빠진 뒤에야 열린다 — 배수구 조사 자리가 데크에서 수조 바닥으로 내려간다', async () => {
  const g = puzzle(), n = g.F0.col.length; g.installPoolPuzzle(); await new Promise(r => setTimeout(r, 5)); assert.equal(g.F0.col.length, n, '건물의 물 상자를 찾아 쓴다'); assert.ok(!g.F0.walls.includes(g.PL.box), '물이 시야를 막지 않는다'); assert.equal(g.PL.box.off, false); assert.equal(g.PL.level, BASIN.full);
  assert.ok(g.key.locked && g.key.floor === 0 && g.key.pos.y < .3); const [kx, kz] = POOLP.siteAt(POOLP.ANCHORS.key), deck = POOLP.siteAt(POOLP.ANCHORS.drainDeck), bot = POOLP.siteAt(POOLP.ANCHORS.drain); assert.deepEqual([g.key.pos.x, g.key.pos.z], [kx, kz]); assert.deepEqual([g.drain.z, g.drain.y], [deck[1], Y]); assert.equal(g.drain.uid, 'drain::6:-415:461');
  g.FL.poolDrained = true; let t = 0; while (!g.PL.box.off && t < 30) { g.poolTick(.05); t += .05; if (t > 3.9 && t < 4) assert.equal(g.PL.box.off, false, '빠지는 중에는 아직 막는다'); } assert.ok(t > 6 && t < 9.5, t.toFixed(2)); assert.deepEqual([g.drain.x, g.drain.z], bot); assert.ok(g.drain.y < .2);
});
test('저장: 배수를 마친 저장은 처음부터 빠져 있고, 새 게임은 다시 가득 찬다', () => {
  const g = puzzle(); g.installPoolPuzzle(); g.FL.poolDrained = true; g.poolRestore(); assert.equal(g.PL.level, BASIN.empty); assert.equal(g.PL.box.off, true); g.FL.poolDrained = false; g.poolRestore(); assert.equal(g.PL.level, BASIN.full); assert.equal(g.PL.box.off, false); assert.equal(g.drain.y, Y);
});
test('물빛은 수조 타일에만 붙고, 멀어지거나 다른 층이면 물을 끈다 · 수조 바닥은 첨벙, 옆방에는 젖은 발자국', async () => {
  const g = puzzle(); g.installPoolPuzzle(); await new Promise(r => setTimeout(r, 5)); const M = n => g.FAC.children.find(m => m.name === 'pool_in_' + n).material; assert.ok(g.PL.shaded); assert.equal(M('MOSA').customProgramCacheKey(), 'poolWater2'); assert.equal(M('LINEB').customProgramCacheKey(), 'poolWater2'); assert.notEqual(M('W01').customProgramCacheKey(), 'poolWater2');
  g.poolTick(.1); assert.ok(g.PL.water.root.visible); g.P.floor = 4; g.poolTick(.1); assert.equal(g.PL.water.root.visible, false); g.P.floor = 0; g.FL.poolDrained = true; g.poolRestore(); g.P.x = SITE.cx + 1.8; g.P.z = SITE.cz - 12; g.P.jy = .06; assert.equal(g.poolStep(), 'puddle'); g.P.z = SITE.cz + 15; g.P.jy = Y; let k = 0; while (g.poolStep() === 'wet' && k < 40) k++; assert.equal(k, 18); assert.equal(g.feet.length, 18); g.P.x = 0; assert.equal(g.poolStep(), null);
});
test('이어 붙이기: 게임이 새 물 모듈만 쓰고, 옛 수영장 꾸밈 · 옛 좌표는 남지 않는다', () => {
  assert.match(game, /import \{ installPoolWater, poolNear \} from '\.\/poolWater\.js\?v=\d+'/); assert.doesNotMatch(game + world + fac, /poolRemodel|poolMachineryPatch/); assert.doesNotMatch(fd2, /function pool\(F\)/); assert.match(game, /if \(P\.floor === 0 \|\| PL\.near\) poolTick\(dt\);/); assert.match(game, /try \{ installPoolPuzzle\(\); \}/);
  for (const s of ["id: 'poolValve'", "quest: 'poolValveKey'", "id: 'poolSauna'", "kind: 'footprints', floor: 0", "kind: 'drain', floor: 0"]) assert.ok(game.includes(s), s); assert.match(world, /addKey\('pool', 4,/); assert.match(world, /addNote\('n10',/);
});
