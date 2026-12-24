// 스토리 결합 요소 — 모순 지적(추리 'doors') · 다섯 책임자 장부 · 추리 결론 → 엔딩 후일담
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
import { DEDUCTIONS, makeCtx, tryLink, answerDeduction, deductionStatus, boardEpilogue, normalizeBoard, EPI_HEAD, EPI_NONE } from '../deductionBoard.js';
import { CULPRITS, evidenceLedger, ledgerStepText, contradictionState, buildMissionGroups } from '../mysteryMissions.js';
import { NOTES, TIMELINE, VO } from '../story.js';
// world.js 는 무거워서 import 하지 않고 KEY_NAMES 줄만 읽는다
const KEY_NAMES = JSON.parse(/export const KEY_NAMES = (\[[^\]]*\]);/.exec(fs.readFileSync(new URL('../world.js', import.meta.url), 'utf8'))[1].replace(/'/g, '"'));

const ctxOf = ids => makeCtx({ docs: ids.map(id => ({ id })) });
const objective = { main: 'x', subs: [], loc: null };

test('모순 지적: 두 기록을 실로 이으면 지적, 도면(q4c)으로 둘 다 사실인 이유를 밝히면 해결', () => {
  const d = DEDUCTIONS.find(x => x.id === 'doors');
  assert.ok(d && d.slots.length === 3 && d.epi);
  const two = ctxOf(['n23', 'n24']), all = ctxOf(['n23', 'n24', 'q4c']);
  assert.equal(deductionStatus(d, null, two, 3).st, 'locked');          // 도면 카드가 없으면 질문이 열리지 않는다
  assert.equal(deductionStatus(d, null, all, 2).st, 'locked');          // 제3장부터
  assert.equal(deductionStatus(d, null, all, 3).st, 'open');
  let r = answerDeduction(null, 'doors', ['n24', 'n23', 'q4c'], all, 3); assert.equal(r.ok, false); assert.deepEqual(r.right, [false, false, true]);
  r = answerDeduction(null, 'doors', ['n23', 'n24', 'q4c'], all, 3); assert.ok(r.ok && r.first); assert.deepEqual(r.reward, { battery: 1 });
  // 세이브 상태(FL.board) → 특별 미션 진행: 지적만 / 지적 + 해결
  let s = tryLink(null, 'n23', 'n24', two).state;
  assert.deepEqual(contradictionState({ board: s }), { pointed: true, solved: false, n: 1, total: 2, done: false });
  s = answerDeduction(s, 'doors', ['n23', 'n24', 'q4c'], all, 3).state;
  assert.equal(contradictionState({ board: normalizeBoard(JSON.parse(JSON.stringify(s))) }).done, true);
  assert.equal(contradictionState({}).done, false); assert.equal(contradictionState({ board: 'bad' }).n, 0);   // 옛 세이브 · 손상 값
  assert.ok(NOTES.q4c && TIMELINE.some(e => e.need === 'q4c'));
});

test('특별 미션: 진술 대조는 문서만 읽어서는 끝나지 않고, 다음 할 일을 알려 준다', () => {
  const g = buildMissionGroups({ flags: {}, documents: [{ id: 'n23' }, { id: 'n24' }], objective });
  const c = g[2].items.find(x => x.id === 'contradiction');
  assert.equal(c.done, false); assert.equal(c.progress, '0/2'); assert.match(c.where, /빨간 실/);
  const g2 = buildMissionGroups({ flags: { board: { links: ['n23|n24'] } }, documents: [{ id: 'n23' }, { id: 'n24' }], objective });
  const c2 = g2[2].items.find(x => x.id === 'contradiction');
  assert.equal(c2.progress, '1/2'); assert.match(c2.where, /도면/); assert.deepEqual(c2.steps.map(s => s.done), [true, false]);
});

test('다섯 책임자 장부: 구역 순서는 증거(got) 순서와 같고, 단서 → 회수 → 진술 3단계', () => {
  assert.deepEqual(CULPRITS.map(c => c.room), KEY_NAMES);
  for (const c of CULPRITS) for (const id of [...c.hint, ...c.word]) assert.ok(NOTES[id] || VO[id], id);   // 실제 문서 · 테이프(VO) id
  let L = evidenceLedger();
  assert.equal(L.started, false); assert.equal(L.stages, 0); assert.equal(L.total, 15);
  L = evidenceLedger({ documents: [{ id: 'n19' }] });   // 도서실 단서만
  assert.equal(L.started, true); assert.deepEqual(L.rows.map(r => r.stage), [0, 1, 0, 0, 0]);
  L = evidenceLedger({ got: [false, false, true], documents: ['q7a'] });   // 과학실: 회수하면 단서는 자동 · 진술까지 → 완료
  assert.deepEqual(L.rows[2], { ...CULPRITS[2], hint: true, ev: true, word: true, stage: 3, done: true });
  assert.equal(L.evidence, 1); assert.equal(L.done, 1);
  assert.ok(ledgerStepText(L.rows[2]).startsWith(`${CULPRITS[2].who} · ${CULPRITS[2].room} — `)); assert.equal((ledgerStepText(L.rows[2]).match(/✓/g) || []).length, 3);
  for (const c of CULPRITS) { const row = ev => ledgerStepText({ ...c, hint: true, ev, word: false }); assert.ok(row(true).includes(c.orig) && row(true).includes(c.fault)); assert.ok(!row(false).includes(c.orig) && !row(false).includes(c.fault)); }   // orig and fault stay hidden until the original is found
  assert.equal(new Set(CULPRITS.map(c => c.name)).size, 5);
  assert.equal(evidenceLedger({ got: 'bad', documents: null }).stages, 0);
  assert.equal(evidenceLedger({ documents: [{ id: 'n22' }] }).started, true);   // 서약서 — 다섯 이름을 알게 된다
  const g = buildMissionGroups({ flags: {}, documents: [{ id: 'n19' }], objective, got: [true] });
  const five = g[2].items.find(x => x.id === 'five');
  assert.equal(five.progress, '3/15'); assert.equal(five.steps.length, 5); assert.equal(five.started, true);
});

test('엔딩 후일담: 풀어 낸 추리만 결말 화면에 남고, 결말마다 머리말이 다르다', () => {
  assert.ok(DEDUCTIONS.every(d => typeof d.epi === 'string' && d.epi.length > 8));
  let e = boardEpilogue(null, 'true');
  assert.deepEqual(e.lines, [EPI_NONE]); assert.equal(e.solved, 0); assert.equal(e.head, EPI_HEAD.true);
  e = boardEpilogue({ solved: ['key', 'night', 'zzz'] }, 'cover');
  assert.deepEqual(e.lines, [DEDUCTIONS.find(d => d.id === 'night').epi, DEDUCTIONS.find(d => d.id === 'key').epi]);   // DEDUCTIONS 순서 · 모르는 id 무시
  assert.equal(e.head, EPI_HEAD.cover); assert.equal(e.total, DEDUCTIONS.length);
  assert.equal(boardEpilogue({}, 'weird').head, EPI_HEAD.normal);
  assert.notEqual(EPI_HEAD.true, EPI_HEAD.normal); assert.notEqual(EPI_HEAD.normal, EPI_HEAD.cover);
});

const src = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
test('game.js 연결: 결말 화면 · 퀘스트 일지 · 증거 획득 알림이 새 장부/보드를 쓴다', () => {
  const win = src.slice(src.indexOf('async function winGameV2() {'), src.indexOf('function enterLocker('));
  assert.equal((win.match(/endBoardHTML\(E === 'E3' \? 'record' : end\)/g) || []).length, 1);
  assert.match(src, /buildMissionGroups\(\{[^}]*got\}\)/);
  assert.match(src, /CULPRITS\[it\.idx\]/);
  assert.match(src, /'⚠ 증언 불일치', `[^`]*추리 보드/);   // 진술이 어긋나면 보드에서 지적하라고 안내
  // endBoardHTML 은 저장 상태만 읽어 HTML 을 만든다 (vm 으로 실행)
  const fn = src.slice(src.indexOf('function endBoardHTML(end) {'), src.indexOf('async function winGame() {'));
  const ctx = { FL: { board: { solved: ['doors'] } }, got: [true, false, false, false, false], docs: [{ id: 'tape5' }], boardEpilogue, evidenceLedger };
  vm.createContext(ctx); vm.runInContext(fn, ctx);
  const h = ctx.endBoardHTML('true');
  assert.ok(h.includes(EPI_HEAD.true) && h.includes(DEDUCTIONS.find(d => d.id === 'doors').epi) && h.includes('1 / ' + DEDUCTIONS.length));
  assert.match(h, />\S+ \S+ \S+ 1\S/); assert.ok(ctx.endBoardHTML('record').includes(EPI_HEAD.record));
  assert.equal(vm.runInContext('FL = null; endBoardHTML("normal")', ctx), '');   // 망가진 상태에서도 결말 화면을 막지 않는다
});

test('정리: 삭제한 귀신 빈 함수 · 죽은 분기 · 중복 import 가 다시 생기지 않는다', () => {
  for (const n of ['ghostRelocate', 'ghostTick', 'activateGhost', 'showApparition']) assert.ok(!new RegExp(`\\b${n}\\b`).test(src), n);
  assert.ok(!/if \(false\)/.test(src));
  assert.equal((src.match(/from '\.\/voice\.js\?v=\d+'/g) || []).length, 1);
  assert.equal((src.match(/from '\.\/audio\.js\?v=\d+'/g) || []).length, 1);
});
