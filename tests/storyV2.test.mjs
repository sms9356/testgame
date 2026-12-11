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

test('글이 바뀐 녹음(stale v2)은 모두 REDUB_V2.md 에 있고, 자막은 사전에 있다', () => {
  const m = JSON.parse(read('voice/manifest.json')), md = read('voice/REDUB_V2.md');
  const ids = Object.entries(m).filter(([, v]) => v && v.stale === 'v2').map(([id]) => id);
  assert.ok(ids.length >= 20, 'stale v2 ' + ids.length);
  for (const id of ids) {
    assert.ok(md.includes('`' + id + '`'), 'REDUB_V2.md 에 ' + id);
    for (const l of LANGS) assert.ok(dict[l][m[id].text], `${l} ${id}`);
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
