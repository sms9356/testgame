// 대사 · 자막 · 번역 회귀: story.js 의 화면 글이 en · ja · zh 사전에 모두 있는지, 새 연출 파일(인트로 · 로딩 · 동행)의 문구 번역,
// 동행 치환(COMP_TEXT) 연결, 날짜 · 요일 · 인물 설정 같은 사실 충돌
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../story.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(read(`lang/${l}.json`))]));
const HNUM = />(\d+)<|(\d+)(?=개)/g;
const hkey = h => { let i = 0; return h.replace(HNUM, (m, d) => d != null ? '>§' + (i++) + '<' : '§' + (i++)); };
const bare = k => k.replace(/^[^\p{L}“"'「(]+/u, '').trim();
// 화면에선 글 전체 · '<html>' 통째 · 태그 사이 조각 중 하나로 번역된다 (i18n.js)
const has = (d, s) => {
  s = s.trim(); if (!/[가-힣]/.test(s)) return true;
  if (d[s] || (/<[a-z]/i.test(s) && d['<html>' + hkey(s)])) return true;
  const parts = s.split(/<[^>]*>/).map(x => x.trim()).filter(x => /[가-힣]/.test(x));
  return parts.length > 1 && parts.every(p => d[p] || d[bare(p)]);
};

function storyStrings() {
  const out = [], add = (w, s) => { if (typeof s === 'string' && /[가-힣]/.test(s)) out.push([w, s]); };
  for (const [k, n] of Object.entries(S.NOTES)) { add('NOTES.' + k, n.title); add('NOTES.' + k, n.text); }
  for (const [k, v] of Object.entries(S.CLUES)) add('CLUES.' + k, v);
  S.TIMELINE.forEach((t, i) => { add('TIMELINE.' + i, t.t); add('TIMELINE.' + i, t.text); });
  S.HYPOTHESES.forEach(h => { add('HYP.' + h.id, h.q); add('HYP.' + h.id, h.end); });
  for (const [k, v] of Object.entries(S.CHAPTER_BEATS)) for (const s of Object.values(v)) add('BEATS.' + k, s);
  for (const [k, v] of Object.entries(S.INTRO_COLD)) add('INTRO_COLD.' + k, v);
  for (const [k, arr] of Object.entries({ ...S.ENDING_OUTRO, ...Object.fromEntries(Object.entries(S.ENDING_EPILOGUE).map(([a, b]) => ['epi.' + a, b])) })) arr.forEach(c => ['meta', 'head', 'body'].forEach(f => add('OUTRO.' + k, c[f])));
  for (const [k, c] of Object.entries(S.ENDING_SHOT)) { add('SHOT.' + k, c.meta); add('SHOT.' + k, c.body); }
  for (const [k, v] of Object.entries({ ...S.FINAL_EPI, ...S.EPILOGUE })) add('EPI.' + k, v);
  for (const [k, v] of Object.entries(S.COMP_TEXT)) { add('COMP_TEXT', k); add('COMP_TEXT', v); }
  for (const [k, v] of Object.entries(S.MEMORIES)) add('MEM.' + k, v);
  S.COLLECT.forEach(c => { add(c.id, c.name); add(c.id, c.desc); });
  for (const [k, it] of Object.entries(S.ITEMS)) { add('ITEMS.' + k, it.name); add('ITEMS.' + k, it.desc); }
  [...S.SIDEQUESTS, S.HEADQUEST].forEach(q => { add('SQ.' + q.id, q.title); q.steps.forEach(st => { add('SQ.' + q.id, st.label); add('SQ.' + q.id, st.goal); }); });
  for (const [k, v] of Object.entries(S.LINES)) { add('LINES.' + k, v.j); add('LINES.' + k, v.s); }
  for (const [k, v] of Object.entries(S.VO)) { add('VO.' + k, v.text); add('VO.' + k, v.stage); }
  const C = S.COVER_END; [C.text, C.mina, C.aired, C.ask.text, ...C.ask.opts.flatMap(o => [o.label, o.sub])].forEach(s => add('COVER_END', s));
  S.FINAL_CHOICE.forEach(o => { add('FINAL', o.label); add('FINAL', o.sub); });
  for (const [k, arr] of Object.entries(S.CREDIT_CAPTIONS)) arr.forEach(s => add('CREDIT.' + k, s));
  for (const [k, s] of Object.entries({ ...S.CREDIT_CAPTION_FIN, ...S.CREDIT_CLOSE })) add('CREDIT.' + k, s);
  return out;
}

test('story.js 의 대사 · 쪽지 · 결말 · 동행 치환 문구는 en · ja · zh 사전에 모두 있다', () => {
  const items = storyStrings();
  assert.ok(items.length > 900, 'items ' + items.length);
  for (const l of ['en', 'ja', 'zh']) {
    const miss = items.filter(([, s]) => !has(L[l], s)).map(([w, s]) => w + ': ' + s.slice(0, 40));
    assert.deepEqual(miss, [], l);
  }
});

// 소스 파일의 한국어 문자열 리터럴 (주석 제외 · \' 이스케이프 처리) → 태그로 나눈 조각
function literals(src) {
  src = src.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n').replace(/\/\/[^\n'`]*$/gm, '').replace(/[;{}),]\s+\/\/ .*$/gm, m => m[0]);   // 줄 끝 주석
  const out = [];
  for (const m of src.matchAll(/(['`])((?:\\.|(?!\1)[^\n\\])*)\1/g)) {
    const s = m[2].replace(/\\(.)/g, '$1');
    if (/[가-힣]/.test(s)) out.push(...s.split(/<[^>]*>|\$\{[^}]*\}/));
  }
  return [...new Set(out.map(s => s.trim()).filter(s => /[가-힣]/.test(s)))];
}
test('인트로 시네마틱 · 로딩 화면 · 동행 · 무전 문구는 en · ja · zh 사전에 모두 있다', () => {
  for (const f of ['introCine.js', 'loadingV2.js', 'companion.js', 'partnerRadio.js']) {
    const keys = literals(read(f));
    assert.ok(keys.length > 3, f);
    for (const l of ['en', 'ja', 'zh']) assert.deepEqual(keys.filter(k => !L[l][k] && !L[l][bare(k)]), [], `${f} · ${l}`);
  }
});

test('동행 치환(COMP_TEXT): 원문은 실제로 화면에 나오는 문장이고, 치환문에는 "혼자"가 남지 않는다', () => {
  const game = read('game.js');
  const shown = new Set(storyStrings().map(([, s]) => s));
  for (const [k, v] of Object.entries(S.COMP_TEXT)) {
    assert.ok(shown.has(k) && !Object.values(S.COMP_TEXT).includes(k) || game.includes(k) || Object.values(S.VO).some(x => x.text === k), '원문이 쓰이지 않음: ' + k.slice(0, 30));
    assert.notEqual(S.compText(k, true), k);
    assert.doesNotMatch(v, /혼자/, v.slice(0, 30));
  }
  // 엔딩 화면에서 동행 치환을 거치는 자리
  for (const re of [/compText\(COVER_END\.text, compOn\(\)\)/, /compText\('두 사람의 증언', compOn\(\)\)/, /VO\[vo\]\.text, compOn\(\)\)/, /sub: compText\(o\.sub, compOn\(\)\)/]) assert.match(game, re);
});

test('날짜와 요일이 맞는다 (사건 2008.10.12 일 · 지금 2008.10.19 일)', () => {
  const W = '일월화수목금토', bad = [];
  for (const f of ['story.js', 'game.js', 'loadingV2.js', 'introCine.js', 'noteArt.js', 'world.js', 'smartObjects.js', 'roomEvents.js', 'minigames.js']) {
    for (const m of read(f).matchAll(/((?:19|20)\d\d)\s*[.년]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})\s*일?\s*\(([일월화수목금토])\)/g)) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
      if (W[d] !== m[4]) bad.push(`${f}: ${m[0]} → (${W[d]})`);
    }
  }
  assert.deepEqual(bad, []);
  assert.match(S.INTRO_COLD.date, /2008\.10\.19 \(일\)/);
});

test('인물 설정: 주인공 학년 · 민아 자매의 성 · 2008 명단', () => {
  for (const [k, c] of Object.entries(S.CHARACTERS)) {
    const g = c.school.match(/(\d)학년/)[1];
    assert.match(S.ITEMS['id_' + k].desc, new RegExp(`${g}학년`), k);
  }
  // 민아(박민아)의 언니는 박다은 — 성이 다른 '서다은'이 남아 있으면 안 된다
  for (const f of ['story.js', 'game.js', 'voice.js', 'world.js']) assert.doesNotMatch(read(f), /서다은/, f);
  assert.match(JSON.stringify(S.ENDING_OUTRO), /박민아/);
  // 민아는 서현고 학생 — 서린고 하늘에게 남긴 '민아 선배의 글씨'는 있을 수 없다
  assert.ok(!S.COLLECT.some(c => /민아 선배의 글씨/.test(c.desc)));
});

test('엔딩 크레딧 자막: 결말마다 후일담 + 맺음말이 있고, 동행판까지 모두 번역돼 있다', () => {
  for (const kind of ['true', 'sos', 'tags', 'minaNoAir', 'normal', 'cover_burn', 'cover_deal']) for (const fin of ['Aplus', 'A', 'A0', 'B', 'B0', 'B0r', 'C', 'C2']) {
    const caps = S.creditCaptions(kind, fin);
    assert.ok(caps.length >= 3, kind + fin);
    for (const on of [false, true]) for (const c of caps.map(t => S.compText(t, on))) for (const l of ['en', 'ja', 'zh']) assert.ok(L[l][c], `${l}: ${c}`);
  }
  assert.match(read('game.js'), /creditsHtml\(creditCaptions\(kind, fin\)\.map\(t => compText\(t, compOn\(\)\)\)\)/);
});
