// 야외 배치 감사(2차): 인도 위 물건 · 펜스에 걸친 가로등 · 건물 속 나무 · 문 없는 펜스에서 끝나는 길
// 모듈을 불러오면 three · DOM 이 필요해서, 원본을 글자로 읽어 배열 · 상수만 꺼낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = async f => (process.env.OUTDOOR_SRC_DIR ? readFile(process.env.OUTDOOR_SRC_DIR + '/' + f, 'utf8') : readFile(new URL('../' + f, import.meta.url), 'utf8'));
const [paths, visuals, mega, world, fac] = await Promise.all(['campusPaths.js', 'campusVisuals.js', 'megaCampus15000.js', 'world.js', 'facilityRebuild.js'].map(src));
const lit = (s, start, end) => { const i = s.indexOf(start); assert.ok(i >= 0, start); const a = s.indexOf(end[0], i), b = s.indexOf(end[1], a); return new Function('return ' + s.slice(a, b + end[1].length))(); };
const NET = lit(paths, 'const NET = [', ['[', '\n];']);
const ZONES = lit(fac, 'export const ZONES = {', ['{', '\n};']);
const LAMPS = lit(visuals, 'export const CAMPUS_LAMPS=', ['[', ']];']);
const num = (s, re) => { const m = s.match(re); assert.ok(m, String(re)); return +m[1]; };
const overlap = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
const onPath = r => NET.filter(p => overlap(r, p));

test('운동장 펜스(동 x 24.7 · 서 x -26.9) 위에 가로등 기초(반지름 .3)를 세우지 않는다', () => {
  for (const [x, z] of LAMPS) if (z > 18 && z < 56) for (const fx of [24.7, -26.9]) assert.ok(Math.abs(x - fx) > .36, `가로등 (${x}, ${z}) 이 펜스 x ${fx} 에 걸침`);
});

test('정문 옆 벚나무(고정 6그루)는 인도 · 시설 건물 밖에 선다', () => {
  const tpos = lit(world, 'const treeM = [], tpos = ', ['[', ']];']);
  assert.equal(tpos.length, 6);
  for (const [x, z] of tpos) {
    assert.deepEqual(onPath([x - .35, x + .35, z - .35, z + .35]), [], `벚나무 (${x}, ${z}) 줄기(충돌 .35) 가 인도 위`);
    assert.ok(!Object.values(ZONES).some(Z => Math.abs(x - Z.cx) < Z.W / 2 + 1 && Math.abs(z - Z.cz) < Z.D / 2 + 1), `벚나무 (${x}, ${z}) 가 시설 건물 속`);
  }
});

test('무작위 나무는 시설 건물 · 인도 위에 서면 숨긴다 (난수 호출은 그대로)', () => {
  const m = world.match(/const treeClear = \(x, z\) => ([^\n]*?);\n\s*tpos\.forEach\(\(\[x, z, inside\], i\) => \{ const s2 = rr\(\.8, 1\.4\), ry = rnd\(\) \* 6, sy = rr\(\.9, 1\.25\), hide = inMegaZone\(x, z\) \|\| \(i >= 6 && treeClear\(x, z\)\);/);
  assert.ok(m, 'treeClear 숨김 규칙');
  const clear = new Function('FAC_ZONES', 'CAMPUS_NET', 'x', 'z', 'return ' + m[1]).bind(null, ZONES, NET);
  assert.equal(clear(91.51, -51.64), true);    // 실측: 체육관 북쪽 벽 1.6m 앞 나무 (수관이 벽을 뚫었다)
  assert.equal(clear(0, 60.5), true);          // 운동장 남쪽 산책로 위
  assert.equal(clear(-40, -60), false);        // 빈 잔디
});

test('구관 종각 · 시계탑 기단이 인도를 막지 않는다', () => {
  const bx = num(mega, /const bxB = ([\d.]+), bzB = -8\.5;/), half = 1.35;
  assert.deepEqual(onPath([bx - half, bx + half, -8.5 - half, -8.5 + half]), [], '종각이 동편 대로 위 (예전 x 72)');
  assert.ok(bx + half < 69.3 || bx - half > 71.7, '종각 ↔ 동편 대로');
  const cx = num(mega, /const cx = ([\d.]+), cz = -1\.6;/);
  assert.deepEqual(onPath([cx - 1.2, cx + 1.2, -2.8, -.4]), [], '시계탑 기단이 농구장 진입로 끝 위 (예전 x 67.0)');
});

test('야구장 · 테니스장 진입로는 펜스 출입문까지 이어지고 문 없는 펜스에서 끝나지 않는다', () => {
  const has = r => NET.some(p => p.every((v, i) => Math.abs(v - r[i]) < 1e-6));
  assert.ok(!has([71.7, 72.6, 6.5, 9.5]), '옛 야구장 진입로 (서쪽 펜스, 문 없음)');
  assert.ok(!has([71.7, 73.8, -16.5, -13.5]), '옛 테니스 진입로 (서쪽 펜스, 문 없음)');
  // 야구장 북쪽 관람 출입문 x 88.2~90.2 (z ≈ -6) · 테니스장 북쪽 출입문 x 82.6~84.2 (z ≈ -24) 앞을 인도가 지난다
  assert.ok(NET.some(p => p[0] <= 88.2 && p[1] >= 90.2 && p[2] <= -6 && p[3] >= -6.5), '야구장 출입문 진입로');
  assert.ok(NET.some(p => p[0] <= 82.6 && p[1] >= 84.2 && p[2] <= -24.5 && p[3] >= -24), '테니스장 출입문 진입로');
});
