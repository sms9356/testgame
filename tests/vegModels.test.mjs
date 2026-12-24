import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import { VEG_URL, VEG_PARTS, VEG_H, TREE_SPECIES, LOD_NEAR, LOD_FAR, VegSet, speciesOfColor, vegCarrier, VEG_POOL } from '../vegModels.js';

// 나무 · 관목 실물 모델 (veg09): 저폴리 덩어리 → Blender headless GLB (줄기 · 가지 메시 + 알파 잎 뭉치 카드 · LOD 2) · 모델 × LOD × 재질 InstancedMesh
//   자리 · 전역 난수 순서 그대로 · 가을 재채색(instanceColor) 그대로 — 캠퍼스 원본 수관 InstancedMesh 를 숨김 원본으로 남긴다
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [world, hood, mega, game, grounds, vm, doc, mc15] = await Promise.all(['world.js', 'neighborhood2008.js', 'megaExpansionPatch.js', 'game.js', 'campusGrounds2008.js', 'vegModels.js', 'docs/TEXTURE_SOURCES.md', 'megaCampus15000.js'].map(rd));

test('veg09.glb: 모델 6종 × LOD 2 · 재질 순서 = VEG_PARTS · 정점 AO · 이미지 없음 · 삼각형 예산 (나무 LOD0 ~3k / LOD1 ~600)', async () => {
  const b = await readFile(new URL('../' + VEG_URL, import.meta.url)); assert.ok(b.length < 1_000_000, 'glb ' + b.length);
  assert.equal(b.toString('ascii', 0, 4), 'glTF'); const n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n));
  assert.ok(!j.images && !j.textures, '텍스처는 게임 쪽 (assets/tex)');
  const mats = j.materials.map(m => m.name), nodes = Object.fromEntries(j.nodes.filter(d => d.mesh != null).map(d => [d.name, j.meshes[d.mesh].primitives]));
  assert.deepEqual(Object.keys(nodes).sort(), Object.keys(VEG_PARTS).flatMap(k => [k + '_l0', k + '_l1']).sort());
  for (const [name, prims] of Object.entries(nodes)) {
    const k = name.slice(0, -3), lod = +name.slice(-1);
    assert.deepEqual(prims.map(p => mats[p.material]), VEG_PARTS[k], name);
    for (const p of prims) for (const a of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) assert.ok(p.attributes[a] != null, `${name} ${a}`);
    const tri = prims.reduce((a, p) => a + j.accessors[p.indices].count / 3, 0);
    if (TREE_SPECIES.includes(k)) { if (lod === 0) assert.ok(tri >= 1500 && tri <= 3200, `${name} ${tri}`); else assert.ok(tri >= 350 && tri <= 700, `${name} ${tri}`); }
    else assert.ok(tri <= (lod ? 300 : 800), `${name} ${tri}`);
    // 높이 = VEG_H (배율 1 · 원점 = 밑동)
    const ys = prims.map(p => j.accessors[p.attributes.POSITION]); const top = Math.max(...ys.map(a => a.max[1])), bot = Math.min(...ys.map(a => a.min[1]));
    if (lod === 0) assert.ok(Math.abs(top - VEG_H[k]) < .05, `${name} 높이 ${top}`);
    assert.ok(bot > -.3, `${name} 바닥 ${bot}`);
  }
  for (const d of j.nodes) assert.ok(!d.translation || d.translation.every(v => Math.abs(v) < 1e-6), '모델 원점 = 놓는 자리 ' + d.name);
});

test('텍스처: 잎 뭉치 아틀라스 · 수피 3종 webp · 출처 docs (ambientCG LeafSet · Poly Haven 수피 · CC0)', async () => {
  const files = ['veg_leaf_map', ...['ginkgo', 'zelkova', 'cherry'].flatMap(s => [`veg_bark_${s}_map`, `veg_bark_${s}_normal`])];
  for (const f of files) { const s = await stat(new URL(`../assets/tex/${f}.webp`, import.meta.url)); assert.ok(s.size > 20_000 && s.size < (f === 'veg_leaf_map' ? 600_000 : 200_000), f + ' ' + s.size); }
  const sec = doc.slice(doc.indexOf('## 나무 · 관목 실물 모델'));
  assert.ok(sec.length > 500, 'docs 절');
  for (const id of ['LeafSet001', 'LeafSet015', 'LeafSet007', 'LeafSet002', 'LeafSet013', 'LeafSet018']) assert.ok(sec.includes('https://ambientcg.com/a/' + id), id);
  for (const id of ['bark_brown_01', 'japanese_zelkova_bark', 'sakura_bark']) assert.match(sec, new RegExp(`polyhaven\\.com/a/${id}[^\\n]*CC0`), id);
  assert.match(sec, /Blender 5\.3 headless/);
});

test('캠퍼스 나무 120그루: 자리 · 난수 순서 그대로 · 수관 InstancedMesh 는 숨김 원본 (가을 재채색 조건 그대로) · 모델이 따라 그린다', () => {
  const t = world.slice(world.indexOf('  // 나무: 건물/길을 피해서 배치'), world.indexOf('  // 풀: 십자형 풀잎 카드'));
  // 예전 배치 · 개체 색 줄 그대로 (rnd / rr 호출 순서 · 개수 불변)
  assert.match(t, /for \(let i = 0; i < 260 && tpos\.length < 120; i\+\+\)/);
  assert.match(t, /tpos\.forEach\(\(\[x, z, inside\], i\) => \{ const s2 = rr\(\.8, 1\.4\), ry = rnd\(\) \* 6, sy = rr\(\.9, 1\.25\), hide = inMegaZone\(x, z\) \|\| \(i >= 6 && treeClear\(x, z\)\);/);
  assert.match(t, /const tc = new THREE\.Color\(\); treeM\.forEach\(\(m, i\) => \{ if \(tpos\[i\]\[3\]\) tc\.setHSL\(rr\(\.9, \.95\), rr\(\.35, \.5\), rr\(\.32, \.42\)\); else tc\.setHSL\(rr\(\.2, \.3\), rr\(\.2, \.35\), rr\(\.045, \.085\)\); crowns\.setColorAt\(i, tc\); \}\);/);
  assert.match(t, /const trunks = inst\(OUT, trunkG, S\(T\.makeWood\(\[52, 38, 26\]\)\), treeM\);/);
  assert.match(t, /userData: \{ campusCrown: true \}/);   // campusGrounds2008 가을 재채색이 찾는 표시
  assert.match(t, /vegFromInstanced\(OUT, crowns, 'campus', \{ hideWith: \[trunks, crowns\.userData\.cards\]\.filter\(Boolean\) \}\); installVegTick\(scene\);/);   // 렌더 팀 잎 카드(수관 겉 카드)도 원본과 함께 숨김
  assert.equal((t.match(/\brnd\(\)|\brr\(/g) || []).length, 20, '나무 구간 난수 호출 수 (예전 HEAD 와 같음)');
  // 재채색 쪽: 개수 60~200 · campusCrown · 경계 상자 5.5 이상 — 원본(120 · crownG) 그대로라 맞는다
  assert.match(grounds, /o\.count < 60 \|\| o\.count > 200 \|\| !o\.material \|\| !\(o\.material\.flatShading \|\| o\.material\.userData\.campusCrown\)/);
  assert.match(t, /const lumps = \[lump\(1\.7, 0, 4\.3, 0\), lump\(1\.3, \.9, 5\.2, \.4\), lump\(1\.2, -\.8, 4\.9, -\.5\), lump\(\.9, \.1, 5\.9, -\.1\)\], crownG = merge\(lumps\);/);
});

test('종 고르기: 색으로 (재채색 전 · 후 모두) — 분홍 · 붉은 단풍 = 벚 · 노랑 = 은행 · 마른 올리브 · 짙은 초록 = 느티', () => {
  const C = (h, s, l) => new THREE.Color().setHSL(h, s, l);
  assert.equal(speciesOfColor(C(.92, .42, .36)), 'cherry');   // 정문 벚 (지을 때)
  for (const h of [.03, .05, .07]) assert.equal(speciesOfColor(C(h, .62, .3)), 'cherry');   // 벚 단풍
  for (const l of [.2, .24, .28]) assert.equal(speciesOfColor(C(.115, .6, l)), 'ginkgo');   // 은행 · 느티 노란 잎
  for (const l of [.09, .12, .15]) assert.equal(speciesOfColor(C(.16, .38, l)), 'zelkova');   // 마른 올리브
  assert.equal(speciesOfColor(C(.25, .28, .06)), 'zelkova');   // 짙은 초록 (지을 때)
});

test('VegSet: 거리로 LOD0 / LOD1 / 안 그림 · 잎만 개체 색 · 원본(숨김 InstancedMesh) 행렬 · 색이 바뀌면 따라간다', () => {
  const parent = new THREE.Group(), cam = new THREE.PerspectiveCamera();
  const e = (k, x, z) => ({ k, m: new THREE.Matrix4().makeTranslation(x, 0, z), c: new THREE.Color(1, .8, .1) });
  const set = new VegSet(parent, 't', {}).setEntries([e('ginkgo', 10, 0), e('ginkgo', LOD_NEAR + 10, 0), e('ginkgo', LOD_FAR + 10, 0), e('cherry', 0, 5)]);
  parent.updateMatrixWorld(true); set.update(cam);
  const cnt = id => set.ims[id] ? set.ims[id].map(im => im.count) : null;
  assert.deepEqual(cnt('ginkgo_l0'), [1, 1]); assert.deepEqual(cnt('ginkgo_l1'), [1, 1]); assert.deepEqual(cnt('cherry_l0'), [1, 1]);
  for (const ims of Object.values(set.ims)) { assert.ok(!ims[0].instanceColor, '수피는 개체 색 없음'); assert.ok(ims[1].instanceColor, '잎은 개체 색'); }
  assert.ok(set.g.userData.relaid && set.g.userData.facNew, '재배치가 그리기 묶음을 다시 옮기지 않는다'); assert.ok(set.g.userData.dynamic, '정적 배칭이 빈 그룹으로 치우지 않는다');
  assert.ok(set.g.userData.noCull, '안개 컬링이 묵은 경계구로 숨기지 않는다');
  // 용량 = 그 모델 개체 수 전부 (LOD 가 바뀌어도 InstancedMesh 를 새로 만들지 않는다) · 경계구 = 지금 그리는 개체 → 시야 컬링
  const im0 = set.ims.ginkgo_l0[1]; assert.equal(im0.instanceMatrix.count, 3); assert.ok(im0.frustumCulled && im0.boundingSphere && im0.boundingSphere.center.x > 5);
  cam.position.set(LOD_NEAR + 10, 0, 0); cam.updateMatrixWorld(); set.update(cam); assert.equal(set.ims.ginkgo_l0[1], im0, '같은 InstancedMesh 를 다시 쓴다'); cam.position.set(0, 0, 0); cam.updateMatrixWorld();
  // 고정 자리 원본: 재배치가 원본 인스턴스를 옮기면 모델도 옮겨 그린다
  const p2 = new THREE.Group(); const s2 = vegCarrier(p2, 'c', [e('shrub_box', 3, 3), e('potted', 4, 4)]);
  const src = p2.children.find(o => o.isInstancedMesh && o.userData.vegSrc); assert.ok(src && !src.visible && src.count === 2);
  p2.updateMatrixWorld(true); s2.update(cam); assert.deepEqual(s2.ims.shrub_box_l0.map(im => im.count), [1, 1]);
  src.setMatrixAt(0, new THREE.Matrix4().makeTranslation(900, 0, 900)); src.instanceMatrix.needsUpdate = true; s2.update(cam);
  assert.equal(s2.ims.shrub_box_l0[0].count, 0, '먼 곳으로 옮겨지면 안 그림');
});

test('동네 가로수: Icosahedron 덩어리 없음 · 난수(수관 자리 · 회전 · 색) 같은 순서 · 충돌 그대로 · 모델 인스턴스', () => {
  assert.ok(!/IcosahedronGeometry/.test(hood));
  const t = hood.slice(hood.indexOf('  const tree = (ch, x, z, ginkgo) => {'), hood.indexOf('  const KIT = KIT_GEO'));
  assert.match(t, /const s = rr\(\.85, 1\.2\), h = rr\(3\.0, 3\.8\) \* s, base = pick\(ginkgo \? LEAF : PLANE\);/);
  assert.match(t, /const tc = colliders && treeCollider\(x, z\); if \(tc\) \{ colliders\.push\(tc\); treeCols\+\+; \}/);
  assert.match(t, /const a = rnd\(\) \* 6\.28, y = h \+ \(ginkgo \? \.5 \+ k \* \.75 : \.6 \+ rnd\(\) \* \.7\) \* s, ry = rnd\(\) \* 6, col = jit\(base, \.14\);/);
  assert.match(hood, /new VegSet\(root, 'hood', \{ far: \(\) => /);
});

test('광장 · 화단 · 화분: Dodecahedron 덩어리 없음 · 같은 자리에 모델 (숨김 원본 → 재배치가 옮긴다)', () => {
  assert.ok(!/DodecahedronGeometry/.test(mega)); assert.ok(!/DodecahedronGeometry/.test(game));
  assert.match(mega, /vegAt\('zelkova', 0, \.61, 0, \.4, \.8, leafM2\.color\);/);
  assert.match(mega, /vegCarrier\(g, 'courtyard', vegE, \{ near: 30, far: 200 \}\);/);
  assert.ok(!/vegPut\('ginkgo', 5\.4,/.test(game), '필로티 기념 식수: 중앙 횡단로 위에 받침 · 충돌 없이 떠 있던 은행나무');
  assert.match(game, /const pot = \(x, y, z, s = 1\) => \{ vegPut\('potted', x, y, z, x \* 3\.1, \.6 \* s, leafM\.color\); siteVeg\.push\(vegPlE\.pop\(\)\); \};/); assert.match(game, /vegCarrier\(O, 'greenhouse', siteVeg, \{ near: 30, far: 160, cast: true \}\);/, '옮긴 온실의 화분은 자기 묶음으로 그린다');
  assert.match(game, /vegPut\('shrub_azalea', x, \.4, z, x \* 1\.3, \.55, leafM\.color\)/);   // 음악당 화단 (매점 앞 화단은 매점 리디자인이 대신)
  assert.match(game, /vegCarrier\(O, 'planters', vegPlE, \{ near: 30, far: 160, cast: true \}\);/);
  assert.ok(!/Math\.random|rnd\(/.test(vm), 'vegModels 는 난수를 쓰지 않는다');
});

test('운동장 가장자리 은행 · 호수 외곽 수목: 덩어리 수관 → 모델 (자리 · 난수 그대로)', () => {
  const t = grounds.slice(grounds.indexOf('// ── 6) 은행나무'), grounds.indexOf('// 낙엽:'));
  // 줄기 · 수관 InstancedMesh 는 그대로 지어 (개체마다 rnd 두 번 · 같은 순서) 숨김 원본으로 — 모델이 그 행렬을 따라 그린다
  assert.match(t, /L\.forEach\(\(\[x, z\], i\) => \{ const s = \.85 \+ rnd\(\) \* \.35; Q\.setFromAxisAngle\(Yv, rnd\(\) \* 6\.28\);/);
  assert.match(t, /const gTrunk = inst\(trunkG, .*const gCrown = inst\(crown, mCrown, ginkgo, true, null, 1\.6\);/);
  assert.match(t, /vegFromInstanced\(root, gCrown, 'grounds', \{ species: \(\) => 'ginkgo', scale: \{ ginkgo: 1 \}, hideWith: \[gTrunk\]/);
  assert.equal((t.match(/rnd\(\)/g) || []).length, 5, '은행 · 향나무 구역 난수 호출 수 그대로');
  // 호수: 다면체 수관 · 줄기 원기둥 없음, 같은 타원 자리 18 (입구 쪽은 비움)
  const l = mc15.slice(mc15.indexOf('// 외곽 수목'), mc15.indexOf("chunks.push({ id: 'chunk_lake'"));
  assert.ok(!/Dodecahedron|pcyl/.test(l));
  assert.match(l, /x = cx \+ Math\.cos\(t2\) \* 16\.3, z = cz \+ Math\.sin\(t2\) \* 9\.3; if \(Math\.abs\(x - cx\) < 2\.5 && z > cz\) continue;/);
  assert.match(l, /vegCarrier\(g, 'lake', lake, /); assert.ok(!/rnd\(|Math\.random/.test(l));
});

test('공용 풀: 배치가 늘어도 (모델 × LOD × 재질) InstancedMesh 는 하나 — 드로콜이 배치 수와 무관 · 숨은 청크는 빠진다', () => {
  const cam = new THREE.PerspectiveCamera(); cam.updateMatrixWorld();
  const e = (k, x, z) => ({ k, m: new THREE.Matrix4().makeTranslation(x, 0, z), c: null });
  const A = new THREE.Group(), B = new THREE.Group(); B.position.set(5, 0, 0); A.updateMatrixWorld(true); B.updateMatrixWorld(true);
  const n0 = VEG_POOL.children.length;
  const sa = new VegSet(A, 'pa', { color: new THREE.Color(0x8a6420) }).setEntries([e('zelkova', 1, 1), e('zelkova', 2, 2)]);
  const sb = vegCarrier(B, 'pb', [e('zelkova', 0, 3), e('cherry', 0, 4)]);
  sa.update(cam); sb.update(cam);
  const z0 = VEG_POOL.children.filter(o => o.userData.vegModel === 'zelkova_l0');
  assert.equal(z0.length, VEG_PARTS.zelkova.length, '두 배치가 같은 InstancedMesh 를 쓴다'); assert.equal(z0[0].count, 3);
  assert.ok(Math.abs(z0[0].instanceMatrix.array[2 * 16 + 12] - 5) < 1e-6, '기준 그룹(부모) 이동이 월드 행렬에 들어간다');
  const leaf = z0.find(o => o.userData.vegPart === 'leaf'); assert.ok(Math.abs(leaf.instanceColor.array[0] - new THREE.Color(0x8a6420).r) < 1e-6, '개체 색이 없으면 배치 색');
  assert.ok(VEG_POOL.children.length - n0 <= 4 * 2, '새로 생긴 풀 메시는 zelkova · cherry 부품뿐');
  assert.ok(Object.keys(VEG_PARTS).reduce((n, k) => n + VEG_PARTS[k].length * 2, 0) <= 28, '최대 28 드로콜');
  const leafM = new Set(VEG_POOL.children.filter(o => o.userData.vegPart === 'leaf').map(o => o.material)); assert.equal(leafM.size, 1, '잎 재질 한 벌');
  B.visible = false; sb.update(cam); assert.equal(z0[0].count, 2, '숨은 부모(청크) 아래 배치는 그리지 않는다');
  for (const s of [sa, sb]) s.dispose();
});
