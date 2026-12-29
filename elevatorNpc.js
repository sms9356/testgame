// 민아가 주인공을 따라 엘리베이터를 타고 내리는 걸음 (순수 논리 · tests/elevatorNpc.test.mjs)
//   좌표는 승강기 기준: x = 문 가운데에서 옆으로, u = 바깥벽 겉면에서 복도 쪽(+). 칸 안은 u −1.70 ~ −.20
//   off 평소(길찾기가 맡음) → go 문 앞으로 → in 칸 안 구석으로 → ride 함께 감 → out 내리기 → off
export const SLOTS = [[-.46, -1.36], [.46, -1.36], [.46, -.56], [-.46, -.56]];   // 칸 안에 설 자리 (구석 넷)
const FRONT = .86, OUTU = 1.25, SP = 1.35;
export const createRider = () => ({ st: 'off', x: 0, u: 0, yaw: 0, v: 0, slot: -1, t: 0 });
const slotFor = (px, pu, prev = -1, taken = -1) => { let b = 0, bd = -1; SLOTS.forEach(([x, u], i) => { if (i === taken) return; const d = Math.hypot(x - px, u - pu) + (i === prev ? .25 : 0) - (i > 1 ? .22 : 0); if (d > bd) { bd = d; b = i; } }); return b; };
function walk(N, tx, tu, dt, sp = SP) { const dx = tx - N.x, du = tu - N.u, d = Math.hypot(dx, du); N.v += (Math.min(sp, d * 3.2) - N.v) * Math.min(1, dt * 7); if (d < .03) { N.x = tx; N.u = tu; N.v = 0; return true; } const s = Math.min(d, N.v * dt); N.x += dx / d * s; N.u += du / d * s; turn(N, Math.atan2(dx, du), dt, 7); return false; }
function turn(N, y, dt, r = 3.4) { const e = Math.atan2(Math.sin(y - N.yaw), Math.cos(y - N.yaw)); N.yaw += Math.sign(e) * Math.min(Math.abs(e), r * dt); }
// S: { px, pu 주인공 · rider 주인공이 칸 안 · open 문 열린 정도 · stand 층에 서 있음 · mx, mu, myaw 민아의 지금 자리(off 일 때) · same 같은 층 · clear 문 앞까지 곧은 길이 비었나 · wait 다른 일행이 문을 지나는 중 · taken 다른 일행이 맡은 구석 }
//   돌려주는 것: { on 이 걸음이 민아를 맡는가 · aboard 칸 바닥에 섬 · hold 문을 잡아 둘 것인가 · block 문틀에 있나 }
export function stepRider(N, dt, S) {
  N.t += dt; const out = { on: true, aboard: false, hold: false, block: false };
  if (N.st === 'off') {
    if (!S.rider || !S.same) return { on: false, aboard: false, hold: false, block: false };
    const d = Math.hypot(S.mx, S.mu - .3); out.hold = S.stand && S.open > 0 && d < 7; if (!S.stand || !S.clear || d > 3.4) return { ...out, on: false };   // 아직 멀다: 길찾기가 문 앞까지 데려온다
    N.x = S.mx; N.u = S.mu; N.yaw = S.myaw; N.v = 0; N.st = N.u < .2 ? 'in' : 'go'; N.t = 0; N.slot = slotFor(S.px, S.pu, -1, S.taken ?? -1);
  }
  if (N.st === 'go') {   // 문 앞. 문이 닫혀 버렸으면(칸이 떠남) 그만둔다
    out.hold = S.open > 0; if (!S.stand || (S.open <= 0 && N.t > 1.5) || !S.rider) { N.st = 'off'; return { ...out, on: false, hold: false }; }
    if (S.wait) { N.v = 0; turn(N, Math.PI, dt); return out; }   // 한 사람씩 지난다
    if (N.u > .55 && Math.abs(N.x) > .16) walk(N, 0, Math.max(FRONT, Math.min(N.u, 1.4)), dt); else if (S.open > .8) N.st = 'in'; else { N.v = 0; turn(N, Math.PI, dt); }
  }
  if (N.st === 'in') {
    out.hold = true; const [sx, su] = SLOTS[N.slot]; if (N.u > -.42) { const f = Math.max(0, Math.min(1, (N.u + .42) / .4)); if (S.open < .7 && N.u > -.1) { N.v = 0; turn(N, Math.PI, dt); if (S.open <= 0 && !S.stand) { N.st = 'off'; return { ...out, on: false, hold: false, block: false }; } } else walk(N, f > 0 ? Math.max(-.14, Math.min(.14, N.x)) : N.x, -.50, dt); if (N.u < -.40) N.x += 0; }
    else if (walk(N, sx, su, dt)) { N.st = 'ride'; N.t = 0; }
    out.aboard = N.u < -.12; out.block = N.u > -.44 && N.u < .45; if (N.u < -.40 && N.st === 'in') out.hold = false; return out;
  }
  if (N.st === 'ride') {
    out.aboard = true; const pd = Math.hypot(S.px - N.x, S.pu - N.u);
    if (S.rider && pd < .42 && N.t > .8) { const k = slotFor(S.px, S.pu, N.slot, S.taken ?? -1); if (k !== N.slot) { N.slot = k; N.st = 'in'; N.t = 0; } }
    N.v = 0; turn(N, S.rider ? Math.atan2(S.px - N.x, S.pu - N.u) * .35 : 0, dt);   // 문 쪽을 보다가 주인공 쪽으로 살짝
    if (!S.rider && S.stand && S.pu > .62) { out.hold = true; if (S.open > .8 && !S.wait) { N.st = 'out'; N.t = 0; } }
    return out;
  }
  if (N.st === 'out') {
    if (S.rider && N.u < -.3) { N.st = 'in'; N.slot = slotFor(S.px, S.pu, -1, S.taken ?? -1); return { ...out, aboard: true }; }   // 마음이 바뀌어 다시 탔다
    out.hold = true; if (S.open < .6 && N.u < -.1) { N.v = 0; out.aboard = true; return out; }
    if (N.u < -.30 && Math.abs(N.x) > .13) walk(N, Math.sign(N.x) * .10, Math.max(N.u, -.56), dt); else if (walk(N, Math.max(-.12, Math.min(.12, N.x)) + (N.u > .5 ? (S.px > 0 ? -.35 : .35) : 0), OUTU, dt) || N.u > OUTU - .05) { N.st = 'off'; N.t = 0; return { ...out, hold: false, done: true }; }
    out.aboard = N.u < -.12; out.block = N.u > -.44 && N.u < .45;
  }
  return out;
}
