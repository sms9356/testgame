// 충돌 상자 도구 (v573 · keep/v573/SPEC.md 3장)
//   ① 돌린 상자 · 원: 기록 { x1, x2, z1, z2, ... } 에 ob = [cx, cz, hx, hz, cos, sin] 이나 cir = [cx, cz, r] 를 덧붙이면 collide() · los() 가 그 모양으로 잰다.
//      x1..z2 는 늘 감싸는 상자로 남고, 모양은 그 안으로 줄인다 → 예전에 막히던 자리가 열릴 수는 있어도 새로 막히는 자리는 없다. 덧붙이지 않은 기록은 예전 식 그대로다
//   ② 칸 찾기표(createColIndex): 바닥 충돌 2,600개를 프레임마다 여러 번 훑던 것을 4m 칸 하나만 본다. 돌려주는 것 · 순서는 예전과 같다
//   ③ 본관 · 별관(R.blocked)은 자리 고르기(무작위 배치 · 조사판 · 길 찾기)에도 쓰이므로, 모양은 주인공이 걷는 순간(R.step)에만 본다
export function pushShape(c, p, r) {
  const o = c.cir; if (o) { const dx = p.x - o[0], dz = p.z - o[1], R = o[2] + r, d2 = dx * dx + dz * dz; if (d2 >= R * R) return; const d = Math.sqrt(d2); if (d < 1e-5) p.x = o[0] + R; else { p.x = o[0] + dx / d * R; p.z = o[1] + dz / d * R; } return; }
  const [cx, cz, hx, hz, cs, sn] = c.ob, dx = p.x - cx, dz = p.z - cz; let x = dx * cs - dz * sn, z = dx * sn + dz * cs; const qx = Math.max(-hx, Math.min(x, hx)), qz = Math.max(-hz, Math.min(z, hz)), ex = x - qx, ez = z - qz, d2 = ex * ex + ez * ez; if (d2 >= r * r) return;
  if (d2 > 1e-9) { const d = Math.sqrt(d2); x += ex / d * (r - d); z += ez / d * (r - d); } else { const l = x + hx, t = z + hz, m = Math.min(l, hx - x, t, hz - z); if (m === l) x = -hx - r; else if (m === hx - x) x = hx + r; else if (m === t) z = -hz - r; else z = hz + r; }
  p.x = cx + x * cs + z * sn; p.z = cz - x * sn + z * cs;
}
// 선분이 모양을 지나가나 (los)
export function rayShape(c, ax, az, dx, dz) {
  const o = c.cir; if (o) { const fx = ax - o[0], fz = az - o[1], a = dx * dx + dz * dz, t = a > 1e-12 ? Math.max(0, Math.min(1, -(fx * dx + fz * dz) / a)) : 0, x = fx + dx * t, z = fz + dz * t; return x * x + z * z <= o[2] * o[2]; }
  const [cx, cz, hx, hz, cs, sn] = c.ob, px = ax - cx, pz = az - cz, X = px * cs - pz * sn, Z = px * sn + pz * cs, U = dx * cs - dz * sn, W = dx * sn + dz * cs; let t0 = 0, t1 = 1;
  if (Math.abs(U) < 1e-9) { if (Math.abs(X) > hx) return false; } else { const a = (-hx - X) / U, b = (hx - X) / U; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
  if (Math.abs(W) < 1e-9) { if (Math.abs(Z) > hz) return false; } else { const a = (-hz - Z) / W, b = (hz - Z) / W; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
  return t0 <= t1;
}
// 원(반지름 r)이 모양에 닿나
export function touchShape(c, x, z, r) {
  const o = c.cir; if (o) return Math.hypot(x - o[0], z - o[1]) < o[2] + r;
  const [cx, cz, hx, hz, cs, sn] = c.ob, dx = x - cx, dz = z - cz, a = Math.max(0, Math.abs(dx * cs - dz * sn) - hx), b = Math.max(0, Math.abs(dx * sn + dz * cs) - hz); return a * a + b * b < r * r;
}

// 칸 찾기표. movers() = 놀이 중에 자리가 바뀌는 기록들(문짝) — 칸에 넣지 않고 늘 함께 본다. 그 밖에 자리가 바뀐 기록은 돌아가며 확인하다가 알아채면 움직이는 쪽으로 옮긴다
export function createColIndex({ cell = 4, reach = 2.5, check = 12, movers = () => null } = {}) {
  const T = new WeakMap(), S = { builds: 0, healed: 0 }, NONE = [];
  const isMover = r => r.leaf || r.guardDoor;
  function build(F, col) { let t = T.get(F); if (!t) T.set(F, t = { moved: new WeakSet() }); t.col = col; t.n = 0; t.last = null; t.m = new Map(); t.mv = []; t.k = 0; t.box = []; t.mn = -1; S.builds++; return t; }
  function add(t, i) { const r = t.col[i]; t.box.push(r, r.x1, r.x2, r.z1, r.z2); if (isMover(r) || t.moved.has(r) || !(r.x2 - r.x1 < 1e4 && r.z2 - r.z1 < 1e4)) { t.mv.push(i); return; }
    const a = Math.floor((r.x1 - reach) / cell), b = Math.floor((r.x2 + reach) / cell), c = Math.floor((r.z1 - reach) / cell), d = Math.floor((r.z2 + reach) / cell);
    for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) { const k = x * 65536 + z; let L = t.m.get(k); if (!L) t.m.set(k, L = []); L.push(i); } }
  function table(F) { const col = F.col, D = movers(F); let t = T.get(F); if (!t || t.col !== col || col.length < t.n || (t.n && col[t.n - 1] !== t.last)) t = build(F, col);
    if (D && D.length !== t.mn) { let bad = false; for (const q of D) if (q.col && !t.moved.has(q.col)) { t.moved.add(q.col); bad = true; } if (bad && t.n) t = build(F, col); t.mn = D.length; }
    if (t.n < col.length) { while (t.n < col.length) add(t, t.n++); t.last = col[t.n - 1]; }
    for (let q = 0; q < check && t.n; q++) { const k = t.k = (t.k + 1) % t.n, r = col[k], o = k * 5, B = t.box; if (B[o] === r && (isMover(r) || t.moved.has(r) || (B[o + 1] === r.x1 && B[o + 2] === r.x2 && B[o + 3] === r.z1 && B[o + 4] === r.z2))) continue; if (B[o] === r) t.moved.add(r); S.healed++; build(F, col); return table(F); }
    return t; }
  // 이 자리의 후보를 기록 순서 그대로 f 에 하나씩 (f 는 인자 하나)
  const at = (t, x, z) => t.m.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell)) || NONE;
  // 예전 colsAt 과 같은 결과를 out 에 담는다
  function near(F, px, pz, foot, stepUp, out) { const t = table(F), A = at(t, px, pz), B = t.mv, col = t.col; out.length = 0; let a = 0, b = 0; while (a < A.length || b < B.length) { const r = col[b >= B.length || (a < A.length && A[a] < B[b]) ? A[a++] : B[b++]];
      if (r.off || (r.h != null && r.h <= foot + stepUp) || (r.y0 != null && foot + 1.5 < r.y0) || (r.maxY != null && foot > r.maxY)) continue; if (px > r.x1 - 2.5 && px < r.x2 + 2.5 && pz > r.z1 - 2.5 && pz < r.z2 + 2.5) out.push(r); } return out; }
  // 예전 supportAt 과 같은 결과
  function support(F, x, z, foot, stepUp) { const t = table(F), col = t.col; let s = 0; for (let w = 0; w < 2; w++) { const L = w ? t.mv : at(t, x, z); for (let i = 0; i < L.length; i++) { const r = col[L[i]]; if (r.h != null && r.h <= foot + stepUp && r.h > s && x > r.x1 - .1 && x < r.x2 + .1 && z > r.z1 - .1 && z < r.z2 + .1) s = r.h; } } return s; }
  // 상자 범위에 걸치는 기록 (강체용 · pad = 움직이는 문짝에 더 두는 여유)
  function box(F, x1, x2, z1, z2, pad, f) { const t = table(F), col = t.col, a = Math.floor(x1 / cell), b = Math.floor(x2 / cell), c = Math.floor(z1 / cell), d = Math.floor(z2 / cell), hit = r => r.x2 > x1 && r.x1 < x2 && r.z2 > z1 && r.z1 < z2; let last = -1;
    if (a === b && c === d) { for (const i of at(t, x1, z1)) if (hit(col[i])) f(col[i]); } else { const L = []; for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) for (const i of t.m.get(x * 65536 + z) || NONE) if (hit(col[i])) L.push(i); L.sort((p, q) => p - q); for (const i of L) { if (i !== last) f(col[i]); last = i; } }
    for (const i of t.mv) { const r = col[i]; if (r.x2 > x1 - pad && r.x1 < x2 + pad && r.z2 > z1 - pad && r.z1 < z2 + pad) f(r); } }
  return { near, support, box, stats: S };
}

// 기록 c 에 모형 자리 m = { x, z, hx, hz, ox, oz, yaw, round } 의 모양을 맞춘다. 다른 물건까지 함께 감싼 상자거나 얻는 것이 적으면 그대로 둔다(false)
export function fitShape(c, m) {
  const cs = Math.cos(m.yaw), sn = Math.sin(m.yaw), cx = m.x + m.ox * cs + m.oz * sn, cz = m.z - m.ox * sn + m.oz * cs, A = Math.abs(cs), B = Math.abs(sn), W = c.x2 - c.x1, D = c.z2 - c.z1, area = W * D, mx = (c.x1 + c.x2) / 2, mz = (c.z1 + c.z2) / 2;
  if (Math.hypot(cx - mx, cz - mz) > .3 || c.ob || c.cir) return false;
  if (m.round) { const r = Math.min(Math.max(m.hx, m.hz), cx - c.x1, c.x2 - cx, cz - c.z1, c.z2 - cz); if (r < .05 || r < Math.min(m.hx, m.hz) * .75 || area - Math.PI * r * r < .02 || W > 2 * m.hx * 1.5 + .1 || D > 2 * m.hz * 1.5 + .1) return false; c.cir = [cx, cz, r]; return true; }
  let hx = m.hx, hz = m.hz; const HX = Math.min(cx - c.x1, c.x2 - cx), HZ = Math.min(cz - c.z1, c.z2 - cz), wx = A * hx + B * hz, wz = B * hx + A * hz; if (W > 2 * wx + .24 || D > 2 * wz + .24) return false;   // 상자가 모형보다 훨씬 크다 = 옆 물건도 감싼다
  const k = Math.min(1, HX / wx, HZ / wz); if (!(k > .72)) return false; hx *= k; hz *= k; if (area - 4 * hx * hz < .03) return false; c.ob = [cx, cz, hx, hz, cs, sn]; return true;
}
export const ROUND = /(^|_)CELG$/;   // 바닥 자취가 둥근 모형 (지구본)
const off5 = y => { const a = Math.abs(((y * 180 / Math.PI) % 90 + 90) % 90), d = Math.min(a, 90 - a); return d >= 5; };
// 모형 목록 list(건물 좌표 { name, x, y, z, ry, s | v })에서 돌아간 것을 골라 같은 자리 기록에 모양을 붙인다. top(c) · bot(c) = 기록의 높이 범위
export function fitAll(...a) { const g = fitSteps(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// 같은 일을 조각내어 (놀이 중에 하면 한 번에 90ms 안팎이라 화면이 멈칫한다)
export function* fitSteps(list, cols, bounds, { bot, top }) {
  const G = new Map(); for (const c of cols) { if (c.off || c.leaf || c.guardDoor || c.x2 - c.x1 > 3 || c.z2 - c.z1 > 3) continue; const k = Math.floor((c.x1 + c.x2) / 2) * 4096 + Math.floor((c.z1 + c.z2) / 2); (G.get(k) || G.set(k, []).get(k)).push(c); }
  yield 'fit'; let n = 0, k0 = 0; const got = []; for (const q of list) { if (++k0 % 60 === 0) yield 'fit'; const b = bounds[q.name], round = ROUND.test(q.name); if (!b || q.rx || q.rz || (!round && !off5(q.ry || 0))) continue; const v = q.v || [q.s || 1, q.s || 1, q.s || 1], m = { x: q.x, z: q.z, hx: (b[3] - b[0]) / 2 * v[0], hz: (b[5] - b[2]) / 2 * v[2], ox: (b[0] + b[3]) / 2 * v[0], oz: (b[2] + b[5]) / 2 * v[2], yaw: q.ry || 0, round }, y1 = q.y + b[1] * v[1], y2 = q.y + b[4] * v[1];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of G.get((Math.floor(q.x) + i) * 4096 + Math.floor(q.z) + j) || []) { if (Math.min(top(c), y2) - Math.max(bot(c), y1) < Math.min(.3, (y2 - y1) * .5) || !fitShape(c, m)) continue; n++; got.push([q.name, c]); } }
  return { n, got };
}
// 본관 · 별관: 상자로는 막혔지만 모양으로는 비어 있는 자리면, 그 상자만 잠깐 끄고 예전 판정을 다시 묻는다. inStep 밖에서는 예전 답 그대로
export function refineBlocked(R) {
  const L = []; for (const b of R.BLD) { const s = b.col ? b.col.filter(c => c.ob || c.cir) : []; if (s.length) L.push([b, s]); } if (!L.length || R._shaped) return 0; R._shaped = true;
  const base = R.blocked, step = R.step, lift = []; let on = false;
  R.blocked = (x, z, y, r) => { if (!base.call(R, x, z, y, r)) return false; if (!on) return true; lift.length = 0;
    for (const [b, s] of L) { const [lx, lz] = b.toLocal(x, z); for (const c of s) if (!c.off && lx + r > c.x1 && lx - r < c.x2 && lz + r > c.z1 && lz - r < c.z2 && !touchShape(c, lx, lz, r)) lift.push(c); }
    if (!lift.length) return true; for (const c of lift) c.off = true; const v = base.call(R, x, z, y, r); for (const c of lift) c.off = false; return v; };
  R.step = (P, px, pz) => { on = true; try { return step(P, px, pz); } finally { on = false; } };
  return L.reduce((a, q) => a + q[1].length, 0);
}
