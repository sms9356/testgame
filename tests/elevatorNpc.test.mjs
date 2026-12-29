// 민아가 따라 타고 내리는 걸음: 문이 열렸을 때만 문을 지나고, 벽 · 주인공을 뚫지 않고, 문을 붙잡아 준다
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRider, stepRider, SLOTS } from '../elevatorNpc.js'; import { createLift } from '../elevatorCtl.js';
import { DIM as D } from '../rebuild/elevator08.js';

function sim(script, { mx = 1.1, mu = 2.2, f = 0 } = {}) {
  const L = createLift({ n: 4, fh: 3.6, f }), N = createRider(), W = { px: .1, pu: 1.6, mx, mu, myaw: 0, log: [], floor: f }, dt = 1 / 50; let t = 0;
  while (t < 90) { const act = script(t, W, L, N); if (act === 'end') break;
    const rider = W.pu < -.18, S = { px: W.px, pu: W.pu, rider, open: L.openAt(L.floor()), stand: L.s.mode === 'stand', mx: W.mx, mu: W.mu, myaw: 0, same: true, clear: true }, r = stepRider(N, dt, S);
    if (r.on) { const ou = W.mu, ox = W.mx; W.mx = N.x; W.mu = N.u; assert.ok(Math.hypot(W.mx - ox, W.mu - ou) < .06, '튀었다'); if (W.mu < .30 && W.mu > -.30) { assert.ok(S.open > .5, `닫힌 문을 지났다 ${S.open}`); assert.ok(Math.abs(W.mx) < D.DW - .2, '문설주에 닿았다 ' + W.mx); } if (W.mu < -.3) assert.ok(Math.abs(W.mx) < D.W - .22 && W.mu > D.D2 + .22, '칸 벽'); if (W.mu <= .3 && W.mu > -.05) assert.equal(L.s.mode, 'stand'); }
    if (r.hold) L.hold(1.2); L.tick(dt, { rider, block: r.block || (W.pu > -.42 && W.pu < .45) }); W.st = N.st; t += dt; }
  return { L, N, W, t };
}
test('주인공이 타면 따라 타고, 문은 민아가 탈 때까지 기다렸다가 함께 올라가 내린다', () => {
  let phase = 0, rode = false; const r = sim((t, W, L, N) => {
    if (phase === 0) { L.hall(0, 1); if (L.openAt(0) >= 1) phase = 1; }
    else if (phase === 1) { W.px = .3; W.pu -= .03; if (W.pu < -.9) { phase = 2; L.press(2); } }
    else if (phase === 2) { if (L.s.mode === 'run') { assert.equal(N.st, 'ride', '민아를 두고 떠났다'); rode = true; } if (rode && L.openAt(2) >= 1) phase = 3; }
    else if (phase === 3) { W.px += (0 - W.px) * .2; W.pu += .03; if (W.pu > 1.6) phase = 4; } else if (N.st === 'off') return 'end'; });
  assert.ok(rode); assert.equal(r.N.st, 'off'); assert.ok(r.t < 60, '시간 ' + r.t); assert.ok(r.W.mu > 1.1, '내려서 복도에 섰다');
});
test('멀리 있으면 두고 간다 (문을 영영 붙잡지 않는다)', () => { let went = false; sim((t, W, L) => { W.pu = -.9; W.px = 0; if (t < .1) { L.openBtn(); L.press(1); } if (L.s.mode === 'run') { went = true; return 'end'; } }, { mx: 9, mu: 1.5 }); assert.ok(went); });
test('칸 안에서 주인공과 겹치지 않는 구석에 선다', () => { for (const [px, pu] of [[0, -.95], [.4, -1.3], [-.4, -1.3], [.4, -.6]]) { const N = createRider(); let last; for (let i = 0; i < 400; i++) last = stepRider(N, .02, { px, pu, rider: true, open: 1, stand: true, mx: 0, mu: 1.2, myaw: 0, same: true, clear: true }); assert.equal(N.st, 'ride'); assert.ok(last.aboard); assert.ok(Math.hypot(N.x - px, N.u - pu) > .55, `${px},${pu}`); } assert.equal(SLOTS.length, 4); });
