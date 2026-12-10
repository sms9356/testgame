// 수영장 리모델 (2008 · 밤 · 물 가득): 예산(삼각형 · 드로콜) · GLB 구성 · 굽기 · 셰이더(WebGL/WebGPU) · 충돌 · 상호작용 보존
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { installPoolRemodel, poolCullVisible, POOL_GROUPS, POOL_BUDGET, BASIN, HALL, WATER_STATE, POOL_DIR } from '../poolRemodel.js';

const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [world, game, fd2, src, tex, build] = await Promise.all(['world.js', 'game.js', 'facilityDetail2.js', 'poolRemodel.js', 'tools/pool/mk_pool_tex.py', 'tools/pool/build_pool.py'].map(rd));
const glbBuf = await readFile(new URL('../' + POOL_DIR + 'pool.glb', import.meta.url));
const glbJson = (() => { const len = glbBuf.readUInt32LE(12); return JSON.parse(glbBuf.subarray(20, 20 + len).toString('utf8')); })();
const poolW = world.slice(world.indexOf('function buildPool()'), world.indexOf("buildFloor(4, { y0: -30"));

test('예산: GLB 삼각형 ≤ 40k · 프리미티브(= 재질 묶음) 10 · 수면 · 빛무리 · 안개 더해 드로콜 ≤ 25', () => {
  let tris = 0, prims = 0;
  for (const m of glbJson.meshes) for (const p of m.primitives) { prims++; tris += glbJson.accessors[p.indices].count / 3; }
  assert.ok(tris <= POOL_BUDGET.tris, 'tris ' + tris);
  assert.ok(tris > 12000, '너무 적으면 디테일이 빠진 것: ' + tris);
  assert.equal(prims, POOL_GROUPS.length, '묶음마다 프리미티브 하나 (재질별로 합침)');
  assert.ok(prims + 3 <= POOL_BUDGET.draws);
  assert.deepEqual(glbJson.meshes.map(m => m.name).sort(), [...POOL_GROUPS].sort());
});

test('둘째 UV: 데크 · 수조 · 벽 타일만 TEXCOORD_1 (AO · 조명맵 공용 아틀라스) · 정점색은 소품 묶음', () => {
  for (const m of glbJson.meshes) {
    const a = m.primitives[0].attributes;
    assert.equal('TEXCOORD_1' in a, ['deck', 'basin', 'wain'].includes(m.name), m.name);
    assert.ok('TEXCOORD_0' in a && 'NORMAL' in a, m.name);
  }
  assert.ok('COLOR_0' in glbJson.meshes.find(m => m.name === 'paint').primitives[0].attributes);
});

test('텍스처 · 굽기 결과가 모두 있다 (조명맵 배율 > 0)', async () => {
  for (const n of ['deck', 'deck_n', 'deck_r', 'basin', 'basin_n', 'basin_r', 'wain', 'wain_n', 'wain_r', 'grime', 'grime_n', 'decal', 'sign', 'cut', 'caustic', 'water_n', 'ao', 'lm', 'env'])
    await access(new URL('../' + POOL_DIR + 'pool_' + n + '.webp', import.meta.url));
  const j = JSON.parse(await rd(POOL_DIR + 'pool_bake.json')); assert.ok(j.lmScale > 0);
  for (const n of [...src.matchAll(/tex\('(pool_[a-z_]+)'/g)].map(m => m[1])) await access(new URL('../' + POOL_DIR + n + '.webp', import.meta.url));
});

test('설치: 재질 묶음마다 재질 하나 · 수조/데칼은 코스틱 + 수심 색 (WebGL onBeforeCompile) · 조명맵/AO 는 둘째 UV', async () => {
  const R = new THREE.Group(), floaters = [];
  const api = installPoolRemodel({ R, floorY: 100, floaters });
  for (const g of POOL_GROUPS) assert.ok(api.mats[g], g);
  for (const g of ['deck', 'basin', 'wain']) { assert.equal(api.mats[g].aoMap.channel, 1); assert.equal(api.mats[g].lightMap.channel, 1); }
  for (const g of ['basin', 'decal']) {
    const m = api.mats[g], sh = { uniforms: {}, vertexShader: 'void main() {\n#include <worldpos_vertex>\n}', fragmentShader: 'void main() {\n#include <color_fragment>\n#include <emissivemap_fragment>\n}' };
    m.onBeforeCompile(sh);
    assert.match(sh.vertexShader, /vPoolW = \( modelMatrix \* vec4\( transformed, 1\.0 \) \)\.xyz/);
    assert.match(sh.fragmentShader, /poolCaustic\( vPoolW\.xz \)/); assert.match(sh.fragmentShader, /uDeep/);
    assert.ok(sh.uniforms.uCaus && sh.uniforms.uWY && sh.uniforms.uT);
  }
  assert.match(src, /16\.0/, '코스틱 16프레임 순환'); assert.match(src, /T\.positionWorld/, 'WebGPU 는 TSL 노드');
  // 수위: 가득 → 빠짐 (게임 PL.full −.16 · PL.low −1.31)
  api.tick(.1, { waterY: -.16 }); const op = api.water.material.opacity; assert.equal(api.U.wy.value, 100 - .16);
  api.tick(.1, { waterY: -1.31 }); assert.ok(api.water.material.opacity < op); assert.equal(api.water.position.y, -1.31);
  // GLB 를 붙이면 레인 줄이 게임의 부표 목록(수위를 따라 뜬다)에 들어간다
  const gltf = await new Promise((ok, no) => new GLTFLoader().parse(glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength), '', ok, no));
  api.adopt(gltf);
  assert.ok(floaters.includes(api.meshes.rope)); assert.equal(api.meshes.basin.material, api.mats.basin);
  assert.ok(Object.values(api.meshes).every(m => !m.castShadow && m.userData.dynamic), '그림자 드리우지 않음 · bakeStatic 이 다시 묶지 않음');
});

test('물 상태 결정: 가득 찬 고요한 물 · 물을 빼도 수조 바닥(−1.4 ~ −1.6)보다 수위(−1.31)가 높다 · 배수구 열쇠(−1.55)는 바닥 위', () => {
  assert.equal(WATER_STATE, 'full');
  assert.ok(BASIN.yS < -1.31 && BASIN.yN < -1.31);
  const fy = BASIN.yS + (BASIN.yN - BASIN.yS) * (44.85 - BASIN.z0) / (BASIN.z1 - BASIN.z0); assert.ok(-1.55 > fy && -1.58 > fy, '철망 −1.58 · 열쇠 −1.55 가 바닥 ' + fy.toFixed(3) + ' 위');
  assert.match(game, /PL\.full = -\.16; PL\.low = WL - \.01/);
  assert.match(game, /PL\.bars = \[\[bx0 - \.15/);
});

test('충돌 · 상호작용 보존 (world.js · game.js)', () => {
  for (const s of ['col(x - .28, x + .28, bz1, bz1 + .52)', 'col(x0, x0 + 2.55, 37.4, 46.6)', 'col(-36.2, -35.4, 43.6, 44.4)', "addKey('pool', 4, -35.8, 1.68, 44)", "addNote('n10', -35.2, .47, 40.0)",
    "tapeRecorder('tape4'", "kind: 'bleacher'", "label: '수영장 나가기'", "label: '사다리 내려가기 (지하 펌프실)'", 'exitDoors(37, 39, x1 - t, x1, false)'])
    assert.ok(poolW.includes(s), s);
  for (const s of ["grate.position.set(-41.5, -1.58, 44.85)", "kind: 'drain', floor: 6", "kind: 'footprints', floor: 6", "id: 'poolValve'", "quest: 'poolValveKey'", 'sfx.lap'])
    assert.ok(game.includes(s), s);
  assert.match(game, /import \{ installPoolRemodel \} from '\.\/poolRemodel\.js\?v=\d+'/);
});

test('예전 홀 모양(수조 상자 · 레인 · 출발대 · 사다리 · 깃발 · 관람석 · 감시대 · 전광판 · 창 · 표지)은 지우고 옆방은 그대로', () => {
  assert.doesNotMatch(poolW, /flat\(F\.interior, mPool, bx0, bx1, bz0, bz1/);
  assert.doesNotMatch(poolW, /T\.makeNumber\(k \+ 1\)/);
  assert.doesNotMatch(poolW, /win3D\(F\.interior, 3\.0, 2\.4, x0 \+ t/);
  assert.doesNotMatch(poolW, /add\(mStep, 2\.2 - k \* \.7/);
  assert.match(poolW, /win3D\(F\.interior, 2\.4, 1\.4, x, 4\.9, z1 - t - \.02/, '기계실 북벽 창은 남긴다');
  assert.match(poolW, /restroomWC\(x1 - t, z0 \+ t/); assert.match(poolW, /신설 확장 구역 2: 수질관리실/);
  assert.doesNotMatch(fd2, /'1\.6m'/, '수심 표시는 리모델 아틀라스 (1.2m · 1.4m)');
  assert.doesNotMatch(game, /PL\.glows|PL\.mist/, '스프라이트 빛무리 19개 → 메시 2개');
});

test('표지판: OFL 글꼴 (vendor/fonts) · 수심 1.2m · 다이빙 금지 · 보존한 문구', () => {
  assert.match(tex, /from ofl import MF/); assert.doesNotMatch(tex, /malgun|gulim|batang|\.ttf'/i);
  for (const s of ["'1.2m'", "'1.4m'", "'다이빙'", "'수영장 안전수칙'", "'깊은 곳 위험   뛰지 마시오'", "'안전한 수영  우리의 약속입니다'", "'--:--.--' if k == 4"]) assert.ok(tex.includes(s), s);
  assert.match(build, /bake\(type='AO'|run\('AO'/); assert.match(build, /'DIFFUSE'/); assert.match(build, /BEVEL/);
});

test('실내 컬링: 홀 안이면 그리고 · 옆방에선 개구부가 시야에 들 때만', () => {
  assert.equal(poolCullVisible({ x: -42, z: 40 }, () => false), true);
  assert.equal(poolCullVisible({ x: -46, z: 25 }, () => false), false);
  assert.equal(poolCullVisible({ x: -46, z: 25 }, () => true), true);
  assert.equal(poolCullVisible({ x: -40, z: 55 }, () => false), false);
  assert.ok(HALL.x0 < BASIN.x0 && HALL.x1 > BASIN.x1 && HALL.z0 < BASIN.z0 && HALL.z1 > BASIN.z1);
});

test('수면 픽셀 비용: 조명 반복문 없는 셰이더 · 물결 법선 1장 2번 · 코스틱 2번 · 128² 프레임', async () => {
  const api = installPoolRemodel({ R: new THREE.Group(), floorY: 100, floaters: [] }), wm = api.water.material;
  assert.ok(wm.isShaderMaterial && !wm.lights && wm.fog, 'WebGL 수면 = ShaderMaterial (lights 끔 · 안개 켬)');
  assert.equal(wm.uniforms.uN.value, api.WU.uN.value); assert.equal(wm.uniforms.uEnv.value, api.WU.uEnv.value);
  const fs = wm.fragmentShader, nTex = s => (s.match(/texture2D\(|textureLod\(/g) || []).length;
  assert.equal((fs.match(/texture2D\( uN,/g) || []).length, 2, '물결 법선: 텍스처 하나 · 오프셋 둘');
  assert.equal(nTex(fs), 3, '법선 2 + 반사 1');
  assert.doesNotMatch(fs + wm.vertexShader, /\bfor\s*\(|\bwhile\s*\(|NUM_.*LIGHTS/, '반복문 없음');
  const glsl = src.slice(src.indexOf('vec3 poolCaustic('), src.indexOf('}`;', src.indexOf('vec3 poolCaustic(')));
  assert.equal((glsl.match(/poolCausS\(/g) || []).length, 2, '코스틱: 한 겹 두 프레임');
  assert.match(tex, /F, NC = 16, 128/, '코스틱 프레임 128²');
  assert.match(tex, /WN = 256/);
  // 손전등 윤기 · 물결 흐름은 tick 이 유니폼으로
  api.tick(.5, { waterY: -.16, flash: 45, camera: (() => { const c = new THREE.PerspectiveCamera(); c.position.set(-42, 101.6, 40); c.updateMatrixWorld(); return c; })() });
  assert.equal(api.WU.uFl.value, 1); assert.ok(api.WU.uO.value.y > 0);
  assert.match(game, /PL\.remodel\.tick\(dt, \{ waterY: PL\.mesh\.position\.y, camera, flash: flash\.intensity \}\)/);
});

test('어두운 물 · 흐린 수중등: 수조 조명맵 절반 · 수심 색 짙게 · 렌즈 1 미만', () => {
  const api = installPoolRemodel({ R: new THREE.Group(), floorY: 100, floaters: [] }), M = api.mats;
  assert.ok(M.basin.lightMapIntensity < M.deck.lightMapIntensity * .6);
  assert.ok(api.U.deep.value.g < .4 && api.U.deep.value.b < .4);
  assert.ok(M.lens.color.r < 1 && M.lens.color.g < 1);
  const b = api.WU.uBody.value; assert.ok(b.r + b.g + b.b < .05, '수면 몸통색은 거의 검다');
});

test('출발대 뒷면: 남색 띠 · 걸레받이 · 스테인리스 틀 · 손잡이 · 옆/뒤 번호', () => {
  const blk = build.slice(build.indexOf('# 8) 출발대'), build.indexOf('# 9) 배영'));
  assert.match(blk, /뒷 틀/); assert.match(blk, /윗판 뒤 손잡이/); assert.match(blk, /옆 손잡이/);
  assert.equal((blk.match(/rect\('sign'/g) || []).length, 4, '번호판 앞 · 옆 2 · 뒤');
  assert.match(blk, /NAVY, skip=\('-z', '-y'\)/); assert.match(blk, /DARK, skip=\('-z', '-y'\)/);
});
