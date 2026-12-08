// Read existing save flags only: mission categories never create a second quest state.

// 다섯 책임자 장부: 1998년 그날 밤 증거 조각을 나눠 숨긴 다섯 사람 — 구역(got 순서 = world.js KEY_NAMES) · 단서 문서 · 그 사람의 진술(참회) 문서
//   단계: ① 단서(숨긴 곳을 알려 주는 기록 · 증거를 회수했으면 자동) ② 증거 회수 ③ 그 사람의 진술 확인
export const CULPRITS = [
  { i: 0, room: '교무실', who: '교무부장', hint: ['n3'], word: ['tape5', 'ts_bunker'] },
  { i: 1, room: '도서실', who: '사서', hint: ['n19'], word: ['n25', 'ts_lib2'] },
  { i: 2, room: '과학실', who: '과학부장', hint: ['n17'], word: ['q7a'] },
  { i: 3, room: '체육관', who: '체육부장', hint: ['n9'], word: ['ts_pe2'] },
  { i: 4, room: '수영장', who: '보건교사', hint: ['n20'], word: ['q3a', 'tape1'] },
];
const docIds = documents => new Set((Array.isArray(documents) ? documents : []).map(d => (typeof d === 'string' ? d : d && d.id)).filter(Boolean));
export function evidenceLedger({ got = [], documents = [] } = {}) {
  const has = docIds(documents), G = Array.isArray(got) ? got : [];
  const rows = CULPRITS.map(c => {
    const ev = !!G[c.i], hint = ev || c.hint.some(id => has.has(id)), word = c.word.some(id => has.has(id));
    return { ...c, hint, ev, word, stage: +hint + +ev + +word, done: ev && word };
  });
  return { rows, evidence: rows.filter(r => r.ev).length, stages: rows.reduce((n, r) => n + r.stage, 0), total: CULPRITS.length * 3, done: rows.filter(r => r.done).length,
    started: rows.some(r => r.stage > 0) || has.has('n22') };
}
export const ledgerStepText = r => `${r.who} · ${r.room} — ${r.hint ? '단서 ✓' : '단서 ·'} / ${r.ev ? '증거 ✓' : '증거 ·'} / ${r.word ? '진술 ✓' : '진술 ·'}`;

// 모순 지적: 추리 보드에서 두 기록을 빨간 실로 잇고(n23|n24), 둘 다 사실인 이유(추리 'doors')를 밝힌다 — 문서를 읽기만 해서는 끝나지 않는다
const boardOf = flags => { const b = flags && flags.board; return { links: Array.isArray(b && b.links) ? b.links : [], solved: Array.isArray(b && b.solved) ? b.solved : [] }; };
export function contradictionState(flags) {
  const b = boardOf(flags), pointed = b.links.includes('n23|n24'), solved = b.solved.includes('doors');
  return { pointed, solved, n: +pointed + +solved, total: 2, done: pointed && solved };
}

export function buildMissionGroups({flags={},documents=[],quests=[],objective,got=[]}) {
  const count=value=>new Set(Array.isArray(value)?value.filter(v=>typeof v==='string'):[]).size;
  const has=id=>documents.some(d=>d.id===id);
  const stage=q=>Math.min(q.steps.length,Math.max(0,Math.floor(Number(flags.sq?.[q.id])||0)));
  const cd=contradictionState(flags), L=evidenceLedger({got,documents});
  return [
    {id:'main',title:flags.mina?'메인 미션 · 함께 돌아가는 길':'메인 미션 · 실종된 선배',purpose:'민아 선배의 흔적을 추적해 방송실에 갇힌 선배를 찾고, 함께 돌아간다.',items:[{id:'current',title:objective.main,done:false,where:objective.loc?.where},...objective.subs.map(([title,done],i)=>({id:`step-${i}`,title,done:!!done}))]},
    {id:'side',title:'서브 미션 · 남겨진 부탁',purpose:'학교의 일상과 증언을 복원한다. 진행 중인 메인 미션과 별개로 조사할 수 있다.',items:quests.map(q=>{const n=stage(q);return {id:q.id,title:q.title,done:n===q.steps.length,where:n===q.steps.length?'조사 완료':q.steps[n].goal,progress:`${n}/${q.steps.length}`};}).concat([
{id:'keybox',title:'경비실 열쇠보관함(번호: 관제실 열쇠 대출 장부의 마지막 대출 시각) → 잠긴 증거함 3개 열기 (본관 교무실 · 체육관 창고 · 지하 시설창고)',done:!!(flags.box_main&&flags.box_gym&&flags.box_base),progress:`${['box_main','box_gym','box_base'].filter(k=>flags[k]).length}/3`},
      {id:'b1gate',title:'지하 B1 철문 열기 — 열쇠 꾸러미는 본관 1층 교무실 금고 안 (번호: 참사 당일 날짜)',done:!!flags.b1Open}
    ])},
    {id:'special',title:'특별 미션 · 그날의 진실',purpose:'발견한 기록을 대조해 과거 사건의 모순과 빠진 이름을 확인한다. 선배 수색과 별도의 진상 조사다.',items:[
      {id:'contradiction',title:'방송부원과 경비의 진술 대조 — 추리 보드에서 모순 지적하기',done:cd.done,progress:`${cd.n}/${cd.total}`,
        where:!(has('n23')&&has('n24'))?'방송부원 진술서와 경비 일지를 모두 찾아야 한다':!cd.pointed?'추리 보드에서 두 기록을 빨간 실로 이어 모순을 지적하라':!cd.solved?'추리 보드 질문: 두 말이 모두 사실일 수 있는 이유 (펌프실 도면)':'',
        steps:[{t:'두 기록을 실로 이어 모순 지적',done:cd.pointed},{t:'두 말이 모두 사실인 이유 밝히기',done:cd.solved}]},
      {id:'witnesses',title:'사건 증언 테이프 6개 복원',done:count(flags.mega?.tapes)>=6,progress:`${Math.min(6,count(flags.mega?.tapes))}/6`},
      {id:'names',title:'잊힌 이름의 명찰 12개 확인',done:count(flags.mega?.tags)>=12,progress:`${Math.min(12,count(flags.mega?.tags))}/12`},
      {id:'five',title:'다섯 책임자의 몫 — 증거와 진술 맞추기',done:L.done===CULPRITS.length,progress:`${L.stages}/${L.total}`,started:L.started,
        steps:L.rows.map(r=>({t:ledgerStepText(r),done:r.done}))}
    ]}
  ];
}
export function recordCompleted(log,section,text,chapter){
  if(!text||log.some(x=>x.s===section&&x.t===text))return;
  log.push({s:section,t:text,ch:chapter});if(log.length>80)log.shift();
}

export function normalizeCompletedLog(value){
 return Array.isArray(value)?value.filter(x=>x&&typeof x.s==='string'&&typeof x.t==='string').slice(-80):[];
}
