// 오디오 참조 점검(정적): 코드가 가리키는 소리 파일이 디스크에 있는가 · 녹음 대본과 화면 글이 어긋난 줄은 재녹음 목록에 있는가
// (실제 재생 여부는 E2E_ONLY=audio — tests/e2e.mjs audioRun)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root));
const text = p => read(p).toString('utf8');
const manifest = JSON.parse(text('voice/manifest.json'));
const redub = JSON.parse(text('docs/vo_redub.json'));
const game = text('game.js'), audio = text('audio.js');
const strip = s => String(s || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const key = s => strip(s).replace(/[\s“”"'‘’『』「」.,…·•※~!?()\[\]—–:;\-]/g, '');
const isMp3 = b => b.length > 1000 && (b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));

test('모든 더빙 녹음: 목록(manifest) ↔ voice/*.mp3 가 1:1 이고 빈 파일 · 깨진 머리말이 없다', () => {
  const files = fs.readdirSync(new URL('voice/', root)).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
  const ids = Object.keys(manifest);
  assert.deepEqual(ids.filter(id => !files.includes(id)), [], 'manifest 에 있는데 mp3 가 없음');
  assert.deepEqual(files.filter(f => !manifest[f]), [], 'mp3 는 있는데 manifest 에 없음');
  const bad = ids.filter(id => !isMp3(read(`voice/${id}.mp3`)) || !(manifest[id].dur > .2) || !manifest[id].text || !manifest[id].spk);
  assert.deepEqual(bad, [], '비었거나 mp3 가 아닌 파일 · 길이/대본/화자 없는 항목');
  assert.ok(ids.length >= 723);
});

test('효과음 · 음악: audio.js 가 읽는 파일이 전부 있고, 쓰는 샘플 이름은 전부 읽는 목록에 있다', () => {
  const loaded = new Set();
  for (const m of audio.matchAll(/\[((?:'[\w-]+',?\s*)+)\]\.forEach\(name => loadVoice\(`assets\/sfx\/\$\{name\}\.mp3`\)/g)) for (const n of m[1].matchAll(/'([\w-]+)'/g)) loaded.add(n[1]);
  assert.ok(loaded.size >= 19, '읽는 효과음 목록을 찾지 못함');
  for (const n of loaded) assert.ok(isMp3(read(`assets/sfx/${n}.mp3`)), `assets/sfx/${n}.mp3`);
  const used = new Set([...audio.matchAll(/(?:sample|smp|schoolCue|schoolSamples\.(?:get|has))\('([\w-]+)'/g)].map(m => m[1]));
  assert.deepEqual([...used].filter(n => !loaded.has(n)), [], '읽지 않는 샘플을 재생하려 함(늘 합성음으로 떨어진다)');
  const onDisk = fs.readdirSync(new URL('assets/sfx/', root)).filter(f => /\.(mp3|ogg|wav)$/.test(f)).map(f => f.replace(/\.\w+$/, ''));
  assert.deepEqual(onDisk.filter(n => !loaded.has(n)), [], '아무도 읽지 않는 효과음 파일');
  const music = [...audio.matchAll(/new Audio\('([^']+)'\)/g)].map(m => m[1]);
  assert.ok(music.length >= 1); for (const f of music) assert.ok(read(f).length > 100000, f);
});

test('코드가 부르는 더빙 id 는 전부 녹음 목록에 있거나(별칭 포함) 재녹음 목록에 "녹음 없음"으로 올라 있다', async () => {
  const { VO, LINES, NOTES } = await import('../story.js');
  const { partnerLineIds } = await import('../partnerRadio.js');
  const norec = new Set(redub.filter(r => r.reason === 'never_recorded').map(r => r.id));
  const known = id => !!manifest[id] || !!VO[id] || norec.has(id);
  const want = new Set();
  for (const [id, v] of Object.entries(VO)) want.add(v.audioId || id);
  for (const k of Object.keys(LINES)) { want.add(`l_${k}_j`); want.add(`l_${k}_s`); }
  for (const id of partnerLineIds()) want.add(id);
  for (const m of game.matchAll(/\b(?:line|speak)\(\s*'(\w+)'\s*[,)]/g)) want.add(m[1]);
  for (const m of game.matchAll(/`(\w+)_\$\{CK\(\)\}`/g)) { want.add(m[1] + '_j'); want.add(m[1] + '_s'); }
  for (const m of game.matchAll(/\bpreload\(\[([^\]]*)\]/g)) { if (m[1].includes('...')) continue; for (const q of m[1].matchAll(/'(\w+)'/g)) want.add(q[1]); }
  for (const m of game.matchAll(/\{ id: '(\w+)',\s+fx: '/g)) want.add(m[1]);   // noteVoiceFor 의 문서 → 증언 녹음 표
  const NV = JSON.parse(game.match(/const NV_SPK = (\{[^}]*\})/)[1]), ND = JSON.parse(game.match(/const ND_IDS = (\[[^\]]*\])/)[1]), UNV = new Set([...game.match(/const UNVOICED_NOTES = new Set\(\[([^\]]*)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]));
  for (const k of Object.keys(NV)) want.add('nv_' + k);
  for (const k of ND) if (!NV[k]) want.add('nd_' + k);
  for (const k of ['B1', '1', '2', '3']) { want.add('elv_floor_' + k); want.add('elv_select_' + k); }
  for (const k of ['open', 'close', 'up', 'down']) want.add('elv_' + k);
  const missing = [...want].filter(id => !known(id));
  assert.deepEqual(missing, [], '녹음 목록에 없는 더빙 id');
  // 낭독 녹음이 없는 문서(nd_ · nv_ · 전용 표 어디에도 없음)는 "글로만" 목록(UNVOICED_NOTES)이나 재녹음 목록에 있어야 한다
  const fixed = new Set([...game.matchAll(/^\s{4}(\w+):\s+\{ id: '\w+',\s+fx: '/gm)].map(m => m[1]));
  const bare = Object.keys(NOTES).filter(k => NOTES[k].text && !NV[k] && !ND.includes(k) && !fixed.has(k) && !UNV.has(k) && !manifest['note_' + k] && k !== 'n_seomun_ilbo' && k !== 'nC');
  assert.deepEqual(bare.filter(k => !norec.has('note_' + k)), [], '낭독 녹음이 없는데 목록에 없는 문서');
});

test('화면 글이 녹음 대본과 달라진 줄 · 녹음 없는 줄은 docs/vo_redub.json 에 있다 (대본을 고치면 node tools/vo-audit.mjs 로 다시 만든다)', async () => {
  const { VO, LINES } = await import('../story.js');
  const { MINA_LINES } = await import('../npcMind.js');
  const { PARTNER_SCENES, PARTNER_SCENES_IP, IP_LINES } = await import('../partnerRadio.js');
  const { REMARKS } = await import('../companion.js');
  const by = new Map(redub.map(r => [r.id, r]));
  for (const r of redub) { assert.ok(r.id && r.speaker && r.text && r.file && ['text_changed', 'never_recorded', 'file_missing'].includes(r.reason), JSON.stringify(r).slice(0, 120)); }
  assert.equal(by.size, redub.length, '중복 id');
  const changed = [];
  const chk = (id, now, fileId) => { const rec = manifest[fileId]; if (!rec) return; if (key(now) !== key(rec.text)) changed.push([id, strip(now)]); };
  for (const [id, v] of Object.entries(VO)) chk(id, v.text, v.audioId || id);
  for (const [k, v] of Object.entries(LINES)) { chk(`l_${k}_j`, v.j, `l_${k}_j`); chk(`l_${k}_s`, v.s, `l_${k}_s`); }
  for (const [sc, v] of Object.entries(PARTNER_SCENES)) for (const p of ['s', 'j']) v[p].forEach(([, t], i) => chk(`pr_${sc}_${p}_${i}`, t, `pr_${sc}_${p}_${i}`));
  for (const [id, v] of Object.entries(MINA_LINES)) for (const k of id.startsWith('radio_') ? [`mn_${id}_j`, `mn_${id}_s`] : ['mn_' + id]) chk(k, v[0], k);
  for (const [id, now] of changed) { const r = by.get(id); assert.ok(r && r.reason === 'text_changed', `${id}: 화면 글이 녹음과 다른데 재녹음 목록에 없음`); assert.equal(r.text, now, `${id}: 재녹음 목록의 글이 지금 대본과 다름`); }
  const never = [];
  for (const [id, v] of Object.entries(MINA_LINES)) for (const k of id.startsWith('radio_') ? [`mn_${id}_j`, `mn_${id}_s`] : ['mn_' + id]) if (!manifest[k]) never.push([k, v[0]]);
  for (const [sc, v] of Object.entries(PARTNER_SCENES)) for (const p of ['s', 'j']) v[p].forEach(([, t], i) => { const ip = PARTNER_SCENES_IP[sc][p][i]; if (ip[1] !== t) never.push([`pr_${sc}_${p}_${i}_ip`, ip[1]]); });
  for (const [k, t] of Object.entries(IP_LINES)) for (const c of ['j', 's']) never.push([`ip_${k}_${c}`, t]);
  for (const r of REMARKS) for (const c of ['j', 's']) never.push([`comp_${r.id}_${c}`, r[c]]);
  for (const [id, now] of never) { const r = by.get(id); assert.ok(r && r.reason === 'never_recorded', `${id}: 녹음 없는 줄인데 목록에 없음`); assert.equal(r.text, strip(now), `${id}: 목록의 글이 지금 대본과 다름`); }
  // 목록의 "대본 변경" 줄은 실제 녹음 파일을 가리킨다
  for (const r of redub.filter(r => r.reason === 'text_changed')) assert.ok(manifest[r.file.replace(/^voice\/|\.mp3$/g, '')], `${r.id}: ${r.file}`);
});

test('배포(pages.yml) · 데스크톱 패키지(stage-desktop)가 빼는 폴더에 소리 파일이 없다', () => {
  const pages = text('.github/workflows/pages.yml'), stage = text('tools/stage-desktop.mjs');
  const rm = pages.match(/git rm -r -q --cached --ignore-unmatch (.+)/)[1].trim().split(/\s+/);
  const ex = [...stage.match(/for \(const d of \[([^\]]+)\]\) fs\.rmSync/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const copied = [...stage.match(/for \(const d of \[([^\]]+)\]\) \{/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const d of ['voice', 'music', 'assets']) assert.ok(copied.includes(d), `stage-desktop 가 ${d}/ 를 복사하지 않음`);
  const audioDirs = ['voice', 'music', 'assets/sfx'];
  for (const d of [...rm, ...ex]) {
    for (const a of audioDirs) assert.ok(!(a === d || a.startsWith(d + '/') || d.startsWith(a + '/')), `${d} 가 ${a} 를 뺀다`);
    const p = new URL(d + '/', root); if (!fs.existsSync(p)) continue;
    const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(new URL(e.name + '/', dir)) : [e.name]);
    assert.deepEqual(walk(p).filter(f => /\.(mp3|ogg|wav|webm|m4a)$/.test(f)), [], `${d} 안에 소리 파일`);
  }
});
