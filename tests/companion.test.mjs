// 동행 주인공(companion.js) — 대사 고르기 · 대화 · 발자취 · 판정 (브라우저 없이)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { REMARKS, pickRemark, newRemarkMem, placeKind, talkAnswer, TALK_TOPICS, allCompanionStrings, createTrail, trailPush, trailAdvance, trailNearest, compSpeed, unseenFrom, insideBoxes, otherChar } from '../companion.js';
import { SPEED } from '../moveFeel.js';

const base = { ch: 1, main: '', loc: '', where: '', clues: [], cam: false, minaFound: false, keys: 0, inside: true, light: true, battery: 80, late: false, idle: 0 };

test('companion is the protagonist the player did not pick', () => {
  assert.equal(otherChar('jihun'), 'seoyeon'); assert.equal(otherChar('seoyeon'), 'jihun');
});

test('remarks: context-aware, voiced per character, throttled, place lines once per room', () => {
  const m = newRemarkMem();
  const r1 = pickRemark({ ...base, where: '방송실' }, m, 100, 'seoyeon');
  assert.equal(r1.id, 'enter');   // 처음 건물 안: 들어왔다는 말이 먼저
  assert.equal(pickRemark({ ...base, where: '방송실' }, m, 110, 'seoyeon'), null, 'gap throttles');
  const r2 = pickRemark({ ...base, where: '방송실' }, m, 140, 'seoyeon');
  assert.equal(r2.id, 'p_bcast'); assert.match(r2.text, /방송실/);
  assert.equal(pickRemark({ ...base, where: '방송실' }, m, 300, 'seoyeon'), null, 'same room is not commented twice');
  const j = pickRemark({ ...base, where: '2층 복도' }, newRemarkMem(), 0, 'jihun');
  assert.equal(j.text, REMARKS.find(r => r.id === 'enter').j);
  assert.equal(pickRemark({ ...base, newClue: true, where: '' }, (() => { const q = newRemarkMem(); q.said.enter = 0; return q; })(), 100, 'seoyeon').id, 'clue');
  assert.equal(pickRemark({ ...base, minaFound: true }, newRemarkMem(), 0, 'jihun').id, 'mina_found');
});

test('placeKind maps room names', () => {
  assert.equal(placeKind('방송실'), 'bcast'); assert.equal(placeKind('본관 2층 복도'), 'corridor'); assert.equal(placeKind('1-1 교실'), 'classroom');
  assert.equal(placeKind('학교 밖'), 'outside'); assert.equal(placeKind('경비실'), 'guard'); assert.equal(placeKind(''), '');
});

test('talk: every topic answers, Mina backstory is gated by progress (no spoilers)', () => {
  for (const w of ['seoyeon', 'jihun']) for (const t of TALK_TOPICS) if (t.id !== 'bye') assert.ok(talkAnswer(t.id, { ...base, where: '방송실', main: '1-1 교실에서 캠코더 찾기', loc: '1-1 교실' }, w).length > 0, t.id);
  const ch1 = talkAnswer('mina', base, 'seoyeon')[0]; assert.match(ch1, /1학년 1반/); assert.doesNotMatch(ch1, /1998|윤하늘|다섯/);
  assert.match(talkAnswer('mina', { ...base, ch: 2 }, 'seoyeon')[0], /1998/);
  assert.doesNotMatch(talkAnswer('mina', { ...base, ch: 2 }, 'seoyeon')[0], /다섯/);
  assert.match(talkAnswer('mina', { ...base, ch: 3 }, 'jihun')[0], /다섯/);
  assert.match(talkAnswer('mina', { ...base, minaFound: true, ch: 6 }, 'jihun')[0], /찾았어/);
  const h = talkAnswer('hint', { ...base, main: '경비실 일지 확인', loc: '경비실' }, 'seoyeon'); assert.equal(h[0], '지금 할 일은 이거야. 경비실 일지 확인'); assert.equal(h[1], '경비실 쪽으로 가 보자.');
  assert.deepEqual(talkAnswer('clues', { ...base, clues: ['쪽지 1', '회의록'] }, 'jihun').slice(-1), ['제일 최근에 찾은 건 「회의록」. 그게 마음에 걸려.']);
  assert.notEqual(talkAnswer('small', base, 'seoyeon', 0)[0], talkAnswer('small', base, 'seoyeon', 1)[0]);
});

test('every companion string has en/ja/zh translations', () => {
  const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(fs.readFileSync(new URL(`../lang/${l}.json`, import.meta.url), 'utf8'))]));
  const miss = []; for (const s of allCompanionStrings()) for (const l of ['en', 'ja', 'zh']) if (!L[l][s]) miss.push(l + ': ' + s);
  assert.deepEqual(miss, []);
});

test('trail: follows only where the player walked, stops at jumps (floor change / elevator)', () => {
  const T = createTrail(50);
  for (let i = 0; i <= 10; i++) trailPush(T, 0, i, 0, 0);
  trailPush(T, 0, 10, 2.5, 0); trailPush(T, 0, 10, 5, 0);   // 모퉁이: 벽을 돌아간 길
  trailPush(T, 5, 30, 30, 0);  // 다른 층(체육관)으로 넘어감
  const o = { i: 1, f: 0, x: 0, z: 0, y: 0 };
  trailAdvance(T, o, 12); assert.equal(o.x, 10); assert.ok(o.z > 1.9 && o.z < 2.1, 'turns the corner instead of cutting through');
  trailAdvance(T, o, 10); assert.equal(o.blockedJump, true); assert.equal(o.f, 0, 'does not cross floors by itself');
  assert.equal(trailNearest(T, 0, 3.2, .3), 3); assert.equal(trailNearest(T, 0, 50, 50), -1);
  const T2 = createTrail(5); for (let i = 0; i < 20; i++) trailPush(T2, 0, i, 0, 0); assert.equal(T2.pts.length, 5);
});

test('speed matches protagonist walk/run and stops near the player', () => {
  assert.equal(compSpeed(1.5), 0); assert.equal(compSpeed(3), SPEED.walk); assert.equal(compSpeed(9), SPEED.run);
});

test('unseen: behind the camera or occluded counts as hidden; right in front does not', () => {
  assert.equal(unseenFrom(0, 0, 0, -1, 0, -5), false);
  assert.equal(unseenFrom(0, 0, 0, -1, 0, 5), true);
  assert.equal(unseenFrom(0, 0, 0, -1, 0, -5, false), true);
  assert.equal(unseenFrom(0, 0, 0, -1, 0, -.5), false, 'too close is always seen');
});

test('insideBoxes ignores low steps, open doors and high boxes', () => {
  const cols = [{ x1: 0, x2: 2, z1: 0, z2: 2 }, { x1: 5, x2: 6, z1: 5, z2: 6, h: .2 }, { x1: 8, x2: 9, z1: 8, z2: 9, off: true }];
  assert.equal(insideBoxes(cols, 1, 1), true); assert.equal(insideBoxes(cols, 5.5, 5.5), false); assert.equal(insideBoxes(cols, 8.5, 8.5), false); assert.equal(insideBoxes(cols, 3, 3), false);
});
