import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 벽 부착물 · 바닥 물건 간격 검사 (정적): 새 본관 · 별관(rebuild/mainBuilding.js)에서
//   - 벽걸이 모델(wall_clock · wall_speaker · fire_alarm)은 원점이 등판(z 0)이라 벽면 좌표 그대로(±0.02m 안)에 놓아야 한다
//   - 복도 북쪽 벽 설비 도우미(spk08 · emerg08 · pir08 · hydrant)는 등판을 z 에서 시작하므로 벽면(zN) 그대로 불러야 한다
//   예전에는 2~5cm 앞에 불러 스피커 함 · 비상조명등 · 소화전 · 벽시계가 벽에서 떠 보였다.
const MODEL_BACK = { wall_clock: 0, wall_speaker: -0.005, fire_alarm: 0.0004 };   // modelBounds.js 의 z 최소 (등판)
const src = await readFile(new URL('../rebuild/mainBuilding.js', import.meta.url), 'utf8');
const bounds = await readFile(new URL('../modelBounds.js', import.meta.url), 'utf8');

test('벽걸이 모델의 등판이 모델 원점에 있다 (z 최소 ≈ 0)', () => {
  for (const [name, back] of Object.entries(MODEL_BACK)) {
    const m = bounds.match(new RegExp(`"${name}":\\s*\\[([^\\]]+)\\]`)); assert.ok(m, name);
    const zmin = +m[1].split(',')[2]; assert.ok(Math.abs(zmin - back) < .01, `${name} z최소 ${zmin}`);
  }
});

test('벽걸이 모델은 벽면에서 2cm 안에 붙는다', () => {
  const bad = [];
  // mdl('wall_clock', x1 + .03, ...) · clock(x2 - .03, ...) · mdl(..., z1 + .03, 0) · mdl(..., zN + .05)
  const re = /(?:mdl\('(wall_clock|wall_speaker|fire_alarm)'|\bclock\()([^;\n]*?)\)/g; let m;
  while ((m = re.exec(src))) {
    const offs = [...m[2].matchAll(/\b(?:x1|x2|z1|z2|zN|zS|-\.262)\s*[-+]\s*(\.\d+|\d+\.\d+)/g)].map(q => +q[1]);
    if (!offs.length) continue;   // 벽면 좌표가 아닌 자리(코르크판 위 등)는 건너뜀
    const line = src.slice(0, m.index).split('\n').length;
    if (offs.some(o => o > .02 && o < .2)) bad.push(line + ': ' + m[0].slice(0, 90));
  }
  assert.deepEqual(bad, []);
});

test('복도 벽 설비(스피커 · 비상조명 · 감지기 · 소화전 · 발신기)는 벽면(zN)에 붙여 부른다', () => {
  const bad = [];
  for (const m of src.matchAll(/\b(spk08|emerg08|pir08|hydrant)\(([^)]*)\)/g)) { if (/^\s*x\s*,/.test(m[2])) continue;   // 함수 정의
    if (/zN\s*\+\s*\.0[1-9]/.test(m[2])) bad.push(m[0]); }
  for (const m of src.matchAll(/mdl\('fire_alarm'[^)]*\)/g)) if (/zN\s*\+\s*\.0[1-9]/.test(m[0])) bad.push(m[0]);
  assert.deepEqual(bad, []);
});

test('화장실에는 키 큰 수납장(청소도구함 2.1m)이 없고 걸레 개수대 · 소변기 · 세면대 · 거울 · 핸드타월기 · 휴지통이 있다', () => {
  const t = src.slice(src.indexOf('function toiletRoom('), src.indexOf('function coreRoom('));
  assert.doesNotMatch(t, /bx\(SS, 'hpl', [^)]*, 0, 2\.1,/, '청소도구함 수납장');
  for (const k of ['소변기', '세면', '거울', '핸드타월기', '휴지통', '걸레 개수대']) assert.ok(t.includes(k), k);
});

test('층 분전반 함체는 복도 벽면(zN)에 붙고, 조작 지점은 함체 바로 앞(복도 한가운데가 아님)', () => {
  const boxes = [...src.matchAll(/[^n] panelBox\(r\.x1 \+ \.7, y0, ([^,]+), f\)/g)];   // 함체는 panelBox 한 곳에서 짓는다: 벽면 z 에서 앞으로 .23
  assert.ok(boxes.length >= 2); assert.match(src, /function panelBox\(x, y0, z, f\) \{[^\n]*z1: z, z2: z \+ \.23[^\n]*box\('steelG', x - \.4, x \+ \.4, y0 \+ \.6, y0 \+ 2\.0, z, z \+ \.23/);
  for (const m of boxes) assert.equal(m[1].trim(), 'zN');
  assert.doesNotMatch(src, /mdl\('wall_speaker', r\.x1 \+ \.0[2-9]/);
});

test('바닥에 서는 모델(mdl ..., y0 [- c])은 바닥에서 1cm 넘게 뜨거나 묻히지 않는다', () => {
  const bad = []; let n = 0;
  for (const m of src.matchAll(/mdl\('([^']+)',\s*[^,]+,\s*y0(?:\s*-\s*([\d.]+))?\s*,[^)]*?(?:\{\s*s:\s*([\d.]+)[^}]*\})?\)/g)) {
    const i = bounds.indexOf('"' + m[1] + '"'); if (i < 0) continue;
    const bm = bounds.slice(i).match(/^"[^"]+":\s*\[([^\]]+)\]/); if (!bm) continue;
    const ymin = +bm[1].split(',')[1], s = m[3] ? +m[3] : 1, c = m[2] ? +m[2] : 0; n++;
    if (Math.abs(ymin * s - c) > .01) bad.push(`${m[1]} ymin=${ymin} s=${s} c=${c}`);
  }
  assert.ok(n > 5, '검사한 모델 수 ' + n);
  assert.deepEqual(bad, []);
});
