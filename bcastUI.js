// 방송 장비 화면 (v560): 전관방송 랙의 앞판을 그대로 눌러 조작한다 — 전원 분배기 → 앰프(보호등이 꺼질 때까지) → 구역 「전체」 → 마이크 페이더 → 방송
//   그림은 랙 모델과 같은 앞판을 정면에서 찍은 것(tools/tex/bcast_ui.py) · 단추 자리는 bcastPlan.js 의 UNITS · 불빛 규칙은 bcastLife.js 와 한 벌 → 화면에서 켠 것이 방 안의 랙에도 켜진다
//   규칙(예전 콘솔 그대로): 전원 · 앰프 예열 · 교내 전체 · 페이더 60 이상이면 방송할 수 있다. 전원을 끄면 앰프 · 테이프도 꺼진다
//   #bcPow · #bcAmp · [data-ch] · #bcFad · #bcMeter · #bcTest · #bcTape · #bcAir 는 실제 단추다 (키보드 · 화면 읽기 프로그램에서도 그대로 쓴다)
import { UNITS, ZONES, U, RW, GROUP, zoneOn, zoneTap, zoneName } from './bcastPlan.js?v=563';
import { unitLeds, ledOn, panelState, drawSeg, WINS, RGB } from './bcastLife.js?v=563';
import { UI } from './bcastText.js?v=563';

export const NEED = 60, HOT = 92, HOWL = 85, WARM = 3000, F0 = 1178 / RW, F1 = 1.2, W = 1430, H = 596, SIDE = { x: 1190, y: 244, w: 240, h: 352 };
// 장비 상태. amp = 예열(0 → 1, 3초 · 시간으로 셈하므로 화면을 닫아도 이어진다) · ch = 켜진 구역을 한 낱말로 (all · main · annex · yard · dorm · mix · '')
export function makeBC(now = () => performance.now()) {
  const S = { power: false, at: 0, fader: 0, tape: false, tapeT: 0, zones: new Set(), talkT: 0, chm: -1, tout: false, tun: false, preset: -1, mon: 0, live: 0, raf: 0, hum: null };
  Object.defineProperty(S, 'amp', { enumerable: true, get: () => !S.power || !S.at ? 0 : Math.min(1, (now() - S.at) / WARM), set(v) { S.at = v > 0 ? now() - v * WARM - 1 : 0; } });
  Object.defineProperty(S, 'ch', { enumerable: true, get: () => zoneName(S.zones), set(k) { S.zones.clear(); if (k) (GROUP[k] || [k]).forEach(q => S.zones.add(q)); } });
  return S;
}
export const stepOf = BC => !BC.power ? 1 : !BC.at ? 2 : BC.amp < 1 ? 2.5 : !zoneOn(BC.zones, 'all') ? 3 : BC.fader < NEED ? 4 : 5;   // 지금 할 차례

// ── 자리: 셀렉터 한 줄(크게) 아래에 장비 두 줄 ── [화면 px, 1430 × 596]
export const COLS = [['MON', 'TIM', 'CHM', 'PRE', 'TUN', 'EXC'], ['DCK', 'PAM', 'PDS']];
export const PLACE = [{ u: 'SEL', x: 0, y: 0, f: F0 }]; COLS.forEach((c, i) => { let y = 116; for (const u of c) { PLACE.push({ u, x: i * (1178 - RW * F1), y, f: F1 }); y += UNITS[u].u * U * F1; } });
const pl = u => PLACE.find(p => p.u === u), hm = u => UNITS[u].u * U;
export const px = (u, x, y) => { const p = pl(u); return [p.x + x * p.f, p.y + (hm(u) - y) * p.f]; };   // 장비 앞판 mm → 화면 px
const ATLAS = { url: 'assets/img/bc_console.webp', w: 1864, h: 776 }, SPR = { sel: [0, 0, 1448], colA: [0, 136, 772], colB: [772, 136, 772], side: [1544, 136, 320], cap: [1456, 0, 68] };
const spr = (n, w) => { const [x, y, sw] = SPR[n], k = w / sw; return `background:url(${ATLAS.url}?v=560) ${(-x * k).toFixed(2)}px ${(-y * k).toFixed(2)}px/${(ATLAS.w * k).toFixed(2)}px ${(ATLAS.h * k).toFixed(2)}px no-repeat`; };
// 누르는 자리 { a 동작, v 값, id, st 조작 순서, n 이름, x, y, w, h (px · 가운데) }
export const HOTS = (() => {
  const L = [], put = (u, c, a, o = {}) => { const [x, y] = px(u, c.x, c.y), f = pl(u).f; L.push({ u, a, x, y, w: Math.max(o.mw || 0, c.w * f), h: Math.max(o.mh || 0, c.h * f), ...o }); }, by = (u, id) => UNITS[u].c.find(c => c.id === id);
  put('PDS', by('PDS', 'mPow'), 'pow', { id: 'bcPow', st: 1, n: UI.u.mPow, mw: 34, mh: 44 }); put('PAM', by('PAM', 'aPow'), 'amp', { id: 'bcAmp', st: 2, n: UI.u.aPow, mw: 34, mh: 44 });
  ZONES.forEach(([k], i) => put('SEL', by('SEL', 'sel' + i), 'zone', { v: k, ch: k, st: k === 'all' ? 3 : 0, n: UI.z[k], mw: 38, mh: 72 }));
  ['up', 'down', 'two', 'sig'].forEach((k, i) => put('CHM', by('CHM', 'chime' + i), 'chime', { v: i, n: UI.u[k], mw: 20, mh: 36 })); [0, 1].forEach(i => put('CHM', by('CHM', 'siren' + i), 'siren', { n: UI.u.siren, mw: 20, mh: 36 })); put('CHM', by('CHM', 'chOff'), 'off', { n: UI.u.off, mw: 20, mh: 36 });
  put('TIM', by('TIM', 'tOut'), 'tout', { n: UI.u.tout, mw: 26, mh: 26 }); put('TUN', by('TUN', 'nPow'), 'tpow', { n: UI.u.tun, mw: 26, mh: 34 });
  for (let i = 0; i < 8; i++) { const a = by('TUN', 'na' + i); put('TUN', { x: a.x, y: 22, w: 14, h: 24 }, 'preset', { v: i, n: UI.u.preset }); put('MON', by('MON', 'ch' + i), 'mon', { v: i, n: UI.u.mon, mw: 20, mh: 32 }); const k = by('DCK', 'tk' + i), pb = i === 1; put('DCK', k, 'deck', { v: i, n: pb ? UI.u.play : UI.u.deck, ...(pb ? { id: 'bcTape' } : {}), mh: 24 }); }
  return L; })();
const FAD = { x: SIDE.x + 52 * F1, y0: SIDE.y + SIDE.h - 60 * F1, len: 170 * F1 }, fy = v => FAD.y0 - FAD.len * v / 100;   // 페이더 홈: 0 의 높이 · 길이
// 앞판에 인쇄된 작은 글씨 (장비는 영문 인쇄가 흔했다) · 직접 붙인 이름표
const SILK = [['MON', 191, 81, 'ZONE MONITOR'], ['TIM', 60, 77, 'WEEKLY PROGRAM TIMER'], ['TIM', 250, 58, 'MON TUE WED THU FRI SAT'], ['TIM', 386, 51, 'OUT'], ['TIM', 407, 51, 'RESET'], ['CHM', 58, 22, 'CHIME  ·  SIREN UNIT'], ['TUN', 366, 22, 'TUNER'], ['EXC', 58, 22, 'EMERGENCY / REMOTE CONTROLLER'], ['DCK', 200, 41, 'A ◂ DUBBING ▸ B'], ['PAM', 293, 104, 'POWER AMPLIFIER'], ['PAM', 294, 68, 'PROT'], ['PAM', 317, 68, 'CLIP'], ['PAM', 338, 68, '−10'], ['PAM', 360, 68, '−40'], ['PDS', 60, 121, 'AC LINE VOLTAGE'], ['PDS', 215, 101, 'AC'], ['PDS', 215, 87, 'DC'], ['PDS', 215, 73, 'EMERGENCY'], ['PDS', 60, 40, 'POWER DISTRIBUTOR']];
const STRIP = ['MIC1', 'MIC2', 'DECK', 'CD', 'TUN', 'CHIME', 'AUX', 'REM', 'FIRE'], DECKK = ['◂◂', '▸', '▸▸', '■', '◂◂', '▸', '▸▸', '■'], CHK = ['▲', '▼', '♪', '●'];

export const CSS = `#annexOv.bc>.win{width:auto!important;max-width:none!important;padding:12px 14px 10px!important}#annexOv.bc .tabs{margin-bottom:8px}
.bcFit{position:relative;width:calc(${W}px*var(--k,1));height:calc(${H}px*var(--k,1));overflow:hidden}.bcBoard{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(var(--k,1));transform-origin:0 0;font-family:inherit;user-select:none;line-height:1.2}
.bcBoard>*{position:absolute}.bcP{border-radius:3px;box-shadow:0 2px 8px #000a}.bcBoard canvas{left:0;top:0;pointer-events:none;mix-blend-mode:screen}
.bcBoard .h{margin:0;padding:0;border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;cursor:pointer;transform:translate(-50%,-50%);transition:box-shadow .12s}.bcBoard .h:hover{box-shadow:0 0 0 1.5px #ffdf9ccc,0 0 12px #ffc86a55}.bcBoard .h:active{background:#0007}
.bcBoard :focus-visible{outline:2px solid #ffd27a;outline-offset:2px}.bcBoard .cue{animation:bcCue .55s ease-in-out 5 alternate}@keyframes bcCue{to{box-shadow:0 0 0 3px #ffd24a,0 0 26px 8px #ffb52a99}}
.bcBoard .tp{transform:translate(-50%,-50%);background:linear-gradient(#f3efe2,#d9d3c0);color:#17181a;font-weight:700;font-size:12px;letter-spacing:-.04em;padding:2px 0;text-align:center;white-space:nowrap;overflow:hidden;box-shadow:0 1px 1px #000a;pointer-events:none;border-radius:1px}.bcBoard .tp.s{font-size:9.6px;padding:3.4px 0}.bcBoard .tp.y{background:linear-gradient(#e9c63f,#c9a52a);padding:2px 7px}
.bcBoard .sk{transform:translateY(-50%);color:#c9cdd0;opacity:.62;font:600 7.6px/1 Arial,sans-serif;letter-spacing:.05em;white-space:pre;pointer-events:none}.bcBoard .gk{transform:translate(-50%,-50%);color:#f4f2ea;opacity:.9;font:700 10px/1 Arial,sans-serif;pointer-events:none}.bcBoard .st{transform:translate(-50%,-50%);color:#23262a;font:700 7.4px/1 Arial,sans-serif;pointer-events:none}
.bcBoard .no{transform:translate(-50%,-50%) rotate(-6deg);width:19px;height:19px;border-radius:50%;background:#f2cf3a;color:#1a1a1a;font:800 12px/19px Arial,sans-serif;text-align:center;box-shadow:0 1px 2px #000a;pointer-events:none}
.bcCard{left:1194px;top:4px;width:232px;height:230px;background:linear-gradient(178deg,#f4efe0,#e6dfca);color:#25241f;transform:rotate(.7deg);box-shadow:0 3px 10px #000b;padding:16px 12px 8px;box-sizing:border-box;word-break:keep-all;overflow-wrap:anywhere}.bcCard:before{content:'';position:absolute;left:86px;top:-7px;width:62px;height:17px;background:#e9dfa8b0;transform:rotate(-2deg)}
.bcCard b{display:block;text-align:center;font-size:14.5px;letter-spacing:.22em;margin-bottom:5px;border-bottom:1.5px solid #4a473d;padding-bottom:4px}.bcCard button{display:flex;gap:7px;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:12.4px;line-height:1.28;text-align:left;padding:3.4px 2px;cursor:pointer;border-radius:3px;align-items:flex-start}.bcCard button:hover{background:#0000000f}
.bcCard i{flex:none;width:16px;height:16px;border:1.4px solid #4a473d;border-radius:50%;font:700 10px/16px Arial,sans-serif;text-align:center}.bcCard .done{color:#8b8676}.bcCard .done i{color:#2f7d3a;border-color:#2f7d3a}.bcCard .now{font-weight:700}.bcCard .now i{background:#b3261c;border-color:#b3261c;color:#fff}
#bcFad{-webkit-appearance:none;appearance:none;writing-mode:vertical-lr;direction:rtl;background:none;margin:0;cursor:ns-resize;width:46px;transform:translateX(-50%)}#bcFad::-webkit-slider-runnable-track{background:none;width:46px;height:100%}#bcFad::-webkit-slider-thumb{-webkit-appearance:none;width:44px;height:26px;margin:0 1px;border-radius:4px;filter:drop-shadow(0 3px 3px #000c);${spr('cap', 44)}}#bcFad::-moz-range-track{background:none}#bcFad::-moz-range-thumb{width:44px;height:26px;border:0;border-radius:4px;${spr('cap', 44)}}
.bcBoard .red{width:30px;height:5px;background:#d3281c;transform:translateY(-50%) rotate(-2deg);pointer-events:none;box-shadow:0 1px 1px #000a}.bcBoard .nu{transform:translate(-100%,-50%);color:#d8d6cc;font:600 9px/1 Arial,sans-serif;pointer-events:none}
#bcTest{color:#26282b;font-size:11.5px;font-weight:700;line-height:1.1;word-break:keep-all}#bcAir{color:#fff;font-size:21px;font-weight:800;letter-spacing:.06em;text-shadow:0 1px 3px #0009;border-radius:7px}#bcAir.on{box-shadow:0 0 26px 6px #ff3c2088,inset 0 0 26px #ff9a7acc;background:radial-gradient(#ff6a4a66,#ff2a1022)}
.bcHub{width:13px;height:13px;border-radius:50%;transform:translate(-50%,-50%);background:repeating-conic-gradient(#23262a 0 14deg,#d9d8cf 14deg 60deg);pointer-events:none}.bcHub.go{animation:bcHub 1.5s linear infinite}@keyframes bcHub{to{rotate:360deg}}
.bcFoot{display:flex;gap:16px;align-items:baseline;justify-content:space-between;padding:8px 4px 0;font-size:14px;min-height:22px;max-width:calc(${W}px*var(--k,1))}#bcMsg{color:#f1e7cf}#bcTip{color:#9aa2a8;font-size:12.5px;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.bcBoard .cue,.bcHub.go{animation:none}.bcBoard .cue{box-shadow:0 0 0 3px #ffd24a}}body.reduce-motion .bcHub.go{animation:none}`;

export function makeBcastUI({ BC, sfx = {}, ctx = () => null, power = () => true, tag = () => false, lang = () => 'ko', clock = () => '23:05', shown = () => true, onAir = () => {}, setT = (f, ms) => setTimeout(f, ms) }) {
  const LI = { ko: 0, en: 1, ja: 2, zh: 3 }, t4 = a => a[LI[lang()] ?? 0] ?? a[0], snd = (n, ...a) => { try { sfx[n] && sfx[n](...a); } catch (e) { /* 소리 없음 */ } }, pick = (...n) => snd(n.find(k => sfx[k]) || 'click');
  let root = null, host = null, last = 0, sig = '', msgT = 0, rel = 0, q = null, chT = 0, sq = 0; const S = { lv: 0 }, $q = s => root && root.querySelector(s);
  // ── 소리: 앰프 험 · 하울링 ──
  const hum = on => { try { const ac = ctx(); if (!ac || !ac.createOscillator) return; if (on && !BC.hum) { const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination); const L = [[60, 'sine'], [120, 'triangle']].map(([f, t]) => { const o = ac.createOscillator(); o.frequency.value = f; o.type = t; o.connect(g); o.start(); return o; }); g.gain.setTargetAtTime(.035, ac.currentTime, .4); BC.hum = { g, L }; }
    if (!on && BC.hum) { const h = BC.hum; BC.hum = null; h.g.gain.setTargetAtTime(0, ac.currentTime, .15); setT(() => h.L.forEach(o => { try { o.stop(); } catch (e) { /* 멎은 뒤 */ } }), 600); } } catch (e) { /* 소리 없음 */ } };
  const squeal = () => { const n = performance.now(); if (n - sq < 1100) return; sq = n; try { const ac = ctx(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(2400, t); o.frequency.linearRampToValueAtTime(3100, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .15); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(g); g.connect(ac.destination); o.start(); o.stop(t + 1.05); } catch (e) { /* 소리 없음 */ } };
  // ── 안내 한 줄 ──
  const HINT = () => ({ 1: UI.m.hint1, 2: UI.m.hint2, 2.5: UI.m.wait, 3: UI.m.hint3, 4: UI.m.hint4, 5: tag() ? UI.m.readyTag : UI.m.ready })[stepOf(BC)];
  const tell = (m, ms = 0) => { const e = $q('#bcMsg'); if (e) { const v = t4(m); if (e.textContent !== v) e.textContent = v; } msgT = ms ? performance.now() + ms : 0; }, guide = () => tell(HINT());
  const cue = n => { root && root.querySelectorAll(`.bcBoard [data-st="${n}"]`).forEach(e => { e.classList.remove('cue'); void e.offsetWidth; e.classList.add('cue'); e.focus({ preventScroll: true }); }); };
  const stopChime = () => { clearTimeout(chT); chT = 0; BC.chm = -1; };
  // ── 동작 ──
  const act = {
    pow() { BC.power = !BC.power; pick('clank', 'click'); if (BC.power) [430, 900].forEach(d => setT(() => BC.power && snd('click'), d)); else { BC.at = 0; BC.tape = BC.tun = BC.tout = false; BC.zones.clear(); stopChime(); hum(false); } guide(); },   // 콘센트가 한 묶음씩 차례로 켜진다 (릴레이 소리 셋)
    amp() { snd('click'); if (!BC.power) { tell(UI.m.hint1, 2200); cue(1); return; } if (BC.at && BC.amp < 1) { guide(); return; } if (BC.at) { BC.at = 0; stopChime(); hum(false); } else { BC.at = performance.now(); rel = 0; hum(true); } guide(); },
    zone(k) { snd('click'); if (!BC.power) { tell(UI.m.hint1, 2200); cue(1); return; } const was = zoneOn(BC.zones, k); zoneTap(BC.zones, k); if (BC.amp >= 1 && !was) snd('tick'); if (stepOf(BC) >= 4) guide(); else if (!was) tell(UI.m.zone, 1800); else guide(); },
    fad(v) { const o = BC.fader; BC.fader = Math.max(0, Math.min(100, Math.round(+v) || 0)); if (Math.floor(o / 10) !== Math.floor(BC.fader / 10)) snd('tick'); if (BC.fader > HOT && BC.amp >= 1) { squeal(); tell(UI.m.howl, 1800); } else if (!msgT) guide(); },
    talk() { snd('click'); if (BC.amp < 1) { guide(); if (!BC.at) cue(BC.power ? 2 : 1); return; } if (BC.fader > HOWL) { squeal(); tell(UI.m.howl, 2000); return; } if (BC.fader < 6) { tell(UI.m.hint4, 2000); cue(4); return; } BC.talkT = performance.now() + 1300; [0, 210].forEach(d => { setT(() => snd('knock', .5), d); setT(() => snd('tick'), d + 330); }); tell(UI.m.test, 3000); },
    chime(i) { snd('click'); if (BC.amp < 1 || !BC.zones.size) { tell(BC.amp < 1 ? UI.m.chimeNo : UI.m.hint3, 2400); return; } stopChime(); const N = [[440, 554, 659, 880], [880, 659, 554, 440], [784, 622], [880, 880, 880, 1760]][i], gap = i === 3 ? 700 : i === 2 ? 620 : 520; BC.chm = i; let k = 0; const go = () => { if (BC.chm !== i) return; if (k < N.length) { snd('note', N[k++]); chT = setT(go, gap); } else { BC.chm = -1; } }; go(); tell(UI.m.chime, 2600); },
    siren() { snd('click'); tell(UI.m.siren, 3200); }, off() { snd('click'); stopChime(); guide(); },
    tout() { snd('click'); if (!BC.power) { tell(UI.m.hint1, 2200); return; } BC.tout = !BC.tout; BC.tout ? tell(UI.m.tout, 3000) : guide(); },
    tpow() { snd('click'); if (!BC.power) { tell(UI.m.hint1, 2200); return; } BC.tun = !BC.tun; if (BC.tun) { snd('staticNoise', .6); tell(UI.m.tun, 3000); } else guide(); }, preset(i) { snd('click'); if (!BC.power || !BC.tun) { if (!BC.power) tell(UI.m.hint1, 2200); else tell(UI.m.tunOff, 2200); return; } BC.preset = +i; snd('staticNoise', .4); tell(UI.m.tun, 2600); },
    mon(i) { snd('click'); BC.mon = +i; },
    deck(i) { snd('click'); i = +i; if (!BC.power) { tell(UI.m.hint1, 2200); return; } if (i > 3) { tell(UI.m.tapeNo, 2400); return; }
      if (i === 1 && !BC.tape) { if (!tag()) { root && root.querySelectorAll('.bcHub.a').forEach(e => { e.classList.add('go'); setT(() => { if (!BC.tape) e.classList.remove('go'); }, 1400); }); tell(UI.m.tapeNo, 2600); return; } BC.tape = true; BC.tapeT = performance.now(); snd('staticNoise', .5); tell(UI.m.tapeTag, 2800); } else if (BC.tape && (i === 1 || i === 3)) { BC.tape = false; tell(UI.m.tapeStop, 1800); } },
    air() { const s = stepOf(BC); if (s < 5) { pick('buzz', 'click'); guide(); if (s !== 2.5) cue(s); return false; } snd('click'); hum(false); onAir(); return true; },
    go(n) { cue(+n); },
  };
  // ── 화면 만들기 ──
  const at = (x, y) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function html() {
    const f0 = pl('SEL'), wide = RW * F1, col = i => `left:${(i * (1178 - wide)).toFixed(1)}px;top:116px;width:${wide.toFixed(1)}px;height:480px`, long = s => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : .56), 0) > 3.1;
    const hot = h => { const n = esc(t4(h.n)); return `<button type="button" class="h" ${h.id ? `id="${h.id}" ` : ''}data-a="${h.a}"${h.v != null ? ` data-v="${h.v}"` : ''}${h.ch ? ` data-ch="${h.ch}"` : ''}${h.st ? ` data-st="${h.st}"` : ''} aria-label="${n}" data-n="${n}" style="${at(h.x, h.y)};width:${h.w.toFixed(1)}px;height:${h.h.toFixed(1)}px"></button>`; };
    const tag3 = (u, x, y, m, c = 'y') => `<span class="tp ${c}" style="${at(...px(u, x, y))}">${esc(t4(m))}</span>`, no = (x, y, n) => `<span class="no" style="${at(x, y)}">${n}</span>`, P1 = px('PDS', 414, 38), P2 = px('PAM', 414, 44), Z0 = px('SEL', 66, 21);
    const hubs = [73, 293].map((a, k) => [-21, 21].map(d => `<span class="bcHub ${k ? 'b' : 'a'}" style="${at(...px('DCK', a + 45 + d, 92))}"></span>`).join('')).join('');
    return `<style>${CSS}</style><div class="bcFit"><div class="bcBoard">
<div class="bcP" style="left:0;top:0;width:1178px;height:${(U * F0).toFixed(1)}px;${spr('sel', 1178)}"></div><div class="bcP" style="${col(0)};${spr('colA', wide)}"></div><div class="bcP" style="${col(1)};${spr('colB', wide)}"></div><div class="bcP" style="left:${SIDE.x}px;top:${SIDE.y}px;width:${SIDE.w}px;height:${SIDE.h}px;${spr('side', SIDE.w)}"></div>
${hubs}<canvas id="bcMeter" width="1178" height="${H}" aria-hidden="true"></canvas>
${[...ZONES, ['spare']].map(([k], i) => { const c = UNITS.SEL.c[i], n = t4(UI.z[k]); return `<span class="tp${long(n) ? ' s' : ''}" style="${at(...px('SEL', c.x, 39.6))};width:${(i === 0 || i === 1 || i === 10 ? 44 : 38.6)}px">${esc(n)}</span>`; }).join('')}
${SILK.map(([u, x, y, s]) => `<span class="sk" style="${at(...px(u, x, y))}">${s}</span>`).join('')}${STRIP.map((s, i) => `<span class="st" style="${at(...px('PRE', 60 + i * 27.6 + 13.4, 13))}">${s}</span>`).join('')}
${CHK.map((s, i) => `<span class="gk" style="${at(...px('CHM', 296 + i * 18.4, 22))}">${s}</span>`).join('')}${DECKK.map((s, i) => `<span class="gk" style="${at(...px('DCK', 133.5 + i * 27, 17))};color:#1d1f22">${s}</span>`).join('')}
${tag3('PDS', 414, 64, UI.t.mPow)}${tag3('PAM', 414, 70, UI.t.aPow)}${no(P1[0] - 34, P1[1], 1)}${no(P2[0] - 34, P2[1], 2)}${no(Z0[0] - 34, Z0[1], 3)}
<span class="tp y" style="${at(FAD.x, SIDE.y + 34)}">${esc(t4(UI.fader))}</span><span class="red" style="${at(FAD.x + 24, fy(70))}"></span>${no(FAD.x + 62, fy(70), 4)}${[0, 2, 4, 6, 8, 10].map(n => `<span class="nu" style="${at(FAD.x - 40, fy(n * 10))}">${n}</span>`).join('')}
<input id="bcFad" type="range" min="0" max="100" value="${BC.fader}" data-st="4" aria-label="${esc(t4(UI.fader))}" data-n="${esc(t4(UI.fader))}" style="${at(FAD.x, FAD.y0 - FAD.len - 13)};height:${(FAD.len + 26).toFixed(1)}px">
<button type="button" class="h" id="bcTest" data-a="talk" data-n="${esc(t4(UI.talk))}" style="${at(SIDE.x + 140 * F1, SIDE.y + SIDE.h - 211 * F1)};width:55px;height:39px">${esc(t4(UI.talk))}</button>
<button type="button" class="h" id="bcAir" data-a="air" data-st="5" data-n="${esc(t4(UI.air))}" style="${at(SIDE.x + 140 * F1, SIDE.y + SIDE.h - 106 * F1)};width:80px;height:80px">${esc(t4(UI.air))}</button>${no(SIDE.x + 140 * F1 - 54, SIDE.y + SIDE.h - 106 * F1, 5)}
${HOTS.map(hot).join('')}
<div class="bcCard"><b>${esc(t4(UI.card))}</b>${[1, 2, 3, 4, 5].map(n => `<button type="button" data-a="go" data-v="${n}" data-step="${n}"><i>${n}</i><span>${esc(t4(UI['s' + n]))}</span></button>`).join('')}</div>
</div></div><div class="bcFoot"><span id="bcMsg" role="status"></span><span id="bcTip" aria-hidden="true"></span></div>`; }
  const fit = () => { if (!root) return; const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, k = Math.max(.42, Math.min(1.25, (innerWidth / ui - 56) / W, (innerHeight / ui - 128) / H)); root.style.setProperty('--k', k.toFixed(4)); };
  // ── 불빛 · 숫자창 · 단추 표시 ──
  const LEDS = PLACE.flatMap(p => unitLeds(p.u).map(e => ({ ...e, u: p.u, i: 0, x: p.x + e.x * p.f, y: p.y + (hm(p.u) - e.y) * p.f, w: e.w * p.f, h: e.h * p.f }))), WIN_ = WINS.filter(w => pl(w[0])).map(([u, id, f, c]) => { const w = UNITS[u].c.find(k => k.id === id), [x, y] = px(u, w.x1, w.y2), k = pl(u).f; return { f, c, x, y, w: (w.x2 - w.x1) * k, h: (w.y2 - w.y1) * k }; });
  const rgba = (c, a) => `rgba(${RGB[c].map(v => Math.round(v * 255)).join(',')},${a.toFixed(3)})`; let glow = null;
  const sprites = () => glow ||= Object.fromEntries(Object.keys(RGB).map(c => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(c, .9)); r.addColorStop(.35, rgba(c, .32)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return [c, cv]; }));
  function paint(now) {
    const s = panelState(BC, { p: power(), air: false, av: false, clock: clock(), S }, now); if (!q) return s; const G = sprites(); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = '#000'; q.fillRect(0, 0, 1178, H); q.globalCompositeOperation = 'lighter';
    for (const e of LEDS) { const v = ledOn(e, s); if (v < .02) continue; const big = e.w > 11; q.globalAlpha = v * (big ? .55 : .8); const gw = e.w * (big ? 2.1 : 5), gh = big ? e.h * 1.7 : gw; q.drawImage(G[e.c], e.x - gw / 2, e.y - gh / 2, gw, gh); q.globalAlpha = v * (big ? .62 : 1); q.fillStyle = rgba(e.c, 1); q.beginPath(); q.roundRect ? q.roundRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h, Math.min(2.5, e.w / 2)) : q.rect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); q.fill(); }
    q.globalAlpha = 1; for (const w of WIN_) { const t = w.f(s); if (t) { q.shadowColor = w.c; q.shadowBlur = 7; drawSeg(q, t, w.x + 4, w.y + 3, w.w - 8, w.h - 6, w.c); q.shadowBlur = 0; } } return s; }
  function sync() {   // 단추의 켜짐 · 순서표 표시 (바뀐 때만 — 글자 · 초점은 그대로)
    if (!root) return; const st = stepOf(BC), n = Math.floor(st), k = [BC.power, !!BC.at, st, [...BC.zones].join(), BC.tape, BC.tout, BC.tun, BC.mon, BC.chm].join('|'); if (k === sig) return; sig = k; const on = (sel, v) => root.querySelectorAll(sel).forEach(e => e.setAttribute('aria-pressed', v ? 'true' : 'false'));
    on('#bcPow', BC.power); on('#bcAmp', !!BC.at); on('#bcTape', BC.tape); on('[data-a=tout]', BC.tout); on('[data-a=tpow]', BC.tun); root.querySelectorAll('[data-ch]').forEach(e => e.setAttribute('aria-pressed', zoneOn(BC.zones, e.dataset.ch) ? 'true' : 'false')); root.querySelectorAll('[data-a=mon]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.v === BC.mon ? 'true' : 'false'));
    const okz = zoneOn(BC.zones, 'all'), done = { 1: BC.power, 2: BC.amp >= 1, 3: BC.power && okz, 4: BC.fader >= NEED, 5: false }; root.querySelectorAll('[data-step]').forEach(e => { const i = +e.dataset.step, d = done[i]; e.classList.toggle('done', !!d && i !== n); e.classList.toggle('now', i === n); const c = e.querySelector('i'), v = d && i !== n ? '✓' : String(i); if (c.textContent !== v) c.textContent = v; if (i === n) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
    $q('#bcAir')?.classList.toggle('on', st === 5); root.querySelectorAll('.bcHub.a').forEach(e => e.classList.toggle('go', BC.tape)); }
  function loop(now = performance.now()) {
    if (!root || !host.isConnected || !shown()) { close(); return; }
    if (now - last > 45) { last = now; if (!power() && BC.power) { BC.power = false; BC.at = 0; BC.tape = BC.tun = BC.tout = false; stopChime(); hum(false); guide(); } const a = BC.amp; while (a > 0 && rel < 4 && a >= [.62, .78, .94, 1][rel]) { rel++; snd(rel < 4 ? 'tick' : 'click'); if (rel === 4) guide(); } paint(now); if (msgT && now > msgT) guide(); sync(); }
    BC.raf = requestAnimationFrame(loop); }
  function close() { cancelAnimationFrame(BC.raf); BC.raf = 0; hum(false); stopChime(); if (root) { removeEventListener('resize', fit); root.onclick = root.onpointerover = root.onpointerleave = null; root.removeEventListener('focusin', tip); } root = null; q = null; }
  const tip = e => { const b = e.target.closest && e.target.closest('[data-n]'), t = $q('#bcTip'); if (t) t.textContent = b ? b.dataset.n : ''; };
  function open(el) { close(); host = el; el.innerHTML = html(); root = el; sig = ''; last = 0; rel = BC.amp >= 1 ? 4 : 0; fit(); addEventListener('resize', fit); const cv = $q('#bcMeter'); q = cv && cv.getContext ? cv.getContext('2d') : null;
    el.onclick = e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || !root) return; const f = act[b.dataset.a]; if (f) { f(b.dataset.v != null && b.dataset.a === 'chime' ? +b.dataset.v : b.dataset.v); sync(); } };
    const fd = $q('#bcFad'); if (fd) { fd.oninput = () => { act.fad(fd.value); sync(); }; fd.onchange = () => sync(); }
    el.onpointerover = tip; el.addEventListener('focusin', tip); el.onpointerleave = () => { const t = $q('#bcTip'); if (t) t.textContent = ''; };
    if (BC.at) hum(true); guide(); sync(); BC.raf = requestAnimationFrame(loop); }
  return { open, close, act, sync, paint, fit, hum, squeal, step: () => stepOf(BC), get root() { return root; } };
}
