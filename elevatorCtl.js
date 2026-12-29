// 엘리베이터 제어반 — 그림(THREE) 없이 도는 순수 논리 (tests/elevatorCtl.test.mjs 가 그대로 돌린다)
//   · 운행: 2000년대 초 학교 승강기(분속 60m)의 '승합 전자동' — 가는 방향의 부름을 차례로 받고, 더 없으면 돌아선다. 칸 안 버튼은 여러 층을 기억한다
//   · 속도: 저크(가속도의 변화)를 제한한 출발 → 정속 → 감속 → 착상(천천히 기어서 층에 맞춤) → 로프가 눌리며 3mm 쯤 출렁
//   · 문: 그 층에 서 있을 때만 열린다 · 문틀에 무엇이 걸리면 다시 열린다 · 오래 막으면 경고음 · 열림/닫힘 버튼
//   · 정전(전기 차단기 포함): 비상 제동 → 비상등 · 인터폰 → 전기가 돌아오면 가까운 층으로 기어가 문을 연다. 안 돌아와도 축전지로 9초 뒤 가까운 층까지 간다 — 아무도 영영 갇히지 않는다
//   · 저장: serialize() / restore() — 층 사이에서 저장해도 그 높이에서 이어진다

export const LIFT = Object.freeze({
  V: 1.0, V_GEN: .8,        // 정격 속도 m/s · 발전기 전원일 때
  ACC: .62, DEC: .55, JERK: 1.3, BRAKE: 2.4,
  LEV: .13, CREEP: .11,     // 착상 구간 m · 착상 속도 m/s
  START: .45,               // 문이 다 닫히고 움직이기까지 (문 잠금 확인 · 브레이크 풀림)
  OPEN: 1.7, CLOSE: 2.4,    // 문이 다 열리고 닫히는 시간
  PREOPEN: .55,             // 서고 나서 문이 열리기까지 (도착음 먼저)
  HOLD_CAR: 4.2, HOLD_HALL: 6, HOLD_RE: 3, HOLD_BTN: 6,   // 열린 채 기다리는 시간
  WARN_AT: 14, WARN_EVERY: 1.2,   // 이만큼 막고 서 있으면 경고음
  RESTART: 2.2, V_RESCUE: .32, ARD: 9, V_ARD: .2,   // 복전 뒤 다시 살피는 시간 · 구출 속도 · 축전지 구출
  STEP: 1 / 60,
});
const near0 = (a, b, e = 1e-4) => Math.abs(a - b) < e;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// n 층 수 · fh 층 높이 · f 처음 서 있는 층 · on(ev, data) 알림
export function createLift({ n, fh, f = 0, on = null, cfg = LIFT } = {}) {
  const C = cfg, top = (n - 1) * fh;
  const L = {
    n, fh, y: f * fh, v: 0, a: 0, dir: 0, mode: 'stand',   // stand 층에 섬 · run 운행 · halt 층 사이 멈춤 · rescue 구출 운전
    target: f, at: f, car: new Array(n).fill(false), up: new Array(n).fill(false), down: new Array(n).fill(false),
    door: 0, doorWant: 0, hold: 0, openT: 0, reopens: 0, warnT: 0, startT: 0, preT: 0, haltT: 0, idleT: 0,
    live: true, emg: false, called: false, sag: 0, sagV: 0, lantern: 0,
  };
  const emit = (ev, d) => { if (on) on(ev, d, L); };
  const floorY = i => i * fh;
  const nearest = () => clamp(Math.round(L.y / fh), 0, n - 1);
  const level = () => near0(L.y, floorY(L.at), .004) && (L.mode === 'stand');
  const any = () => { for (let i = 0; i < n; i++) if (L.car[i] || L.up[i] || L.down[i]) return true; return false; };
  // 지금 속도에서 i 층에 부드럽게 설 수 있나 (이미 지나치기 시작한 층은 다음에)
  const canStop = (i, dir) => { const d = (floorY(i) - L.y) * dir; if (d < -.004) return false; const v = Math.abs(L.v); return v < .05 ? d >= -.004 : d > v * v / (2 * C.DEC) + v * .3 + C.LEV; };
  // dir 방향으로 갈 때 다음에 설 층: 가는 방향의 부름 · 칸 안 버튼 중 가장 가까운 층 → 없으면 그쪽 끝의 반대 방향 부름 → 없으면 -1
  function nextIn(dir) {
    const same = dir > 0 ? L.up : L.down, opp = dir > 0 ? L.down : L.up; let far = -1;
    for (let k = 0; k < n; k++) { const i = dir > 0 ? k : n - 1 - k; if ((floorY(i) - L.y) * dir < (Math.abs(L.v) < .05 ? .01 : -.004)) continue; if (!canStop(i, dir)) continue;
      if (L.car[i] || same[i]) return i; if (opp[i]) far = i; }
    return far;
  }
  // 서 있을 때 다음 방향을 고른다 (아까 가던 방향부터)
  function choose() {
    const first = L.dir || (() => { let b = 0, bd = 1e9; for (let i = 0; i < n; i++) if ((L.car[i] || L.up[i] || L.down[i]) && i !== L.at) { const d = Math.abs(i - L.at); if (d < bd) { bd = d; b = Math.sign(i - L.at); } } return b; })();
    if (!first) return -1; for (const d of [first, -first]) { const t = nextIn(d); if (t >= 0) { L.dir = d; return t; } } return -1;
  }
  const more = dir => { for (let i = 0; i < n; i++) if ((i - L.at) * dir > 0 && (L.car[i] || L.up[i] || L.down[i])) return true; return false; };
  // 이 층에서 문이 열릴 때: 칸 안 버튼 · 가는 방향 부름을 끄고, 그쪽에 더 갈 층이 없으면 반대 방향 부름도 받는다
  function serve() {
    const i = L.at, u = L.up[i], d = L.down[i]; let hall = false; L.car[i] = false;
    if (L.dir > 0 && !more(1) && !u) L.dir = d ? -1 : more(-1) ? -1 : 0; else if (L.dir < 0 && !more(-1) && !d) L.dir = u ? 1 : more(1) ? 1 : 0;
    if (!L.dir && (u || d)) L.dir = u && !(d && !more(1) && more(-1)) ? 1 : -1;
    if (L.dir >= 0 && u) { L.up[i] = false; hall = true; } if (L.dir <= 0 && d) { L.down[i] = false; hall = true; }
    if (i === n - 1 && L.dir > 0) L.dir = 0; if (i === 0 && L.dir < 0) L.dir = 0;
    L.lantern = L.dir; return hall;
  }
  function openDoor(hold, why) { if (L.mode !== 'stand') return false; if (L.doorWant !== 1) { L.doorWant = 1; emit(L.door > .02 ? 'reopen' : 'open', { f: L.at, why }); } L.hold = Math.max(L.hold, hold); return true; }
  function closeDoor() { if (L.doorWant === 0) return; L.doorWant = 0; L.hold = 0; emit('close', { f: L.at }); }

  // ── 누르는 것들 ──
  const api = {
    s: L, cfg: C,
    // 칸 안 층 버튼. 'on' 불이 들어옴 · 'here' 지금 이 층(문이 다시 열린다) · 'dead' 전기 없음 · 'bad' 없는 층
    press(i) {
      if (!(i >= 0 && i < n)) return 'bad'; if (!L.live) return 'dead';
      if (L.mode === 'stand' && i === L.at) { openDoor(C.HOLD_CAR, 'here'); return 'here'; }
      if (L.car[i]) return 'on'; L.car[i] = true; L.idleT = 0; if (L.mode === 'stand' && L.hold > 1.6 && L.door >= 1) L.hold = 1.6;   // 층을 고르면 문을 오래 열어 두지 않는다
      return 'on';
    },
    // 승강장 부름 (dir +1 올라감 · -1 내려감)
    hall(i, dir) {
      if (!(i >= 0 && i < n)) return 'bad'; if (i === n - 1) dir = -1; if (i === 0) dir = 1; dir = dir < 0 ? -1 : 1; if (!L.live) return 'dead';
      if (L.mode === 'stand' && L.at === i && (L.door > 0 || L.doorWant || !L.dir || L.dir === dir || !any())) { if (L.startT <= 0 || L.door > 0 || L.doorWant) { if (!L.dir) { L.dir = dir; L.lantern = dir; } openDoor(C.HOLD_HALL, 'hall'); return 'open'; } }
      (dir > 0 ? L.up : L.down)[i] = true; L.idleT = 0; return 'call';
    },
    openBtn() { if (L.mode !== 'stand') return 'moving'; if (!L.live && L.door < .02) L.preT = Math.min(L.preT || .8, .8); openDoor(C.HOLD_BTN, 'btn'); return 'open'; },   // 축전지로도 문은 열린다
    closeBtn() { if (L.mode !== 'stand') return 'moving'; if (!L.live) return 'dead'; if (L.doorWant && L.door > .98) { L.hold = Math.min(L.hold, .12); return 'close'; } if (L.doorWant) { L.hold = 0; L.quick = true; return 'close'; } return 'shut'; },
    // 일행이 타는 동안 문을 잡아 준다 (열려 있을 때만). 한 번에 최대 12초
    hold(sec) { if (L.mode !== 'stand' || !L.doorWant) return false; if (L.openT > 12) return false; L.hold = Math.max(L.hold, sec); return true; },
    alarm() { emit('alarm', {}); return L.mode === 'halt' || L.emg ? 'help' : 'ok'; },
    callAt: (i, dir) => (dir > 0 ? L.up : L.down)[i], lit: i => L.car[i], floor: nearest, level, any,
    moving: () => L.mode === 'run' || L.mode === 'rescue', between: () => L.mode !== 'stand',
    openAt: i => (L.mode === 'stand' && L.at === i ? L.door : 0),
    height: () => L.y + L.sag,
    // 문이 다 닫힌 채 다른 층에 있거나 움직이는 중이면 승강장 문은 절대 열리지 않는다
    tick(dt, env = {}) { let r = Math.min(dt, .25); while (r > 1e-6) { const h = Math.min(C.STEP, r); step(h, env); r -= h; } },
    serialize() { return { v: 1, y: Math.round(L.y * 1000) / 1000, dir: L.dir, at: L.at, open: L.mode === 'stand' && L.doorWant ? 1 : 0, car: bits(L.car), up: bits(L.up), down: bits(L.down) }; },
    restore(d) {
      reset(); if (!d || typeof d !== 'object' || d.v !== 1 || !Number.isFinite(d.y)) return false;
      L.y = clamp(d.y, 0, top); L.at = nearest(); unbits(d.car, L.car); unbits(d.up, L.up); unbits(d.down, L.down); L.dir = Math.sign(d.dir) || 0;
      if (near0(L.y, floorY(L.at), .02)) { L.y = floorY(L.at); if (d.open) { L.door = L.doorWant = 1; L.hold = C.HOLD_CAR; } }
      else { if (!any()) L.car[L.dir ? clamp(L.dir > 0 ? Math.ceil(L.y / fh) : Math.floor(L.y / fh), 0, n - 1) : L.at] = true; L.mode = 'halt'; L.haltT = C.RESTART - .8; L.resume = true; }   // 층 사이: 잠깐 숨을 고르고 가던 길을 간다
      return true;
    },
    // 옛 저장(승강기 칸이 없던 저장) · 순간이동: 칸을 그 층에 놓고 문을 열어 둔다
    putAt(i, open = true) { reset(); L.at = L.target = clamp(i, 0, n - 1); L.y = floorY(L.at); if (open) { L.door = L.doorWant = 1; L.hold = C.HOLD_CAR; } },
    reset() { reset(); },
  };
  const bits = a => a.reduce((s, v, i) => s | (v ? 1 << i : 0), 0), unbits = (b, a) => { for (let i = 0; i < n; i++) a[i] = !!((b | 0) >> i & 1); };
  function reset() { for (let i = 0; i < n; i++) L.car[i] = L.up[i] = L.down[i] = false; Object.assign(L, { v: 0, a: 0, dir: 0, mode: 'stand', door: 0, doorWant: 0, hold: 0, openT: 0, reopens: 0, warnT: 0, startT: 0, preT: 0, haltT: 0, idleT: 0, emg: false, called: false, sag: 0, sagV: 0, lantern: 0, resume: false, ard: false, quick: false, live: true }); L.at = nearest(); L.y = floorY(L.at); L.target = L.at; }

  // ── 한 걸음 ──
  function step(dt, env) {
    const live = env.live !== false;
    // 잠깐(1.2초 안) 깜빡인 것이면 섰다가 가던 길을 마저 간다 (resume)
    if (live !== L.live) { L.live = live; emit(live ? 'power' : 'cut', {}); if (!live) { L.haltT = 0; L.called = false; L.emg = true; } else { L.resume = L.mode === 'halt' && L.haltT < 1.2; L.haltT = 0; if (L.mode === 'stand') { L.emg = false; if (L.doorWant) L.hold = Math.max(1.5, Math.min(L.hold, C.HOLD_CAR)); } } }
    if (L.mode === 'run' && !live) { L.mode = 'halt'; L.haltT = 0; emit('halt', { f: nearest() }); }
    // 로프 출렁임 (서는 순간 · 갑자기 멈춘 순간)
    if (L.sag || L.sagV) { L.sagV += (-L.sag * 260 - L.sagV * 9) * dt; L.sag += L.sagV * dt; if (Math.abs(L.sag) < 2e-5 && Math.abs(L.sagV) < 2e-4) L.sag = L.sagV = 0; }
    if (L.mode === 'run' || L.mode === 'rescue') travel(dt, env); else if (L.mode === 'halt') halted(dt, env); else stand(dt, env);
  }
  function halted(dt, env) {
    if (L.v) { const s = Math.sign(L.v), nv = L.v - s * C.BRAKE * dt; if (nv * s <= 0) { L.sagV = -L.v * .02 - s * .05; L.v = L.a = 0; emit('jolt', {}); } else { L.v = nv; L.y = clamp(L.y + L.v * dt, 0, top); } return; }
    L.haltT += dt; if (!L.called && L.haltT > 1.6 && !L.live) { L.called = true; emit('intercom', { rider: !!env.rider }); }
    if (L.live && L.haltT > C.RESTART) { if (L.resume && any()) { L.resume = false; const t = choose(); if (t >= 0) { go(t); return; } } rescue(false); }
    else if (!L.live && L.haltT > C.ARD) rescue(true);
  }
  function rescue(ard) { L.resume = false; L.at = nearest(); L.target = L.at; const d = floorY(L.at) - L.y; L.mode = 'rescue'; L.ard = ard; L.dirMove = Math.sign(d) || 1; emit('recover', { f: L.at, ard, dir: L.dirMove }); }
  function go(t) { L.target = t; L.dir = Math.sign(floorY(t) - L.y) || L.dir; L.lantern = 0; L.mode = 'run'; L.preT = 0; L.dirMove = L.dir; emit('start', { from: L.at, to: t, dir: L.dir }); }
  function travel(dt, env) {
    const res = L.mode === 'rescue', dir = L.dirMove;
    if (res && !L.ard && !L.live) { L.mode = 'halt'; L.haltT = 0; return; }
    if (!res) { const t = nextIn(dir); if (t >= 0 && (t - L.target) * dir < 0) { L.target = t; } }   // 가는 길에 새로 눌린 층
    const ty = floorY(L.target), d = (ty - L.y) * dir, vmax = res ? (L.ard ? C.V_ARD : C.V_RESCUE) : env.gen ? C.V_GEN : C.V, v = L.v * dir;
    const want = d <= C.LEV ? C.CREEP : Math.min(vmax, Math.sqrt(C.CREEP * C.CREEP + 2 * C.DEC * .86 * (d - C.LEV)));
    const aw = clamp((want - v) * 5, -C.DEC * 1.35, C.ACC); L.a += clamp(aw - L.a, -C.JERK * dt * 2, C.JERK * dt); const nv = clamp(v + L.a * dt, Math.min(v, .02), vmax); L.v = nv * dir;
    const st = Math.min(Math.max(nv, .02) * dt, Math.max(0, d)); L.y += st * dir;
    const fi = nearest(); if (fi !== L.at) { L.at = fi; emit('pass', { f: fi }); }
    if (d - st <= .0015) arrive(dir, res);
  }
  function arrive(dir, res) {
    L.y = floorY(L.target); L.at = L.target; L.sag = 0; L.sagV = dir * Math.abs(L.v) * .35; L.v = L.a = 0; L.mode = 'stand'; L.startT = 0; L.preT = C.PREOPEN; L.idleT = 0; L.emg = !L.live; L.ard = false;
    const hall = serve(); L.hold = hall ? C.HOLD_HALL : C.HOLD_CAR; L.reopens = 0; emit('arrive', { f: L.at, dir: L.lantern, res });
  }
  function stand(dt, env) {
    if (L.preT > 0) { L.preT -= dt; if (L.preT <= 0) { L.preT = 0; openDoor(L.hold || C.HOLD_CAR, 'arrive'); } return; }
    // 정전으로 문 닫힌 칸에 사람이 갇히면 축전지로 연다
    if (!L.live) { L.haltT += dt; if ((env.rider || L.door > .02) && !L.doorWant) { if (L.haltT > 1.8) openDoor(99, 'ard'); else if (!env.block) return; } }
    const block = !!env.block;   // 문틀에 사람 · 물건
    if (L.doorWant) {
      if (L.door < 1) { L.door = Math.min(1, L.door + dt / C.OPEN); if (L.door >= 1) { emit('opened', { f: L.at }); L.openT = 0; } }
      else { L.openT += dt; if (L.live) L.hold -= dt;
        if (block) { L.hold = Math.max(L.hold, .9); if (L.live && L.openT > C.WARN_AT && (L.warnT -= dt) <= 0) { L.warnT = C.WARN_EVERY; emit('warn', { f: L.at }); } }
        else if (L.hold <= 0 && L.live) closeDoor(); }
      if (L.quick && L.door >= 1) { L.quick = false; L.hold = Math.min(L.hold, .12); }
      return;
    }
    if (L.door > 0) {
      if (block) { L.reopens++; openDoor(C.HOLD_RE, 'block'); if (L.reopens >= 3 && L.live) emit('warn', { f: L.at }); return; }
      if ((L.up[L.at] && L.dir >= 0) || (L.down[L.at] && L.dir <= 0)) { serve(); openDoor(C.HOLD_HALL, 'hall'); return; }
      const k = L.door < .12 ? .55 : 1; L.door = Math.max(0, L.door - dt / C.CLOSE * k);   // 맞닿기 직전은 천천히
      if (L.door <= 0) { L.reopens = 0; L.openT = 0; L.lantern = 0; emit('closed', { f: L.at }); }
      return;
    }
    if (!L.live) return;
    if (!any()) { L.startT = 0; L.idleT += dt; if (L.dir && L.idleT > .6) L.dir = 0; return; }
    // 이 층에서 부른 것이 남아 있으면 문부터 연다
    if (L.car[L.at] || (L.up[L.at] && (L.dir >= 0 || !more(L.dir))) || (L.down[L.at] && (L.dir <= 0 || !more(L.dir)))) { if (L.startT <= 0) { serve(); openDoor(C.HOLD_HALL, 'hall'); return; } }
    L.startT += dt; if (L.startT >= C.START) { L.startT = 0; const t = choose(); if (t >= 0) go(t); }
  }
  return api;
}

// 문이 열린 정도(0~1) → 문짝이 움직인 비율: 처음 · 끝은 천천히 (문 기계의 크랭크 움직임)
export const doorEase = k => k <= 0 ? 0 : k >= 1 ? 1 : .5 - .5 * Math.cos(Math.PI * k);
// 층 표시 글자
export const liftFloorText = L => String(L.at + 1);
