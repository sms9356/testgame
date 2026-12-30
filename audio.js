// WebAudio 사운드 엔진 — 합성 효과음 + 공간 음향(HRTF) + 구역별 잔향/환경음 + 음악 + 음성(더빙) 재생
let revSlots = [], spaceKey = '';
let ac = null, master, comp, bus = {}, rev, revSend, noiseBuf, proxGain, proxFilter;
const ok = () => ac && ac.state !== 'closed';
const VOL = { master: .9, sfx: 1, voice: 1, amb: .8, music: .6 };
try {
  const o = JSON.parse(localStorage.getItem('haegyo_vol') || '{}'); Object.assign(VOL, o);
  // 일회성 복구(prefsV 2): 예전 빌드에서 0 으로 저장된 음성 · 마스터 볼륨 때문에 더빙이 들리지 않던 문제 → 한 번만 기본값으로
  if ((o.prefsV || 0) < 2) { if (!(VOL.voice > .05)) VOL.voice = 1; if (!(VOL.master > .05)) VOL.master = .9; VOL.prefsV = 2; localStorage.setItem('haegyo_vol', JSON.stringify(VOL)); }
} catch (e) { /* ignore */ }

function makeIR(sec, decay) {   // 합성 임펄스 응답 (잔향)
  const len = ac.sampleRate * sec, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 40 ? i / 40 : 1); }
  return b;
}
function loopNoise(freq, type, q = 1) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random();
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); s.start(); return f;
}

export function initAudio() {
  if (ac) { ac.resume(); if (bgmEl && bgmEl.paused && bgmWant > 0) bgmEl.play().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = VOL.master; master.connect(comp);
  ['sfx', 'voice', 'amb', 'music'].forEach(k => {
    bus[k] = ac.createGain(); bus[k].gain.value = VOL[k];
    if (k === 'voice') { bus[k].connect(master); return; }
    let node = bus[k];
    for (let i = 0; i < 2; i++) { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180; hp.Q.value = Math.SQRT1_2; node.connect(hp); node = hp; }
    node.connect(master);
  });
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 잔향 (효과음·음성에서 보냄)
  // 렉 개선: 잔향 IR(2.6초 × 2채널) 합성은 새 게임 시작 프레임을 1초 넘게 막았다 → 한가할 때 채운다 (그 전엔 잔향만 없음)
  rev = ac.createConvolver(); { const r0 = rev, fill = () => { try { if (!r0.buffer) r0.buffer = makeIR(2.6, 3.2); } catch (e) { /* ignore */ } }; (window.requestIdleCallback || (f => setTimeout(f, 1500)))(fill, { timeout: 4000 }); }
  revSend = ac.createGain(); revSend.gain.value = .25;
  // 공간별 잔향: 두 슬롯(컨볼버) 사이 교차 페이드 — 플레이어가 있는 곳(복도·교실·화장실·계단·바깥)에 맞춘 합성 IR
  revSlots = [rev].map(c => { const g = ac.createGain(); g.gain.value = 1; revSend.connect(g); g.connect(c); c.connect(bus.sfx); return { c, g, key: 'default' }; });
  prewarmSpaces();
  // 지속 저주파 드론 제거: 대사와 필요한 효과음은 별도 버스로 유지.
  ['school-bell', 'class-chime', 'pa-chime'].forEach(name => loadVoice(`assets/sfx/${name}.mp3`).then(b => { if (b) schoolSamples.set(name, b); }));
  // 실제 녹음 효과음 (ElevenLabs 생성): 발소리 3종 · 문 · 사물함 · 철문 · 종이 · 열쇠 · 줍기 · 물방울 · 물튀김 — 없으면 합성음으로
  ['sfx-step-tile', 'sfx-step-wood', 'sfx-step-metal', 'sfx-door-creak', 'sfx-door-slam', 'sfx-locker', 'sfx-steel-door', 'sfx-paper', 'sfx-keys', 'sfx-pickup', 'sfx-drip', 'sfx-splash'].forEach(name => loadVoice(`assets/sfx/${name}.mp3`).then(b => { if (!b) return; schoolSamples.set(name, b);
  }));
  buildAmbience();
  // 유령 근접음(숨소리/속삭임)
  proxFilter = loopNoise(900, 'bandpass', 3);
  proxGain = ac.createGain(); proxGain.gain.value = 0; proxFilter.connect(proxGain); proxGain.connect(bus.sfx);
  buildBreath(); buildMusic();   // 귀신 허밍(buildGhostVoice)은 설정 변경으로 폐기
}
export function setVolumes(v) {
  Object.assign(VOL, v); try { localStorage.setItem('haegyo_vol', JSON.stringify(VOL)); } catch (e) { /* ignore */ }
  if (!ok()) return;
  master.gain.setTargetAtTime(VOL.master, ac.currentTime, .05);
  ['sfx', 'voice', 'amb', 'music'].forEach(k => bus[k].gain.setTargetAtTime(VOL[k], ac.currentTime, .05));
}
export const getVolumes = () => ({ ...VOL });

/* ----- 청취자 / 3D 위치 ----- */
export function setListener(x, y, z, fx, fz) {
  if (!ok()) return; const L = ac.listener, t = ac.currentTime;
  if (L.positionX) { L.positionX.setTargetAtTime(x, t, .02); L.positionY.setTargetAtTime(y, t, .02); L.positionZ.setTargetAtTime(z, t, .02); L.forwardX.setTargetAtTime(fx, t, .02); L.forwardY.setTargetAtTime(0, t, .02); L.forwardZ.setTargetAtTime(fz, t, .02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(x, y, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
}
function panner(p) {
  const n = ac.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 1.5; n.maxDistance = 60; n.rolloffFactor = 1.4;
  if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z);
  return n;
}
let sfxPos = null;
const occCut = o => 400 + 17600 * (1 - o) * (1 - o);   // 가림 0~1 → 저역 통과 차단 주파수
// 위치 목소리(민아): 재생하는 동안 위치 · 가림 · 잔향을 계속 읽는다 — fn() → { x, y, z, occ, rev } 또는 null
let voiceSpot = null; export function setVoiceSpot(fn) { voiceSpot = fn; }
// at(x, y, z).doorBang() 처럼 쓰면 그 소리를 해당 3D 위치에서 재생한다
export const at = (x, y, z, occ = 0, rev = -1) => new Proxy({}, { get: (_, k) => (...args) => { sfxPos = { x, y, z, occ, rev }; try { sfx[k](...args); } finally { sfxPos = null; } } });

function out(pan = 0, vol = 1, b = 'sfx') {
  const g = ac.createGain(); g.gain.value = vol;
  let dest = bus[b];
  if (sfxPos) { const pn = panner(sfxPos); let src = pn;
    if (sfxPos.occ > .05) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = occCut(sfxPos.occ); g.gain.value *= 1 - sfxPos.occ * .45; pn.connect(lp); src = lp; }   // 벽 · 닫힌 문 너머: 먹먹하게
    src.connect(dest); const s2 = ac.createGain(); s2.gain.value = sfxPos.rev >= 0 ? sfxPos.rev * 1.6 : .6; src.connect(s2); s2.connect(revSend); }
  else if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(dest); g.connect(revSend); }
  else g.connect(dest);
  return g;
}
function noiseBurst(dur, freq, type, vol, pan = 0, v = 1) {
  if (!ok()) return;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.7 + Math.random() * 0.6;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = out(pan, v);
  const e = ac.createGain(); e.gain.setValueAtTime(vol, ac.currentTime); e.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  s.connect(f); f.connect(e); e.connect(g); s.start(ac.currentTime, Math.random()); s.stop(ac.currentTime + dur + 0.05);
}
function tone(freq, dur, type, vol, pan = 0, v = 1, slide = null) {
  if (!ok()) return;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
  const e = ac.createGain(); e.gain.setValueAtTime(vol, ac.currentTime); e.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + dur);
  o.connect(e); e.connect(out(pan, v)); o.start(); o.stop(ac.currentTime + dur + 0.05);
}

// at(...) 으로 부른 소리의 뒤따르는 부분도 같은 자리에서 나도록 위치를 기억해 두었다가 재생
function later(ms, fn) { const p = sfxPos; setTimeout(() => { const o = sfxPos; sfxPos = p; try { fn(); } finally { sfxPos = o; } }, ms); }
// 흐르는 물 · 바람: 대역 노이즈 + 느린 흔들림 (dur 초)
function flow(dur, freq, vol, wob = .2, q = .7) {
  if (!ok()) return; const t = ac.currentTime;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.value = freq;
  const lfo = ac.createOscillator(); lfo.frequency.value = 2 + Math.random() * 4; const lg = ac.createGain(); lg.gain.value = freq * wob; lfo.connect(lg); lg.connect(f.frequency);
  const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + Math.min(.4, dur * .2)); e.gain.setValueAtTime(vol, t + dur * .7); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(e); e.connect(out(0, 1)); s.start(t, Math.random()); s.stop(t + dur + .1); lfo.start(t); lfo.stop(t + dur + .1);
}

/* ----- 구역별 환경음 ----- */
const AMB = {}, rainNodes = [];
let rainLv = -1;
// 비의 세기 (해가 지기 전에는 비가 오지 않는다)
export function setRainLevel(k) { if (!ok() || Math.abs(k - rainLv) < .01) return; rainLv = k; rainNodes.forEach(([g, v]) => g.gain.setTargetAtTime(v * k, ac.currentTime, .8)); }
function amb(name, nodes) { const g = ac.createGain(); g.gain.value = 0; nodes.forEach(n => n.connect(g)); g.connect(bus.amb); AMB[name] = g; }
// 자연스러운 1/f 핑크·브라운 노이즈 버퍼 (거친 백색소음이나 전자음 없이 실제 자연의 부드러운 밤바람과 나뭇잎 결을 재현)
function loopNaturalWind(freq, type = 'lowpass', q = 0.7) {
  const len = ac.sampleRate * 4, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029;
    b1 = 0.985 * b1 + w * 0.032;
    b2 = 0.950 * b2 + w * 0.048;
    last = (last + 0.02 * w) * 0.992;
    d[i] = (b0 + b1 + b2 + last * 0.6) * 0.35;
  }
  const fade = 2048;
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    d[i] = d[i] * k + d[len - fade + i] * (1 - k);
  }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = 3.9;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); s.start();
  return f;
}
function buildAmbience() {
  // 1) 자연스러운 깊은 가을 밤바람 (1/f 브라운·핑크 노이즈 + 느린 호흡의 이중 LFO)
  const windDeep = loopNaturalWind(240, 'lowpass', 0.65);
  const wl1 = ac.createOscillator(); wl1.frequency.value = 0.065; const wlg1 = ac.createGain(); wlg1.gain.value = 75; wl1.connect(wlg1); wlg1.connect(windDeep.frequency); wl1.start();
  const windG = ac.createGain(); windG.gain.value = 0.11; windDeep.connect(windG);
  // 2) 교정 가로수 나뭇잎이 바람에 부드럽게 사각거리는 자연 공기음 (고주파 삐 소리 100% 제거!)
  const leaves = loopNaturalWind(580, 'bandpass', 0.55);
  const wl2 = ac.createOscillator(); wl2.frequency.value = 0.11; const wlg2 = ac.createGain(); wlg2.gain.value = 120; wl2.connect(wlg2); wl2.connect(leaves.frequency); wl2.start();
  const leavesG = ac.createGain(); leavesG.gain.value = 0.035; leaves.connect(leavesG);
  // 3) 빗소리
  const rainHi = loopNaturalWind(2800, 'lowpass', 0.5), rainLo = loopNaturalWind(650, 'lowpass', 0.6);
  const rH = ac.createGain(); rH.gain.value = .05; rainHi.connect(rH); const rL = ac.createGain(); rL.gain.value = .04; rainLo.connect(rL); rainNodes.push([rH, .05], [rL, .04]);
  // 4) 2008 밤 도시의 먼 차량 흐름 (타이어 · 엔진이 섞인 대역 잡음, 아주 느린 부풂) — 저주파 드론이 아닌 200~600Hz 대역
  const traffic = loopNaturalWind(380, 'bandpass', 0.6);
  const tl = ac.createOscillator(); tl.frequency.value = 0.031; const tlg = ac.createGain(); tlg.gain.value = .006; tl.connect(tlg); tl.start();
  const trafficG = ac.createGain(); trafficG.gain.value = .012; tlg.connect(trafficG.gain); traffic.connect(trafficG);
  amb('out', [windG, leavesG, rH, rL, trafficG]);
  // 실내 복도: 룸톤 + 형광등 웅 (120Hz)
  const room = loopNoise(260, 'lowpass'); const roomG = ac.createGain(); roomG.gain.value = .05; room.connect(roomG);
  const rainIn = loopNoise(1400, 'lowpass'); const rainInG = ac.createGain(); rainInG.gain.value = .025; rainIn.connect(rainInG); rainNodes.push([rainInG, .025]);
  amb('in', [roomG, rainInG]);
  // 지하: 기계 웅웅 + 배관
  const pipe = loopNoise(700, 'bandpass', 6); const pipeG = ac.createGain(); pipeG.gain.value = .03; pipe.connect(pipeG);
  amb('b1', [pipeG]);
  // 넓은 공간(체육관·수영장): 공기 + 먼 울림
  const hall = loopNoise(180, 'lowpass'); const hallG = ac.createGain(); hallG.gain.value = .08; hall.connect(hallG);
  amb('hall', [hallG]);
}
let curAmb = '', dripT = 0;
const REVERB = { out: .08, in: .25, room: .18, b1: .45, hall: .7, roof: .06 };
export function setAmbience(name, dt = .016) {
  if (!ok()) return;
  const key = name === 'roof' ? 'out' : name === 'room' ? 'in' : name;
  if (curAmb !== name) {
    curAmb = name;
    Object.entries(AMB).forEach(([k, g]) => g.gain.setTargetAtTime(k === key ? (name === 'roof' ? 1.3 : 1) : 0, ac.currentTime, .8));
    if (!spaceKey) revSend.gain.setTargetAtTime(REVERB[name] ?? .2, ac.currentTime, .5);
  }
  // 무작위 물방울 (지하·수영장·실내)
  dripT -= dt;
  if (dripT <= 0) { dripT = 2 + Math.random() * 6; if (name === 'b1' || name === 'hall' || (name === 'in' && Math.random() < .4)) tone(1400 + Math.random() * 900, .1, 'sine', .05, Math.random() * 1.6 - .8, 1, 600); }
}

/* ----- 공간별 잔향 (합성 IR) ----- */
// sec: 길이 · decay: 감쇠 곡선 · damp: 고역 감쇠(0 밝음 ~ 1 어두움) · er: 초기 반사 [ms, 크기] · send: 잔향 보내기
const SPACES = {
  corridor: { sec: 3.0, decay: 2.3, damp: .55, er: [[9, .5], [23, .35], [41, .3], [70, .2]], send: .34 },
  classroom: { sec: 1.1, decay: 3.4, damp: .6, er: [[6, .45], [14, .3], [22, .2]], send: .2 },
  toilet: { sec: 1.6, decay: 2.6, damp: .15, er: [[4, .6], [9, .5], [15, .4], [21, .3]], send: .4 },
  stair: { sec: 2.6, decay: 2.0, damp: .4, er: [[7, .45], [19, .4], [33, .35], [52, .3]], send: .42 },
  hall: { sec: 3.6, decay: 2.1, damp: .5, er: [[18, .4], [44, .35], [80, .25]], send: .55 },
  basement: { sec: 2.4, decay: 2.4, damp: .7, er: [[8, .5], [20, .35]], send: .45 },
  outdoor: { sec: .5, decay: 5, damp: .8, er: [[60, .12]], send: .05 },
};
const irCache = {};
function makeSpaceIR(k) {
  if (irCache[k]) return irCache[k];
  const S = SPACES[k], sr = ac.sampleRate, len = Math.floor(sr * S.sec), b = ac.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len, a = 1 - S.damp * (.15 + .8 * t);   // 시간이 갈수록 고역이 먼저 사라진다
      lp += (Math.random() * 2 - 1 - lp) * Math.max(.04, a);
      d[i] = lp * Math.pow(1 - t, S.decay) * (i < 60 ? i / 60 : 1) * .9;
    }
    for (const [ms, g] of S.er) { const i = Math.floor(ms * (1 + c * .07) * sr / 1000); if (i < len) d[i] += g * (c ? -1 : 1); }
  }
  return (irCache[k] = b);
}
// 끊김 방지: 예전엔 공간이 바뀔 때마다(복도 → 교실 → 계단 …) 그 자리에서 IR 을 합성하고(3초 스테레오 = 26만 샘플 난수) 컨볼버에 넣어(FFT 분할)
//   한 프레임이 30~120ms 멎었다. 이제 공간마다 컨볼버를 하나씩 미리 만들어 두고(오디오 시작 뒤 한가할 때 하나씩) 전환은 게인 교차 페이드만 한다.
const revNodes = {};
function revNode(k) {
  let n = revNodes[k]; if (n) return n;
  const c = ac.createConvolver(); c.buffer = makeSpaceIR(k); const g = ac.createGain(); g.gain.value = 0; g.connect(c); c.connect(bus.sfx);
  return (revNodes[k] = { c, g, linked: false });
}
function prewarmSpaces() {
  const keys = Object.keys(SPACES); let i = 0;
  const idle = window.requestIdleCallback ? f => window.requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 300);
  const next = () => { while (i < keys.length && revNodes[keys[i]]) i++; if (i >= keys.length || !ac) return; try { revNode(keys[i++]); } catch (e) { return; } setTimeout(() => idle(next), 250); };
  setTimeout(() => idle(next), 600);
}
export function setSpace(k) {
  if (!ok() || !revSlots.length || !SPACES[k] || k === spaceKey) return;
  spaceKey = k; const t = ac.currentTime, cur = revNode(k);
  if (!cur.linked) { revSend.connect(cur.g); cur.linked = true; }
  revSlots[0].g.gain.setTargetAtTime(0, t, .25);   // 시작 때의 기본 잔향
  for (const key in revNodes) { const n = revNodes[key]; n.g.gain.setTargetAtTime(n === cur ? 1 : 0, t, .25);
    if (n !== cur && n.linked) { clearTimeout(n.offT); n.offT = setTimeout(() => { if (spaceKey !== key && n.linked) { try { revSend.disconnect(n.g); } catch (e) { /* ignore */ } n.linked = false; } }, 2500); } }   // 쉬는 컨볼버는 입력을 끊어 연산을 쉬게 한다
  revSend.gain.setTargetAtTime(SPACES[k].send, t, .4);
}
export const getSpace = () => spaceKey;

/* ----- 밤 환경 이벤트 (2008년 10월 밤): 먼 오토바이 · 개 짖음 · 방범창 바람 · 건물 삐걱 · 배관 틱 · 빗방울 · 형광등 안정기 ----- */
const NT = { bike: 20 + Math.random() * 30, dog: 12 + Math.random() * 20, grill: 15 + Math.random() * 20, creak: 10 + Math.random() * 15, tick: 6 + Math.random() * 10, pane: 1 };
let ballastG = null;
function farOut(pan, vol, cutoff = 1200) {   // 먼 소리: 저역통과 + 고정 팬 → 환경음 버스 (환경음 볼륨을 따른다), 조금은 공간 잔향으로
  const g = ac.createGain(); g.gain.value = vol; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; g.connect(f);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; f.connect(p); p.connect(bus.amb); } else f.connect(bus.amb);
  const s = ac.createGain(); s.gain.value = .35; f.connect(s); s.connect(revSend);
  setTimeout(() => { try { g.disconnect(); f.disconnect(); s.disconnect(); } catch (e) { /* ignore */ } }, 9000);
  return g;
}
function nOsc(type, f0, f1, t, dur, dst) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(dst); o.start(t); o.stop(t + dur + .05); return o; }
function nNoise(t, dur, freq, type, q, dst) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(dst); s.start(t, Math.random()); s.stop(t + dur + .05); return f; }
function env(t, a, h, r, v) { const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, t + a + h); e.gain.exponentialRampToValueAtTime(.0001, t + a + h + r); return e; }
const night = {
  motorbike(v = 1) {   // 큰길을 지나가는 배달 오토바이 (2행정 엔진, 지나가며 음이 내려감)
    const t = ac.currentTime, dur = 4 + Math.random() * 2, o = farOut(Math.random() < .5 ? -.7 : .7, .05 * v, 900);
    const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(1, t + dur * .45); e.gain.exponentialRampToValueAtTime(.0001, t + dur); e.connect(o);
    const f0 = 210 + Math.random() * 40, h = ac.createGain(); h.gain.value = .3; h.connect(e);
    nOsc('sawtooth', f0, f0 * .78, t, dur, e); nOsc('square', f0 * 2.02, f0 * 1.55, t, dur, h);
  },
  dog(v = 1) {   // 동네 먼 개 짖음 (2~4번)
    const t0 = ac.currentTime, n = 2 + (Math.random() * 3 | 0), f0 = 380 + Math.random() * 160, o = farOut(Math.random() * 1.6 - .8, .07 * v, 1600);
    for (let i = 0; i < n; i++) { const t = t0 + i * (.32 + Math.random() * .25), e = env(t, .015, .05, .12, 1); e.connect(o); nOsc('sawtooth', f0 * 1.3, f0 * .8, t, .2, e); nNoise(t, .18, f0 * 2, 'bandpass', 2, e); }
  },
  grill(v = 1) {   // 방범창 쇠창살 사이로 부는 바람 휘파람 (좁은 공명 대역 잡음이 천천히 오르내림)
    const t = ac.currentTime, dur = 2.5 + Math.random() * 3, f = 700 + Math.random() * 600, e = env(t, dur * .4, dur * .1, dur * .5, .05 * v); e.connect(farOut(Math.random() * 1.4 - .7, 1, 4000));
    const bp = nNoise(t, dur, f, 'bandpass', 18, e); bp.frequency.setValueAtTime(f, t); bp.frequency.linearRampToValueAtTime(f * (1.1 + Math.random() * .2), t + dur * .5); bp.frequency.linearRampToValueAtTime(f * .95, t + dur);
  },
  creak(v = 1) {   // 식어 가는 건물의 삐걱 · 툭 (창틀 · 문 · 슬래브)
    const t = ac.currentTime, o = farOut(Math.random() * 1.6 - .8, .06 * v, 2500);
    if (Math.random() < .5) { const d = .4 + Math.random() * .5, e = env(t, .05, d, .15, 1); e.connect(o); const bp = nNoise(t, d + .2, 500 + Math.random() * 400, 'bandpass', 12, e); bp.frequency.linearRampToValueAtTime(300 + Math.random() * 300, t + d); }
    else { const e = env(t, .003, .01, .09, 1.4); e.connect(o); nNoise(t, .12, 900, 'bandpass', 3, e); nOsc('sine', 260, 190, t, .1, e); }
  },
  tick(v = 1) {   // 라디에이터 · 배관이 식으며 내는 금속 틱 (2~5번 불규칙)
    const n = 2 + (Math.random() * 4 | 0), o = farOut(Math.random() * 1.6 - .8, .05 * v, 6000); let t = ac.currentTime;
    for (let i = 0; i < n; i++) { t += .12 + Math.random() * .5; const e = env(t, .001, .004, .05, 1); e.connect(o); nNoise(t, .06, 3200 + Math.random() * 800, 'bandpass', 8, e); nOsc('sine', 2100 + Math.random() * 300, 2000, t, .05, e); }
  },
  pane(v = 1) {   // 유리창에 듣는 빗방울
    const t = ac.currentTime, e = env(t, .001, .002, .03, .04 * v); e.connect(farOut(Math.random() * 1.6 - .8, 1, 7000)); nNoise(t, .04, 3000 + Math.random() * 2000, 'bandpass', 4, e);
  },
};
// ctx: { playing, out, indoor, lit(0~1, 가까운 켜진 형광등), power }
export function tickNight(dt, ctx = {}) {
  if (!ok()) return;
  if (!ballastG) {   // 자기식 안정기 웅 소리: 240Hz 대 (120Hz 기본음은 버스 고역통과가 지운다) — 켜진 관 바로 아래서만 아주 작게
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 240; f.Q.value = 4;
    ballastG = ac.createGain(); ballastG.gain.value = 0; o.connect(f); f.connect(ballastG); ballastG.connect(bus.amb); o.start();
  }
  const on = !!ctx.playing, hum = on && ctx.indoor && ctx.power !== false ? Math.max(0, Math.min(1, ctx.lit || 0)) * .006 : 0;
  if (Math.abs(ballastG.gain.value - hum) > 1e-4) ballastG.gain.setTargetAtTime(hum, ac.currentTime, .4);
  if (!on || ac.state !== 'running') return;   // 메뉴 · 인트로 · 창 열림에서는 울리지 않는다
  for (const k in NT) NT[k] -= dt;
  if (ctx.out) {
    if (NT.bike <= 0) { NT.bike = 40 + Math.random() * 60; night.motorbike(); }
    if (NT.dog <= 0) { NT.dog = 25 + Math.random() * 45; night.dog(); }
  } else if (ctx.indoor) {
    if (NT.bike <= 0) { NT.bike = 50 + Math.random() * 60; night.motorbike(.35); }   // 창 너머로 희미하게
    if (NT.dog <= 0) { NT.dog = 40 + Math.random() * 50; night.dog(.3); }
    if (NT.creak <= 0) { NT.creak = 14 + Math.random() * 30; night.creak(); }
    if (NT.tick <= 0) { NT.tick = 9 + Math.random() * 22; night.tick(); }
  }
  if (NT.grill <= 0) { NT.grill = 18 + Math.random() * 35; night.grill(ctx.out ? .7 : 1); }
  if (rainLv > .05 && ctx.indoor && NT.pane <= 0) { NT.pane = (.05 + Math.random() * .3) / rainLv; night.pane(rainLv); }
}

/* ----- 숨소리 (지침·은신·공포) ----- */
let breathG, breathPh = 0;
function buildBreath() { const f = loopNoise(1100, 'bandpass', 1.4); breathG = ac.createGain(); breathG.gain.value = 0; f.connect(breathG); breathG.connect(bus.sfx); }
export function setBreath(level, rate, dt) {
  if (!ok() || !breathG) return;
  breathPh += dt * rate; const cyc = (Math.sin(breathPh * 6.283) * .5 + .5); const env = Math.pow(cyc, 2.2);
  breathG.gain.setTargetAtTime(level * env * .09, ac.currentTime, .03);
}

/* ----- 유령 허밍 (위치 음향) ----- */
let gvPan, gvG, gvNotes = [], gvT = 0;
function buildGhostVoice() {
  gvPan = panner({ x: 0, y: -100, z: 0 }); gvPan.refDistance = 2; gvG = ac.createGain(); gvG.gain.value = 0; gvG.connect(gvPan); gvPan.connect(bus.sfx);
  const v1 = ac.createOscillator(); v1.type = 'sine'; const v2 = ac.createOscillator(); v2.type = 'triangle';
  const vib = ac.createOscillator(); vib.frequency.value = 5.2; const vibG = ac.createGain(); vibG.gain.value = 6; vib.connect(vibG); vibG.connect(v1.frequency); vibG.connect(v2.frequency); vib.start();
  // 사람의 콧노래처럼 들리도록 모음 '우' 의 포먼트 두 개(약 320 · 800Hz)로 거른다
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 2.2;
  const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 800; f2.Q.value = 3;
  const vg = ac.createGain(); vg.gain.value = .9; v1.connect(f); v2.connect(f); v1.connect(f2); v2.connect(f2); f.connect(vg); const vg2 = ac.createGain(); vg2.gain.value = .4; f2.connect(vg2); vg2.connect(gvG); vg.connect(gvG); v1.start(); v2.start();
  gvNotes = [v1, v2];
  const wh = loopNoise(2600, 'bandpass', 2); const whG = ac.createGain(); whG.gain.value = .35; wh.connect(whG); whG.connect(gvG);
}
const MELODY = [392, 349, 311, 349, 392, 392, 392, 0, 349, 349, 349, 0, 392, 466, 466];   // "다시, 여기서" 동요풍 단조 선율
export function setGhostVoice(pos, level, chase, dt) {
  if (!ok() || !gvG) return;
  if (pos) { if (gvPan.positionX) { gvPan.positionX.setTargetAtTime(pos.x, ac.currentTime, .05); gvPan.positionY.setTargetAtTime(pos.y, ac.currentTime, .05); gvPan.positionZ.setTargetAtTime(pos.z, ac.currentTime, .05); } else gvPan.setPosition(pos.x, pos.y, pos.z); }
  gvT += dt * (chase ? 3.2 : 1.6);
  const n = MELODY[Math.floor(gvT) % MELODY.length] * (chase ? 1.06 : 1);
  if (n) gvNotes.forEach((o, i) => o.frequency.setTargetAtTime(n * (i ? 1.002 : 1) * (chase ? 1 + Math.sin(gvT * 9) * .03 : 1), ac.currentTime, .06));
  gvG.gain.setTargetAtTime(pos && n ? level * (chase ? .16 : .1) : 0, ac.currentTime, .12);
}

/* ----- 비상 발전기 웅웅거림 (디젤 엔진의 낮은 고동 + 50Hz 험) ----- */
// 손전등 집중 조사: 코일 과부하처럼 높아지는 고주파 윙 소리 (level 0~1)
let coilG = null, coilO = null, coilLv = 0;
export function setCoil(level) { /* 고주파 삐 소리(코일 발진음) 완전 제거 */ }
// 달리는 승강기: 기계실 모터 · 레일 구르는 소리가 속도를 따라간다. v 속도(0~1) · inside 칸 안인가. 서면 스르르 멎고 노드를 거둔다
let LH = null;
export function liftHum(v, x = 0, y = 0, z = 0, inside = false) {
  if (!(v > .01)) { if (LH) { LH.g.gain.setTargetAtTime(0, ac.currentTime, .12); LH.off ||= ac.currentTime; if (ac.currentTime - LH.off > .8) { LH.n.forEach(o => { try { o.stop(); } catch (e) { /* 이미 멎음 */ } }); LH.g.disconnect(); LH.p.disconnect(); LH = null; } } return; }
  if (!ok()) return; const t = ac.currentTime;
  if (!LH) { const g = ac.createGain(), p = panner({ x, y, z }), n = []; g.gain.value = 0; g.connect(p); p.connect(bus.sfx); const osc = (type, k) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; e.gain.value = k; o.connect(e); e.connect(g); o.start(); n.push(o); return o; };
    const a = osc('triangle', .034), b = osc('sine', .013), s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; e.gain.value = .32; s.connect(f); f.connect(e); e.connect(g); s.start(); n.push(s); LH = { g, p, n, a, b, f, off: 0 }; }
  LH.off = 0; const K = LH.p; if (K.positionX) { K.positionX.setTargetAtTime(x, t, .05); K.positionY.setTargetAtTime(y, t, .05); K.positionZ.setTargetAtTime(z, t, .05); } else K.setPosition(x, y, z);
  LH.a.frequency.setTargetAtTime(150 + 78 * v, t, .06); LH.b.frequency.setTargetAtTime(300 + 156 * v, t, .06); LH.f.frequency.setTargetAtTime((inside ? 420 : 300) + 380 * v, t, .08);   /* 효과음 줄기는 180Hz 아래를 깎는다(웅웅거리는 저음 제거) → 그 위에서 들리는 모터 소리로 */  LH.g.gain.setTargetAtTime((inside ? .62 : .34) * (.25 + .75 * v), t, .10);
}

export function setGenHum(v, dt) { /* 저주파 엔진 험 제거. 발전기 미션 API는 유지. */ }

/* ----- 음악 (메뉴 테마 · 추격) ----- */
let musG = {}, musMode = '', mbT = 0, mbI = 0, chaseT = 0;
// 게임 BGM 「서린고의 그림자」 (music/bgm_shadow.mp3): 스트리밍 재생, 대사 · 추격 때 자동으로 줄어든다
let bgmEl = null, bgmG = null, duckG = null, bgmOk = false, bgmWant = 0;
function buildTrack() {
  duckG = ac.createGain(); duckG.connect(bus.music);
  try {
    bgmEl = new Audio('music/bgm_shadow.mp3'); bgmEl.loop = true; bgmEl.preload = 'none';   // 재생할 때 스트리밍(Range) — 시작 화면에서 2.8MB 를 통째로 받지 않는다
    bgmEl.addEventListener('playing', () => { bgmOk = true; }); bgmEl.addEventListener('error', () => { bgmOk = false; });
    const src = ac.createMediaElementSource(bgmEl); bgmG = ac.createGain(); bgmG.gain.value = 0; src.connect(bgmG); bgmG.connect(duckG);
  } catch (e) { bgmEl = null; }
}
let voiceDuck = false;   // 대사 중: 음악 40% · 통화 중(callLine): 22% 로 더 깊게
export function duckMusic(on) { voiceDuck = !!on; if (duckG) { const k = callOn ? .22 : on ? .4 : 1; duckG.gain.setTargetAtTime(k, ac.currentTime, k < 1 ? .15 : .8); } }

/* ----- 2008 휴대폰 · 전화 소리 — 모두 합성 (녹음 파일 없음) ----- */
// 폴더폰 작은 스피커: 저음 · 고음을 깎고 2.5kHz 부근을 살린다 (벨 · 문자 알림)
function phoneSpk(v) { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 520; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2500; pk.Q.value = 1; pk.gain.value = 4; hp.connect(lp); lp.connect(pk); pk.connect(out(0, v)); return hp; }
// 수화기(귀에 댄 소리): 전화망 대역 300~3400Hz
function earpiece(v) { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; hp.connect(lp); lp.connect(out(0, v)); return hp; }
// 40화음 벨소리 한 음: 사각파 + 한 옥타브 위 삼각파, 짧게 붙었다 떨어진다
function chip(f, t, dur, vol, dst) {
  [[f, 'square', vol], [f * 2, 'triangle', vol * .35]].forEach(([fr, type, a]) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = fr;
    const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(a, t + .006); e.gain.setValueAtTime(a, t + dur * .55); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(e); e.connect(dst); o.start(t); o.stop(t + dur + .02); });
}
// 진동 모터: 책상 · 주머니에서 떨리는 거친 웅웅 (sfx 버스의 180Hz 고역 통과를 지나 배음만 남는다)
function buzz(t, dur, vol) {
  const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(172, t); o.frequency.linearRampToValueAtTime(164, t + dur);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
  const am = ac.createOscillator(); am.frequency.value = 31; const ag = ac.createGain(); ag.gain.value = .35;
  const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + .03); e.gain.setValueAtTime(vol, t + dur - .05); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
  am.connect(ag); ag.connect(e.gain); o.connect(lp); lp.connect(e); e.connect(out(0, 1)); o.start(t); o.stop(t + dur + .02); am.start(t); am.stop(t + dur + .02);
}
// 두 주파수 신호음(연결음 · 통화 중 신호): on 초 울림, off 초 쉼, n 번
function pstn(f1, f2, on, off, n, vol) {
  if (!ok()) return; const t0 = ac.currentTime + .02, dst = earpiece(1);
  for (let i = 0; i < n; i++) { const t = t0 + i * (on + off); [f1, f2].forEach(f => { const o = ac.createOscillator(); o.frequency.value = f; const e = ac.createGain();
    e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + .015); e.gain.setValueAtTime(vol, t + on - .02); e.gain.exponentialRampToValueAtTime(.0001, t + on); o.connect(e); e.connect(dst); o.start(t); o.stop(t + on + .02); }); }
}
// 통화선: 상대 목소리를 전화망 대역으로 깎고(playVoice 'phone'), 아주 옅은 회선 잡음이 느리게 출렁인다
let callOn = false, lineNodes = null, lineWatch = 0, lineVoiceAt = 0;
export const isCallLine = () => callOn;
export function callLine(on) {
  on = !!on; if (on === callOn) return; callOn = on; clearInterval(lineWatch);
  if (ok()) {
    const t = ac.currentTime;
    if (on && noiseBuf) {
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = .55;
      const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.0055, t + .3);
      const lfo = ac.createOscillator(); lfo.frequency.value = .21; const lg = ac.createGain(); lg.gain.value = .0018; lfo.connect(lg); lg.connect(g.gain);
      s.connect(bp); bp.connect(g); g.connect(bus.voice); s.start(t, Math.random()); lfo.start(t); lineNodes = { s, lfo, g };
    } else if (!on && lineNodes) {
      const { s, lfo, g } = lineNodes; lineNodes = null; if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t); g.gain.setTargetAtTime(.0001, t, .04);
      try { s.stop(t + .3); lfo.stop(t + .3); } catch (e) { /* ignore */ }
    }
  }
  // 안전장치: 통화가 끝났다는 신호를 놓쳐도(장면 전환 · 새 게임) 대사 없이 45초가 지나면 선을 닫는다
  if (on) { lineVoiceAt = Date.now(); lineWatch = setInterval(() => { if (curVoice) lineVoiceAt = Date.now(); else if (Date.now() - lineVoiceAt > 45000) { phPrev = 0; callLine(false); } }, 3000); }
  duckMusic(voiceDuck);
}
// 전화 상태 동기화: ring(벨이 울리는 중) · talk(통화 중: true · 'dial' = 거는 중, 신호음은 부른 쪽이 낸다) · byMe(내가 끊었다)
//   걸려 온 전화를 받으면 딸깍 → 통화선 · 거는 전화(대기 → 통화)는 연결음 한 번 → 딸깍 → 통화선 (돌려주는 값: 상대 목소리를 기다릴 ms)
//   상대가 끊으면 '뚜— 뚜—', 내가 끊으면 폴더 닫는 딸깍
let phPrev = 0;   // 0 대기 · 1 벨 · 2 통화 · 3 거는 중
export function phoneSync(ring, talk, byMe = false) {
  const st = talk === 'dial' ? 3 : talk ? 2 : ring ? 1 : 0, was = phPrev; if (st === was) return 0; phPrev = st;
  if (st === 2) {
    if (was === 0) { sfx.ringback(1); setTimeout(() => { if (phPrev === 2) { sfx.pickupClick(); callLine(true); } }, 1350); return 1500; }
    sfx.pickupClick(); callLine(true); return 0;
  }
  if (was === 2) { callLine(false); if (byMe) sfx.hangClick(); else { sfx.hangClick(.5); setTimeout(() => sfx.busy(2), 260); } }
  return 0;
}

function buildMusic() {
  buildTrack();
  musG.menu = ac.createGain(); musG.menu.gain.value = 0; musG.menu.connect(bus.music);
  musG.chase = ac.createGain(); musG.chase.gain.value = 0; musG.chase.connect(bus.music);
  // 추격: 불협 현악 드론
}
const BOX = [659, 587, 523, 587, 659, 659, 659, 0, 587, 587, 587, 0, 659, 784, 784, 0];
function musicTone(f, dur, vol, type, g) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; const e = ac.createGain(); e.gain.setValueAtTime(vol, ac.currentTime); e.gain.exponentialRampToValueAtTime(.0005, ac.currentTime + dur); o.connect(e); e.connect(g); e.connect(revSend); o.start(); o.stop(ac.currentTime + dur + .05); }
// 타이틀 BGM: Am – F – C – E 진행의 느린 피아노 아르페지오 + 현악 패드 + 낮은 드론 + 음이 살짝 나간 오르골(학교종) 선율
const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 196, 261.6], [164.8, 207.7, 246.9]];
const BELL = [784, 784, 880, 880, 784, 784, 659, 0, 784, 784, 659, 659, 587, 0, 0, 0];
let bgmT = 0, bgmStep = 0, padNodes = null;
function piano(f, vol, dur = 3.2) {
  const t = ac.currentTime;
  [[1, 'triangle', 1], [2.001, 'sine', .35], [3.003, 'sine', .12]].forEach(([k, type, a]) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f * k;
    const e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * a, t + .008); e.gain.exponentialRampToValueAtTime(.0004, t + dur / k);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; o.connect(lp); lp.connect(e); e.connect(musG.menu); e.connect(revSend); o.start(t); o.stop(t + dur + .1);
  });
}
function setPad(ch) { /* 지속 저음 패드 제거 */ }
function menuBGM(dt) {
  bgmT -= dt; if (bgmT > 0) return; bgmT = .6;
  const bar = (bgmStep / 8 | 0) % 4, ch = CHORDS[bar], i = bgmStep % 8;
  if (i === 0) { setPad(ch); }
  const arp = [0, 1, 2, 1, 0, 2, 1, 2][i]; piano(ch[arp] * (i > 3 ? 2 : 1), .045 + (i === 0 ? .02 : 0));
  const b = BELL[bgmStep % BELL.length]; if (b && bgmStep % 2 === 0 && (bgmStep / 16 | 0) % 2 === 1) { const d = 1 + (Math.random() - .5) * .01; musicTone(b * d, 2.2, .03, 'sine', musG.menu); musicTone(b * 2.004 * d, 1.1, .01, 'sine', musG.menu); }
  if (bgmStep % 32 === 31) { const t = ac.currentTime; const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3000, t + 2.2); const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.05, t + 2.2); e.gain.linearRampToValueAtTime(0, t + 2.3); n.connect(f); f.connect(e); e.connect(musG.menu); n.start(t); n.stop(t + 2.4); }
  bgmStep++;
}
// mode: menu | chase | none · game: 게임 중 BGM 크기(0 이면 끔)
export function setMusic(mode, dt, game = 0) {
  if (!ok() || !musG.menu) return;
  const want = mode === 'menu' ? 1 : mode === 'chase' ? 0 : game;
  if (bgmEl && (Math.abs(want - bgmWant) > .04 || (want === 0) !== (bgmWant === 0))) { bgmWant = want; if (bgmG.gain.cancelAndHoldAtTime) bgmG.gain.cancelAndHoldAtTime(ac.currentTime); bgmG.gain.setTargetAtTime(want * .9, ac.currentTime, want > .5 ? .5 : 1.2); if (want > 0 && bgmEl.paused) bgmEl.play().catch(() => {}); }
  const synth = mode === 'menu' && !bgmOk;   // 음악 파일을 못 읽으면 합성 테마로 대신한다
  if (mode + synth !== musMode) { musMode = mode + synth; musG.menu.gain.setTargetAtTime(synth ? 1 : 0, ac.currentTime, .6); musG.chase.gain.setTargetAtTime(mode === 'chase' ? 1 : 0, ac.currentTime, mode === 'chase' ? .15 : 1.2); }
  if (synth) menuBGM(dt);
  if (mode === 'chase') { chaseT -= dt; if (chaseT <= 0) { chaseT = .42; musicTone(52, .25, .25, 'sine', musG.chase); setTimeout(() => ok() && musicTone(48, .2, .16, 'sine', musG.chase), 210); } }
}

/* ----- 음성 (더빙 파일 재생) ----- */
const vcache = new Map();
export async function loadVoice(url) {
  if (!ac) initAudio();
  if (!ok()) return null;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  if (vcache.has(url)) return vcache.get(url);
  const p = fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => ac.decodeAudioData(b)).catch(err => { vcache.delete(url); return null; });
  vcache.set(url, p); return p;
}
// Samples use the effects bus, never the single dialogue source.
const schoolSamples = new Map(), schoolCueTimes = new Map();
function schoolCue(name, volume = .5, rate = 1) {
  if (!ok()) return false;
  const buffer = schoolSamples.get(name); if (!buffer) return false;
  const last = schoolCueTimes.get(name) ?? -Infinity;
  if (ac.currentTime - last < .5) return true;
  schoolCueTimes.set(name, ac.currentTime);
  const source = ac.createBufferSource(); source.buffer = buffer; source.playbackRate.value = rate;
  const gain = out(0, volume); source.connect(gain); source.start();
  source.addEventListener('ended', () => { source.disconnect(); gain.disconnect(); });
  return true;
}
// 녹음 효과음 재생: 같은 소리가 겹쳐도 되며(발소리) 길이를 잘라 쓸 수 있다 · 재생 속도를 살짝 흔들어 매번 다르게
// 밤바람: 예전 녹음 반복(sfx-wind, 출처 미상이라 뺐다) 대신 buildAmbience 의 합성 바람(windG · 바깥 배경)만 쓴다
function sample(name, volume = .5, rate = 1, maxDur = 0, pan = 0) {
  if (!ok()) return false; const buffer = schoolSamples.get(name); if (!buffer) return false;
  const src = ac.createBufferSource(); src.buffer = buffer; src.playbackRate.value = rate; const gain = out(pan, volume); src.connect(gain);
  if (maxDur > 0) { src.start(0, 0, maxDur); gain.gain.setTargetAtTime(0, ac.currentTime + maxDur * .7, maxDur * .1); } else src.start();
  src.addEventListener('ended', () => { src.disconnect(); gain.disconnect(); }); return true;
}
let curVoice = null, voiceRequest = 0;
export const isVoicePlaying = () => !!curVoice;
export async function playVoice(url, fx = 'none', emo = null) {
  if (!ac) initAudio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  const request = ++voiceRequest;
  const buf = await loadVoice(url); if (request !== voiceRequest || !buf || !ok()) return null;
  if (curVoice) { try { curVoice.stop(); } catch (e) { /* ignore */ } }
  const s = ac.createBufferSource(); s.buffer = buf;
  // 감정 및 캐릭터 성우 고유 음색(voiceRate · detune 센트 피치 · 성도 포먼트 공명 EQ) 적용
  const baseRate = emo && emo.voiceRate ? emo.voiceRate : (emo ? Math.max(.85, Math.min(1.15, (emo.rate + emo.pitch) / 2)) : 1);
  const rate = Math.max(.78, Math.min(1.22, baseRate));
  s.playbackRate.value = rate;
  if (emo && emo.detune && s.detune) s.detune.value = emo.detune;
  let node = s;
  if (emo && emo.formantHz) {
    const eq = ac.createBiquadFilter();
    eq.type = emo.formantType || 'peaking';
    eq.frequency.value = emo.formantHz;
    eq.Q.value = emo.formantQ || 1.1;
    eq.gain.value = emo.formantGain ?? 4.5;
    node.connect(eq);
    node = eq;
  }
  if (emo && (emo.trem || emo.airy)) {
    const tg = ac.createGain(); tg.gain.value = 1; s.connect(tg); node = tg;
    if (emo.trem) { const lfo = ac.createOscillator(); lfo.frequency.value = emo.trem; const lg = ac.createGain(); lg.gain.value = .14; lfo.connect(lg); lg.connect(tg.gain); lfo.start(); lfo.stop(ac.currentTime + buf.duration / rate + .2); }
    if (emo.airy) { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; tg.connect(hp); node = hp; }
  }
  if (fx === 'phone' && callOn) {   // 통화 중: 2008 휴대폰 음성 대역(약 300~3400Hz) · 가운데를 살짝 올려 또렷하게 · 깎인 만큼 크기 보정
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 310; hp.Q.value = .8;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500; lp.Q.value = .8;
    const mid = ac.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1700; mid.Q.value = .8; mid.gain.value = 3;
    const mk = ac.createGain(); mk.gain.value = 1.25;
    node.connect(hp); hp.connect(lp); lp.connect(mid); mid.connect(mk); node = mk;
  } else if (fx === 'phone') {
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9200;
    const presence = ac.createBiquadFilter(); presence.type = 'peaking'; presence.frequency.value = 2800; presence.Q.value = 0.9; presence.gain.value = 1.6;
    node.connect(hp); hp.connect(lp); lp.connect(presence); node = presence;
  } else if (fx === 'radio' || fx === 'tape' || fx === 'pa') {
    // 성우의 숨결·떨림·감정 연기가 먹먹해지지 않도록 광대역(95Hz~11500Hz)과 따뜻한 중저음(220Hz)·명료도(3100Hz)를 살리고 백색소음을 최소화!
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = fx === 'pa' ? 220 : 95;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = fx === 'pa' ? 6800 : 11500;
    const warmth = ac.createBiquadFilter(); warmth.type = 'peaking'; warmth.frequency.value = 220; warmth.Q.value = 0.85; warmth.gain.value = 1.8;
    const clarity = ac.createBiquadFilter(); clarity.type = 'peaking'; clarity.frequency.value = 3100; clarity.Q.value = 0.9; clarity.gain.value = 1.5;
    node.connect(hp); hp.connect(lp); lp.connect(warmth); warmth.connect(clarity); node = clarity;
    if (fx === 'pa') {
      const source = ac.createBufferSource(); source.buffer = noiseBuf; source.loop = true;
      const n = ac.createBiquadFilter(); n.type = 'bandpass'; n.frequency.value = 2400; n.Q.value = .8; source.connect(n); source.start();
      const ng = ac.createGain(); ng.gain.value = .006; n.connect(ng); ng.connect(bus.voice);
      s.addEventListener('ended', () => { source.stop(); source.disconnect(); n.disconnect(); ng.disconnect(); });
    }
  }
  const g = ac.createGain(); g.gain.value = (fx === 'whisper' ? .82 : 1.08) * (emo && emo.gain || 1);
  const sp0 = fx === 'spatial' && voiceSpot ? voiceSpot() : null;
  if (sp0) {   // 민아 목소리: 3D 위치(거리 감쇠 · HRTF) + 벽/문 가림(저역 통과) + 방 크기 잔향 — 무전(phone)은 2D 그대로
    const pn = panner(sp0); pn.refDistance = 2; pn.rolloffFactor = 1.1; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = occCut(sp0.occ || 0);
    node.connect(g); g.connect(pn); pn.connect(lp); lp.connect(bus.voice);
    const sg = ac.createGain(); sg.gain.value = sp0.rev ?? .05; lp.connect(sg); sg.connect(revSend);
    const iv = setInterval(() => { const q = voiceSpot && voiceSpot(); if (!q) return; const t = ac.currentTime + .1;
      if (pn.positionX) { pn.positionX.linearRampToValueAtTime(q.x, t); pn.positionY.linearRampToValueAtTime(q.y, t); pn.positionZ.linearRampToValueAtTime(q.z, t); } else pn.setPosition(q.x, q.y, q.z);
      lp.frequency.setTargetAtTime(occCut(q.occ || 0), ac.currentTime, .08); sg.gain.setTargetAtTime(q.rev ?? .05, ac.currentTime, .2); }, 120);
    s.addEventListener('ended', () => clearInterval(iv), { once: true });
  } else { node.connect(g); g.connect(bus.voice); }
  const sendG = ac.createGain(); sendG.gain.value = fx === 'pa' ? .35 : sp0 ? 0 : .03;
  g.connect(sendG); sendG.connect(revSend);
  const finished = new Promise(resolve => s.addEventListener('ended', resolve, { once: true }));
  s.start(); curVoice = s; duckMusic(true); s.addEventListener('ended', () => { if (curVoice === s) { curVoice = null; duckMusic(false); } });
  return { duration: buf.duration / rate, finished, stop: () => { try { s.stop(); } catch (e) { /* ignore */ } } };
}
export function stopVoice() { ++voiceRequest; if (curVoice) { try { curVoice.stop(); } catch (e) { /* ignore */ } curVoice = null; } duckMusic(false); }

export function setProximity(v, t) {
  if (!ok() || !proxGain) return;
  proxGain.gain.setTargetAtTime(v * 0.18, ac.currentTime, 0.2);
  proxFilter.frequency.setTargetAtTime(500 + 900 * (0.5 + 0.5 * Math.sin(t * 1.3)), ac.currentTime, 0.2);
}

// 표면별 발소리 바탕: smp [녹음, 재생 속도, 크기] · hard: 합성 대체음 높이 · soft: 무른 바닥(착지 충격이 작다)
const STEP_SURF = {
  tile: { smp: ['sfx-step-tile', 1, 1], hard: 1 }, kitchen: { smp: ['sfx-step-tile', 1.04, .95], hard: 1 }, ceramic: { smp: ['sfx-step-tile', 1.12, .95], hard: 1.1 },
  terrazzo: { smp: ['sfx-step-tile', .9, 1.05], hard: .9 }, stairs: { smp: ['sfx-step-tile', .82, 1.15], hard: .85 }, pvc: { smp: ['sfx-step-tile', .78, .55], hard: .7 },
  concrete: { smp: ['sfx-step-tile', .72, .9], hard: .75 }, roofpaint: { smp: ['sfx-step-tile', .84, .7], hard: .8 }, stone: { smp: ['sfx-step-tile', .95, .95], hard: .95 },
  paver: { smp: ['sfx-step-tile', .88, .75], hard: .85 }, asphalt: { smp: ['sfx-step-tile', .7, .6], hard: .7 },
  wood: { smp: ['sfx-step-wood', 1, 1] }, sportwood: { smp: ['sfx-step-wood', 1.15, .9] }, stage: { smp: ['sfx-step-wood', .8, 1.1] },
  metal: { smp: ['sfx-step-metal', 1, 1] }, grate: { smp: ['sfx-step-metal', .85, .9] },
  wet: { smp: ['sfx-step-tile', 1.05, .85], hard: 1 }, puddle: { soft: true },
  carpet: { soft: true }, rubber: { soft: true }, dirt: { soft: true }, track: { soft: true }, gravel: { soft: true }, grass: { soft: true }, leaves: { soft: true },
};
export const STEP_SURFACES = Object.keys(STEP_SURF);
function laterAt(s, fn) { const p = sfxPos; setTimeout(() => { sfxPos = p; try { fn(); } finally { sfxPos = null; } }, s * 1000); } export const sfx = {
  // 발소리: 표면(surf) × 걸음새(mode: walk · run · crouch · land)마다 다른 층(녹음 샘플 + 합성)을 섞는다. 고른 변형은 sfx.lastStep 에 남는다 (점검용)
  //   run 은 예전처럼 true/false 로도 받는다. crouch 는 작고 고음이 깎인 소리, land 는 무겁고 길다.
  step(run = false, v = 1, surf = 'tile', mode) {
    const md = mode || (run ? 'run' : 'walk'), k = md === 'run' ? 1.45 : md === 'land' ? 1.7 : md === 'crouch' ? .45 : 1, j = 1 + (Math.random() - .5) * .14;
    const lo = md === 'crouch' ? .6 : 1;   // 웅크리면 높은 성분을 낮춘다
    const S = STEP_SURF[surf] ? surf : 'tile', D = STEP_SURF[S], L = [];
    const smp = (n, vol, rate, dur = .5) => { if (sample(n, vol * k * v, rate * j * (md === 'run' ? 1.08 : md === 'land' ? .9 : 1), dur)) { L.push(n.replace('sfx-step-', '').replace('sfx-', '')); return true; } return false; };
    const nb = (dur, f, type, vol) => { noiseBurst(dur, f * j * (type === 'lowpass' ? 1 : lo), type, vol * k, 0, v); };
    const tn = (f, dur, type, vol, slide) => tone(f * j, dur, type, vol * k, 0, v, slide ? slide * j : null);
    const syn = n => L.push(n);
    // 1) 바탕: 녹음 샘플이 있는 단단한 바닥은 샘플(피치 · 크기로 성격), 없거나 못 읽으면 합성
    let base = D.smp ? smp(D.smp[0], .32 * D.smp[2], D.smp[1]) : false;
    if (!base) {
      if (D.hard) { nb(.035, 2750 * D.hard, 'bandpass', .26); nb(.075, 580 * D.hard, 'lowpass', .24); laterAt(.03, () => nb(.04, 1850 * D.hard, 'bandpass', .12)); syn('hard'); }
      else if (S === 'wood' || S === 'sportwood' || S === 'stage') { nb(.045, 1900, 'bandpass', .22); nb(.095, 380, 'lowpass', .34); tn(185, .085, 'triangle', .12, 128); syn('wood'); }
      else if (S === 'metal' || S === 'grate') { nb(.05, 2200, 'bandpass', .28); tn(310, .14, 'triangle', .07, 260); tn(690, .09, 'sine', .04, 640); syn('metal'); }
    }
    // 2) 표면 고유의 층
    switch (S) {
      case 'pvc': nb(.05, 1200, 'bandpass', .07); syn('pvc-soft'); break;
      case 'stairs': tn(150, .09, 'sine', .08, 110); syn('stair-thud'); break;
      case 'terrazzo': tn(140, .08, 'sine', .05, 105); syn('stone-thud'); break;
      case 'concrete': nb(.06, 3600, 'highpass', .06); tn(120, .07, 'sine', .05, 90); syn('grit'); break;
      case 'roofpaint': nb(.03, 2100, 'bandpass', .07); laterAt(.05, () => nb(.03, 3200, 'bandpass', .03)); syn('tacky'); break;   // 방수 도막: 살짝 끈적하게 떨어지는 소리
      case 'kitchen': if (Math.random() < .3) { laterAt(.04, () => tn(1500, .06, 'sine', .018, 1900)); syn('squeak'); } break;
      case 'sportwood': tn(210, .07, 'triangle', .06, 160); if (md === 'run' ? Math.random() < .35 : Math.random() < .12) { laterAt(.05, () => tn(1700, .09, 'sine', .028, 2500)); syn('sneaker-squeak'); } break;
      case 'stage': tn(92, .22, 'sine', .14, 70); tn(184, .12, 'triangle', .05, 150); syn('hollow-boom'); break;   // 속 빈 무대 · 단상: 낮게 울린다
      case 'wood': if (md === 'run' && Math.random() < .28) { laterAt(.04, () => tn(540, .07, 'sine', .035, 480)); syn('creak'); } break;
      case 'carpet': nb(.09, 420, 'lowpass', .2); nb(.06, 900, 'bandpass', .05); syn('muffled'); break;
      case 'rubber': nb(.08, 300, 'lowpass', .26); tn(95, .06, 'sine', .06, 80); syn('rubber-thud'); break;
      case 'metal': tn(420, .18, 'triangle', .035, 400); syn('clang'); break;
      case 'grate': tn(430, .22, 'triangle', .06, 415); laterAt(.06, () => { nb(.04, 3000, 'bandpass', .07); tn(860, .1, 'sine', .02, 850); }); syn('grate-rattle'); break;
      case 'wet': nb(.09, 1350, 'bandpass', .2); laterAt(.025, () => nb(.11, 2800, 'bandpass', .14)); smp('sfx-splash', .07, 1.7, .22); syn('wet-slap'); break;
      case 'puddle': if (!smp('sfx-splash', .2, 1.25, .45)) nb(.18, 1600, 'bandpass', .3); laterAt(.03, () => nb(.14, 2600, 'bandpass', .18)); syn('splash'); break;
      case 'dirt': nb(.14, 1650, 'bandpass', .26); nb(.08, 3400, 'highpass', .12); laterAt(.035, () => nb(.09, 920, 'bandpass', .16)); syn('dirt-crunch'); break;
      case 'track': nb(.11, 2100, 'bandpass', .22); nb(.06, 4200, 'highpass', .1); laterAt(.03, () => nb(.07, 1300, 'bandpass', .12)); syn('masato-crunch'); break;
      case 'gravel': for (let i = 0; i < 4; i++) laterAt(i * .022 + Math.random() * .01, () => nb(.035, 2600 + Math.random() * 2400, 'bandpass', .16)); nb(.08, 700, 'lowpass', .14); syn('gravel-crunch'); break;
      case 'grass': nb(.2, 2600, 'bandpass', .09); nb(.1, 260, 'lowpass', .2); syn('grass-swish'); break;
      case 'leaves': nb(.1, 260, 'lowpass', .18); for (let i = 0; i < 5; i++) laterAt(i * .018 + Math.random() * .012, () => nb(.03, 3500 + Math.random() * 3000, 'highpass', .1)); syn('leaf-crunch'); break;
      case 'paver': nb(.04, 3800, 'highpass', .05); syn('paver-grit'); break;
      case 'asphalt': nb(.05, 3200, 'highpass', .07); nb(.06, 500, 'lowpass', .1); syn('asphalt-scuff'); break;
      case 'stone': tn(160, .06, 'sine', .05, 120); syn('stone'); break;
    }
    // 3) 걸음새: 달리기는 미끄러지는 끌림, 착지는 낮은 충격, 웅크리기는 천 스침만
    if (md === 'land') { tn(70, .16, 'sine', .16 * (D.soft ? .6 : 1), 45); syn('land-thump'); if (D.soft) nb(.16, 1500, 'bandpass', .14); }
    else if (md === 'run' && Math.random() < .25 && !D.soft) { laterAt(.06, () => nb(.05, 2400, 'bandpass', .05)); syn('scuff'); }
    else if (md === 'crouch' && Math.random() < .5) { nb(.07, 1800, 'bandpass', .03 / k); syn('cloth'); }
    if (Math.random() < .06) noiseBurst(.10, 3400 * lo, 'highpass', .07, 0, v);
    sfx.lastStep = { surf: S, mode: md, variant: S + '/' + md + '/' + L.join('+') };
    return sfx.lastStep;
  },
  ghostStep(dist, pan) { const vv = Math.max(0, 1 - dist / 22); if (vv > .02 && sample('sfx-ghost-step', .7 * vv, .9 + Math.random() * .15, 0, pan)) return; const v = Math.max(0, 1 - dist / 22); if (v > 0.02) { noiseBurst(0.14, 300, 'lowpass', 0.9 * v, pan); tone(70, 0.12, 'sine', 0.5 * v, pan); } },
  heartbeat(v = 1) { tone(58, 0.14, 'sine', 0.8 * v); setTimeout(() => tone(46, 0.18, 'sine', 0.6 * v), 130); },
  pickup() { if (sample('sfx-pickup', .45, .95 + Math.random() * .1)) return;
    noiseBurst(.06, 2200, 'bandpass', .28);
    tone(520, .09, 'triangle', .12, 0, 1, 680);
    setTimeout(() => { noiseBurst(.04, 3200, 'highpass', .18); tone(980, .18, 'sine', .14); }, 65);
  },
  key() { if (sample('sfx-keys', .5)) return;
    [1480, 2120, 2860, 3540].forEach((f, i) => setTimeout(() => {
      noiseBurst(.025, 4200, 'highpass', .18);
      tone(f * (1 + (Math.random() - .5) * .03), .26, 'sine', .13);
      tone(f * 1.414, .14, 'triangle', .05);
    }, i * 65));
  },
  paper() { if (sample('sfx-paper', .5, .95 + Math.random() * .1)) return;
    noiseBurst(0.14, 2600, 'bandpass', 0.26);
    setTimeout(() => noiseBurst(0.18, 3400, 'highpass', 0.22), 55);
  },
  click() {
    noiseBurst(0.022, 3200, 'bandpass', 0.36);
    tone(1450, 0.025, 'triangle', 0.08, 0, 1, 920);
  },
  locker() { if (sample('sfx-locker', .5, .95 + Math.random() * .1)) return;
    // 철제 사물함 개폐: 금속 걸쇠 딸깍 + 경첩 마찰 + 중공 철판 울림
    noiseBurst(0.035, 3100, 'bandpass', 0.42);
    tone(1680, 0.03, 'triangle', 0.07, 0, 1, 1100);
    laterAt(0.04, () => {
      noiseBurst(0.22, 680, 'bandpass', 0.46);
      tone(225, 0.24, 'triangle', 0.14, 0, 1, 165);
      tone(490, 0.16, 'sine', 0.07, 0, 1, 430);
    });
  },
  // 수면 찰랑임: 낮은 대역 물결 노이즈 + 아주 옅은 저음 (수영장 가장자리)
  lap(v = 1) { noiseBurst(.9 + Math.random() * .6, 380 + Math.random() * 260, 'lowpass', .1 * v); if (Math.random() < .35) tone(150 + Math.random() * 60, .35, 'sine', .015 * v, 0, 1, 110); },
  // 물 빠지는 소용돌이: 길게 이어지는 꾸르륵 소리 (배수 이벤트)
  gurgle(sec = 8) { const n = Math.round(sec * 3); for (let i = 0; i < n; i++) setTimeout(() => { noiseBurst(.45, 300 + Math.random() * 500, 'bandpass', .32 * (1 - i / n * .6)); if (i % 2) tone(90 + Math.random() * 120, .3, 'sine', .07, 0, 1, 60); }, i * 330); },
  // 전화 신호음 (한국 PSTN): DTMF 버튼음 · 연결음(링백 440+480Hz, 1초 울림 2초 쉼) · 연결 딸깍
  dtmf(d) { const R = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336] }[d] || [941, 1209]; tone(R[0], .12, 'sine', .07); tone(R[1], .12, 'sine', .07); },
  ringback(n = 2) { pstn(440, 480, 1, 2, n, .05); },   // 연결음: 440+480Hz 1초 울림 · 2초 쉼
  dialTone(sec = 5) { pstn(350, 440, sec, .1, 1, .045); },   // 수화기를 들었을 때: 350+440Hz 가 끊기지 않고 이어진다
  busy(n = 3) { pstn(480, 620, .5, .5, n, .035); },     // 통화 중 · 끊김 신호 '뚜— 뚜—': 480+620Hz 0.5초 간격
  // 받기: 폴더를 여는 딸깍 + 선이 열리는 짧은 숨
  pickupClick() { noiseBurst(.035, 3200, 'bandpass', .32); setTimeout(() => noiseBurst(.03, 1800, 'bandpass', .22), 45); setTimeout(() => noiseBurst(.25, 2200, 'bandpass', .03), 110); },
  // 끊기: 종료 버튼 삑 + 폴더 닫는 딸깍
  hangClick(v = 1) { if (!ok()) return; chip(1046.5, ac.currentTime, .07, .018 * v, phoneSpk(1)); setTimeout(() => { noiseBurst(.04, 2600, 'bandpass', .34 * v); noiseBurst(.06, 700, 'lowpass', .2 * v); }, 70); },
  // 걸려 오는 전화 한 번: 진동 두 번 + 2008 폴더폰 40화음 벨(단조 · 작게). 1.3초 — 부르는 쪽이 2초 남짓 간격으로 되풀이한다
  ringIn(v = 1) {
    if (!ok()) return; const t = ac.currentTime + .02, spk = phoneSpk(v);
    buzz(t, .42, .05 * v); buzz(t + .62, .42, .05 * v);
    [[1318.5, 0], [987.8, .14], [1174.7, .28], [987.8, .42], [880, .56], [987.8, .84]].forEach(([f, d], i) => chip(f, t + .05 + d, i === 5 ? .3 : .12, .016, spk));
  },
  // 문자 도착: '띠리링' 세 음 + 짧은 진동 두 번
  smsChime(v = 1) {
    if (!ok()) return; const t = ac.currentTime + .02, spk = phoneSpk(v);
    [[1568, 0], [2093, .09], [2637, .18]].forEach(([f, d], i) => chip(f, t + d, i === 2 ? .22 : .09, .014, spk));
    buzz(t + .32, .16, .045 * v); buzz(t + .56, .16, .045 * v);
  },
  // 소비 아이템 사용음: 사탕 깨물기 · 차 마시기(후루룩 + 꿀꺽) · 밴드 뜯기 · 건전지 끼우기
  crunch() { for (let i = 0; i < 4; i++) setTimeout(() => noiseBurst(.05 + Math.random() * .04, 2600 + Math.random() * 1800, 'bandpass', .35), i * 110 + Math.random() * 40); },
  sip() { noiseBurst(.5, 900, 'bandpass', .12); setTimeout(() => { tone(180, .12, 'sine', .08, 0, 1, 120); noiseBurst(.08, 400, 'lowpass', .2); }, 650); },
  bandage() { noiseBurst(.32, 3800, 'highpass', .28); setTimeout(() => noiseBurst(.18, 5200, 'highpass', .18), 260); },
  batteryIn() { noiseBurst(.03, 3000, 'bandpass', .5); setTimeout(() => { noiseBurst(.025, 1800, 'bandpass', .6); tone(2200, .04, 'square', .03); }, 160); },
  waterDrain() {
    for (let i = 0; i < 8; i++) setTimeout(() => {
      noiseBurst(.38, 650 + i * 70, 'bandpass', .38 - i * .03);
      tone(280 + (i % 3) * 90, .24, 'sine', .08, 0, 1, 190);
    }, i * 240);
  },
  gateClang() { if (sample('sfx-steel-door', .7)) return; noiseBurst(0.9, 2200, 'bandpass', 0.7); [180, 243, 351].forEach(f => tone(f, 1.6, 'square', 0.09, 0, 1, f * 0.97)); tone(55, 0.8, 'sine', 0.9); },
  gateOpen() { tone(90, 3, 'sawtooth', 0.12, 0, 1, 60); noiseBurst(2.5, 600, 'bandpass', 0.2); },
  bang(pan = 0, v = 1) { noiseBurst(0.35, 500, 'lowpass', 1.0, pan, v); tone(60, 0.4, 'sine', 1.0, pan, v, 35); },
  creak(pan = 0) { tone(150, 1.2, 'sawtooth', 0.07, pan, 1, 95); },
  alert() { tone(392, 1.8, 'sine', .025); },
  screech() { if (sample('sfx-screech', .8)) return; flow(2.4, 780, .04, .35, 1.1); },
  stairs() { for (let i = 0; i < 6; i++) setTimeout(() => noiseBurst(0.1, 500, 'lowpass', 0.35), i * 180); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 1.6, 'sine', 0.25), i * 220)); },
  broadcast() { if (schoolCue('pa-chime', .6)) { noiseBurst(.3, 1800, 'bandpass', .025); return; } noiseBurst(.4, 1800, 'bandpass', .08); tone(880, .6, 'sine', .2, 0, 1, 660); setTimeout(() => tone(660, .9, 'sine', .2, 0, 1, 440), 700); setTimeout(() => noiseBurst(1.2, 2500, 'bandpass', .4), 1500); },
  doorSlide(v = 1) { noiseBurst(.55, 420, 'lowpass', .35 * v); tone(140, .5, 'sawtooth', .04 * v, 0, 1, 110); },
  doorHinge(v = 1) { if (sample('sfx-door-creak', .4 * v, .95 + Math.random() * .1)) return; tone(220, .6, 'sawtooth', .05 * v, 0, 1, 330); noiseBurst(.3, 900, 'bandpass', .15 * v); },
  doorBang(pan = 0, v = 1) { if (sample('sfx-door-slam', .6 * v)) return; noiseBurst(.4, 380, 'lowpass', 1.1 * v, pan); tone(70, .35, 'sine', .9 * v, pan, 1, 40); noiseBurst(.15, 2500, 'bandpass', .3 * v, pan); }, doorOpen(v = 1) { noiseBurst(.05, 3000, 'bandpass', .5 * v); tone(1800, .035, 'square', .045 * v); laterAt(.05, () => { noiseBurst(.5, 320, 'lowpass', .42 * v); noiseBurst(.45, 1400, 'bandpass', .07 * v); tone(95, .45, 'triangle', .07 * v, 0, 1, 120); }); }, doorClose(t = .42, v = 1) { noiseBurst(.42, 300, 'lowpass', .42 * v); noiseBurst(.38, 1300, 'bandpass', .06 * v); tone(110, .38, 'triangle', .06 * v, 0, 1, 85); laterAt(t, () => { noiseBurst(.16, 240, 'lowpass', .7 * v); tone(80, .2, 'sine', .4 * v, 0, 1, 55); noiseBurst(.04, 3400, 'bandpass', .4 * v); tone(2000, .03, 'square', .045 * v); }); },   // 미닫이 양문: 걸쇠 딸깍 + 레일 구르는 소리 / 구르다 문틀에 탁 + 걸쇠
  piano() { [196, 233, 220, 185, 196, 156, 175].forEach((f, i) => setTimeout(() => { tone(f, 2.2, 'triangle', .18); tone(f * 2.01, 1.6, 'sine', .05); }, i * 520 + Math.random() * 60)); },
  phone() { for (let i = 0; i < 3; i++) setTimeout(() => { noiseBurst(.35, 160, 'lowpass', .5); tone(120, .35, 'square', .05); }, i * 600); },
  beep() { tone(1400, .08, 'square', .07); },
  genChug(v = 1) { tone(38, .9, 'sawtooth', .22 * v, 0, 1, 26); noiseBurst(.7, 140, 'lowpass', .55 * v); setTimeout(() => { tone(44, .6, 'sawtooth', .16 * v, 0, 1, 52); noiseBurst(.35, 2600, 'highpass', .05 * v); }, 650); },
  crow(pan = 0) { [0, 380, 760].forEach((d, i) => setTimeout(() => { tone(620 - i * 30, .28, 'sawtooth', .05, pan, 1, 420); noiseBurst(.22, 1300, 'bandpass', .07, pan); }, d)); },
  ding() { tone(1318, 1.4, 'sine', .14); tone(2636, .6, 'sine', .03); setTimeout(() => { tone(1046, 1.8, 'sine', .12); tone(2092, .7, 'sine', .025); }, 260); },
  elevatorButton() { tone(1046.5,.09,'sine',.055);tone(1568,.055,'sine',.014); },
  // 2000년대 초 승강기 (모두 합성). 위치 소리는 at(x, y, z) 로 부른다
  liftBtn() { noiseBurst(.014, 3400, 'bandpass', .30); tone(1980, .07, 'sine', .030); later(70, () => noiseBurst(.010, 2100, 'bandpass', .14)); },   // 눌리는 딸깍 + 확인음
  liftDing(down = false) { const d = () => { tone(1174.7, 1.5, 'sine', .070); tone(2349, .8, 'sine', .018); tone(3520, .35, 'sine', .006); }; d(); if (down) later(430, d); },   // 도착음: 올라가면 한 번 · 내려가면 두 번
  liftDoor(open = true, v = 1) { const T = open ? 1.55 : 2.2;   // 문 기계: 벨트 모터 → 롤러가 레일을 구르는 소리 → 끝에서 툭
    tone(open ? 96 : 84, T, 'sawtooth', .016 * v, 0, 1, open ? 132 : 70); noiseBurst(T, 520, 'bandpass', .15 * v); noiseBurst(T * .8, 1500, 'bandpass', .025 * v);
    for (let i = 1; i < 6; i++) later(T * 150 * i, () => noiseBurst(.03, 760 + Math.random() * 300, 'bandpass', .05 * v)); later(T * 1000 + 60, () => { noiseBurst(.09, 230, 'lowpass', .50 * v); tone(74, .12, 'sine', .20 * v, 0, 1, 50); if (!open) noiseBurst(.035, 1500, 'bandpass', .16 * v); }); },
  liftRelay(v = 1) { noiseBurst(.020, 1900, 'bandpass', .22 * v); later(60, () => { noiseBurst(.05, 420, 'lowpass', .34 * v); tone(58, .14, 'sine', .22 * v, 0, 1, 42); }); },   // 접촉기 딱 · 브레이크 풀림
  liftJolt() { noiseBurst(.35, 300, 'lowpass', 1.0); tone(46, .7, 'sine', .75, 0, 1, 30); later(90, () => { noiseBurst(.5, 900, 'bandpass', .10); tone(212, .5, 'triangle', .035, 0, 1, 196); }); later(520, () => noiseBurst(.18, 500, 'lowpass', .20)); },   // 비상 제동: 쿵 · 로프 우는 소리
  liftWarn() { [0, 190, 380].forEach(ms => later(ms, () => tone(1480, .11, 'square', .020))); },   // 문을 오래 막았을 때
  liftIntercom() { noiseBurst(.25, 1700, 'bandpass', .10); [0, 1100].forEach(ms => later(250 + ms, () => { tone(480, .85, 'sine', .022); tone(440, .85, 'sine', .022); })); later(2500, () => noiseBurst(.6, 1700, 'bandpass', .05)); },   // 인터폰: 치직 · 신호음
  elevatorChime() { tone(1046.5,.55,'sine',.08);later(150,()=>tone(1318.5,.8,'sine',.065)); },
  elevator(d = 2) { tone(62, d, 'sawtooth', .05, 0, 1, 58); tone(124, d, 'sine', .05); noiseBurst(d, 260, 'lowpass', .22); for (let i = 1; i < d * 2; i++) setTimeout(() => noiseBurst(.06, 900, 'bandpass', .12), i * 500 + Math.random() * 200); },
  tubeBuzz(v = 1) { tone(120, .22, 'sawtooth', .012 * v, 0, 1, 118); tone(240, .18, 'sine', .006 * v); },   // 2008 자기식 안정기 형광등 웅 소리
  buzz() { tone(110, .35, 'square', .15); tone(116, .35, 'square', .12); },
  unlock() { [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, .25, 'square', .06), i * 90)); setTimeout(() => { noiseBurst(.25, 600, 'lowpass', .5); tone(90, .4, 'sine', .4); }, 320); },
  breaker() { noiseBurst(.2, 300, 'lowpass', 1.2); tone(60, .5, 'sine', .9, 0, 1, 40); setTimeout(() => { tone(50, 2.5, 'sawtooth', .05); tone(100, 2.5, 'sine', .04); }, 250); },
  ball() { [0, 520, 960, 1330, 1640, 1890, 2090, 2250].forEach((t, i) => setTimeout(() => { noiseBurst(.12, 220, 'lowpass', .9 - i * .09); tone(85, .14, 'sine', .7 - i * .07); }, t)); },
  drip() { if (sample('sfx-drip', .45)) return; for (let i = 0; i < 6; i++) setTimeout(() => tone(1500 + Math.random() * 600, .12, 'sine', .08, Math.random() - .5, 1, 700), i * 800 + Math.random() * 400); },
  splash() { if (sample('sfx-splash', .55)) return; noiseBurst(1.2, 1200, 'bandpass', .5); noiseBurst(.6, 400, 'lowpass', .5); },
  lightsOff() { for (let i = 0; i < 6; i++) setTimeout(() => { noiseBurst(.05, 3000, 'highpass', .4); tone(60, .1, 'square', .05); }, i * 260); },
  thunder(far = 2) { const v = Math.max(.25, 1.2 - far * .3); noiseBurst(2.8 + far, 140, 'lowpass', v, 0, 1); noiseBurst(.4, 900, 'lowpass', v * .7, 0, 1); setTimeout(() => noiseBurst(2.2, 90, 'lowpass', v * .8), 300); },
  spark() { for (let i = 0; i < 5; i++) setTimeout(() => { noiseBurst(.04, 4000, 'highpass', .35); tone(120, .05, 'square', .04); }, i * 45 + Math.random() * 40); },
  classBell() { if (!schoolCue('class-chime', .65)) sfx.bell(); },
  bell() { if (schoolCue('school-bell', .65)) return; for (let i = 0; i < 16; i++) setTimeout(() => { tone(1250, .09, 'square', .12); tone(1880, .09, 'square', .06); }, i * 110); },
  tape() { noiseBurst(.25, 800, 'bandpass', .4); tone(60, .15, 'square', .06); },
  photo() { noiseBurst(.06, 3000, 'highpass', .4); tone(2200, .05, 'square', .04); },
  // 코드가 부르던 이름인데 정의가 없어 소리가 안 나던 것들 (sfx.door · camera · breath · radio — 호출부가 '있으면' 조건이라 조용히 무음)
  door() { sfx.doorHinge(.8); },
  camera() { if (sample('sfx-keys', .12, 2.2, .08)) { noiseBurst(.05, 3200, 'highpass', .35); return; } sfx.photo(); },   // 셔터: 짧은 금속 딸깍 + 기계음
  breath() { noiseBurst(1.1, 700, 'bandpass', .12); later(1300, () => noiseBurst(1.4, 500, 'bandpass', .09)); },   // 길게 들이쉬고 내쉬는 숨
  radio() { sfx.staticNoise(.35); },
  // ── 새 효과음 7종 (자체 합성 + 기존 샘플 겹침 · 출처는 assets/sfx/CREDITS.md) ──
  shutter() {   // 2000년대 디지털카메라 셔터: 미러 '찰' → 셔터막 '칵' → 짧은 저장 모터
    if (!sample('sfx-keys', .1, 2.6, .05)) noiseBurst(.03, 4200, 'highpass', .3);
    noiseBurst(.025, 2600, 'bandpass', .5); tone(1900, .02, 'square', .03);
    later(55, () => { noiseBurst(.04, 1800, 'bandpass', .45); tone(320, .05, 'triangle', .08, 0, 1, 220); });
    later(140, () => { tone(2400, .22, 'sawtooth', .008, 0, 1, 2900); noiseBurst(.22, 5000, 'bandpass', .03); });
  },
  alarmBell(sec = 2.5) {   // 엘리베이터 비상벨: 전기식 따르릉 — 망치가 종을 초당 18번 때림 + 금속 배음 + 여운
    const n = Math.round(sec * 18);
    for (let i = 0; i < n; i++) later(i * 55, () => { tone(1180, .09, 'triangle', .05); tone(2730, .05, 'sine', .018); noiseBurst(.012, 3500, 'bandpass', .06); });
    later(n * 55, () => { tone(1180, 1.2, 'sine', .04); tone(2730, .6, 'sine', .01); });
  },
  lockerShut(v = 1) {   // 철제 사물함 쾅 닫힘: 문짝 충격(철문 샘플을 높여 얇게) + 걸쇠 + 얇은 철판 떨림
    if (!sample('sfx-steel-door', .28 * v, 1.6, .5)) noiseBurst(.3, 420, 'lowpass', .8 * v);
    sample('sfx-locker', .35 * v, 1.05, .25);
    tone(310, .35, 'triangle', .07 * v, 0, 1, 290); tone(735, .25, 'sine', .035 * v);
    later(90, () => { for (let i = 0; i < 5; i++) later(i * 38, () => noiseBurst(.03, 1400 + Math.random() * 900, 'bandpass', .12 * v * (1 - i * .15))); });
  },
  lockerRattle(n = 10) {   // 철제 캐비닛 뒤지기: 문짝 덜컹 + 안에서 물건이 굴러 부딪는 소리
    sample('sfx-locker', .25, .9, .3);
    for (let i = 0; i < n; i++) later(120 + i * 90 + Math.random() * 60, () => { noiseBurst(.04, 900 + Math.random() * 1200, 'bandpass', .14); if (Math.random() < .4) tone(600 + Math.random() * 500, .08, 'triangle', .025); });
  },
  fluoroFlicker() {   // 형광등 점등 깜빡임: 스타터 틱 · 안정기 웅 끊김 몇 번 → 안정된 웅 소리
    [0, 140, 230, 520, 610, 980].forEach((d, i) => later(d, () => { tone(120, .09 + (i % 2) * .05, 'sawtooth', .02, 0, 1, 117); noiseBurst(.02, 5200, 'highpass', .12); }));
    later(1150, () => { tone(120, 1.4, 'sawtooth', .012, 0, 1, 118); tone(240, 1.2, 'sine', .006); });
  },
  breathCalm() {   // 숨 고르기: 떨리는 들숨 → 긴 날숨, 두 번째는 더 느리게
    noiseBurst(.9, 1100, 'bandpass', .09); later(80, () => noiseBurst(.6, 2400, 'bandpass', .03));
    later(1100, () => { noiseBurst(1.5, 600, 'bandpass', .11); tone(140, 1.2, 'sine', .006); });
    later(3000, () => noiseBurst(1.1, 1000, 'bandpass', .07));
    later(4300, () => noiseBurst(1.9, 520, 'bandpass', .08));
  },
  thunderRoll(far = 2) {   // 먼 천둥: (가까우면) 첫 균열 → 구름 사이를 구르는 저음 여러 겹 + 창틀 떨림, 멀수록 어둡고 작게
    const v = Math.max(.2, 1.1 - far * .28), cut = 1400 / (1 + far);
    if (far < 1.6) noiseBurst(.25, 2200, 'bandpass', v * .5);
    noiseBurst(1.2, cut, 'lowpass', v * .8); tone(38, 3 + far, 'sine', v * .35, 0, 1, 28);
    for (let i = 0; i < 4; i++) later(250 + i * (420 + Math.random() * 300), () => noiseBurst(1.4 + Math.random(), 70 + Math.random() * 90, 'lowpass', v * (.9 - i * .15)));
    later(600, () => noiseBurst(1.2, 3200, 'bandpass', .015 * v));
  },
  ui() { tone(880, .05, 'sine', .05); },
  // 미니게임 · 상호작용
  pick() { noiseBurst(.02, 5200, 'highpass', .18); tone(2600 + Math.random() * 600, .03, 'square', .02); },
  tension(v = .5) { tone(90 + v * 60, .08, 'sawtooth', .04 * v); noiseBurst(.04, 1800, 'bandpass', .08 * v); },
  pinBreak() { noiseBurst(.08, 6000, 'highpass', .5); tone(3200, .06, 'square', .05, 0, 1, 1800); },
  tumbler() { noiseBurst(.12, 900, 'bandpass', .5); tone(180, .2, 'square', .08, 0, 1, 120); setTimeout(() => { noiseBurst(.08, 2400, 'bandpass', .4); tone(520, .12, 'square', .05); }, 120); },
  dial() { noiseBurst(.025, 3800, 'bandpass', .3); tone(1900, .02, 'square', .02); },
  note(f) { if (!ac) initAudio(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); tone(f, 1.8, 'triangle', .22); tone(f * 2.003, 1.2, 'sine', .06); tone(f * 3.01, .5, 'sine', .02); },   // 실제 업라이트 피아노 녹음(가운데 도)을 음높이만큼 재생 속도로 바꿔 친다 — 없으면 합성음
  clank(v = 1) { tone(1250, .25, 'square', .05 * v, 0, 1, 1100); tone(1840, .18, 'square', .03 * v); noiseBurst(.15, 3000, 'bandpass', .35 * v); setTimeout(() => { tone(1150, .15, 'square', .03 * v); noiseBurst(.08, 3000, 'bandpass', .2 * v); }, 160); },
  throwIt() { noiseBurst(.18, 1400, 'bandpass', .12); },
  hook() { noiseBurst(.4, 700, 'bandpass', .3); tone(240, .3, 'triangle', .06, 0, 1, 180); },
  slide() { noiseBurst(.08, 1200, 'bandpass', .25); tone(160, .06, 'sine', .08); },
  gasp() { noiseBurst(.6, 1500, 'bandpass', .5); tone(240, .4, 'sawtooth', .04, 0, 1, 160); },
  fuse() { noiseBurst(.1, 2600, 'highpass', .4); tone(70, .3, 'sine', .4); },
  crumble() { noiseBurst(1.1, 260, 'lowpass', .8); for (let i = 0; i < 8; i++) setTimeout(() => noiseBurst(.07, 1600 + Math.random() * 1500, 'bandpass', .25), 80 + i * 70 + Math.random() * 60); },
  staticNoise(d = 1.5) { noiseBurst(d, 4500, 'highpass', .18); noiseBurst(d, 900, 'bandpass', .08); },
  knock() { for (let i = 0; i < 3; i++) setTimeout(() => { noiseBurst(.07, 420, 'lowpass', .9); tone(95, .1, 'sine', .5); }, i * 280); },
  whisper() { noiseBurst(1.6, 2200, 'bandpass', 0.14); },
  // 그것의 소리 (at(x, y, z).ghostGiggle() 처럼 3D 위치에서 재생)
  ghostGiggle() {   // 높고 짧게 끊기는 어린 웃음
    const base = 560 + Math.random() * 120;
    for (let i = 0; i < 6; i++) setTimeout(() => { tone(base * (1 - i * .035), .09, 'sine', .07, 0, 1, base * .9); noiseBurst(.07, 1900 + Math.random() * 600, 'bandpass', .12); }, i * 115 + Math.random() * 25);
  },
  ghostSob() {     // 숨 섞인 흐느낌 세 번
    for (let i = 0; i < 3; i++) setTimeout(() => { noiseBurst(.45, 950, 'bandpass', .22); tone(330 - i * 18, .5, 'triangle', .035, 0, 1, 270 - i * 15); }, i * 720 + Math.random() * 120);
  },
  ghostWhisper() { // 알아들을 수 없는 속삭임 (음절처럼 끊기는 숨소리)
    const n = 4 + (Math.random() * 4 | 0); let t = 0;
    for (let i = 0; i < n; i++) { const d = .08 + Math.random() * .12, f = 1300 + Math.random() * 2200; setTimeout(() => noiseBurst(d, f, 'bandpass', .2), t * 1000); t += d + .05 + Math.random() * .12; }
  },
  ghostDrag() {    // 젖은 무언가를 끄는 소리 + 물방울
    for (let i = 0; i < 7; i++) setTimeout(() => noiseBurst(.28, 300 + Math.random() * 200, 'lowpass', .35), i * 210);
    setTimeout(() => { for (let i = 0; i < 4; i++) setTimeout(() => tone(1300 + Math.random() * 700, .1, 'sine', .05, 0, 1, 600), i * 260); }, 1500);
  },
  ghostBreath() {  // 아주 가까운 들숨 · 날숨
    noiseBurst(1.1, 700, 'bandpass', .18); setTimeout(() => noiseBurst(1.4, 420, 'bandpass', .22), 1250);
  },
  ghostCrack() { noiseBurst(.7, 1000, 'bandpass', .025); },
  ghostLaugh() {   // 늘어진 낮은 웃음 (놓쳤을 때)
    for (let i = 0; i < 5; i++) setTimeout(() => { tone(240 - i * 12, .22, 'sawtooth', .025, 0, 1, 200 - i * 10); noiseBurst(.18, 800, 'bandpass', .1); }, i * 260);
  },
  lightOn() {   // 형광등 점등: 스타터 '틱 틱' + 웅 하는 안정기 소리
    [0, 140, 420].forEach((d, i) => setTimeout(() => { noiseBurst(.03, 3500, 'highpass', .3); tone(100, .12, 'square', .03); }, d));
    setTimeout(() => tone(120, 1.4, 'sawtooth', .02, 0, 1, 119), 600);
  },
  // 인트로 · 연출
  vibrate() { for (let k = 0; k < 3; k++) [0, 170].forEach(d => setTimeout(() => { tone(150, .14, 'square', .05); tone(156, .14, 'square', .04); noiseBurst(.14, 220, 'lowpass', .35); }, k * 900 + d)); },
  swell(dur = 2.4, v = .5) {   // 역재생 심벌처럼 차오르다 끊기는 소리
    if (!ok()) return; const t = ac.currentTime;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(4200, t + dur);
    const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + dur); e.gain.linearRampToValueAtTime(0, t + dur + .06);
    s.connect(f); f.connect(e); e.connect(out(0, 1)); s.start(t); s.stop(t + dur + .1);
  },
  boom(v = 1) { tone(48, 3.2, 'sine', .9 * v, 0, 1, 30); tone(96, 1.4, 'triangle', .2 * v, 0, 1, 60); noiseBurst(1.8, 160, 'lowpass', .8 * v); noiseBurst(.25, 1400, 'lowpass', .35 * v); },
  musicBox(n = 8, step = .55) {   // 살짝 음이 나간 오르골 (학교종 선율)
    const M = [784, 784, 880, 880, 784, 784, 659, 0, 784, 784, 659, 659, 587];
    for (let i = 0; i < Math.min(n, M.length); i++) if (M[i]) setTimeout(() => { const d = 1 + (Math.random() - .5) * .012; tone(M[i] * d, 1.8, 'sine', .07); tone(M[i] * 2.005 * d, .9, 'sine', .025); tone(M[i] * 3.01, .3, 'triangle', .01); }, i * step * 1000 * (1 + i * .02));
  },
  rainGust() { noiseBurst(3.5, 1800, 'bandpass', .18); noiseBurst(3, 5200, 'highpass', .1); },
  flashlightClick() { noiseBurst(.03, 3000, 'highpass', .4); tone(900, .03, 'square', .03); },
  // ── 초자연 현상 · 화장실 ──
  flush() {   // 변기 물 내리는 소리: 손잡이 → 쏟아지는 물 → 꾸르륵 → 물탱크 채우는 쉿 소리
    noiseBurst(.06, 1800, 'bandpass', .4); tone(260, .08, 'square', .03);
    later(120, () => { flow(2.4, 700, .45, .45, .5); noiseBurst(1.6, 260, 'lowpass', .55); });
    for (let i = 0; i < 9; i++) later(1500 + i * 150 + Math.random() * 60, () => tone(160 + Math.random() * 180, .1, 'sine', .07, 0, 1, 80));
    later(2700, () => flow(4.5, 2600, .07, .08, 1.5));
  },
  copier() {   // 복합기: 모터 웅웅 + 스캔 램프 이동 + 급지 롤러
    tone(118, 2.6, 'sawtooth', .022, 0, 1, 124); tone(236, 2.4, 'triangle', .02); flow(2.3, 1500, .05, .1, .8); later(1550, () => { noiseBurst(.10, 900, 'bandpass', .3); tone(190, .5, 'sawtooth', .03, 0, 1, 260); }); later(1800, () => noiseBurst(.7, 3000, 'highpass', .10));
  },
  faucet(d = 6) { noiseBurst(.1, 700, 'bandpass', .25); tone(320, .15, 'square', .02, 0, 1, 240); later(150, () => flow(d, 2300, .2, .12, .9)); later(d * 1000 + 200, () => this.drip()); },
  scream() { flow(2.8, 1100, .035, .4, 1.2); },
  thump(n = 4) { for (let i = 0; i < n; i++) later(i * 640 + Math.random() * 80, () => { noiseBurst(.28, 120, 'lowpass', .95); tone(46, .32, 'sine', .7, 0, 1, 30); noiseBurst(.4, 2600, 'highpass', .03); }); },
  chairScrape() { tone(210, .9, 'sawtooth', .05, 0, 1, 150); noiseBurst(.9, 700, 'bandpass', .3); later(1150, () => { tone(180, .5, 'sawtooth', .045, 0, 1, 140); noiseBurst(.5, 650, 'bandpass', .22); }); },
  glassCrack() { noiseBurst(.07, 6500, 'highpass', .65); tone(3400, .4, 'sine', .05, 0, 1, 2900); for (let i = 1; i < 5; i++) later(i * 70 + Math.random() * 50, () => { noiseBurst(.04, 5000, 'highpass', .35); tone(2800 + Math.random() * 1500, .15, 'sine', .03); }); },
  rattle(n = 16) { for (let i = 0; i < n; i++) later(i * 65 + Math.random() * 35, () => { noiseBurst(.05, 800 + Math.random() * 700, 'bandpass', .55); tone(150 + Math.random() * 90, .05, 'square', .04); }); },
  stinger(v = 1) { tone(196, 2.8, 'sine', .018 * Math.min(1,v)); tone(207.7, 3.1, 'sine', .012 * Math.min(1,v)); },
  pipeKnock() { for (let i = 0; i < 3; i++) later(i * 300 + Math.random() * 90, () => { tone(310 + Math.random() * 40, .22, 'square', .035, 0, 1, 280); noiseBurst(.12, 1100, 'bandpass', .4); tone(95, .15, 'sine', .25); }); },
  wind() { flow(4, 420, .16, .6, 1.2); tone(300, 3.5, 'sine', .015, 0, 1, 420); },
  stepBehind(v = 1) { noiseBurst(.07, 2400, 'bandpass', .24 * v); noiseBurst(.08, 600, 'lowpass', .24 * v); },
  bellFar() { if (schoolCue('school-bell', .14)) return; for (let i = 0; i < 18; i++) later(i * 110, () => { tone(1250, .1, 'square', .03); tone(1880, .08, 'square', .012); }); },
  tissue() { noiseBurst(.5, 4200, 'highpass', .18); later(380, () => noiseBurst(.35, 3600, 'highpass', .14)); },
  stallCreak() { tone(180, 2.4, 'sawtooth', .045, 0, 1, 120); noiseBurst(2.2, 900, 'bandpass', .08); },
  heartWall() { for (let i = 0; i < 6; i++) later(i * 820, () => { tone(52, .16, 'sine', .55); later(140, () => tone(44, .2, 'sine', .4)); }); },
  chimeWarp(d = 15) {   // 기괴하게 늘어진 학교 종 (딩동댕동을 반음 낮추고 느리게, 음이 흔들린다) + 지지직 잡음
    if (schoolCue('class-chime', .42, .58)) { noiseBurst(.4, 2800, 'bandpass', .025); return; }
    const M = [659, 523, 587, 392, 0, 392, 587, 659, 523];
    M.forEach((f, i) => { if (f) later(i * 1300, () => { const g = f * .5 * (1 - i * .012); tone(g, 2.6, 'sine', .14, 0, 1, g * .94); tone(g * 2.01, 1.8, 'sine', .05, 0, 1, g * 1.9); tone(g * 2.98, .9, 'triangle', .02); }); });
    for (let k = 0; k < d / 1.5; k++) later(k * 1500 + Math.random() * 400, () => { noiseBurst(1.6, 3200 + Math.random() * 1500, 'bandpass', .07); noiseBurst(.3, 900, 'bandpass', .06); });
  },
  slap() { noiseBurst(.09, 900, 'lowpass', .55); noiseBurst(.05, 2600, 'bandpass', .12); },
  radioVoice() { noiseBurst(2.4, 2600, 'bandpass', .22); for (let i = 0; i < 9; i++) later(300 + i * 190, () => { const f = 300 + Math.random() * 260; tone(f, .16, 'sawtooth', .02, 0, 1, f * .85); noiseBurst(.12, 1400 + Math.random() * 800, 'bandpass', .12); }); },
};
// 설정 변경(유령 · 초자연 현상 완전 폐기): 귀신 웃음 · 속삭임 · 흐느낌 · 끌림 · 숨소리 효과음은 재생하지 않는다 (호출부 호환을 위해 빈 함수로 남김)
for (const k of ['whisper', 'ghostLaugh', 'ghostGiggle', 'ghostSob', 'ghostWhisper', 'ghostDrag', 'ghostBreath']) if (typeof sfx[k] === 'function') sfx[k] = () => {};
// 이상현상 효과음은 대사·증언 녹음 위에 겹치지 않게: 대사가 나오는 동안엔 끝날 때까지(최대 9초) 미뤘다가 재생, 그래도 길면 버린다
const ANOMALY_SFX = ['whisper', 'stinger', 'ghostBreath', 'screech', 'ghostLaugh', 'ghostGiggle', 'ghostWhisper', 'ghostStep', 'ghostCrack', 'knock', 'musicBox', 'doorBang', 'thump', 'tension', 'staticNoise'];
let sfxBusy = () => false;
export function setSfxBusyCheck(fn) { sfxBusy = typeof fn === 'function' ? fn : () => false; }
for (const k of ANOMALY_SFX) {
  const raw = sfx[k]; if (typeof raw !== 'function') continue;
  sfx[k] = function (...args) {
    let busy = false; try { busy = !!sfxBusy() || isVoicePlaying(); } catch (e) { busy = false; }
    if (!busy) return raw.apply(this, args);
    const p = sfxPos, t0 = performance.now();
    const retry = () => {
      let b = false; try { b = !!sfxBusy() || isVoicePlaying(); } catch (e) { b = false; }
      if (b) { if (performance.now() - t0 < 9000) setTimeout(retry, 350); return; }
      const o = sfxPos; sfxPos = p; try { raw.apply(sfx, args); } finally { sfxPos = o; }
    };
    setTimeout(retry, 350);
  };
}
// 사용자 제공 패치 모듈(자체 Web Audio 합성음)이 쓰는 컨텍스트: 게임 오디오 컨텍스트를 그대로 주되, 출력(destination)은 효과음 버스로 —
// 설정의 마스터 · 효과음 볼륨이 패치 소리에도 적용된다
export const sfxCtx = new Proxy({}, { get(_, k) { if (!ac) initAudio(); if (!ac) return undefined; if (k === 'destination') return bus.sfx; const v = ac[k]; return typeof v === 'function' ? v.bind(ac) : v; } });

// 숨겨진 탭에서는 AudioContext 를 멈춘다 (이미 만들어져 실행 중일 때만 — 사용자 제스처 전에는 만들지 않는다)
let hiddenSusp = false;
export function setAudioHidden(h) { try { if (!ac) return; if (h) { if (ac.state === 'running') { hiddenSusp = true; ac.suspend(); } } else if (hiddenSusp) { hiddenSusp = false; ac.resume().catch(() => {}); } } catch (e) { /* ignore */ } }
