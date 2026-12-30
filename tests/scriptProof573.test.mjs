// v573 글 교정 회귀: 실제로 지은 교실 · 별관의 게시물에 그려진 글자(반 번호 · 시간표 · 안내도)와, 코드의 숫자 · 이야기 사실에 맞는 안내 글
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { build } = await import('../tools/rooms/plan.mjs');
// 방을 짓는 동안 캔버스에 쓴 글자를 캔버스마다 순서대로 모은다
const sheets = [], mk = document.createElement;
document.createElement = t => { const e = mk(t); if (t !== 'canvas') return e; const c = e.getContext('2d'), L = []; sheets.push(L); c.fillText = (s, x, y) => L.push([String(s), x, y]); return e; };
build('main'); build('annex'); document.createElement = mk;
const S = await import('../story.js'), { NEED_PIECES } = await import('../storyState.js');
const L = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(read(`lang/${l}.json`))])), MAN = JSON.parse(read('voice/manifest.json'));

// 제목 뒤에 이어 그린 칸들을 요일 · 교시로 되돌린다 (가장 가까운 요일 x · 교시 y)
function timetable(title) {
  const L = sheets.find(L => L.some(t => t[0].startsWith(title))); assert.ok(L, title);
  const i = L.findIndex(t => t[0].startsWith(title)), cells = [], days = {}, hours = {};
  for (const [s, x, y] of L.slice(i + 1)) {
    if (/^[월화수목금]$/.test(s)) days[s] = x; else if (/^[1-7]$/.test(s)) hours[s] = y; else if (/^[1-3]-\d$/.test(s)) cells.push([s, x, y]); else if (!/^(과학반|합창부|미술부|)$/.test(s)) break;
  }
  const near = (o, v) => Object.keys(o).sort((a, b) => Math.abs(o[a] - v) - Math.abs(o[b] - v))[0];
  assert.equal(Object.keys(days).length, 5, title); assert.ok(cells.length >= 10, `${title} ${cells.length}칸`);
  return cells.map(([c, x, y]) => ({ c, at: near(days, x) + near(hours, y) }));
}

test('게시물의 반 번호: 이 학교는 학년마다 다섯 반', () => {
  const all = sheets.flat().map(t => t[0]); assert.ok(all.length > 2000, '글자 ' + all.length);
  const cls = all.filter(s => /^[1-3] ?- ?\d{1,2}$/.test(s)); assert.ok(cls.length > 100, '반 표시 ' + cls.length);
  assert.deepEqual([...new Set(cls.filter(s => +s.split('-')[1] > 5 || +s.split('-')[1] < 1))], []);
  assert.deepEqual([...new Set(all.filter(s => /[1-3]-[6-9](?!\d)(?=번| |$)/.test(s) && !/\d-\d+-|~|:/.test(s)))], []);
});

test('음악실 · 미술실 · 과학실 시간표: 한 반이 같은 시간에 두 교실에 있지 않다', () => {
  const seen = new Map();
  for (const n of ['음악실 시간표', '미술실 시간표', '과학실 사용 시간표']) for (const { c, at } of timetable(n)) { const k = c + at; assert.ok(!seen.has(k), `${c} ${at}교시: ${seen.get(k)} · ${n}`); seen.set(k, n); }
  for (const n of ['음악실 시간표', '미술실 시간표']) { const T = timetable(n), cnt = {}; for (const q of T) cnt[q.c] = (cnt[q.c] || 0) + 1; assert.equal(Object.keys(cnt).length, 10, n + ' 1 · 2학년 열 반'); assert.ok(Object.values(cnt).every(v => v <= 2), n); }
  const sci = timetable('과학실 사용 시간표').map(q => q.c + q.at); assert.ok(sci.includes('2-4월2') && sci.includes('1-2월5'), '10/13 준비 쪽지와 같은 수업');
});

test('층 안내도: 방 이름이 칸 너비를 넘지 않게 줄을 나눈다', () => {
  const G = sheets.filter(L => L.some(t => /^(본관 [234]|별관 [123])층 안내도$/.test(t[0]))); assert.equal(G.length, 6);
  for (const L of G) for (const [s, , y] of L) if (y >= 100 && y < 180) assert.ok(s.length <= 4, s);
});

test('안내 글의 숫자 = 코드의 숫자', () => {
  const mg = read('minigames.js'), g = read('game.js');
  assert.match(mg, /감도 85% 이상/); assert.match(mg, /clear >= \.85/); assert.doesNotMatch(mg, /감도 90%/);
  assert.match(mg, /42°C/); assert.match(mg, /temp <= 42/);
  assert.equal(S.HYPOTHESES.length, 8); assert.match(g, /여덟 가설이 기록됐다/);
  assert.equal(NEED_PIECES, 3); assert.match(g, /원본 가운데 세 부를 모으자/);
});

test('학교 발표는 하나: 「귀가 중 연락 두절」 — 녹음과 같은 말', () => {
  for (const f of ['introCine.js', 'story.js', 'storyV2.js', 'game.js', 'noteArt.js']) assert.doesNotMatch(read(f), /하교 후 실종/, f);
  assert.match(MAN.bc_s.text, /귀가 중 연락 두절/); assert.match(S.NOTES.n3.text, /귀가 중 연락 두절/);
});

test('어젯밤 녹음: 「세 시간 전 메시지」라고 답하는 녹음은 잇지 않는다 · 소지품 안내는 실제 탭 이름을 쓴다', () => {
  const g = read('game.js'), rep = /call_og1: 'r_og1'[^\n]*?\}/.exec(g)[0]; assert.doesNotMatch(rep, /r_vm1/); assert.match(rep, /call_mina2: 'r_vm2'/);
  assert.match(S.VO.intro3_s.stage, /어젯밤 23:12 녹음/); assert.doesNotMatch(g, /P 또는 1/);
  const tab = /data-tab="keys">([^<]+)</.exec(read('index.html'))[1]; assert.ok(g.includes(`소지품(Tab) › ${tab} 탭에서`)); assert.ok(g.includes(`: '${tab}'}</span>`));
});

test('녹음된 글은 그대로: 다시 녹음한 다섯 줄(v574)은 새 글이 대본 · 녹음표 · 번역에 똑같이 있다', () => {
  const at = (id, s, f) => { assert.ok(MAN[id].text.includes(s), id); assert.ok(read(f).includes(s), f + ' ' + id); };
  at('phone2', '일주일 전에 하늘 언니가 갇혔던 곳.', 'story.js'); at('nv_q1b', '「결석」을 지운 자리에 처음으로 바른 글씨가 들어갔다.', 'story.js');
  at('vo_dorm_student', '집에 가라니까 다 가 버렸고요', 'story.js'); at('call_home_b1', '길이 막혀서 차가 꼼짝도 안 해.', 'game.js');
  assert.ok(MAN.v2_cf_vice.text.includes('빨간 우산을 쓰고 정문으로 나갔다고, 본 학생이 있소.')); assert.ok(read('storyV2.js').includes('<u>빨간 우산을 쓰고 정문으로 나갔다</u>고, 본 학생이 있소.'));
});

test('번역의 요일 = 한국어 글의 요일 (호외 · 여는 영상의 신문)', () => {
  const D = { en: [/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\b/g, m => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(m.slice(0, 3))], ja: [/[（(][日月火水木金土][)）]|[日月火水木金土]曜/g, m => '日月火水木金土'.indexOf(m.replace(/[()（）曜]/g, ''))], zh: [/(?:周|星期)[日天一二三四五六]/g, m => '日一二三四五六'.indexOf(m.at(-1).replace('天', '日'))] };
  let n = 0;
  for (const l in L) for (const [k, v] of Object.entries(L[l])) {
    const a = [...k.matchAll(/[（(]([일월화수목금토])[)）]|([일월화수목금토])요일/g)].map(m => '일월화수목금토'.indexOf(m[1] || m[2])), b = [...v.matchAll(D[l][0])].map(m => D[l][1](m[0]));
    if (a.length && b.length) { n++; assert.deepEqual(b.sort(), a.sort(), `${l} ${k} => ${v}`); }
  }
  assert.ok(n > 30, '요일이 있는 글 ' + n);
});

test('새로 고친 글은 세 언어에 다 있고 영어 금지어가 없다', () => {
  const T = ['민아 선배가 1학년 1반 교실에 떨어뜨린 캠코더부터 찾자', '본관 현관으로 들어가기', '다섯 사람이 나눠 가진 원본 가운데 세 부를 모으자 ({}/{})', '소지품(Tab) › 핵심 증거 · 열쇠 탭에서 대걸레 자루와 철사를 합쳐 갈고리 장대를 만들자', '{}개 · 핵심 증거 · 열쇠', '핵심 증거 · 열쇠',
    '휴대폰(P) › 메시지 탭에서 누르면 들을 수 있다', '(📱 음성 사서함 · 어젯밤 23:12 녹음)', S.INTRO_COLD.locSchool, '학교 측 “귀가 중 연락 두절”', '서린고, “귀가 중 연락 두절” 발표 철회', '“귀가 중 연락 두절”이라는 말 위에 붉은 줄이 그어졌다.', '어젯밤 남긴 음성', '🔧 시설 기사'];
  for (const l in L) for (const k of T) { assert.ok(L[l][k], `${l} ${k}`); assert.doesNotMatch(L[l][k], /[가-힣]/); assert.doesNotMatch(L[l][k], /body|bone/i); }
});

test('번역문도 화면에 보이는 탭 이름을 그대로 쓴다 · 수색 막대의 처음 글도 사전에 있다', () => {
  const html = read('index.html'), bar = /id="searchBar">([^<]+)</.exec(html)[1], tl = /data-p="tl"><i>[^<]*<\/i>([^<]+)</.exec(html)[1], msg = /data-p="msg"><i>[^<]*<\/i>([^<]+)</.exec(html)[1], keys = /data-tab="keys">([^<]+)</.exec(html)[1];
  for (const l in L) {
    const D = L[l], has = (k, w) => { assert.ok(D[k], `${l} ${k}`); assert.ok(D[k].includes(w), `${l} ${D[k]} ← ${w}`); };
    assert.ok(D[bar], `${l} ${bar}`);
    has('휴대폰 › 사건 탭에 여덟 가설이 기록됐다. 증언 테이프와 문서로 하나씩 검증하자.', D[tl]); has('휴대폰(P) › 메시지 탭에서 누르면 들을 수 있다', D[msg]);
    for (const k of ['대걸레 자루 + 철사 → 갈고리 장대 (소지품 › 핵심 증거 · 열쇠 › 조합)', '소지품(Tab) › 핵심 증거 · 열쇠 탭에서 대걸레 자루와 철사를 합쳐 갈고리 장대를 만들자', '{}개 · 핵심 증거 · 열쇠']) has(k, D[keys]);
  }
});

test('층 안내도: 현재 위치 점이 「복 도」 글자를 덮지 않는다', () => {
  const G = sheets.filter(L => L.some(t => /^(본관 [234]|별관 [123])층 안내도$/.test(t[0])));
  for (const L of G) { const hall = L.find(t => /^복 +도$/.test(t[0])); assert.ok(hall && Math.abs(hall[1] - 195) >= 40 && hall[1] > 40 && hall[1] < 350, String(hall)); }   // 점은 안내도 가운데(12 + 방 경계) 근처
});
