import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

// 바깥 캠퍼스 실사 텍스처 (4차, 정적 검사): 재질만 바꾸고(새 메시 · 위치 변경 없음) 출처를 적는다
const rd = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const [ot, world, grounds, visuals, mega, rebuild, doc] = await Promise.all(['outdoorTex.js', 'world.js', 'campusGrounds2008.js', 'campusVisuals.js', 'megaCampus15000.js', 'rebuildGame.js', 'docs/TEXTURE_SOURCES.md'].map(rd));
const FILES = { track: ['map', 'normal', 'rough'], masato: ['map', 'normal'], lawn: ['map', 'normal'], paver: ['map', 'normal'], asph: ['map', 'normal'], curb: ['map', 'normal'], wallbrick: ['map', 'normal'], bark: ['map', 'normal'], ginkgo_leaf: ['map'], chainlink: ['map'] };

test('구운 텍스처는 webp 로 있고 크기 예산 안 (잔디 색만 2K · 나머지 1K 이하 · 합계 8MB 미만)', async () => {
  let total = 0;
  for (const [n, kinds] of Object.entries(FILES)) for (const k of kinds) {
    const s = await stat(new URL(`../assets/tex/${n}_${k}.webp`, import.meta.url)); total += s.size;
    assert.ok(s.size > 1000 && s.size < (n === 'lawn' && k === 'map' ? 2_000_000 : 700_000), `${n}_${k} ${s.size}`);
  }
  assert.ok(total < 8_000_000, 'total ' + total);
});

test('출처: 모든 원본이 CC0 로 docs/TEXTURE_SOURCES.md 4차에 있다', () => {
  const sec = doc.slice(doc.indexOf('## 4차'));
  for (const src of ['rubberized_track', 'baseball_playground', 'sparse_grass', 'concrete_pavers', 'worn_asphalt', 'concrete_floor_worn_001', 'brick_wall_10', 'tree_bark_03', 'LeafSet009', 'Fence006']) assert.match(sec, new RegExp(src + '[^\\n]*CC0'), src);
  for (const n of Object.keys(FILES)) assert.ok(sec.includes(n + '_'), n);
});

test('트랙: 마사토 덮어쓰기를 뺐고 우레탄(track_*) · 흰 레인 선은 world.js 그대로', () => {
  assert.doesNotMatch(grounds, /track-dirt-2008/);
  assert.doesNotMatch(grounds, /dirt\.color\.set\(0xb4a284\)/);
  assert.match(world, /PB\('track', \(\) => T\.pbrTrack\(512\)\)/);
  assert.match(world, /lineM = new THREE\.MeshStandardMaterial\(\{ color: 0xd8d4c8/);
});

test('지면 재질이 실사 세트를 쓴다: 마사토 · 잔디 · 보도 · 차도 · 연석', () => {
  assert.match(visuals, /turf=new THREE\.MeshStandardMaterial\(\{map:outTex\('masato'\)/);
  assert.match(visuals, /turf\.name='school-turf';turf\.userData\.surface='dirt'/);   // 발소리 · 다른 모듈이 이름으로 찾는다
  assert.match(world, /const groundMat = sharedOutMat\('lawn'\); groundMat\.userData\.surface = 'grass';/);
  assert.match(world, /const pave = sharedOutMat\('paver'\); pave\.userData\.surface = 'paver';/);
  assert.match(world, /const asph = sharedOutMat\('asph'\);/);
  assert.match(world, /mPv = outMat\('paver'\)/);   // campusPaths 는 재질 동일성(pave)으로 옛 인도를 찾는다 → 서쪽 교차로 보도는 따로
  assert.match(world, /OUT\.userData\.curbMat = mCurb;/);
  assert.doesNotMatch(world, /S\(T\.make(Paving|Asphalt)\(\)\)/);
  assert.match(rebuild, /if \(paveM === world\.OUT\.userData\.pave\) \{ pm\.map = outTex\('paver', 'map', \[\.4, \.4\]\)/);
});

test('담장 벽돌 · 철망 · 은행나무 줄기/수관 · 펜스', () => {
  assert.match(grounds, /wallMat\.map = outTex\('wallbrick'\); wallMat\.normalMap = outTex\('wallbrick', 'normal'\)/);
  assert.match(grounds, /const mWire = new THREE\.MeshStandardMaterial\(\{[^\n]*outTex\('chainlink'/);
  assert.match(grounds, /map: outTex\('bark'\), normalMap: outTex\('bark', 'normal'\)/);
  assert.match(grounds, /const fol = outTex\('ginkgo_leaf'\)/);
  assert.match(mega, /const fenceMesh = chainlinkMaterial\(\);/);
  assert.match(ot, /vMapUv = vec2\(cwp\.x \+ cwp\.z, cwp\.y\) \/ \$\{tile\}/);
  assert.match(ot, /customProgramCacheKey/);
});

test('재질만 바꾼다: outdoorTex.js 는 메시를 만들지 않고, 텍스처는 이름마다 한 번만 받는다', () => {
  assert.doesNotMatch(ot, /new THREE\.(Mesh|InstancedMesh|\w+Geometry)\(/);
  assert.match(ot, /if \(CACHE\.has\(key\)\) return CACHE\.get\(key\)/);
  assert.match(ot, /t = base\.clone\(\)/);   // 반복만 다른 철망(펜스 · 담장)은 이미지 하나를 나눈다
  for (const [n, t] of Object.entries({ track: 4, masato: 2, lawn: 8, paver: 4, asph: 8, curb: 2, wallbrick: 4 })) assert.match(ot, new RegExp(`${n}: ${t}\\b`));
});
