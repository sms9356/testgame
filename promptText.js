// 조사 안내 글 (v574): 무엇을 하는지(동사)와 어느 키 · 패드 버튼인지를 한곳에서 정한다 — 화면은 game.js updatePrompt, 단추 그림은 gamepad.js promptGlyphs
//   · 글 속에는 기본 키 글자(<kbd>E</kbd>)만 적는다. 바꾼 키와 패드 버튼은 promptGlyphs 가 동작 이름으로 찾아 바꾼다
//   · 이름만 있고 동작이 없는 라벨(「공구함」, 「별관 2층 연결 홀」)에는 종류에 맞는 동사를 붙인다. 이어 붙인 조각은 i18n 이 ' — ' 에서 갈라 따로 번역한다
// '기' 로 끝나지만 물건 이름인 것 (소화기 · 자판기 …) — 라벨이 이걸로 끝나면 동사가 없는 것이다
const NOUN = /(?:녹음|소화|세탁|자판|전화|공중전화|무전|계산|금전등록|정수|건조|세척|세단|복사|제습|발전|발신|수신|환풍|선풍|난방|에어컨|환등|코팅|감지|단말|조절|조작|수화|현미경|악|태극|게양|분무|연|용|그릇|쓰레)기$/;
const DOES = /(?:기|재생|조사|복구|조작|작동|확인|열람|사용|인쇄|호출|입력|테스트|복원|동조|실험|바로잡음)$/;
// 라벨의 뼈대: 상태 표시([꺼짐] · 🔒)와 괄호 설명 · ' — ' 뒤의 보탠 말을 뗀다
const bare = s => String(s || '').replace(/[🔒✓★]/gu, '').replace(/\s*(?:\[[^\]]*\]|\([^()]*\))\s*$/g, '').trim();
//   생활 상호작용의 라벨은 이미 그 나라 말로 옮겨져 온다(lifeKit 의 label) — 한글이 없는 라벨은 동사까지 다 든 문장이라 건드리지 않는다
export function hasVerb(label) { const s = bare(label); if (!s || !/[가-힣]/.test(s)) return true; return s.split(' — ').some(q => { const t = bare(q); return DOES.test(t) && !NOUN.test(t); }); }
// 종류 → 붙일 동사
const VERB = { search: '뒤져 보기', switch: '누르기', light_switch: '누르기', bunker_light: '누르기', tape: '듣기', locker: '열기', bed: '눕기' };
export function verbOf(target) { if (!target || target.raw || hasVerb(target.label)) return ''; if (target.type === 'item') return '줍기'; if (target.type === 'door') return '들어가기'; if (target.type === 'comp' || target.type === 'npc' || target.type === 'minaTalk') return '말 걸기'; const p = target.p || {}; return VERB[p.k] || VERB[p.kind] || '살펴보기'; }
const kbd = k => `<kbd>${k}</kbd>`;
// 대상 → 안내 글 (기본 키 글자). tr = 승강기 글을 먼저 번역하는 함수 (층 수가 섞인 틀이라 통째로 옮긴다)
export function promptHtml(target, tr = s => s) {
  if (target.type === 'rbelev') return tr(target.label).replace(/(^|[\s/])([EQ])\s*[·・]\s*/g, (m, a, k) => a + kbd(k));
  if (target.type === 'stairs') return target.label;
  const v = verbOf(target); return kbd('E') + target.label + (v ? ` — ${v}` : '');
}
export const stairsLabel = (up, down) => [up ? `${kbd('E')}${up === 3 ? '길게 눌러 옥상으로 올라가기' : up === 1 ? '길게 눌러 1층으로 올라가기' : '길게 눌러 위층으로 올라가기'}` : '', down ? `${kbd('Q')}아래층으로 내려가기` : ''].filter(Boolean).join(' &nbsp; ');
