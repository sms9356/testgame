// 구르고 넘어지는 작은 물건 (v573 · keep/v573/SPEC.md 2장): 쓰레기통 · 공 · 스툴 · 고깔 · 표지판 · 병 · 던진 캔
//   · 새 메시를 만들지 않는다: 이미 놓인 InstancedMesh 의 한 칸 행렬만 고쳐 쓴다. 잠든 물건은 계산도 드로콜도 늘리지 않는다
//   · 사람은 막히지 않는다: 처음 움직이는 순간 그 물건의 충돌 상자를 끄고(c.off), 제자리로 돌아오면 다시 켠다
//   · 고르는 것은 규칙(RULES) + 거르기(조사 지점 · 단서 곁 · 문간 · 3학년 2반 · 바닥에 서 있지 않은 것). 자리표(id) = 건물 · 모형 · 처음 자리라서 방이 바뀌어도 모르는 id 는 그냥 버린다
import { createRigid, SPHERE, BOX, CYL, AWAKE, ASLEEP, HELD, FREE } from './rigid.js?v=570';

const PL = { fr: .45, re: .25, snd: 'plastic' };
// lim = 한 층에 몇 개까지 · row = 이만큼(m) 안에 줄지어 선 것은 하나만 · seat = 앉을 자리 목록에서 잠깐 뺀다
export const RULES = {
  'room/SM_RM_BIN': { t: CYL, m: 1.8, lim: 12, row: 1.6, label: '쓰레기통', ...PL }, metal_trash_can: { t: CYL, m: 5, lim: 2, label: '쓰레기통', fr: .4, re: .3, snd: 'metal' },
  'h133/CLS-014': { t: CYL, m: .9, lim: 3, label: '쓰레기통', ...PL }, WetFloorSign_01: { t: BOX, m: 1, lim: 3, label: '미끄럼 주의 표지판', ...PL },
  bleach_bottle: { t: CYL, m: .6, lim: 2, label: '세제 통', ...PL }, multi_cleaner_bottle: { t: CYL, m: .5, lim: 2, label: '세제 통', ...PL }, plunger: { t: CYL, m: .4, lim: 2, label: '뚫어뻥', fr: .6, re: .15, snd: 'soft' },
  milk_crate: { t: BOX, m: 1.2, lim: 1, label: '플라스틱 상자', ...PL }, 'guard/SM_GRD_CONE': { t: CYL, m: .9, lim: 2, label: '고깔', fr: .6, re: .2, snd: 'soft' }, 'guard/SM_GRD_SLPR': { t: BOX, m: .15, lim: 2, label: '슬리퍼', fr: .6, re: .05, snd: 'soft' },
  'room/SM_RM_STOOL': { t: CYL, m: 2.5, lim: 5, seat: 1, label: '의자', fr: .45, re: .15, snd: 'wood' },
  sf_soccer_ball: { t: SPHERE, m: .43, lim: 8, label: '축구공', fr: .5, re: .68, snd: 'ball' }, sf_traffic_cone: { t: CYL, m: .9, lim: 8, label: '고깔', fr: .6, re: .2, snd: 'soft' } };
export const CAN = { t: CYL, r: .033, h: .06, m: .05, label: '빈 캔', fr: .4, re: .35, snd: 'metal' };
const KEEP_ROOM = /3학년 2반/;   // 하늘이네 교실은 손대지 않는다
const R1 = .28, WAKE = .06, LEASH = .3;

// 4×4 (열 우선 · three 와 같은 순서)
const mul = (a, b, o) => { for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3]; return o; };
export const inv = m => { const o = new Float64Array(16), a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10], D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), k = 1 / D; o[0] = (e * i - f * h) * k; o[4] = (c * h - b * i) * k; o[8] = (b * f - c * e) * k; o[1] = (f * g - d * i) * k; o[5] = (a * i - c * g) * k; o[9] = (c * d - a * f) * k; o[2] = (d * h - e * g) * k; o[6] = (b * g - a * h) * k; o[10] = (a * e - b * d) * k; for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]); o[15] = 1; return o; };
const poseM = (o, x, y, z, a, b, c, d) => { o[0] = 1 - 2 * (b * b + c * c); o[1] = 2 * (a * b + c * d); o[2] = 2 * (a * c - b * d); o[4] = 2 * (a * b - c * d); o[5] = 1 - 2 * (a * a + c * c); o[6] = 2 * (b * c + a * d); o[8] = 2 * (a * c + b * d); o[9] = 2 * (b * c - a * d); o[10] = 1 - 2 * (a * a + b * b); o[12] = x; o[13] = y; o[14] = z; o[3] = o[7] = o[11] = 0; o[15] = 1; return o; };

// ctx: { P, RBG, floors, world, scene, index(칸 찾기표), bounds(MODEL_BOUNDS), floorAt(x, z, f), people(add), snd(kind, x, y, z, v), noise(v, x, z, f), low(), calm(), inst(im), seats(), seatsChanged(), eye(o), max }
export function createPhysProps(ctx) {
  const { P, RBG, floors, world, index } = ctx, BLD = RBG ? RBG.BLD : [], FH = RBG ? RBG.MAIN.spec.FH : 3.6;
  const B = [], byId = new Map();   // B[i] = 강체 i 번의 물건
  const T = BLD.map(b => { const [ox, oz] = b.toWorld(0, 0), [ax] = b.toWorld(1, 0); return { b, ox, oz, s: ax - ox < 0 ? -1 : 1 }; });   // 별관은 반 바퀴 돌아가 있다
  const stats = { made: 0, skipped: {}, sounds: 0, recovered: 0 };

  // ── 세계 ──
  const inRb = (x, z) => !!RBG && (RBG.inside(x, z) || RBG.inBuilding(x, z));
  const wallTop = r => (inRb((r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2) ? 3.4 : 40);
  // 상자 종류 k: 0.. = 새 건물 번호 · 20 + 층 = 그 층 바닥 충돌(floors[].col)
  function collect(f, own, x1, x2, y1, y2, z1, z2, o) { const F = floors[f], Y = F.y0 || 0; const add = (r, k, lo, hi) => { if (o.n < o.max && r !== own && hi > y1 && lo < y2) { o.rec[o.n] = r; o.kind[o.n++] = k; } };
      index.box(F, x1, x2, z1, z2, 1.3, r => add(r, 20 + f, Y + (r.y0 ?? -1), Y + (r.h ?? r.maxY ?? wallTop(r))));
      if (f === 0) for (let i = 0; i < T.length; i++) { const { b: q, ox, oz, s } = T[i], a = (x1 - ox) * s, c = (x2 - ox) * s, d = (z1 - oz) * s, e = (z2 - oz) * s; if (q.col) index.box(q, Math.min(a, c), Math.max(a, c), Math.min(d, e), Math.max(d, e), 0, r => add(r, i, r.y1 ?? -99, r.y2 ?? 99)); } }
  const W = {
    gather(x1, x2, y1, y2, z1, z2, o, i) { const b = B[i]; collect(b ? b.f : 0, b ? b.c : null, x1, x2, y1, y2, z1, z2, o); },
    box(r, k, O) { if (r.off) return false; const M = O.R, c = O.c, h = O.h; let x, z, hx, hz, cs = 1, sn = 0; if (r.ob) { x = r.ob[0]; z = r.ob[1]; hx = r.ob[2]; hz = r.ob[3]; cs = r.ob[4]; sn = r.ob[5]; } else { x = (r.x1 + r.x2) / 2; z = (r.z1 + r.z2) / 2; hx = (r.x2 - r.x1) / 2; hz = (r.z2 - r.z1) / 2; }
      let lo, hi; if (k >= 20) { const Y = floors[k - 20].y0 || 0; lo = Y + (r.y0 ?? -1); hi = Y + (r.h ?? r.maxY ?? wallTop(r)); } else { const q = T[k]; lo = r.y1 ?? -99; hi = r.y2 ?? 99; x = q.ox + x * q.s; z = q.oz + z * q.s; }
      c[0] = x; c[1] = (lo + hi) / 2; c[2] = z; h[0] = hx; h[1] = (hi - lo) / 2; h[2] = hz; M[0] = cs; M[1] = 0; M[2] = -sn; M[3] = 0; M[4] = 1; M[5] = 0; M[6] = sn; M[7] = 0; M[8] = cs; return true; },
    // 바닥: 새 건물은 걷는 바닥(계단 · 승강기 구멍은 갈 수 없는 자리), 그 밖은 방 바닥 높이. 5cm 안에서는 지난 답을 다시 쓴다
    ground(p, k, i, o) { const b = B[i], x = p[k], z = p[k + 2]; if (b && Math.abs(b.gx - x) + Math.abs(b.gz - z) < .05) { o[0] = b.gy; return; } const y = groundY(x, z, b ? b.f : 0, b ? b.base : 0); if (b) { b.gx = x; b.gz = z; b.gy = y; } o[0] = y; } };
  function groundY(x, z, f, base) { let g; if (f === 0 && inRb(x, z)) { g = RBG.groundAt(x, z, base + .05); if (g == null) { if (base > .3 || RBG.inBuilding(x, z)) return NaN; g = 0; } } else { if (f === 0 && base > 2 && RBG) return NaN; g = (floors[f].y0 || 0) + (ctx.floorAt ? ctx.floorAt(x, z, f) : 0); } return Math.abs(g - base) > LEASH ? NaN : g; }

  const R = createRigid({ max: ctx.max || 96, world: W }), S = { held: -1, dirty: false, frame: 0, sndT: 0, sndN: 0, recT: 0, good: null, byMe: 0, pend: null, wait: {}, ready: false };

  // ── 물건 만들기 ──
  const skip = k => { stats.skipped[k] = (stats.skipped[k] || 0) + 1; return null; };
  const nearUse = (x, y, z, f, r) => { for (const q of world.items || []) if (!q.taken && q.pos && q.floor === f && Math.hypot(q.pos.x - x, q.pos.z - z) < r && Math.abs(q.pos.y - y) < 1.6) return true; for (const q of world.props || []) { if (q.floor !== f || q.kind === 'room' || q.x == null || Math.hypot(q.x - x, q.z - z) >= r) continue; const py = q.y != null && q.y > 1.7 ? q.y - 1.2 : q.rbY ?? 0; if (Math.abs((f === 0 ? py : (floors[f].y0 || 0)) - y) < 1.8) return true; } return false; };
  const nearWay = (x, z, y, f, r) => { if (f === 0) for (const t of T) if (t.b.doors) for (const d of t.b.doors) { if (Math.abs((d.py ?? d.y ?? 0) - y) > 2.6) continue; const wx = t.ox + d.mx * t.s, wz = t.oz + d.mz * t.s; if (Math.hypot(wx - x, wz - z) < r) return true; } for (const D of world.facDoors || []) if (D.col && f === 0 && (D.col.x1 + D.col.x2) / 2 - x < r && x - (D.col.x1 + D.col.x2) / 2 < r && Math.abs((D.col.z1 + D.col.z2) / 2 - z) < r && Math.abs((D.col.y0 || 0) - y) < 2.6) return true; for (const d of world.doors || []) if (d.floor === f && Math.hypot(d.x - x, d.z - z) < r && Math.abs((d.rbY ?? 0) - (f === 0 ? y : 0)) < 1.6) return true; for (const d of world.doorList || []) if (d.floor === f && f !== 0 && Math.hypot(d.x - x, d.z - z) < r) return true; return false; };
  function shapeOf(rule, name, m) { const q = ctx.bounds[name], v = m.v || [m.s || 1, m.s || 1, m.s || 1]; if (!q) return null; const hx = (q[3] - q[0]) / 2 * v[0], hy = (q[4] - q[1]) / 2 * v[1], hz = (q[5] - q[2]) / 2 * v[2], ox = (q[0] + q[3]) / 2 * v[0], oz = (q[2] + q[5]) / 2 * v[2], bot = q[1] * v[1];
    if (rule.t === SPHERE) { const r = (hx + hy + hz) / 3; return { type: SPHERE, hx: r, hy: r, hz: r, c: [ox, bot + r, oz], bot }; } const h = rule.h ? rule.h / 2 * v[1] : hy; if (rule.t === CYL) { const r = Math.min(hx, hz) * .5 + Math.max(hx, hz) * .5; return { type: CYL, hx: r, hy: h, hz: r, c: [ox, bot + h, oz], bot }; } return { type: BOX, hx, hy: h, hz, c: [ox, bot + h, oz], bot }; }
  // q = { name, rule, x, y, z, yaw(월드), f, m(놓인 자리 기록), id }
  function make(q) {
    const rule = q.rule, sh = shapeOf(rule, q.name, q.m); if (!sh) return skip('크기 모름'); const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), cx = q.x + sh.c[0] * cs + sh.c[2] * sn, cz = q.z - sh.c[0] * sn + sh.c[2] * cs, cy = q.y + sh.c[1], y = q.y + sh.bot, Y0 = floors[q.f].y0 || 0;
    const base = q.f === 0 && inRb(q.x, q.z) ? RBG.groundAt(q.x, q.z, y + .1) : Y0 + (ctx.floorAt ? ctx.floorAt(q.x, q.z, q.f) : 0); if (base == null || Math.abs(y - base) > .06) return skip('바닥에 서 있지 않음');
    if (q.f === 0 && q.y > 1 && !inRb(q.x, q.z)) return skip('시설 2층'); if (nearUse(cx, y, cz, q.f, q.f === 0 && !inRb(q.x, q.z) && rule.lim > 6 ? .45 : .6)) return skip('조사 지점 곁'); if (nearWay(cx, cz, y, q.f, 1)) return skip('문간');
    const room = q.f === 0 && inRb(q.x, q.z) && RBG.roomAt ? RBG.roomAt(q.x, q.z, y + .2) : null; if (room && (KEEP_ROOM.test(room.name || '') || room.type === 'stair')) return skip('방');
    // 제 충돌 상자 찾기 + 다른 것과 겹쳐 있으면 뺀다
    const ex = sh.type === BOX ? Math.abs(cs) * sh.hx + Math.abs(sn) * sh.hz : sh.hx, ez = sh.type === BOX ? Math.abs(sn) * sh.hx + Math.abs(cs) * sh.hz : sh.hx, o = { n: 0, max: 64, rec: [], kind: [] }, O = { c: [0, 0, 0], h: [0, 0, 0], R: new Float64Array(9) }; let c = null, bad = false;
    const i = R.add({ type: sh.type, hx: sh.hx, hy: sh.hy, hz: sh.hz, m: rule.m, fr: rule.fr, re: rule.re, roll: rule.roll }); if (i < 0) return skip('자리 모자람');
    const b = B[i] = { i, id: q.id, name: q.name, rule, f: q.f, base, x: q.x, y: q.y, z: q.z, home: [cx, cy, cz, 0, Math.sin(q.yaw / 2), 0, Math.cos(q.yaw / 2)], c: null, parts: null, mesh: null, moved: false, bad: false, gx: 1e9, gz: 1e9, gy: 0, seat: null, m: q.m };
    collect(q.f, null, cx - ex, cx + ex, y + .02, cy + sh.hy, cz - ez, cz + ez, o);
    for (let k = 0; k < o.n; k++) { const r = o.rec[k]; if (r.off || !W.box(r, o.kind[k], O)) continue; const dx = Math.min(cx + ex, O.c[0] + O.h[0]) - Math.max(cx - ex, O.c[0] - O.h[0]), dz = Math.min(cz + ez, O.c[2] + O.h[2]) - Math.max(cz - ez, O.c[2] - O.h[2]); if (dx <= 0 || dz <= 0) continue;
      if (!c && Math.hypot(O.c[0] - cx, O.c[2] - cz) < .12 && O.h[0] < ex + .16 && O.h[2] < ez + .16 && O.h[0] > ex * .4 && O.h[2] > ez * .4) { c = r; continue; } if (Math.min(dx, dz) > .05) bad = true; }
    if (bad) { R.remove(i); B[i] = null; return skip('다른 상자와 겹침'); }
    b.c = c; R.place(i, ...b.home); byId.set(b.id, b); stats.made++; return b; }
  // 규칙에 맞는 것을 모두 고른다. lists = [{ key, list, f, root, toWorld }] (list 는 건물 좌표)
  function install(lists) {
    const cand = []; for (const L of lists) for (const m of L.list) { const rule = RULES[m.name]; if (!rule || m.t || m.so || m.rx || m.rz) continue; let x = m.x, z = m.z, y = m.y || 0, yaw = m.ry || 0; if (L.T) { x = L.T.ox + m.x * L.T.s; z = L.T.oz + m.z * L.T.s; if (L.T.s < 0) yaw += Math.PI; } y += L.dy || 0;
      cand.push({ name: m.name, rule, m, L, f: L.f, x, y, z, yaw, id: `${L.key}:${m.name}:${m.x.toFixed(2)},${(m.y || 0).toFixed(1)},${m.z.toFixed(2)}` }); }
    const cnt = new Map(), kept = []; cand.sort((a, b) => a.f - b.f || a.y - b.y || a.x - b.x || a.z - b.z);
    for (const q of cand) { const k = q.name + '|' + q.L.key + '|' + q.f + '|' + Math.round(q.y / FH), n = cnt.get(k) || 0; if (n >= q.rule.lim) { skip('층 한도'); continue; } if (byId.has(q.id)) continue; if (q.rule.row && kept.some(b => b.name === q.name && b.f === q.f && Math.abs(b.y - q.y) < 1 && Math.hypot(b.x - q.x, b.z - q.z) < q.rule.row)) { skip('줄지어 선 것'); continue; } const b = make(q); if (!b) continue; b.L = q.L; cnt.set(k, n + 1); kept.push(b); }
    bindAll(); S.ready = true; if (S.pend) { const d = S.pend; S.pend = null; restore(d); } return stats; }

  // ── 그림과 잇기 ──
  const T0 = new Float64Array(16), T1 = new Float64Array(16), po = new Float64Array(7);
  const srcOf = im => (ctx.inst && ctx.inst(im)) || null;
  function bindAll() { const need = new Map(); for (const b of B) if (b && !b.parts && !b.mesh) (need.get(b.name) || need.set(b.name, []).get(b.name)).push(b); if (!need.size) return 0; let n = 0;
    ctx.scene.traverse(im => { if (!im.isInstancedMesh) return; const nm = im.name.startsWith('RBM_') ? im.name.slice(4) : im.name.startsWith('model:') ? im.name.slice(6).replace(/:[^:]*$/, '') : null, L = nm && need.get(nm); if (!L) return; im.updateWorldMatrix(true, false); const w = im.matrixWorld.elements, e = srcOf(im), a = e ? e.src : im.instanceMatrix.array, cnt = e ? e.n : im.count;
      for (let k = 0; k < cnt; k++) { mul(w, a.subarray ? a.subarray(k * 16, k * 16 + 16) : a.slice(k * 16, k * 16 + 16), T0); for (const b of L) { if (Math.abs(T0[12] - b.x) > .03 || Math.abs(T0[14] - b.z) > .03 || Math.abs(T0[13] - b.y) > .3) continue; const iv = inv(poseM(T1, ...b.home)), Bm = mul(iv, T0, new Float64Array(16)); (b.bind ||= []).push({ im, i: k, slot: k, iw: inv(w), B: Bm, M0: Float32Array.from(a.slice(k * 16, k * 16 + 16)), e: null }); } } });
    for (const L of need.values()) for (const b of L) { if (b.bind) { b.parts = b.bind; b.bind = null; n++; } } return n; }
  function write(b, home) { const r = R; if (b.mesh) { r.pose(b.i, po); writeMesh(b); return; } if (!b.parts) return; if (!home) { r.pose(b.i, po); poseM(T1, po[0], po[1], po[2], po[3], po[4], po[5], po[6]); }
    for (const t of b.parts) { if (home) T0.set(t.M0); else { mul(t.iw, mul(T1, t.B, TM), T0); } const im = t.im, a = im.instanceMatrix.array, e = srcOf(im); let s = t.slot;
      if (e) { const o = t.i * 16, ox = e.src[o + 12], oy = e.src[o + 13], oz = e.src[o + 14], at = k => a[k * 16 + 12] === ox && a[k * 16 + 13] === oy && a[k * 16 + 14] === oz; if (!(s < im.count && at(s))) { s = -1; for (let k = 0; k < im.count; k++) if (at(k)) { s = k; break; } if (s >= 0) t.slot = s; } for (let k = 0; k < 16; k++) e.src[o + k] = T0[k]; } else s = t.i;
      if (s >= 0) { for (let k = 0; k < 16; k++) a[s * 16 + k] = T0[k]; im.instanceMatrix.needsUpdate = true; }
      const q = im.boundingSphere; if (q) { const g = im.geometry.boundingSphere, d = Math.sqrt((T0[12] - q.center.x) ** 2 + (T0[13] - q.center.y) ** 2 + (T0[14] - q.center.z) ** 2) + (g ? g.radius : 1); if (d > q.radius) q.radius = d; } } }
  const TM = new Float64Array(16);
  function writeMesh(b) { const m = b.mesh, pr = m.parent; if (!pr) return; const e = pr.matrixWorld.elements; m.position.set(po[0] - e[12], po[1] - e[13], po[2] - e[14]); m.quaternion.set(po[3], po[4], po[5], po[6]); if (b.fixQ) { m.quaternion.multiply(b.fixQ); m.position.sub(b.off.set(0, b.lift, 0).applyQuaternion(m.quaternion)); } }
  // 이미 있는 메시 하나를 물건으로 (던진 캔). 부모는 돌거나 커지지 않은 층 묶음이어야 한다. axis: 메시의 어느 축이 원기둥 축인지 맞추는 회전 · lift: 메시 원점에서 가운데까지
  function adopt(m, rule, { x, y, z, q = [0, 0, 0, 1], v = null, f = 0, fixQ = null, lift = 0, off = null, base = null }) { let i = R.add({ type: rule.t, hx: rule.r, hy: rule.h, m: rule.m, fr: rule.fr, re: rule.re }); if (i < 0) return -1; const g = base ?? (floors[f].y0 || 0) + (f === 0 && ctx.floorAt ? ctx.floorAt(x, z, f) : 0);
    B[i] = { i, id: null, name: 'mesh', rule, f, base: g, x, y, z, home: null, c: null, parts: null, mesh: m, fixQ, lift, off, moved: true, bad: false, gx: 1e9, gz: 1e9, gy: 0 }; R.place(i, x, y, z, ...q); if (R.wake(i) && v) { R.v[i * 3] = v[0]; R.v[i * 3 + 1] = v[1]; R.v[i * 3 + 2] = v[2]; R.w[i * 3] = v[2] / rule.r * .5; R.w[i * 3 + 2] = -v[0] / rule.r * .5; } return i; }
  const drop1 = b => { R.remove(b.i); B[b.i] = null; if (S.held === b.i) S.held = -1; };

  // ── 움직이기 ──
  function stir(b) { if (b.moved) return; b.moved = true; if (b.c) b.c.off = true; if (b.rule.seat && ctx.seats) { const L = ctx.seats(); if (L) { const k = L.findIndex(s => s.floor === b.f && Math.hypot(s.x - b.x, s.z - b.z) < .2 && Math.abs((s.wy ?? s.y) - b.y) < 1.2); if (k >= 0) { b.seat = L[k]; L.splice(k, 1); ctx.seatsChanged && ctx.seatsChanged(); } } } }
  function wake(b) { if (!b.mesh && !b.parts) return false; if (!R.wake(b.i)) return false; stir(b); return true; }
  function goHome(b) { if (b.mesh) return; if (S.held === b.i) S.held = -1; if (R.st[b.i] === HELD) R.drop(b.i); R.sleep(b.i); R.place(b.i, ...b.home); b.base = groundHome(b); b.gx = 1e9; if (b.moved) { b.moved = false; if (b.c) b.c.off = false; if (b.seat) { const L = ctx.seats && ctx.seats(); if (L && !L.includes(b.seat)) { L.push(b.seat); ctx.seatsChanged && ctx.seatsChanged(); } b.seat = null; } } b.bad = false; write(b, true); }
  const groundHome = b => b.f === 0 && inRb(b.x, b.z) ? RBG.groundAt(b.x, b.z, b.y + .1) ?? b.base : (floors[b.f].y0 || 0) + (ctx.floorAt ? ctx.floorAt(b.x, b.z, b.f) : 0);
  const feet = () => (floors[P.floor].y0 || 0) + (P.walkY || 0);
  const Pp = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, on: false, seen: -1 })); let pn = 0;
  const addMan = (x, y, z) => { if (pn >= 8 || !Number.isFinite(x + y + z)) return; const q = Pp[pn++], dx = x - q.x, dz = z - q.z, k = S.dt > 0 ? 1 / S.dt : 0, v = Math.sqrt(dx * dx + dz * dz) * k, fresh = q.seen !== S.frame - 1; q.seen = S.frame; if (fresh || v > 12) { q.vx = q.vz = 0; } else { const l = ctx.calm && ctx.calm() ? 2 : 6, s = v > l ? l / v : 1; q.vx = dx * k * s; q.vz = dz * k * s; } q.x = x; q.y = y; q.z = z; q.on = q.vx * q.vx + q.vz * q.vz > .01; };
  function men() { pn = 0; if (!P.hiding && !P.inElev) addMan(P.x, (floors[P.floor].y0 || 0) + (P.sh || 0) + (P.jy || 0), P.z); if (ctx.people) ctx.people(addMan); let any = false; for (let k = 0; k < pn; k++) { const q = Pp[k], o = k * 8, a = R.ps; a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = R1; a[o + 4] = 1.65; a[o + 5] = q.vx; a[o + 6] = q.vz; a[o + 7] = 1; any = any || q.on; } R.pushers(Math.min(pn, 8)); return any; }
  function touchWake() { for (let i = 0; i < R.S.n; i++) { if (R.st[i] !== ASLEEP) continue; const b = B[i], a = i * 3; if (!b) continue; for (let k = 0; k < pn; k++) { const q = Pp[k]; if (!q.on) continue; const dx = R.p[a] - q.x, dz = R.p[a + 2] - q.z, d = R1 + WAKE + R.rad[i]; if (dx * dx + dz * dz > d * d) continue; if (R.p[a + 1] + R.rad[i] < q.y + .015 || R.p[a + 1] - R.rad[i] > q.y + 1.65) continue; if (dx * q.vx + dz * q.vz <= 0) continue; const l = Math.sqrt(dx * dx + dz * dz) || 1; if (l > R1 + WAKE + R.ext(i, dx / l, 0, dz / l)) continue; if (wake(b)) { S.byMe = k === 0 ? 3 : S.byMe; } break; } } }
  function near(x, z, y, r) { for (let i = 0; i < R.S.n; i++) if (R.st[i] === ASLEEP && B[i] && Math.hypot(R.p[i * 3] - x, R.p[i * 3 + 2] - z) < r + R.rad[i] && Math.abs(R.p[i * 3 + 1] - y) < 2.4) { const b = B[i]; if (b.moved) wake(b); } }
  function doors() { for (const D of world.facDoors || []) if (D.t !== D.target && D.col && P.floor === 0) near((D.col.x1 + D.col.x2) / 2, (D.col.z1 + D.col.z2) / 2, D.col.y0 || 0, Math.max(D.col.x2 - D.col.x1, D.col.z2 - D.col.z1) / 2 + .15); for (const t of T) if (t.b.doors) for (const d of t.b.doors) if (d.t01 !== d.target) near(t.ox + d.mx * t.s, t.oz + d.mz * t.s, d.py ?? d.y ?? 0, (d.w || 1) * .7); }
  // 자리가 나쁜 물건: 문간 · 조사 지점 · 바닥이 없는 곳
  const badSpot = b => { const a = b.i * 3, x = R.p[a], y = R.p[a + 1], z = R.p[a + 2], g = groundY(x, z, b.f, b.base); return !(g === g) || y < g - .1 || nearWay(x, z, g, b.f, .85) || nearUse(x, g, z, b.f, .4); };

  // ── 들기 · 차기 · 던지기 ──
  const look = o => { const c = Math.cos(P.pitch || 0); o[0] = -Math.sin(P.yaw) * c; o[1] = Math.sin(P.pitch || 0); o[2] = -Math.cos(P.yaw) * c; return o; }, dir = [0, 0, 0], hp = [0, 0, 0];
  const ready = () => S.ready && !P.hiding && !P.sitting && !P.inElev;
  // 눈앞의 물건 (다른 조사 대상이 없을 때 부른다)
  function pick() { if (!ready()) return null; if (S.held >= 0) return { held: true, label: B[S.held].rule.label }; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), y = feet(); let best = null, bs = .55; for (let i = 0; i < R.S.n; i++) { const b = B[i]; if (!b || (R.st[i] !== ASLEEP && R.st[i] !== AWAKE) || b.f !== P.floor || (!b.parts && !b.mesh) || (b.mesh && b.mesh.userData.taken)) continue; const a = i * 3, dx = R.p[a] - P.x, dz = R.p[a + 2] - P.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 1.25 + R.rad[i] * .5 || Math.abs(R.p[a + 1] - y) > 1.2) continue; const s = (dx * fx + dz * fz) / Math.max(d, .05) - d * .1; if (s > bs && clear(P.x, y, P.z, R.p[a], R.p[a + 2], .02, d - .3)) { bs = s; best = b; } } return best ? { b: best, label: best.rule.label } : null; }
  // (x,z) 로 곧게 갈 때 벽 · 가구에 닿기 전까지 갈 수 있나 (돌려주는 값: 다 갈 수 있으면 참)
  const LO = { n: 0, max: 64, rec: new Array(64).fill(null), kind: new Int8Array(64) }, BX = { c: new Float64Array(3), h: new Float64Array(3), R: new Float64Array(9) };
  function reach(x, y, z, dx, dz, len, r, f) { LO.n = 0; collect(f, S.held >= 0 ? B[S.held].c : null, Math.min(x, x + dx * len) - r, Math.max(x, x + dx * len) + r, y - r, y + r, Math.min(z, z + dz * len) - r, Math.max(z, z + dz * len) + r, LO); let t = len; for (let k = 0; k < LO.n; k++) { const rec = LO.rec[k]; if (!W.box(rec, LO.kind[k], BX)) continue; const M = BX.R, px = x - BX.c[0], pz = z - BX.c[2], X = px * M[0] + pz * M[2], Z = px * M[6] + pz * M[8], U = dx * M[0] + dz * M[2], V = dx * M[6] + dz * M[8]; let t0 = 0, t1 = t; for (let e = 0; e < 2; e++) { const o = e ? Z : X, d = e ? V : U, h = BX.h[e ? 2 : 0] + r; if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) { t0 = 2e9; break; } } else { const a = (-h - o) / d, b = (h - o) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } } if (t0 <= t1) t = Math.max(0, t0); } return t; }
  const clear = (x, y, z, tx, tz, r, len) => { const d = Math.hypot(tx - x, tz - z); if (len <= .05 || d < .05) return true; return reach(x, y + .9, z, (tx - x) / d, (tz - z) / d, len, r, P.floor) >= len - 1e-6; };
  function take(b) { if (!ready() || S.held >= 0 || (!b.parts && !b.mesh)) return false; stir(b); R.hold(b.i); S.held = b.i; b.base = feet(); b.gx = 1e9; b.yaw0 = Math.atan2(2 * (R.q[b.i * 4 + 3] * R.q[b.i * 4 + 1] + R.q[b.i * 4] * R.q[b.i * 4 + 2]), 1 - 2 * (R.q[b.i * 4 + 1] ** 2 + R.q[b.i * 4] ** 2)) - P.yaw; S.good = null; S.hx = 1e9; b.bad = false; holdPose(b); ctx.snd && ctx.snd('take', P.x, feet() + 1, P.z, .5); return true; }
  function holdPose(b) { const r = R.rad[b.i], y = feet() + (P.crouchK ? 1.02 - .4 * P.crouchK : 1.02) + Math.max(-.25, Math.min(.25, (P.pitch || 0) * .4)), want = .34 + r * 1.1, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), t = reach(P.x, y, P.z, fx, fz, want, Math.min(r, .24), P.floor); hp[0] = P.x + fx * t; hp[1] = y; hp[2] = P.z + fz * t; const a = (b.yaw0 + P.yaw) / 2; R.place(b.i, hp[0], hp[1], hp[2], 0, Math.sin(a), 0, Math.cos(a)); }
  // 놓기: 앞쪽 빈자리에 살짝. 계단 · 승강기처럼 놓을 수 없는 곳이면 마지막으로 좋았던 자리에
  function put(v = null, safe = false) { if (S.held < 0) return false; const b = B[S.held], i = b.i; S.held = -1; let x = hp[0], y = hp[1], z = hp[2]; const G = S.good; let g = safe ? NaN : groundY(x, z, b.f, b.base); if (!(g === g)) { if (!safe) { x = P.x; z = P.z; g = groundY(x, z, b.f, b.base); } if (!(g === g) && G) { x = G.x; z = G.z; b.f = G.f; b.base = G.y; g = G.y; } if (!(g === g)) { if (b.mesh) { R.drop(i); drop1(b); return true; } R.drop(i); goHome(b); return true; } y = g + R.ext(i, 0, 1, 0) + .02; v = null; }
    if (!v) y = Math.min(y, g + R.ext(i, 0, 1, 0) + .35); R.place(i, x, y, z, R.q[i * 4], R.q[i * 4 + 1], R.q[i * 4 + 2], R.q[i * 4 + 3]); b.gx = 1e9; if (!R.drop(i)) { R.place(i, x, g + R.ext(i, 0, 1, 0) + .002, z, R.q[i * 4], R.q[i * 4 + 1], R.q[i * 4 + 2], R.q[i * 4 + 3]); write(b); }
    if (v && R.st[i] === AWAKE) { R.v[i * 3] = v[0]; R.v[i * 3 + 1] = v[1]; R.v[i * 3 + 2] = v[2]; if (!(ctx.calm && ctx.calm())) { const s = 5 / Math.max(.15, R.rad[i] * 4); R.w[i * 3] = v[2] * s * .3; R.w[i * 3 + 2] = -v[0] * s * .3; } } S.byMe = 4; return true; }
  // G: 든 것은 던지고, 앞에 있는 것은 찬다. 했으면 참 (아니면 예전 캔 던지기로 넘어간다)
  function act(tg) { if (!ready()) return false; look(dir); if (S.held >= 0) { const m = B[S.held].rule.m, s = Math.min(9, 5.6 / Math.pow(m, .35)), u = .12 + Math.max(-.2, dir[1]) * 1; put([dir[0] * s, (u + .12) * s, dir[2] * s]); ctx.snd && ctx.snd('throw', P.x, feet() + 1.2, P.z, .6); return true; }
    const b = tg && tg.b; if (!b || !B.includes(b) || (R.st[b.i] !== ASLEEP && R.st[b.i] !== AWAKE)) return false; const i = b.i; if (!wake(b)) return false; const s = Math.min(8, 4.8 / Math.sqrt(b.rule.m)) * (ctx.calm && ctx.calm() ? .6 : 1), l = Math.hypot(dir[0], dir[2]) || 1, fx = dir[0] / l, fz = dir[2] / l, m = b.rule.m, h = R.ext(i, 0, 1, 0); R.impulse(i, fx * s * m, s * .26 * m, fz * s * m, -fx * R.rad[i] * .4, -h * .35, -fz * R.rad[i] * .4); S.byMe = 4; ctx.snd && ctx.snd(b.rule.snd, R.p[i * 3], R.p[i * 3 + 1], R.p[i * 3 + 2], .8); return true; }
  // E: 들기 · 내려놓기
  function use(tg) { return S.held >= 0 ? put() : !!(tg && tg.b && B.includes(tg.b)) && take(tg.b); }

  // ── 프레임 ──
  function sounds(dt) { S.byMe = Math.max(0, S.byMe - dt); if ((S.sndT += dt) > .1) { S.sndT = 0; S.sndN = 0; } const H = R.hit; for (let k = 0; k < H.n; k++) { const b = B[H.i[k]], v = H.v[k]; if (!b || v < .5) continue; const a = b.i * 3, d = Math.hypot(R.p[a] - P.x, R.p[a + 2] - P.z), loud = Math.min(1, v / 5) * Math.min(1.2, .45 + Math.sqrt(b.rule.m) * .35); if (d < 22 && S.sndN < 3) { S.sndN++; stats.sounds++; ctx.snd && ctx.snd(b.rule.snd, R.p[a], R.p[a + 1], R.p[a + 2], loud); } if (S.byMe > 0 && v > 1.2 && ctx.noise) ctx.noise(loud, R.p[a], R.p[a + 2], b.f); } H.n = 0; }
  function tick(dt) { if (!S.ready || !(dt > 0)) return 0; S.dt = Math.min(dt, .25); S.frame++; const low = !!(ctx.low && ctx.low()); R.S.awakeMax = low ? 6 : 12; R.S.substeps = low ? 2 : 4;
    if (men()) touchWake(); if ((S.frame & 3) === 0) doors();
    if (S.held >= 0) { const b = B[S.held]; if (!ready() || b.f !== P.floor || Math.abs(feet() - b.base) > LEASH) put(null, true); else { holdPose(b); const y = feet(); if (groundY(P.x, P.z, P.floor, y) === y || P.floor !== 0) { const G = S.good ||= { x: 0, z: 0, y: 0, f: 0 }; G.x = P.x; G.z = P.z; G.y = y; G.f = P.floor; } const k = b.i * 3; if (Math.abs(S.hx - R.p[k]) + Math.abs(S.hy - R.p[k + 1]) + Math.abs(S.hz - R.p[k + 2]) + Math.abs(S.hw - P.yaw) > 1e-5) { S.hx = R.p[k]; S.hy = R.p[k + 1]; S.hz = R.p[k + 2]; S.hw = P.yaw; write(b); } } }
    let n = 0; if (R.S.awake) { WAS.fill(0); for (let i = 0; i < R.S.n; i++) if (R.st[i] === AWAKE) WAS[i] = 1; R.step(S.dt); for (let i = 0; i < R.S.n; i++) { if (!WAS[i]) { if (R.st[i] === AWAKE && B[i] && !B[i].moved) stir(B[i]); continue; } const b = B[i]; if (!b) continue; if (R.S.lost === i) { R.S.lost = -1; if (b.mesh) { drop1(b); continue; } goHome(b); stats.recovered++; continue; } write(b); n++; if (R.st[i] === ASLEEP) b.bad = !b.mesh && badSpot(b); } sounds(dt); }
    if ((S.recT += dt) > 1) { S.recT = 0; for (const b of B) { if (!b) continue; if (b.mesh) { if (!b.mesh.parent || b.mesh.userData.taken) drop1(b); continue; } if (b.bad && R.st[b.i] === ASLEEP && Math.hypot(R.p[b.i * 3] - P.x, R.p[b.i * 3 + 2] - P.z) > 12) { goHome(b); stats.recovered++; } } }
    return n; }
  const WAS = new Uint8Array(128);

  // ── 저장: 제자리에 없는 것만 { id: [x, y, z, qx, qy, qz, qw] } ──
  const r3 = v => Math.round(v * 1000) / 1000;
  function serialize() { if (!S.ready) return S.pend || undefined; const o = {}; let n = 0; for (const b of B) { if (!b || b.mesh || !b.moved) continue; const i = b.i; if (S.held === i) { const G = S.good, x = G ? G.x : P.x, z = G ? G.z : P.z, y = (G ? G.y : feet()) + R.ext(i, 0, 1, 0); o[b.id] = [r3(x), r3(y), r3(z), ...Array.from(R.q.slice(i * 4, i * 4 + 4), r3)]; } else o[b.id] = [...Array.from(R.p.slice(i * 3, i * 3 + 3), r3), ...Array.from(R.q.slice(i * 4, i * 4 + 4), r3)]; n++; } for (const id in S.wait) if (!(id in o)) { o[id] = S.wait[id]; n++; } return n ? o : S.pend || undefined; }
  function restore(d) { if (S.held >= 0) { const b = B[S.held]; S.held = -1; if (b.mesh) drop1(b); else goHome(b); } if (!S.ready) { S.pend = d && typeof d === 'object' ? d : null; return; } for (const b of B) if (b) { if (b.mesh) drop1(b); else if (b.moved) goHome(b); } S.wait = {}; if (!d || typeof d !== 'object') return;
    for (const [id, a] of Object.entries(d)) { const b = byId.get(id); if (!b || !Array.isArray(a) || a.length !== 7 || !a.every(Number.isFinite)) continue; if (b.parts) setAt(b, a); else S.wait[id] = a.slice(); } }
  function setAt(b, a) { const base = groundHome(b); let g = groundY(a[0], a[2], b.f, base), y0 = base; if (!(g === g) && b.f === 0 && RBG) { y0 = Math.round(a[1] / FH) * FH; if (a[1] - y0 < 0) y0 = Math.floor(a[1] / FH) * FH; g = groundY(a[0], a[2], b.f, y0); } if (!(g === g) || a[1] < g - .05 || a[1] > g + 2.5) return; stir(b); b.base = y0; b.gx = 1e9; R.place(b.i, ...a); b.bad = badSpot(b); write(b); }
  // 늦게 온 모형: 그림과 다시 잇고, 기다리던 세이브 자리에 놓는다
  function rebind() { const n = bindAll(); for (const id in S.wait) { const b = byId.get(id); if (b && b.parts) { const a = S.wait[id]; delete S.wait[id]; if (!b.moved) setAt(b, a); } } return n; }
  function reset() { restore(null); }
  return { R, B, byId, install, bindAll, rebind, pick, act, use, take, put, tick, adopt, serialize, restore, reset, goHome, wake, stats, groundY, get held() { return S.held; }, S, world: W };
}
