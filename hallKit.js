// 큰 홀 건물(체육관 · 수영장 · 대강당) 설계 도우미 — gymPlan.js · poolPlan.js · audPlan.js 가 함께 쓴다. THREE 를 쓰지 않는다 (CAD · 블렌더 · 시험에서도 읽는다)
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+) · y 위. 건물은 큰 홀(VOL 중 hall)과 낮은 날개로 나뉘고, 방마다 바닥 높이 y · 천장 높이 ce 가 다르다
export const PI = Math.PI, HP = PI / 2;
export const Fa = n => 'fac/SM_FAC_' + n, St = n => 'staff/SM_STF_' + n, Gd = n => 'guard/SM_GRD_' + n, Rm = n => 'room/SM_RM_' + n;
export const RY = { N: 0, S: PI, W: HP, E: -HP };   // 등진 벽 → 돌림 (N 벽에 붙으면 남쪽을 본다)
export const site = S => ({ inside: (x, z, m = 0) => Math.abs(x - S.cx) < S.W / 2 + m && Math.abs(z - S.cz) < S.D / 2 + m, at: (a, dx = 0, dz = 0) => [S.cx + a[0] + dx, S.cz + a[1] + dz] });
export const mkRoom = (id, name, x1, x2, z1, z2, fin, o = {}) => ({ id, name, lvl: 0, fin, y: 0, ce: 3.0, x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, area: (x2 - x1) * (z2 - z1), ...o });
// 개구부: { c 가운데, w 폭, y0, y1, k: door · dbl(양여닫이) · pass · shut(셔터) · iwin(실내 고정창) · stage(무대 앞) · clere(고창), id, into 여는 쪽, hinge }
export const dr = (c, id, o = {}) => ({ c, w: .9, y0: 0, y1: 2.1, k: 'door', id, into: 1, hinge: 1, leaf: 'W', ...o });
export const local = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const half = (w, d, h, ry) => Math.abs(Math.sin(ry)) > .5 ? [d / 2, w / 2, h] : [w / 2, d / 2, h];
export const grid = (xs, zs, r = 0) => xs.flatMap(x => zs.map(z => [x, z, r]));
// 가구 목록 도우미: 방 바닥 높이(y)를 자동으로 얹는다
export function kit(ROOMS, SZ) {
  const KIT = [], roomAt = (x, z, e = 0) => ROOMS.find(r => x > r.x1 - e && x < r.x2 + e && z > r.z1 - e && z < r.z2 + e) || null, room = id => ROOMS.find(r => r.id === id);
  const put = (m, x, z, ry = 0, o = {}) => { const r = o.r === null ? null : o.r ? room(o.r) : roomAt(x, z, .12), { r: _, ...q } = o, e = { m, f: 0, x: +x.toFixed(4), z: +z.toFixed(4), ry, ...q, y: +(((r && r.y) || 0) + (o.y || 0)).toFixed(4) }; KIT.push(e); return e; };
  const at = (n, x, z, ry = 0, t, o = {}) => { const [w, d, h] = SZ[n]; return put(Fa(n), x, z, ry, { c: half(w, d, h, ry), ...(t ? { t } : {}), ...o }); };
  const edge = (r, s) => s === 'N' ? r.z1 : s === 'S' ? r.z2 : s === 'W' ? r.x1 : r.x2, wall = (r, s, u, n = 0) => { const e = edge(r, s) + (s === 'N' || s === 'W' ? n : -n); return s === 'N' || s === 'S' ? [u, e] : [e, u]; };
  const side = (n, id, s, u, t, o = {}) => { const [x, z] = wall(room(id), s, u, SZ[n][1] / 2 + .02 + (o.gap || 0)); return at(n, x, z, RY[s], t, { r: id, ...o }); };
  const hang = (m, id, s, u, y, t, o = {}) => { const [x, z] = wall(room(id), s, u, .004 + (o.n || 0)); return put(m, x, z, RY[s], { r: id, y, ...(t ? { t } : {}), ...o }); };
  // 화장실 칸: 등진 벽 s, 첫 칸 가운데 u0, 칸 n개 (폭 .95 · 깊이 1.45)
  const stalls = (id, s, u0, n, dir = 1) => { const ns = s === 'N' || s === 'S', ry = RY[s], r = room(id); for (let k = 0; k < n; k++) { const u = u0 + dir * k * .95, P = (d, off = 0) => { const [x, z] = wall(r, s, u, d); return ns ? [x + off, z] : [x, z + off]; }, sg = s === 'N' || s === 'W' ? 1 : -1, q = (a, b, h) => ns ? [a, b, h] : [b, a, h];
    { const [x, z] = P(0); put(Fa('TOLT'), x, z, ry, { r: id, c: q(.19, .36, .45), ...(ns ? { cz: sg * .36 } : { cx: sg * .36 }) }); } { const [x, z] = P(1.45); put(Fa('STLF'), x, z, ry, { r: id, c: q(.475, .03, 1.95) }); const [a, b] = local(x, z, ry, -.369, 0); put(Fa('STLD'), a, b, ry, { r: id, t: 'stall' + id + k }); }
    if (k < n - 1) { const [x, z] = P(.72, dir * .475); put(Fa('STSP'), x, z, ry + HP, { r: id, c: q(.02, .70, 1.95) }); } } };
  return { KIT, put, at, wall, side, hang, room, roomAt, stalls };
}
// 충돌 상자 [x1, x2, z1, z2, 옵션] — 게임 · 시험 공용. DECKS = 높인 바닥(올라설 수 있다), STEPS = 디딤판
export function hallCols({ D, WALLS, EXTDOORS, COLS = [], DECKS = [], STEPS = [], KIT, ROOMS, VOIDS = [] }) {
  const W2 = D.W / 2, D2 = D.D / 2, T = D.T, out = [], C = (x1, x2, z1, z2, o = {}) => { if (x2 - x1 > .004 && z2 - z1 > .004) out.push([x1, x2, z1, z2, o]); };
  const split = (a, b, gaps, f) => { for (const [p, q] of gaps.slice().sort((m, n) => m[0] - n[0])) { if (p > a) f(a, p); a = Math.max(a, q); } if (b > a) f(a, b); };
  for (const s of ['N', 'S', 'W', 'E']) { const g = EXTDOORS.filter(e => e.s === s).map(e => [e.c - e.w / 2, e.c + e.w / 2]);
    if (s === 'N' || s === 'S') { const z = s === 'N' ? -D2 : D2 - T; split(-W2, W2, g, (a, b) => C(a, b, z, z + T, { wall: 1 })); } else { const x = s === 'W' ? -W2 : W2 - T; split(-D2, D2, g, (a, b) => C(x, x + T, a, b, { wall: 1 })); } }
  for (const w of WALLS) { const h = w.th / 2, open = w.op.filter(q => ['door', 'dbl', 'pass', 'shut', 'stage'].includes(q.k)).map(q => [q.c - q.w / 2, q.c + q.w / 2]);
    split(w.a, w.b, open, (a, b) => w.ax === 'z' ? C(a, b, w.at - h, w.at + h) : C(w.at - h, w.at + h, a, b)); }
  { const m = EXTDOORS.find(e => e.k === 'main'); if (m) for (const s of [-1, 1]) { const u = m.c + s * (Math.max(2.2, m.w / 2 + 1) - .25), a = u - .13, b = u + .13, p = 1.98, q = 2.24; if (m.s === 'W') C(-W2 - q, -W2 - p, a, b); else if (m.s === 'E') C(W2 + p, W2 + q, a, b); else if (m.s === 'N') C(a, b, -D2 - q, -D2 - p); else C(a, b, D2 + p, D2 + q); } }   // 현관 캐노피 기둥 둘 (tools/tex/hall_shell.py 의 PIL 과 같은 자리)
  for (const c of COLS) C(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r);
  for (const d of DECKS) C(d.x1, d.x2, d.z1, d.z2, { h: d.h, deck: 1 }); for (const s of STEPS) C(s.x1, s.x2, s.z1, s.z2, { h: s.h, deck: 1 });
  for (const v of VOIDS) C(v.x1, v.x2, v.z1, v.z2, v.o || {});
  for (const k of KIT) { if (k.cs) { for (const q of k.cs) C(k.x + q[0], k.x + q[1], k.z + q[2], k.z + q[3], { h: q[4] + k.y }); continue; } if (k.c) { const x = k.x + (k.cx || 0), z = k.z + (k.cz || 0); C(x - k.c[0], x + k.c[0], z - k.c[1], z + k.c[1], { h: k.c[2] + k.y }); } }
  return out;
}
// 칸막이 문 → 경첩 자리 · 여는 각 (dbl 은 두 짝)
export function innerDoors(WALLS) {
  const out = []; for (const w of WALLS) for (const q of w.op) { if (q.k !== 'door' && q.k !== 'dbl') continue; const g = w.th / 2, zAx = w.ax === 'z', n = q.k === 'dbl' ? 2 : 1, lw = (q.w - .06) / n, into = q.into || 1;
    for (let i = 0; i < n; i++) { const h = n === 2 ? (i ? 1 : -1) : q.hinge || 1, u = q.c + h * (q.w - .06) / 2, off = into * (g - .05), base = zAx ? 0 : -HP;   // 문짝 모델은 +x 로 뻗는다: z 벽은 그대로, x 벽은 +z 로
      out.push({ id: q.id + (n === 2 ? i : ''), of: q.id, k: q.k, leaf: q.leaf, y: q.y0 || 0, w: .84, sx: -h * lw / .84, base, hx: zAx ? u : w.at + off, hz: zAx ? w.at + off : u, da: zAx ? into * h * HP : -into * h * HP, px: zAx ? q.c + (n === 2 ? h * lw / 2 : 0) : w.at, pz: zAx ? w.at : q.c + (n === 2 ? h * lw / 2 : 0) }); } }
  return out;
}
