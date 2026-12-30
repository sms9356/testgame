// 게임 쪽 승강기 배선: game.js 의 승강기 토막을 실제 건물 · 실제 승강기에 물려 돌린다 (없는 이름을 쓰면 여기서 바로 터진다)
import { VERSION } from '../version.js';   // 게임 모듈과 같은 한 벌을 쓰도록 버전 꼬리를 맞춘다 (다르면 딴 모듈이 하나 더 생긴다)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { build } from '../tools/rooms/plan.mjs'; import * as THREE from '../vendor/three.module.js';
const { installElevators, LIFT_NOTES } = await import(`../elevatorSys.js?v=${VERSION}`); const { validate, SCHEMA } = await import(`../saveSystem.js?v=${VERSION}`);
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), G = src('game.js');
const R = { lamps: [], groundAt: () => 0, blocked: () => false }; installElevators({ THREE, R, MAIN: build('main'), ANX: build('annex') });
const a = G.indexOf('const _lfO = new THREE.Vector3()'), b = G.indexOf('// 옮겨 선 자리 · 층 이름', a); assert.ok(a > 0 && b > a);
const log = [], rec = pre => new Proxy({}, { get: (_, k) => (...q) => { log.push([pre + String(k), ...q]); } }), cam = new THREE.PerspectiveCamera(), P = { floor: 0, x: 0, z: 0, sh: 0, shV: 0, yaw: 0, pitch: 0 }, ctl = { pick: -1, menu: null, busy: false, state: 'playing', view: 1 };
const names = 'THREE,RBG,P,camera,floors,LIFT_NOTES,ctl,sfx,at,liftHum,say,caption,subtitle,choose,elvAnnounce,isSpeechBusy,triggerInteractAnim,MINA_F,MINA_TR,mina,COMP,MINA_TALK_MENU,storyTalking,speak';
const code = G.slice(a, b).replace(/\bstate ([!=]==)/g, 'ctl.state $1').replace(/\bview ([!=]==)/g, 'ctl.view $1').replace(/\bcamDistNow\b/g, '0');
const L = Function(...names.split(','), `"use strict"; ${code}; return { liftAim, liftTarget, liftPress, liftKey, liftEvent, liftSoundTick, rbElev };`)(THREE, R, P, cam, [{ y0: 0 }], LIFT_NOTES, ctl, rec('sfx.'), (...p) => { log.push(['at', ...p]); return rec('S.'); }, v => log.push(['hum', v]),
  s => log.push(['say', s]), s => log.push(['cap', s]), (...q) => log.push(['sub', ...q]), async (t, h, o) => { ctl.menu = { t, h, o }; return ctl.pick; }, async id => { log.push(['voice', id]); }, () => ctl.busy, () => {}, { on: false }, { mode: '' }, null, null, { label: '' }, () => ctl.story, async id => { log.push(['voice', id]); });
R.onElev = L.liftEvent;
const put = (E, f, lx, u) => { [P.x, P.z] = E.world(lx, u); P.sh = P.shV = f * E.fh; }, look = (E, lx, y, u) => { const [x, z] = E.world(lx, u); cam.position.set(P.x, P.sh + 1.62, P.z); cam.lookAt(x, y, z); cam.updateMatrixWorld(true); }, run = (s, stop) => { for (let i = 0; i < s * 60; i++) { R.elevTick(1 / 60, P); L.liftSoundTick(); if (stop && stop()) return true; } return !stop; };
const has = (k, v) => log.some(q => q[0] === k && (v === undefined || q[1] === v)), key = (code, o = {}) => ({ code, repeat: false, preventDefault() { this.p = true; }, ...o });

test('부르고 · 바라보고 · 눌러서 간다: 안내말 · 소리 · 방송이 순서대로 난다', async () => { for (const E of R.lifts) {
  R.elevReset(); log.length = 0; put(E, 1, .5, 1.0); const up = E.v.HB[1].find(q => q.id === 'up'); look(E, up.x, up.y + P.sh, up.z); let A = L.liftAim(); assert.equal(A.b.id, 'up'); assert.match(L.liftTarget(A).label, /올라가는 엘리베이터 부르기 \(지금 1층\)/);
  L.liftPress(A.e, A.b); assert.ok(has('sfx.liftBtn') && has('say', '엘리베이터를 불렀다 — 칸이 오는 소리가 들린다')); assert.match(L.liftTarget(L.liftAim()).label, /오는 중/); assert.ok(run(30, () => E.ctl.openAt(1) > .95)); assert.ok(has('S.liftDing', false) && has('S.liftDoor', true) && log.some(q => q[0] === 'hum' && q[1] > .5));
  put(E, 1, .1, -1.05); run(.1); const top = E.n - 1, bt = E.v.CB.find(q => q.id === 'f' && q.f === top); look(E, bt.x, bt.y + P.sh, bt.z); A = L.liftAim(); assert.equal(L.liftTarget(A).label, `E · ${top + 1}층 버튼 누르기`); log.length = 0; L.liftPress(A.e, A.b); assert.match(L.liftTarget(L.liftAim()).label, /불이 들어와 있다/);
  for (let i = 0; i < 80 && !(E.ctl.openAt(top) > .95); i++) { run(.5, () => E.ctl.openAt(top) > .95); await new Promise(r => setTimeout(r, 0)); } assert.ok(has('S.liftDoor', false) && has('S.liftRelay') && has('voice', 'up') && has('cap', '엘리베이터 도착음')); assert.ok(log.filter(q => q[0] === 'voice').every(q => q[1] !== 'floor_4'), '4층 녹음은 없다: 종만 울린다'); } });

test('숫자 키: 칸 안에서만 · 있는 층만 · 되풀이 입력은 무시', () => { const E = R.lifts[1]; R.elevReset(); put(E, 0, 0, 1.4); run(.1); assert.equal(L.liftKey(key('Digit2')), false, '칸 밖에서는 손전등 · 건전지 단축키 그대로');
  put(E, 0, 0, -1); run(.1); let k = key('Numpad3'); assert.equal(L.liftKey(k), true); assert.ok(k.p && E.ctl.lit(2)); assert.equal(L.liftKey(key('Digit4')), false); assert.equal(L.liftKey(key('Digit2', { repeat: true })), false); assert.equal(L.liftKey(key('KeyF')), false); ctl.state = 'ui'; assert.equal(L.liftKey(key('Digit2')), false); ctl.state = 'playing'; });

test('글로 고르는 창(만지는 화면): 층 · 문 열기 · 문 닫기, 취소', async () => { const E = R.lifts[0]; R.elevReset(); put(E, 0, 0, -1); run(.1); const e = R.nearElev(P.x, P.z, 0); ctl.pick = -1; await L.rbElev(e, 1); assert.equal(ctl.menu.o.length, 6, '숫자 키 1~6 으로 고를 수 있는 만큼'); assert.equal(ctl.menu.o[0].label, '1층 (현재 층)'); assert.ok(ctl.menu.o.slice(0, 4).every(o => o.sub)); assert.ok(!E.ctl.lit(2));
  ctl.pick = 2; await L.rbElev(e, 1); assert.ok(E.ctl.lit(2)); ctl.pick = 4; await L.rbElev(e, 1); ctl.pick = 5; await L.rbElev(e, 1); assert.ok(run(30, () => E.ctl.openAt(2) > .95)); });

test('정전: 인터폰 안내 · 비상벨 · 죽은 단추를 알린다', () => { const E = R.lifts[0]; R.elevReset(); let live = true; R.elevLive = () => live; put(E, 0, 0, -1); run(.1); L.liftPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: 3 }); assert.ok(run(20, () => E.y > 1.6)); log.length = 0; live = false; run(9); assert.ok(has('S.liftJolt') && has('S.liftIntercom') && log.some(q => q[0] === 'sub' && q[1] === '승강기 안내') && has('voice', 'elv_powercut'));
  log.length = 0; L.liftPress(R.nearElev(P.x, P.z, P.sh), { id: 'alarm' }); assert.ok(has('sfx.alarmBell')); assert.ok(run(60, () => E.ctl.s.door > .95), '가까운 층에서 열린다'); L.liftPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: 0 }); assert.ok(has('say', '버튼에 불이 들어오지 않는다 — 승강기 전기가 끊겼다')); live = true; run(3); R.elevLive = null; });

test('저장 자리 · 전기 회로 · 조작 순서가 이어져 있다', () => {
  R.elevReset(); assert.deepEqual(validate({ schemaVersion: SCHEMA, meta: { char: 'seoyeon' }, player: { x: 0, z: 0, floor: 0, hp: 1 }, progress: { got: [] }, world: { items: {}, props: {} }, inv: {}, lifts: JSON.parse(JSON.stringify(R.elevSave())) }), []);
  assert.match(G, /lifts: RBG && RBG\.elevSave \? RBG\.elevSave\(\)/); assert.match(G, /RBG\.elevLoad\(d\.lifts, P\)/); assert.ok(G.indexOf('if (liftKey(e)) return;') < G.indexOf("'Digit1'", G.indexOf('if (liftKey(e)) return;')));
  assert.match(src('electrical.js'), /for \(const E of RBG\.lifts\) brk\(E\.bid, 'EV', '승강기'\)/); assert.match(G, /import \{[^}]*makePMREM[^}]*\} from '\.\/engine\.js/); });

test('승강기 문구는 세 언어에 모두 있다', async () => { const D = ['en', 'ja', 'zh'].map(l => [l, JSON.parse(src(`lang/${l}.json`))]), blk = G.slice(a, b), S = new Set();
  for (const m of blk.replace(/^\s*\/\/.*$|;\s+\/\/.*$/gm, '').matchAll(/'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g)) { const k = m[0].slice(1, -1).replace(/\$\{[^{}]*\}/g, '{}'); if (!/[가-힣]/.test(k)) continue; if (!/\$\{|^ \(현재|^지금 <b>|^\{\}층/.test(k)) S.add(k); }
  assert.ok(S.size >= 25, [...S].join(' | ')); for (const [l, d] of D) for (const k of S) assert.ok(d[k], `${l}: ${k}`); for (const [l, d] of D) assert.ok(d['승강기'] && d['(현재 층)'] && d['갈 층 버튼을 바라보고 <kbd>E</kbd> · 숫자 키로도 누를 수 있다'], l); });

test('화면에 뜨는 조작 안내가 통째로 번역된다 (E · Q 글쇠를 떼기 전에 옮긴다)', async () => {   // 사전에 있어도 글쇠를 먼저 떼면 문장이 달라져 한국어가 섞여 나왔다
  globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.CanvasRenderingContext2D ??= class { fillText() {} strokeText() {} measureText() {} };
  document.documentElement = { ...document.documentElement, style: { setProperty() {} } }; document.addEventListener ??= () => {};
  const f0 = globalThis.fetch; globalThis.fetch = async u => String(u).includes('manifest') ? { ok: false } : { ok: true, json: async () => JSON.parse(src(String(u).replace(/^\.?\//, '').replace(/\?.*$/, ''))) };
  try { const I = await import(`../i18n.js?v=${VERSION}`), { promptHtml } = await import(`../promptText.js?v=${VERSION}`); assert.match(G, /promptGlyphs\(promptHtml\(target, trI18n\)\)/, 'updatePrompt 가 먼저 옮긴다'); const show = (tr, t) => promptHtml({ type: 'rbelev', ...t }, tr), labels = new Set(), E = R.lifts[0], aim = () => { const A = L.liftAim(), t = A && L.liftTarget(A); if (t) labels.add(t.label); };
    R.elevReset(); put(E, 1, .5, 1.0); for (const q of E.v.HB[1]) { look(E, q.x, q.y + P.sh, q.z); aim(); } { const A = L.liftAim(); L.liftPress(A.e, A.b); aim(); } assert.ok(run(30, () => E.ctl.openAt(1) > .95)); aim(); put(E, 1, .1, -1.05); run(.1); for (const q of E.v.CB) { look(E, q.x, q.y + P.sh, q.z); aim(); }
    assert.ok(labels.size >= 8, [...labels].join(' | ')); for (const l of ['en', 'ja', 'zh']) { await I.loadLang(l); for (const s of labels) { const o = show(I.tr, { label: s }); assert.doesNotMatch(o, /[가-힣]/, `${l}: ${s} → ${o}`); if (/^E ·/.test(s)) assert.match(o, /<kbd>E<\/kbd>/, o); } } }
  finally { globalThis.fetch = f0; } });

test('번쩍임 줄이기 · 움직임 줄이기 설정을 따른다', () => { const E = R.lifts[0], v = E.v; let live = true, jump, shake; const go = (calm, still) => { R.elevReset(); R.elevCalm = () => calm; R.elevStill = () => still; live = true; R.elevLive = () => live; put(E, 0, 0, -1); run(.2); L.liftPress(R.nearElev(P.x, P.z, P.sh), { id: 'f', f: 3 }); run(20, () => E.y > 1.6); live = false; shake = 0; run(9, () => { shake = Math.max(shake, Math.abs(v.car.position.y - E.ctl.height())); }); run(60, () => E.ctl.s.door > .95); live = true; jump = 0; let p = v.M.diff.emissiveIntensity, flips = 0, dir = 0; run(4, () => { const c = v.M.diff.emissiveIntensity, d = Math.sign(Math.round((c - p) * 1e4)); if (d && dir && d !== dir) flips++; if (d) dir = d; p = c; }); return { flips, shake }; };
  const a0 = go(false, false), a1 = go(true, true); assert.ok(a0.shake > 0, '평소에는 덜컹인다'); assert.equal(a1.shake, 0, '움직임 줄이기: 흔들림 없음'); assert.equal(a1.flips, 0, `번쩍임 줄이기: 한 번에 부드럽게 켜진다 (평소 ${a0.flips}번)`); R.elevLive = R.elevCalm = R.elevStill = null; });
