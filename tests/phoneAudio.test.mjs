// 2008 휴대폰 · 전화 소리 (audio.js): 모두 합성인지, 한국 전화 신호음 주파수, 통화 상태 전환(받기 · 걸기 · 끊기), 통화 중 음악 줄임
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 가짜 WebAudio — 만든 발진기 주파수와 setTargetAtTime 목표값을 기록한다
const oscs = [], targets = [];
const param = () => { const p = { value: 0 }; p.setValueAtTime = v => { if (!p.at) { p.at = 1; p.value = v; } return p; }; for (const k of ['exponentialRampToValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime']) p[k] = () => p; p.setTargetAtTime = v => { targets.push(v); return p; }; return p; };
const PARAMS = /^(gain|frequency|Q|detune|playbackRate|pan|positionX|positionY|positionZ|forwardX|forwardY|forwardZ|upX|upY|upZ|threshold|ratio)$/;
const node = kind => new Proxy({ kind, connect: d => d, disconnect() {}, start() {}, stop() {}, addEventListener() {}, setPosition() {}, setOrientation() {} }, {
  get(t, k) { if (k in t) return t[k]; if (typeof k === 'string' && PARAMS.test(k)) return (t[k] = param()); return undefined; },
});
class FakeAC {
  constructor() { this.currentTime = 0; this.sampleRate = 4000; this.state = 'running'; this.destination = node('dest'); this.listener = node('listener'); }
  createBuffer(c, len) { return { duration: len / 4000, getChannelData: () => new Float32Array(len) }; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  decodeAudioData() { return Promise.reject(new Error('no')); }
}
for (const k of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'Convolver', 'DynamicsCompressor', 'StereoPanner', 'Panner', 'WaveShaper']) FakeAC.prototype['create' + k] = function () { const n = node(k); if (k === 'Oscillator') oscs.push(n); return n; };
globalThis.window = globalThis; globalThis.AudioContext = FakeAC;
globalThis.fetch = () => Promise.reject(new Error('offline'));

const A = await import('../audio.js');
A.initAudio();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freqsOf = fn => { const n = oscs.length; fn(); return oscs.slice(n).map(o => o.frequency.value); };
const src = fs.readFileSync(new URL('../audio.js', import.meta.url), 'utf8');
const game = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');

test('전화 소리는 모두 합성이다 (녹음 · 내려받은 파일을 읽지 않는다)', () => {
  const a = src.indexOf('/* ----- 2008 휴대폰'), b = src.indexOf('/* ----- 음성 (더빙');
  assert.ok(a > 0 && b > a);
  const sec = src.slice(a, b);
  for (const bad of ['.mp3', '.ogg', '.wav', 'loadVoice(', 'fetch(', 'schoolSamples']) assert.equal(sec.includes(bad), false, bad);
  for (const k of ['ringIn', 'smsChime', 'busy', 'ringback', 'hangClick', 'pickupClick', 'dtmf']) assert.equal(typeof A.sfx[k], 'function', k);
});

test('한국 전화 신호음: 연결음 440+480Hz · 통화 중 480+620Hz · 버튼음은 DTMF', () => {
  assert.deepEqual(new Set(freqsOf(() => A.sfx.ringback(1))), new Set([440, 480]));
  assert.deepEqual(new Set(freqsOf(() => A.sfx.busy(2))), new Set([480, 620]));
  assert.deepEqual(freqsOf(() => A.sfx.dtmf(5)).sort((a, b) => a - b), [770, 1336]);
});

test('벨 · 문자 알림은 작은 스피커 대역의 짧은 음 — 낮은 웅웅 소리를 만들지 않는다', () => {
  for (const fn of [() => A.sfx.ringIn(), () => A.sfx.smsChime(), () => A.sfx.hangClick()]) {
    const f = freqsOf(fn).filter(x => x >= 40); assert.ok(f.length >= 2); assert.ok(f.every(x => x >= 150), f.join());   // 40Hz 아래는 떨림(LFO) 발진기
  }
});

test('걸려 온 전화를 받으면 바로 통화선이 열리고, 상대가 끊으면 닫힌다 · 통화 중 음악은 더 깊게 줄인다', async () => {
  assert.equal(A.phoneSync(true, false), 0);          // 벨
  assert.equal(A.isCallLine(), false);
  targets.length = 0;
  assert.equal(A.phoneSync(false, true), 0);          // 받기
  assert.equal(A.isCallLine(), true);
  assert.ok(targets.includes(.22), '통화 중 음악 22%');
  assert.equal(A.phoneSync(false, true), 0);          // 같은 상태는 아무 일 없음
  targets.length = 0;
  A.phoneSync(false, false);                          // 끊김
  assert.equal(A.isCallLine(), false);
  assert.ok(targets.includes(1), '음악 원래대로');
});

test('거는 전화: 연결음 뒤에 받는다 (기다릴 ms 를 돌려준다) · 거는 중(dial) 상태는 부른 쪽이 신호음을 낸다', async () => {
  const ms = A.phoneSync(false, true);
  assert.ok(ms >= 1000 && ms <= 2500, String(ms));
  assert.equal(A.isCallLine(), false);
  await sleep(ms);
  assert.equal(A.isCallLine(), true);
  A.phoneSync(false, false, true);
  assert.equal(A.isCallLine(), false);
  assert.equal(A.phoneSync(false, 'dial'), 0);
  assert.equal(A.phoneSync(false, true), 0);          // 거는 중 → 통화: 딸깍만
  assert.equal(A.isCallLine(), true);
  A.phoneSync(false, false);
  assert.equal(A.isCallLine(), false);
});

test('게임 연결: 휴대폰 통화 UI · 이야기 전화 · 문자 · 다이얼이 새 소리를 쓴다', () => {
  assert.match(game, /CALL\.connectMs = phoneSync\(!!CALL\.ring/);
  assert.match(game, /CALL\.bellT = [\d.]+; sfx\.ringIn\(\)/);
  assert.match(game, /L\.push\(\{ n, t: clockText\(\) \}\); sfx\.smsChime\(\)/);
  assert.match(game, /if \(\/📞\/\.test\(C\.title\)\) await storyPhone\('in'\)/);
  assert.match(game, /sfx\.dtmf\(d\)/);
  assert.match(game, /phoneSync\(!!CALL\.ring, false, true\)/);
});
