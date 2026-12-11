import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 이야기 v2 정본: 지금 밤은 2008-10-19(일), 사건은 10-12. 화면 상단 날짜(오늘)는 10.19 — 사건 기록 문서의 10.12 는 그대로
const g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
test('HUD 상단 날짜: 오늘(2008.10.19)로 표시, 처음 자리 표시자도 같다', () => {
  assert.match(g, /setTxt\(\$\('tbDate'\), `2008\.10\.19 \(\$\{hh\}:\$\{mm\}\)`\);/);
  assert.match(g, /<span id="tbDate">2008\.10\.19 · /);
  assert.equal((g.match(/tbDate[^\n]{0,60}2008\.10\.12/g) || []).length, 0);
});
