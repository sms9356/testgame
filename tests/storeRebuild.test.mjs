import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import {
  STORE_COLLIDERS, STORE_ANCHORS, STORE_BOUNDS, STORE_ZONES, STORE_DIR, STORE_LAMPS, POOL_FENCE, ZONE_D, WEST_PARASOL, CANTEEN_COUNTER, CASSETTE_SPOTS, COUNTER_PRIO,
  DOOR, doorLeafBoxes, doorClearance, parseNode, zoneVisible, LOD, flickVal, surfaceAt, installStoreRebuild, BAKE_ZONES, LM_ZONES,
  lodPick, SLOT_LM, AWNING_UV, AWNING_GLOW,
} from '../storeRebuild.js';

// 학우매점 리디자인 (목업 v2 → 게임): 충돌 · 기준점 · 문 여유폭 · 담장 · GLB 예산 · game.js 연결
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [src, game] = await Promise.all(['storeRebuild.js', 'game.js'].map(rd));
const overlap = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.z1 < b.z2 && b.z1 < a.z2;

test('충돌 상자: 모양이 바르다 · 남쪽 테니스장 펜스(POOL_FENCE: 옛 수영장 담 자리)와 겹치지 않는다 · 「매점 앞」 D 구역은 비어 있다', () => {
  assert.deepEqual([POOL_FENCE.x1, POOL_FENCE.x2, POOL_FENCE.z1, POOL_FENCE.z2], [49, 65, 27.94, 28.06]);
  assert.ok(STORE_COLLIDERS.length >= 30, 'n ' + STORE_COLLIDERS.length);
  for (const c of STORE_COLLIDERS) {
    for (const k of ['x1', 'x2', 'z1', 'z2']) assert.ok(Number.isFinite(c[k]), k);
    assert.ok(c.x2 > c.x1 && c.z2 > c.z1, JSON.stringify(c));
    assert.ok(!overlap(c, POOL_FENCE), '담장과 겹침 ' + JSON.stringify(c));
    if (c.door) assert.ok(c.z2 - ZONE_D.z1 < .25, '문짝은 D 구역 가장자리만 ' + JSON.stringify(c));   // 문 칸에 달린 문짝 끝 (0.9 rad 때도 21.93 까지)
    else assert.ok(!overlap(c, ZONE_D), 'D 구역 침범 ' + JSON.stringify(c));
  }
  // 서쪽 파라솔은 목업 자리 (57.3, 23.0) · 담장과 1m 넘게 떨어짐
  const w = STORE_COLLIDERS.find(c => c.k === 'parasolW'); assert.ok(Math.abs((w.x1 + w.x2) / 2 - WEST_PARASOL.x) < .01 && Math.abs((w.z1 + w.z2) / 2 - WEST_PARASOL.z) < .01);
  assert.ok(POOL_FENCE.z1 - w.z2 > 1.2, '담장과 거리');
});

test('출입문: 1.45 rad 에서 문짝 사이 여유폭 ≥ 0.6m (0.9 rad 는 불합격이던 것) · 문짝 충돌 상자 2개', () => {
  assert.equal(DOOR.angle, 1.45);
  assert.ok(doorClearance() >= .6, 'clear ' + doorClearance());
  assert.ok(doorClearance(.9) < .6, '0.9 rad ' + doorClearance(.9));
  const leaves = STORE_COLLIDERS.filter(c => c.door); assert.equal(leaves.length, 2);
  assert.deepEqual(leaves, doorLeafBoxes());
  // 문 칸 (62.7 ~ 64.3) 안 · 실내 쪽에 다른 상자가 길을 막지 않는다: 문 칸 중앙 0.6m 띠를 z 20.0 ~ 23.0 으로 쓸어 본다
  const lane = { x1: 63.2, x2: 63.8, z1: 20.0, z2: 23.0 };
  for (const c of STORE_COLLIDERS) assert.ok(!overlap(c, lane), '출입 통로 막힘 ' + JSON.stringify(c));
});

test('기준점: canteen_counter · 카세트 2자리는 그대로, 조사 지점 6곳 (+ 소리 2곳) 이름이 시나리오팀과 같다', () => {
  assert.deepEqual({ x: CANTEEN_COUNTER.x, z: CANTEEN_COUNTER.z }, { x: 66.7, z: 20.5 });
  assert.deepEqual(CASSETTE_SPOTS, [{ x: 66.4, z: 19.75 }, { x: 67.6, z: 15.6 }]);
  assert.match(game, /\['ts_snack2?', \(\) => \[0, 66\.4, 19\.75\]\]/);
  assert.match(game, /\['ts_snack2?', \(\) => \[0, 67\.6, 15\.6\]\]/);
  for (const k of ['clock', 'ledger', 'steamer', 'fridgeDoor', 'priceDigit', 'staffRadio', 'broth', 'shutter']) {
    const a = STORE_ANCHORS[k]; assert.ok(a, k);
    for (const v of [a.x, a.y, a.z, a.r]) assert.ok(Number.isFinite(v), k);
    assert.ok(a.y >= 0 && a.y < 3.4 && a.r > 0 && a.r <= 2, k);
    assert.ok(a.x > STORE_BOUNDS.x1 - .5 && a.x < STORE_BOUNDS.x2 + .5 && a.z > STORE_BOUNDS.z1 - .5 && a.z < STORE_BOUNDS.z2 + .5, k);
  }
  assert.ok(Object.isFrozen(STORE_ANCHORS));
  // 카세트가 늦게 놓여도 계산대 · 컵라면 바 윗면에
  for (const s of CASSETTE_SPOTS) assert.ok(surfaceAt(s.x, s.z) > .9, JSON.stringify(s));
});

test('E3: 카세트 · 장부 · 온장고가 계산대(A)보다 먼저 — findInteract 점수에 prio 를 더한다', () => {
  assert.ok(COUNTER_PRIO <= -.3);
  assert.match(game, /\+ \(p\.prio \|\| 0\)/);
  // 같은 거리 · 같은 방향일 때: A 는 COUNTER_PRIO 만큼 밀린다 (점수 = f - d*.1 + .1 + prio)
  const score = (d, f, prio = 0) => f - d * .1 + .1 + prio;
  const A = { x: CANTEEN_COUNTER.x, z: CANTEEN_COUNTER.z }, P = { x: 66.2, z: 20.9 };
  for (const k of ['ledger', 'steamer']) { const a = STORE_ANCHORS[k], dA = Math.hypot(A.x - P.x, A.z - P.z), dK = Math.hypot(a.x - P.x, a.z - P.z);
    assert.ok(score(dK, .9) > score(dA, 1, COUNTER_PRIO), k); }
});

test('game.js: 예전 매점 가구 · 껍데기 · 파라솔을 지우고 storeRebuild 로 · 조명 풀은 색 · 거리 · 세기를 등마다', () => {
  assert.doesNotMatch(game, /makeSign\('학 우 매 점'/);
  assert.doesNotMatch(game, /\[56\.8, 66\.8\]\.forEach/);
  assert.doesNotMatch(game, /k: 'canteen_counter'/, '계산대 조사 지점은 storeRebuild 가 만든다');
  assert.match(game, /installStoreRebuild\(\{ O, F0, world/);
  assert.match(game, /STORE\.tick\(dt, P\)/);
  assert.match(game, /if \(l\.color != null\) p\.color\.setHex\(l\.color\)/); assert.match(game, /if \(l\.dist\) p\.distance = l\.dist/); assert.match(game, /lp\?\.gain \?\? 1/);
});

test('조명 (E1): 새 PointLight 없음 · 그림자 없음 · 풀 후보 2개 (냉장고 · 깜빡이는 관 kind flick) · 15m', () => {
  assert.doesNotMatch(src, /new THREE\.(Point|Spot|Rect|Directional)Light/);
  assert.doesNotMatch(src, /castShadow = true/);
  assert.deepEqual(STORE_LAMPS.map(l => [l.id, l.kind]), [['fridge', 'on'], ['tube', 'flick']]);
  assert.equal(LOD.lightSlot, 15);
  for (let t = 0; t < 30; t += .037) { const v = flickVal(t); assert.ok(v >= 0 && v <= 1.01, 't ' + t); }
});

test('LOD (E4): 실내 20m · 작은 소품 10m · 바깥 40m', () => {
  assert.ok(zoneVisible('sales', false, 19, 99) && !zoneVisible('sales', false, 21, 99));
  assert.ok(zoneVisible('counter', true, 9, 99) && !zoneVisible('counter', true, 11, 99));
  assert.ok(zoneVisible('facade', false, 39, 39) && !zoneVisible('facade', false, 41, 41));
  assert.ok(zoneVisible('yard', false, 30, 30) && !zoneVisible('yard', true, 30, 30));
});

test('GLB 5개 + 소품: 노드 = <구역>[_d]__<묶음> · 정점색 · 베벨 뒤 삼각형 ≤ 3배 예산 · 굽기 둘째 UV · 아틀라스 · 굽기 텍스처', async () => {
  let tris = 0, nodes = 0, uv1 = 0; const groups = new Set();
  for (const z of STORE_ZONES) {
    const b = await readFile(new URL('../' + STORE_DIR + 'store_' + z + '.glb', import.meta.url)); assert.equal(b.toString('ascii', 0, 4), 'glTF');
    const n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n));
    assert.ok(!j.images && !j.textures, z + ': 이미지는 게임 쪽');
    for (const d of j.nodes) { const p = parseNode(d.name); assert.ok(p && p.zone === z, d.name); groups.add(p.group); nodes++;
      for (const pr of j.meshes[d.mesh].primitives) { assert.ok('COLOR_0' in pr.attributes && 'TEXCOORD_0' in pr.attributes, d.name); tris += j.accessors[pr.indices].count / 3;
        if (!p.detail && !p.group.startsWith('glow')) { assert.ok('TEXCOORD_1' in pr.attributes, d.name + ': 굽기용 둘째 UV'); uv1++; }
        assert.ok(j.materials[pr.material].name === 'g_' + p.group, d.name); } }
  }
  assert.ok(tris > 45000 && tris < 60000, 'tris ' + tris);   // v1 27k → 베벨 · 가중 법선 · 작은 소품 접기 (decimate_store.py)
  assert.ok(nodes <= 60 && uv1 > 30, 'nodes ' + nodes + ' uv1 ' + uv1);
  assert.ok(['trans', 'glowS', 'glowN'].every(g => groups.has(g)), '투명 · 가산 묶음');
  const pb = await readFile(new URL('../' + STORE_DIR + 'store_props.glb', import.meta.url)), pj = JSON.parse(pb.toString('utf8', 20, 20 + pb.readUInt32LE(12)));
  assert.ok(pj.nodes.every(d => /^(yard|back)(_l1)?__ph_/.test(d.name)) && pj.images.length >= 6, 'Poly Haven 소품 (CC0) · 텍스처 포함 · 12m LOD1');
  const sz = async f => (await stat(new URL(`../${STORE_DIR}${f}`, import.meta.url))).size;
  for (const k of ['labels', 'print']) for (const s of [2048, 1024]) { const n = await sz(`${k}_${s}.webp`); assert.ok(n > 10_000 && n < 600_000, k + s); }
  assert.ok(await sz('labels_4096.webp') < 1_200_000, '라벨 4096');
  for (const z of BAKE_ZONES) assert.ok(await sz(`bake_${z}_ao.webp`) > 5_000, 'AO ' + z);
  for (const z of LM_ZONES) assert.ok(await sz(`bake_${z}_lm.webp`) > 5_000, '조명맵 ' + z);
  for (const f of ['grime_map.webp', 'labels_n.webp', 'bake_scale.json']) assert.ok(await sz(f) > 10, f);
});

test('설치 (DOM 없이): 충돌 · 계산대 조사 지점 (prio) · 조명 풀 후보 · tick', () => {
  const F0 = { col: [] }, world = { props: [], campusDesign: { lights: [] } }, O = { add() {} };
  const S = installStoreRebuild({ O, F0, world, igpu: () => false, blackout: () => false });
  assert.equal(F0.col.length, STORE_COLLIDERS.length);
  const c = world.props.find(p => p.k === 'canteen_counter'); assert.ok(c && c.prio === COUNTER_PRIO && c.x === 66.7 && c.z === 20.5);
  assert.equal(world.campusDesign.lights.filter(l => l.fac && l.store).length, 2);
  S.tick(.1, { x: 63.5, z: 23, floor: 0 });   // 문 앞 4m: 15m 안 → 슬롯 후보 켜짐
  assert.ok(world.campusDesign.lights.every(l => !l.off));
  S.tick(.1, { x: 63.5, z: 45, floor: 0 });   // 멀리
  assert.ok(world.campusDesign.lights.every(l => l.off));
  const S2 = installStoreRebuild({ O, F0: { col: [] }, world: { props: [], campusDesign: { lights: [] } }, igpu: () => true });
  S2.tick(.1, { x: 63.5, z: 23, floor: 0 }); assert.ok(S2.lamps.every(l => l.off), 'iGPU: 발광 재질만');
});

test('매점 문구 텍스처: 2008 연표 (사건 밤 10/12(일) 개교기념 · 10.14~ 임시 휴업) · store_text.json 만 고치면 다시 굽는다', async () => {
  const cfg = JSON.parse(await rd('tools/store/store_text.json')), gen = await rd('tools/store/mk_store_tex.py'), K = cfg.calendar, N = cfg.notice;
  assert.equal(K.year, 2008); assert.equal(K.month, 10); assert.equal(K.crossed_through, 13); assert.equal(K.circle_day, 12); assert.equal(K.circle_label, '개교기념일');
  assert.ok(K.notes.some(n => n.day === 14 && n.label === '임시휴업'));
  assert.equal(`${N.date_line} ${N.head1} — ${N.head2} ${N.body1}`, '10/12(일) 개교기념 행사 — 야간 연장 영업! (밤 11시까지)');
  assert.equal(cfg.notice2.head, '임시 휴업 안내 (10.14~)');
  assert.deepEqual(cfg.ledger_last.row.slice(0, 3), ['10/12', '3-2 윤하늘', '바나나우유 1']); assert.equal(cfg.ledger_last.note, "밤 9:40 '내일 갚을게요'");
  const yy = String(9 * 11 - 1), old = ['1' + '9' + yy, String.fromCharCode(39) + yy, '1' + '0년 전'];   // 옛 연표 흔적 (이 파일에도 글자 그대로 두지 않는다)
  for (const t of [gen, JSON.stringify(cfg), src]) for (const o of old) assert.ok(!t.includes(o), '옛 연표: ' + o);
  assert.match(gen, /CFG\['calendar'\]/); assert.match(gen, /CFG\['notice'\]/); assert.match(gen, /CFG\['ledger_last'\]/);
});

// ── 다듬기 (예산 · 조명맵 색 · 차양 · LOD1) ──
const glbJson = async f => { const b = await readFile(new URL('../' + STORE_DIR + f, import.meta.url)); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); };
const triOf = (j, filt) => j.nodes.filter(d => d.mesh != null && filt(d.name)).reduce((a, d) => a + j.meshes[d.mesh].primitives.reduce((s, p) => s + j.accessors[p.indices].count / 3, 0), 0);

test('예산: 매점 전체 LOD0 ≤ 65k (의자 12 · 병 상자 · 작은 소품 접기) · 12m 밖 LOD1 짝', async () => {
  let lod0 = 0, lod1 = 0;
  for (const f of [...STORE_ZONES.map(z => 'store_' + z + '.glb'), 'store_props.glb']) { const j = await glbJson(f); lod0 += triOf(j, n => !parseNode(n).lod1); lod1 += triOf(j, n => parseNode(n).lod1); }
  assert.ok(lod0 <= 65000, 'LOD0 ' + lod0); assert.ok(lod0 > 50000, '너무 많이 깎음 ' + lod0);
  const pj = await glbJson('store_props.glb'), chair = triOf(pj, n => n === 'yard__ph_plastic_monobloc_chair'), chair1 = triOf(pj, n => n === 'yard_l1__ph_plastic_monobloc_chair');
  assert.ok(chair <= 5000 && chair1 < chair * .45, 'chair ' + chair + ' / ' + chair1);
  for (const g of ['ph_plastic_monobloc_chair', 'ph_plastic_crate', 'ph_painted_wooden_bench']) assert.ok(pj.nodes.some(d => d.name === 'yard_l1__' + g), g);
  assert.ok(pj.nodes.some(d => d.name === 'back_l1__ph_plastic_crate'));
  // 고른 규칙: LOD1 짝이 있으면 12m 를 경계로 하나만
  assert.equal(LOD.lod1, 12);
  for (const dist of [0, 11.9, 12, 30]) { assert.notEqual(lodPick(false, true, dist), lodPick(true, true, dist), 'dist ' + dist); }
  assert.ok(lodPick(false, false, 30), 'LOD1 없는 묶음은 거리 무관');
  assert.deepEqual(parseNode('yard_l1__ph_plastic_crate'), { zone: 'yard', detail: false, lod1: true, group: 'ph_plastic_crate' });
});

test('조명맵 색: 천장이 청록으로 읽히지 않는다 (채도 낮춤 · 형광등 백색) · 슬롯과 겹치지 않게 줄인다', async () => {
  const gen = await rd('tools/store/mk_bake_tex.py'); assert.match(gen, /def lm_neutral/); assert.match(gen, /LM_SAT, LM_WHITE = \.45/);
  // 냉장고 슬롯은 옅고 짧게 (천장까지 청록이 닿지 않게) · 형광등 슬롯이 켜진 동안 조명맵 × SLOT_LM
  const fr = STORE_LAMPS.find(l => l.id === 'fridge'); assert.ok(fr.dist <= 5 && fr.gain <= .5);
  assert.ok((fr.color >> 16) / 255 > .75, '청록 아님 (sRGB 빨강 > .75) ' + fr.color.toString(16));
  assert.ok(SLOT_LM > .3 && SLOT_LM < .9); assert.match(src, /slotK = lamps\.some\(l => l\.store === 'tube' && !l\.off\) \? SLOT_LM : 1/);
});

test('차양: 양면 · 아틀라스 차양 칸에만 천 투과광 (WebGL onBeforeCompile · WebGPU emissiveNode)', () => {
  assert.ok(AWNING_UV.u1 === .5 && AWNING_UV.v0 < AWNING_UV.v1); assert.ok(AWNING_GLOW.night > AWNING_GLOW.day);
  assert.match(src, /const awn = g === 'print' && z === 'facade'; if \(awn\) m\.side = THREE\.DoubleSide/);
  assert.match(src, /totalEmissiveRadiance \+= diffuseColor\.rgb \* uAwn/); assert.match(src, /n\.emissiveNode = c\.mul\(T\.step\(u\.x, A\.u1\)/);
  assert.match(src, /awn \? 'storeWearAwn' : 'storeWear'/);
});
