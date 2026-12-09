import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const mb = await readFile(new URL('../rebuild/mainBuilding.js', import.meta.url), 'utf8');
const sd = await readFile(new URL('../surfaceDetail.js', import.meta.url), 'utf8');

test('books(): 상자 x 범위를 min/max 로 정렬해 어느 방향 책장에도 책이 생긴다', () => {
  const f = mb.slice(mb.indexOf('function books('), mb.indexOf('function chairAt('));
  assert.match(f, /Math\.min\(xf, xf - side \* dpt\), Math\.max\(xf, xf - side \* dpt\)/);
});

test('상담실 · 진로상담실 책장에 책이 꽂혀 있다 (빈 책장 프레임 X)', () => {
  for (const t of ['career', 'counsel']) {
    const i = mb.indexOf(`} else if (type === '${t}') {   // ${t === 'career' ? '진로상담실: 상담 원탁' : '상담실: 원탁'}`); assert.ok(i > 0, t);
    const blk = mb.slice(i, mb.indexOf('} else if', i + 20));
    assert.match(blk, /books\(x2 - \.58, z[m]?, y0, -1\)/, t);
  }
});

test('경량화한 골판지 상자는 전개도 전체(검은 바탕)가 아니라 골판지 판 한 조각에 UV 를 맞춘다', () => {
  const f = sd.slice(sd.indexOf('export function slimHeavyProps'));
  assert.match(f, /uv\.setXY\(k, \.7 \+ uv\.getX\(k\) \* \.2, \.3 \+ uv\.getY\(k\) \* \.2\)/);
});

test('사진부 암실 창에는 암막 커튼이 있고, 밴드부실 기타 거치대에는 기타가 걸려 있다', () => {
  const c = mb.slice(mb.indexOf("else if (type === 'club') {   // 사진부 암실 · 동아리실"));
  assert.match(c.slice(0, 1500), /암막 커튼/);
  const b = mb.slice(mb.indexOf("else if (type === 'band') {"));
  assert.match(b.slice(0, 3000), /기타 거치대 \+ 기타/);
  assert.doesNotMatch(b.slice(0, 3000), /box\('dkwood', x1 \+ \.7 \+ k \* \.5, x1 \+ \.78 \+ k \* \.5, y0, y0 \+ 1\.0/);
});

test('?q= 로 품질을 강제할 수 있다 (테스트용)', async () => {
  const g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(g, /const Q_FORCE = \(location\.search\.match\(\/\[\?&\]q=\(ultra\|high\|mid\|low\)\\b\/\)/);
});
