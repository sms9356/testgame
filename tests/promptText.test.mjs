// 조사 안내 글: 동사가 꼭 있고, 바꾼 키 · 패드 버튼이 맞게 나온다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { hasVerb, verbOf, promptHtml, stairsLabel } from '../promptText.js'; import { padGlyphHtml, keyGlyphHtml, KBD_ACT, PAD_BUTTONS, PAD_NAME, PAD_GLYPH } from '../gamepad.js'; import { keyLabel } from '../settings.js';
const KEYS = { interact: 'KeyR', down: 'KeyZ', throwCan: 'Mouse3', flash: 'KeyF', crouch: 'ArrowDown', jump: 'Space', run: 'ShiftLeft' }, D = Object.fromEntries(['en', 'ja', 'zh'].map(l => [l, JSON.parse(fs.readFileSync(new URL(`../lang/${l}.json`, import.meta.url), 'utf8'))]));
test('동사가 없는 라벨에만 종류에 맞는 동사가 붙는다', () => {
  for (const s of ['사물함 열기', '녹음기 재생', '교무 PC (학교 인트라넷) 읽기  [꺼짐]', '관제실 CCTV 모니터 월 — 실시간 화면 보기', '홀 고천장등 (동) 끄기', '벽시계 살펴보기  [21:00]', '빈 캔 줍기']) assert.ok(hasVerb(s), s);
  for (const s of ['공구함', '소화기', '음료 자판기', '「2008 학사 기록」 상자', '별관 2층 연결 홀', '본관 1층 후문 (계단실)', '비상구 철문 🔒']) assert.ok(!hasVerb(s), s);
  assert.equal(promptHtml({ type: 'prop', label: '공구함', p: { kind: 'search' } }), '<kbd>E</kbd>공구함 — 뒤져 보기'); assert.equal(verbOf({ type: 'door', label: '별관 2층 연결 홀' }), '들어가기'); assert.equal(verbOf({ type: 'item', label: '소화기' }), '줍기'); assert.equal(verbOf({ type: 'prop', label: '사물함 열기', p: {} }), ''); });
test('이미 번역된 라벨에는 한국어 동사가 붙지 않는다', () => { for (const label of ['Pull the fan cord', '扇風機のひもを引く', '拉风扇绳']) assert.equal(promptHtml({ type: 'prop', label, p: {} }), '<kbd>E</kbd>' + label); });
test('바꾼 키: 안내 글의 기본 글자가 지금 쓰는 키로 바뀐다', () => { const f = h => keyGlyphHtml(h, KEYS, keyLabel);
  assert.equal(f(promptHtml({ type: 'prop', label: '사물함 열기', p: {} })), '<kbd>R</kbd>사물함 열기'); assert.equal(f('빈 캔 들기 <kbd>G</kbd>차기'), '빈 캔 들기 <kbd>Mouse3</kbd>차기'); assert.equal(f('<kbd>C</kbd> 앉기 · <kbd>Space</kbd> 점프'), '<kbd>↓</kbd> 앉기 · <kbd>Space</kbd> 점프'); assert.equal(f('<kbd data-fix>C</kbd> 조합 <kbd>Esc</kbd>'), '<kbd data-fix>C</kbd> 조합 <kbd>Esc</kbd>'); });
test('패드: 동작마다 진짜 그 일을 하는 버튼이 나온다', () => { for (const [k, act] of Object.entries(KBD_ACT)) { const i = Object.keys(PAD_BUTTONS).find(i => PAD_BUTTONS[i] === act); assert.ok(i != null, k); assert.equal(PAD_GLYPH[k], PAD_NAME[i]); }
  assert.match(padGlyphHtml('<kbd>G</kbd>차기'), />RB</); assert.match(padGlyphHtml('<kbd>V</kbd>'), />R3</); assert.match(padGlyphHtml('<kbd>Esc</kbd>'), /gpWide">Start</); });
test('승강기 · 계단: 위 · 아래 두 동작에 저마다의 키가 붙는다', () => {
  assert.equal(promptHtml({ type: 'rbelev', raw: true, label: 'E · 위로 부르기 / Q · 아래로 부르기 (엘리베이터 · 지금 1층)' }), '<kbd>E</kbd>위로 부르기 / <kbd>Q</kbd>아래로 부르기 (엘리베이터 · 지금 1층)'); assert.equal(promptHtml({ type: 'rbelev', raw: true, label: '엘리베이터가 오는 중 (지금 2층)' }), '엘리베이터가 오는 중 (지금 2층)');
  const s = promptHtml({ type: 'stairs', raw: true, label: stairsLabel(2, true) }); assert.match(s, /<kbd>E<\/kbd>길게 눌러 위층으로 올라가기/); assert.match(s, /<kbd>Q<\/kbd>아래층으로 내려가기/); });
test('안내 글 조각은 세 언어에 모두 있다', () => { const need = ['뒤져 보기', '들어가기', '줍기', '살펴보기', '듣기', '눕기', '누르기', '열기', '말 걸기', '내려놓기', '던지기', '차기', '아래층으로 내려가기', '길게 눌러 위층으로 올라가기', '길게 눌러 옥상으로 올라가기', '길게 눌러 1층으로 올라가기'];
  const src = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'), tips = /const TIPS = \[([\s\S]*?)\n\];/.exec(src)[1]; for (const m of tips.matchAll(/(?:text|pad): '([^']+)'/g)) for (const t of m[1].split(/<[^>]+>/)) if (/[가-힣]/.test(t)) need.push(t.trim());
  for (const l in D) for (const k of need) assert.ok(D[l][k] || D[l][k.replace(/^[^\p{L}]+/u, '')], `${l}: ${k}`); });
