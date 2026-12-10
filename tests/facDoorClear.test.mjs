import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const g = await readFile(new URL('../game.js', import.meta.url), 'utf8');
const f = g.slice(g.indexOf('async function fixPhantoms('), g.indexOf('[허공 조사 지점]'));

test('시설 출입문: 허공 조사 지점 보정이 문 조사 지점을 받침 수납장으로 바꾸지 않는다', () => {
  assert.match(f, /if \(q\.floor !== 0 \|\| q\.mesh \|\| q\.fdoor \|\| q\.k === 'fac_door' \|\|/);
});

test('시설 출입문: 문간 1.3m 안(같은 층)에는 받침 수납장 · 충돌 상자를 놓지 않는다', () => {
  const m = f.match(/if \((world\.props\.some\(d => d\.fdoor[^\n]*?\))\) continue;[^\n]*\n\s*const cab = /);
  assert.ok(m, '수납장 앞 출입문 검사');
  const blocked = (props, q, floorY) => new Function('world', 'q', 'floorY', 'return ' + m[1])({ props }, q, floorY);
  const door = { fdoor: {}, x: -93.34, z: -40.8, y: 1.1 };
  assert.equal(blocked([door], { x: -93.34, z: -40.8 }, 0), true);   // 기숙사 1층 방문 문간 (실측: 0.7 × 0.46 수납장이 문을 막았다)
  assert.equal(blocked([door], { x: -93.34, z: -42.5 }, 0), false);
  assert.equal(blocked([door], { x: -93.34, z: -40.8 }, 3.4), false);   // 다른 층
  assert.equal(blocked([{ x: -93.34, z: -40.8, y: 1.1 }], { x: -93.34, z: -40.8 }, 0), false);   // 문 아닌 물건
});
