// 학우매점 리디자인 — 조사 대사 · 주변 소리 · 카세트 자리 (시나리오/음향팀)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STORE_EXAMINE, STORE_KEYS, allStoreStrings, storeExamineProps, storeExamineLine, createStoreAmbience, loadStoreAnchors, STORE_AMBIENT_RANGE } from '../storeExamine.js';
import { TIMELINE, HYPOTHESES } from '../story.js';

const R = new URL('../', import.meta.url);
const read = f => fs.readFileSync(new URL(f, R), 'utf8');
const A = { clock: { x: 64, y: 2.4, z: 21, r: 1 }, ledger: { x: 66.3, y: 1.12, z: 19.7, r: .8 }, steamer: { x: 67.8, y: 1.3, z: 19.7, r: .9 },
  fridgeDoor: { x: 59.6, y: 1, z: 18, r: 1 }, priceDigit: { x: 68, y: 2, z: 18.5, r: 1 }, staffRadio: { x: 62, y: 1, z: 15.5, r: 1 } };

test('3D팀과 맞춘 기준점 키 6개', () => {
  assert.deepEqual(STORE_KEYS, ['clock', 'ledger', 'steamer', 'fridgeDoor', 'priceDigit', 'staffRadio']);
});

test('조사 대사 · 이름표는 모두 en/ja/zh 번역이 있다', () => {
  for (const l of ['en', 'ja', 'zh']) {
    const d = JSON.parse(read(`lang/${l}.json`));
    for (const s of allStoreStrings()) assert.ok(typeof d[s] === 'string' && d[s] && !/[가-힣]/.test(d[s]), `${l}: ${s}`);
  }
});

test('조사 대사는 이야기와 맞는다 (장부 9:40 · 3-2 윤하늘 · 2008년)', () => {
  const t = allStoreStrings().join('\n');
  assert.match(STORE_EXAMINE.clock.lines[0], /아홉 시 사십 분/);
  assert.match(STORE_EXAMINE.ledger.lines[0], /2008년 10월.*10\/12 3-2 윤하늘 바나나우유 1 · 밤 9:40/);
  assert.match(STORE_EXAMINE.ledger.lines[1], /내일 갚을게요/);
  assert.doesNotMatch(t, /사흘|2008년 10월 1[0-2]일 축제/);
  assert.ok(TIMELINE.some(e => e.t === '21:40' && e.need === 'ts_snack2'));
});

test('STORE_ANCHORS 가 없으면 아무것도 하지 않는다', async () => {
  assert.deepEqual(storeExamineProps(null), []);
  assert.deepEqual(storeExamineProps({}), []);
  assert.equal(createStoreAmbience(undefined), null);
  assert.equal(createStoreAmbience({ clock: { x: NaN } }), null);
  assert.equal(await loadStoreAnchors(() => Promise.reject(new Error('404'))), null);
  assert.equal(await loadStoreAnchors(async () => ({})), null);
  assert.equal(await loadStoreAnchors(async () => ({ STORE_ANCHORS: A })), A);
});

test('기준점마다 조사 지점이 생기고, 장부는 두 번째부터 다른 문장', () => {
  const ps = storeExamineProps({ ...A, steamer: null });
  assert.equal(ps.length, 5);
  for (const p of ps) { assert.equal(p.kind, 'robj'); assert.equal(p.floor, 0); assert.equal(p.k, 'store_' + p.storeKey); assert.ok(p.r > 0 && p.label); }
  assert.notEqual(storeExamineLine('ledger', 0).text, storeExamineLine('ledger', 1).text);
  assert.equal(storeExamineLine('ledger', 5).text, storeExamineLine('ledger', 1).text);
  assert.equal(storeExamineLine('staffRadio').sound, 'radioVoice');
  assert.equal(storeExamineLine('nope'), null);
});

test('주변 소리: 12m 안에서만 · 기존 합성 효과음만 · 기준점 자리에서', async () => {
  const { sfx } = await import('../audio.js');
  const amb = createStoreAmbience(A), calls = [];
  const at = (x, y, z) => new Proxy({}, { get: (_, k) => () => { assert.equal(typeof sfx[k], 'function', k); calls.push({ k, x, z }); } });
  assert.equal(amb.tick(100, { x: 63.5 + STORE_AMBIENT_RANGE + 20, z: 18, floor: 0 }, at), 0, '멀면 조용');
  assert.equal(amb.tick(100, { x: 63.5, z: 18, floor: 1 }, at), 0, '다른 층이면 조용');
  for (let i = 0; i < 4; i++) amb.tick(60, { x: 63.5, z: 18, floor: 0 }, at);
  const kinds = new Set(calls.map(c => c.k));
  for (const k of ['tubeBuzz', 'click', 'tissue', 'drip', 'rattle']) assert.ok(kinds.has(k), k);
  assert.ok(calls.some(c => c.k === 'tissue' && c.x === A.steamer.x && c.z === A.steamer.z));
});

test('game.js: 장부 테이프는 계산대, 공중전화 테이프는 컵라면 코너 · 셔터 소리 · 조사 연결', () => {
  const g = read('game.js');
  assert.match(g, /\['ts_snack2', \(\) => \[0, 66\.4, 19\.75\]\]/);
  assert.match(g, /\['ts_snack', \(\) => \[0, 67\.6, 15\.6\]\]/);
  assert.match(g, /p\.id === 'ts_snack'\) setTimeout\(\(\) => at\(.*?\)\.rattle\(4\)/);
  assert.match(g, /if \(p\.storeKey\) \{ const L = storeExamineLine\(/);
  assert.match(g, /loadStoreAnchors\(\(\) => import\('\.\/storeRebuild\.js\?v=\d+'\)\)/);
  assert.match(g, /STORE_AMB\.tick\(dt, P, at\)/);
  // 가설 · 연표는 위치가 아니라 id 로 묶여 있어 자리를 바꿔도 그대로다
  const H = Object.fromEntries(HYPOTHESES.map(h => [h.id, h]));
  assert.ok(H.H2.con.includes('ts_snack') && H.H3.pro.includes('ts_snack'));
  assert.ok(TIMELINE.some(e => e.t === '23:00' && e.need === 'ts_snack'));
});
