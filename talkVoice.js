// 서린고 : 잊혀진 시간 — 글로만 나오던 말의 녹음 찾기 (v579)
//   동행 · 민아 「대화하기」 답, 동행 모드에서 마주 보고 하는 말, 친구가 거드는 한마디 → voice/<id>.mp3
//   글이 원본이다: 아래 표는 companion.js · partnerRadio.js · moreText.js 의 글을 그대로 읽어 id 를 붙인다 (글이 바뀌면 녹음과 어긋나므로 tests/talkVoice.test.mjs 가 잡는다)
import { PLACE_TALK, MINA_TALK, SMALL_TALK, CLUES_NONE, CLUES_CAM, TALK_OPEN, TALK_SHARED, MINA_NIGHT, MINA_ANKLE, MINA_TALK_MENU } from './companion.js?v=581';
import { IP_LINES } from './partnerRadio.js?v=581';
import { BUDDY } from './moreText.js?v=581';

const WHO = { seoyeon: 's', jihun: 'j' };
// 민아 혼잣말 가운데 npcMind.js 표에 없는 두 줄 (game.js MINA_WALK)
export const MINA_WALK_VOICE = { tm_walk_0: '장비실 문, 저절로 잠긴 게 아니야. 밖에서 열쇠 돌리는 소리를 들었어.', tm_walk_2: '선생님들 말은 다 맞아떨어져. 너무 잘 맞아서 이상한 거야.' };
// 말하는 사람 → { id: 글 }
export function talkVoiceTable() {
  const T = { seoyeon: {}, jihun: {}, mina: { ...MINA_WALK_VOICE } };
  for (const [spk, w] of Object.entries(WHO)) {
    const t = T[spk]; for (const k in PLACE_TALK) t[`tk_place_${k}_${w}`] = PLACE_TALK[k][w];
    MINA_TALK.forEach((r, i) => { t[`tk_mina_${i}_${w}`] = r[w === 'j' ? 2 : 1]; }); SMALL_TALK[w].forEach((x, i) => { t[`tk_small_${i}_${w}`] = x; });
    t['tk_cluesNone_' + w] = CLUES_NONE[w]; t['tk_cluesCam_' + w] = CLUES_CAM[w]; t['tk_hintNone_' + w] = TALK_SHARED.hintNone; t['tk_open_' + w] = TALK_OPEN[spk];
    for (const k of ['call', 'open2', 'stuck', 'item_key', 'item_doc']) t[`ip_${k}_${w}`] = IP_LINES[k];
    for (const k in BUDDY) t[`bd_${k}_${w}`] = BUDDY[k][0];
  }
  MINA_NIGHT.forEach((r, i) => { T.mina['tm_night_' + i] = r[1]; }); MINA_ANKLE.forEach((x, i) => { T.mina['tm_ankle_' + i] = x; });
  T.mina.tm_open = MINA_TALK_MENU.open; T.mina.tm_hintNone = TALK_SHARED.hintNone;
  return T;
}
let byText = null;
export function talkVoiceId(text, spk) {
  if (!byText) { byText = {}; for (const [s, t] of Object.entries(talkVoiceTable())) { const m = byText[s] = new Map(); for (const id in t) if (!m.has(t[id])) m.set(t[id], id); } }
  return byText[spk]?.get(text) || null;
}
