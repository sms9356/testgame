// 추리 보드 — 카드 발견 · 빨간 실 연결 · 추리 질문 · 세이브 정규화 · 번역
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { CARDS, LINKS, DEDUCTIONS, makeCtx, foundCards, normalizeBoard, tryLink, deductionStatus, answerDeduction, newCardIds, markCardsSeen, boardSummary, LINK_REWARD_EVERY, linkOf } from '../deductionBoard.js';
import { NOTES } from '../story.js';
import { NOTES_V2 } from '../storyV2.js';

const TAPE_SRC = ['world.js', 'story.js'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('');   // recorders placed in the school

const ctxOf = (docs, flags = {}, got = []) => makeCtx({ docs: docs.map(id => ({ id })), flags, got });

test('카드는 찾은 것만 보인다 · 빈 진행엔 카드가 없다', () => {
  assert.equal(foundCards(makeCtx()).length, 0);
  const c = ctxOf(['n7'], { cam: true });
  const ids = foundCards(c).map(x => x.id).sort();
  assert.deepEqual(ids, ['cam', 'l_pump', 'n7', 'p_haneul', 'p_mina'].sort());
  assert.ok(foundCards(ctxOf([], {}, [false, true])).some(x => x.id === 'ev'));
});

test('데이터 무결성: 연결 · 질문의 카드 id 가 모두 있고, 문서 조건은 실제 문서다', () => {
  const ids = new Set(CARDS.map(c => c.id));
  for (const l of LINKS) { assert.ok(ids.has(l.a) && ids.has(l.b), l.a + '|' + l.b); }
  for (const d of DEDUCTIONS) for (const s of d.slots) for (const a of s.ans) assert.ok(ids.has(a), d.id + ':' + a);
  for (const c of CARDS) for (const n of c.need) if (n.startsWith('doc:') && !/^doc:(ts_|q4b)/.test(n)) assert.ok(NOTES[n.slice(4)] || NOTES_V2[n.slice(4)] || (n.startsWith('doc:tape') && TAPE_SRC.includes(`'${n.slice(4)}'`)), n);
});

test('빨간 실: 맞는 연결은 저장 · 틀린 연결은 저장 안 함(벌칙 없음) · 4개마다 건전지', () => {
  const c = ctxOf(['n7', 'nx_slip', 'n2', 'n8', 'n24', 'n23', 'nx_guard98']);
  let s = normalizeBoard(null);
  let r = tryLink(s, 'n7', 'n2', c); assert.equal(r.ok, false); assert.equal(r.why, 'wrong'); assert.deepEqual(r.state.links, []);
  r = tryLink(s, 'n7', 'l_pump', c); assert.ok(r.ok && r.first && !r.reward); s = r.state;
  r = tryLink(s, 'l_pump', 'n7', c); assert.ok(r.ok && !r.first); assert.equal(r.state.links.length, 1);   // 방향 없음 · 중복 없음
  r = tryLink(s, 'n8', 'n_timer', c); assert.equal(r.why, 'unknown');   // 못 찾은 카드
  for (const [a, b] of [['nx_slip', 'l_pump'], ['n2', 'n8'], ['n23', 'n24']]) { r = tryLink(s, a, b, c); assert.ok(r.ok); s = r.state; }
  assert.equal(s.links.length, LINK_REWARD_EVERY); assert.deepEqual(r.reward, { battery: 1 }); assert.equal(s.lr, 1);
  r = tryLink(s, 'n24', 'p_dean', c); assert.ok(r.ok && !r.reward);
  assert.equal(linkOf('x', 'y'), null);
});

test('추리 질문: 장 · 카드로 잠금, 틀리면 칸별 피드백, 맞히면 보상 1회', () => {
  const d = DEDUCTIONS.find(x => x.id === 'night');
  const few = ctxOf(['n21', 'n7']), all = ctxOf(['n21', 'n7', 'n2', 'n8']);
  assert.equal(deductionStatus(d, null, all, 1).st, 'locked');      // 제1장
  assert.equal(deductionStatus(d, null, few, 3).st, 'locked');      // 카드 부족
  assert.equal(deductionStatus(d, null, all, 2).st, 'open');
  let r = answerDeduction(null, 'night', ['n21', 'n7'], all, 2); assert.equal(r.why, 'empty');
  r = answerDeduction(null, 'night', ['n21', 'n2', 'n7', 'n8'], all, 2); assert.equal(r.ok, false); assert.deepEqual(r.right, [true, false, false, true]); assert.deepEqual(r.state.solved, []);
  r = answerDeduction(null, 'night', ['n21', 'n7', 'n2', 'n8'], all, 2); assert.ok(r.ok && r.first); assert.deepEqual(r.reward, { battery: 1 });   // 체력 · 구급상자는 없앴다 (추리 장르)
  const r2 = answerDeduction(r.state, 'night', ['n21', 'n7', 'n2', 'n8'], all, 2); assert.ok(r2.ok && !r2.first && !r2.reward);
  assert.equal(deductionStatus(d, r.state, all, 2).st, 'solved');
  assert.equal(answerDeduction(null, 'night', ['n21', 'n7', 'n2', 'n8'], all, 1).why, 'locked');
  assert.equal(answerDeduction(null, 'nope', [], all, 6).why, 'none');
});

test('세이브: 옛 세이브(없음) · 손상 값 · 모르는 id 를 견딘다', () => {
  assert.deepEqual(normalizeBoard(undefined), { v: 1, links: [], solved: [], seen: [], lr: 0 });
  assert.deepEqual(normalizeBoard([1, 2]).links, []);
  const s = normalizeBoard({ links: ['l_pump|n7', 'n7|l_pump', 'bad|x', 5], solved: ['night', 'zzz'], seen: ['n7', 'nope'], lr: 'x' });
  assert.deepEqual(s.links, ['l_pump|n7']); assert.deepEqual(s.solved, ['night']); assert.deepEqual(s.seen, ['n7']); assert.equal(s.lr, 0);
  assert.deepEqual(normalizeBoard(JSON.parse(JSON.stringify(s))), s);
});

test('새 카드 표시 · 요약', () => {
  const c = ctxOf(['n7']);
  assert.deepEqual(newCardIds(null, c).sort(), ['l_pump', 'n7', 'p_haneul']);
  const s = markCardsSeen(null, foundCards(c)); assert.deepEqual(newCardIds(s, c), []);
  const m = boardSummary(s, c, 2); assert.equal(m.cards, 3); assert.equal(m.total, CARDS.length); assert.equal(m.fresh, 0);
});

test('추리 보드 문구는 en · ja · zh 사전에 모두 있다', () => {
  const src = ['deductionBoard.js', 'boardUI.js'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n').replace(/\/\/[^\n'`]*$/gm, '')).join('\n');
  const lits = (src.match(/(['`])((?:(?!\1)[^\n\\$])*[가-힣](?:(?!\1)[^\n\\$])*)\1/g) || []).map(s => s.slice(1, -1));
  // 화면에선 글자 조각(태그 사이) 단위로 번역된다 → 태그로 자르고 앞뒤 기호 · 이모지를 뗀 조각이 사전 키
  for (const m of src.matchAll(/>([^<>$`'{}]*[가-힣][^<>$`'{}]*)</g)) lits.push(m[1]);   // 템플릿 안 태그 사이 글자
  const keys = new Set(lits.flatMap(s => s.split(/<[^>]*>/)).map(s => s.trim()).filter(s => /[가-힣]/.test(s)));
  assert.ok(keys.size > 80, 'keys ' + keys.size);
  for (const lang of ['en', 'ja', 'zh']) {
    const d = JSON.parse(fs.readFileSync(new URL(`../lang/${lang}.json`, import.meta.url), 'utf8'));
    const miss = [...keys].filter(k => !d[k] && !d[k.replace(/^[^\p{L}“"']+/u, '').trim()]);
    if (process.env.BOARD_KEYS) fs.writeFileSync(process.env.BOARD_KEYS, JSON.stringify(miss, null, 1));
    assert.deepEqual(miss, [], lang);
  }
});
