import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import { OUT08_PARTS, OUT08_URL, LAMP_LENS, placeMatrix, texBoxes } from '../outdoorModels.js';

// 바깥 소품 모델 (5차 · 8차 감사 후속): Blender 라이브 창 GLB 한 벌 + CC0 텍스처 재질 · 모델 × 재질 InstancedMesh · 자리 그대로
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [om, sv2, vis, grounds, game, mega, world, hood, doc] = await Promise.all(['outdoorModels.js', 'streetV2.js', 'campusVisuals.js', 'campusGrounds2008.js', 'game.js', 'megaCampus15000.js', 'world.js', 'neighborhood2008.js', 'docs/TEXTURE_SOURCES.md'].map(rd));
const TEX = { timber: ['map', 'normal'], paintmetal: ['map', 'normal'], greymetal: ['map'], shutter: ['map', 'normal'], vine_leaf: ['map'], books: ['map'], signs08: ['map', 'em'] };

test('out08.glb: 모델 7종 · 재질 이름 순서가 OUT08_PARTS 와 같다 · 이미지 없음 · 작다', async () => {
  const b = await readFile(new URL('../' + OUT08_URL, import.meta.url)); assert.ok(b.length < 600_000, 'glb ' + b.length);
  assert.equal(b.toString('ascii', 0, 4), 'glTF'); const n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n));
  assert.ok(!j.images && !j.textures, '텍스처는 게임 쪽 (outdoorTex) — GLB 에 넣지 않는다');
  const mats = j.materials.map(m => m.name), nodes = Object.fromEntries(j.nodes.filter(d => d.mesh != null).map(d => [d.name, j.meshes[d.mesh].primitives.map(p => mats[p.material])]));
  assert.deepEqual(Object.keys(nodes).sort(), Object.keys(OUT08_PARTS).sort());
  for (const [k, v] of Object.entries(OUT08_PARTS)) assert.deepEqual(nodes[k], v, k);
  for (const d of j.nodes) assert.ok(!d.translation || d.translation.every(v => Math.abs(v) < 1e-6), '모델 원점 = 놓는 자리 ' + d.name);
  const calls = Object.values(OUT08_PARTS).reduce((a, v) => a + v.length, 0); assert.ok(calls <= 16, '그리기 호출 예산 ' + calls);
});

test('새 텍스처는 webp (기존 assets/tex 이름과 겹치지 않게 — wood_* 는 실내 PBR 세트) · 1K 이하 · 합계 2MB 미만, 출처는 docs 5차 (CC0)', async () => {
  for (const n of ['wood', 'paint', 'metal', 'brick']) assert.ok(!(n in TEX), n);   // 실내 PBR 세트 이름은 건드리지 않는다
  assert.doesNotMatch(om, /outTex\('wood'/);
  let total = 0;
  for (const [n, kinds] of Object.entries(TEX)) for (const k of kinds) { const s = await stat(new URL(`../assets/tex/${n}_${k}.webp`, import.meta.url)); total += s.size; assert.ok(s.size > 1000 && s.size < 400_000, `${n}_${k} ${s.size}`); }
  assert.ok(total < 2_000_000, 'total ' + total);
  const sec = doc.slice(doc.indexOf('## 5차'));
  for (const src of ['rough_wood', 'green_metal_rust', 'painted_metal_shutter', 'LeafSet009']) assert.match(sec, new RegExp(src + '[^\\n]*CC0'), src);
  for (const n of Object.keys(TEX)) assert.ok(sec.includes(n + '_'), n);
  for (const m of Object.keys(OUT08_PARTS)) assert.ok(sec.includes(m), m);
});

test('가로 시설: 가로등 · 벤치 · 휴지통은 기존 인스턴스 행렬 그대로 모델로 (배치 코드 그대로)', () => {
  assert.match(sv2, /swapInstanced\(root, 'lamp_cobra', 'sv2_pole', \['sv2_pole', 'sv2_base', 'sv2_arm', 'sv2_head'\]/);
  assert.match(sv2, /swapInstanced\(root, 'bench', 'sv2_seat', \['sv2_seat', 'sv2_back', 'sv2_legs'\]/);
  assert.match(sv2, /swapInstanced\(root, 'bin', 'sv2_bin', \['sv2_bin', 'sv2_lid'\]\)/);
  assert.match(sv2, /for \(let s = 6, k = 0; s < L - 3; s \+= 15, k\+\+\)/);   // 가로등 15m · 벤치 22m 배치 규칙 그대로
  assert.match(sv2, /for \(let s = 13; s < L - 5; s \+= 22\)/);
  assert.match(om, /src\.getMatrixAt\(i, m4\)/);
});

test('캠퍼스 가로등 14: 같은 자리 · 팔은 보도 쪽 · 빛은 렌즈 아래 · 충돌 그대로', () => {
  assert.match(vis, /mats\.push\(placeMatrix\(x,0,z,dir\*Math\.PI\/2\)\)/);
  assert.match(vis, /lights\.push\(\{x:x\+dir\*LAMP_LENS\.z,y:LAMP_LENS\.y-\.1,z,kind:'street',street:true\}\)/);
  assert.match(vis, /colliders\.push\(\{x1:x-\.22,x2:x\+\.22,z1:z-\.22,z2:z\+\.22,campusLamp:true\}\)/);
  assert.match(vis, /out08Instances\(design,'lamp_cobra',mats/);
  assert.ok(LAMP_LENS.z > .9 && LAMP_LENS.z < 1.4 && LAMP_LENS.y > 4.3 && LAMP_LENS.y < 5);
});

test('파고라 · 서편 광장 · 자판기 · 도서관 · 농구장 · 정문 · 상가 간판', () => {
  // 파고라: 덩굴은 예전 공 덩어리 26개 자리 (rnd() 3번씩 그대로 소비 → 뒤따르는 나무 · 디딤돌 자리 불변)
  assert.match(grounds, /for \(let k = 0; k < 26; k\+\+\) \{ const r = \.22 \+ rnd\(\) \* \.16, x = cx \+ \(rnd\(\) - \.5\) \* W, z = cz \+ \(rnd\(\) - \.5\) \* D;/);
  assert.match(grounds, /texBoxes\(WB, out08Mat\('wood'\), \{ grain: true/);
  assert.match(grounds, /out08Instances\(root, 'vine', VN\)/);
  assert.match(game, /out08Instances\(O, 'recycle_station', \[placeMatrix\(rx, 0, rz, 0\)\]/);
  assert.match(game, /F0\.col\.push\(\{ x1: rx - 1\.6, x2: rx \+ 1\.6, z1: rz - \.6, z2: rz \+ \.3 \}\)/);
  assert.match(game, /if \(name === 'sf_basketball_hoop'\) parts\.forEach\(p => \{ if \(p\.material && p\.material\.name === 'aiStandardSurface1'\) p\.material = acrylicBoard\(p\.material\)/);
  assert.match(mega, /out08Instances\(OUT, 'vending', \[\[58\.0, 0, 20\.8, 0\], \[-74\.2, 0, -36\.5, Math\.PI \/ 2\], \[-76\.2, 0, 36\.5, Math\.PI \/ 2\]\]/);
  assert.doesNotMatch(mega, /sf_anim_vending_arcade/);
  assert.doesNotMatch(mega, /g\.name = 'chunk_library'/);   // 옛 도서관은 v556 에서 철거 (책은 새 모델이 그린다)
  assert.match(world, /fenceM = chainlinkMaterial\(\{ color: 0x4f8a62/);
  assert.match(world, /out08Mesh\(leaf, 'gate_leaf'/);
  assert.match(hood, /if \(open\) for \(let i = 0; i < 16; i\+\+\) rnd\(\); else if \(!em\) rnd\(\);/);   // 동네 배치 난수 소비 그대로
  assert.match(hood, /CW = 256, CH = 128, SC = 2/);
});

test('도우미: placeMatrix 배율 · texBoxes 1m UV (결 = 긴 축 V)', () => {
  const M = placeMatrix(1, 2, 3, Math.PI / 2, [1, .5, 1]), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); M.decompose(p, q, s);
  assert.deepEqual([p.x, p.y, p.z], [1, 2, 3]); assert.ok(Math.abs(s.y - .5) < 1e-6);
  const m = texBoxes([[4, .1, .12, 0, 0, 0]], new THREE.MeshBasicMaterial(), { grain: true }), uv = m.geometry.attributes.uv; let a = 1e9, b = -1e9;
  for (let i = 0; i < uv.count; i++) { a = Math.min(a, uv.getY(i)); b = Math.max(b, uv.getY(i)); }
  assert.ok(Math.abs(b - a - 4) < 1e-5, '4m 보 = V 4칸'); assert.equal(m.castShadow, false);
});
