import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installImageDecode } from '../imageDecode.js';

test('이미지 디코드: 텍스처에 넘기기 전에 img.decode() 를 기다리고, 실패해도 넘긴다', async () => {
  const order = [];
  class FakeLoader { load(url, onLoad) { const img = { src: url, decode: () => { order.push('decode'); return url.includes('bad') ? Promise.reject(new Error('x')) : Promise.resolve(); } }; setTimeout(() => onLoad && onLoad(img), 0); return img; } }
  assert.equal(installImageDecode(FakeLoader), true); assert.equal(installImageDecode(FakeLoader), false, '두 번 감싸지 않는다');
  const got = await new Promise(r => new FakeLoader().load('a.webp', img => { order.push('onLoad'); r(img); }));
  assert.equal(got.__decoded, true); assert.deepEqual(order, ['decode', 'onLoad']);
  const bad = await new Promise(r => new FakeLoader().load('bad.webp', r)); assert.ok(bad, '디코드 실패도 원래 이미지로');
  assert.equal(installImageDecode(class { load() {} }, { enabled: false }), false, '?perfbase 면 끈다');
});

test('로딩 · 성능 2차 배선: ?perfbase 로 되돌릴 수 있고, 예열은 병렬 컴파일 · 모델 적재는 프레임 예산', () => {
  const g = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(g, /import '\.\/imageDecode\.js\?v=\d+';/, '이미지 디코드 패치를 가장 먼저 불러온다');
  assert.ok(g.indexOf("import './imageDecode.js") < g.indexOf("import './gltfSetup.js"));
  assert.match(g, /const P2 = !PERFBASE && !\/\[\?&\]nopass2\\b\/\.test\(location\.search\);/, '?perfbase · ?nopass2 로 끌 수 있다');
  assert.match(g, /if \(P2 && !\/\[\?&\]nolatebatch\\b\/\.test\(location\.search\)\) try \{\s*\n\s*LB = createLateBatch\(/, '늦은 배칭은 2차가 켜졌을 때만');
  assert.match(g, /if \(LB\) \{ try \{ LB\.tick\(\); \}/, '매 프레임 감시 · 글로우 갱신');
  assert.match(g, /inSlice = \(\) => P2 && performance\.now\(\) - MB\.t < 12/, '모델 적재 12ms 예산');
  assert.match(g, /if \(P2 && renderer\.compileAsync && renderer\.extensions\.has\('KHR_parallel_shader_compile'\)\) \{\s*\n\s*try \{ scene\.traverse/, '메뉴 예열: 병렬 컴파일');
  assert.match(g, /if \(P2 && !o\.isInstancedMesh && underOUT\(o\)\) \{ if \(!outdoorCasts\(/, '바깥 그림자 규칙');
  assert.match(g, /window\.__loadReport = \(\) =>/, '로딩 분석 보고');
  const f = fs.readFileSync(new URL('../facilityRebuild.js', import.meta.url), 'utf8'); assert.match(f, /userData\.facBox = \{ x0: this\.x0/);
  const t = fs.readFileSync(new URL('../tex.js', import.meta.url), 'utf8'); assert.match(t, /t\.userData\.glowRGB = c/);
  const p = fs.readFileSync(new URL('../poolWater.js', import.meta.url), 'utf8'); assert.match(p, /g\.userData\.noBatch = true/, '수영장 물은 자체 컬링 → 배칭 제외'); assert.match(p, /o\.userData\.noBatch = true; g\.add\(o\)/); assert.match(g, /dynamic: true, noBatch: true, facNew: true/, '배수 퍼즐 묶음도');
});
