// 인트로 시네마틱 오버레이의 id 가 index.html 의 고정 요소(레터박스 #cine 등)와 겹치면 그 CSS 가 화면 전체를 검게 덮는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const js = readFileSync(new URL('../introCine.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('introCine 요소 id 는 index.html 의 어떤 id 와도 다르다', () => {
  const ids = new Set([...html.matchAll(/\sid=["']([^"']+)["']/g)].map(m => m[1]));
  const mine = [...js.matchAll(/\.id\s*=\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  assert.ok(mine.length > 0);
  for (const id of mine) assert.ok(!ids.has(id), id);
  // CSS 선택자도 index.html 의 id 를 겨냥하지 않는다
  for (const [, sel] of js.matchAll(/#([A-Za-z][\w-]*)\s*[{,.:\s>[]/g)) if (mine.length && !mine.includes(sel)) assert.ok(!ids.has(sel), '#' + sel);
});
