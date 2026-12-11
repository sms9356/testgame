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
  for (const t of ['06:02', '06:10']) assert.ok(all.includes(t), t);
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
  const SHIPPED = [...ls(''), ...ls('rebuild')];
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
