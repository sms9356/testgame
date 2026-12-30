// 서린고 : 잊혀진 시간 — 동행 주인공 (플레이어가 고르지 않은 쪽: 지훈을 고르면 서연, 서연을 고르면 지훈)
//   · 이동: 플레이어와 같은 충돌(재건축 본관 · 별관 · 바깥 = npcAI 걷기 격자(RBG.groundAt / RBG.blocked) + A* + 계단 길 · 문 열고 닫기)
//           격자가 없는 곳(지하 · 체육관 · 수영장 · 급식실 · 예전 층)은 플레이어가 실제로 걸은 발자취(브레드크럼)를 그대로 밟는다 — 벽을 뚫을 수 없다
//           떨어지면 길을 다시 찾고, 그래도 안 되면 '플레이어가 보지 않을 때만' 뒤쪽으로 옮긴다 (보이는 순간이동 없음)
//   · 행동: 주인공과 같은 걷기 · 달리기 속도(moveFeel.SPEED) · 가감속 · 회전, Walk/Run/Idle 애니메이션, 플레이어가 손전등을 켜면 같이 켠다,
//           단서 · 문 · 플레이어 쪽을 바라본다, 플레이어가 조사(UI) 중이면 멈춰 기다린다
//   · 말: 장소 · 진행 · 찾은 물건 · 시간 · 가만히 있음에 맞춘 짧은 혼잣말 (쿨다운) · [E] 대화하기 (녹음이 있는 줄은 소리도 — talkVoice.js)
//   · 끄기: 설정 '동행 캐릭터'(SET.companion) · ?nocomp (이번 실행만) — 게임 중에 바꾸면 setEnabled 로 바로 사라지고 · 다시 켜면 보이지 않는 뒤쪽에서 나타난다
// 앞부분(대사 고르기 · 대화 · 발자취 · 판정)은 THREE 없이 동작한다 (tests/companion.test.mjs)
import { createNPC, stepNPC, walkableAt, nearestFree, gridLOS, followGoal, behindYaw, retarget, followStop, sideStep, unstickCell, dodgeView } from './npcAI.js?v=578';
import { canTeleportUnseen, occludes } from './minaDirector.js?v=578';
import { SPEED } from './moveFeel.js?v=578';

// ───────────────────────── 1. 대사 (한국어 원문 = 번역 사전 키 · lang/*.json) ─────────────────────────
// s: 서연이 지훈에게 · j: 지훈이 서연에게 (둘 다 반말 — partnerRadio · story.js 말투)
export const COMP_NAME = { seoyeon: '서연', jihun: '지훈' };
export const otherChar = c => (c === 'jihun' ? 'seoyeon' : 'jihun');
// 혼잣말: when(ctx) 가 참이면 후보. once: 한 게임에 한 번 · cd: 같은 줄 다시 하기까지(초)
export const REMARKS = [
  { id: 'mina_found', once: true, when: c => c.minaFound,
    s: '선배… 진짜 다행이다. 이제 같이 나가자.', j: '민아야… 이제 됐어. 같이 나가자.' },
  { id: 'cam', once: true, when: c => c.cam,
    s: '선배 캠코더… 선배가 여기까지 왔었다는 거잖아.', j: '민아 캠코더야… 여기까지 왔었던 거야.' },
  { id: 'run', cd: 90, when: c => c.playerRanAhead,
    s: '너무 빨리 가지 마! 무전 끊기겠어.', j: '서연아, 너무 서두르지 마. 무전 잡히는 데 있어.' },
  { id: 'dark', cd: 240, when: c => c.inside && !c.light,
    s: '지훈아, 손전등 켜. 아무것도 안 보여.', j: '서연아, 손전등 켜. 너무 어두워.' },
  { id: 'lowbat', cd: 300, when: c => c.light && c.battery < 20,
    s: '배터리 얼마 안 남았지? 아껴 써.', j: '배터리 아껴. 꼭 필요할 때만 켜자.' },
  { id: 'enter', once: true, when: c => c.inside,
    s: '안은 완전 깜깜하네… 지훈아, 천천히 가자.', j: '안이 생각보다 더 어둡다. 서연아, 손전등 비추면서 천천히 가.' },
  { id: 'p_bcast', place: 'bcast', s: '방송실… 우리 학교랑 기계가 비슷해. 선배라면 어디부터 봤을까.', j: '방송실이다. 서연아, 여긴 네가 더 잘 알지?' },
  { id: 'p_office', place: 'office', s: '교무실 서류는 함부로 섞지 말자. 순서도 단서일 수 있어.', j: '교무실이야. 서랍 하나하나 다 봐야 할 것 같아.' },
  { id: 'p_guard', place: 'guard', s: '경비실… 근무 일지가 여기 있을 거야.', j: '경비실이다. 근무 일지부터 찾아보자.' },
  { id: 'p_basement', place: 'basement', s: '지하는… 숨이 막혀. 오래 있고 싶지 않아.', j: '지하다. 물 냄새가 나. 빨리 둘러보고 나가자.' },
  { id: 'p_annex', place: 'annex', s: '별관은 공기부터 다르네… 오래된 종이 냄새.', j: '별관은 더 오래된 냄새가 나. 조심하자.' },
  { id: 'p_stairs', place: 'stairs', s: '계단 조심해. 난간 잡고.', j: '계단이야. 발밑 잘 봐.' },
  { id: 'p_class', place: 'classroom', s: '책상이 그대로야… 다들 급하게 나간 것 같아.', j: '교실은 그대로네. 누가 막 나간 것처럼.' },
  { id: 'p_corridor', place: 'corridor', s: '복도가 이렇게 길었나… 발소리가 끝까지 울려.', j: '복도 끝까지 아무것도 안 보여. 천천히 가자.' },
  { id: 'p_outside', place: 'outside', s: '밖은 바람이 차다. 빨리 안으로 들어가자.', j: '밖이 더 조용하네. 오히려 그게 더 신경 쓰여.' },
  { id: 'late', cd: 600, when: c => c.late,
    s: '벌써 시간이 이렇게 됐네… 서두르자.', j: '밤이 깊어지고 있어. 서두르자.' },
  { id: 'idle', cd: 180, when: c => c.idle > 25,
    s: '…지훈아? 괜찮아? 잠깐 쉬었다 가도 돼.', j: '서연아, 괜찮아? 숨 좀 돌리고 가자.' },
];
// 장소 이름(RBG.where · whereText) → 종류
export function placeKind(w) {
  w = String(w || '');
  if (!w) return '';
  if (/방송/.test(w)) return 'bcast';
  if (/교무|교장|행정|상담/.test(w)) return 'office';
  if (/경비/.test(w)) return 'guard';
  if (/지하|B1|펌프|보일러/.test(w)) return 'basement';
  if (/별관/.test(w)) return 'annex';
  if (/계단/.test(w)) return 'stairs';
  if (/\d-\d|반|교실/.test(w)) return 'classroom';
  if (/복도|현관|로비/.test(w)) return 'corridor';
  if (/학교 밖|운동장|정문|바깥|교정|주차/.test(w)) return 'outside';
  return 'other';
}
// 같은 줄을 다시 하기까지(초): 할 때마다 두 배 (최대 8배) — 손전등을 끈 채 다니면 4분마다 같은 말을 되풀이하던 문제
//   장소 줄(p_*)은 장소 '종류'마다 15분 — 예전엔 방 이름마다(1층 복도 · 2층 복도 · 1-1 · 1-2 …) 같은 문장을 다시 했다
export const PLACE_CD = 900;
const remarkCd = (r, n) => (r.cd ?? (r.place ? PLACE_CD : 1e9)) * (1 << Math.min(3, Math.max(0, n - 1)));
// 혼잣말 고르기 (순수 함수): mem { said: {id: t}, n: {id: 횟수}, last: t, places: Set } · gap: 혼잣말 사이 최소 간격(초)
export function pickRemark(ctx, mem, t, who, gap = 35) {
  if (t - (mem.last ?? -1e9) < gap) return null;
  const pk = placeKind(ctx.where), cnt = mem.n ||= {};
  for (const r of REMARKS) {
    const prev = mem.said[r.id];
    if (r.once && prev != null) continue;
    if (prev != null && t - prev < remarkCd(r, cnt[r.id] || 1)) continue;
    if (r.place) { if (r.place !== pk || mem.places.has(ctx.where)) continue; }
    else if (!r.when(ctx)) continue;
    const text = r[who === 'jihun' ? 'j' : 's']; if (!text) continue;
    mem.said[r.id] = t; cnt[r.id] = (cnt[r.id] || 0) + 1; mem.last = t; if (r.place) mem.places.add(ctx.where);
    return { id: r.id, text };
  }
  if (pk && ctx.where) mem.places.add(ctx.where);   // 이 방은 말할 거리가 없다 — 다음에 다시 보지 않는다
  return null;
}
export const newRemarkMem = () => ({ said: {}, n: {}, last: -1e9, places: new Set(), rsaid: {}, rlast: -1e9 });

// ── 상황 반응: 사건이 생긴 그 자리에서 짧게 (혼잣말 간격 35초와 따로 · 반응끼리 6초 간격 · 종류마다 쿨다운) ──
//   ghost_near: 같은 층 12m 안에 유령 · ghost_gone: 유령이 멀어짐(20m · 2초) · examine: 플레이어가 1초 넘게 본 조사 창을 닫음(곁 8m)
//   clue / key: 새 단서 · 열쇠 (예전엔 혼잣말 차례(35초)에 묶여 놓치곤 했다) · blackout / power: 불이 나감 · 들어옴 · chapter: 장이 넘어감 · rejoin: 떨어졌다 다시 따라붙음
//   draft: true = 캐릭터팀 임시 문구 — 대사팀 요청: 문장을 다듬고 lang/*.json 번역을 넣은 뒤 draft 를 지운다 (그 전엔 번역 검사에서 빠진다)
export const REACTIONS = {
  ghost_near: { cd: 45, s: '…그쪽에 뭔가 있는 것 같아. 움직이지 마.', j: '서연아, 거기서 멈춰. 천천히 물러나.' },
  ghost_gone: { cd: 45, s: '…갔어? 심장 터지는 줄 알았어.', j: '갔어. 괜찮아? 조용히 계속 가자.' },
  examine: { cd: 50, s: '뭐였어? 뭔지 말해 줘.', j: '뭐 나왔어? 쓸 만한 거면 챙겨 둬.' },
  clue: { cd: 90, s: '그거 뭐야? 뭐라고 적혀 있는지 읽어 줘… 잘 챙겨 두고.', j: '좋아, 하나 더 찾았어. 잘 챙겨 둬.' },
  key: { cd: 120, s: '열쇠다! 어디 맞는지 하나씩 대 보자.', j: '열쇠네. 어느 문인지 기억해 두자.' },
  blackout: { cd: 90, s: '불 나갔어…! 손전등 켜, 손전등!', j: '정전이야. 눈이 적응될 때까지 가만히 있자.' },
  power: { cd: 90, s: '불 들어왔다… 살 것 같아.', j: '됐다, 불 들어왔어.' },
  chapter: { cd: 60, s: '…조금씩 보이기 시작해. 계속 가 보자.', j: '하나 풀렸어. 다음 거 찾으러 가자.' },
  rejoin: { cd: 120, s: '이제 잘 들려… 무전 끊겨서 놀랐잖아.', j: '이제 들리네. 무전 안 닿는 데까진 가지 마.' },
};
// 반응 고르기 (순수): 없거나 쿨다운이면 null. 말하면 혼잣말 차례도 미룬다(겹쳐 수다스럽지 않게)
export function pickReaction(ev, mem, t, who, gap = 6) {
  const r = REACTIONS[ev]; if (!r || t - (mem.rlast ?? -1e9) < gap) return null;
  const prev = mem.rsaid[ev]; if (prev != null && t - prev < r.cd) return null;
  const text = r[who === 'jihun' ? 'j' : 's']; if (!text) return null;
  mem.rsaid[ev] = t; mem.rlast = t; mem.last = Math.max(mem.last ?? -1e9, t);
  return { id: ev, text, draft: !!r.draft };
}
// 대사팀에 넘길 임시 문구 (번역 사전에 아직 없음)
export function draftCompanionStrings() { const out = []; for (const r of Object.values(REACTIONS)) if (r.draft) out.push(r.s, r.j); return out; }

// ── 인물별 움직임: 같은 따라가기라도 서연 · 지훈이 다르게 ──
//   서연(방송부 · 관찰형 · 겁이 더 많다): 한 걸음 뒤에서 따라오고 자주 두리번거린다. 어둡거나 유령이 가까우면 바짝 붙고, 유령을 처음 보면 잠깐 얼어붙는다
//   지훈(앞장서는 편 · 덤덤): 옆에서 반 걸음 앞. 어두워도 거리를 그대로 두고, 유령이 가까우면 플레이어와 유령 사이로 나선다
//   angles: followGoal 후보 각(뒤쪽 = 0, π/2 = 옆) · look: 주변 물건을 둘러보는 빈도 · freeze: 유령을 보고 멈추는 시간(초)
export const PERSONA = {
  seoyeon: { dist: 1.9, stop: 2.2, trailStop: 2.0, angles: [0, .5, -.5, 1.1, -1.1, 2.0, -2.0], close: 1.2, look: .8, freeze: 1.6, shield: false },
  jihun: { dist: 1.5, stop: 1.8, trailStop: 1.6, angles: [1.75, -1.75, 1.2, -1.2, .6, -.6, 0], close: 1.5, look: .3, freeze: 0, shield: true },
};
const BEHIND = [0, .5, -.5, 1.1, -1.1], SHIELD = [0, .45, -.45, .9, -.9];
// 따라갈 자리 (순수): s { yaw: 플레이어 P.yaw, px, pz, dark, ghost: { x, z } | null } → { yaw, angles, dist, stop } (followGoal 에 그대로)
export function followAim(who, s, out = {}) {
  const p = PERSONA[who] || PERSONA.seoyeon; out.yaw = behindYaw(s.yaw); out.angles = p.angles; out.dist = p.dist; out.stop = p.stop;
  if (s.ghost) {
    if (p.shield) { const gx = s.ghost.x - s.px, gz = s.ghost.z - s.pz; out.yaw = Math.atan2(gx, gz) + Math.PI; out.angles = SHIELD; out.dist = 1.3; out.stop = 1.6; }   // 유령 쪽 1.3m (followGoal 은 yaw 반대쪽에 둔다)
    else { out.angles = BEHIND; out.dist = p.close; out.stop = 1.5; }
  } else if (s.dark && !p.shield) { out.angles = BEHIND; out.dist = p.close; out.stop = 1.6; }
  return out;
}

// 대화하기: 선택지 · 대답 (진행 단계에 맞춰 — 지금 장보다 앞선 내용은 말하지 않는다)
export const TALK_TITLE = { seoyeon: '서연과 대화', jihun: '지훈과 대화' };
export const TALK_LABEL = { seoyeon: '서연과 대화하기', jihun: '지훈과 대화하기' };
export const TALK_OPEN = { seoyeon: '응, 왜?', jihun: '응, 말해.' };
export const TALK_TOPICS = [
  { id: 'hint', label: '지금 뭘 해야 하지?' },
  { id: 'place', label: '여긴 어떤 곳이야?' },
  { id: 'clues', label: '지금까지 찾은 단서 얘기' },
  { id: 'mina', label: '민아 얘기' },
  { id: 'small', label: '그냥 얘기하자' },
  { id: 'bye', label: '됐어, 가자' },
];
export const PLACE_TALK = {
  bcast: { s: '방송실이야. 우리 학교 콘솔이랑 배치가 비슷해. 장비는 내가 볼게.', j: '방송실. 우리 학교 거랑은 다르겠지만, 장비는 서연이 네가 봐 줘.' },
  office: { s: '교무실 쪽이야. 학교가 숨긴 게 있다면 서류로 남아 있을 거야.', j: '교무실 쪽이야. 학교가 뭘 숨겼다면 여기 서류에 흔적이 있을 거야.' },
  guard: { s: '경비실이야. 그날 밤 누가 드나들었는지는 여기 기록에 남았겠지.', j: '경비실. 출입 기록이랑 근무 일지가 있는 곳이야.' },
  basement: { s: '지하야. 학생들은 원래 못 내려오는 곳이야… 왠지 그 이유를 알 것 같아.', j: '지하야. 원래 학생 출입 금지 구역이고. 발밑 조심해.' },
  annex: { s: '별관이야. 본관보다 오래된 건물이라 옛날 자료가 많을 거야.', j: '별관. 본관보다 오래됐어. 옛날 기록은 이쪽에 몰려 있을 거야.' },
  stairs: { s: '계단이야. 층마다 구조가 조금씩 달라서 헷갈리기 쉬워.', j: '계단이야. 위아래로 소리가 잘 울리니까 조용히 다니자.' },
  classroom: { s: '교실이야. 책상 서랍이나 사물함에 뭐가 남아 있을지도 몰라.', j: '교실이야. 서랍이랑 사물함부터 보자.' },
  corridor: { s: '복도야. 여기서 길 잃으면 곤란하니까, 지도 자주 확인하자.', j: '복도야. 방 번호 보면서 가면 길은 안 잃어.' },
  outside: { s: '바깥이야. 정문은 잠겼고… 안으로 들어갈 길을 찾아야 해.', j: '바깥이야. 정문은 잠겼어. 들어갈 수 있는 곳부터 찾자.' },
  other: { s: '나도 처음 와 보는 곳이야. 천천히 둘러보자.', j: '나도 잘 모르는 곳이야. 천천히 둘러보고 뭐 있으면 말해 줘.' },
};
export const MINA_TALK = [   // [조건, s, j] — 앞에서부터 처음 맞는 것 (높은 단계가 먼저)
  [c => c.minaFound, '선배를 찾았어. 이제 남은 건, 하늘 선배 이야기를 제대로 세상에 알리는 거야.', '민아를 찾았어. 이제 하늘 선배 이름을 제대로 불러 줄 차례야.'],
  [c => c.ch >= 4, '선배가 왜 혼자 왔는지 알 것 같아. 하늘 선배랑 같이 쓰던 기사가 있었어. 그걸 끝내려던 거야.', '민아는 하늘 선배랑 쓰던 기사를 혼자서라도 끝내려 했던 것 같아. 고집은 그대로네.'],
  [c => c.ch >= 3, '회의록에 선생님 다섯 명이 나와. 민아 선배도 한 명씩 찾아가서 물어보려던 것 같아.', '회의록에 나오는 교직원이 다섯 명이야. 민아가 물어봤을 때도 다들 말을 돌렸겠지.'],
  [c => c.ch >= 2, '2008년 10월 12일. 윤하늘 선배가 사라진 날이야. 학교는 집에 가던 길이었다고 발표했고.', '일주일 전 오늘, 윤하늘이라는 학생이 사라졌어. 경비 일지는 그날 밤만 찢겨 있고.'],
  [c => c.cam, '선배는 혼자 그날 밤 일을 캐고 있었던 거야. 영상 속 목소리… 끝까지 들어 봐야 해.', '민아는 혼자 일주일 전 일을 쫓고 있었어. 왜 나한테 말 안 했을까.'],
  [() => true, '민아 선배는 우리 서현고 방송부 3학년이야. 어젯밤에 \'1학년 1반\'이라는 메시지 하나 남기고 연락이 끊겼어.', '민아랑은 초등학교 때부터 친구야. 어젯밤 \'1학년 1반\'이라는 메시지가 마지막이었어.'],
];
export const SMALL_TALK = {
  s: ['방송부에선 밤에 녹음한 적도 많았는데… 이렇게 무서운 적은 처음이야.', '지훈아, 이거 끝나면 떡볶이 사. 약속했다?', '중간고사 끝나자마자 이러고 있을 줄 누가 알았겠어.', '선배가 그랬어. 방송은 듣는 사람이 한 명이라도 있으면 끝까지 하는 거라고.'],
  j: ['솔직히 나도 무서워. 그래도 너 혼자 보내는 것보단 낫잖아.', '휴대폰 배터리 아껴 둬. 나중에 민아한테 연락할 때 필요할 거야.', '어릴 때 민아랑 이 학교 담 넘어서 놀던 적 있어. 그땐 이렇게 넓은 줄 몰랐는데.', '나가면 제일 먼저 뭐 할 거야? …난 그냥 잠부터 자고 싶다.'],
};
export const TALK_SHARED = {
  hintMain: '지금 할 일은 이거야. {}',
  hintWhere: '{} 쪽으로 가 보자.',
  hintNone: '일단 주변부터 꼼꼼히 살펴보자.',
  placeName: '여긴 {}.',
  cluesN: '지금까지 단서 {}개. 하나씩 이어 보면 그날 밤이 보일 거야.',
  cluesLast: '제일 최근에 찾은 건 「{}」. 그게 마음에 걸려.',
};
export const CLUES_NONE = { s: '아직 이렇다 할 건 없어. 쪽지든 사진이든, 보이는 건 다 챙기자.', j: '아직 별거 없어. 쪽지든 사진이든 보이는 건 다 챙기자.' };
export const CLUES_CAM = { s: '선배 캠코더 영상이 제일 커. 선배는 녹화를 켜 둔 채 교무실 쪽으로 갔어.', j: '민아 캠코더 영상. 그게 지금 제일 확실한 단서야.' };
const fill = (tpl, v) => tpl.replace('{}', v);
// 대답 (순수 함수): ctx { ch, main, where, loc, clues: [제목…], cam, minaFound } · k: 잡담 순번 → 문장 배열
export function talkAnswer(topic, ctx, who, k = 0) {
  const w = who === 'jihun' ? 'j' : 's';
  if (topic === 'hint') { const out = []; if (ctx.main) out.push(fill(TALK_SHARED.hintMain, ctx.main)); else out.push(TALK_SHARED.hintNone); if (ctx.loc) out.push(fill(TALK_SHARED.hintWhere, ctx.loc)); return out; }
  if (topic === 'place') { const pk = placeKind(ctx.where) || 'other'; const out = []; if (ctx.where) out.push(fill(TALK_SHARED.placeName, ctx.where)); out.push((PLACE_TALK[pk] || PLACE_TALK.other)[w]); return out; }
  if (topic === 'clues') { const L = ctx.clues || []; if (!L.length && !ctx.cam) return [CLUES_NONE[w]]; const out = []; if (L.length) out.push(fill(TALK_SHARED.cluesN, String(L.length))); if (ctx.cam) out.push(CLUES_CAM[w]); if (L.length) out.push(fill(TALK_SHARED.cluesLast, L[L.length - 1])); return out; }
  if (topic === 'mina') { const r = MINA_TALK.find(q => q[0](ctx)); return [r[w === 'j' ? 2 : 1]]; }
  if (topic === 'small') { const L = SMALL_TALK[w]; return [L[((k % L.length) + L.length) % L.length]]; }
  return [];
}
// 민아와 대화하기 (격자 밖에서 민아가 발자취로 따라올 때 — game.js minaFollowTick): 같은 선택지 창 · 글로만 · 진행에 맞춘 줄
export const MINA_TALK_MENU = { title: '민아와 대화', label: '민아와 대화하기', open: '응, 왜?',
  topics: [{ id: 'hint', label: '지금 뭘 해야 하지?' }, { id: 'night', label: '그날 밤 얘기' }, { id: 'ankle', label: '발목은 괜찮아?' }, { id: 'bye', label: '됐어, 가자' }] };
export const MINA_NIGHT = [   // [조건, 줄] — 앞에서부터 처음 맞는 것
  [c => c.aired, '방송… 정말 나갔어. 하늘 언니도 어디선가 들었을까.'],
  [c => c.ch >= 6, '방송실만 가면 돼. 하늘 언니가 못 한 방송, 이번엔 끝까지 하자.'],
  [() => true, '그날 밤 난 여기 없었어. 들은 건 학교 발표뿐이야. 앞뒤가 안 맞아서 직접 온 거고.'],
];
export const MINA_ANKLE = ['아직 좀 시큰거려. 그래도 걸을 만해. 천천히만 가 줘.', '괜찮아. 네가 와 줘서 버티는 거야.'];
// 대답 (순수): ctx { ch, main, loc, aired } · k: 같은 주제 순번
export function minaTalkAnswer(topic, ctx, k = 0) {
  if (topic === 'hint') return talkAnswer('hint', ctx, 'seoyeon');
  if (topic === 'night') return [MINA_NIGHT.find(q => q[0](ctx))[1]];
  if (topic === 'ankle') return [MINA_ANKLE[((k % MINA_ANKLE.length) + MINA_ANKLE.length) % MINA_ANKLE.length]];
  return [];
}
// 번역 사전에 넣어야 할 모든 원문 (tests · tools)
export function allCompanionStrings() {
  const out = new Set();
  for (const r of REMARKS) { out.add(r.s); out.add(r.j); }
  for (const r of Object.values(REACTIONS)) if (!r.draft) { out.add(r.s); out.add(r.j); }   // 임시 문구(draft)는 draftCompanionStrings — 대사팀 요청
  for (const v of Object.values(PLACE_TALK)) { out.add(v.s); out.add(v.j); }
  for (const r of MINA_TALK) { out.add(r[1]); out.add(r[2]); }
  for (const L of Object.values(SMALL_TALK)) L.forEach(x => out.add(x));
  Object.values(TALK_SHARED).forEach(x => out.add(x));
  [CLUES_NONE, CLUES_CAM].forEach(v => { out.add(v.s); out.add(v.j); });
  [TALK_TITLE, TALK_LABEL, TALK_OPEN, COMP_NAME].forEach(o => Object.values(o).forEach(x => out.add(x)));
  TALK_TOPICS.forEach(t => out.add(t.label));
  out.add(MINA_TALK_MENU.title); out.add(MINA_TALK_MENU.label); out.add(MINA_TALK_MENU.open); MINA_TALK_MENU.topics.forEach(t => out.add(t.label)); MINA_NIGHT.forEach(q => out.add(q[1])); MINA_ANKLE.forEach(x => out.add(x));
  return [...out];
}

// ───────────────────────── 2. 발자취 (격자가 없는 곳에서 따라가기) ─────────────────────────
// 플레이어가 실제로 지나간 자리만 밟는다 → 벽 · 가구를 뚫을 수 없다. 점: { f(게임 층), x, z, y(층 안 높이), s(누적 거리) }
export function createTrail(max = 600) { return { pts: [], max, s: 0, base: 0 }; }
export function trailPush(T, f, x, z, y, minD = .3) {
  const L = T.pts, p = L[L.length - 1];
  if (p && p.f === f) { const d = Math.hypot(x - p.x, z - p.z); if (d < minD && Math.abs(y - p.y) < .3) return false; T.s += Math.min(d, 3); }
  L.push({ f, x, z, y, s: T.s, jump: !p || p.f !== f || Math.hypot(x - p.x, z - p.z) > 3 || Math.abs(y - p.y) > 1.2 });   // jump: 층이 바뀌거나 3m 넘게 튄 곳(순간 이동) · 높이만 튄 곳(엘리베이터는 같은 자리에서 층이 바뀐다) — 보이지 않을 때만 건넌다
  if (L.length > T.max) { L.shift(); T.base++; }
  return true;
}
// 발자취 위 i 번째 점에서 앞으로 dist 만큼 → 새 위치 · 다음 점 번호 (o 를 채워 돌려준다)
export function trailAdvance(T, o, dist) {
  const L = T.pts;
  while (dist > 1e-4 && o.i < L.length) {
    const p = L[o.i];
    if (p.f !== o.f || p.jump && (Math.hypot(p.x - o.x, p.z - o.z) > 3 || Math.abs((p.y || 0) - (o.y || 0)) > 1.2)) { o.blockedJump = true; return o; }   // 건너뛰기 지점: 부른 쪽이 '보이지 않을 때' 옮긴다
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
    if (d <= dist) { o.x = p.x; o.z = p.z; o.y = p.y; o.i++; dist -= d; continue; }
    const k = dist / d; o.x += dx * k; o.z += dz * k; o.y += (p.y - o.y) * k; dist = 0;
  }
  o.blockedJump = false; return o;
}
// 발자취에서 (f, x, z) 에 가장 가까운 점 번호 (r m 안 · 없으면 -1)
export function trailNearest(T, f, x, z, r = 2.5, y = null) {   // y: 발 높이 — 위아래로 겹친 계단에서 다른 층 발자취에 붙지 않게
  let best = -1, bd = r * r; const L = T.pts;
  for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; if (p.f !== f || (y != null && Math.abs((p.y || 0) - y) > 1.2)) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
// 발자취 끝(플레이어)에서 뒤로 d m 지점의 번호 — 같은 층 · 건너뛰기 없이. 발자취가 그만큼 길지 않으면 -1
export function trailBackIndex(T, d) {
  const L = T.pts; if (!L.length) return -1; let k = L.length - 1;
  while (k > 0 && L[k].s > T.s - d && L[k - 1].f === L[k].f && !L[k].jump) k--;
  return L[k].s <= T.s - d * .8 ? k : -1;
}
// 플레이어 층(f)의 발자취 중 플레이어에게서 dmin ~ dmax m 뒤 · 보이지 않는 점 (층을 건너 따라올 때 나타날 자리) — 없으면 -1
export function trailHiddenBack(T, f, unseen, dmin = 2.5, dmax = 14) {
  const L = T.pts; for (let k = L.length - 1; k >= 0; k--) { const p = L[k]; if (p.f !== f) break; const back = T.s - p.s; if (back > dmax) break;
    if (back >= dmin && unseen(p.f, p.x, p.z)) return k; if (p.jump) break; }
  return -1;
}
// ── 발자취 따라가기 (동행 주인공 · 민아 공용 — 예전엔 game.js minaTrailTick 과 여기 trailTick 두 벌이었다) ──
//   F: createTrailFollower(T) · E: { pf, px, pz (플레이어 층 · 자리), hold (플레이어가 조사 중 — 5m 안이면 멈춤), stop (발자취를 따라 플레이어 뒤 몇 m 에서 멈출지),
//        walk, run (속도), unseen(f, x, z) (그 자리가 플레이어 시야 밖), hidden (지금 따라오는 쪽이 보이지 않음) }
//   발자취 번호는 오래된 점이 지워질 때 당겨진다(T.base) — 예전 동행 trailTick 은 이걸 몰라 점을 하나씩 건너뛰며 모퉁이를 가로질렀다(벽 통과)
export function createTrailFollower(T) { return { T, o: { i: 0, f: 0, x: 0, z: 0, y: 0, blockedJump: false }, lb: T.base, on: false, f: 0, x: 0, z: 0, y: 0, yaw: 0, v: 0, speed: 0, jw: 0, sepT: 0, moved: false, stats: { frames: 0, jumps: 0, rejoins: 0, waits: 0, floorRejoins: 0 } }; }
const putAt = (F, p) => { F.f = p.f; F.x = p.x; F.z = p.z; F.y = p.y; F.v = 0; };
export function trailFollowStep(F, dt, E) {
  const T = F.T, L = T.pts, o = F.o; F.stats.frames++; F.moved = false; F.speed = 0;
  if (T.base !== F.lb) { o.i -= T.base - F.lb; F.lb = T.base; if (o.i < 0) { o.i = 0; F.on = false; } }   // 오래된 점이 지워지면 번호가 당겨진다
  if (o.i > L.length) F.on = false;   // 발자취가 비워졌다 (새 게임 · 테스트)
  const dp = F.f === E.pf ? Math.hypot(E.px - F.x, E.pz - F.z) : 99;
  { const q = L[o.i]; if (F.on && q && !q.jump && q.f === F.f && Math.hypot(q.x - F.x, q.z - F.z) > 3.2) F.on = false; }   // 발자취에서 벗어났다(다른 길로 옮겨짐) → 다시 붙는다
  if (F.on && dp > 30) { F.sepT += dt; if (F.sepT > 2) F.on = false; } else F.sepT = 0;
  if (!F.on && L.length) {   // 붙기: 지금 자리 근처 발자취에서 · 없으면 보이지 않을 때만 플레이어 뒤 발자취로
    const i = dp <= 30 || F.f !== E.pf ? trailNearest(T, F.f, F.x, F.z, 2.5, F.y) : -1;   // 다른 층에 남았어도 제 층 발자취를 따라 계단까지 걸어간다
    if (i >= 0) { F.on = true; o.i = i; }
    else if (E.hidden) { let k = trailBackIndex(T, 2.4); if (k >= 0 && !E.unseen(L[k].f, L[k].x, L[k].z)) k = trailHiddenBack(T, E.pf, E.unseen);
      if (k >= 0) { putAt(F, L[k]); o.i = k; F.on = true; F.stats.rejoins++; } else F.stats.waits++; }
    else F.stats.waits++;
  }
  const end = T.s - E.stop; let gi = L.length - 1; while (gi > 0 && L[gi].s > end && L[gi - 1].f === L[gi].f) gi--;
  const ahead = L.length - 1 - o.i, want = !F.on || o.i >= gi ? 0 : E.hold ? (dp < 5 ? 0 : E.walk) : (dp > 6 || ahead > 25 ? E.run : E.walk);
  F.v += (want - F.v) * Math.min(1, dt * (want > F.v ? 3.6 : 6));   // 가감속
  if (!(F.on && F.v > .05 && o.i <= gi)) { F.v = want > 0 ? F.v : 0; F.jw = 0; return F; }
  o.f = F.f; o.x = F.x; o.z = F.z; o.y = F.y; trailAdvance(T, o, F.v * dt);
  if (o.blockedJump) {   // 층이 바뀌거나 크게 튄 곳: 지금 자리 · 건너갈 자리가 둘 다 보이지 않을 때만 건넌다
    const q = L[o.i]; F.jw += dt; F.v = Math.min(F.v, .3);
    if (q && E.hidden && (E.unseen(q.f, q.x, q.z) || (F.jw > 6 && Math.hypot(q.x - E.px, q.z - E.pz) > 12))) { putAt(F, q); o.i++; F.stats.jumps++; F.jw = 0; }
    else if (q && F.f !== E.pf && E.hidden && F.jw > 2.5) {   // 다른 층에 남겨짐 · 도착 자리는 플레이어 눈앞 → 플레이어 층 발자취의 보이지 않는 뒤쪽에서 나타난다 (예전: 플레이어가 12m 떠날 때까지 기다림)
      const k = trailHiddenBack(T, E.pf, E.unseen); if (k >= 0) { putAt(F, L[k]); o.i = k; F.stats.jumps++; F.stats.floorRejoins++; F.jw = 0; } }
    return F;
  }
  const dx = o.x - F.x, dz = o.z - F.z; F.x = o.x; F.z = o.z; F.y = o.y; F.jw = 0;
  if (dx * dx + dz * dz > 1e-6) { const ty = Math.atan2(dx, dz), e = Math.atan2(Math.sin(ty - F.yaw), Math.cos(ty - F.yaw)); F.yaw += Math.sign(e) * Math.min(Math.abs(e), dt * 6); F.moved = true; F.speed = Math.hypot(dx, dz) / Math.max(dt, 1e-4); }
  return F;
}
// 따라가기 속도: 주인공과 같은 걷기 · 달리기 (가까우면 멈춤)
export function compSpeed(d, stop = 2.0) { if (d < stop) return 0; if (d > 7) return SPEED.run; if (d > 4.5) return (SPEED.walk + SPEED.run) / 2; return SPEED.walk; }
// 플레이어 시야 밖인가: 카메라 앞 방향(fx, fz)과 이루는 각이 넓거나 멀거나 가려졌으면 — 민아(minaDirector.canTeleportUnseen)와 같은 판정 + 22m 넘으면 안 보임
export function unseenFrom(cx, cz, fx, fz, x, z, los = true, fov = 1.15) {
  const d = Math.hypot(x - cx, z - cz); if (d < 1.2) return false; if (los && d > 22) return true;
  return canTeleportUnseen(cx, cz, fx, fz, x, z, los, fov);
}
// 상자 충돌체 안에 들어가 있나 (판정용 · 반경 r 만큼 안쪽)
export function insideBoxes(cols, x, z, r = .05, foot = 0) {
  for (const c of cols) { if (c.off || (c.h != null && c.h <= foot + .34) || (c.y0 != null && c.y0 > 1.5)) continue; if (x > c.x1 + r && x < c.x2 - r && z > c.z1 + r && z < c.z2 - r) return true; }
  return false;
}

// ───────────────────────── 3. 게임 연결 ─────────────────────────
// ctx.trail: 플레이어 발자취 (game.js 가 민아와 같은 한 벌을 넘긴다 — 예전엔 둘이 같은 점을 따로 쌓았다)
// info(): { active(), ctx() (1초마다 · 대사용), poi(x, z), sense() (0.25초마다 · 가벼운 상황: { ghost, gx, gz, dark, ui, focus, fx, fz }) } — 한 번 만들어 둔 객체를 돌려줄 것
export function installCompanion(ctx) {
  const { THREE, scene, P, R, nav, floors, npcLoad, npcVisuals, char, isPlaying, subtitle, info, camera, busy, debug } = ctx;
  const who = () => otherChar(char()), name = () => COMP_NAME[who()];
  const clock = ctx.now || (() => performance.now() / 1000);
  const stats = { frames: 0, ms: 0, msMax: 0, navFrames: 0, trailFrames: 0, teleports: 0, seenTeleports: 0, jumps: 0, remarks: 0, reactions: 0, events: {}, talks: 0, replans: 0, plans: 0, patches: 0, sideSteps: 0, viewYields: 0, unstuck: 0, violations: 0, doorsOpened: 0, doorsClosed: 0, mode: 'off' };
  // 목소리 출연: 동행은 화면에 나오지 않고 대사 · 무전 · 상황 반응(자막 · 음성)으로만 함께한다 (사용자 결정). 모델을 받지 않아 메모리 · 그리기도 줄어든다. ctx.voiceOnly === false 로 예전처럼 보이게 할 수 있다.
  const VOICE_ONLY = ctx.voiceOnly !== false;
  const holder = new THREE.Group(); holder.name = 'COMPANION'; holder.visible = false; scene.add(holder);
  // 손전등: 처음부터 장면에 두고(셰이더 다시 만들기 없음) 세기만 바꾼다 · 그림자 없음
  const torch = new THREE.SpotLight(0xfff0d0, 0, 16, .5, .9, 1.4); torch.position.set(.18, 1.15, .25); torch.target.position.set(0, .3, 6); holder.add(torch, torch.target);
  let loadedFor = '', anim = '';
  function ensureModel() { if (VOICE_ONLY) return; const c = who(); if (loadedFor === c) return; loadedFor = c; for (const ch of [...holder.children]) if (ch !== torch && ch !== torch.target) holder.remove(ch); delete holder.userData.characterModel; anim = '';
    npcLoad(c, holder, { url: `assets/characters/${c}.glb`, height: c === 'jihun' ? 1.75 : 1.62, native: true, yawDegrees: 180, clipNames: ['idle'] }); }
  function play(n) { if (anim === n || !holder.userData.characterModel) return; anim = n; try { npcVisuals.play(holder, n, { fade: n === 'Idle' ? .4 : .25, speed: 1 }); } catch (e) { /* */ } }
  // 상태: mode 'nav'(격자) · 'trail'(발자취) · 'off'
  const C = { mode: 'off', f: 0, x: 0, z: 0, y: 0, yaw: 0, v: 0, vis: false, lookT: 0, lx: 0, lz: 0, placed: false, wait: 0, sepT: 0, ghost: null, dark: false };
  const trail = ctx.trail || createTrail(), TF = createTrailFollower(trail);
  const n = createNPC({ id: 'companion', tasks: [{ f: 0, x: 0, z: 0, act: 'wait', dur: .2 }], speed: SPEED.walk }); n.opened = [];
  const TASK = { f: 0, x: 0, z: 0, act: 'wait', dur: .2 }, GOAL = { x: 0, z: 0 }, AIM = {}, AS = { yaw: 0, px: 0, pz: 0, dark: false, ghost: null };
  let N = null, env = null, FH = 4;
  function navReady() {
    N = nav(); if (!N) return false; if (!N.buildTick(3)) return false;
    if (!env) { FH = R.MAIN.spec.FH; env = Object.assign(Object.create(null), N.env, { player: N.env.player, event(m, type) { if (type === 'stuck') stats.replans++; } }); }
    return true;
  }
  const layerY = f => N.layerY(f);
  // 동행이 서 있는 곳의 걷기 층 (격자 · 바깥) — 없으면 -9
  function layerOf(f, x, z, y) {
    if (f !== 0 || !N) return -9; const k = Math.round(y / FH);
    if (Math.abs(y - k * FH) < .3 && N.grids[k] && N.layers[k] && !N.layers[k].out && walkableAt(N.grids[k], x, z)) return k;
    if (y < 1 && N.grids[N.OUT] && walkableAt(N.grids[N.OUT], x, z)) return N.OUT;
    return -9;
  }
  // 시야
  const _d = new THREE.Vector3();
  function unseen(f, x, z) {
    if (f !== P.floor) return true; camera.getWorldDirection(_d);
    let los = true; if (C.mode === 'nav' && N) { const pf = N.playerLayer(), G = N.grids[pf]; los = !!(G && gridLOS(G, P.x, P.z, x, z)); }
    return unseenFrom(camera.position.x, camera.position.z, _d.x, _d.z, x, z, los);
  }
  const V = { cx: 0, cz: 0, tx: 0, tz: 0 };
  function viewRay() { camera.getWorldDirection(_d); const l = Math.hypot(_d.x, _d.z) || 1, d = Math.hypot(camera.position.x - P.x, camera.position.z - P.z) + 2.6; V.cx = camera.position.x; V.cz = camera.position.z; V.tx = V.cx + _d.x / l * d; V.tz = V.cz + _d.z / l * d; return V; }
  function aim() { AS.yaw = P.yaw; AS.px = P.x; AS.pz = P.z; AS.dark = C.dark; AS.ghost = C.ghost; return followAim(who(), AS, AIM); }
  // ── 격자 모드 ──
  function navPlace(f, x, z, r = .6) { const G = N.grids[f]; if (!G) return false; const c = nearestFree(G, x, z, r); if (c < 0) return false;
    n.f = f; n.x = G.x0 + (c % G.nx + .5) * G.cell; n.z = G.z0 + (((c / G.nx) | 0) + .5) * G.cell; n.state = 'idle'; n.t = 1e9; n.hop = null; n.toF = -1; n.pn = 0; n.stuckN = 0; n.fails = 0; n.cv = 0; return true; }
  function navBehind(pf, mustHide) {   // 플레이어 뒤쪽 걸을 수 있는 자리 (가려진 자리 우선)
    const G = N.grids[pf]; if (!G) return false;
    for (const d of [2.6, 3.6, 1.8, 5]) { followGoal(P.x, P.z, behindYaw(P.yaw), (x, z) => walkableAt(G, x, z) && gridLOS(G, P.x, P.z, x, z) && (!mustHide || unseen(P.floor, x, z)), d, GOAL); if (GOAL.x !== P.x || GOAL.z !== P.z) return navPlace(pf, GOAL.x, GOAL.z, .3); }
    return false;
  }
  const clearAt = f => (x, z) => { const G = N.grids[f]; return !!G && walkableAt(G, x, z) && !R.blocked(x, z, layerY(f), .3); };
  function moveTo(f, x, z, sp) { n.speed = sp; const r = retarget(n, TASK, env, N.grids[f], f, x, z, 0); if (r === 'plan') stats.plans++; return r !== 'fail'; }
  let goalT = 0;
  function navTick(dt, pf) {
    const pl = env.player; pl.x = P.x; pl.z = P.z; pl.f = pf; pl.y = P.sh || 0; pl.on = isPlaying();
    const onStairs = pf !== N.OUT && Math.abs((P.sh || 0) - pf * FH) > .25;
    let same = n.f === pf && n.state !== 'stair'; const dp = Math.hypot(P.x - n.x, P.z - n.z);
    // 떨어짐 · 길이 계속 끊김 → 보이지 않을 때만 뒤로 옮긴다
    if ((dp > 35 || n.fails >= 3 || n.stuckN >= 3) && n.state !== 'stair' && !onStairs) {
      C.sepT += dt; const hid = !same || unseen(0, n.x, n.z);
      if (hid && navBehind(pf, true)) { stats.teleports++; C.sepT = 0; same = true; if (dp > 15 || !same) fire('rejoin'); }
      else if (C.sepT > 20 && !same && navBehind(pf, false)) { stats.teleports++; C.sepT = 0; same = true; }   // 다른 층에 오래 막혔을 때만 (그 층은 보이지 않는다)
    } else if (dp < 6 && same) C.sepT = 0;
    const waitHere = !isPlaying() || C.wait > 0;
    if ((goalT -= dt) <= 0 && !onStairs && n.state !== 'stair' && n.state !== 'yield') {
      goalT = .3; aim(); const sp = waitHere && same && dp < 6 ? 0 : compSpeed(same ? dp : 99, AIM.stop), G = N.grids[n.f];
      if (sp === 0) {
        followStop(n, true);
        if (n.state === 'idle' && same && G) {
          // 플레이어가 바로 붙으면(0.75m) 한 걸음 비켜서고 · 플레이어가 보는 곳을 가리면 옆으로 · 가구 속이면 빠져나온다
          if (dp < .75 && sideStep(G, n.x, n.z, P.x, P.z, clearAt(n.f), GOAL)) { if (moveTo(n.f, GOAL.x, GOAL.z, 1.2)) stats.sideSteps++; }
          else if (isPlaying() && occludes(viewRay().cx, V.cz, V.tx, V.tz, n.x, n.z, .4) && dodgeView(G, n.x, n.z, V, clearAt(n.f), occludes, GOAL)) { if (moveTo(n.f, GOAL.x, GOAL.z, 1.2)) stats.viewYields++; }
          else { const c = unstickCell(G, n.x, n.z); if (c >= 0 && moveTo(n.f, G.x0 + (c % G.nx + .5) * G.cell, G.z0 + (((c / G.nx) | 0) + .5) * G.cell, 1.1)) stats.unstuck++; }
        }
      } else { const Gp = N.grids[pf], lf = R.liftFront && R.liftFront(P); if (lf) { GOAL.x = lf.x; GOAL.z = lf.z; } else followGoal(P.x, P.z, AIM.yaw, (x, z) => walkableAt(Gp, x, z) && gridLOS(Gp, P.x, P.z, x, z), AIM.dist, GOAL, AIM.angles);
        n.speed = sp; const r = retarget(n, TASK, env, Gp, pf, GOAL.x, GOAL.z, .9);
        if (r === 'fail') { n.fails = (n.fails || 0) + 1; n.t = 1e9; } else if (r !== 'keep') { n.fails = 0; if (r === 'patch') stats.patches++; else stats.plans++; } }
    }
    stepNPC(n, Math.min(dt, .1), env);
    if (n.state === 'act' || (n.state === 'idle' && n.t < 1e8)) { n.state = 'idle'; n.t = 1e9; }
    closeDoors();
    C.f = 0; C.x = n.x; C.z = n.z; C.y = n.state === 'stair' && n.hop ? n.y : layerY(n.f); C.v = n.v; C.yaw = n.yaw; C.stair = n.state === 'stair';
  }
  function closeDoors() {   // 지나온 문: 1.6m 지나갔고 플레이어가 6m 안에 없으면 닫는다 (플레이어가 열어 둔 문은 건드리지 않는다 — n.opened 는 동행이 연 문만)
    if (n.opened.length !== stats._op) { stats.doorsOpened += Math.max(0, n.opened.length - (stats._op || 0)); }
    for (let i = n.opened.length - 1; i >= 0; i--) { const d = n.opened[i], y = C.y;
      if (Math.abs(d.py - y) > 1.2) { n.opened.splice(i, 1); continue; }
      if (Math.hypot(d.mx - n.x, d.mz - n.z) > 1.6 && Math.hypot(d.mx - P.x, d.mz - P.z) > 6) { if (d.target > .5) { R.toggleDoor(d); stats.doorsClosed++; } n.opened.splice(i, 1); } }
    stats._op = n.opened.length;
  }
  // ── 발자취 모드 (민아와 같은 trailFollowStep) ──
  const TE = { pf: 0, px: 0, pz: 0, hold: false, stop: 1.8, walk: SPEED.walk, run: SPEED.run, unseen, hidden: true };
  function trailTick(dt) {
    TF.f = C.f; TF.x = C.x; TF.z = C.z; TF.y = C.y; TF.yaw = C.yaw;
    TE.pf = P.floor; TE.px = P.x; TE.pz = P.z; TE.hold = !isPlaying() || C.wait > 0; TE.stop = (PERSONA[who()] || PERSONA.seoyeon).trailStop; TE.hidden = !C.vis || unseen(C.f, C.x, C.z);
    const j0 = TF.stats.jumps + TF.stats.rejoins; trailFollowStep(TF, dt, TE); if (TF.stats.jumps + TF.stats.rejoins !== j0) stats.jumps++;
    C.f = TF.f; C.x = TF.x; C.z = TF.z; C.y = TF.y; C.yaw = TF.yaw; C.v = TF.speed; C.stair = false;
  }
  function trailJoin() { TF.on = false; TF.v = 0; TF.f = C.f; TF.x = C.x; TF.z = C.z; TF.y = C.y; }
  // ── 상황 감지 (0.25초) · 반응 · 시선 · 혼잣말 ──
  const mem = newRemarkMem(); let ctxT = 1, lastDocs = -1, lastKeys = -1, lastCh = 0, idleT = 0, lpx = 0, lpz = 0, ranT = 0;
  const SN = { t: 0, ghost: false, goneT: 0, dark: null, ui: false, uiT: 0, pend: null };
  const REACT_PRIO = { ghost_near: 3, blackout: 2, ghost_gone: 2, clue: 1, key: 1, chapter: 1, examine: 0, power: 0, rejoin: 0 };
  function fire(ev) { stats.events[ev] = (stats.events[ev] || 0) + 1; if (!SN.pend || (REACT_PRIO[ev] || 0) >= (REACT_PRIO[SN.pend.ev] || 0)) SN.pend = { ev, t: clock() }; }
  function lookAt(x, z, sec) { C.lx = x; C.lz = z; C.lookT = Math.max(C.lookT, sec); }
  function senseTick(dt, I) {
    if ((SN.t -= dt) > 0) return; SN.t = .25;
    const s = I.sense ? I.sense() : null, p = PERSONA[who()] || PERSONA.seoyeon;
    if (s) {
      const dG = s.ghost ? Math.hypot(s.gx - P.x, s.gz - P.z) : 99;
      C.ghost = dG < 14 ? (C.ghost || {}) : null; if (C.ghost) { C.ghost.x = s.gx; C.ghost.z = s.gz; }
      if (!SN.ghost && dG < 12) { SN.ghost = true; SN.goneT = 0; fire('ghost_near'); lookAt(s.gx, s.gz, 2.5); if (p.freeze) C.wait = Math.max(C.wait, p.freeze); }   // 서연: 잠깐 얼어붙는다
      else if (SN.ghost && dG > 20) { if ((SN.goneT += .25) > 2) { SN.ghost = false; fire('ghost_gone'); } } else SN.goneT = 0;
      if (SN.dark != null && !!s.dark !== SN.dark) fire(s.dark ? 'blackout' : 'power'); SN.dark = C.dark = !!s.dark;
      if (s.ui && !SN.ui) { SN.uiT = 0; if (s.focus && Math.hypot(P.x - C.x, P.z - C.z) < 8) lookAt(s.fx, s.fz, 1e9); }   // 조사 창: 플레이어가 보는 물건 쪽을 같이 본다
      if (s.ui) SN.uiT += .25; else if (SN.ui) { C.lookT = Math.min(C.lookT, 1.2); if (SN.uiT > 1 && Math.hypot(P.x - C.x, P.z - C.z) < 8) fire('examine'); }
      SN.ui = !!s.ui;
    }
    // 밀린 반응: 말할 수 있을 때 (4초 지나면 버린다 — 늦은 반응은 상황과 안 맞는다)
    if (SN.pend) { const t = clock(); if (t - SN.pend.t > 4) SN.pend = null;
      else if (isPlaying() && C.vis && Math.hypot(P.x - C.x, P.z - C.z) < 12 && !(busy && busy())) { const r = pickReaction(SN.pend.ev, mem, t, who()); SN.pend = null;
        if (r) { subtitle(name(), r.text, 3.2, who()); ctx.voice?.(`cp_r_${r.id}_${who() === 'jihun' ? 'j' : 's'}`); stats.reactions++; C.lastReaction = r; if (r.id === 'clue' || r.id === 'key') lookAt(P.x, P.z, 1.5); } } }
  }
  const _lt = new THREE.Vector3();
  function lookTick(dt, I) {
    C.lookT -= dt; const fy = holder.position.y, p = PERSONA[who()] || PERSONA.seoyeon;
    if (C.lookT <= 0 && I.poi && Math.random() < dt * .5 * p.look) { const q = I.poi(C.x, C.z); if (q) lookAt(q.x, q.z, 2.2); }   // 서연이 더 자주 두리번거린다
    if (C.lookT > 0) _lt.set(C.lx, fy + 1.0, C.lz); else _lt.set(P.x, (floors[P.floor]?.y0 || 0) + (P.sh || 0) + 1.55, P.z);
    holder.userData.lookTarget = _lt;
  }
  function remarkTick(dt, I) {
    const moved = Math.hypot(P.x - lpx, P.z - lpz); lpx = P.x; lpz = P.z; idleT = moved < .02 ? idleT + dt : 0;
    if (P.sprinting && C.mode !== 'off' && Math.hypot(P.x - C.x, P.z - C.z) > 7) ranT += dt; else ranT = 0;
    if ((ctxT -= dt) > 0) return; ctxT = 1;
    const c = I.ctx(), nd = (c.clues || []).length, nk = c.keys | 0, ch = c.ch | 0;   // 새 단서 · 열쇠 · 장: 말할 수 있든 없든 매번 센다 (예전엔 혼잣말 차례가 아니면 놓쳤다)
    if (lastDocs >= 0 && nd > lastDocs) fire('clue'); if (lastKeys >= 0 && nk > lastKeys) fire('key'); if (lastCh && ch > lastCh) fire('chapter');
    lastDocs = nd; lastKeys = nk; lastCh = ch;
    if (!isPlaying() || !C.vis || Math.hypot(P.x - C.x, P.z - C.z) > 9 || SN.pend || (busy && busy())) return;
    c.idle = idleT; c.playerRanAhead = ranT > .8;
    const r = pickRemark(c, mem, clock(), who()); if (!r) return;
    subtitle(name(), r.text, 3.6, who()); ctx.voice?.(`cp_m_${r.id}_${who() === 'jihun' ? 'j' : 's'}`); stats.remarks++;   // 더빙(voice/cp_*): 녹음 없는 문구는 자막만 C.lastRemark = r;
  }
  // ── 매 프레임 ──
  let enabled = true;
  const LQ = { r: null, x: 0, y: 0, z: 0, yaw: 0, y0: 0, obj: holder };   // 엘리베이터에 넘기는 내 자리
  function tick(dt) {
    const t0 = performance.now(); stats.frames++;
    const I = info && info();
    if (!enabled || !I || !I.active()) { holder.visible = false; C.vis = false; stats.mode = C.mode = 'off'; return; }
    ensureModel();
    if (!(R.inLift && R.inLift(P))) trailPush(trail, P.floor, P.x, P.z, (P.walkY ?? P.sh ?? 0));   // 민아와 같은 발자취면 두 번째는 그대로 넘어간다 (0.3m 안 · 같은 점)
    if (C.wait > 0) C.wait -= dt;
    if (!C.placed) { C.placed = true; C.mode = 'off'; C.f = P.floor; C.x = P.x; C.z = P.z; C.y = (P.walkY ?? P.sh ?? 0); C.vis = false; trailJoin(); }
    // 엘리베이터: 문 앞에서부터 타고 내릴 때까지는 승강기가 걸음을 맡는다
    { const lr = R.liftRider && C.vis && C.mode !== 'off' && !api.naive ? (LQ.r ||= R.liftRider('comp')) : null; LQ.x = C.x; LQ.y = C.y; LQ.z = C.z; LQ.yaw = C.yaw; LQ.y0 = floors[0]?.y0 || 0; const r = lr && C.f === 0 ? lr.tick(dt, P, LQ) : null;
      if (r) { C.mode = stats.mode = 'lift'; C.f = 0; C.x = r.x; C.y = r.y; C.z = r.z; C.yaw = r.yaw; C.v = r.v; C.stair = false; holder.visible = !VOICE_ONLY && !!holder.userData.characterModel; holder.position.set(C.x, LQ.y0 + C.y, C.z); holder.rotation.y = C.yaw + Math.PI; play(C.v > .15 ? 'Walk' : 'Idle'); torch.intensity = P.light && P.battery > 0 ? 22 : 0; lookTick(dt, I); return; }
      if (C.mode === 'lift') { C.mode = 'trail'; trailJoin(); } }
    const ready = navReady(), pf = ready ? N.playerLayer() : -9;
    if (ready && pf !== -9) {
      if (C.mode === 'off') { if (navBehind(pf, true) || navBehind(pf, false)) { C.mode = 'nav'; stats.spawns = (stats.spawns || 0) + 1; } }   // 처음 나타남 (게임 시작 · 이어하기 · 설정에서 다시 켬): 보이지 않는 뒤쪽 자리부터
      else if (C.mode === 'trail') { const cl = layerOf(C.f, C.x, C.z, C.y);
        if (cl !== -9 && navPlace(cl, C.x, C.z, .45)) C.mode = 'nav';   // 발자취에서 격자로: 지금 선 자리 그대로
        else if (!C.vis || unseen(C.f, C.x, C.z)) { if (navBehind(pf, true)) { C.mode = 'nav'; stats.teleports++; } } }
    } else if (C.mode === 'nav') { C.f = 0; C.mode = 'trail'; trailJoin(); }   // 격자 밖으로: 지금 자리에서 발자취에 붙는다 (가까운 점이 없으면 보이지 않을 때 뒤쪽 발자취로)
    else if (C.mode === 'off' && (!ready || pf === -9)) { if (ready || trail.s > 30) { const k = trailBackIndex(trail, 2.2); if (k >= 0) { const q = trail.pts[k]; C.f = q.f; C.x = q.x; C.z = q.z; C.y = q.y; trailJoin(); C.mode = 'trail'; } } }
    if (C.mode === 'off') { holder.visible = false; C.vis = false; stats.mode = 'off'; return; }
    senseTick(dt, I);
    if (api.naive) { naiveTick(dt); C.mode = 'naive'; } else
    if (C.mode === 'nav') { stats.navFrames++; navTick(dt, pf); } else { stats.trailFrames++; trailTick(dt); }
    stats.mode = C.mode;
    // 보이기 · 자리
    const F = floors[C.f]; C.vis = C.f === P.floor && !!F; holder.visible = !VOICE_ONLY && C.vis && !!holder.userData.characterModel;
    holder.position.set(C.x, (F ? F.y0 : 0) + C.y, C.z); holder.rotation.y = C.yaw + Math.PI;
    // 서 있을 때는 플레이어(또는 볼 것) 쪽으로 돈다
    if (C.v < .1 && !C.stair) { const tx = C.lookT > 0 ? C.lx : P.x, tz = C.lookT > 0 ? C.lz : P.z, ty = Math.atan2(tx - C.x, tz - C.z), e = Math.atan2(Math.sin(ty - C.yaw), Math.cos(ty - C.yaw)); if (Math.abs(e) > .35 || C.turning) { C.turning = Math.abs(e) > .1; C.yaw += Math.sign(e) * Math.min(Math.abs(e), dt * 3); if (C.mode === 'nav') n.yaw = C.yaw; } }
    play(C.v > .15 || C.turning ? (C.v > 3.6 ? 'Run' : 'Walk') : 'Idle');
    torch.intensity = C.vis && P.light && P.battery > 0 ? 22 : 0;
    lookTick(dt, I); remarkTick(dt, I);
    const ms = performance.now() - t0; stats.ms += ms; if (ms > stats.msMax) stats.msMax = ms;
  }
  // 비교용(예전 방식 · 테스트 전용 api.naive — tests/e2e.mjs 가 '예전 → 새' 위반 수를 비교한다): 플레이어 뒤 1.5m 로 곧장 · 층 상자 충돌만 (재건축 건물 벽은 모른다) · 멀어지면 그 자리로
  function naiveTick(dt) {
    const bx = P.x + Math.sin(P.yaw) * 1.5, bz = P.z + Math.cos(P.yaw) * 1.5, dp = Math.hypot(P.x - C.x, P.z - C.z);
    if (C.f !== P.floor || dp > 14 || Math.abs(C.y - (P.walkY ?? P.sh ?? 0)) > 1.6) { C.f = P.floor; C.x = P.x; C.z = P.z; C.y = (P.walkY ?? P.sh ?? 0); stats.teleports++; C.v = 0; return; }
    C.y += ((P.walkY ?? P.sh ?? 0) - C.y) * Math.min(1, dt * 8); const dx = bx - C.x, dz = bz - C.z, d = Math.hypot(dx, dz), want = dp > 1.9 && d > .25 ? (dp > 5 ? 3.8 : 1.6) : 0;
    C.v += (want - C.v) * Math.min(1, dt * 4); if (C.v < .1 || d < .05) return; const st = Math.min(d, C.v * dt), q = { x: C.x + dx / d * st, z: C.z + dz / d * st };
    if (ctx.collide) ctx.collide((floors[C.f].col || []).filter(c => !c.off && !(c.h != null && c.h <= .34) && Math.abs(c.x1 - q.x) < 30 && Math.abs(c.z1 - q.z) < 30), q, .22);
    C.x = q.x; C.z = q.z; C.yaw = Math.atan2(dx, dz);
  }
  // 판정 (점검 · 테스트): 지금 자리가 벽 · 가구 속인가
  function violation() {
    if (C.mode === 'off' || !C.vis) return false;
    if (C.mode === 'nav') { if (C.stair) return false; const b = !!R.blocked(C.x, C.z, C.y, .12); if (b) { const d = R.nearDoor(C.x, C.z, C.y); (stats.violLog ||= []).push({ x: +C.x.toFixed(2), z: +C.z.toFixed(2), y: C.y, st: n.state, f: n.f, door: d ? [+Math.hypot(d.mx - C.x, d.mz - C.z).toFixed(2), d.target, d.col && d.col.off] : null }); } return b; }
    const F = floors[C.f]; if (!F) return false; if (C.f === 0 && R.inBuilding && R.inBuilding(C.x, C.z)) { if (Math.abs(C.y - Math.round(C.y / FH) * FH) > .2) return false;   // 계단 위(디딤판 상자 사이 높이): 격자 모드의 계단처럼 판정하지 않는다
      const b = !!R.blocked(C.x, C.z, C.y, .12); if (b) (stats.violLog ||= []).push({ trail: 1, x: +C.x.toFixed(2), z: +C.z.toFixed(2), y: +C.y.toFixed(2) }); return b; }
    return insideBoxes(F.col || [], C.x, C.z, .12, 0);
  }
  // ── 대화하기 ──
  function near(r = 2.4) { return C.vis && C.mode !== 'off' && Math.abs(((floors[C.f]?.y0 || 0) + C.y) - ((floors[P.floor]?.y0 || 0) + (P.walkY ?? P.sh ?? 0))) < 1.2 && Math.hypot(C.x - P.x, C.z - P.z) < r; }
  function pick(fx, fz) { if (VOICE_ONLY || !near()) return null; const dx = C.x - P.x, dz = C.z - P.z, d = Math.hypot(dx, dz) || .01; return (dx * fx + dz * fz) / d > .55 ? { label: TALK_LABEL[who()] } : null; }
  let smallK = 0;
  async function talk(choose) {
    stats.talks++; C.wait = 1e9; C.lookT = 0; if (C.mode === 'nav') { n.state = 'idle'; n.t = 1e9; n.pn = 0; }
    const w = who(); let text = TALK_OPEN[w]; ctx.sayTalk?.([text], w);
    try {
      for (let guard = 0; guard < 20; guard++) {
        const i = await choose(TALK_TITLE[w], text, TALK_TOPICS.map(t => ({ label: t.label, esc: t.id === 'bye' })));
        const tp = TALK_TOPICS[i]; if (!tp || tp.id === 'bye') break;
        const c = info().ctx(); const lines = talkAnswer(tp.id, c, w, tp.id === 'small' ? smallK++ : 0);
        C.lastAnswer = { topic: tp.id, lines }; ctx.sayTalk?.(lines, w); text = lines.map(s => `<p>${s}</p>`).join('');
      }
    } finally { C.wait = 1.2; ctx.sayTalk?.([], w); }   // 창을 닫으면 남은 답도 멈춘다
  }
  function reset() { if (LQ.r) LQ.r.off(); C.placed = false; C.mode = 'off'; trail.pts.length = 0; trail.s = 0; TF.on = false; Object.assign(mem, newRemarkMem()); lastDocs = lastKeys = -1; lastCh = 0; SN.pend = null; SN.ghost = false; SN.dark = null; SN.ui = false; C.ghost = null; }
  const api = { voiceOnly: VOICE_ONLY, naive: false, holder, stats, tick, pick, talk, near, violation, reset, trail, follower: TF, state: C, npc: n, mem, setEnabled(v) { const was = enabled; enabled = !!v; if (!enabled) { holder.visible = false; C.vis = false; C.mode = 'off'; stats.mode = 'off'; n.state = 'idle'; n.pn = 0; } else if (!was) { C.placed = false; C.mode = 'off'; } }, enabled: () => enabled, who, waitFor(sec) { C.wait = Math.max(C.wait, sec); }, fire };
  if (debug) window.__comp = api;
  return api;
}
