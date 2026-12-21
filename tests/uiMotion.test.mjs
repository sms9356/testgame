// UI 움직임(uiMotion.css · uiMotion.js): transform/opacity 만, 한 박자(120~220ms), 움직임 줄이기 설정 · OS 설정을 따른다, 프레임마다 도는 JS 없음
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const css = read('uiMotion.css'), js = read('uiMotion.js'), html = read('index.html'), game = read('game.js');
const body = css.replace(/\/\*[\s\S]*?\*\//g, '');

test('uiDesign.css 다음에 uiMotion.css 를, uiPolish.js 다음에 uiMotion.js(defer) 를 불러온다', () => {
  const a = html.indexOf('uiDesign.css?v='), b = html.indexOf('uiMotion.css?v=');
  assert.ok(a > 0 && b > a);
  assert.match(html, /<script src="uiMotion\.js\?v=\d+" defer><\/script>/);
  assert.ok(html.indexOf('uiMotion.js?v=') > html.indexOf('uiPolish.js?v='));
});

test('움직이는 속성은 transform · opacity (+ 색 · 그림자 · display 전환) 뿐 — 레이아웃을 흔들지 않는다', () => {
  const OK = new Set(['opacity', 'transform', 'display', 'background-color', 'border-color', 'color', 'box-shadow']);
  for (const m of body.matchAll(/transition-property:([^;}]+)/g)) for (const p of m[1].split(',')) assert.ok(OK.has(p.trim()), p);
  for (const m of body.matchAll(/transition:([^;}]+)/g)) for (const part of m[1].split(',')) { const p = part.trim().split(/\s+/)[0]; assert.ok(OK.has(p), p); }
  for (const m of body.matchAll(/@keyframes\s+\w+\{([\s\S]*?)\}\}/g)) for (const d of m[1].matchAll(/([a-z-]+):/g)) assert.ok(['opacity', 'transform'].includes(d[1]), d[1]);
  for (const m of body.matchAll(/:(?:hover|active|focus-visible)[^{]*\{([^}]*)\}/g)) assert.doesNotMatch(m[1], /(?:^|;)\s*(?:width|height|padding|margin|font|letter-spacing|border-width|top|left)\s*:/, m[1]);
});

test('박자: 빠름 · 기본 · 느림 · 닫힘이 120~220ms 안', () => {
  for (const k of ['fast', 'base', 'slow', 'out']) { const v = +(css.match(new RegExp(`--mo-${k}:([\\d.]+)s`)) || [])[1]; assert.ok(v >= .12 && v <= .22, `${k}=${v}`); }
});

test('창 · 선택지 · 휴대폰 · 수첩 · 보드 · 메뉴 · HUD 가 열고 닫힐 때 전환된다 (로딩 · 타이틀 · 결말 화면은 제외)', () => {
  for (const id of ['#inv', '#phone', '#questOv', '#mapOv', '#pause', '#settings', '#noteBox', '#boardOv', '#choice', '#hud']) assert.ok(body.includes(id), id);
  assert.match(body, /allow-discrete/);
  assert.match(body, /@starting-style\{/);
  for (const id of ['#loading', '#title', '#win', '#credits', '#dead']) assert.equal(new RegExp(`[(,]${id}[,)]`).test(body), false, id);
  assert.match(body, /#chapterCard\{transform/); assert.match(body, /#chSum\{transform/);
});

test('움직임 줄이기: 설정 토글(body.reduce-motion)과 OS prefers-reduced-motion 둘 다 미끄러짐을 끈다', () => {
  assert.match(body, /body\.reduce-motion [^{]*\.win[^{]*\{transform:none!important/);
  assert.match(body, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*transform:none!important/);
  assert.match(html, /id="setReduceMotion"/);
  assert.match(game, /classList\.toggle\('reduce-motion', !!SET\.reduceMotion \|\| REDUCED\.on\)/);
  assert.match(js, /prefers-reduced-motion: reduce/); assert.match(js, /reduceMotion/);
});

test('uiMotion.js 는 이벤트로만 움직인다 (requestAnimationFrame · setInterval 없음)', () => {
  assert.doesNotMatch(js, /requestAnimationFrame|setInterval|setTimeout/);
  assert.match(js, /MutationObserver/);
  assert.match(js, /\.animate\(\[\{ opacity: [\d.]+, transform: 'translateY\(\d+px\)' \}, \{ opacity: 1, transform: 'none' \}\]/);
});
