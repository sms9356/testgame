import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

// 체육관 개선 10건 (정적 검사): 조명 대비 · 철망 수은등 · 창 철망 · 배구 그물 메시 · 바니시 마루 · 관람석 좌석 · 주름 커튼/무대 앞판/걸레받이 · 용구 선반 · 좁은 방 손전등 노출 · 2m 벽 패드
const world = await readFile(new URL('../world.js', import.meta.url), 'utf8');
const game = await readFile(new URL('../game.js', import.meta.url), 'utf8');
const fd2 = await readFile(new URL('../facilityDetail2.js', import.meta.url), 'utf8');
const gymW = world.slice(world.indexOf('function buildGym()'), world.indexOf('function buildGym()') + 26000);
const gymF = fd2.slice(fd2.indexOf('function gym(F)'), fd2.indexOf('function pool(F)'));

test('구운 체육관 텍스처 3장은 1024 이하 webp 로 있고 출처가 적혀 있다', async () => {
  const doc = await readFile(new URL('../docs/TEXTURE_SOURCES.md', import.meta.url), 'utf8');
  for (const f of ['gym_floor_map.webp', 'gym_apron_map.webp', 'gym_wire_map.webp']) {
    const s = await stat(new URL('../assets/tex/' + f, import.meta.url)); assert.ok(s.size > 1000 && s.size < 400000, f + ' ' + s.size);
    assert.ok(doc.includes(f), '출처 ' + f);
  }
  assert.match(doc, /wood_floor_worn[\s\S]*CC0/);
});

test('5 · 바닥은 구운 마루 텍스처를 쓰고 검은 웅덩이 판은 없다', () => {
  assert.match(gymW, /mCourt = new THREE\.MeshStandardMaterial\(\{ map: gymTex\('gym_floor_map\.webp'\)/);
  assert.doesNotMatch(gymW, /const pud = /);
  assert.doesNotMatch(gymW, /T\.makeCourt\(\)/);
});

test('1 · 2 · 체육관 12등은 철망 수은등(highbay)이고 조명 풀은 짧고 푸른 빛 · 체육관 실내 환경광은 낮춘다', () => {
  assert.match(gymW, /\[33, 38, 43\]\.forEach\(x => \[12, 17, 22, 27\]\.forEach\(z => areaLamp\(x, z, H - 1\.5, 'gym', 'highbay'\)\)\)/);
  assert.match(world, /function areaLamp\(x, z, y, room = null, style = null\)/);
  assert.match(world, /highbay: true/);
  assert.match(game, /o\.l\.highbay \? 9\.5 : 12; p\.decay = o\.l\.highbay \? 2\.1 : 1\.7;/);
  assert.match(game, /lerp\(\.34, \.66, dk\) \* \(P\.floor === 5 \? \.6 : 1\)/);
  const cages = gymF.match(/K\.tor\('steel', \.45/g); assert.ok(cages && cages.length === 1, '가드 링은 반복문 안 한 줄');
});

test('3 · 4 · 창 보호 철망 9장 · 배구 그물은 캔버스 판 대신 실 메시', () => {
  assert.match(gymF, /\[11, 15, 19, 23, 27\]\.forEach\(z => winGuard\(28\.42/);
  assert.match(gymF, /\[11, 15, 19, 23\]\.forEach\(z => winGuard\(47\.58/);
  assert.match(fd2, /wire: \(\) => M\('wire'[^\n]*transparent: true/);
  assert.doesNotMatch(gymW, /t2\.repeat\.set\(70, 6\)/);
  assert.match(gymF, /x \+= \.1\) K\.box\('black'/);
});

test('6 · 7 · 관람석 개별 좌석 · 주름 커튼(평면 막 제거) · 무대 앞판 · 걸레받이', () => {
  assert.match(gymF, /for \(let j = 0; j < 21; j\+\+\) \{ const z = 15\.3 \+ j \* \.4375;/);   // 앉는 자리 z 15.3 + 1.75q 와 겹친다
  assert.match(gymF, /K\.put\('velvet', pleat\(/);
  assert.doesNotMatch(gymW, /plane\(F\.interior, mCurt/);
  assert.doesNotMatch(gymF, /K\.box\('velvet', \.26, 5\.1/);
  assert.match(gymF, /K\.put\('apron', new THREE\.PlaneGeometry\(19\.4, 1\.1\)/);
  assert.match(gymF, /K\.box\('black', \.016, \.1, b - a/);
});

test('8 · 10 · 용구 선반이 차 있고 벽 패드는 바닥 .15 에서 2m 까지', () => {
  assert.match(gymW, /shelf3D\(20\.6, 22\.8, Math\.PI \/ 2, 2\.8, 2\.1, \.55, 4, 0\)/);
  assert.match(gymF, /용구보관실 선반 채우기/);
  const pads = gymW.match(/add\(mPadBlue, [^)]*\)/g) || []; assert.ok(pads.length >= 3);
  for (const p of pads) assert.match(p, /1\.85/, p);
  assert.doesNotMatch(gymW, /mPadBlue, 1\.42, 1\.65/);
});

test('9 · 손전등: 6.5m 안의 벽 · 선반을 비추면 서서히 줄인다 (좁은 방 노출)', () => {
  assert.match(game, /nk = nd >= 6\.5 \? 1 : nd >= 3\.5 \? \.55 \+ \.45 \* \(nd - 3\.5\) \/ 3 : clamp\(\.55 \* Math\.pow\(nd \/ 3\.5, 1\.8\), \.02, 1\)/);
  assert.match(game, /for \(let s = \.1; s < 6\.5; s \+= \.1\)/);
});

test('충돌 상자는 늘지 않는다: facilityDetail2 gym() 의 addCol 은 공 수레 하나뿐', () => {
  assert.equal((gymF.match(/addCol\(/g) || []).length, 1);
  assert.equal((fd2.match(/new THREE\.\w*Light\(/g) || []).length, 0, '새 광원 없음');
});

test('드로우콜 예산: gym() Kit 의 재질 키(= 합친 메시 수)는 17개 이하 — 개선 전 11 + 6, 대신 world.js 평면 커튼 3 · 캔버스 그물 2 · 웅덩이 3 을 뺐다', () => {
  const keys = [...fd2.slice(fd2.indexOf('const P = {'), fd2.indexOf('};', fd2.indexOf('const P = {'))).matchAll(/(\w+): \(\) => M\('/g)].map(m => m[1]);
  assert.ok(keys.includes('wire') && keys.includes('apron'));
  const used = new Set([...gymF.matchAll(/K\.(?:box|cyl|tor|put)\('(\w+)'/g)].map(m => m[1]));
  for (const k of used) assert.ok(keys.includes(k), '정의된 키 ' + k);
  ['white', 'orange'].forEach(k => used.add(k)); assert.ok(used.size <= 17, [...used].join(','));
});
