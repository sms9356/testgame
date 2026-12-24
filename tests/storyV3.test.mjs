// 이야기 3판 — 로딩 기록 10장 · 장마다의 한 줄(CHAPTER_BEATS) · 옛 세이브 옮기기 · 증언 테이프 자리
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHAPTER_BEATS, ENDING_OUTRO } from '../story.js';
import { STORY_V, newStory, normalizeStory, migrateStory, applyChoice, ACCUSE, ACCUSE_IDS } from '../storyState.js';
import { DORM_KIT, ANCHORS } from '../dormPlan.js';
import { spotsOf } from '../dormLife.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dict = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(read(`lang/${l}.json`))]));
const PAGES = (() => { const s = read('loadingV2.js'), a = s.indexOf('const PAGES = ['), b = s.indexOf('\n  ];', a); return new Function(s.slice(a, b) + '\n];return PAGES;')(); })();
const DAY = ['일', '월', '화', '수', '목', '금', '토'];

test('로딩 기록: 10장 모두 날짜가 맞고 2008-10-19 를 넘지 않는다', () => {
  assert.equal(PAGES.length, 10);
  for (const p of PAGES) {
    const m = /(\d{4})\.(\d+)\.(\d+) \((.)\)$/.exec(p.title); assert.ok(m, p.title);
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); assert.equal(DAY[new Date(t).getUTCDay()], m[4], p.title);
    assert.ok(t <= Date.UTC(2008, 9, 19), p.title); assert.ok(p.img || p.art, p.title);
  }
});
test('로딩 기록: 학교의 서류만 보여 준다 — 결론 · 일요일 야간 자율학습 · 11월 · 선생님 이름은 없다', () => {
  const all = PAGES.map(p => `${p.title} ${p.date} ${p.text}`).join('\n');
  assert.doesNotMatch(all, /11월|야간 ?자율학습|하나로 맞|학생 셋|다섯 명|은폐/);
  assert.doesNotMatch(all, /권오현|한경수|노태수|최동혁|강태식|송지혜|임소연|이준호/);
  for (const p of PAGES) assert.ok(p.text.length < 120, p.title);
});
test('장마다 한 선생님씩: 보건 → 과학 → 체육 → 사서 → 교무 → 재단', () => {
  const who = [/보건교사/, /과학부장 최동혁/, /체육부장 강태식/, /사서 선생님/, /교무부장 권오현/, /재단 이사장/], text = n => Object.values(CHAPTER_BEATS[n]).join('\n');
  who.forEach((re, i) => { assert.match(text(i + 1), re); for (let n = 1; n <= i; n++) assert.doesNotMatch(text(n), re, `${n}장이 ${i + 1}장보다 앞서 말한다`); });
  assert.match(CHAPTER_BEATS[3].cliff, /더 위에서도 알고 있었다/);
  assert.deepEqual(Object.keys(CHAPTER_BEATS[1]), ['hook', 'cliff']); assert.deepEqual(Object.keys(CHAPTER_BEATS[6]), ['hook', 'sms']);
  for (const n of [2, 3, 4, 5]) assert.deepEqual(Object.keys(CHAPTER_BEATS[n]), ['hook', 'sms', 'cliff']);
});
test('로딩 기록 · 장의 한 줄은 세 언어로 번역되어 있다', () => {
  const keys = [...PAGES.flatMap(p => [p.title, p.date, p.text]), ...Object.values(CHAPTER_BEATS).flatMap(b => Object.values(b))];
  for (const [l, d] of Object.entries(dict)) for (const k of keys) { assert.ok(d[k], l + ': ' + k); assert.doesNotMatch(d[k], /[가-힣]/, k); }
});
test('못 나온 결말의 글도 날짜가 맞는다 (10월 18일은 토요일 · 구조는 10월 20일)', () => {
  const s = JSON.stringify([ENDING_OUTRO.B0, ENDING_OUTRO.B0r]); assert.doesNotMatch(s, /같은 요일|10월 13일 오전/);
});

const A = Object.fromEntries(ACCUSE_IDS.map(q => [q, ACCUSE[q].opts[0]]));
test('옛 세이브(v2): 결말 전이면 고발만 비우고 나머지는 잇는다', () => {
  const old = { ...newStory(), v: 2, choices: { c1: 1, c3: ['dean'], c8: 0 }, accused: { ...A }, rethink: 1, clock: 1300, seenCh: 5 }, want = normalizeStory(old), s = migrateStory(old);
  assert.equal(s.v, STORY_V); assert.equal(s.accused, null); assert.equal(s.rethink, 0);
  assert.deepEqual(s.choices, want.choices); assert.equal(s.clock, 1300); assert.equal(s.seenCh, 5);
  assert.equal(migrateStory({ accused: { hold: true } }).accused, null);   // 판 번호가 없는 것도 옛 세이브
});
test('이미 결말을 본 옛 세이브 · 새 세이브의 고발은 그대로다', () => {
  const old = { ...newStory(), v: 2, accused: { ...A } }; assert.deepEqual(migrateStory(old, { finished: true }).accused, A);
  const now = applyChoice(newStory(), 'c7', A); assert.deepEqual(migrateStory(now), now); assert.deepEqual(migrateStory(migrateStory(old)), migrateStory(old));
  for (const x of [null, undefined, 3, [], 'x']) assert.deepEqual(migrateStory(x), newStory());
});
test('불러오기: 자리 옮기기(mapTeleport)보다 먼저 이야기를 옮기고, 비워진 고발은 정문에서 다시 묻는다', () => {
  const g = read('game.js'), a = g.indexOf('\nfunction load('), body = g.slice(a, a + 6000), m = body.indexOf('migrateStory('), t = body.indexOf('RBG.mapTeleport(');
  assert.ok(a > 0 && m > 0 && t > m); assert.match(body.slice(m, m + 90), /F\.final \|\| F\.endV2/);
  const w = g.slice(g.indexOf('async function winGameV2('), g.indexOf("await storyChoose('c9')")); assert.match(w, /!ST\(\)\.accused\) await storyAccuse\(\)/);
});
test('감사 증언 테이프: 대강당 조정실 조작대 위에 놓이고, 자리를 못 찾으면 알린다', async () => {
  const g = read('game.js'), A = await import('../audPlan.js'), i = g.indexOf("['ts_auditor', () =>"), fn = new Function('audAt', 'AUD_AT', `return (${g.slice(i, g.indexOf('}],', i) + 2)})[1]();`), [f, x, z, y] = fn(A.siteAt, A.ANCHORS);
  assert.equal(f, 0); assert.equal(A.roomAt(x - A.SITE.cx, z - A.SITE.cz).id, 'booth'); const m = A.KIT.find(k => k.t === 'mixr'); assert.ok(Math.hypot(m.x + A.SITE.cx - x, m.z + A.SITE.cz - z) < 1.1); assert.ok(y > A.Y + .6 && y < A.Y + 1, String(y));
  assert.match(g, /if \(!p\) \{ console\.warn\('\[site tapes\]/);
});
test('청운학사 2층 정독실 일기 · 204호 관물함: 마주 보면 주변 상호작용보다 먼저 잡힌다', () => {
  const near = spotsOf().map(({ k, kind, fz, r, fx }) => { const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry); return { kind, f: k.f, r, x: k.x + fx * v[0] * c + fz * v[2] * s, z: k.z - fx * v[0] * s + fz * v[2] * c }; }).filter(s => s.f === 1);
  for (const id of ['dorm_study', 'dorm_locker']) {
    const [ax, az, , lvl] = ANCHORS[id]; assert.equal(lvl, 1, id); let win = 0, tot = 0;
    const cols = DORM_KIT.filter(k => k.c && k.f === 1).map(k => [k.x - k.c[0], k.x + k.c[0], k.z - k.c[1], k.z + k.c[1]]);
    for (let a = 0; a < 48; a++) for (const d of [.5, .7, .9, 1.1]) {
      const x = ax + Math.cos(a / 24 * Math.PI) * d, z = az + Math.sin(a / 24 * Math.PI) * d; if (cols.some(c => x > c[0] - .2 && x < c[1] + .2 && z > c[2] - .2 && z < c[3] + .2)) continue; tot++;
      const fx = (ax - x) / d, fz = (az - z) / d, own = 1 - d * .1; if (!near.some(s => { const dx = s.x - x, dz = s.z - z, dd = Math.hypot(dx, dz) || .01, f = (dx * fx + dz * fz) / dd; return dd < Math.min(s.r, 1.7) && f > (dd < .8 ? .2 : .55) && f - dd * .1 > own; })) win++;
    }
    assert.ok(tot > 10 && win / tot > .8, `${id} ${win}/${tot}`);
  }
});
