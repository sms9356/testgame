import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const w = (await readFile(new URL('../world.js', import.meta.url), 'utf8')).replace(/\r/g, '');
const sv = (await readFile(new URL('../streetV2.js', import.meta.url), 'utf8')).replace(/\r/g, '');
const cv = (await readFile(new URL('../campusVisuals.js', import.meta.url), 'utf8')).replace(/\r/g, '');

test('야외 농구장 골대: 기둥 뒤끝이 코트 펜스(중심에서 7.5m) 안에 선다', () => {
  const m = w.match(/const cx = 36, cz = 46, cw = (\d+), cd = (\d+)[\s\S]*?const hz = cz \+ sd \* ([\d.]+); model\('sf_basketball_hoop'/);
  assert.ok(m, '골대 배치');
  const half = +m[2] / 2, hz = +m[3], ARM = .98;   // 실측: 받침 팔 · 기둥이 원점에서 바깥쪽으로 0.98m
  assert.ok(hz + ARM < half - .05, `기둥 뒤끝 ${(hz + ARM).toFixed(2)} ≥ 펜스 ${half}`);
  assert.ok(hz > 6.2, '골대는 끝선(6.2m) 바깥 — 코트 안으로 들어오지 않는다');
});

test('거리 휴지통 · 벤치 · 가로등은 캠퍼스 가로등 자리(CAMPUS_LAMPS)를 피한다 (겹침)', async () => {
  const { CAMPUS_LAMPS } = await import('../campusVisuals.js');
  assert.match(sv, /import \{ LAMPS, DOOR_FRONT \} from '\.\/streetPlan\.js/);
  assert.match(sv, /take\(x, z, \.6\); \}\r?\n  let lamps = /);   // 등을 먼저 세우고, 벤치 · 휴지통은 그 자리를 피한다
  assert.ok(CAMPUS_LAMPS.length > 50 && !CAMPUS_LAMPS.some(([x, z]) => Math.hypot(x + 4.3, z - 58.5) < .5), '실측 겹침 자리(-4.3, 58.5) 에는 이제 등이 없다');
});

test('?nobake 감사 모드: 바깥(OUT) 굽기 · 캠퍼스 묶음도 건너뛴다 (배치 감사용)', async () => {
  const mc = (await readFile(new URL('../megaCampus15000.js', import.meta.url), 'utf8')).replace(/\r/g, '');
  assert.match(w, /if \(!\(typeof location !== 'undefined' && \/\[\?&\]nobake\/\.test\(location\.search\)\)\) \{ const r = bakeStatic\(OUT\);/);
  assert.match(mc, /if \(!\/\[\?&\]nobake\/\.test\(location\.search\)\) batchStaticChunk\(g\);/);
});
