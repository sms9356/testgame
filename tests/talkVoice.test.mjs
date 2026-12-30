// 글로만 나오던 말의 녹음(v579): 글과 녹음이 같고 · 파일이 있고 · 게임이 부른다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { talkVoiceTable, talkVoiceId } from '../talkVoice.js'; import { MINA_LINES } from '../npcMind.js'; import vm from 'node:vm'; import { PARTNER_SCENES, PARTNER_SCENES_IP, IP_LINES, installPartnerRadio, callPartner, partnerTalking } from '../partnerRadio.js';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), man = JSON.parse(R('voice/manifest.json'));
const has = (id, text, spk) => { const m = man[id]; assert.ok(m, id + ' 녹음이 있다'); assert.equal(m.text, text, id + ' 글과 녹음이 같다'); assert.equal(m.spk, spk, id); assert.ok(m.dur > .3 && m.dur < 20, id + ' 길이'); assert.ok(fs.statSync(new URL(`../voice/${id}.mp3`, import.meta.url)).size > 3000, id + ' 파일'); };
test('대화하기 · 마주 보고 하는 말 · 거드는 한마디: 모든 줄에 녹음이 있다', () => {
  const T = talkVoiceTable(); let n = 0; for (const spk in T) for (const id in T[spk]) { has(id, T[spk][id], spk); assert.ok(talkVoiceId(T[spk][id], spk)); n++; } assert.equal(n, 79);
  assert.equal(talkVoiceId('없는 말', 'mina'), null);
});
test('민아 · 무전 혼잣말: 이름이 끼어드는 틀({})과 괄호 안내 말고는 모두 녹음이 있다', () => {
  for (const [id, r] of Object.entries(MINA_LINES)) { if (r[0].includes('{}') || r[0].startsWith('(')) continue;
    if (id.startsWith('radio_')) for (const [w, s] of [['j', 'jihun'], ['s', 'seoyeon']]) assert.ok(man[`mn_${id}_${w}`]?.spk === s, id + w); else assert.ok(man['mn_' + id], id); } });
test('동행 모드에서 바뀐 장면 줄: 바뀐 글로 따로 녹음한 것이 있다', () => {
  for (const sc in PARTNER_SCENES_IP) for (const p of ['s', 'j']) PARTNER_SCENES_IP[sc][p].forEach(([who, t], i) => { if (t !== PARTNER_SCENES[sc][p][i][1]) has(`pip_${sc}_${p}_${i}`, t, who === 'j' ? 'jihun' : 'seoyeon'); }); });
test('게임이 부른다: 대화창 · 민아 대화 · 승강기 정전 안내', () => {
  const g = R('game.js'), c = R('companion.js'); assert.match(g, /talkVoiceId\(text, spk\)/); assert.match(g, /installCompanion\(\{ sayTalk,/); assert.match(g, /sayTalk\(lines, 'mina'\)/); assert.equal(c.split('ctx.sayTalk?.(').length, 4);
  for (const id of ['elv_powercut', 'elv_recover']) { assert.ok(g.includes(`speak('${id}', 'pa')`)); assert.ok(g.includes(man[id].text), id); } });
// 대화창의 답(game.js sayTalk)을 그대로 떼어 가짜 재생기로 돌린다
const rig = () => { const g = R('game.js'), a = g.indexOf('const storyTalking = '), b = g.indexOf('const K = () => SET.keys;'), log = [], S = { story: false, partner: false, busy: false, lang: 'ko' };
  const x = { S, log, VS: { dub: true }, MINA_F: {}, CALL: {}, voBusy: false, setTimeout: f => setTimeout(f, 5), Math, Promise, storyQueued: () => S.story, partnerTalking: () => S.partner, isSpeechBusy: () => S.busy, curLang: () => S.lang, isStale: () => false,
    lineInfo: k => ({ dur: 1 }), talkVoiceId: t => (t.startsWith('?') ? null : t), cutShort: () => log.push('cut'), stopSpeak: () => log.push('STOP'), speak: async (k, fx) => { log.push(k + ':' + fx); return S.zero ? 0 : 1; } };
  vm.createContext(x); vm.runInContext(g.slice(a, b) + ';this.sayTalk = sayTalk;', x); return x; };
const rest = (ms = 40) => new Promise(r => setTimeout(r, ms));
test('대화창의 답: 차례로 · 다른 것을 물으면 앞 답만 끊고 · 창을 닫으면 남은 줄이 나오지 않는다', async () => {
  let x = rig(); await x.sayTalk(['a', '?글만', 'b'], 'mina'); assert.deepEqual(x.log, ['a:spatial', 'b:spatial']);
  x = rig(); x.sayTalk(['a', 'b'], 'jihun'); x.sayTalk(['c'], 'jihun'); await rest(); assert.deepEqual(x.log, ['a:none', 'cut', 'c:none']);
  x = rig(); x.sayTalk(['a', 'b'], 'jihun'); x.sayTalk([], 'jihun'); await rest(); assert.deepEqual(x.log, ['a:none', 'cut']);
  assert.ok(!x.log.includes('STOP'));   // 이야기 대사까지 버리는 stopSpeak 는 쓰지 않는다
});
test('대화창의 답: 이야기 · 무전 장면 · 통화 중이거나 더빙 끔 · 다른 언어면 글로만, 도중에 이야기가 시작되면 다음 줄을 내지 않는다', async () => {
  for (const set of [x => { x.S.story = true; }, x => { x.S.partner = true; }, x => { x.CALL.talking = {}; }, x => { x.CALL.ring = {}; }, x => { x.MINA_F.chatting = true; }, x => { x.VS.dub = false; }, x => { x.S.lang = 'en'; }, x => { x.S.busy = true; }]) { const x = rig(); set(x); await x.sayTalk(['a'], 'mina'); assert.deepEqual(x.log, []); }
  const x = rig(); x.sayTalk(['a', 'b'], 'mina'); x.S.story = true; await rest(); assert.deepEqual(x.log, ['a:spatial']);
  const z = rig(); z.S.zero = true; await z.sayTalk(['a', 'b'], 'mina'); assert.deepEqual(z.log, ['a:spatial']);   // 소리가 막히면(0초) 뒷줄도 내지 않는다
});
test('마주 보고 하는 말: 자막이 녹음보다 먼저 꺼지지 않고, 말하는 동안 partnerTalking 이 켜져 있다', async () => {
  const subs = [], dur = t => (t === IP_LINES.call ? .05 : .2), rs = globalThis.setTimeout; let r;
  installPartnerRadio({ FL: {}, P: {}, char: () => 'seoyeon', state: () => 'playing', busy: () => false, companion: () => true, compNear: () => true, chapter: () => 1, now: () => 0, mind: () => ({ ch: 1, main: '' }), sfx: {}, voice: t => dur(t) + 6, subtitle: (w, t, sec) => subs.push([t, sec]) });
  globalThis.setTimeout = (f, ms) => rs(f, ms / 200); try { const p = callPartner(); assert.equal(partnerTalking(), true); r = await p; } finally { globalThis.setTimeout = rs; }
  assert.ok(r && subs.length >= 2); for (const [t, sec] of subs) assert.ok(sec > dur(t) + 6, t); assert.equal(partnerTalking(), false);
});
test('다른 언어: 새 녹음이 한국어로 나오지 않게 막는 자리가 있다', () => { const s = R('i18n.js'), m = /const KO_ONLY = (\/.*\/);/.exec(s), re = new Function('return ' + m[1])(); for (const id of ['pip_cam_s_0', 'elv_powercut', 'elv_recover']) assert.ok(re.test(id)); for (const id of ['pr_cam_s_0', 'elv_open', 'l_gate_s']) assert.ok(!re.test(id)); assert.match(s, /if \(!v\) return KO_ONLY\.test\(id\)/); });
test('동행과 대화 창을 여는 길: 무전 키 길게 · 일시정지 메뉴 · Esc 는 그만 이 있는 창만 닫는다', () => {
  const g = R('game.js'), c = R('companion.js'), h = R('index.html'); assert.match(h, /id="talkBtn2"/); assert.match(g, /\$\('talkBtn2'\)\.addEventListener\('click'/); assert.match(g, /radioHold = setTimeout\(\(\) => \{ radioHold = 0; compTalk\(\); \}, 420\)/);
  assert.match(g, /if \(radioHold && e\.code === K\(\)\.radio\) \{ clearTimeout\(radioHold\)/); assert.match(c, /esc: t\.id === 'bye'/); assert.match(g, /e\.code === 'Escape' && q >= 0\) done\(q\); return;/); });
