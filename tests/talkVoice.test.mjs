// 글로만 나오던 말의 녹음(v579): 글과 녹음이 같고 · 파일이 있고 · 게임이 부른다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { talkVoiceTable, talkVoiceId } from '../talkVoice.js'; import { MINA_LINES } from '../npcMind.js'; import { PARTNER_SCENES, PARTNER_SCENES_IP } from '../partnerRadio.js';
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
  const g = R('game.js'), c = R('companion.js'); assert.match(g, /talkVoiceId\(text, spk\)/); assert.match(g, /installCompanion\(\{ sayTalk,/); assert.match(g, /sayTalk\(lines, 'mina'\)/); assert.equal(c.split('ctx.sayTalk?.(').length, 3);
  for (const id of ['elv_powercut', 'elv_recover']) { assert.ok(g.includes(`speak('${id}', 'pa')`)); assert.ok(g.includes(man[id].text), id); } });
