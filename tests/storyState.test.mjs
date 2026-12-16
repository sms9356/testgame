// 이야기 v2 상태 · 결말 판정 · 공정성 (storyState.js — 순수 로직)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../storyState.js';
import * as S from '../story.js';
import { NOTES_V2 } from '../storyV2.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ALL = T.MAIN_TRUTHS.concat('T8');
const subsets = [];
for (let m = 0; m < 256; m++) subsets.push(new Set(ALL.filter((_, i) => m & (1 << i))));
const RIGHT = Object.fromEntries(T.ACCUSE_IDS.map(q => [q, T.ACCUSE[q].ans]));
const WRONG = Object.fromEntries(T.ACCUSE_IDS.map(q => [q, T.ACCUSE[q].opts.find(o => o !== T.ACCUSE[q].ans)]));
const ACCS = [undefined, { hold: true }];
for (let m = 0; m < 8; m++) ACCS.push(Object.fromEntries(T.ACCUSE_IDS.map((q, i) => [q, m & (1 << i) ? WRONG[q] : RIGHT[q]])));

test('결말 판정: 판정 변수 전수(약 330만 조합)에서 결말 미정 0 · 예외 0 · E0~E5 모두 도달', () => {
  const seen = Object.fromEntries(T.ENDING_IDS.map(e => [e, 0])); let n = 0;
  for (const c6 of [0, 1, 2]) for (const c9 of [0, 1]) for (const accused of ACCS) for (const truths of subsets)
    for (const witnesses of [0, 1, 2, 3]) for (const mina of [false, true]) for (const c8 of [0, 1, 2]) for (const c5 of [0, 1, 2]) for (const c10 of [undefined, 0, 1]) {
      const r = T.judgeEnding({ c5, c6, c8, c9, c10, accused, truths, witnesses, mina });
      if (!r || !(r.id in seen)) assert.fail('결말 없음: ' + JSON.stringify({ c5, c6, c8, c9, c10, accused, truths: [...truths], witnesses, mina }));
      seen[r.id]++; n++;
    }
  assert.ok(n > 3_000_000, String(n));
  for (const e of T.ENDING_IDS) assert.ok(seen[e] > 0, e + ' 도달 불가');
});

test('결말 판정 순서: 거래 · 내려놓음 → E1 · 오답 → E2 · 보류 → E3 · 모두 → E4/E5 · 일부 → E3/E0', () => {
  const all7 = new Set(T.MAIN_TRUTHS), base = { c5: 1, c6: 0, c8: 0, c9: 0, c10: 1, accused: RIGHT, truths: all7, witnesses: 2, mina: true };
  assert.equal(T.judgeEnding(base).id, 'E4');
  assert.equal(T.judgeEnding({ ...base, c6: 1 }).id, 'E1');
  assert.equal(T.judgeEnding({ ...base, c9: 1 }).id, 'E1');
  assert.equal(T.judgeEnding({ ...base, accused: { ...RIGHT, q2: 'guard' } }).id, 'E2');
  assert.equal(T.judgeEnding({ ...base, accused: { hold: true } }).id, 'E3');
  assert.equal(T.judgeEnding({ ...base, truths: new Set([...all7, 'T8']), c10: 0 }).id, 'E5');
  assert.equal(T.judgeEnding({ ...base, truths: new Set([...all7, 'T8']), c10: 0, c5: 0 }).id, 'E4', 'C5 ① (다은 이름 적음) 이면 비밀 결말 아님');
  assert.equal(T.judgeEnding({ ...base, witnesses: 1 }).id, 'E3');
  assert.equal(T.judgeEnding({ ...base, c8: 2 }).id, 'E3', '방송하지 않으면 E3');
  assert.equal(T.judgeEnding({ ...base, truths: new Set(['T1', 'T2']) }).id, 'E0', '정답이지만 입증 부족 → E0');
  assert.equal(T.judgeEnding({ ...base, accused: null }).id, 'E0', '고발 전이면 기본 결말');
});

const world = (docs, board = {}, flags = {}) => ({ docs, board, flags, keys: 3 });
test('진실 입증: 증거 2갈래 + 직접 이은 추론 하나 — 증거만 · 추론만으로는 안 된다', () => {
  const s = T.newStory();
  assert.equal(T.isProven('T3', s, world(['n24', 'ts_junho'])), false, '증거만');
  assert.equal(T.isProven('T3', s, world(['n24'], { solved: ['key'] })), false, '증거 1개');
  assert.equal(T.isProven('T3', s, world(['n24', 'ts_junho'], { solved: ['key'] })), true);
  assert.equal(T.isProven('T3', s, world(['n24', 'ts_junho'], { links: ['n24|p_dean'] })), true, '실도 추론');
  assert.equal(T.isProven('T3', T.applyConfront(s, 'guardkey', true), world(['n24', 'ts_junho'])), true, '대면 성공도 추론');
  assert.equal(T.isProven('T4', T.applyChoice(s, 'c6', 2), world(['h4', 'n_deal_tape'])), true, 'C6 ③ 녹음');
});

test('선택으로 잃는 문서: C1 ① → 대출 카드 원본 · C2 ① → 타이머 테이프 (증거에서 빠진다)', () => {
  let s = T.applyChoice(T.newStory(), 'c1', 0);
  assert.deepEqual(T.evidenceOf('T1', s, world(['n4', 'n25'])), ['n25']);
  s = T.applyChoice(s, 'c2', 0);
  assert.deepEqual(T.lostDocs(s).sort(), ['n4', 'n_timer']);
});

test('잠긴 선택지는 이유와 함께 보인다 (C4 ② · C6 ③ · C3 번호 · C10)', () => {
  const s = T.applyChoice(T.newStory(), 'c2', 0);
  assert.equal(T.lockedReason('c4', 1, s, world([])), 'distrust');
  assert.equal(T.lockedReason('c4', 0, s, world([])), null);
  assert.equal(T.lockedReason('c6', 2, s, world([], {}, { mina: false })), 'norecorder');
  assert.equal(T.lockedReason('c6', 2, s, world([], {}, { mina: true })), null);
  assert.equal(T.lockedReason('c3', T.ADULT_IDS.indexOf('dean'), s, world(['n3'])), null);
  assert.equal(T.lockedReason('c3', T.ADULT_IDS.indexOf('pe'), s, world(['n3'])), 'nonumber');
  assert.equal(T.offered('c10', s, world([])), false);
  assert.equal(T.offered('c10', s, world(['q6a', 'n_receipt'], { links: ['n_receipt|q6a'] })), true);
});

test('증인: C3 (권오현 제외) · C4 ② 이준호 · 매점 증언 — 중복 없이', () => {
  let s = T.applyChoice(T.newStory(), 'c3', ['dean', 'nurse']);
  assert.deepEqual(T.witnesses(s, world([])), ['nurse']);
  s = T.applyChoice(s, 'c4', 1);
  assert.deepEqual(T.witnesses(s, world(['ts_snack'])).sort(), ['junho', 'nurse', 'snack']);
});

test('확신도: 답마다 받치는 기록 0~3 — 오답 후보도 헛다리 기록으로 받쳐져 ● 만으로 정답이 드러나지 않는다', () => {
  const docs = ['cr_1_4', 'n24', 'gd_log2', 'ts_junho'];
  const c = T.confidence(T.newStory(), world(docs), { q1: 'nobody', q2: 'guard', q3: 'vice' });
  assert.equal(c.q2, 3);
  assert.deepEqual(T.weakAnswers(c).sort(), ['q1', 'q3']);
  for (const q of T.ACCUSE_IDS) for (const o of T.ACCUSE[q].opts) assert.ok(T.ACCUSE[q].support[o].length >= 2, q + '.' + o);
});

test('준비도 칸 · 방송 전에 할 일', () => {
  const r = T.readiness(T.newStory(), world(['n24', 'ts_junho'], { solved: ['key'] }, { mina: true }));
  assert.equal(r.proven, 1); assert.equal(r.total, 7); assert.equal(r.slots[2], true); assert.equal(r.mina, true); assert.equal(r.needPieces, 3);
  assert.equal(T.broadcastTodo(T.newStory(), { power: false, flags: {} }), 3);
  assert.equal(T.broadcastTodo(T.applyChoice(T.newStory(), 'c7', { hold: true }), { power: true, flags: { calm: true } }), 0);
});

test('시계는 목표 진행으로만 간다: 17:50 시작 → 장마다 앞으로 → 6장 끝 23:40', () => {
  assert.equal(T.fmtClock(T.clockFor(1, 0, 3)), '17:50');
  assert.equal(T.fmtClock(T.clockFor(6, 3, 3)), '23:40');
  let prev = 0;
  for (let ch = 1; ch <= 6; ch++) for (let d = 0; d <= 4; d++) { const m = T.clockFor(ch, d, 4); assert.ok(m >= prev, `${ch}/${d}`); prev = m; }
});

test('자동 힌트: N분 정지 → 1단계, 2N분 → 2단계, 끄면 없음 (빈도 많이 3 · 보통 6 · 적게 10분)', () => {
  assert.equal(T.stallTier(170, 'high'), 0); assert.equal(T.stallTier(181, 'high'), 1); assert.equal(T.stallTier(361, 'high'), 2);
  assert.equal(T.stallTier(359, 'normal'), 0); assert.equal(T.stallTier(360, 'normal'), 1);
  assert.equal(T.stallTier(1199, 'low'), 1); assert.equal(T.stallTier(1200, 'low'), 2);
  assert.equal(T.stallTier(99999, 'normal', false), 0);
});

test('공정성: C1 · C2 어떤 선택 × 3장에서 어느 두 구역을 건너뛰어도 T1~T7 은 증거 2갈래 이상', () => {
  const zones = Object.keys(T.ZONE_DOCS), skips = [];
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) skips.push([...T.ZONE_DOCS[zones[i]], ...T.ZONE_DOCS[zones[j]]]);
  for (const c1 of [undefined, 0, 1]) for (const c2 of [undefined, 0, 1, 2]) for (const skip of skips) {
    let s = T.newStory(); if (c1 != null) s = T.applyChoice(s, 'c1', c1); if (c2 != null) s = T.applyChoice(s, 'c2', c2);
    const fp = T.fairPlayPaths(s, skip);
    for (const t of T.MAIN_TRUTHS) assert.ok(fp[t].ev >= 2, `${t} c1=${c1} c2=${c2}`);
  }
});

test('진실 · 고발의 증거 문서는 모두 게임에 있는 문서다', () => {
  const src = read('world.js') + read('game.js');
  const known = new Set([...Object.keys(S.NOTES), ...Object.keys(S.VO), ...Object.keys(NOTES_V2)]);
  const ids = new Set([...Object.values(T.TRUTHS).flatMap(t => t.ev), ...T.ACCUSE_IDS.flatMap(q => Object.values(T.ACCUSE[q].support).flat()), ...Object.values(T.ADULTS).flatMap(a => [...a.know, a.grant])]);
  for (const id of ids) assert.ok(known.has(id) || src.includes(`'${id}'`) || src.includes(`${id}:`), id);
});

test('세이브 정규화: 손상 · 모르는 값은 버리고, 옛 세이브는 선택 없음으로 시작한다', () => {
  const s = T.normalizeStory({ choices: { c1: 5, c2: 1, c3: ['nurse', 'x', 'nurse'], c9: '1' }, accused: { q1: 'prank5', q2: 'nope', q3: 'principal' }, clock: 'x', confront: { vice: 1, bogus: 1 } });
  assert.deepEqual(s.choices, { c2: 1, c3: ['nurse'] });
  assert.equal(s.accused, null); assert.equal(s.clock, 0); assert.deepEqual(s.confront, { vice: true });
  assert.deepEqual(T.fromLegacy({ final: 'A' }).choices, {});
  assert.deepEqual(T.normalizeStory(null).choices, {});
});

// ── story v2 남은 것: 진행 시계 · 수첩 '선택' 쪽 · 장 끝 정리 · 장 고르기 ──
test('진행 시계: 장 시작 시각보다 이르지 않고, 한 번 지난 시각으로 되돌아가지 않는다', () => {
  assert.equal(T.fmtClock(T.progressClock(0, 1, 0, 3)), '17:50');
  assert.equal(T.fmtClock(T.progressClock(0, 3, 0, 4)), '19:50', '옛 세이브(clock 0) → 그 장의 시작');
  assert.equal(T.progressClock(T.clockFor(2, 3, 3), 2, 1, 3), T.clockFor(2, 3, 3), '하위 목표가 줄어도 시계는 그대로');
  let m = 0;
  for (let ch = 1; ch <= 6; ch++) for (let d = 0; d <= 3; d++) { const n = T.progressClock(m, ch, d, 3); assert.ok(n >= m); m = n; }
  assert.equal(T.fmtClock(m), '23:40');
  assert.ok(T.progressClock(99999, 6, 3, 3) <= 24 * 60);
});

test("수첩 '선택': 오지 않은 선택은 이름도 결과도 없고, 고른 것만 결과 · 드러나기 전엔 숨김(shown:false)", () => {
  const w = world([]);
  let s = T.newStory();
  let L = T.choiceLog(s, w);
  assert.equal(L.length, T.CHOICE_IDS.length);
  assert.ok(L.filter(r => r.ch > 1).every(r => !r.reached && r.picked == null && !r.results.length && !r.locked.length), '1장에서 뒤 장은 잠잠');
  s = T.applyChoice(s, 'c1', 0);
  L = T.choiceLog(s, w);
  assert.deepEqual(L[0].results, [{ key: 0, shown: false }], 'C1 ① 결과는 교감 쪽지 전엔 ?');
  assert.deepEqual(T.choiceLog(s, world(['n_vice_memo']))[0].results, [{ key: 0, shown: true }]);
  s = T.applyChoice(s, 'c2', 0); s.seenCh = 2;
  assert.equal(T.choiceLog(s, w)[1].results[0].shown, false, 'C2 ① 은 타이머 칸을 볼 때까지 ?');
  s = T.reveal(s, 'c2');
  assert.equal(T.choiceLog(s, w)[1].results[0].shown, true);
  s.seenCh = 4;
  const c4 = T.choiceLog(s, w).find(r => r.id === 'c4');
  assert.ok(c4.reached && c4.picked == null);
  assert.deepEqual(c4.locked, [{ opt: 1, reason: 'distrust' }], '잠긴 선택지는 이유와 함께');
  s = T.applyChoice(s, 'c5', 1);
  assert.equal(T.choiceLog(s, w).find(r => r.id === 'c5').results[0].shown, false, 'C5 는 결말까지 ?');
  assert.equal(T.choiceLog(T.reveal(s, 'end'), w).find(r => r.id === 'c5').results[0].shown, true);
  const c10 = T.choiceLog(T.reveal(s, 'end'), w).find(r => r.id === 'c10');
  assert.ok(c10.reached && c10.locked.length === 1 && c10.locked[0].reason === 'unknown', '1012 는 결말 뒤에 한 줄로만');
  assert.ok(!T.choiceLog(s, w).find(r => r.id === 'c10').reached, '1012 는 결말 전엔 오지 않은 선택');
});

test('C3: 고른 어른마다 결과 · 고른 어른은 잠김 목록에 없다 · 2회차 세 통', () => {
  const s = T.applyChoice(T.newStory(), 'c3', ['dean', 'nurse', 'pe']);
  s.seenCh = 3;
  const r = T.choiceLog(s, world(['n3', 'tape1'])).find(x => x.id === 'c3');
  assert.deepEqual(r.results.map(x => [x.key, x.shown]), [['dean', false], ['nurse', true], ['pe', true]]);
  assert.ok(!r.locked.some(x => ['dean', 'nurse', 'pe'].includes(T.ADULT_IDS[x.opt])));
  assert.equal(T.choiceLog(s, world(['n3', 'tape5'])).find(x => x.id === 'c3').results[0].shown, true, '권오현 테이프를 찾으면');
  assert.equal(T.c3Calls(false), 2); assert.equal(T.c3Calls(true), 3);
});

test('장 끝 정리: 그 장에서 고른 것만 · 고발(C7)은 확정/보류', () => {
  let s = T.applyChoice(T.applyChoice(T.newStory(), 'c4', 2), 'c5', 0);
  assert.deepEqual(T.chapterChoices(s, world([]), 4).map(r => r.id), ['c4', 'c5']);
  assert.deepEqual(T.chapterChoices(s, world([]), 2), []);
  s = T.applyChoice(s, 'c7', { hold: true });
  assert.deepEqual(T.chapterChoices(s, world([]), 6).map(r => [r.id, r.picked]), [['c7', 'hold']]);
});

test('세이브 정규화: reveal 은 아는 값만, 중복 없이', () => {
  const s = T.normalizeStory({ reveal: ['c2', 'x', 'end', 'c2', 3] });
  assert.deepEqual(s.reveal, ['c2', 'end']);
  assert.deepEqual(T.normalizeStory({}).reveal, []);
});
