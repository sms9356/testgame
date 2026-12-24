// 이야기 v2 글 — 번역 빠짐 · 금지어 · 새 문서 · 녹음 목록 (판정 로직은 storyState.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as V2 from '../storyV2.js';
import { TRUTHS, ACCUSE, CHOICES, ADULTS } from '../storyState.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const LANGS = ['en', 'ja', 'zh'];
const dict = Object.fromEntries(LANGS.map(l => [l, JSON.parse(read(`lang/${l}.json`))]));

// 화면에선 태그 사이 글자 조각 단위로 번역된다 → 태그로 자른 조각이 사전 키 (앞 기호는 떼어도 된다)
function pieces(v, out = new Set()) {
  if (typeof v === 'string') v.split(/<[^>]*>/).map(s => s.trim()).filter(s => /[가-힣]/.test(s)).forEach(s => out.add(s));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => pieces(x, out));
  return out;
}

test('storyV2 의 모든 글이 en · ja · zh 사전에 있다', () => {
  const keys = pieces(V2);
  assert.ok(keys.size > 200, 'keys ' + keys.size);
  for (const l of LANGS) {
    const d = dict[l], miss = [...keys].filter(k => !d[k] && !d[k.replace(/^[^\p{L}“"'(]+/u, '').trim()]);
    assert.deepEqual(miss, [], l);
  }
});

test('금지어: 시신 · 주검 · 사체 는 어떤 글에도 없다 (화면 · 사전 · 녹음 · 문서)', () => {
  const files = fs.readdirSync(new URL('../', import.meta.url)).filter(f => /\.(js|html|md)$/.test(f))
    .concat(['lang/en.json', 'lang/ja.json', 'lang/zh.json', 'voice/manifest.json'], fs.readdirSync(new URL('../voice/', import.meta.url)).filter(f => f.endsWith('.md')).map(f => 'voice/' + f));
  for (const f of files) assert.doesNotMatch(read(f), /시신|주검|사체/, f);
});

test('하늘의 행방은 열려 있다 — 물길 · 청운호 설명 없이 "끝내 찾지 못했다"', () => {
  const all = JSON.stringify(V2);
  assert.doesNotMatch(all, /물길|청운호|휩쓸/);
  assert.match(V2.ENDING_TEXT.E4.text, /끝내 찾지 못했다/);
  assert.match(V2.ENDING_TEXT.E5.text, /끝내 찾지 못했다/);
  assert.match(V2.TRUTH_NAME.T6, /119가 오기 전/);
  for (const t of ['06:02', '06:10', '06:31']) { assert.ok(all.includes(t), t); assert.ok(V2.ENDING_TEXT.E4.text.includes(t), t); }
});

test('글 표가 판정 표와 맞물린다 (선택지 수 · 고발 후보 · 다섯 어른 · 진실 이름)', () => {
  for (const [id, c] of Object.entries(CHOICES)) {
    if (id === 'c3' || id === 'c7') continue;
    const T = V2.CHOICE_TEXT[id];
    assert.equal(T.opts.length, c.opts, id); assert.equal(T.fb.length, c.opts, id); assert.equal(T.reply.length, c.opts, id);
  }
  assert.deepEqual(Object.keys(V2.CHOICE_TEXT.c3.adults).sort(), Object.keys(ADULTS).sort());
  for (const [q, A] of Object.entries(ACCUSE)) assert.deepEqual(Object.keys(V2.ACCUSE_TEXT.q[q].opts).sort(), [...A.opts].sort(), q);
  assert.deepEqual(Object.keys(V2.TRUTH_NAME), Object.keys(TRUTHS));
  for (const id of Object.keys(V2.CHOICE_NAME)) assert.ok(CHOICES[id], id);
  for (const [id, c] of Object.entries(V2.CONFRONT)) if (c && c.ans) for (const d of c.ans) assert.ok(V2.DOC_LABEL[d], id + ':' + d);
});

test('새 문서(NOTES_V2)는 게임이 world.NOTES 에 넣고 녹음 없이 읽힌다', () => {
  const g = read('game.js');
  assert.match(g, /for \(const \[k, v\] of Object\.entries\(NOTES_V2\)\) \{ if \(!world\.NOTES\[k\]\) world\.NOTES\[k\] = v; UNVOICED_NOTES\.add\(k\); \}/);
  for (const [id, n] of Object.entries(V2.NOTES_V2)) { assert.ok(n.title && n.text, id); assert.ok(g.includes(`'${id}'`), '획득 경로 ' + id); }
});

test('글이 바뀐 녹음(stale v2)은 모두 REDUB_V2.md 에 있고, A · B · S 줄은 녹음됐거나 자막만 — 자막은 사전에 있다', () => {
  const m = JSON.parse(read('voice/manifest.json')), md = read('voice/REDUB_V2.md');
  for (const [id, v] of Object.entries(m).filter(([, v]) => v && v.stale === 'v2')) assert.ok(md.includes('`' + id + '`'), 'REDUB_V2.md 에 ' + id);
  // 녹음 목록 (C 자동 힌트 칸 앞까지)
  const rec = md.slice(0, md.indexOf('## C.'));
  const ids = [...rec.matchAll(/^\| `([\w-]+)` \|/gm)].map(x => x[1]);
  assert.ok(ids.length >= 80, 'REDUB_V2 녹음 줄 ' + ids.length);
  for (const id of ids) {
    const v = m[id];
    if (!v) continue;   // 아직 녹음 안 된 새 줄 → game.js storyVoice 가 자막으로
    if (!v.stale) {
      assert.equal(v.generation.model_id, 'eleven_v4', id);
      assert.ok(fs.existsSync(new URL('../voice/' + id + '.mp3', import.meta.url)), id);
    }
    for (const l of LANGS) assert.ok(dict[l][v.text], `${l} ${id}`);
  }
  assert.match(md, /크레딧/);
});

// v2 시간 정본: 사건은 일주일 전(2008-10-12), 지금은 2008-10-19 밤, 10-13 부터 휴업 — 옛 '10년 전 · 해마다' 틀의 문장이 다시 나오면 실패
test('실려 나가는 글에 옛 시간 틀(10년 · 십 년 · 올해도 · 매년 그날 밤 · ten years …)이 없다', () => {
  const STALE = /(?<!\d)10 ?년|(?<![이삼사오육칠팔구])십 ?년|올해도|올핸|매년|해마다|[Tt]en years|10 years|[Dd]ecade|this year too|again this year|every year|(?<![二三四五六七八九])十年|(?<!\d)10年|今年も|今年也|毎年|每年/;
  const ls = d => fs.readdirSync(new URL('../' + d, import.meta.url)).filter(f => /\.(m?js|html)$/.test(f)).map(f => (d ? d + '/' : '') + f);
  const SHIPPED = [...ls(''), ...ls('rebuild'), ...ls('rooms')];
  const ALLOW = [/2010년/g];
  const bad = [];
  for (const f of SHIPPED) {
    const s = ALLOW.reduce((a, r) => a.replace(r, ''), read(f));
    s.split('\n').forEach((l, i) => { const m = l.match(STALE); if (m) bad.push(`${f}:${i + 1}: …${l.slice(Math.max(0, m.index - 30), m.index + 30)}…`); });
  }
  for (const l of LANGS) for (const [k, v] of Object.entries(dict[l])) if (STALE.test(k) || STALE.test(String(v))) bad.push(`lang/${l}: ${k.slice(0, 40)} → ${String(v).slice(0, 60)}`);
  for (const [id, v] of Object.entries(JSON.parse(read('voice/manifest.json')))) if (v && STALE.test(v.text || '')) bad.push(`voice/manifest: ${id}`);
  assert.deepEqual(bad, []);
});

// 녹음된 소리 = 녹음 원문: 원문 해시 · 소리 해시가 맞고, 녹음 원문(eleven)에도 옛 시간 틀이 없다 (stale 줄은 자막만이라 제외)
test('녹음 원문과 소리 파일이 기록과 맞고, 녹음 원문에 옛 시간 틀이 없다', async () => {
  const { createHash } = await import('node:crypto');
  const sha = b => createHash('sha256').update(b).digest('hex');
  const STALE = /(?<!\d)10 ?년|(?<![이삼사오육칠팔구])십 ?년|올해도|올핸|매년|해마다|1998|1999|90년대|[‘'’]98(?![\d'])/;
  const bad = [];
  for (const [id, v] of Object.entries(JSON.parse(read('voice/manifest.json')))) {
    if (!v || typeof v !== 'object' || v.stale) continue;
    const g = v.generation || {};
    if (g.input_sha256 && sha(v.eleven) !== g.input_sha256) bad.push(`${id}: 녹음 원문 해시`);
    if (g.audio_sha256 && sha(fs.readFileSync(new URL('../voice/' + id + '.mp3', import.meta.url))) !== g.audio_sha256) bad.push(`${id}: 소리 해시`);
    if (STALE.test(v.eleven || '') || STALE.test(v.text || '')) bad.push(`${id}: 옛 시간 틀`);
  }
  assert.deepEqual(bad, []);
});

// 하늘의 행방은 열려 있다 — 교무부장 참회 테이프(tape5)는 하늘을 죽었다고 말하지 않고, 06:02 승합차 · 후문 · 서명 "권" 을 고백한다
test('tape5: 하늘이 죽었다는 말이 없고, 새벽 승합차 고백이 있다', () => {
  const m = JSON.parse(read('voice/manifest.json')).tape5;
  for (const s of [m.text, m.eleven]) {
    assert.doesNotMatch(s, /죽였|죽었|살아서|숨이 끊|시신|주검|사체/);
    assert.match(s, /여섯 시 이 분/); assert.match(s, /승합차/); assert.match(s, /후문/); assert.match(s, /‘권’/); assert.match(s, /새벽 한 시 회의/);
  }
  assert.doesNotMatch(read('story.js'), /그 아이를 죽였|살아서 마이크/);
  for (const l of LANGS) assert.ok(dict[l][m.text], l);
});

// ── story v2 남은 것 ──
test('선택마다 모든 갈래에 결과 글이 있다 (수첩 · 정리 카드 · 결말 갈래도)', () => {
  for (const id of Object.keys(CHOICES)) {
    const R = V2.CHOICE_RESULT[id];
    assert.ok(R, id);
    if (id === 'c3') ADULT_IDS_ALL().forEach(a => assert.ok(R[a], 'c3 ' + a));
    else if (id === 'c7') { assert.ok(R.set && R.hold); }
    else for (let i = 0; i < CHOICES[id].opts; i++) assert.ok(R[i], `${id} ${i}`);
  }
  assert.match(V2.C3_NG.text, /세 사람/);
});
function ADULT_IDS_ALL() { return Object.keys(ADULTS); }

test('endings E0-E5: every branch has cards, a last scene and captions; game.js reads them and old saves map onto the new names', async () => {
  const { ENDING_IDS } = await import('../storyState.js'), g = read('game.js'), vm = await import('node:vm');
  for (const id of ENDING_IDS) { assert.equal(V2.ENDING_TEXT[id].tag, id); assert.ok(V2.ENDING_TEXT[id].title && V2.ENDING_TEXT[id].text, id); }
  for (const k of [...ENDING_IDS, 'E1left', 'E3weak']) { const O = V2.OUTRO_V2[k]; assert.ok(O.cards.length >= 3 && O.shot.body && O.caps.length >= 3, k); assert.ok(g.includes(`'${k}'`) || ENDING_IDS.includes(k), k); }
  assert.equal(V2.OUTRO_V2.junho.length, CHOICES.c4.opts);
  assert.equal(V2.CHAPTERS.length, 6); V2.CHAPTERS.forEach((c, i) => { assert.equal(c.id, i + 1); assert.ok(c.title.split('·')[1].trim()); });
  const code = g.slice(g.indexOf('const OLD_END = '), g.indexOf('function statClear('));
  const run = (saved, best) => { const ctx = { ENDING_IDS, ENDINGS_KEY: 'k', localStorage: { getItem: () => saved } }; vm.createContext(ctx); return vm.runInContext(`${code}; JSON.stringify([seenEnds(), ENDING_IDS.map(id => bestTime(${JSON.stringify({ best })}, id)), endName('true'), endName('E3')])`, ctx); };
  assert.equal(run('["true","finalA","cover"]', { true: 90 }), JSON.stringify([['E1', 'E4'], [0, 0, 0, 0, 90, 0], 'E4', 'E3']));
  assert.equal(run('["E3","normal","finalA"]', { E3: 50 }), JSON.stringify([['E3'], [0, 0, 0, 50, 0, 0], 'E4', 'E3']));
  assert.equal(run('broken', undefined), JSON.stringify([[], [0, 0, 0, 0, 0, 0], 'E4', 'E3']));
});

test('휴업 중인 학교: 급식실 · 음악실 증언은 교직원이 드나든다고 말하지 않고, 재녹음 목록(U)에 있다 — 녹음은 지금 자막 그대로', async () => {
  const { VO } = await import('../story.js');
  const m = JSON.parse(read('voice/manifest.json')), md = read('voice/REDUB_V2.md');
  for (const id of ['ts_cook', 'ts_music']) {
    const t = VO[id].text;
    assert.doesNotMatch(t, /밤마다 여기 와서|매일 한 명분|그 뒤로 일주일을/, id);
    assert.match(t, /휴업/, id);
    assert.match(VO[id].stage, /📼/, id + ' 은 테이프');
    assert.equal(m[id].text, t, id);
    if (m[id].stale) assert.equal(m[id].stale, 'v2', id + ' 은 재녹음 전까지 자막만');
    else assert.equal(m[id].eleven, m[id].generation.delivery + ' ' + t, id + ' 녹음 원문 = 지금 자막');
    assert.ok(md.slice(md.indexOf('## U.'), md.indexOf('## C.')).includes('`' + id + '`'), id);
    for (const l of LANGS) { assert.ok(dict[l][t], `${l} ${id}`); assert.ok(dict[l][VO[id].stage], `${l} ${id} stage`); }
  }
});

test('게임 시각은 실제 시간이 아니라 진행으로 — 수첩 선택 탭 · 장 정리 카드 · 장 고르기가 붙어 있다', () => {
  const g = read('game.js'), h = read('index.html');
  const gm = g.match(/const gameMin = [^\n]+/)[0];
  assert.doesNotMatch(gm, /playTime/, gm);
  assert.match(g, /progressClock\(s\.clock, o\.ch/);
  assert.match(h, /data-qt="choice"/);
  assert.match(g, /\['main', 'special', 'side', 'choice', 'done'\]/);
  assert.match(h, /id="chSum"/); assert.match(g, /chapterSummary\(prev\)/);
  assert.match(h, /id="mChapter"/); assert.match(h, /id="chSelWin"/);
  assert.match(g, /CHSNAP_KEY = TEST \? 'haegyo_test_chsnap' : 'haegyo_chsnap'/);
  assert.match(g, /c3Calls\(ngPlus\(\)\)/);
  assert.match(g, /reveal\(ST\(\), 'end'\)/); assert.match(g, /reveal\(ST\(\), 'c2'\)/);
});
