// 퀘스트 저널 · 추적기 — 순수 로직 (DOM 없음, node 테스트 대상)
// 목표 데이터(objective · missionGroups · 서브 미션)는 그대로 두고, 화면에 보일 때만 가린다 · 고른다 · 비교한다.
//   · 스포일러: 퍼즐 번호는 그 번호를 알려 주는 문서를 읽기 전까지 '????' 로 가린다
//   · 고정(핀): 추적기에 함께 띄울 서브 퀘스트 1개 — 세이브의 FL.questUI 에 저장 (버전 · 손상 허용)
//   · 알림: 이전/지금 상태를 비교해 새 퀘스트 · 단계 완료 · 퀘스트 완료 이벤트를 만든다

// code: 가릴 숫자 · reveal: 이 중 하나라도 알면 보여 준다 (문서 id · 단서 id · 게임이 넣는 표식)
export const SPOILER_CODES = [
  { code: '0100', reveal: ['n3', 'got0'] },   // 교무회의록 — 금고 번호 (회의를 연 시각)
  { code: '417', reveal: ['n17', 'got2'] },   // 과학부장 메모 — 약품장 다이얼 (반려된 요청서 번호)
  { code: '2247', reveal: ['n9', 'got3'] },   // 체육 일지 — 기구함 다이얼 (관람석 소등 시각)
];

export function maskSpoilers(text, known = []) {
  let s = String(text == null ? '' : text);
  const k = known instanceof Set ? known : new Set(known || []);
  for (const { code, reveal } of SPOILER_CODES) {
    if (reveal.some(r => k.has(r))) continue;
    // 다른 숫자의 일부(예: 98-1012 사건번호, 2481-1012 전화번호)는 건드리지 않는다: 괄호 · 콜론 · 공백 뒤 단독 숫자만
    s = s.replace(new RegExp(`(^|[(（:：\\s])${code}(?=$|[)）.,\\s])`, 'g'), (m, p) => p + '?'.repeat(code.length));
  }
  return s;
}

export const QUEST_PREFS_V = 1;
export function normalizeQuestPrefs(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const seen = Array.isArray(o.seen) ? [...new Set(o.seen.filter(x => typeof x === 'string' && x.length < 80))].slice(-200) : [];
  return { v: QUEST_PREFS_V, pin: typeof o.pin === 'string' && o.pin.length < 80 ? o.pin : null, seen };
}
export function togglePin(prefs, id) { const p = normalizeQuestPrefs(prefs); p.pin = p.pin === id || !id ? null : id; return p; }
export function markSeen(prefs, ids) { const p = normalizeQuestPrefs(prefs); p.seen = [...new Set([...p.seen, ...ids])].slice(-200); return p; }

// 추적기에 같이 보일 고정 퀘스트: 핀이 있고, 지금 보이며, 아직 안 끝났을 때만
export function pickTracked(quests, prefs) {
  const p = normalizeQuestPrefs(prefs); if (!p.pin) return null;
  const q = (quests || []).find(x => x.id === p.pin);
  return q && !q.done && q.cat !== 'main' ? q : null;
}
export function unseenIds(quests, prefs) {
  const s = new Set(normalizeQuestPrefs(prefs).seen);
  return (quests || []).filter(q => q.cat !== 'main' && q.started && !q.done && !s.has(q.id)).map(q => q.id);
}

// 단계 상태 요약 → 비교용
export function snapshotQuests(quests) {
  const m = {};
  for (const q of quests || []) m[q.id] = { started: !!q.started, done: !!q.done, steps: (q.steps || []).map(s => !!s.done), title: q.title, main: q.cat === 'main' ? q.title : null };
  return m;
}
export function diffQuests(prev, next, quests) {
  if (!prev) return [];
  const out = [];
  for (const q of quests || []) {
    const a = prev[q.id], b = next[q.id]; if (!b) continue;
    if (q.cat === 'main') {   // 메인: 목표 문장이 바뀌면 '새 목표', 단계 체크는 '단계 완료'
      if (a && a.title !== b.title) { out.push({ type: 'start', id: q.id, cat: q.cat, title: q.title }); continue; }
    } else if (b.started && (!a || !a.started)) { out.push({ type: 'start', id: q.id, cat: q.cat, title: q.title }); continue; }
    if (b.done && a && !a.done) { out.push({ type: 'done', id: q.id, cat: q.cat, title: q.title }); continue; }
    if (a && a.title === b.title) (q.steps || []).forEach((s, i) => { if (s.done && a.steps[i] === false) out.push({ type: 'step', id: q.id, cat: q.cat, title: q.title, step: s.t }); });
  }
  return out.slice(0, 4);
}

// 목표 방향 · 거리 문구는 그대로, 단계 목록에서 '다음 할 일' 하나
export function nextStep(q) { const s = (q && q.steps || []).find(x => !x.done); return s ? s.t : ''; }
export function progressOf(q) {
  if (q && q.progress && Number.isFinite(q.progress.n) && q.progress.total > 0) return q.progress;
  const st = (q && q.steps) || []; return { n: st.filter(x => x.done).length, total: st.length };
}
