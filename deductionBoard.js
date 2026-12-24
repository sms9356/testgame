// 추리 보드 — 순수 로직 (DOM 없음, node 테스트 대상)
// 찾은 문서 · 단서 · 증거 · 진행 플래그로 코르크 보드 카드를 만들고, 빨간 실 연결과 추리 질문을 판정한다.
//   · 카드는 찾은 것만 보인다 (need 중 하나라도 만족)
//   · 추리 질문은 장(ch)과 카드로 잠근다 — 잠긴 질문은 질문 문장도 보여 주지 않는다 (스포일러 방지)
//   · 상태는 세이브의 FL.board 에 저장 (버전 · 손상 허용, 옛 세이브엔 없음 → 빈 보드)
// 판정 문맥 ctx = { docs: Set|Array(문서 id), clues: Set|Array, flags: FL, got: [bool×5] }

import { BOARD_V2 as B2 } from './storyV2.js?v=563';

// kind: photo(폴라로이드) · doc(문서 쪽지) · person(인물 포스트잇) · place(장소 메모) · item(증거물)
// icon: assets/ui/<이름>.webp 가 있으면 그 이미지, 아니면 이모지
// need: 'doc:id' · 'clue:id' · 'flag:name' · 'got:i' · 'gotAny'  (하나라도 참이면 발견)
export const CARDS = [
  { id: 'cam', kind: 'photo', icon: 'bd_cam', title: '민아의 캠코더', sub: '1학년 1반 · 마지막 녹화', need: ['flag:cam'] },
  { id: 'ev', kind: 'item', icon: 'it_keypiece', title: '증거 조각', sub: '서로를 묶어 두려고 나눠 가진 원본', need: ['gotAny'] },
  { id: 'core', kind: 'item', icon: '🔏', title: '학교 직인', sub: '진열장 이름표는 “개교 기념 인장”', need: ['flag:keyhead'] },
  { id: 'record', kind: 'item', icon: 'bd_record', title: '고발 기록부', sub: '원본 조각 + 학교 직인', need: ['flag:gatekey'] },
  { id: 'n21', kind: 'doc', icon: '📄', title: '기념 방송 안내문', sub: '19:00 리허설 · 22:00 송출 점검', need: ['doc:n21'] },
  { id: 'n7', kind: 'doc', icon: '📄', title: '옥상 일지', sub: '담력 체험 — 펌프실에 가둠', need: ['doc:n7'] },
  { id: 'nx_diary98', kind: 'doc', icon: '📓', title: '수아의 일기', sub: '“겁만 주자고 한 건 나였다”', need: ['doc:nx_diary98'] },
  { id: 'nx_slip', kind: 'doc', icon: '📝', title: '문틈의 쪽지', sub: '“수아야 무서워 불 꺼졌어”', need: ['doc:nx_slip'] },
  { id: 'n23', kind: 'doc', icon: '📄', title: '방송부원 진술서', sub: '“문은 이미 열려 있었다”', need: ['doc:n23'] },
  { id: 'n24', kind: 'doc', icon: '📄', title: '경비 일지', sub: '23:30 밖에서 잠긴 문', need: ['doc:n24'] },
  { id: 'q4c', kind: 'doc', icon: '📐', title: '두 개의 문', sub: '큐시트 뒷면의 펌프실 도면', need: ['doc:q4c'] },
  { id: 'nx_guard98', kind: 'doc', icon: '📻', title: '경비 무전 수첩', sub: '“기다리라는 말을 들었다”', need: ['doc:nx_guard98'] },
  { id: 'n2', kind: 'doc', icon: '📄', title: '보건 일지', sub: '23:20 정전 · 펌프 멈춤', need: ['doc:n2'] },
  { id: 'n8', kind: 'doc', icon: '📄', title: '하교 방송 원고', sub: '끝내 나가지 못한 방송', need: ['doc:n8'] },
  { id: 'n3', kind: 'doc', icon: '📄', title: '교무회의록', sub: '“귀가 중 연락 두절”', need: ['doc:n3'] },
  { id: 'n22', kind: 'doc', icon: '📜', title: '다섯 명의 서약서', sub: '서로를 믿지 못해 받아 둔 서명', need: ['doc:n22'] },
  { id: 'n25', kind: 'doc', icon: '📄', title: '사서의 메모', sub: '대출 기록은 나중에 적었다', need: ['doc:n25'] },
  { id: 'h1', kind: 'doc', icon: '📒', title: '교장의 수첩', sub: '학교 직인을 옮긴 곳', need: ['doc:h1'] },
  { id: 'h4', kind: 'photo', icon: 'bd_cctv', title: '진열장 CCTV 기록', sub: '23:34 교장의 통화', need: ['doc:h4'] },
  { id: 'n11', kind: 'doc', icon: '📄', title: '보일러실 점검표', sub: '비상 통로 문 · 밖에서 잠가 둠', need: ['doc:n11'] },
  { id: 'n5', kind: 'doc', icon: '📄', title: '방송 장비 점검 기록', sub: '축전지 배선 · 예약 타이머', need: ['doc:n5'] },
  { id: 'n_timer', kind: 'photo', icon: 'bd_timer', title: '장비실의 카세트 타이머', sub: '23:40 · “하늘아, 오늘 밤도”', need: ['doc:n_timer'] },
  { id: 'p_haneul', kind: 'person', icon: '👤', title: '윤하늘', sub: '3학년 2반 · 방송부', need: ['doc:n7', 'doc:n8', 'doc:n12', 'doc:n4', 'doc:n1', 'doc:nx_slip'] },
  { id: 'p_junho', kind: 'person', icon: '👤', title: '이준호', sub: '3학년 · 방송부장', need: ['doc:nx_diary98', 'doc:n_timer', 'doc:q4b', 'doc:ts_junho'] },
  { id: 'p_dean', kind: 'person', icon: '👤', title: '교무부장 권오현', sub: '열쇠를 받은 사람', need: ['doc:n24', 'doc:nx_guard98', 'doc:n_guard_diary', 'doc:n22'] },
  { id: 'p_principal', kind: 'person', icon: '👤', title: '교장 한경수', sub: '“아침까지”', need: ['doc:h1', 'doc:h4', 'doc:n_principal_tape'] },
  { id: 'p_guard', kind: 'person', icon: 'bd_guard', title: '경비 박종철', sub: '열쇠를 달라고 한 사람', need: ['doc:n24', 'doc:nx_guard98', 'doc:n_guard_diary'] },
  { id: 'p_vice', kind: 'person', icon: '👤', title: '교감 노태수', sub: '출석부 · 대출 카드 담당', need: ['doc:ts_vice', 'doc:n_vice_memo'] },
  { id: 'p_nurse', kind: 'person', icon: '👤', title: '보건교사 임소연', sub: '그날 밤의 보건 일지', need: ['doc:tape1', 'doc:q3a'] },
  { id: 'p_science', kind: 'person', icon: '👤', title: '과학부장 최동혁', sub: '안전 요청을 세 번 올린 사람', need: ['doc:q7a', 'doc:n17', 'doc:tape_science'] },
  { id: 'p_librarian', kind: 'person', icon: '👤', title: '사서 송지혜', sub: '대출 기록을 고쳐 쓴 사람', need: ['doc:n25', 'doc:ts_lib2'] },
  { id: 'p_pe', kind: 'person', icon: '👤', title: '체육부장 강태식', sub: '관람석 불을 끈 사람', need: ['doc:tape_pe', 'doc:ts_pe2'] },
  { id: 'p_mina', kind: 'person', icon: 'bd_mina', title: '박민아', sub: '서현고 방송부장 · 연락 두절', need: ['flag:cam'] },
  { id: 'l_pump', kind: 'place', icon: 'bd_pump', title: '지하 B1 펌프실', sub: '밖에서 잠기는 철문', need: ['doc:n7', 'doc:n10', 'doc:n24', 'doc:nx_slip'] },
  { id: 'l_office', kind: 'place', icon: 'bd_office', title: '본관 교무실', sub: '열쇠가 모이는 곳', need: ['doc:n3', 'doc:n24', 'doc:n_guard_diary'] },
  { id: 'l_annex', kind: 'place', icon: 'bd_annex', title: '불 켜진 별관', sub: '본관 정전에도 조명 정상', need: ['doc:h3', 'doc:h4'] },
  ...Object.entries(B2.cards).map(([id, [title, sub]]) => ({ id, kind: 'doc', icon: id.startsWith('ts_') ? '📼' : '📄', title, sub, need: ['doc:' + id] })),
  { id: 'l_bcast', kind: 'place', icon: 'bd_bcast', title: '본관 4층 방송실', sub: '하교 방송 · 장비실', need: ['doc:n5', 'doc:n21', 'doc:n_timer'] },
];
const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const cardById = id => CARD[id] || null;

// 빨간 실: 맞는 연결 (방향 없음) — 맞히면 깨달음 문장
export const LINKS = [
  { a: 'n7', b: 'l_pump', t: '하늘이는 장난으로 지하 펌프실에 갇혔다.' },
  { a: 'nx_slip', b: 'l_pump', t: '쪽지는 펌프실 철문 안쪽에 떨어져 있었다 — 불이 꺼질 때 하늘이는 아직 그 안에 있었다.' },
  { a: 'nx_diary98', b: 'p_junho', t: '문을 잠그고 열쇠를 들고 교무실 쪽으로 간 사람은 이준호였다.' },
  { a: 'n24', b: 'p_dean', t: '경비원이 열쇠를 찾으러 갔을 때, 교무부장이 “내가 처리한다”며 가져갔다.' },
  { a: 'nx_guard98', b: 'p_guard', t: '경비원은 무전으로 몇 번이나 보고했지만 “기다리라”는 답만 들었다.' },
  { a: 'n23', b: 'n24', t: '두 진술이 어긋난다 — 아이들은 열린 문을 봤다는데, 경비 일지의 펌프실 문은 밖에서 잠겨 있었다.' },
  { a: 'q4c', b: 'l_pump', t: '펌프실 문은 두 개 — 아이들이 본 건 늘 열려 있는 수영장 쪽 점검문이었다.' },
  { a: 'n2', b: 'n8', t:'23:20 정전 — 그래서 23:40 하교 방송은 끝내 나가지 못했다.' },
  { a: 'n8', b: 'p_haneul', t: '기념 방송 날 하교 방송은 하늘이가 자기 목소리로 읽을 예정이었다.' },
  { a: 'n21', b: 'l_bcast', t: '리허설이 끝난 뒤, 방송부는 22:00에 방송실에서 송출 점검을 했다.' },
  { a: 'h4', b: 'p_principal', t: '23:34 교장은 통화로 “펌프실 열쇠는 자네가 갖고 있게”라고 했다.' },
  { a: 'h4', b: 'l_annex', t: '교장은 불 켜진 별관에서 꺼진 본관 쪽을 바라보고만 있었다.' },
  { a: 'h1', b: 'core', t: '교장은 학교 직인을 “개교 기념 인장”이라는 이름표 뒤에 숨겼다.' },
  { a: 'h1', b: 'p_principal', t: '교장은 그 자리에 없었던 사람으로 남기로 했다.' },
  { a: 'n3', b: 'ev', t: '다섯 사람은 서로를 믿지 못해, 다른 사람의 잘못이 적힌 원본을 하나씩 나눠 가졌다.' },
  { a: 'n22', b: 'ev', t: '서명은 다섯, 원본도 다섯 — 한 명이 말하면 모두 무너진다.' },
  { a: 'n25', b: 'n3', t: '“귀가 중 연락 두절”에 맞추려고 대출 기록까지 고쳐 썼다.' },
  { a: 'n11', b: 'record', t: '비상 통로를 밖에서 잠가 둔 것은 교무부 지시였다. 기록부에 적힌 안전 요청과 같은 문이다.' },
  { a: 'n_timer', b: 'p_junho', t: '밤마다 23:40의 방송은 준호가 맞춰 둔 예약 타이머였다.' },
  { a: 'n5', b: 'l_bcast', t: '방송실 앰프에 물린 축전지 배선과 예약 타이머 — 사람이 남긴 장치다.' },
  { a: 'cam', b: 'p_mina', t: '민아는 그날 밤을 취재하러 혼자 이 학교에 들어왔다.' },
  { a: 'n25', b: 'p_librarian', t: '대출 기록을 나중에 적은 사람은 사서였다. 시킨 사람은 따로 있다.' },
  { a: 'n2', b: 'p_nurse', t: '비상등이 켜지지 않았다고 적은 사람은 보건교사 임소연이었다.' },
  { a: 'nx_ups', b: 'p_dean', t: '배수 펌프 전원 견적을 반려한 도장은 교무부장의 것이었다.' },
  { a: 'ts_electric', b: 'p_science', t: '위험하다는 말은 전기 기사와 과학부장, 두 사람이 따로 올렸다. 둘 다 돌아왔다.' },
  ...Object.entries(B2.links).map(([k, t]) => { const [a, b] = k.split('|'); return { a, b, t }; }),
];
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const LINK = Object.fromEntries(LINKS.map(l => [pairKey(l.a, l.b), l]));
export const linkOf = (a, b) => (a && b && a !== b ? LINK[pairKey(a, b)] || null : null);

// 추리 질문 — slots: 카드를 하나씩 고른다 (ans 중 하나면 정답). ch: 이 장부터 · 모든 칸에 정답 후보 카드가 하나라도 있어야 열린다
export const DEDUCTIONS = [
  { id: 'night', ch: 2, q: '그날 밤의 순서 — 시각에 맞는 카드를 놓아라', slots: [
    { label: '22:00', ans: ['n21'] }, { label: '22:40', ans: ['n7', 'nx_diary98'] }, { label: '23:20', ans: ['n2', 'nx_slip'] }, { label: '23:40', ans: ['n8'] }],
    reward: { battery: 1 }, end: '송출 점검 → 잠긴 펌프실 → 정전 → 나가지 못한 방송. 장난은 10분이라고 했다. 그런데 정전까지 40분이 빈다.',
    epi: '장난은 10분이었다. 정전까지 남은 30분 동안, 문을 열 수 있던 어른은 학교 안에 있었다.' },
  // 모순 지적: 방송부원 진술(열린 문)과 경비 일지(잠긴 문)가 어긋난다 → 둘 다 사실인 이유를 도면(q4c)으로 밝힌다
  { id: 'doors', ch: 3, q: '“문은 열려 있었다”와 “밖에서 잠겨 있었다” — 어떻게 둘 다 사실일 수 있나?', slots: [
    { label: '열려 있었다는 진술', ans: ['n23'] }, { label: '잠겨 있었다는 기록', ans: ['n24'] }, { label: '두 말을 잇는 단서', ans: ['q4c'] }],
    reward: { battery: 1 }, end: '펌프실 문은 두 개였다. 아이들은 열린 점검문을 봤고, 하늘이 갇힌 철문은 끝까지 잠겨 있었다.',
    epi: '문은 둘이었다 — 아이들의 “열려 있었다”도, 경비의 “잠겨 있었다”도 사실이었다.' },
  { id: 'key', ch: 3, q: '펌프실 열쇠는 결국 누구 손에 있었고, 그 사람은 어디로 갔나?', slots: [
    { label: '열쇠를 가진 사람', ans: ['p_dean'] }, { label: '열쇠가 간 곳', ans: ['l_office'] }],
    reward: { battery: 1 }, end: '열쇠는 교무실로 갔다. 문을 열 수 있던 어른이 열지 않았다.',
    epi: '펌프실 열쇠는 교무실에 있었다 — 문을 열 수 있던 어른이 열지 않았다.' },
  { id: 'broadcast', ch: 3, q: '밤마다 23:40에 들리던 “하늘의 방송”의 정체는?', slots: [
    { label: '장치', ans: ['n_timer', 'n5'] }, { label: '그것을 맞춘 사람', ans: ['p_junho'] }],
    reward: { battery: 1 }, end: '매일 같은 시각, 같은 테이프. 타이머를 맞춘 사람은 이준호였다. 장비실 문을 밖에서 잠근 사람은 그가 아니다.',
    epi: '밤마다 23:40에 나오던 방송은 이준호가 양심에 걸려 맞춰 둔 예약 타이머였다.' },
  { id: 'principal', ch: 5, q: '23:34, 교장은 어디에 있었나?', slots: [
    { label: '인물', ans: ['p_principal'] }, { label: '장소', ans: ['l_annex'] }],
    reward: { battery: 1 }, end: '교장은 불 켜진 별관에 있었다. 내려가지 않았다.',
    epi: '23:34, 교장은 불 켜진 별관에 있었고 끝내 내려가지 않았다.' },
  { id: 'core', ch: 5, q: '교장은 왜 학교 직인을 숨겼나?', slots: [
    { label: '직인을 숨긴 사람', ans: ['p_principal'] }, { label: '직인을 찍을 것', ans: ['ev'] }],
    reward: { battery: 1 }, end: '원본에 직인이 찍히면 학교가 인정한 공문서가 된다. 교장은 그래서 도장부터 치웠다.',
    epi: '교장이 숨긴 학교 직인이, 나눠 가진 원본을 공문서로 만들었다.' },
  { id: 'blackout', ch: 3, q: B2.blackout.q, slots: [
    { label: B2.blackout.s[0], ans: ['n2'] }, { label: B2.blackout.s[1], ans: ['nx_ups', 'ts_electric'] }],
    reward: { battery: 1 }, end: B2.blackout.end, epi: B2.blackout.epi },
  { id: 'dawn', ch: 4, q: B2.dawn.q, slots: [
    { label: B2.dawn.s[0], ans: ['p_dean'] }, { label: B2.dawn.s[1], ans: ['q4c'] }, { label: B2.dawn.s[2], ans: ['n_backgate', 'n_cctv_gap'] }],
    reward: { battery: 1 }, end: B2.dawn.end, epi: B2.dawn.epi },
];
const DED = Object.fromEntries(DEDUCTIONS.map(d => [d.id, d]));
export const LINK_REWARD_EVERY = 4;   // 맞는 연결 4개마다 건전지 1

const toSet = v => (v instanceof Set ? v : new Set(Array.isArray(v) ? v : []));
export function makeCtx({ docs = [], clues = [], flags = {}, got = [] } = {}) {
  return { docs: toSet(docs.map ? docs.map(d => (typeof d === 'string' ? d : d && d.id)) : docs), clues: toSet(clues), flags: flags || {}, got: Array.isArray(got) ? got : [] };
}
function cond(s, ctx) {
  if (s === 'gotAny') return ctx.got.some(Boolean);
  const i = s.indexOf(':'), k = s.slice(0, i), v = s.slice(i + 1);
  if (k === 'doc') return ctx.docs.has(v);
  if (k === 'clue') return ctx.clues.has(v);
  if (k === 'flag') return !!ctx.flags[v];
  if (k === 'got') return !!ctx.got[+v];
  return false;
}
export const isFound = (card, ctx) => !!card && card.need.some(s => cond(s, ctx));
export const foundCards = ctx => CARDS.filter(c => isFound(c, ctx));

export const BOARD_V = 1;
const ids = (a, ok, max) => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && ok(x)))].slice(-max) : []);
export function normalizeBoard(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const links = ids((Array.isArray(o.links) ? o.links : []).map(x => (typeof x === 'string' && x.includes('|') ? pairKey(...x.split('|')) : x)), x => { const [a, b] = x.split('|'); return !!linkOf(a, b); }, 64);
  return { v: BOARD_V, links, solved: ids(o.solved, x => !!DED[x], 32), seen: ids(o.seen, x => !!CARD[x], 64), lr: Math.max(0, Math.min(99, Math.floor(Number(o.lr) || 0))) };
}

// 두 카드를 실로 잇기 → { ok, first, link, reward, state, why }
export function tryLink(state, a, b, ctx) {
  const s = normalizeBoard(state);
  if (!a || !b || a === b) return { ok: false, why: 'same', state: s };
  if (!isFound(CARD[a], ctx) || !isFound(CARD[b], ctx)) return { ok: false, why: 'unknown', state: s };
  const l = linkOf(a, b); if (!l) return { ok: false, why: 'wrong', state: s };
  const k = pairKey(a, b), first = !s.links.includes(k);
  let reward = null;
  if (first) { s.links.push(k); const due = Math.floor(s.links.length / LINK_REWARD_EVERY); if (due > s.lr) { s.lr = due; reward = { battery: 1 }; } }
  return { ok: true, first, link: l, reward, state: s };
}
export const linkedPairs = state => normalizeBoard(state).links.map(k => k.split('|'));

// 추리 질문 상태 — locked(장/카드 부족: 질문 문장을 보여 주지 않는다) · open · solved
export function deductionStatus(d, state, ctx, ch) {
  const s = normalizeBoard(state);
  if (s.solved.includes(d.id)) return { st: 'solved', have: d.slots.length, total: d.slots.length };
  const have = d.slots.filter(sl => sl.ans.some(id => isFound(CARD[id], ctx))).length;
  if ((ch || 1) < d.ch) return { st: 'locked', why: 'ch', have, total: d.slots.length };
  return { st: have >= d.slots.length ? 'open' : 'locked', why: 'cards', have, total: d.slots.length };
}
export function deductionList(state, ctx, ch) { return DEDUCTIONS.map(d => ({ d, ...deductionStatus(d, state, ctx, ch) })); }

// 답하기: picks = [카드 id × 칸 수] → { ok, right:[bool], first, reward, state, why }
export function answerDeduction(state, id, picks, ctx, ch) {
  const s = normalizeBoard(state), d = DED[id];
  if (!d) return { ok: false, why: 'none', state: s };
  const st = deductionStatus(d, s, ctx, ch).st;
  if (st === 'locked') return { ok: false, why: 'locked', state: s };
  const P = Array.isArray(picks) ? picks : [];
  if (d.slots.some((_, i) => !P[i])) return { ok: false, why: 'empty', right: d.slots.map((sl, i) => !!P[i] && sl.ans.includes(P[i])), state: s };
  const right = d.slots.map((sl, i) => sl.ans.includes(P[i]) && isFound(CARD[P[i]], ctx));
  if (!right.every(Boolean)) return { ok: false, why: 'wrong', right, state: s };
  const first = !s.solved.includes(d.id); if (first) s.solved.push(d.id);
  return { ok: true, right, first, reward: first ? { ...d.reward } : null, end: d.end, state: s };
}

export function markCardsSeen(state, cards) { const s = normalizeBoard(state); s.seen = [...new Set([...s.seen, ...cards.map(c => (typeof c === 'string' ? c : c.id))])].filter(x => CARD[x]).slice(-64); return s; }
export function newCardIds(state, ctx) { const seen = new Set(normalizeBoard(state).seen); return foundCards(ctx).filter(c => !seen.has(c.id)).map(c => c.id); }
// 엔딩 후일담: 풀어 낸 추리 결론을 결말 화면에 남긴다 (end: 'true' | 'normal' | 'record' | 'cover')
//   · 머리말은 결말마다 다르다 (기사에 실림 / 수첩에만 남음 / 서랍에 묻힘) · 결론 문장은 DEDUCTIONS 순서대로
//   · 하나도 풀지 않았으면 빈 보드 문장 하나
export const EPI_HEAD = {
  true: '기사에 실린 그날 밤의 추리',
  normal: '아무도 읽지 않은 수첩 속 추리',
  record: '경찰에 넘긴 기록부 속 추리',
  cover: '기록부와 함께 돌려준 추리',
};
export const EPI_NONE = '추리 보드는 비어 있었다. 기록은 남았지만, 그 기록들을 하나로 잇는 사람은 없었다.';
export function boardEpilogue(state, end) {
  const s = normalizeBoard(state), done = DEDUCTIONS.filter(d => s.solved.includes(d.id));
  return { head: EPI_HEAD[end] || EPI_HEAD.normal, lines: done.length ? done.map(d => d.epi) : [EPI_NONE], solved: done.length, total: DEDUCTIONS.length, links: s.links.length };
}
export function boardSummary(state, ctx, ch) {
  const s = normalizeBoard(state), L = deductionList(s, ctx, ch);
  return { cards: foundCards(ctx).length, total: CARDS.length, links: s.links.length, linkTotal: LINKS.length, solved: s.solved.length, open: L.filter(x => x.st === 'open').length, fresh: newCardIds(s, ctx).length };
}
