// 물리 엔진이 딛고 부딪히는 고정 세계 (v574 · physWorld.js 가 깨어 있는 물건 둘레만 가져다 쓴다)
//   · 벽 · 가구는 게임의 충돌 기록을 그대로 쓰고(physProps.js), 여기서는 기록에 없는 것만 만든다: 층마다 바닥판 · 계단 디딤판 · 바깥 땅 · 연못과 수영장 바닥 · 승강기 칸과 문 · 돌아가는 문짝
//   · 만든 상자 하나 = { c(가운데), h(반 크기), R(축 9) }. upd 가 있으면 움직이는 것(매 걸음 자리를 다시 묻는다. false 면 잠깐 없는 것)
import { DIM as D } from './rebuild/elevator08.js?v=581';
const I9 = [1, 0, 0, 0, 1, 0, 0, 0, 1], TH = .22, CELL = 4, SUB = .5;
export const mk = (x1, x2, y1, y2, z1, z2) => ({ c: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2], h: [(x2 - x1) / 2, (y2 - y1) / 2, (z2 - z1) / 2], R: I9 });
// 걷는 면 하나 → 상자들. 높이가 일정하면 판 하나, 계단이면 디딤판마다 하나, 비탈이면 15cm 폭 조각
export function walkBoxes(w) {
  const h = (x, z) => w.h(x, z), xm = (w.x1 + w.x2) / 2, zm = (w.z1 + w.z2) / 2, e = 1e-4, a = [h(w.x1 + e, w.z1 + e), h(w.x2 - e, w.z1 + e), h(w.x1 + e, w.z2 - e), h(w.x2 - e, w.z2 - e), h(xm, zm)], out = [];
  if (a.every(v => Math.abs(v - a[0]) < 1e-4)) return [mk(w.x1, w.x2, a[0] - TH, a[0], w.z1, w.z2)];
  const alongX = Math.abs(a[1] - a[0]) > Math.abs(a[2] - a[0]), lo = alongX ? w.x1 : w.z1, hi = alongX ? w.x2 : w.z2, at = t => (alongX ? h(t, zm) : h(xm, t)), n = Math.max(8, Math.ceil((hi - lo) / .01)); let s = lo, y = at(lo + 1e-3);
  const push = (p, q, v) => { if (q - p > 1e-3) out.push(alongX ? mk(p, q, v - TH, v, w.z1, w.z2) : mk(w.x1, w.x2, v - TH, v, p, q)); };
  for (let i = 1; i <= n; i++) { const t = lo + (hi - lo) * i / n, v = i === n ? NaN : at(t + 1e-3); if (Math.abs(v - y) < 1e-4) continue; if (v === v && Math.abs(v - y) < .03 && t - s < .15) continue; push(s, t, y); s = t; y = v; }
  return out; }
// 0/1 칸을 큰 네모로 묶는다: g[z][x] = 높이 또는 NaN → [{ x1, x2, z1, z2, y }] (칸 번호)
export function mergeCells(g) { const n = g.length, used = g.map(r => r.map(() => false)), out = []; for (let z = 0; z < n; z++) for (let x = 0; x < g[z].length; x++) { const y = g[z][x]; if (used[z][x] || !(y === y)) continue; const same = (a, b) => !used[b][a] && Math.abs(g[b][a] - y) < .004; let x2 = x + 1; while (x2 < g[z].length && same(x2, z)) x2++; let z2 = z + 1; for (; z2 < n; z2++) { let ok = true; for (let q = x; q < x2; q++) if (!same(q, z2)) { ok = false; break; } if (!ok) break; } for (let b = z; b < z2; b++) for (let a = x; a < x2; a++) used[b][a] = true; out.push({ x1: x, x2, z1: z, z2, y }); } return out; }

// ctx: { RBG, T(건물 → 월드), floors, floorAt(x, z, f), waterAt(x, z, f) → { y, bot } | null, world }
//   slow: 건물 바닥 · 계단을 fill() 로 조금씩 넣는다 (한 번에 하면 수백 ms)
export function createStatics({ RBG, T, floors, floorAt, waterAt, world, slow = false }) {
  const GRID = new Map(), key = (f, a, b) => (f + 2) * 4e6 + (a + 1000) * 2000 + b + 1000, S = { walks: 0, cells: 0, lifts: 0 }, LIFT = [];
  const lay = (f, r) => { const a = Math.floor((r.c[0] - r.h[0]) / CELL), b = Math.floor((r.c[0] + r.h[0]) / CELL), c = Math.floor((r.c[2] - r.h[2]) / CELL), d = Math.floor((r.c[2] + r.h[2]) / CELL); for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) { const k = key(f, x, z); let L = GRID.get(k); if (!L) GRID.set(k, L = []); L.push(r); } };
  // 건물 안 바닥 · 계단
  function* fill() { for (const { b, ox, oz, s } of T) for (const w of b.walk || []) { for (const r of walkBoxes(w)) { r.c[0] = ox + r.c[0] * s; r.c[2] = oz + r.c[2] * s; r.stair = !!w.stair; lay(0, r); S.walks++; } yield 'floor'; } } if (!slow) for (const _ of fill());
  // 승강기: 바닥 · 세 벽 · 천장 · 문 두 짝은 칸과 함께 움직이고, 층마다 승강장 문 두 짝 · 문턱 · 승강로 벽은 제자리
  const lifts = (RBG && RBG.lifts) || []; for (const E of lifts) { const n = E.n, mv = (hx, hy, hz, f) => { const r = { c: [0, 0, 0], h: [hx, hy, hz], R: I9, lift: E }; r.upd = () => { f(r); return true; }; r.upd(); LIFT.push([E, r]); S.lifts++; }, fix = (lx, u, y, hx, hy, hz) => { const [x, z] = E.world(lx, u); LIFT.push([E, { c: [x, y, z], h: [hx, hy, hz], R: I9 }]); }, at = (r, lx, u, y) => { const [x, z] = E.world(lx, u); r.c[0] = x; r.c[1] = y; r.c[2] = z; }, um = (D.D1 + D.D2) / 2, hu = (D.D1 - D.D2) / 2, H = () => E.ctl.height();
    mv(D.W + .02, .06, hu + .02, r => at(r, 0, um, H() - .06)); mv(D.W + .1, .04, hu + .1, r => at(r, 0, um, H() + D.H + .04)); mv(D.W + .1, D.H / 2, .04, r => at(r, 0, D.D2 - .04, H() + D.H / 2)); for (const q of [-1, 1]) { mv(.04, D.H / 2, hu + .1, r => at(r, q * (D.W + .04), um, H() + D.H / 2)); mv((D.W - D.DW) / 2, D.H / 2, .03, r => at(r, q * (D.W + D.DW) / 2, D.D1 + .03, H() + D.H / 2)); mv(D.DW / 2, D.DH / 2, .02, r => at(r, q * (D.DW / 2 + D.DW * E.ctl.s.door * (E.ctl.between() ? 0 : 1)), D.CARD, H() + D.DH / 2)); }
    for (let f = 0; f < n; f++) { const y = f * E.fh; fix(0, D.WALL / 2, y - .06, D.OPEN, .06, D.WALL / 2 + .03); for (const q of [-1, 1]) mv(D.DW / 2 + .02, D.DH / 2, .02, r => at(r, q * (D.DW / 2 + D.DW * E.ctl.openAt(f)), D.LAND, y + D.DH / 2)); }
    const top = n * E.fh + 1, hy = (top + 2) / 2, cy = hy - 1.5; fix(0, D.SHD - .1, cy, D.SHW + .2, hy, .1); for (const q of [-1, 1]) fix(q * (D.SHW + .1), D.SHD / 2, cy, .1, hy, -D.SHD / 2 + .1); fix(0, D.SHD / 2, -1.6, D.SHW + .2, .1, -D.SHD / 2 + .1); }
  // 바깥 땅과 다른 층(지하 등): 4m 칸을 처음 갈 때 만든다. 높이가 다 같으면 판 하나
  const PATCH = new Map(), inB = (x, z) => !!RBG && RBG.inBuilding(x, z);
  function patch(f, a, b) { const k = key(f, a, b); let L = PATCH.get(k); if (L) return L; const g = HALF.k === k ? HALF.g : []; HALF.k = null; L = []; PATCH.set(k, L); S.cells++; const n = CELL / SUB, x0 = a * CELL, z0 = b * CELL; for (let j = g.length; j < n; j++) g.push(rowOf(f, a, b, j));
    for (const q of mergeCells(g)) L.push(mk(x0 + q.x1 * SUB, x0 + q.x2 * SUB, q.y - .5, q.y, z0 + q.z1 * SUB, z0 + q.z2 * SUB)); return L; }
  function rowOf(f, a, b, j) { const n = CELL / SUB, x0 = a * CELL, z0 = b * CELL, Y = floors[f] ? floors[f].y0 || 0 : 0, row = []; for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * SUB, z = z0 + (j + .5) * SUB, e = SUB / 2; if (f === 0 && inB(x, z) && inB(x - e, z - e) && inB(x + e, z - e) && inB(x - e, z + e) && inB(x + e, z + e)) { row.push(NaN); continue; } const w = waterAt && waterAt(x, z, f); row.push(Y + (w ? w.bot : floorAt ? floorAt(x, z, f) : 0)); } return row; }
  // 사람 둘레의 바깥 땅을 미리 한 줄(0.5m)씩 만들어 둔다: 처음 가는 곳에서 물건이 깨도 멈칫하지 않게
  const HALF = { k: null, g: null };
  function ahead(f, x, z) { const a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let i = 0; i < 9; i++) { const c = a + [0, 1, -1, 0, 0, 1, 1, -1, -1][i], d = b + [0, 0, 0, 1, -1, 1, -1, 1, -1][i], k = key(f, c, d); if (PATCH.has(k)) continue; if (HALF.k !== k) { HALF.k = k; HALF.g = []; } HALF.g.push(rowOf(f, c, d, HALF.g.length)); if (HALF.g.length >= CELL / SUB) patch(f, c, d); return; } }
  const hit = (r, x1, x2, y1, y2, z1, z2) => r.c[0] - r.h[0] < x2 && r.c[0] + r.h[0] > x1 && r.c[1] - r.h[1] < y2 && r.c[1] + r.h[1] > y1 && r.c[2] - r.h[2] < z2 && r.c[2] + r.h[2] > z1;
  // 범위에 걸치는 것을 add 에 하나씩. ground = 바깥 땅도
  let stampN = 0; const seen = new WeakMap();
  function near(f, x1, x2, y1, y2, z1, z2, add) { stampN++; const a = Math.floor(x1 / CELL), b = Math.floor(x2 / CELL), c = Math.floor(z1 / CELL), d = Math.floor(z2 / CELL);
    for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) { const L = f === 0 && GRID.get(key(0, x, z)); if (L) for (let i = 0; i < L.length; i++) { const r = L[i]; if (seen.get(r) === stampN || !hit(r, x1, x2, y1, y2, z1, z2)) continue; seen.set(r, stampN); add(r); } if (y1 < 3 || f !== 0) { const G = patch(f, x, z); for (let i = 0; i < G.length; i++) if (hit(G[i], x1, x2, y1, y2, z1, z2)) add(G[i]); } }
    if (f === 0) { for (let i = 0; i < LIFT.length; i++) { const [E, r] = LIFT[i], cx = E.center[0], cz = E.center[1]; if (x2 < cx - 2.6 || x1 > cx + 2.6 || z2 < cz - 2.6 || z1 > cz + 2.6) continue; if (r.upd || hit(r, x1, x2, y1, y2, z1, z2)) add(r); } }
    for (let i = 0; i < OFF.length; i++) if (OFF[i].f === f && hit(OFF[i], x1, x2, y1, y2, z1, z2)) add(OFF[i]); }
  const EXTRA = [], OFF = [], put = r => { EXTRA.push(r); if (r.f === 0) lay(0, r); else OFF.push(r); };   // 물건이 얹힌 가구 윗면처럼 나중에 더하는 판
  // 문짝 기록(본관 · 별관 r.door / 시설 world.facDoors) → 지금 각도의 상자. 모르는 문이면 null
  const FD = new Map(); for (const d of (world && world.facDoors) || []) if (d.col) FD.set(d.col, d);
  const B0 = { c: [0, 0, 0], h: [0, 0, 0], R: new Float64Array(9) };
  const turn = (O, a) => { const c = Math.cos(a), s = Math.sin(a), M = O.R; M[0] = c; M[1] = 0; M[2] = -s; M[3] = 0; M[4] = 1; M[5] = 0; M[6] = s; M[7] = 0; M[8] = c; };
  function leaf(r, k, O) { const d = r.door; if (d && k < T.length) { const { ox, oz, s } = T[k], sl = d.kind === 'slide', a = sl ? 0 : d.dir * d.t01 * Math.PI * .5, c = Math.cos(a), n = Math.sin(a), px = d.px + (sl ? d.dir * d.w * .95 * d.t01 : 0), x = px + d.ox * c + d.oz * n, z = d.pz - d.ox * n + d.oz * c; O.c[0] = ox + x * s; O.c[1] = d.py + d.h / 2; O.c[2] = oz + z * s; O.h[0] = d.axisZ ? d.t / 2 : d.w / 2 - .005; O.h[1] = d.h / 2 - .008; O.h[2] = d.axisZ ? d.w / 2 - .005 : d.t / 2; turn(O, a); return true; }
    const f = FD.get(r), v = f && f.pivot; if (!v || !v.children) return false; let m = f._leaf; if (m === undefined) { m = null; for (const q of v.children) { const g = q.geometry && q.geometry.parameters; if (g && g.height > 1.5) { m = { x: q.position.x, y: q.position.y, z: q.position.z, a: g.width / 2, b: g.height / 2, c: g.depth / 2 }; break; } } Object.defineProperty(f, '_leaf', { value: m, enumerable: false }); } if (!m) return false;
    const a = v.rotation.y, c = Math.cos(a), n = Math.sin(a); O.c[0] = v.position.x + m.x * c + m.z * n; O.c[1] = v.position.y + m.y; O.c[2] = v.position.z - m.x * n + m.z * c; O.h[0] = m.a; O.h[1] = m.b - .01; O.h[2] = m.c; turn(O, a); return Math.abs(O.c[0] - (r.x1 + r.x2) / 2) < 1.2 && Math.abs(O.c[2] - (r.z1 + r.z2) / 2) < 1.2; }   // 묶음이 돌아가 있는 문이면 예전 상자를 쓴다
  const moves = (r, k) => !!(r.upd || r.door || r.leaf || r.guardDoor || FD.has(r));
  function box(r, O) { if (r.upd && r.upd() === false) return false; for (let i = 0; i < 3; i++) { O.c[i] = r.c[i]; O.h[i] = r.h[i]; } for (let i = 0; i < 9; i++) O.R[i] = r.R[i]; return true; }
  return { near, box, leaf, moves, fill, ahead, extra: EXTRA, put, stats: S, patch, lifts, inLift: (x, z) => lifts.some(E => { const [lx, u] = E.local(x, z); return Math.abs(lx) < D.SHW && u > D.SHD && u < D.WALL; }) };
}
