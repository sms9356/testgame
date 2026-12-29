// 본관 · 별관 엘리베이터를 새 건물(RBG)에 얹는다: 제어반(elevatorCtl.js) + 생김새(rebuild/elevator08.js) → 딛는 높이 · 충돌 · 버튼 조준 · 화면 갱신
//   소리 · 안내 방송 · 이름표는 game.js 가 R.onElev 로 받아 처리한다. 저장은 R.elevSave() / R.elevLoad()
import { createLift, doorEase } from './elevatorCtl.js?v=573';
import { createRider, stepRider } from './elevatorNpc.js?v=573';
import { buildLift, bakeLiftEnv, DIM as D, LAMP_I, LAMP_Y, liftFree, inShaft, inCarBox, inDoorway, aimButton } from './rebuild/elevator08.js?v=573';

export const LIFT_NOTES = { 본관: ['1학년 교실 · 교무실 · 보건실', '2학년 교실 · 교장실 · 도서실', '3학년 교실 · 진로상담실', '방송실 · 컴퓨터실 · 옥상 계단'], 별관: ['음악실 · 미술실 · 가정실', '과학실 · 영어전용실 · 수학교과실', '무용실 · 밴드부실 · 동아리 전시실'] };
export function installElevators({ THREE, R, MAIN, ANX, LITE = false, webgpu = false }) {
  const FHOF = b => b.spec.FH, LIFTS = [];
  R.elevs = [];
  [['main', MAIN], ['annex', ANX]].forEach(([bid, b]) => {
    if (!b || b.elevX == null) return; const n = b.spec.floors, fh = FHOF(b), v = buildLift({ THREE, b, LITE, webgpu, notes: LIFT_NOTES[b.name] || LIFT_NOTES[bid === 'main' ? '본관' : '별관'] });
    const E = { bid, b, n, fh, v, EX: v.EX, zw: v.zw, phase: 0, light: 1, lit: 1, hall: 1, hallT: 0, fl: 0, rider: false, near: false, npc: {},
      get y() { return E.ctl.s.y; }, get moving() { return E.ctl.between(); }, get door() { return E.ctl.s.door; } };
    E.ctl = createLift({ n, fh, on: (ev, d) => { if (ev === 'jolt' && !(R.elevStill && R.elevStill())) E.jolt = 1; R.onElev && R.onElev(ev, E, E.near, d); } });
    E.local = (x, z) => { const [lx, lz] = b.toLocal(x, z); return [lx - E.EX, lz - E.zw]; }; E.world = (lx, u) => b.toWorld(E.EX + lx, E.zw + u);
    { const [ax, az] = b.toWorld(0, 0), [cx, cz] = b.toWorld(1, 0); E.cos = cx - ax; E.sin = cz - az; }   // 건물이 돌아간 만큼 (시선 · 바라보는 각)
    E.dirL = (dx, dz) => [dx * E.cos + dz * E.sin, -dx * E.sin + dz * E.cos]; E.center = E.world(0, (D.D1 + D.D2) / 2);
    for (let f = 0; f < n; f++) { const [x, z] = E.world(0, D.WALL + .85), [ox, oz] = E.world(0, D.WALL + 1.55); R.elevs.push({ b, f, n, x, z, rbY: f * fh, out: { x: ox, z: oz }, yaw: Math.atan2(-(ox - x), -(oz - z)), E }); }
    LIFTS.push(E);
  });
  R.lifts = LIFTS;
  // 건물 밖으로 나온 승강로 탑 [x1, x2, z1, z2] — 화단 · 나무 · 길가 물건을 심지 않는다
  for (const b of [MAIN, ANX]) if (b && b.elevX != null) for (let f = 0; f < b.spec.floors; f++) (b.root.userData.artAvoid ||= []).push({ x: b.elevX, z: b.layout.zN, y: f * b.spec.FH + 1.5, r: 1.2 });   // 복도 사진 액자(artFrames)가 부름판 · 안내 표지 위에 걸리지 않게
  R.liftTowers = LIFTS.map(E => { const w = D.SHW + D.SHT, p = [E.world(-w, 0), E.world(w, D.SHD - D.SHT)]; return [Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][1], p[1][1])]; });
  const at = (x, z, pad = 0) => { for (const E of LIFTS) { const [lx, u] = E.local(x, z); if (Math.abs(lx) < D.SHW + pad && u > D.SHD - pad && u < D.WALL + 1.2) return { E, lx, u }; } return null; };
  R.liftAt = (x, z) => { const h = at(x, z); return h && inShaft(h.lx, h.u) ? h : null; };   // 승강로 자리 안 (칸 안 포함)
  R.elevRide = (x, z) => { const h = at(x, z); return !!(h && inCarBox(h.lx, h.u) && h.E.ctl.between()); };   // 움직이는 칸 안인가 (칸 벽이 시점과 함께 가므로 모션 블러를 끈다)
  R.inLift = P => { if (!P || P.floor !== 0) return null; const h = at(P.x, P.z); return h && h.u < D.D1 + .03 && inShaft(h.lx, h.u) && Math.abs((P.sh || 0) - h.E.ctl.height()) < 1.3 ? h.E : null; };

  // ── 딛는 높이 · 충돌 ──
  const gA = R.groundAt, bA = R.blocked;
  R.groundAt = (x, z, feet) => { const h = at(x, z); if (h) { const { E, lx, u } = h, H = E.ctl.height();
      if (u < D.D1 + .02 && u > D.SHD) return inShaft(lx, u) && Math.abs(lx) < D.W + .02 && Math.abs(feet - H) < 1.2 ? H : null;
      if (u < D.WALL + .02 && u >= D.D1 + .02) { if (Math.abs(lx) > D.OPEN) return u < 0 ? null : gA(x, z, feet); const f = Math.round(feet / E.fh); return f >= 0 && f < E.n && Math.abs(feet - f * E.fh) < .4 ? f * E.fh : null; } }   // 문지방
    return gA(x, z, feet); };
  const TW = D.SHW + D.SHT;
  R.blocked = (x, z, y, r) => { const h = at(x, z, D.SHT + r); if (h) { const { E, lx, u } = h, a = Math.abs(lx), pass = E.ctl.openAt(Math.round(y / E.fh)) > .5 && Math.abs(y - E.ctl.s.y) < .7;
      if (u < 0 && a < TW + r) return a > D.SHW || u < D.SHD || (u < D.D1 + .02 && Math.abs(y - E.ctl.height()) > 1.2) || !liftFree(lx, u, r, pass);   // 승강로 탑: 칸 안만 설 수 있다 (바깥에서는 벽)
      if (u < D.WALL && a < D.OPEN) return !liftFree(lx, u, r, pass);   // 문틀 (벽 두께)
      if (u < D.WALL + r && a < D.DW) { if (!pass) { if (u - r < D.LAND + .02) return true; } else return bA(x, z, y, Math.min(r, .2)); } }   // 문 앞: 닫힌 문 · 열렸을 때는 어깨를 조금 비튼다
    return bA(x, z, y, r); };
  // 문으로 다가서거나 나설 때 문설주에 어깨가 걸리면 가운데로 살짝 비켜 준다
  R.liftAssist = (P, px, pz) => { const h = at(P.x, P.z); if (!h || Math.abs(h.lx) > .60 || h.u < -.62 || h.u > .72 || Math.abs(h.lx) < .24 || h.E.ctl.openAt(Math.round((P.sh || 0) / h.E.fh)) < .6) return; const [, u0] = h.E.local(px, pz), du = h.u - u0; if (Math.abs(du) < 1e-4 || (du < 0) !== (h.u > -.05)) return;
    const s = Math.min(Math.abs(h.lx) - .235, Math.abs(du) * 1.5) * Math.sign(h.lx), [x, z] = h.E.world(h.lx - s, h.u); P.x = x; P.z = z; };

  R.liftNear = P => { if (!P || P.floor !== 0) return false; const h = at(P.x, P.z); return !!h && h.u < 1.0 && Math.abs(h.lx) < .62 && Math.abs((P.sh || 0) - h.E.y) < 1.3 && (h.u < 0 || h.E.door > 0); };   // 칸 안 · 열린 문 앞: 3인칭 카메라를 접는다
  // ── 버튼 조준 ──
  const near = (x, z, y) => { const h = at(x, z); if (h && h.u < D.D1 + .05 && inShaft(h.lx, h.u)) { const E = h.E; return { inCar: true, E, f: E.ctl.floor(), n: E.n, rbY: E.y }; } let b = null, bd = 1.35; for (const e of R.elevs) { if (Math.abs(e.rbY - y) > 1.2) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b; };
  R.nearElev = near;
  const _o = { x: 0, y: 0, z: 0 }, _d = { x: 0, y: 0, z: 0 };
  // o · d: 눈 자리 · 보는 방향(월드). feet: 발밑 높이 → { e, b(버튼) }
  R.elevAim = (o, d, P) => { const e = near(P.x, P.z, P.sh || 0); if (!e) return null; const E = e.E, [lx, u] = E.local(o.x, o.z), [dx, dz] = E.dirL(d.x, d.z); _o.x = lx; _o.z = u; _o.y = o.y - (e.inCar ? E.ctl.height() : e.rbY); _d.x = dx; _d.y = d.y; _d.z = dz; const b = aimButton(e.inCar ? E.v.CB : E.v.HB[e.f], _o, _d); return { e, b }; };
  // 누르기. 칸 안: { id:'f', f } · open · close · alarm / 승강장: up · down → 제어반의 답
  R.elevPress = (e, b) => { const C = e.E.ctl; e.E.press = b; e.E.pressT = .25; if (!e.inCar) return C.hall(e.f, b.dir ?? (b.id === 'down' ? -1 : 1)); if (b.id === 'f') return C.press(b.f); if (b.id === 'open') return C.openBtn(); if (b.id === 'close') return C.closeBtn(); return C.alarm(); };
  // 예전 방식(글 메뉴 · E / Q): 버튼을 겨누지 않았을 때 · 만지는 화면에서
  R.elevAct = (e, dir) => { const C = e.E.ctl; if (e.inCar) { const nf = C.floor() + dir; if (nf < 0 || nf >= e.n) return 'end'; return C.press(nf) === 'dead' ? 'dead' : 'go'; } return C.hall(e.f, dir); };
  R.elevGo = (e, nf) => { const r = nf >= 0 && nf < e.n ? e.E.ctl.press(nf) : 'bad'; return r === 'here' || r === 'dead' ? r : r === 'bad' ? 'end' : 'go'; };
  R.elevTo = (e, dir) => { const nf = e.f + dir; if (nf < 0 || nf >= e.n) return null; const t = R.elevs.find(q => q.b === e.b && q.f === nf); return { floor: 0, x: t.out.x, z: t.out.z, yaw: t.yaw, sh: t.rbY }; };

  // ── 저장 ──
  R.elevSave = () => Object.fromEntries(LIFTS.map(E => [E.bid, E.ctl.serialize()]));
  // 옛 저장(승강기 칸 없음)이거나 높이가 어긋나면: 칸을 주인공이 선 층에 갖다 놓고 문을 연다. 옛 칸보다 넓어진 벽 속이면 안으로 옮긴다
  R.elevLoad = (d, P) => { for (const E of LIFTS) E.ctl.restore(d && typeof d === 'object' ? d[E.bid] : null); if (P) settle(P); };
  R.elevReset = () => { for (const E of LIFTS) { E.ctl.putAt(0, false); E.npc = {}; } };
  function settle(P) { if (P.floor !== 0) return false; const h = at(P.x, P.z); if (!h || h.u >= .02 || !inShaft(h.lx, h.u, .1)) return false; const { E } = h, y = P.sh || 0;
    if (Math.abs(y - E.ctl.height()) > .35) { E.ctl.putAt(Math.max(0, Math.min(E.n - 1, Math.round(y / E.fh)))); } P.sh = P.shV = E.ctl.height();
    const cx = Math.max(-D.W + .31, Math.min(D.W - .31, h.lx)), cu = Math.max(D.D2 + .31, Math.min(D.D1 - .31, h.u)); if (Math.abs(cx - h.lx) + Math.abs(cu - h.u) > 1e-3 && !(h.u > D.D1 - .31 && Math.abs(h.lx) < .3 && E.door > .5)) { const [x, z] = E.world(cx, cu); P.x = x; P.z = z; } return true; }
  R.elevSettle = settle;

  // ── 일행 태우기 (민아 · 동행 주인공이 하나씩 갖는다. 걸음 규칙은 elevatorNpc.js) ──
  //   tick(dt, P, q) — q: { x, y(층 안 높이), z, yaw(걷는 방향 sin · cos), obj, y0 } → null 이면 평소 길찾기가 맡는다 · 아니면 { x, y, z, yaw, v, aboard, done }
  const straight = (E, mx, mu, y) => { const d = Math.hypot(mx, mu - .86), n = Math.ceil(d / .18); if (mu < .86 && Math.abs(mx) > .3) return false; for (let i = 0; i <= n; i++) { const k = i / Math.max(1, n), [x, z] = E.world(mx * (1 - k), mu + (.86 - mu) * k); if (R.blocked(x, z, y, .18)) return false; } return true; };
  let seq = 0;   // 문을 지나는 차례 (먼저 온 사람부터)
  R.liftRider = id => { const N = createRider(); let E = null, lost = 0, turn = Infinity; const off = () => { if (E) delete E.npc[id]; E = null; N.st = 'off'; lost = 0; turn = Infinity; };
    return { N, off, tick(dt, P, q) {
      if (!P || P.floor !== 0) { off(); return null; } const me = R.inLift(P); if (!E) { if (!me) return null; E = me; } else if (N.st === 'off' && me !== E) { off(); if (!me) return null; E = me; }
      const C = E.ctl, S = C.s, f = C.floor(), [px, pu] = E.local(P.x, P.z), [mx, mu] = E.local(q.x, q.z), [hx, hu] = E.dirL(Math.sin(q.yaw), Math.cos(q.yaw)), same = Math.abs(q.y - S.y) < .5; let o = null; for (const k in E.npc) if (k !== id) o = E.npc[k];
      const st0 = N.st, r = stepRider(N, dt, { px, pu, rider: me === E, open: S.door, stand: S.mode === 'stand', mx, mu, myaw: Math.atan2(hx, hu), same, clear: N.st === 'off' && same && Math.hypot(mx, mu) < 3.8 && straight(E, mx, mu, q.y), wait: !!(o && o.busy && o.turn < turn), taken: o && o.show ? o.slot : -1 });
      if (!r.on && !r.done) { if (r.hold) E.npc[id] = { hold: true }; else delete E.npc[id]; return null; }
      if (N.st === 'ride') turn = Infinity; else if (N.st !== st0 && (st0 === 'off' || N.st === 'out')) turn = ++seq;
      if (N.st === 'ride' && me !== E) { const here = Math.abs((P.sh || 0) - S.y) < 1; if (here && pu > .62 && S.mode === 'stand' && S.door <= 0) C.openBtn(); if (!here || Math.hypot(px, pu) > 14) { if ((lost += dt) > 4) { off(); return null; } } else lost = 0; }   // 주인공이 두고 멀리 갔다 → 평소 길찾기에 돌려준다 (보이지 않을 때 뒤로 온다)
      const [x, z] = E.world(N.x, N.u), dx = Math.sin(N.yaw), du = Math.cos(N.yaw), out = { x, z, y: r.aboard ? C.height() : f * E.fh, yaw: Math.atan2(dx * E.cos - du * E.sin, dx * E.sin + du * E.cos), v: N.v, aboard: r.aboard, done: !!r.done };
      if (r.done) off(); else E.npc[id] = { hold: r.hold, block: r.block, aboard: r.aboard, show: true, turn, busy: N.st === 'out' || (N.st !== 'ride' && N.u > -.55), slot: N.slot, x: N.x, u: N.u, yaw: N.yaw, obj: q.obj || null, y0: q.y0 || 0 }; return out; } }; };
  // 주인공이 칸 안이면 일행이 향할 곳: 그 층(움직이는 중이면 가는 층) 승강장 앞. 길찾기(npcAI · companion)가 쓴다
  R.liftFront = P => { const E = R.inLift(P); if (!E) return null; const S = E.ctl.s, f = S.mode === 'stand' ? S.at : S.mode === 'halt' ? E.ctl.floor() : S.target, [x, z] = E.world(0, 1.15); return { x, z, f, y: f * E.fh }; };

  // ── 환경맵 (렌더러가 생긴 뒤 한 번) ──
  R.elevEnv = pm => { const m = bakeLiftEnv(THREE, pm); for (const E of LIFTS) E.v.setEnv(m); return m; };

  // 승강장 앞 복도가 얼마나 밝은가 (0~1): 그 층 가까운 등만
  const hallLight = E => { const y = (E.rider || !E.pf ? E.ctl.floor() : E.pf) * E.fh, [x, z] = E.world(0, 1.4); let s = 0; for (const l of R.lamps || []) { if (!(l.intensity > 0)) continue; const p = l.position, dy = p.y - y; if (dy < 1.8 || dy > 3.5) continue; const d2 = (p.x - x) ** 2 + (p.z - z) ** 2; if (d2 < 30) s += l.intensity / 1.6 / (1 + d2 / 5); } return Math.min(1, s / 1.15); };
  const _cam = new THREE.Vector3();
  R.elevTick = (dt, P) => {
    for (const E of LIFTS) { const C = E.ctl, S = C.s, v = E.v, in0 = P && P.floor === 0, h = in0 ? at(P.x, P.z) : null, mine = h && h.E === E, sh = P ? P.sh || 0 : 0;
      let rider = !!(mine && h.u < D.D1 + .03 && inShaft(h.lx, h.u));
      if (rider && Math.abs(sh - C.height()) > 1.25) { settle(P); }   // 어떤 까닭으로든 칸 없는 승강로에 서게 됐다 → 칸을 데려온다 (갇히지 않게)
      const live = R.elevLive ? R.elevLive(E.bid) : R._pk !== 0, ns = Object.values(E.npc), npcB = ns.some(q => q.block), door = mine && inDoorway(h.lx, h.u) && Math.abs(sh - S.y) < .8 && h.u < D.LAND + .3 - (S.door > .5 ? 0 : .06);
      E.rider = rider; const d2 = in0 ? Math.hypot(P.x - E.center[0], P.z - E.center[1]) : 1e9; E.pf = in0 && d2 < 40 ? Math.max(0, Math.min(E.n - 1, Math.round(sh / E.fh))) : null; E.near = rider || (d2 < 7.5 && Math.abs(sh - S.y) < 2.5);
      if (ns.some(q => q.hold)) C.hold(1.2);
      C.tick(dt, { live, gen: R._pk != null && R._pk > 0 && R._pk < .95, rider: rider || ns.some(q => q.aboard), block: door || npcB });
      if (rider) { P.sh = P.shV = C.height(); }   // 카메라도 칸과 똑같이 오르내린다 (늦게 따라오면 바닥이 출렁인다)
      // 칸 등: 전기가 오면 형광등처럼 두어 번 깜빡이고 켜진다
      if (S.live !== E._live) { E._live = S.live; E.fl = S.live ? .9 : 0; } if (E.fl > 0) E.fl -= dt; const on = !S.live ? 0 : E.fl > 0 ? R.elevCalm && R.elevCalm() ? Math.min(1, 1 - E.fl / .9) : (E.fl > .62 ? .0 : E.fl > .52 ? .7 : E.fl > .34 ? .05 : E.fl > .24 ? .85 : .25) : 1; E.light = on;
      E.emgK = (E.emgK || 0) + ((S.live ? 0 : 1) - (E.emgK || 0)) * Math.min(1, dt * (S.live ? 9 : 3)); if (E.emgK < .01 && S.live) E.emgK = 0;
      if ((E.hallT -= dt) <= 0) { E.hallT = .25; E.hall = hallLight(E); } const st = v.st; st.hall += (E.hall - st.hall) * Math.min(1, dt * 6); if (st.light !== on || st.emg !== E.emgK || Math.abs(st.hall - (E._h0 ?? -1)) > .002) { st.light = on; st.emg = E.emgK; E._h0 = st.hall; v.levels(); }
      // 문 · 칸 자리
      const k = doorEase(S.door), jy = E.jolt ? Math.sin(E.jolt * 40) * .004 * E.jolt : 0; if (E.jolt) { E.jolt -= dt * 2.6; if (E.jolt < 0) E.jolt = 0; }
      v.car.position.y = C.height() + jy; v.lamp.position.y = LAMP_Y + C.height(); v.carL.position.x = -D.DW * k; v.carR.position.x = D.DW * k;
      for (let i = 0; i < E.n; i++) { const q = i === S.at && S.mode === 'stand' ? D.DW * k : 0, l = v.landing[i]; if (l.R.position.x !== q) { l.L.position.x = -q; l.R.position.x = q; } }
      for (const q of ns) if (q.aboard && q.obj) q.obj.position.y = q.y0 + C.height();   // 일행의 발도 칸 바닥에 붙인다 (일행은 칸보다 먼저 계산된다)
      const see = rider || (S.door > 0 && d2 < 45 && Math.abs(sh - S.y) < 4.2); if (v.car.visible !== see) v.car.visible = see;
      const li = !see ? 0 : rider ? 1 : Math.min(1, S.door * 1.3); v.lamp.intensity = li * (on * LAMP_I + E.emgK * .32); v.lamp.color.setHex(on > 0 ? 0xfff6e6 : 0xffd9a0);
      // 버튼 불 · 층 표시
      if (E.pressT > 0) E.pressT -= dt; const pid = E.pressT > 0 && E.press ? E.press.id : ''; for (const id in v.rings) { const f = +id - 1; v.setRing(v.rings[id], S.live && (f >= 0 ? S.car[f] || (pid === 'f' && E.press.f === f) : pid === id)); }
      for (let i = 0; i < E.n; i++) { const r = v.landing[i].rings; if (r.up) v.setRing(r.up, S.live && S.up[i]); if (r.down) v.setRing(r.down, S.live && S.down[i]); }
      const dir = S.mode === 'run' || S.mode === 'rescue' ? S.dirMove : S.lantern; E.phase += dt * (S.mode === 'run' ? 6 : 0); v.display({ text: S.live || S.emg && S.mode === 'rescue' ? String(S.at + 1) : S.mode === 'halt' && Math.floor(S.haltT * 1.4) % 2 ? '-' : 'E', arrow: dir || 0, phase: E.phase, on: S.live || S.mode !== 'stand', emg: !S.live });
      // 거울 (칸이 보일 때만)
      if (see && v.mirror.u) { const u = v.mirror.u, cam = R.elevCam; if (cam) { cam.getWorldPosition(_cam); const [cx, cu] = E.local(_cam.x, _cam.z); u.uCam.value.set(cx, _cam.y - v.car.position.y - (R.group ? R.group.position.y : 0), cu); cam.getWorldDirection(_cam); const [a, b] = E.dirL(_cam.x, _cam.z); u.uFd.value.set(a, _cam.y, b); }
        u.uL.value = on; u.uE.value = E.emgK; u.uDoor.value = k; u.uHall.value = st.hall * .8 + .04; u.uFlash.value = P && P.light && in0 && (rider || (mine && h.u < 2)) ? 1 : 0;
        const p0 = u.uP.value[0], p1 = u.uP.value[1], ry = Math.atan2(E.sin, E.cos); if (mine && in0 && h.u < 4) p0.set(h.lx, (P.yaw || 0) + ry, h.u, 1.65 - (P.crouchK || 0) * .5); else p0.w = 0; const q1 = ns.find(q => q.show); if (q1) p1.set(q1.x, q1.yaw + Math.PI, q1.u, 1.58); else p1.w = 0; }
    }
  };
  return LIFTS;
}
