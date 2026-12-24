// 이야기 상태 v3 — 순수 로직 (THREE · DOM 없음, node 테스트 대상)
// 설계: 선택 10개(C1~C10) · 진실 8개(T1~T8) · 결말 6개(E0~E5). 화면에 나오는 글은 storyV2.js 에 있다.
//   · 진실은 '증거 2갈래 이상' + '플레이어가 직접 이은 추론(보드 실 · 추리 질문 · 선택)' 하나가 있어야 입증된다
//   · 결말 판정은 위에서부터 처음 맞는 줄 — 마지막 줄(E0)이 나머지 모든 조합을 받는다 (빈칸 0)
//   · 시각은 목표를 끝낼 때만 간다 (실시간 아님) — clockFor(ch, done, total)
// world = { docs: Set|Array(문서 id), board: { links: ['a|b'], solved: [id] }, flags: FL, keys: 증거 조각 수 }

export const STORY_V = 3;   // 3판: C7 첫 물음의 뜻이 바뀌었다 (옛 세이브는 migrateStory 로 옮긴다)
export const NEED_PIECES = 3;   // 기록부에 필요한 증거 조각 (5개 중 3개 — 2장 금고 + 3장 네 구역 중 두 곳)
export const TRUTH_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'];
export const MAIN_TRUTHS = TRUTH_IDS.slice(0, 7);

// ev: 증거 문서(2개 이상) · key: 추론(하나 이상) — 'link:a|b' 보드 실 · 'ded:id' 추리 질문 · 'choice:cN=i' 선택 · 'cf:id' 대면 성공
export const TRUTHS = {
  T1: { ev: ['n25', 'ts_lib2', 'n26', 'n4', 'q8b', 'nx_slip', 'ts_mother'], key: ['link:n25|n3', 'link:l_pump|nx_slip', 'ded:night', 'cf:vice'] },
  T2: { ev: ['n7', 'q4a', 'q4b', 'nx_diary98', 'nx_slip', 'cr_1_1', 'vo_dorm2f_student', 'tape_librarian'], key: ['ded:night', 'link:l_pump|n7', 'link:nx_diary98|p_junho'] },
  T3: { ev: ['n24', 'nx_guard98', 'ts_junho', 'q4b', 'ts_snack', 'cr_2_3', 'n_guard_diary', 'tape5', 'gd_radio2'], key: ['ded:key', 'link:n24|p_dean', 'cf:guardkey'] },
  T4: { ev: ['h4', 'n_principal_tape', 'h1', 'n22', 'tape3', 'n_bunker_audit', 'tape_principal_secret', 'n_deal_tape'], key: ['ded:principal', 'link:h4|p_principal', 'choice:c6=2'] },
  T5: { ev: ['n2', 'cr_1_3', 'ts_electric', 'nx_ups', 'q7a', 'tape_science', 'tape1'], key: ['ded:blackout', 'link:n2|nx_ups', 'cf:blackout'] },
  T6: { ev: ['cr_2_3', 'ts_paramedic', 'q4c', 'n_backgate', 'n_cctv_gap', 'gd_log2'], key: ['ded:dawn', 'link:n_backgate|p_dean'] },
  T7: { ev: ['n_timer', 'n5', 'n_key_ledger', 'ts_auditor', 'nx_cam2', 'tape2'], key: ['ded:broadcast', 'link:n_timer|p_junho'] },
  T8: { ev: ['q6a', 'n_receipt', 'q6b', 'ts_dorm', 'cr_2_1'], key: ['link:n_receipt|q6a'] },
};

// 선택 때문에 얻을 수 없게 되는 문서 — C1 ① 교감의 파쇄 · C2 ① 이준호가 테이프를 숨긴다
export const LOST = { c1: { 0: ['n4'] }, c2: { 0: ['n_timer'] } };
export const lostDocs = s => { const c = (s && s.choices) || {}, out = []; for (const [k, m] of Object.entries(LOST)) if (c[k] != null && m[c[k]]) out.push(...m[c[k]]); return out; };

// C3 · 다섯 어른 — know: 번호를 알게 되는 문서 · grant: 전화로 받는 녹음 · witness: 증인이 되나
export const ADULTS = {
  dean: { know: ['n3'], grant: 'tape5', witness: false },
  nurse: { know: ['tape1', 'q3a', 'n2'], grant: 'tape1', witness: true },
  science: { know: ['n17', 'q7a', 'tape_science', 'ts_electric'], grant: 'tape_science', witness: true },
  librarian: { know: ['n4', 'n19', 'n25', 'n26'], grant: 'n25', witness: true },
  pe: { know: ['n9', 'n10', 'tape_pe', 'ts_pe2'], grant: 'tape_pe', witness: true },
};
export const ADULT_IDS = Object.keys(ADULTS);

// 선택 — opts: 선택지 수 (C3 은 다섯 어른 중 두 명)
export const CHOICES = {
  c1: { ch: 1, opts: 2 }, c2: { ch: 2, opts: 3 }, c3: { ch: 3, opts: 5, pick: 2 }, c4: { ch: 4, opts: 3 }, c5: { ch: 4, opts: 3 },
  c6: { ch: 5, opts: 3 }, c7: { ch: 6, opts: 0 }, c8: { ch: 6, opts: 3 }, c9: { ch: 6, opts: 2 }, c10: { ch: 6, opts: 2 },
};
export const CHOICE_IDS = Object.keys(CHOICES);

// 고발 3문항 — 후보는 4개, 정답 하나. support: 그 답을 받치는 문서 (오답 후보도 헛다리 문서로 받쳐 ● 만으로 정답이 드러나지 않게)
export const ACCUSE = {
  q1: { ans: 'prank5', opts: ['prank5', 'students12', 'bcast2', 'nobody'],
    support: { prank5: TRUTHS.T5.ev, students12: ['cr_1_5', 'cr_1_1', 'n_guard_diary'], bcast2: ['n5', 'n21', 'n23'], nobody: ['n3', 'cr_2_2', 'cr_1_2'] } },
  q2: { ans: 'dean', opts: ['guard', 'dean', 'junho', 'nurse'],
    support: { guard: ['cr_1_4', 'n24', 'gd_log2'], dean: TRUTHS.T3.ev, junho: ['nx_diary98', 'ts_junho', 'q4b'], nurse: ['tape1', 'n2', 'q3a'] } },
  q3: { ans: 'principal', opts: ['vice', 'principal', 'dean', 'chair'],
    support: { vice: ['ts_vice', 'n3', 'n26'], principal: TRUTHS.T4.ev, dean: ['n3', 'n22', 'tape3'], chair: ['n_bunker_audit', 'n22'] } },
};
export const ACCUSE_IDS = Object.keys(ACCUSE);
export const CONFRONT_IDS = ['vice', 'guardkey', 'blackout'];
export function applyConfront(state, id, ok) { const s = normalizeStory(state); if (CONFRONT_IDS.includes(id) && s.confront[id] !== true) s.confront[id] = !!ok; return s; }

const toSet = v => (v instanceof Set ? v : new Set(Array.isArray(v) ? v.map(d => (typeof d === 'string' ? d : d && d.id)) : []));
const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

// 새 상태 · 손상 허용 정규화 (세이브의 FL.story)
export function newStory() {
  return { v: STORY_V, choices: {}, accused: null, rethink: 0, clock: 0, seenCh: 1, feedback: [], confront: {}, reveal: [] };
}
export function normalizeStory(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const s = newStory();
  const c = o.choices && typeof o.choices === 'object' ? o.choices : {};
  for (const id of CHOICE_IDS) {
    if (id === 'c7') continue;
    const x = c[id];
    if (id === 'c3') { if (Array.isArray(x)) s.choices.c3 = [...new Set(x.filter(a => ADULTS[a]))].slice(0, 3); continue; }
    if (Number.isInteger(x) && x >= 0 && x < CHOICES[id].opts) s.choices[id] = x;
  }
  const a = o.accused;
  if (a && typeof a === 'object') {
    if (a.hold) s.accused = { hold: true };
    else if (ACCUSE_IDS.every(q => ACCUSE[q].opts.includes(a[q]))) s.accused = Object.fromEntries(ACCUSE_IDS.map(q => [q, a[q]]));
  }
  s.rethink = o.rethink ? 1 : 0;
  s.clock = Math.max(0, Math.min(24 * 60, Math.floor(Number(o.clock) || 0)));
  s.seenCh = Math.max(1, Math.min(6, Math.floor(Number(o.seenCh) || 1)));
  if (o.confront && typeof o.confront === 'object') for (const [k, v] of Object.entries(o.confront)) if (CONFRONT_IDS.includes(k)) s.confront[k] = !!v;
  s.feedback = Array.isArray(o.feedback) ? o.feedback.filter(x => typeof x === 'string').slice(-20) : [];
  s.reveal = Array.isArray(o.reveal) ? [...new Set(o.reveal.filter(x => REVEAL_KEYS.includes(x)))] : [];
  return s;
}
// 옛 판(v < 3) 세이브 → 3판. 불러올 때 한 번만 부른다 (normalizeStory 는 어디서나 불리므로 여기서만 판을 본다)
//   · C7 첫 물음의 뜻이 바뀌었다 → 결말을 보지 않은 세이브의 옛 고발은 비우고 다시 묻는다. 이미 끝낸 세이브의 고발은 그대로 둔다
//   · 다른 선택 · 대면 · 시각 · 드러난 결과는 뜻이 같으므로 그대로 잇는다
export function migrateStory(v, { finished = false } = {}) {
  const old = !v || typeof v !== 'object' || !(Number(v.v) >= STORY_V), s = normalizeStory(v);
  if (v && v.legacyFinal) s.legacyFinal = String(v.legacyFinal);
  if (old && !finished) { s.accused = null; s.rethink = 0; }
  return s;
}
// SCHEMA 5 세이브: 선택은 아직 없음(null) — 진실은 문서 · 보드에서 다시 끌어낸다 (상태에 저장하지 않으므로 그대로 맞는다)
export function fromLegacy(FL) { const s = newStory(); if (FL && FL.final) s.legacyFinal = String(FL.final); return s; }

export function applyChoice(state, id, value) {
  const s = normalizeStory(state), C = CHOICES[id];
  if (!C) return s;
  if (id === 'c7') { const a = value && value.hold ? { hold: true } : value; s.accused = normalizeStory({ accused: a }).accused; return s; }
  if (id === 'c3') { s.choices.c3 = normalizeStory({ choices: { c3: value } }).choices.c3 || []; return s; }
  if (Number.isInteger(value) && value >= 0 && value < C.opts) s.choices[id] = value;
  return s;
}

function keyDone(k, s, world) {
  const i = k.indexOf(':'), t = k.slice(0, i), v = k.slice(i + 1);
  const b = (world && world.board) || {};
  if (t === 'link') { const [a, c] = v.split('|'); return (b.links || []).includes(pairKey(a, c)); }
  if (t === 'ded') return (b.solved || []).includes(v);
  if (t === 'cf') return s.confront[v] === true;
  if (t === 'choice') { const [cid, n] = v.split('='); return s.choices[cid] === +n; }
  return false;
}
export function evidenceOf(tid, state, world) {
  const s = normalizeStory(state), docs = toSet(world && world.docs), lost = new Set(lostDocs(s));
  return TRUTHS[tid].ev.filter(d => docs.has(d) && !lost.has(d));
}
export function isProven(tid, state, world) {
  const s = normalizeStory(state), T = TRUTHS[tid];
  return !!T && evidenceOf(tid, s, world).length >= 2 && T.key.some(k => keyDone(k, s, world));
}
export function provenTruths(state, world) { return TRUTH_IDS.filter(t => isProven(t, state, world)); }

export function witnesses(state, world) {
  const s = normalizeStory(state), docs = toSet(world && world.docs), out = new Set();
  for (const a of s.choices.c3 || []) if (ADULTS[a] && ADULTS[a].witness) out.add(a);
  if (s.choices.c4 === 1) out.add('junho');
  if (docs.has('ts_snack')) out.add('snack');   // 매점 주인 최순덕 — 직접 찾아간 증언
  return [...out];
}

// 잠긴 선택지와 이유 (회색으로 보여 준다) — null 이면 열림
export function lockedReason(id, opt, state, world) {
  const s = normalizeStory(state), docs = toSet(world && world.docs), fl = (world && world.flags) || {};
  if (id === 'c4' && opt === 1 && s.choices.c2 === 0) return 'distrust';
  if (id === 'c6' && opt === 2 && !fl.mina) return 'norecorder';
  if (id === 'c3') { const a = ADULTS[ADULT_IDS[opt]]; if (a && !a.know.some(d => docs.has(d))) return 'nonumber'; }
  if (id === 'c10' && !isProven('T8', s, world)) return 'unknown';
  return null;
}
export function offered(id, state, world) {
  if (id === 'c10') return isProven('T8', state, world);
  return true;
}

// 확신도: 문항마다 고른 답을 받치는 문서 수 (0~3)
export function confidence(state, world, answers) {
  const s = normalizeStory(state), docs = toSet(world && world.docs), lost = new Set(lostDocs(s));
  return Object.fromEntries(ACCUSE_IDS.map(q => {
    const a = answers && answers[q], sup = (a && ACCUSE[q].support[a]) || [];
    return [q, Math.min(3, sup.filter(d => docs.has(d) && !lost.has(d)).length)];
  }));
}
export const weakAnswers = conf => ACCUSE_IDS.filter(q => (conf[q] || 0) < 2);
export const accuseRight = a => !!a && !a.hold && ACCUSE_IDS.every(q => a[q] === ACCUSE[q].ans);
export const accuseWrong = a => !!a && !a.hold && ACCUSE_IDS.some(q => a[q] !== ACCUSE[q].ans);

// 고발 준비도 칸 — 조건은 보이고 내용은 숨긴다
export function readiness(state, world) {
  const s = normalizeStory(state), pr = new Set(provenTruths(s, world)), fl = (world && world.flags) || {};
  return {
    proven: MAIN_TRUTHS.filter(t => pr.has(t)).length, total: MAIN_TRUTHS.length,
    slots: MAIN_TRUTHS.map(t => pr.has(t)),
    witnesses: witnesses(s, world).length, needWitness: 2,
    pieces: Math.max(0, Math.floor(Number(world && world.keys) || 0)), needPieces: NEED_PIECES, maxPieces: 5,
    mina: !!fl.mina,
  };
}
// 6장 '방송 전에 할 일' — 전력 · 고발 · 방송
export function broadcastTodo(state, world) {
  const s = normalizeStory(state), fl = (world && world.flags) || {};
  return [!(world && world.power), !s.accused, !fl.calm && s.choices.c8 !== 2].filter(Boolean).length;
}

// 결말 판정 — 판정 변수만 받는다 (전수 테스트용): { c5, c6, c8, c9, c10, accused, truths:Set|Array, witnesses:n, mina }
export const ENDING_IDS = ['E0', 'E1', 'E2', 'E3', 'E4', 'E5'];
export function judgeEnding(x) {
  const T = toSet(x.truths), a = x.accused;
  if (x.c6 === 1 || x.c9 === 1) return { id: 'E1', rule: 1 };
  if (accuseWrong(a)) return { id: 'E2', rule: 2 };
  if (a && a.hold) return { id: 'E3', rule: 3 };
  const right = accuseRight(a);
  const e4 = right && MAIN_TRUTHS.every(t => T.has(t)) && (x.witnesses || 0) >= 2 && !!x.mina && (x.c8 === 0 || x.c8 === 1);
  if (e4 && T.has('T8') && (x.c5 === 1 || x.c5 === 2) && x.c10 === 0) return { id: 'E5', rule: 4 };
  if (e4) return { id: 'E4', rule: 5 };
  if (right && ['T1', 'T2', 'T3', 'T4', 'T5'].every(t => T.has(t))) return { id: 'E3', rule: 6 };
  return { id: 'E0', rule: 7 };
}
export function evaluateEnding(state, world) {
  const s = normalizeStory(state), c = s.choices;
  return judgeEnding({ c5: c.c5, c6: c.c6, c8: c.c8, c9: c.c9, c10: c.c10, accused: s.accused, truths: provenTruths(s, world), witnesses: witnesses(s, world).length, mina: !!(world && world.flags && world.flags.mina) });
}
// 같은 결말이라도 글은 실제로 한 일을 따른다 — E0: 고발하지 않음(none) · E2: 경비원이 아닌 다른 답이 틀림(other) · E3: 바르게 고발함(right)
export const endingVariant = (id, a) => (id === 'E0' && !a ? 'none' : id === 'E2' && a && a.q2 !== 'guard' ? 'other' : id === 'E3' && accuseRight(a) ? 'right' : '');
// 방송 원고도 고발을 따른다: 바른 고발만 이름을 읽는다 — 보류(hold) · 틀린 고발(wrong)은 다른 원고
export const airKind = a => (accuseRight(a) ? 'right' : accuseWrong(a) ? 'wrong' : 'hold');
// E3 후일담 갈래: 입증 5개 이상이면 재수사 시작
export const e3Strong = (state, world) => readiness(state, world).proven >= 5;

// 시계: 장마다 시작 · 끝 시각 — 목표 진행 비율만큼 간다 (분)
export const CH_CLOCK = [[17 * 60 + 50, 18 * 60 + 40], [18 * 60 + 40, 19 * 60 + 50], [19 * 60 + 50, 21 * 60 + 40], [21 * 60 + 40, 22 * 60 + 40], [22 * 60 + 40, 23 * 60 + 10], [23 * 60 + 10, 23 * 60 + 40]];
export function clockFor(ch, done = 0, total = 1) {
  const r = CH_CLOCK[Math.max(1, Math.min(6, ch | 0)) - 1], f = total > 0 ? Math.max(0, Math.min(1, done / total)) : 0;
  return Math.round(r[0] + (r[1] - r[0]) * f);
}
export const fmtClock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// 시각은 되돌아가지 않는다 — 장 시작 시각보다 이르지 않고, 앞서 지난 시각보다도 이르지 않다
export function progressClock(prev, ch, done = 0, total = 1) {
  return Math.min(24 * 60, Math.max(Math.floor(Number(prev) || 0), clockFor(ch, 0, 1), clockFor(ch, done, total)));
}

// 수첩 '선택' 쪽 — 고른 것 · 드러난 결과 · 아직 모르는 결과(?)
//   결과가 드러나는 때: null 고른 즉시 · 'doc:id' 그 기록을 얻으면 · 'pick:cN' 그 선택을 하면 · 'rev:key' 그 장면을 보면 (state.reveal)
export const REVEAL_KEYS = ['c2', 'end'];
export const REVEAL = {
  c1: ['doc:n_vice_memo', null],
  c2: ['rev:c2', null, null],
  c3: { dean: 'doc:tape5', nurse: null, science: null, librarian: null, pe: null },
  c4: [null, 'pick:c8', null],
  c5: ['rev:end', 'rev:end', 'rev:end'],
  c6: [null, 'rev:end', null],
  c7: { set: null, hold: null },
  c8: [null, null, null],
  c9: [null, null],
  c10: [null, null],
};
export const reveal = (state, key) => { const s = normalizeStory(state); if (REVEAL_KEYS.includes(key) && !s.reveal.includes(key)) s.reveal.push(key); return s; };
function revealed(cond, s, docs) {
  if (!cond) return true;
  const i = cond.indexOf(':'), t = cond.slice(0, i), v = cond.slice(i + 1);
  if (t === 'doc') return docs.has(v);
  if (t === 'rev') return s.reveal.includes(v);
  if (t === 'pick') return v === 'c7' ? !!s.accused : s.choices[v] != null;
  return false;
}
// 줄마다: reached(그 장에 왔거나 골랐다) · picked(고른 값 · c3 은 어른 id 배열 · c7 은 'set'|'hold') · results([{key, shown}]) · locked([{opt, reason}])
//   아직 오지 않은 선택은 이름도 숨긴다 (스포일러 없음) · C10 은 결말 뒤에만 '누가 보낸 문자인지 모른다'로 남는다
export function choiceLog(state, world) {
  const s = normalizeStory(state), docs = toSet(world && world.docs), ended = s.reveal.includes('end');
  return CHOICE_IDS.map(id => {
    const C = CHOICES[id];
    let picked = null, results = [];
    if (id === 'c3') { const a = s.choices.c3; if (a && a.length) { picked = a; results = a.map(x => ({ key: x, shown: revealed(REVEAL.c3[x], s, docs) })); } }
    else if (id === 'c7') { if (s.accused) { picked = s.accused.hold ? 'hold' : 'set'; results = [{ key: picked, shown: revealed(REVEAL.c7[picked], s, docs) }]; } }
    else if (s.choices[id] != null) { picked = s.choices[id]; results = [{ key: picked, shown: revealed(REVEAL[id][picked], s, docs) }]; }
    const reached = picked != null || (id === 'c10' ? ended : C.ch <= s.seenCh);
    const locked = [];
    if (reached && id !== 'c7') for (let i = 0; i < C.opts; i++) { const r = lockedReason(id, i, s, world); if (r && !(id === 'c3' && (picked || []).includes(ADULT_IDS[i]))) locked.push({ opt: i, reason: r }); }
    if (id === 'c10' && picked == null) locked.splice(1);   // 1012 는 한 줄로만 ('누가 보낸 문자인지 모른다')
    return { id, ch: C.ch, reached, picked, results, locked };
  });
}
// 장 끝 정리 카드: 그 장에서 고른 것 (choiceLog 의 줄)
export const chapterChoices = (state, world, ch) => choiceLog(state, world).filter(r => r.ch === ch && r.picked != null);
// 2회차(결말을 하나라도 본 뒤): C3 전화가 세 통
export const c3Calls = cleared => (cleared ? 3 : 2);

// 자동 힌트 단계: 같은 목표에서 진전 없이 지난 초 → 0 · 1 · 2 (3 · 4 단계는 메뉴에서만)
export const STALL_SEC = { high: 180, normal: 360, low: 600 };
export function stallTier(idleSec, freq = 'normal', on = true) {
  if (!on) return 0;
  const n = STALL_SEC[freq] || STALL_SEC.normal;
  return idleSec >= 2 * n ? 2 : idleSec >= n ? 1 : 0;
}

// 추리 루프 단계별 공개 — 1장 ①②, 2장 ③ 잇기 · 간이 대면, 3장 ④ 가설 판정
export const loopStage = ch => ({ timeline: ch >= 1, link: ch >= 2, verdict: ch >= 3, confront: ch >= 2 });

// 공정성: 진실마다 입증 갈래가 몇 개 남는가 (잃은 문서 · 3장에서 고르지 않은 구역 문서 제외)
export function fairPlayPaths(state, skipDocs = []) {
  const s = normalizeStory(state), gone = new Set([...lostDocs(s), ...skipDocs]);
  return Object.fromEntries(TRUTH_IDS.map(t => [t, { ev: TRUTHS[t].ev.filter(d => !gone.has(d)).length, key: TRUTHS[t].key.length }]));
}
// 3장 구역별 문서 (고르지 않으면 6장 전까지 못 볼 수도 있는 것)
export const ZONE_DOCS = {
  library: ['n4', 'n19', 'n25', 'n26', 'q8b'],
  science: ['n17', 'q7a', 'tape_science', 'nx_ups'],
  gym: ['n9', 'n10', 'tape_pe', 'ts_pe2'],
  pool: ['n20', 'q3a', 'q3b', 'ts_pool2'],
};
