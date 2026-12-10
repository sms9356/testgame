// 더빙 점검표 생성 — docs/AUDIO_2008.md 의 표(표시 사이)와 docs/vo_redub.json(재녹음 · 새 녹음이 필요한 줄)을 만든다.
// 사용:
//   1) python3 -m http.server 8913 &
//   2) GAME_URL=http://127.0.0.1:8913/index.html E2E_ONLY=audio AUDIO_DUMP=/tmp/audio_dump.json node tests/e2e.mjs
//      (게임을 실제로 띄워 등록된 더빙 전 줄을 재생해 보고 줄별 결과를 남긴다 — 화면 글 · 녹음 대본 · 파일 · 길이 · 재생 여부)
//   3) node tools/vo-audit.mjs /tmp/audio_dump.json
// 음성은 만들지 않는다. 녹음 대본 = voice/manifest.json 의 text(그 mp3 를 만들 때 쓴 글).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dumpPath = process.argv[2];
if (!dumpPath) { console.error('사용: node tools/vo-audit.mjs <E2E_ONLY=audio 가 남긴 AUDIO_DUMP json>'); process.exit(2); }
const dump = JSON.parse(fs.readFileSync(dumpPath, 'utf8'));
const mod = f => import(pathToFileURL(path.join(ROOT, f)).href);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/manifest.json'), 'utf8'));
const S = await mod('story.js'), NM = await mod('npcMind.js'), PR = await mod('partnerRadio.js'), CP = await mod('companion.js');
const game = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const SRC = [...fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).map(f => path.join(ROOT, f)), ...fs.readdirSync(path.join(ROOT, 'rebuild')).filter(f => f.endsWith('.js')).map(f => path.join(ROOT, 'rebuild', f))].map(f => fs.readFileSync(f, 'utf8')).join('\n');

const strip = s => String(s || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// 글 비교: 태그 · 공백 · 문장부호 차이는 같은 글로 본다(녹음 대본은 낭독용으로 따옴표 · 굵은 글씨를 뺐다)
const textKey = s => strip(s).replace(/[\s“”"'‘’『』「」.,…·•※~!?()\[\]—–:;\-]/g, '');
const SPK = { seoyeon: '서연', jihun: '지훈', mina: '민아', haneul: '윤하늘', narrator: '내레이션', reporter: '기자 한진우', principal: '교장', witness_principal: '교장', nurse: '보건교사', witness_nurse: '보건교사', homeroom: '담임 정은수', scienceTeacher: '과학부장', witness_science: '과학부장', peTeacher: '체육부장', headTeacher: '교무부장', teacher: '교무부장', librarian: '사서', counselor: '상담교사', witness_counselor: '상담교사', pa: '교내 방송', ghost: '출처 불명 방송', guard: '경비원 박종철', friend: '이수아', friend2: '서다은', junho: '이준호', snackLady: '매점 아주머니', mother: '하늘 어머니', paramedic: '구급대', vicePrincipal: '교감', dormMother: '사감', classRep: '학급 증언', electrician: '전기 기사', cook: '조리실장', musicTeacher: '음악교사', artTeacher: '미술교사', janitor: '환경미화원', mom: '엄마', dispatcher: '119 상황실', police: '112 상황실' };

// ── 1. 등록된 줄(게임이 실제로 만든 표) ──
const noteUse = new Map(dump.notes.map(n => [n.note, n.id]));           // 문서 → 실제로 낭독에 쓰는 더빙 id
const usedByNote = new Set(dump.notes.map(n => n.id));
const word = id => new RegExp('(^|[^A-Za-z0-9_])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z0-9_])').test(SRC);
const prIds = new Set(PR.partnerLineIds());
const mnIds = new Set(Object.keys(NM.MINA_LINES).flatMap(id => id.startsWith('radio_') ? [`mn_${id}_j`, `mn_${id}_s`] : ['mn_' + id]));
const aliasTargets = new Set(dump.vo.filter(r => r.file && r.file !== r.id).map(r => r.file));
function referenced(id) {
  let m;
  if (usedByNote.has(id) || aliasTargets.has(id) || prIds.has(id) || mnIds.has(id)) return true;
  if ((m = /^l_(.+)_[js]$/.exec(id)) && S.LINES[m[1]]) return true;
  if (S.VO[id]) return true;
  if (/^mtape_\d+$/.test(id) && SRC.includes('`mtape_${')) return true;
  if (/^elv_/.test(id) && SRC.includes("'elv_'")) return true;
  if ((m = /^(.+)_[js]$/.exec(id)) && SRC.includes('`' + m[1] + '_${')) return true;
  return word(id);
}
const rows = [], redub = [];
for (const r of dump.vo) {
  const isNote = /^note_/.test(r.id), noteKey = isNote ? r.id.slice(5) : null;
  const screen = r.parts ? strip(r.parts[1]) : strip(r.text);
  let status, reason = null, note = '';
  if (!r.file) { status = '녹음 없음'; reason = 'never_recorded'; }
  else if (!r.played) { status = '재생 실패'; reason = 'file_missing'; }
  else if (isNote && noteUse.get(noteKey) && noteUse.get(noteKey) !== r.id) { status = '미사용'; note = `문서는 ${noteUse.get(noteKey)} 로 낭독`; }
  else if (!referenced(r.id)) { status = '미참조'; note = '코드에서 부르지 않는 녹음'; }
  else if (textKey(screen) === textKey(r.recText)) status = 'OK';
  else if (/^(nv_|news_)/.test(r.file) && isNote) { status = 'OK(증언)'; note = '문서 원문이 아니라 증언 대본을 읽는다(자막도 증언)'; }
  else { status = '대본 변경'; reason = 'text_changed'; }
  rows.push({ id: r.id, spk: r.spk, text: screen, file: r.file ? `voice/${r.file}.mp3` : '—', dur: r.dur, status, note, voiceId: r.voiceId });
  if (reason) redub.push({ id: r.id, speaker: r.spk, text: screen, file: r.file ? `voice/${r.file}.mp3` : `voice/${r.id}.mp3`, reason, ...(reason === 'text_changed' ? { recorded_text: r.recText } : {}) });
}
// ── 2. 등록 id 없이 글로만 나오는 말(녹음한 적 없음) ──
const extra = [];
const add = (id, spk, text, where) => { extra.push({ id, spk, text: strip(text), where }); redub.push({ id, speaker: spk, text: strip(text), file: `voice/${id}.mp3`, reason: 'never_recorded', where }); };
for (const [id, v] of Object.entries(NM.MINA_LINES)) {
  if (id.startsWith('radio_')) { for (const c of ['j', 's']) if (!manifest[`mn_${id}_${c}`]) add(`mn_${id}_${c}`, c === 'j' ? 'jihun' : 'seoyeon', v[0], '무전 · 동행 답 (npcMind.js MINA_LINES)'); }
  else if (!manifest['mn_' + id]) add('mn_' + id, 'mina', v[0], '민아 동행 대사 (npcMind.js MINA_LINES)');
}
for (const [sc, v] of Object.entries(PR.PARTNER_SCENES)) for (const p of ['s', 'j']) v[p].forEach(([who, text], i) => { const ip = PR.PARTNER_SCENES_IP[sc][p][i]; if (ip[1] !== text) add(`pr_${sc}_${p}_${i}_ip`, ip[0] === 'j' ? 'jihun' : 'seoyeon', ip[1], '동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만'); });
for (const [k, t] of Object.entries(PR.IP_LINES)) for (const c of ['j', 's']) add(`ip_${k}_${c}`, c === 'j' ? 'jihun' : 'seoyeon', t, '동행 모드 호출 · 답 (partnerRadio.js IP_LINES)');
for (const r of CP.REMARKS) for (const c of ['j', 's']) add(`comp_${r.id}_${c}`, c === 'j' ? 'jihun' : 'seoyeon', r[c], '동행 캐릭터 혼잣말 (companion.js REMARKS)');
{ const m = game.match(/const MINA_TALK = \[([^\]]*)\]/); if (m) [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].forEach((x, i) => add(`mina_talk_${i}`, 'mina', x[1], '민아 혼잣말 (game.js MINA_TALK)')); }

// ── 3. 화자별 ElevenLabs 음성 ──
const voices = {};
for (const [id, v] of Object.entries(manifest)) { const g = v.generation; if (!g) continue; ((voices[v.spk] ||= {})[g.voice_id] ||= { n: 0, model: g.model_id }).n++; }
const voiceOf = spk => { const o = voices[spk] || voices[{ teacher: 'headTeacher', witness_principal: 'principal', witness_nurse: 'nurse', witness_science: 'scienceTeacher', witness_counselor: 'counselor' }[spk]]; if (!o) return null; return Object.entries(o).sort((a, b) => b[1].n - a[1].n)[0][0]; };
for (const r of redub) { const v = voiceOf(r.speaker); if (v && r.speaker !== 'classRep') r.voice_id = v; }

// ── 출력 ──
const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const cut = (s, n = 70) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const cnt = {}; for (const r of rows) cnt[r.status] = (cnt[r.status] || 0) + 1;
const bySpk = {}; for (const r of redub) { const o = (bySpk[r.speaker] ||= { text_changed: 0, never_recorded: 0, file_missing: 0 }); o[r.reason]++; }
let md = '';
md += `생성: \`node tools/vo-audit.mjs\` (E2E_ONLY=audio 실행 결과 기준). 손으로 고치지 않는다.\n\n`;
md += `### 집계\n\n| 구분 | 줄 수 |\n|---|---:|\n`;
md += `| 게임에 등록된 더빙 id | ${rows.length} |\n| 녹음 파일(voice/*.mp3) | ${Object.keys(manifest).length} |\n`;
for (const k of ['OK', 'OK(증언)', '대본 변경', '녹음 없음', '재생 실패', '미사용', '미참조']) md += `| 상태 ${k} | ${cnt[k] || 0} |\n`;
md += `| 등록 id 없이 글로만 나오는 말(녹음한 적 없음) | ${extra.length} |\n| **재녹음 · 새 녹음 필요 (docs/vo_redub.json)** | **${redub.length}** |\n\n`;
md += `### 화자별 재녹음 · 새 녹음 수와 ElevenLabs 음성\n\n| 화자 | 대본 변경 | 녹음 없음 | voice_id (voice/manifest.json generation · 모델) |\n|---|---:|---:|---|\n`;
for (const [spk, o] of Object.entries(bySpk).sort((a, b) => (b[1].text_changed + b[1].never_recorded) - (a[1].text_changed + a[1].never_recorded))) { const v = voices[spk] ? Object.entries(voices[spk]).map(([id, q]) => `\`${id}\` (${q.model}, ${q.n}줄)`).join(' · ') : (voiceOf(spk) ? `\`${voiceOf(spk)}\`` : '기록 없음'); md += `| ${SPK[spk] || spk} (${spk}) | ${o.text_changed} | ${o.never_recorded + o.file_missing} | ${spk === 'classRep' ? '줄마다 다른 음성(10종)' : v} |\n`; }
md += `\n### 전체 화자 → voice_id\n\n| 화자 | voice_id | 줄 수 |\n|---|---|---:|\n`;
for (const [spk, o] of Object.entries(voices).sort()) md += `| ${SPK[spk] || spk} (${spk}) | ${Object.keys(o).map(x => '`' + x + '`').join(' ')} | ${Object.values(o).reduce((a, q) => a + q.n, 0)} |\n`;
md += `\n### 재녹음이 필요한 줄 — 대본 변경 (화면 글 ≠ 녹음)\n\n| id | 화자 | 지금 화면 글 | 녹음된 글 | 파일 |\n|---|---|---|---|---|\n`;
for (const r of redub.filter(x => x.reason === 'text_changed')) md += `| ${r.id} | ${SPK[r.speaker] || r.speaker} | ${esc(cut(r.text, 110))} | ${esc(cut(r.recorded_text, 110))} | ${r.file} |\n`;
md += `\n### 녹음한 적 없는 줄\n\n| id | 화자 | 화면 글 | 어디서 나오나 |\n|---|---|---|---|\n`;
for (const r of redub.filter(x => x.reason !== 'text_changed')) md += `| ${r.id} | ${SPK[r.speaker] || r.speaker} | ${esc(cut(r.text, 90))} | ${esc(r.where || '등록된 대사(녹음 파일 없음)')} |\n`;
md += `\n### 등록된 더빙 전체 (${rows.length}줄)\n\n| id | 화자 | 화면 글 | 파일 | 길이(초) | 상태 |\n|---|---|---|---|---:|---|\n`;
for (const r of rows) md += `| ${r.id} | ${SPK[r.spk] || r.spk} | ${esc(cut(r.text))} | ${r.file} | ${r.dur != null ? (+r.dur).toFixed(1) : '—'} | ${r.status}${r.note ? ' — ' + r.note : ''} |\n`;

const docPath = path.join(ROOT, 'docs/AUDIO_2008.md'), B = '<!-- VO-TABLE:BEGIN -->', E = '<!-- VO-TABLE:END -->';
let doc = fs.existsSync(docPath) ? fs.readFileSync(docPath, 'utf8') : `# 오디오 점검\n\n${B}\n${E}\n`;
if (!doc.includes(B)) doc += `\n${B}\n${E}\n`;
doc = doc.slice(0, doc.indexOf(B) + B.length) + '\n' + md + doc.slice(doc.indexOf(E));
fs.writeFileSync(docPath, doc);
fs.writeFileSync(path.join(ROOT, 'docs/vo_redub.json'), JSON.stringify(redub.map(({ id, speaker, text, file, reason, ...rest }) => ({ id, speaker, text, file, reason, ...rest })), null, 1) + '\n');
console.log(`등록 ${rows.length}줄 · 상태 ${JSON.stringify(cnt)} · 글로만 ${extra.length}줄 · 재녹음 목록 ${redub.length}줄`);
console.log(JSON.stringify(bySpk));
