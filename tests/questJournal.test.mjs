import test from 'node:test'; import assert from 'node:assert/strict';
import { maskSpoilers, normalizeQuestPrefs, togglePin, markSeen, pickTracked, unseenIds, snapshotQuests, diffQuests, progressOf } from '../questJournal.js';
import { migrate, validate, SCHEMA } from '../saveSystem.js';

const MAIN2 = '교무회의록에서 회의를 연 시각(0100)을 찾아 금고를 열어 제1비밀 증거를 확보하라';
test('puzzle codes stay hidden until the clue that reveals them is known', () => {
  assert.equal(maskSpoilers(MAIN2, []), MAIN2.replace('(0100)', '(????)'));
  assert.equal(maskSpoilers('교무실 금고(0100) 열기', new Set(['n3'])), '교무실 금고(0100) 열기');
  assert.equal(maskSpoilers('교무실 금고(0100) 열기', ['got0']), '교무실 금고(0100) 열기');
  assert.equal(maskSpoilers('다이얼 — 반려된 요청서 번호(417)', []), '다이얼 — 반려된 요청서 번호(???)');
  assert.equal(maskSpoilers('다이얼 — 반려된 요청서 번호(417)', ['n17']), '다이얼 — 반려된 요청서 번호(417)');
  assert.equal(maskSpoilers('다이얼 — 관람석 불을 끈 시각(2247)', []), '다이얼 — 관람석 불을 끈 시각(????)');
  // translated text is masked the same way; other numbers that merely contain the code are untouched
  assert.equal(maskSpoilers('Open the safe with the time the meeting opened (0100)', []), 'Open the safe with the time the meeting opened (????)');
  assert.equal(maskSpoilers('사건번호 08-1012 · 010-2481-1012 · 4170원 · 22470', []), '사건번호 08-1012 · 010-2481-1012 · 4170원 · 22470');
  assert.equal(maskSpoilers(null), '');
});

test('quest prefs normalize malformed saves and keep at most one pin', () => {
  assert.deepEqual(normalizeQuestPrefs(undefined), { v: 1, pin: null, seen: [] });
  assert.deepEqual(normalizeQuestPrefs('junk'), { v: 1, pin: null, seen: [] });
  assert.deepEqual(normalizeQuestPrefs({ pin: 42, seen: ['a', 3, 'a', null] }), { v: 1, pin: null, seen: ['a'] });
  let p = togglePin(undefined, 'sq:book'); assert.equal(p.pin, 'sq:book');
  p = togglePin(p, 'photo'); assert.equal(p.pin, 'photo');
  p = togglePin(p, 'photo'); assert.equal(p.pin, null);
  assert.deepEqual(markSeen({ seen: ['a'] }, ['a', 'b']).seen, ['a', 'b']);
});

test('pins survive a save round-trip (FL.questUI) and old saves without it load', () => {
  const save = d => JSON.parse(JSON.stringify(d));
  const base = { schemaVersion: SCHEMA, meta: { char: 'jihun', ch: 2, time: 1 }, player: { x: 0, z: 0, floor: 0, hp: 100, keys: 0 }, progress: { got: [false, false, false, false, false], FL: {}, playTime: 1 }, inv: {}, world: { items: {}, props: {}, doors: {} } };
  const FL = { questUI: togglePin(markSeen(undefined, ['sq:book']), 'sq:book') };
  const d = save({ ...base, progress: { ...base.progress, FL } });
  assert.ok(validate(d) !== false);
  const m = migrate(d, {}) || d;
  assert.deepEqual(normalizeQuestPrefs(m.progress.FL.questUI), { v: 1, pin: 'sq:book', seen: ['sq:book'] });
  const old = migrate(save(base), {}) || base;
  assert.deepEqual(normalizeQuestPrefs(old.progress.FL.questUI), { v: 1, pin: null, seen: [] });
  assert.deepEqual(normalizeQuestPrefs({ v: 99, pin: 'x', seen: ['x'], extra: 1 }), { v: 1, pin: 'x', seen: ['x'] });   // newer version: tolerant
});

const Q = (o) => ({ cat: 'side', started: true, done: false, steps: [], ...o });
test('tracker shows only a pinned, unfinished side quest; badges list unseen started quests', () => {
  const L = [Q({ id: 'main', cat: 'main', title: 'm' }), Q({ id: 'a', title: 'A' }), Q({ id: 'b', title: 'B', done: true }), Q({ id: 'c', started: false })];
  assert.equal(pickTracked(L, { pin: 'a' }).id, 'a');
  assert.equal(pickTracked(L, { pin: 'b' }), null);
  assert.equal(pickTracked(L, { pin: 'main' }), null);
  assert.equal(pickTracked(L, { pin: 'gone' }), null);
  assert.deepEqual(unseenIds(L, {}), ['a']);
  assert.deepEqual(unseenIds(L, { seen: ['a'] }), []);
});

test('quest diff emits start, step and completion events only after the first snapshot', () => {
  const a = [Q({ id: 'main', cat: 'main', title: 'M1', steps: [{ t: 's1', done: false }] }), Q({ id: 'x', title: 'X', steps: [{ t: 'x1', done: false }, { t: 'x2', done: false }] })];
  const s0 = snapshotQuests(a);
  assert.deepEqual(diffQuests(null, s0, a), []);
  const b = [Q({ id: 'main', cat: 'main', title: 'M1', steps: [{ t: 's1', done: true }] }), Q({ id: 'x', title: 'X', steps: [{ t: 'x1', done: true }, { t: 'x2', done: false }] }), Q({ id: 'y', title: 'Y' })];
  const ev = diffQuests(s0, snapshotQuests(b), b);
  assert.deepEqual(ev.map(e => e.type + ':' + e.id), ['step:main', 'step:x', 'start:y']);
  const c = [Q({ id: 'main', cat: 'main', title: 'M2' }), Q({ id: 'x', title: 'X', done: true, steps: [{ t: 'x1', done: true }, { t: 'x2', done: true }] })];
  assert.deepEqual(diffQuests(snapshotQuests(b), snapshotQuests(c), c).map(e => e.type + ':' + e.id), ['start:main', 'done:x']);
  assert.deepEqual(progressOf({ steps: [{ done: true }, { done: false }] }), { n: 1, total: 2 });
});
