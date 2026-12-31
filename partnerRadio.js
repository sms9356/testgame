// 2인 1조 무전: 고른 주인공은 학교 안을 직접 수색하고, 다른 한 명은 바깥 · 별관 쪽을 맡아 무전기로 이어진다.
//   이야기 고비마다 두 사람이 주고받는 대화 (주인공별로 대사가 다르다 — 서연은 민아의 방송부 후배, 지훈은 민아의 어릴 적 친구)
//   대사 id: pr_<장면>_<s|j 주인공>_<순번> · 화자 spk: seoyeon / jihun · 무전 쪽은 'phone' 필터로 들린다
import { MINA_LINES, pickLine, hintLine, newMemory, sanitizeMemory, canReact, markReact } from './npcMind.js?v=580';
import { hintDirector as HD, BANTER_N } from './minaDirector.js?v=580';
import { radioItemLine } from './minaInteract.js?v=580';
export const PARTNER_SCENES = {
  start: {   // 정문이 잠긴 뒤 첫 무전
    s: [['j', '서연아, 들려? 정문 쪽은 내가 볼게. 넌 본관부터 가 봐. 무전기 절대 끄지 마.'], ['s', '응, 잘 들려. 지훈아… 너도 혼자 무리하지 마.'], ['j', '십 분마다 연락하자. 대답 없으면 바로 갈게.']],
    j: [['s', '지훈아, 들려? 난 별관 쪽 창문부터 확인할게. 넌 본관으로 들어가.'], ['j', '알았어. 서연아, 무서우면 바로 불러. 혼자 버티지 말고.'], ['s', '그 말, 그대로 돌려줄게. 민아 선배 꼭 찾자.']],
  },
  inside: {   // 처음 건물 안에 들어왔을 때
    s: [['s', '지훈아, 본관 안이야. 불이 하나도 안 켜져 있어… 손전등 하나로 버텨야겠어.'], ['j', '천천히 가. 발소리 줄이고. 이상한 소리 들리면 바로 말해.']],
    j: [['j', '서연아, 본관 들어왔어. 안이 완전히 깜깜해. 숨소리까지 울려.'], ['s', '조심해… 민아 선배 마지막 메시지에 1학년 1반 얘기가 있었어. 거기부터 봐.']],
  },
  cam: {   // 민아의 캠코더 발견
    s: [['s', '지훈아! 민아 선배 캠코더 찾았어. 1학년 1반 책상 밑에 떨어져 있었어.'], ['j', '영상 남아 있어? …선배가 마지막으로 뭘 찍었는지 봐야 해.'], ['s', '응… 화면이 흔들려. 녹화를 켜 둔 채 교무실 쪽으로 갔어.']],
    j: [['j', '서연아, 민아 캠코더야. 1학년 1반에 떨어져 있었어.'], ['s', '선배가 그걸 두고 갔을 리가 없어… 영상 확인해 봐, 지훈아.'], ['j', '배터리가 아직 남아 있어. 민아 목소리가… 들려.']],
  },
  ch2: {   // 제2장 — 2008년 은폐
    s: [['j', '서연아, 경비실 일지 봤어. 2008년 10월 12일 밤 기록만 찢겨 나가 있어.'], ['s', '누가 일부러 지운 거야. 학교가 그날 밤을 숨기고 있는 거지.']],
    j: [['s', '지훈아, 경비실 일지에 그날 밤 기록만 없어. 누가 찢어 갔어.'], ['j', '일주일 동안 아무도 몰랐던 게 아니야. 다들 알고 입을 다문 거야.']],
  },
  ch3: {   // 제3장 — 다섯 교직원의 비밀
    s: [['s', '지훈아, 교직원 다섯 명이 다 뭔가 하나씩 숨기고 있었어.'], ['j', '하나씩 증거를 모으자. 하나라도 빠지면 또 덮일 거야.']],
    j: [['j', '서연아, 교직원 다섯 명. 다 뭔가 숨기고 있어.'], ['s', '그럼 하나씩 다 찾아내자. 이번엔 아무것도 묻히게 두지 않을 거야.']],
  },
  ch4: {   // 제4장 — 별관
    s: [['j', '서연아, 별관 쪽 창 하나가 열려 있어. 학교 도장이 교장실에 없으면, 그쪽일 거야.'], ['s', '알았어, 그쪽으로 갈게. 지훈아, 넌 바깥에서 망 좀 봐 줘.']],
    j: [['s', '지훈아, 별관 1층에 불빛이 한 번 깜빡였어. 교장실 책상부터 보고, 그쪽도 확인하자.'], ['j', '내가 갈게. 서연아, 넌 무전 계속 붙들고 있어.']],
  },
  ch5: {   // 제5장 — 기록부 완성
    s: [['s', '지훈아… 증거가 거의 다 모였어. 이거면 그날 밤 무슨 일이 있었는지 다 말할 수 있어.'], ['j', '끝까지 가자. 하늘이라는 애… 이제 이름이라도 제대로 불러 줘야지.']],
    j: [['j', '서연아, 거의 다 모았어. 진상 기록부 마지막 칸만 남았어.'], ['s', '하늘 선배 이름, 이번엔 꼭 방송으로 불러 주자.']],
  },
  ch6: {   // 제6장 — 폭로 방송
    s: [['j', '서연아, 방송실 전원 살아 있어. 네 목소리로 해. 방송부잖아.'], ['s', '…응. 떨리지만, 내가 할게. 지훈아, 끝까지 들어 줘.']],
    j: [['s', '지훈아, 방송실 전원 들어왔어. 원고는 내가 무전으로 불러 줄게.'], ['j', '좋아. 이번엔 아무도 이 방송 못 끊어.']],
  },
  mina: {   // 민아를 찾았을 때
    s: [['s', '지훈아! 민아 선배 찾았어… 숨은 쉬어. 살아 있어.'], ['j', '다행이다… 정말 다행이다. 선배 옆에 꼭 붙어 있어. 금방 갈게.']],
    j: [['j', '서연아… 민아 찾았어. 의식은 없는데, 숨은 쉬어.'], ['s', '정말…? 다행이다. 지훈아, 민아 선배 절대 혼자 두지 마.']],
  },
  battery: {   // 손전등 배터리 부족 (한 번)
    s: [['s', '지훈아, 손전등이 깜빡거려… 배터리가 얼마 안 남았어.'], ['j', '교실 사물함이나 교무실 서랍 뒤져 봐. 건전지 하나쯤은 있을 거야.']],
    j: [['j', '서연아, 손전등 배터리가 거의 바닥이야.'], ['s', '사물함이랑 서랍부터 찾아봐. 어둠 속에선 절대 오래 있지 마.']],
  },
};

// 동행 모드(설정 '동행 캐릭터' 켬 · companion.js): 상대 주인공이 무전 너머가 아니라 바로 옆에 있다 → 같은 장면 · 같은 정보를 마주 보고 하는 말로.
//   PARTNER_SCENES 와 줄 수 · 화자 · 순서가 같다 (대사 id pr_<장면>_<s|j>_<순번> 그대로 — 세이브의 FL.prDone 도 같은 장면 이름)
//   원문과 글자가 같은 줄은 원래 녹음(pr_…), 바뀐 줄은 따로 녹음한 것(pip_…)을 무전 필터 없이 튼다
export const PARTNER_SCENES_IP = {
  start: {
    s: [['j', '서연아, 정문이 완전히 잠겼어. 이제 안에서 길을 찾는 수밖에 없어. 본관부터 가 보자.'], ['s', '응. 지훈아… 우리 절대 떨어지지 말자.'], ['j', '걱정 마. 바로 뒤에 붙어 있을게.']],
    j: [['s', '지훈아, 정문이 잠겼어. 별관 쪽 창문도 보면서 본관으로 들어가자.'], ['j', '알았어. 서연아, 무서우면 바로 말해. 혼자 버티지 말고.'], ['s', '그 말, 그대로 돌려줄게. 민아 선배 꼭 찾자.']],
  },
  inside: {
    s: [['s', '불이 하나도 안 켜져 있네… 손전등 하나로 버텨야겠어.'], ['j', '천천히 가. 발소리 줄이고. 이상한 소리 들리면 바로 말해.']],
    j: [['j', '안이 완전히 깜깜해. 숨소리까지 울려.'], ['s', '조심해… 민아 선배 마지막 메시지에 1학년 1반 얘기가 있었어. 거기부터 보자.']],
  },
  cam: {
    s: [['s', '지훈아! 민아 선배 캠코더야. 1학년 1반 책상 밑에 떨어져 있었어.'], ['j', '영상 남아 있어? …선배가 마지막으로 뭘 찍었는지 같이 보자.'], ['s', '응… 화면이 흔들려. 녹화를 켜 둔 채 교무실 쪽으로 갔어.']],
    j: [['j', '서연아, 이거 민아 캠코더야. 책상 밑에 떨어져 있었어.'], ['s', '선배가 그걸 두고 갔을 리가 없어… 영상 같이 확인해 보자, 지훈아.'], ['j', '배터리가 아직 남아 있어. 민아 목소리가… 들려.']],
  },
  ch2: {
    s: [['j', '서연아, 이 경비실 일지 봐. 2008년 10월 12일 밤 기록만 찢겨 나가 있어.'], ['s', '누가 일부러 지운 거야. 학교가 그날 밤을 숨기고 있는 거지.']],
    j: [['s', '지훈아, 여기 봐. 경비실 일지에 그날 밤 기록만 없어. 누가 찢어 갔어.'], ['j', '일주일 동안 아무도 몰랐던 게 아니야. 다들 알고 입을 다문 거야.']],
  },
  ch3: PARTNER_SCENES.ch3,   // 원래부터 마주 보고 해도 되는 말 (무전 표현 없음)
  ch4: {
    s: [['j', '서연아, 저기 별관 창 하나가 열려 있어. 학교 도장이 교장실에 없으면, 저쪽일 거야.'], ['s', '같이 가 보자. 지훈아, 넌 뒤쪽 좀 살펴 줘.']],
    j: [['s', '지훈아, 방금 별관 1층에 불빛이 한 번 깜빡였어. 교장실 책상부터 보고, 저쪽도 확인하자.'], ['j', '같이 가 보자. 서연아, 내 뒤에 바짝 붙어.']],
  },
  ch5: PARTNER_SCENES.ch5,
  ch6: {
    s: [['j', '서연아, 방송실 전원 살아 있어. 네 목소리로 해. 방송부잖아.'], ['s', '…응. 떨리지만, 내가 할게. 지훈아, 옆에서 끝까지 들어 줘.']],
    j: [['s', '지훈아, 방송실 전원 들어왔어. 원고는 내가 옆에서 불러 줄게.'], ['j', '좋아. 이번엔 아무도 이 방송 못 끊어.']],
  },
  mina: {
    s: [['s', '지훈아! 민아 선배야… 숨은 쉬어. 살아 있어.'], ['j', '다행이다… 정말 다행이다. 선배 옆에 꼭 붙어 있자. 이제 셋이 같이 나가는 거야.']],
    j: [['j', '서연아… 민아야. 의식은 없는데, 숨은 쉬어.'], ['s', '정말…? 다행이다. 지훈아, 이제 민아 선배 절대 혼자 두지 말자.']],
  },
  battery: {
    s: [['s', '지훈아, 손전등이 깜빡거려… 배터리가 얼마 안 남았어.'], ['j', '교실 사물함이나 교무실 서랍 같이 뒤져 보자. 건전지 하나쯤은 있을 거야.']],
    j: [['j', '서연아, 손전등 배터리가 거의 바닥이야.'], ['s', '사물함이랑 서랍부터 찾아봐. 어둠 속에선 절대 오래 있지 마.']],
  },
};
// 동행 모드에서 무전 말투가 남는 답(인사 · 장소 · 막힘 · 소지품) → 마주 보고 하는 말 (나머지 힌트 줄은 원래 그대로 — 무전 표현 없음)
export const IP_LINES = {
  call: '저기, 잠깐만.',
  busy: '(지금은 얘기 중 — 끝나면 바로 물어본다)',
  open2: '응, 왜? 뭐 찾았어?',
  where: '여기 {}잖아. 여기선 서두르지 말자.',
  stuck: '우리 한참 같은 데만 맴돈 것 같아. 내가 아는 거 하나 말해 줄게.',
  item_key: '열쇠네? 고리에 적힌 거 같이 보자. 어디 문인지 같이 생각해 보자.',
  item_doc: '기록이면 날짜부터 보자. 다른 데서 본 거랑 맞을지도 몰라.',
};
// 무전 답 → 동행 모드의 답 (순수 — 테스트에서도 쓴다): 같은 key · topic · tier 를 유지하고 글만 바꾼다
export function inPersonReply(r, room = '') {
  if (!r) return r; const o = { ...r };
  if (o.text === RL('radio_open_2')) o.text = IP_LINES.open2;
  if (o.key && o.key.startsWith('p:')) o.text = IP_LINES.where.replace('{}', room || o.key.slice(2));
  if (o.intro === RL('radio_stuck')) o.intro = IP_LINES.stuck;
  if (o.text === RL('radio_item_key')) o.text = IP_LINES.item_key;
  if (o.text === RL('radio_item_doc')) o.text = IP_LINES.item_doc;
  return o;
}
export const partnerIPStrings = () => { const out = new Set(Object.values(IP_LINES)); for (const v of Object.values(PARTNER_SCENES_IP)) for (const p of ['s', 'j']) for (const [, t] of v[p]) out.add(t); return [...out]; };

let C = null, busyUntil = 0;

export function installPartnerRadio(ctx) { C = { ...ctx, t: 0 }; return C; }
const done = () => (C.FL.prDone ||= []);   // 들은 장면 (FL 에 넣어 세이브와 함께 저장)
export const partnerLineIds = () => Object.entries(PARTNER_SCENES).flatMap(([sc, v]) => ['s', 'j'].flatMap(p => v[p].map((_, i) => `pr_${sc}_${p}_${i}`)));

// 동행 모드인가: 설정 '동행 캐릭터' 켬 + 동행이 실제로 나와 있음 (game.js 가 companion() 으로 알려 준다) — 꺼져 있으면 예전 무전 그대로
export const companionMode = () => !!(C && C.companion && C.companion());
const compNear = () => !!(C.compNear && C.compNear());
// 대사 길이로 자막 시간 (녹음을 틀지 않는 줄)
const textSec = t => Math.min(6, Math.max(2.4, String(t).length * .085));
export const play = (scene, opt) => run(playScene(scene, opt));
async function playScene(scene, opt = {}) {   // 점검용으로도 쓴다 · opt.ip: 동행 모드 강제(점검)
  const p = C.char() === 'jihun' ? 'j' : 's', ip = opt.ip ?? companionMode(), lines = (ip ? PARTNER_SCENES_IP : PARTNER_SCENES)[scene][p], orig = PARTNER_SCENES[scene][p]; if (!done().includes(scene)) done().push(scene);
  busyUntil = performance.now() + 60000; const rec = lastScene = { scene, ip, lines: [] };
  for (let i = 0; i < lines.length; i++) {
    if (C.state() !== 'playing' && C.state() !== 'ui') break;
    const [who, text] = lines[i], id = `pr_${scene}_${p}_${i}`, radio = !ip && who !== p, name = (who === 'j' ? '지훈' : '서연') + (radio ? ' 📻' : '');
    rec.lines.push({ who, text, radio });
    if (ip) {   // 옆에서 하는 말: 무전 HUD · 잡음 없음 · 녹음은 무전 필터 없이
      const sec = await C.speak(text === orig[i][1] ? id : 'pip_' + id.slice(3), 'none', true), d = Math.max(sec || 0, textSec(text));
      C.subtitle(who === 'j' ? '지훈' : '서연', text, d + .3, who === 'j' ? 'jihun' : 'seoyeon'); if (who !== p && C.compFace) C.compFace(d + .6);
      await new Promise(r => setTimeout(r, (d + .5) * 1000)); continue;
    }
    C.radio && C.radio(radio ? 'rx' : 'tx', who === 'j' ? '지훈' : '서연');   // 무전기 HUD: 상대 목소리는 수신 · 내 목소리는 송신 (PTT)
    const sec = await C.speak(id, radio ? 'phone' : 'none', true);
    C.subtitle(name, text, Math.max(sec, 2.4) + .3, who === 'j' ? 'jihun' : 'seoyeon');
    await new Promise(r => setTimeout(r, (Math.max(sec, 2.4) + .5) * 1000));
  }
  C.radio && C.radio('idle');
  busyUntil = performance.now() + 4000;
}

let lastScene = null, sceneWait = 0;
export const lastPartnerScene = () => lastScene;
export function tickPartnerRadio(dt) {
  if (C && pumpPending()) return;
  if (!C || C.state() !== 'playing' || blocked()) return;
  if ((C.t -= dt) > 0) return; C.t = .5; if ((C.pt = (C.pt || 0) - .5) <= 0) { C.pt = 5; ctxNow(); }   // 막힌 시간 추적 (5초마다)
  const { P, FL } = C, ch = C.chapter(), want = [];
  if (C.introDone()) want.push('start');
  if (C.inside()) want.push('inside');
  if (FL.cam) want.push('cam');
  if (FL.mina) want.push('mina');
  if (P.light && P.battery < 15) want.push('battery');
  for (let k = 2; k <= ch && k <= 6; k++) want.push('ch' + k);
  const next = want.find(s => !done().includes(s));
  if (next) {
    // 동행 모드: 동행이 옆(같은 층 8m 안)에 올 때까지 기다렸다가 (25초 넘으면 그냥) — 멀리 있는 사람과 마주 보고 말하지 않게
    if (companionMode() && !compNear() && (sceneWait += .5) < 25) return;
    sceneWait = 0; play(next).catch(() => { busyUntil = 0; }); return; }
  if (companionMode()) return;   // 동행 모드: 무전 잡담 · 확인 무전 없음 (옆에 있는 동행은 companion.js 의 혼잣말로 말한다)
  if (banterReady()) { run(banter()).catch(() => { busyUntil = 0; }); return; }
  run(checkIn()).catch(() => { busyUntil = 0; });
}

// ── 무전기 호출(B · 패드는 일시정지 메뉴 '무전 호출'): 상대가 지금 상황(장소 · 목표 · 소지품 · 정전 · 막힌 시간)에 맞춰 답하고, 힌트는 막연 → 장소 → 방법 (답은 말하지 않는다) ──
//   기억: FL.prMem (세이브와 함께) · 대사: npcMind.js MINA_LINES 의 radio_* (녹음 대본 표)
const RL = id => MINA_LINES[id][0];
export const RADIO_L = { greet: [RL('radio_open_0'), RL('radio_open_1'), RL('radio_open_2')], hint: RL('radio_hint_where'), ch: {} };
for (let c = 1; c <= 6; c++) RADIO_L.ch[c] = [RL(`radio_ch${c}_vague`), RL(`radio_ch${c}_how`)];
const mem = () => (C.FL.prMem = sanitizeMemory(C.FL.prMem));
// 목표가 바뀌지 않은 시간(초): 진행이 막혔는지 — 무전 상대가 힌트를 먼저 꺼내는 기준
let progKey = null, progT = 0;
function ctxNow() { const c = (C.mind && C.mind()) || { ch: C.chapter() }, k = (c.ch || 0) + '|' + (c.main || ''), t = nowS(); if (k !== progKey) { progKey = k; progT = t; } c.stuckSec = t - progT; return c; }
const nowS = () => (C.now ? C.now() : performance.now() / 1000);
let lastRadio = -1e9;
const names = () => { const me = C.char() === 'jihun' ? 'j' : 's', pa = me === 'j' ? 's' : 'j'; return { me, pa, meN: me === 'j' ? '지훈' : '서연', paN: pa === 'j' ? '지훈' : '서연', paCls: pa === 'j' ? 'jihun' : 'seoyeon', meCls: me === 'j' ? 'jihun' : 'seoyeon' }; };
const wait = ms => new Promise(r => setTimeout(r, ms));
// 녹음된 무전 대사(한국어): 말하는 사람(j · s) 목소리로 재생 — 상대 목소리는 무전 필터 · 녹음이 없으면 자막만
const say = (who, text, radio) => { try { return (C.voice && C.voice(text, who === 'm' ? 'mina' : who === 'j' ? 'jihun' : 'seoyeon', radio ? 'phone' : 'none')) || 0; } catch (e) { return 0; /* 자막만 */ } };
// 말 + 자막 + 기다림: 녹음이 자막보다 길면 녹음 길이에 맞춘다 (다음 줄 자막이 뜬 채 앞 줄 목소리가 이어지지 않게)
const tell = (who, text, radio, name, cls, sec, ms, shown = text) => { const v = say(who, text, radio); C.subtitle(name, shown, Math.max(sec, v ? v + .1 : 0), cls); return wait(Math.max(ms, v * 1000 + 150)); };
// 지금 두 사람이 말을 주고받는 중인가 (줄 사이 빈틈 포함) — 대화창 · 안내 방송이 끼어들지 않게
let live = 0;
const run = p => { live++; const end = () => { live--; }; p.then(end, end); return p; };
export const partnerTalking = () => live > 0;
function fx(kind) { try { if (kind === 'beep') C.sfx.beep(); else C.sfx.staticNoise ? C.sfx.staticNoise(.25) : C.sfx.beep(); } catch (e) { /* 소리 없음 */ } }
// 상대의 답 고르기 (순수 — 테스트에서도 쓴다): 막힌 지 오래면 힌트 먼저 · 처음 온 곳이면 장소 얘기 · 그 밖엔 대사 규칙(npcMind.pickLine)
export function partnerReply(c, m, t, hd = null) {   // hd: 공용 힌트 감독 — 민아와 같은 단계를 쓴다(겹치거나 어긋난 힌트 없음)
  const H = () => (hd ? hd.request('radio', RADIO_L, c, t, RL('radio_hint_main')) : hintLine(RADIO_L, c, m, t, RL('radio_hint_main')));
  if (c.stuckSec > (hd ? hd.stuckAfter(180) : 180)) { const h = H(); if (h) { m.n++; m.told[h.key] = (m.told[h.key] || 0) + 1; return { ...h, intro: RL('radio_stuck') }; } }
  if (c.room && !m.told['p:' + c.room] && m.n > 0 && m.n % 3 === 2) { m.n++; m.told['p:' + c.room] = 1; return { key: 'p:' + c.room, text: RL('radio_where').replace('{}', c.room), topic: 'place', tier: 0 }; }
  return pickLine('partner', RADIO_L, c, m, t, RL('radio_hint_main'), hd ? H : null);
}
// 통화 대기: 다른 무전 · 이야기 대사 · 자막이 나오는 중에 부르면 조용히 실패하지 않고 '통화 중' 을 짧게 보여 주고 줄을 세운다 — 끝나면 바로 연결 (30초 지나면 취소)
let pend = null;
export const radioPending = () => !!pend;
function blocked() { return live > 0 || performance.now() < busyUntil || C.busy(); }
function enqueue(kind, arg) {
  if (pend) return pend.p; let res; const p = new Promise(r => { res = r; }); pend = { kind, arg, res, p, until: performance.now() + 30000 };
  try { if (companionMode() && compNear()) { const N = names(); if (C.toast) C.toast(IP_LINES.busy, N.paN); else C.subtitle(N.paN, IP_LINES.busy, 1.6); } else { const t = MINA_LINES.radio_busy[0]; if (C.toast) C.toast(t); else C.subtitle('📻', t, 1.6); } } catch (e) { /* */ }
  return p;
}
function pumpPending() {
  if (!pend) return false; if (performance.now() > pend.until || (C.state() !== 'playing' && C.state() !== 'ui')) { pend.res(false); pend = null; return false; }
  if (C.state() !== 'playing' || blocked()) return true;
  const q = pend; pend = null; run(q.kind === 'item' ? doAskItem(q.arg) : doCall()).then(q.res, () => q.res(false)); return true;
}
export function callPartner() {
  if (!C || C.state() !== 'playing') return Promise.resolve(false);
  if (blocked() || pend) return enqueue('call');
  return run(doCall());
}
// 소지품을 무전으로 물어보기: 카테고리 한 줄 + (막힌 지 오래면) 공용 힌트 한 단계
export function askPartnerItem(id, name = '') {
  if (!C || C.state() !== 'playing' || !id) return Promise.resolve(false);
  if (blocked() || pend) return enqueue('item', { id, name });
  return run(doAskItem({ id, name }));
}
async function doAskItem({ id, name }) {
  if (companionMode() && compNear()) return ipAskItem({ id, name });   // 동행이 옆에 있으면 직접 묻고, 떨어져 있으면(다른 층 · 멀리) 그때만 무전으로
  const N = names(), line = RL(radioItemLine(id)), m = mem(); busyUntil = performance.now() + 12000; lastRadio = nowS(); m.told['ri:' + id] = (m.told['ri:' + id] || 0) + 1;
  try {
    C.radio && C.radio('tx', N.meN); fx('beep'); const q = name ? `${RL('radio_call')} ${name}…` : RL('radio_call'); await tell(N.me, RL('radio_call'), false, N.meN, N.meCls, 1.8, 1700, q);
    C.radio && C.radio('rx', N.paN); fx('static'); await wait(400); await tell(N.pa, line, true, N.paN + ' 📻', N.paCls, 4.2, 4300); fx('beep');
  } finally { C.radio && C.radio('idle'); busyUntil = performance.now() + 2500; }
  return { key: 'ri:' + id, text: line, topic: 'item' };
}
// 동행 모드: 같은 답(힌트 단계 · 기억 · 공용 힌트 감독 그대로)을 옆에서 — 삑 · 잡음 · 무전 HUD 없음
async function ipAskItem({ id, name }) {
  const N = names(), line = inPersonReply({ text: RL(radioItemLine(id)) }).text, m = mem(); busyUntil = performance.now() + 12000; lastRadio = nowS(); m.told['ri:' + id] = (m.told['ri:' + id] || 0) + 1;
  try {
    const q = name ? `${IP_LINES.call} ${name}…` : IP_LINES.call; await tell(N.me, IP_LINES.call, false, N.meN, N.meCls, 1.6, 1500, q);
    if (C.compFace) C.compFace(5.5); await tell(N.pa, line, false, N.paN, N.paCls, 4.2, 4300);
  } finally { busyUntil = performance.now() + 2500; }
  return { key: 'ri:' + id, text: line, topic: 'item', inPerson: true };
}
async function ipCall() {
  const N = names(), c = ctxNow(), r = inPersonReply(partnerReply(c, mem(), nowS(), HD), c.room); busyUntil = performance.now() + 15000; lastRadio = nowS();
  try {
    await tell(N.me, IP_LINES.call, false, N.meN, N.meCls, 1.6, 1500); if (C.compFace) C.compFace(9);
    if (r.intro) await tell(N.pa, r.intro, false, N.paN, N.paCls, 3, 3100);
    await tell(N.pa, r.text, false, N.paN, N.paCls, 5, 5000);
  } finally { busyUntil = performance.now() + 2500; }
  return { ...r, inPerson: true };
}
async function doCall() {
  if (companionMode() && compNear()) return ipCall();
  const N = names(), c = ctxNow(), r = partnerReply(c, mem(), nowS(), HD); busyUntil = performance.now() + 15000; lastRadio = nowS();
  try {
    C.radio && C.radio('tx', N.meN); fx('beep'); await tell(N.me, RL('radio_call'), false, N.meN, N.meCls, 1.8, 1700);
    C.radio && C.radio('rx', N.paN); fx('static'); await wait(500);
    if (r.intro) await tell(N.pa, r.intro, true, N.paN + ' 📻', N.paCls, 3, 3100);
    await tell(N.pa, r.text, true, N.paN + ' 📻', N.paCls, 5, 5000); fx('beep');
  } finally { C.radio && C.radio('idle'); busyUntil = performance.now() + 2500; }
  return r;
}
// 세 사람 잡담 (무전 상대 → 민아 → 주인공): 조용할 때만(민아 큐 비었고 1분 넘게 아무도 말 안 함 · 이야기 대사 없음) · 짧게 · 세트마다 한 번
const banterDone = () => (C.FL.prBanter ||= []);
let lastBanter = -1e9;
export function banterPick(done, n = BANTER_N) { for (let k = 0; k < n; k++) if (!done.includes(k)) return k; return -1; }
function banterReady() {
  const M = C.mina && C.mina(), t = nowS(); if (!M || !C.FL.minaFollow || !M.mina || !M.mina.active) return false;
  if (t - lastRadio < 180 || t - lastBanter < 420 || !M.quiet(60) || Math.hypot(M.mina.x - C.P.x, M.mina.z - C.P.z) > 4.5) return false;
  return banterPick(banterDone()) >= 0 && Math.random() < .03;
}
async function banter() {
  const M = C.mina(), k = banterPick(banterDone()); if (k < 0) return; banterDone().push(k); const t = nowS(); lastBanter = t; lastRadio = t;
  const N = names(), a = RL(`radio_banter${k}_a`), m = RL(`banter${k}_m`), b = RL(`radio_banter${k}_b`);
  busyUntil = performance.now() + 16000; M.queue.hold(t, 14);
  try { C.radio && C.radio('rx', N.paN); fx('static'); await wait(400); await tell(N.pa, a, true, N.paN + ' 📻', N.paCls, 3.2, 3300);
    C.radio && C.radio('idle'); if (C.state() !== 'playing') return; await tell('m', m, false, '민아', null, 3.2, 3300);
    if (C.state() !== 'playing') return; C.radio && C.radio('tx', N.meN); await tell(N.me, b, false, N.meN, N.meCls, 3, 3000); fx('beep');
  } finally { C.radio && C.radio('idle'); busyUntil = performance.now() + 3000; }
}
// 먼저 걸어오는 확인 무전: 마지막 무전 뒤 4분 이상 · 같은 대사는 기억 · 오래 막혀 있으면 힌트 한 단계 덧붙임
async function checkIn() {
  const t = nowS(), m = mem(); if (t - lastRadio < 240 || !canReact(m, 'checkin', t, 240) || Math.random() > .02) return;
  markReact(m, 'checkin', t); lastRadio = t; const N = names(), k = (m.told['r:checkin'] - 1) % 3, c = ctxNow();
  busyUntil = performance.now() + 12000;
  try { C.radio && C.radio('rx', N.paN); fx('static'); await wait(400); await tell(N.pa, RL('radio_check_' + k), true, N.paN + ' 📻', N.paCls, 3.4, 3500);
    if (c.stuckSec > HD.stuckAfter(300) && !HD.recently(t, 90)) { const h = HD.request('radio', RADIO_L, c, t, RL('radio_hint_main')); if (h) await tell(N.pa, h.text, true, N.paN + ' 📻', N.paCls, 5, 5000); } fx('beep');
  } finally { C.radio && C.radio('idle'); busyUntil = performance.now() + 3000; }
}
