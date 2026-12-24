// 동행 주인공(companion.js) — 대사 고르기 · 대화 · 발자취 · 판정 (브라우저 없이)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { REMARKS, pickRemark, newRemarkMem, placeKind, talkAnswer, TALK_TOPICS, minaTalkAnswer, allCompanionStrings, createTrail, trailPush, trailAdvance, trailNearest, compSpeed, unseenFrom, insideBoxes, otherChar } from '../companion.js';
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
  // 새 단서는 혼잣말이 아니라 바로 하는 반응(REACTIONS.clue) — companionAI.test.mjs
  assert.equal(pickRemark({ ...base, minaFound: true }, newRemarkMem(), 0, 'jihun').id, 'mina_found');
});

test('placeKind maps room names', () => {
  assert.equal(placeKind('방송실'), 'bcast'); assert.equal(placeKind('본관 2층 복도'), 'corridor'); assert.equal(placeKind('1-1 교실'), 'classroom');
  assert.equal(placeKind('학교 밖'), 'outside'); assert.equal(placeKind('경비실'), 'guard'); assert.equal(placeKind(''), '');
});

test('talk: every topic answers, Mina backstory is gated by progress (no spoilers)', () => {
  for (const w of ['seoyeon', 'jihun']) for (const t of TALK_TOPICS) if (t.id !== 'bye') assert.ok(talkAnswer(t.id, { ...base, where: '방송실', main: '1-1 교실에서 캠코더 찾기', loc: '1-1 교실' }, w).length > 0, t.id);
  const ch1 = talkAnswer('mina', base, 'seoyeon')[0]; assert.match(ch1, /1학년 1반/); assert.doesNotMatch(ch1, /2008년 10월 12일|윤하늘|다섯/);
  assert.match(talkAnswer('mina', { ...base, ch: 2 }, 'seoyeon')[0], /2008년 10월 12일/);
  assert.doesNotMatch(talkAnswer('mina', { ...base, ch: 2 }, 'seoyeon')[0], /다섯/);
  assert.match(talkAnswer('mina', { ...base, ch: 3 }, 'jihun')[0], /다섯/);
  assert.match(talkAnswer('mina', { ...base, minaFound: true, ch: 6 }, 'jihun')[0], /찾았어/);
  for (const w of ['seoyeon', 'jihun']) for (let ch = 1; ch <= 6; ch++) assert.doesNotMatch(talkAnswer('mina', { ...base, ch }, w)[0], /다 뭔가 알고|다들 입을 다물/, 'no conclusion before the evidence');
  assert.match(minaTalkAnswer('night', { ch: 4 })[0], /그날 밤 난 여기 없었어/);   // 민아는 목격자가 아니다
  const h = talkAnswer('hint', { ...base, main: '경비실 일지 확인', loc: '경비실' }, 'seoyeon'); assert.equal(h[0], '지금 할 일은 이거야. 경비실 일지 확인'); assert.equal(h[1], '경비실 쪽으로 가 보자.');
  assert.deepEqual(talkAnswer('clues', { ...base, clues: ['쪽지 1', '회의록'] }, 'jihun').slice(-1), ['제일 최근에 찾은 건 「회의록」. 그게 마음에 걸려.']);
  assert.notEqual(talkAnswer('small', base, 'seoyeon', 0)[0], talkAnswer('small', base, 'seoyeon', 1)[0]);
});

test('every companion string has en/ja/zh translations', () => {
  const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(fs.readFileSync(new URL(`../lang/${l}.json`, import.meta.url), 'utf8'))]));
  const miss = []; for (const s of allCompanionStrings()) for (const l of ['en', 'ja', 'zh']) if (!L[l][s]) miss.push(l + ': ' + s);
  assert.deepEqual(miss, []);
});

test('trail: keeps the height of a stand or pool deck on the same floor', () => {
  const T = createTrail(50); for (let i = 0; i <= 8; i++) trailPush(T, 0, i, 0, Math.min(1.6, i * .4)); const o = { i: 0, f: 0, x: 0, z: 0, y: 0 }; trailAdvance(T, o, 8); assert.equal(o.f, 0); assert.ok(Math.abs(o.y - 1.6) < .05, 'climbs with the player: ' + o.y); assert.ok(!T.pts.slice(1).some(p => p.jump), 'steps are not jumps');
});
test('trail: follows only where the player walked, stops at jumps (floor change / elevator)', () => {
  const T = createTrail(50);
  for (let i = 0; i <= 10; i++) trailPush(T, 0, i, 0, 0);
  trailPush(T, 0, 10, 2.5, 0); trailPush(T, 0, 10, 5, 0);   // 모퉁이: 벽을 돌아간 길
  trailPush(T, 4, 30, 30, 0);  // 다른 층(지하)으로 넘어감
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

// ── 동행 모드의 무전 장면 (partnerRadio.js PARTNER_SCENES_IP) · 엔딩 문장 (story.js COMP_TEXT) · 설정 ──
test('companion mode: radio scenes become in-person lines with the same shape, no radio framing', async () => {
  const { PARTNER_SCENES, PARTNER_SCENES_IP, IP_LINES, inPersonReply, partnerIPStrings, RADIO_L } = await import('../partnerRadio.js');
  const { MINA_LINES } = await import('../npcMind.js');
  assert.deepEqual(Object.keys(PARTNER_SCENES_IP).sort(), Object.keys(PARTNER_SCENES).sort(), 'same scenes (FL.prDone names unchanged)');
  for (const [sc, v] of Object.entries(PARTNER_SCENES_IP)) for (const p of ['s', 'j']) {
    assert.equal(v[p].length, PARTNER_SCENES[sc][p].length, sc + p + ' same line count (pr_ ids unchanged)');
    v[p].forEach(([who, t], i) => { assert.equal(who, PARTNER_SCENES[sc][p][i][0], 'same speaker'); assert.ok(!/무전|들려\?|바깥에서 망|금방 갈게|십 분마다 연락/.test(t), sc + ': ' + t); });
  }
  assert.ok(PARTNER_SCENES.start.s[0][1].includes('무전기'), 'radio original untouched');
  const g = inPersonReply({ key: 'g', text: MINA_LINES.radio_open_2[0], topic: 'greet' }); assert.equal(g.text, IP_LINES.open2);
  const w = inPersonReply({ key: 'p:교무실', text: 'x' }, '교무실'); assert.equal(w.text, '여기 교무실잖아. 여기선 서두르지 말자.');
  const h = inPersonReply({ key: 'h', text: RADIO_L.ch[1][1], intro: MINA_LINES.radio_stuck[0], tier: 2 }); assert.equal(h.text, RADIO_L.ch[1][1], 'hint text kept'); assert.equal(h.intro, IP_LINES.stuck); assert.equal(h.tier, 2);
  const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(fs.readFileSync(new URL(`../lang/${l}.json`, import.meta.url), 'utf8'))]));
  const miss = []; for (const s of partnerIPStrings()) for (const l of ['en', 'ja', 'zh']) if (!L[l][s]) miss.push(l + ': ' + s);
  assert.deepEqual(miss, []);
});

test('companion mode: ending / gate texts swap only when on, all translated', async () => {
  const { COMP_TEXT, compText, FINAL_EPI } = await import('../story.js');
  assert.equal(compText(FINAL_EPI.B, false), FINAL_EPI.B); assert.notEqual(compText(FINAL_EPI.B, true), FINAL_EPI.B); assert.equal(compText('아무 문장', true), '아무 문장');
  const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(fs.readFileSync(new URL(`../lang/${l}.json`, import.meta.url), 'utf8'))]));
  const miss = []; for (const s of Object.values(COMP_TEXT)) for (const l of ['en', 'ja', 'zh']) if (!L[l][s]) miss.push(l + ': ' + s);
  assert.deepEqual(miss, []);
});

test('setting: companion defaults on, persisted as boolean', async () => {
  globalThis.localStorage ||= { getItem: () => null, setItem() {} };
  const { DEF, parseSET } = await import('../settings.js');
  assert.equal(DEF.companion, true);
  assert.equal(parseSET('{}').companion, true); assert.equal(parseSET('{"companion":false}').companion, false); assert.equal(parseSET('{"companion":"x"}').companion, true);
});
