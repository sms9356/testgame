import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { CAFE09_PARTS, CAFE09_URL, ATLAS, STOOLS, DISHES, FLOOR_TILE_M, WAIN_TILE_M, AO_MODELS, FLOOR_AO_RECT } from '../cafeModels.js';

// 급식실 리모델 (12차 · 참고 시안): Blender headless GLB 한 벌 + 아틀라스 · 모델 × 재질 InstancedMesh · 같은 방 크기 · 고리(쪽지 · 녹음기 · 구급상자 · 배터리 · 사물함 · 냉동고 미션) 그대로
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [cm, world, fd2, doc, fonts, game] = await Promise.all(['cafeModels.js', 'world.js', 'facilityDetail2.js', 'docs/TEXTURE_SOURCES.md', 'vendor/fonts/fonts.css', 'game.js'].map(rd));
const cafe = world.slice(world.indexOf('  function buildCafeteria() {'), world.indexOf('/* ---------- 별관 방 가구 ---------- */'));

test('cafe09.glb: 모델 12종 · 재질 이름 순서가 CAFE09_PARTS 와 같다 · 이미지 없음 · 원점 0 · 작다 · 삼각형 예산', async () => {
  const b = await readFile(new URL('../' + CAFE09_URL, import.meta.url)); assert.ok(b.length < 3_500_000, 'glb ' + b.length);   // 베벨 · UV2 포함
  assert.equal(b.toString('ascii', 0, 4), 'glTF'); const n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n));
  assert.ok(!j.images && !j.textures, '텍스처는 게임 쪽 (캔버스 아틀라스 · assets/tex) — GLB 에 넣지 않는다');
  const mats = j.materials.map(m => m.name), nodes = Object.fromEntries(j.nodes.filter(d => d.mesh != null).map(d => [d.name, j.meshes[d.mesh].primitives]));
  assert.deepEqual(Object.keys(nodes).sort(), Object.keys(CAFE09_PARTS).sort());
  let all = 0;
  for (const [k, prims] of Object.entries(nodes)) {
    assert.deepEqual(prims.map(p => mats[p.material]), CAFE09_PARTS[k], k);
    for (const p of prims) assert.ok(p.attributes.TEXCOORD_0 != null && p.attributes.NORMAL != null, k + ' UV · 노멀');
    if (AO_MODELS.includes(k)) for (const p of prims) assert.ok(p.attributes.TEXCOORD_1 != null, k + ' UV2 (AO)');
    const tri = prims.reduce((a, p) => a + j.accessors[p.indices].count / 3, 0); all += tri;
    assert.ok(tri < 20000, `${k} 삼각형 ${tri}`);   // 베벨(2단) + 가중 노멀 — GTX 1650 기준 예산
  }
  assert.ok(all < 60000, '모델 한 벌 삼각형 ' + all);
  for (const d of j.nodes) assert.ok(!d.translation || d.translation.every(v => Math.abs(v) < 1e-6), '모델 원점 = 놓는 자리 ' + d.name);
  const calls = Object.values(CAFE09_PARTS).reduce((a, v) => a + v.length, 0); assert.ok(calls <= 28, '그리기 호출 예산 ' + calls);
});

test('텍스처: 바닥 데코타일 · 징두리 유약 타일 webp (작다) · 출처는 docs 6차 (CC0 · 자체 제작)', async () => {
  for (const n of ['cafe_floor_map', 'cafe_floor_normal', 'cafe_floor_rough', 'cafe_floor_ao_map', 'cafe_wain_map', 'cafe_wain_normal', 'cafe_steel_map', 'cafe_steel_normal', 'cafe_steel_rough', 'cafe_paint_normal', 'cafe_paint_rough', ...AO_MODELS.map(m => 'cafe09_ao_' + m + '_map')]) { const s = await stat(new URL(`../assets/tex/${n}.webp`, import.meta.url)); assert.ok(s.size > 400 && s.size < 300_000, `${n} ${s.size}`); }
  const sec = doc.slice(doc.indexOf('## 6차'));
  assert.match(sec, /floor_tiles_06[^\n]*polyhaven\.com\/a\/floor_tiles_06[^\n]*CC0/);
  assert.match(sec, /cafe_wain[^\n]*자체 제작/);
  assert.match(sec, /cafe_steel[^\n]*ambientcg\.com\/a\/Metal009[^\n]*CC0/); assert.match(sec, /cafe_paint[^\n]*ambientcg\.com\/a\/Metal012[^\n]*CC0/); assert.match(sec, /cafe09_ao_[^\n]*Blender/);
  for (const m of Object.keys(CAFE09_PARTS)) assert.ok(sec.includes(m), m);
  assert.ok(FLOOR_TILE_M > 1 && FLOOR_TILE_M < 2.5 && WAIN_TILE_M > .5 && WAIN_TILE_M < 1.2);
});

test('글자: OFL 글꼴(vendor/fonts)만 · 상표 없음 · 오늘의 급식 6가지', () => {
  for (const f of cm.match(/'(Noto Sans KR|Nanum [A-Za-z ]+)'/g)) assert.ok(fonts.includes(`font-family: ${f}`), f);
  assert.doesNotMatch(cm, /Malgun|맑은 고딕|Gulim|Dotum|Batang/);
  assert.doesNotMatch(cm + cafe, /코카|펩시|칠성|롯데|농심|오뚜기|해태|빙그레|삼성|Coca|Pepsi|Lotte|Samsung/i);
  assert.deepEqual(DISHES, ['쌀밥', '제육볶음', '미역국', '계란말이', '김치', '샐러드']);
  assert.match(cm, /'오늘의 급식'/); assert.match(cm, /'건강한 식습관'/); assert.match(cm, /'맛있는 식사, 건강한 우리'/);
  assert.equal(ATLAS.length <= 64, true); for (const k of ['rice', 'jeyuk', 'soup', 'egg', 'kimchi', 'salad', 'orange', 'clock', 'screen']) assert.ok(ATLAS.includes(k), k);
});

test('고리 그대로: 쪽지 n13 · 녹음기 · 구급상자 · 배터리 · 사물함 · 스위치 · 출입문 · 조리 미션 자리 · 앉을 자리', () => {
  for (const s of [`addMedkit(x1 - t - .3, .87, 18.35)`, `addNote('n13', -41.9, .74, 16.75)`, `tapeRecorder('ts_cook', -41.2, .74, 16.8, .4)`, `addBattery(-34.9, .74, 18.65)`,
    `lockers.push({ floor: 7, x: -47.2, z: 20.6, y: 140, dir: { x: 0, z: -1 } })`, `lightSwitch(-40.6, z1 - t - .02, Math.PI, 'cafe', '급식실')`,
    `doors.push({ floor: 7, x: -39, z: 21.2, r: 1.8, label: '급식실 나가기', to: { floor: 0, x: -39, z: 26.6, yaw: Math.PI } })`,
    `add(mMetal, 3, .9, 1, -45, 0, 10, { col: true }); add(mMetal, 2.4, .9, 1, -41, 0, 10, { col: true });`, `exitDoors(-40.5, -37.5, z1 - t, z1, true, 3.05)`,
    `const TX = [-45.4, -41.9, -38.4, -34.9], TZ = [14.85, 16.75, 18.65];`, `cafeKitchenX(F, { x0, x1, z0, zX, z1, H, t, kz, mSS, mSSd });`]) assert.ok(cafe.includes(s), s);
  assert.match(cafe, /const F = areaFloor\(7, 140\), x0 = -48, x1 = -30, z0 = 8, zX = 4\.6, z1 = 22, H = 4\.5, t = \.3;/);   // 방 크기 그대로
  assert.match(cafe, /setSeats\('world:cafe', cafeSeats\.map\(c => \(\{ x: c\.x, y: STOOLS\.y, z: c\.z, wy: F\.y0 \+ \.47, floor: 7, yaw: c\.sd > 0 \? 0 : Math\.PI, kind: 'cafeChair'/);
  // 식탁 상판 높이 .74 · 충돌 1.8 × .75 그대로, 의자 6 (프레임 고정 · 상판 밖)
  assert.match(cafe, /col\(cx - \.9, cx \+ \.9, cz - \.375, cz \+ \.375, false, \.74\)/);
  assert.deepEqual(STOOLS.dx, [-.58, 0, .58]); assert.ok(STOOLS.dz > .375 + .15 && STOOLS.dz < .7 && Math.abs(STOOLS.y - .47) < .02);
});

// 새 물건 자리 · 충돌 (world.js 문자열 그대로 확인 → 사각형끼리 · 고리 · 문 · 통로 검사)
const R = {
  serve: [-41.4, -34.2, 12.4, 13.3], trays: [-42.47, -41.53, 12.45, 12.99], cartA: [-31.62, -31.02, 12.59, 13.31], cartB: [-31.62, -31.02, 13.49, 14.21],
  bins: [-30.8, -30.3, 14.8, 16.2], vend: [-34.05, -32.0, 20.94, 21.7], plantW: [-44.23, -43.77, 21.13, 21.59], plantE: [-31.59, -31.13, 21.09, 21.55],
};
test('새 물건: world.js 자리 · 충돌이 표와 같다', () => {
  for (const s of [`cafeInstances(F.interior, 'serve_line', [[-37.8, 0, kz + .55, 0]]); col(-41.4, -34.2, kz + .1, kz + 1.0, false, .9);`,
    `cafeInstances(F.interior, 'tray_stack', [[-42.0, 0, 12.72, 0]]); col(-42.47, -41.53, 12.45, 12.99, false, .9);`,
    `cafeInstances(F.interior, 'tray_cart', [[-31.32, 0, 12.95, Math.PI], [-31.32, 0, 13.85, Math.PI]]); [12.95, 13.85].forEach(z => col(-31.62, -31.02, z - .36, z + .36, false, 1.0));`,
    `cafeInstances(F.interior, 'bin_set', [[x1 - t - .26, 0, 15.5, -Math.PI / 2]]); col(x1 - t - .5, x1 - t, 14.8, 16.2, false, .82);`,
    `cafeInstances(F.interior, 'vending', [[-33.55, 0, 21.3, Math.PI], [-32.5, 0, 21.3, Math.PI]]); col(-34.05, -32.0, 20.94, z1 - t);`,
    `cafeInstances(F.interior, 'plant', [[-44.0, 0, 21.36, 0], [-31.36, 0, 21.32, 1.3]]);`, `cafeInstances(F.interior, 'cafe_table', TX.flatMap(x => TZ.map(z => [x, 0, z, 0])));`,
    `cafeInstances(F.interior, 'tv', [[px, 2.75, pz + .32, 0]])`, `cafeInstances(F.interior, 'clock', [[-43.2, 3.05, kz + .1, 0]])`]) assert.ok(cafe.includes(s), s);
});
test('새 물건끼리 · 고리 · 출입문 · 통로가 겹치지 않는다', () => {
  const ov = (a, b, m = 0) => a[0] < b[1] - m && b[0] < a[1] - m && a[2] < b[3] - m && b[2] < a[3] - m;
  const keys = Object.keys(R);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) assert.ok(!ov(R[keys[i]], R[keys[j]]), keys[i] + ' × ' + keys[j]);
  const walls = [[-48, -47.7, 4.6, 22], [-30.3, -30, 4.6, 22], [-48, -30, 21.7, 22], [-47.7, -30.3, 12.2, 12.4]];   // 방 안쪽 · 가벽(kz ± .1)
  for (const k of keys) for (const w of walls) assert.ok(!ov(R[k], w, .005), k + ' 벽 속');
  const hooks = { medkit: [-30.6, 18.35], crates: [-30.62, 21.05], gacha: [-34.6, 21.1], lockerA: [-47.2, 21.2], lockerB: [-46.54, 21.2], note: [-41.9, 16.75], battery: [-34.9, 18.65], hydrant: [-42.6, 21.6], elec: [-41.05, 20.98], ext: [-36.9, 21.45], menuBoard: [-36.3, 21.15], mop: [-30.85, 19.55] };
  for (const k of keys) for (const [h, [x, z]] of Object.entries(hooks)) assert.ok(!ov(R[k], [x - .26, x + .26, z - .26, z + .26]), k + ' × ' + h);
  const door = [-40.5, -37.5, 19.9, 21.7]; for (const k of keys) assert.ok(!ov(R[k], door), k + ' 출입문 앞');
  // 식탁 줄 (상판 + 의자) 과도 안 겹친다
  const TX = [-45.4, -41.9, -38.4, -34.9], TZ = [14.85, 16.75, 18.65];
  for (const x of TX) for (const z of TZ) for (const k of keys) assert.ok(!ov(R[k], [x - .9, x + .9, z - STOOLS.dz - .17, z + STOOLS.dz + .17]), k + ' × 식탁 ' + x + ',' + z);
});

test('조명: 새 광원 없음 · 9등 그대로 (매입 형광등 격자는 등마다 발광판 InstancedMesh 하나 = 스위치 · 전원이 그대로 끈다) · 그림자 없음', () => {
  assert.doesNotMatch(cm, /PointLight|SpotLight|DirectionalLight|RectAreaLight|castShadow = true/);
  assert.doesNotMatch(cafe, /new THREE\.(PointLight|SpotLight|DirectionalLight)/);
  assert.match(cafe, /\[-44, -39, -34\]\.forEach\(x => \[10, 15, 20\]\.forEach\(z => areaLamp\(x, z, H - \.6, 'cafe', 'troffer'\)\)\)/);
  const tro = world.slice(world.indexOf(`if (style === 'troffer')`), world.indexOf(`if (style === 'highbay')`));
  assert.match(tro, /dyn\(new THREE\.InstancedMesh\(TROF_PANEL, m, 4\)\)/); assert.match(tro, /cur\.lamps\.push\(\{ x, y: cur\.y0 \+ y - \.4, z, kind, mat: m, mesh: im, room \}\); return;/);
  assert.ok(tro.indexOf('cur.lamps.push') === tro.lastIndexOf('cur.lamps.push'), '등 하나에 lamps 하나');
});

test('사실감: 베벨 모델 · PBR (거칠기 · 노멀 · AO) · 광택 바닥 반사 · 바닥 접지 그림자 · 상판은 정적 메시', () => {
  assert.match(cm, /m\.aoMap = ao; m\.aoMapIntensity = 1;/); assert.match(cm, /ao\.channel = 1/);
  assert.match(cm, /roughnessMap: cafeTex\('cafe_floor', 'rough'\)/); assert.match(cm, /envMapIntensity: 1\.4/);
  assert.match(cm, /blendSrc: THREE\.DstColorFactor, blendDst: THREE\.ZeroFactor/);   // 곱하기 판
  assert.deepEqual(FLOOR_AO_RECT, [-47.7, -30.3, 12.4, 21.7]);
  assert.match(cafe, /F\.interior\.add\(cafeFloorAO\(\.017\)\)/); assert.match(cafe, /F\.interior\.add\(cafeTableTops\(TX\.flatMap/);
  assert.match(cm, /new THREE\.BoxGeometry\(1\.776, \.03, \.73\); g\.translate\(x, \.725, z\)/);   // 윗면 .74 = 조사 물건 높이
  assert.match(game, /m\.userData\.keepGloss \|\|/);
  assert.match(world, /cafeInstances\(F\.interior, 'kettle', \[-40\.0, -38\.55, -37\.1\]\.map\(x => \[x, 0, KZ, 0\]\)\)/);
  assert.match(world, /col\(x - \.66, x \+ \.66, KZ - \.48, KZ \+ \.48, false, 1\.14\)/);   // 국솥 충돌 그대로
  assert.match(cafe, /cafeInstances\(F\.interior, 'hood', \[\[-41, 2\.7, 10, 0\]\]\)/);
});

test('바닥 · 기둥 · 게시물: 식당 바닥 타일 (가벽 남쪽) · 기둥 파랑/흰 징두리 · 남벽 동쪽 포스터는 가벽으로', () => {
  assert.match(cafe, /F\.interior\.add\(cafeFloorMesh\(x0 \+ t, x1 - t, z0 \+ 4\.4, z1 - t, \.015\)\)/);
  assert.match(cm, /m\.userData\.facDone = true; return m;/);   // facilityRebuild 의 F01 재질로 덮이지 않는다
  assert.match(cafe, /cafeWainMat\(0x2c5aa8\)/);
  assert.match(fd2, /'급식 예절'[^\n]*-33\.2, 1\.75, 12\.42, 0\)/); assert.doesNotMatch(fd2, /-34\.0, 1\.75, 21\.68/);
  assert.doesNotMatch(cafe, /\[-45, -34\]\.forEach\(x => plane\(F\.interior, mWin/);   // 자판기 뒤 창 없앰
});
