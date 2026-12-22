// 이야기 보수 (v555): 결말 · 방송이 실제 고발을 따르고, 기록끼리 어긋나지 않는다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const S = await import('../storyState.js'), V = await import('../storyV2.js'), ST = await import('../story.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(read(`lang/${l}.json`))]));
const right = Object.fromEntries(S.ACCUSE_IDS.map(q => [q, S.ACCUSE[q].ans])), wrongs = S.ACCUSE_IDS.flatMap(q => S.ACCUSE[q].opts.filter(o => o !== S.ACCUSE[q].ans).map(o => ({ ...right, [q]: o })));

test('결말 글은 플레이어가 한 일과 맞는다', () => {
  const T = V.ENDING_TEXT;
  assert.equal(S.endingVariant('E0', null), 'none'); assert.equal(S.endingVariant('E0', right), ''); assert.doesNotMatch(T.E0.none, /답은 맞았다/);
  assert.equal(S.endingVariant('E3', right), 'right'); assert.equal(S.endingVariant('E3', { hold: true }), ''); assert.doesNotMatch(T.E3.right, /지목하지 않았다/);
  for (const a of wrongs) assert.equal(S.endingVariant('E2', a), a.q2 === 'guard' ? '' : 'other');
  for (const id of ['E1', 'E4', 'E5']) for (const a of [null, right, { hold: true }, ...wrongs]) assert.equal(S.endingVariant(id, a), '');
});
test('방송 원고: 바르게 고발했을 때만 두 어른의 이름을 읽는다', () => {
  assert.equal(S.airKind(right), 'right'); assert.equal(S.airKind({ hold: true }), 'hold'); for (const a of wrongs) assert.equal(S.airKind(a), 'wrong');
  for (const k of ['hold', 'wrong']) assert.doesNotMatch(V.CHOICE_TEXT.air[k], /권오현|한경수/);
  assert.match(read('game.js'), /air!=='right'\)\{storySub\(CHOICE_TEXT\.air\[air\]/);
});
test('재수사가 시작된 결말에는 묻혔다는 후일담이 나오지 않는다', () => {
  const E = JSON.stringify([ST.ENDING_EPILOGUE.record, ST.ENDING_SHOT.record, ST.creditCaptions('record', 'A')]);
  assert.doesNotMatch(E, /특이사항 없음|서랍 속|적히지 않았다/); assert.ok(!ST.ENDING_STINGER.record); assert.match(read('game.js'), /end === 'normal' && ep !== 'record'/);
});
test('하늘은 찾는 중인 사람으로만 적는다', () => {
  for (const f of ['game.js', 'story.js', 'storyV2.js', 'roomEvents.js']) assert.doesNotMatch(read(f), /1990 – 2008|유가족|유족|추모 방송|국화가 놓인|하얀 국화/, f);
});
test('기록끼리 맞는다: 진열장 자리 · 열쇠 시각 · 1012 번호 · 날짜', () => {
  const s = read('story.js'), g = read('game.js');
  assert.match(s, /별관 3층 전시 공간 — 교장/); assert.match(s, /22:55경\) 열쇠를 찾으러/); assert.match(g, /펌프실 열쇠 \(교무실 보관분\)/);
  assert.equal((g.match(/num: ?'[^']*1012'/g) || []).length, 1, '끝자리 1012 는 이름 없는 문자 하나뿐');
  assert.doesNotMatch(s, /문자를 보낸 것도 저였습니다/); assert.doesNotMatch(g, /<b>1[01]\.(2\d|0\d)<\/b> 「/); assert.doesNotMatch(g, /교무부장 선생님 지시로 펌프실/);
});
test('새 글은 영어 · 일본어 · 중국어가 모두 있다', () => {
  const T = V.ENDING_TEXT, A = V.CHOICE_TEXT.air, list = [T.E0.none, T.E2.other, T.E3.right, A.hold, A.wrong, V.CHOICE_TEXT.c4.text, V.NOTES_V2.n_vice_memo.text.split('<br>')[0], ST.CHAPTER_BEATS[2].cliff, ST.CHAPTER_BEATS[3].cliff, ...Object.values(ST.ENDING_SHOT).flatMap(x => [x.meta, x.body]), ...['true', 'normal', 'record', 'scape'].flatMap(k => ST.ENDING_EPILOGUE[k].flatMap(c => [c.meta, c.head, c.body])), ...ST.creditCaptions('record', 'A'), ST.NOTES ? '' : ''].filter(Boolean);
  for (const t of list) for (const l in L) assert.ok(L[l][t] && !/[가-힣]/.test(L[l][t]), `${l}: ${t.slice(0, 60)}`);
});
