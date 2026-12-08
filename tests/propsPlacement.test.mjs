import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const src = f => readFile(new URL('../' + f, import.meta.url), 'utf8');

test('옛 체육관 · 농구장 터 쉼터는 인도 · 옮긴 시설과 겹치지 않는 옛 터 안에 있다', async () => {
  const g = await src('campusGrounds2008.js');
  const grab = name => JSON.parse(g.match(new RegExp('export const ' + name + ' = (\\[.*?\\]);'))[1]);
  const GARDEN = Object.values(JSON.parse(g.match(/export const LAWN_GARDEN = (\{.*?\});/)[1].replace(/(\w+):/g, '"$1":')));
  const pts = [...GARDEN, ...grab('LAWN_TREES'), ...grab('LAWN_JUNIPER')];
  const old = [[27.4, 48.6, 11.8, 37.2], [28.2, 44.2, 37.6, 54.2]];   // campusRelayout MOVES 체육관 · 야외농구장 옛 구역
  for (const [x, z] of pts) {
    assert.ok(old.some(([a, b, c, d]) => x > a && x < b && z > c && z < d), `옛 터 밖: ${x},${z}`);
    assert.ok(x > 30.6, `서쪽 산책로(x ≤ 30) 위: ${x},${z}`);
    assert.ok(z > 14.2 && z < 53.4, `광장 · 남부 대로 위: ${x},${z}`);
  }
  assert.match(g, /cands\.push\(\.\.\.LAWN_TREES\)/);
});

test('미술실 이젤이 서쪽 벽 속에 박히지 않는다 (회전한 다리 반폭 0.51m)', async () => {
  const m = await src('rebuild/mainBuilding.js');
  const x = +m.match(/mdl\('h133\/ART-001', x1 \+ ([\d.]+)/)[1];
  assert.ok(x >= .53, 'ART-001 x1 + ' + x);
});

test('퀘스트 아이템은 실제 쓰임이 있다 (부스 열쇠 · 릴 · 밸브 핸들 · 수질 기록표)', async () => {
  const g = await src('game.js');
  for (const re of [/m\.id === 'gymBooth' && !FL\.gymBoothKey\) \{[^\n]*return;/, /m\.id === 'gymBooth' && !FL\.stageReel\) \{[^\n]*return;/, /m\.id === 'poolValve' && !FL\.poolValveKey[^\n]*return;/, /m\.id === 'poolValve' && FL\.chlorineLog\)/]) assert.match(g, re);
});
