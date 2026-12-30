// 강체 풀이기 (v573 · keep/v573/SPEC.md): 공 · 상자 · 원기둥이 상자 모양 세계(벽 · 가구 충돌 상자)와 바닥 높이 위에서 구르고 쌓이고 잠든다
//   · 고정 1/60초 걸음을 안쪽 4번으로 나눠 푼다(부드러운 접촉 + 되밀기 없는 마무리). 빠른 물건은 걸음을 더 나누고 접촉을 미리 본다 → 12m/s 로도 10cm 벽을 못 뚫는다
//   · 배열은 만들 때 한 번만 잡는다. 전부 잠들면 step() 은 바로 돌아온다 (놀이 중 할당 0)
//   · DOM · three.js 를 모른다. 세계는 world = { gather(x1,x2,y1,y2,z1,z2,out,i), box(rec,kind,B), ground(p,k,i,out) } 로만 만난다
//       gather: out.n · out.rec[] · out.kind[] 를 채운다 (kind ≥ 0) · box: 상자 하나를 B.c(가운데) B.h(반 크기) B.R(축 9) 에 쓴다. 꺼져 있으면 false
//       ground: 자리 p[k..k+2] 의 바닥 높이를 out[0] 에 쓴다. NaN 이면 갈 수 없는 자리(허공 · 다른 층) → 벽처럼 되돌린다
export const SPHERE = 0, BOX = 1, CYL = 2;
export const FREE = 0, AWAKE = 1, ASLEEP = 2, HELD = 3;
export const DT = 1 / 60, G = 9.81, SLOP = .002, V_MAX = 14, W_MAX = 30;
const PER = 32, CMAX = 384, CF = 40, PMAX = 8;   // 물체마다 둘러싼 상자 수 · 접촉 수 · 접촉 칸 수 · 미는 사람 수
// 접촉 칸: 0 a 1 b 2-4 n(b→a) 5-7 ra 8-10 rb 11 틈 12 mn 13 mt1 14 mt2 15-17 t1 18-20 t2 21 jn 22 jt1 23 jt2 24 마찰 25 튀김 26 처음 속도 27-29 상대 물체 속도(미는 사람) 30 jn 최대 31 짝 열쇠 32-34 자리 35 되밀기 상한 36 충격량 상한(미는 사람)
const sq = v => v * v, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createRigid({ max = 96, world, substeps = 4 } = {}) {
  const F = n => new Float64Array(max * n), st = new Uint8Array(max), type = new Uint8Array(max), touch = new Uint8Array(max), group = new Uint8Array(max);
  const p = F(3), q = F(4), v = F(3), w = F(3), p0 = F(3), q0 = F(4), h = F(3), R = F(9), im = F(1), Ii = F(3), Il = F(3), iw = F(6), mass = F(1), fr = F(1), re = F(1), rr = F(1), slow = F(1), rad = F(1), hmin = F(1), mg = F(1), sup = F(1);
  const ck = F(6), cn = new Int32Array(max), ref = new Array(max * PER).fill(null), knd = new Int8Array(max * PER);
  const C = new Float64Array(CMAX * CF), D = new Float64Array(CMAX * CF); let nc = 0, nd = 0;   // C 이번 걸음 · D 지난 걸음(충격량 이어받기)
  const out = { n: 0, rec: new Array(64).fill(null), kind: new Int8Array(64), max: 64 };
  const ps = new Float64Array(PMAX * 8); let np = 0;   // 미는 사람: x y z r 키 vx vz 세기
  const hit = { n: 0, i: new Int32Array(16), v: new Float64Array(16) };
  const S = { max, n: 0, awake: 0, acc: 0, alpha: 0, steps: 0, substeps, awakeMax: 12, contacts: 0, lost: -1, dropped: 0, kick: 1 };
  const shape = () => ({ t: 0, c: new Float64Array(3), h: new Float64Array(3), R: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]) }), A = shape(), B = shape();

  // ── 물체 ──
  const rot = i => { const a = i * 4, x = q[a], y = q[a + 1], z = q[a + 2], s = q[a + 3], m = i * 9;
    R[m] = 1 - 2 * (y * y + z * z); R[m + 1] = 2 * (x * y + z * s); R[m + 2] = 2 * (x * z - y * s);        // x 축
    R[m + 3] = 2 * (x * y - z * s); R[m + 4] = 1 - 2 * (x * x + z * z); R[m + 5] = 2 * (y * z + x * s);    // y 축
    R[m + 6] = 2 * (x * z + y * s); R[m + 7] = 2 * (y * z - x * s); R[m + 8] = 1 - 2 * (x * x + y * y);    // z 축
    const a1 = Ii[i * 3], a2 = Ii[i * 3 + 1], a3 = Ii[i * 3 + 2], k = i * 6;
    iw[k] = a1 * R[m] * R[m] + a2 * R[m + 3] * R[m + 3] + a3 * R[m + 6] * R[m + 6]; iw[k + 1] = a1 * R[m + 1] * R[m + 1] + a2 * R[m + 4] * R[m + 4] + a3 * R[m + 7] * R[m + 7]; iw[k + 2] = a1 * R[m + 2] * R[m + 2] + a2 * R[m + 5] * R[m + 5] + a3 * R[m + 8] * R[m + 8];
    iw[k + 3] = a1 * R[m] * R[m + 1] + a2 * R[m + 3] * R[m + 4] + a3 * R[m + 6] * R[m + 7]; iw[k + 4] = a1 * R[m] * R[m + 2] + a2 * R[m + 3] * R[m + 5] + a3 * R[m + 6] * R[m + 8]; iw[k + 5] = a1 * R[m + 1] * R[m + 2] + a2 * R[m + 4] * R[m + 5] + a3 * R[m + 7] * R[m + 8]; };
  const ext = (i, x, y, z) => { const m = i * 9, a = i * 3, dy = Math.abs(x * R[m + 3] + y * R[m + 4] + z * R[m + 5]); if (type[i] === SPHERE) return h[a]; if (type[i] === CYL) return dy * h[a + 1] + h[a] * Math.sqrt(Math.max(0, 1 - dy * dy)); return Math.abs(x * R[m] + y * R[m + 1] + z * R[m + 2]) * h[a] + dy * h[a + 1] + Math.abs(x * R[m + 6] + y * R[m + 7] + z * R[m + 8]) * h[a + 2]; };
  const recount = () => { S.awake = 0; for (let i = 0; i < S.n; i++) if (st[i] === AWAKE) S.awake++; };
  // o = { type, hx, hy, hz, m, fr, re, roll } — 공은 hx 가 반지름, 원기둥은 hx 반지름 · hy 반 높이(축 = y)
  function add(o) { let i = 0; while (i < max && st[i] !== FREE) i++; if (i >= max) return -1; if (i >= S.n) S.n = i + 1;
    const a = i * 3, hx = o.hx, hy = o.type === SPHERE ? hx : o.hy, hz = o.type === BOX ? o.hz : hx, m = o.m; type[i] = o.type; h[a] = hx; h[a + 1] = hy; h[a + 2] = hz; mass[i] = m; im[i] = 1 / m; fr[i] = o.fr ?? .45; re[i] = o.re ?? .2; rr[i] = o.roll ?? (o.type === SPHERE ? .55 : .8); group[i] = 0;
    let I1, I2, I3; if (o.type === SPHERE) I1 = I2 = I3 = .5 * m * hx * hx;   // 속이 빈 공과 찬 공의 중간
    else if (o.type === CYL) { I2 = .6 * m * hx * hx; I1 = I3 = m * (3.4 * hx * hx + 4 * hy * hy) / 12; } else { I1 = m * (hy * hy + hz * hz) / 3; I2 = m * (hx * hx + hz * hz) / 3; I3 = m * (hx * hx + hy * hy) / 3; }
    Il[a] = I1; Il[a + 1] = I2; Il[a + 2] = I3; Ii[a] = 1 / I1; Ii[a + 1] = 1 / I2; Ii[a + 2] = 1 / I3; rad[i] = o.type === SPHERE ? hx : o.type === CYL ? Math.sqrt(hx * hx + hy * hy) : Math.sqrt(hx * hx + hy * hy + hz * hz); hmin[i] = Math.min(hx, hy, hz);
    st[i] = ASLEEP; slow[i] = 0; place(i, 0, 0, 0, 0, 0, 0, 1); return i; }
  function place(i, x, y, z, a, b, c, d) { const l = Math.sqrt(a * a + b * b + c * c + d * d) || 1, k = i * 3, j = i * 4; p[k] = p0[k] = x; p[k + 1] = p0[k + 1] = y; p[k + 2] = p0[k + 2] = z; q[j] = q0[j] = a / l; q[j + 1] = q0[j + 1] = b / l; q[j + 2] = q0[j + 2] = c / l; q[j + 3] = q0[j + 3] = d / l; v[k] = v[k + 1] = v[k + 2] = w[k] = w[k + 1] = w[k + 2] = 0; cn[i] = -1; sup[i] = NaN; rot(i); }
  function wake(i) { if (st[i] === AWAKE) { slow[i] = 0; return true; } if (st[i] !== ASLEEP) return false; if (S.awake >= S.awakeMax) return false; st[i] = AWAKE; slow[i] = 0; cn[i] = -1; S.awake++; const k = i * 3, j = i * 4; for (let e = 0; e < 3; e++) p0[k + e] = p[k + e]; for (let e = 0; e < 4; e++) q0[j + e] = q[j + e]; return true; }
  function sleep(i) { if (st[i] !== AWAKE) return; st[i] = ASLEEP; S.awake--; const k = i * 3, j = i * 4; v[k] = v[k + 1] = v[k + 2] = w[k] = w[k + 1] = w[k + 2] = 0; for (let e = 0; e < 3; e++) p0[k + e] = p[k + e]; for (let e = 0; e < 4; e++) q0[j + e] = q[j + e]; }
  function hold(i) { if (st[i] === FREE) return; wakeNear(i); st[i] = HELD; recount(); }
  function drop(i) { if (st[i] !== HELD) return false; st[i] = ASLEEP; return wake(i); }
  function remove(i) { st[i] = FREE; recount(); }
  // 받치던 것이 움직이면 위에 얹힌 것도 깬다
  function wakeNear(i) { for (let j = 0; j < S.n; j++) if (j !== i && st[j] === ASLEEP && near(i, j, .04)) wake(j); }
  const near = (i, j, g) => { const a = i * 3, b = j * 3, d = rad[i] + rad[j] + g, x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2]; return x * x + y * y + z * z < d * d; };
  function impulse(i, jx, jy, jz, rx = 0, ry = 0, rz = 0) { if (!wake(i)) return false; const a = i * 3, m = im[i]; v[a] += jx * m; v[a + 1] += jy * m; v[a + 2] += jz * m; spin(i, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx, 1); return true; }
  function spin(i, x, y, z, s) { const a = i * 3, k = i * 6; w[a] += s * (iw[k] * x + iw[k + 3] * y + iw[k + 4] * z); w[a + 1] += s * (iw[k + 3] * x + iw[k + 1] * y + iw[k + 5] * z); w[a + 2] += s * (iw[k + 4] * x + iw[k + 5] * y + iw[k + 2] * z); }
  // 미는 사람(주인공 · 동행 · 민아 · 경비): 세로 원기둥. 물건만 밀리고 사람은 막히지 않는다
  function pushers(n) { np = clamp(n, 0, PMAX); }

  // ── 접촉 만들기 ──
  const P1 = new Float64Array(32 * 3), P2 = new Float64Array(32 * 3), QA = new Float64Array(8 * 3), QB = new Float64Array(8 * 3), QD = new Float64Array(32), t3 = new Float64Array(3), t4 = new Float64Array(3);
  // 실수는 함수 인자 · 반환값으로 주고받지 않고 배열 칸에 둔다: 브라우저가 실수를 상자에 담아 새로 만들지 않게 (걸음당 할당 0)
  //   T: 0 relv 결과 1 apply 충격량 2 eff 결과 3-5 재는 방향 6 여유 7 extS/align/top2 결과 8 안쪽 걸음 H 9 걸음 dt 10 에너지 · K: 접촉 하나 0-2 n 3-5 자리 6 틈 7 마찰 8 튀김 9-11 상대 속도 · GY: 바닥 높이
  const T = new Float64Array(12), K = new Float64Array(12), GY = new Float64Array(1);
  const SF = new Float64Array(6), X = new Float64Array([0, 0, 0, 0, .01, 0]);   // X[4] = 미리 보는 거리
  function load(s, i) { s.t = type[i]; const a = i * 3, m = i * 9; s.c[0] = p[a]; s.c[1] = p[a + 1]; s.c[2] = p[a + 2]; s.h[0] = h[a]; s.h[1] = h[a + 1]; s.h[2] = h[a + 2]; for (let k = 0; k < 9; k++) s.R[k] = R[m + k]; }
  const extS = s => { const M = s.R, H = s.h, x = T[3], y = T[4], z = T[5]; if (s.t === SPHERE) { T[7] = H[0]; return; } const dy = Math.abs(x * M[3] + y * M[4] + z * M[5]); if (s.t === CYL) { T[7] = dy * H[1] + H[0] * Math.sqrt(Math.max(0, 1 - dy * dy)); return; } T[7] = Math.abs(x * M[0] + y * M[1] + z * M[2]) * H[0] + dy * H[1] + Math.abs(x * M[6] + y * M[7] + z * M[8]) * H[2]; };
  const extI = i => { const m = i * 9, a = i * 3, x = T[3], y = T[4], z = T[5], dy = Math.abs(x * R[m + 3] + y * R[m + 4] + z * R[m + 5]); T[7] = type[i] === SPHERE ? h[a] : type[i] === CYL ? dy * h[a + 1] + h[a] * Math.sqrt(Math.max(0, 1 - dy * dy)) : Math.abs(x * R[m] + y * R[m + 1] + z * R[m + 2]) * h[a] + dy * h[a + 1] + Math.abs(x * R[m + 6] + y * R[m + 7] + z * R[m + 8]) * h[a + 2]; };
  let bk = 0, any = false;   // X = [틈, 축 xyz] 지금까지 가장 덜 겹친 축 (b → a)
  // 축 하나: 떨어졌으면 false. bias = 이만큼 나아야 바꾼다(면 접촉을 먼저 고른다)
  function axis(kind) { let x = T[3], y = T[4], z = T[5]; const l2 = x * x + y * y + z * z; if (l2 < 1e-8) return true; const l = 1 / Math.sqrt(l2); x *= l; y *= l; z *= l;
    let d = (A.c[0] - B.c[0]) * x + (A.c[1] - B.c[1]) * y + (A.c[2] - B.c[2]) * z; if (d < 0) { d = -d; x = -x; y = -y; z = -z; } T[3] = x; T[4] = y; T[5] = z;
    extS(A); d -= T[7]; extS(B); d -= T[7]; if (d > X[4]) return false; if (!any || d > X[0] + T[6]) { any = true; X[0] = d; X[1] = x; X[2] = y; X[3] = z; bk = kind; } return true; }
  // 원기둥 축(선분) 또는 공 가운데에서 상대 모양의 가장 가까운 점 → t3(이쪽) t4(저쪽)
  function clampTo(s, g, o) { const dx = g[0] - s.c[0], dy = g[1] - s.c[1], dz = g[2] - s.c[2], M = s.R, H = s.h, b = clamp(dx * M[3] + dy * M[4] + dz * M[5], -H[1], H[1]); let a = 0, c = 0; if (s.t === BOX) { a = clamp(dx * M[0] + dy * M[1] + dz * M[2], -H[0], H[0]); c = clamp(dx * M[6] + dy * M[7] + dz * M[8], -H[2], H[2]); }
    o[0] = s.c[0] + a * M[0] + b * M[3] + c * M[6]; o[1] = s.c[1] + a * M[1] + b * M[4] + c * M[7]; o[2] = s.c[2] + a * M[2] + b * M[5] + c * M[8]; }
  function core(s, o) { t4[0] = o.c[0]; t4[1] = o.c[1]; t4[2] = o.c[2]; for (let k = 0; k < 6; k++) { clampTo(s, t4, t3); clampTo(o, t3, t4); } }
  // 모양 s 의 방향 (접촉 축 X × sg) 쪽 생김새: 상자 = 네모, 원기둥 마개 = 8각(첫 점이 가장 깊은 점), 옆면 = 선분, 공 = 점
  function feat(s, sg, O) { const M = s.R, H = s.h, c = s.c, x = X[1] * sg, y = X[2] * sg, z = X[3] * sg;
    if (s.t === SPHERE) { O[0] = c[0] + x * H[0]; O[1] = c[1] + y * H[0]; O[2] = c[2] + z * H[0]; return 1; }
    const d0 = x * M[0] + y * M[1] + z * M[2], d1 = x * M[3] + y * M[4] + z * M[5], d2 = x * M[6] + y * M[7] + z * M[8];
    if (s.t === CYL) { const sd = Math.sqrt(d0 * d0 + d2 * d2), g = d1 < 0 ? -1 : 1; let u = 1, t = 0; if (sd > .02) { u = d0 / sd; t = d2 / sd; }
      if (Math.abs(d1) > .5) { for (let k = 0; k < 8; k++) { const cs = CS[k], sn = SN[k], a = (u * cs - t * sn) * H[0], e = (u * sn + t * cs) * H[0]; for (let j = 0; j < 3; j++) O[k * 3 + j] = c[j] + M[j] * a + M[6 + j] * e + M[3 + j] * g * H[1]; } return 8; }
      for (let j = 0; j < 3; j++) { const e = c[j] + (M[j] * u + M[6 + j] * t) * H[0]; O[j] = e + M[3 + j] * g * H[1]; O[3 + j] = e - M[3 + j] * g * H[1]; } return 2; }
    const a0 = Math.abs(d0), a1 = Math.abs(d1), a2 = Math.abs(d2), k = a1 >= a0 - 1e-6 && a1 >= a2 - 1e-6 ? 1 : a0 >= a2 ? 0 : 2, u = (k + 1) % 3, t = (k + 2) % 3, g = (k === 0 ? d0 : k === 1 ? d1 : d2) < 0 ? -1 : 1;
    for (let e = 0; e < 4; e++) { const su = e === 0 || e === 3 ? -1 : 1, sv = e < 2 ? -1 : 1; for (let j = 0; j < 3; j++) O[e * 3 + j] = c[j] + M[k * 3 + j] * g * H[k] + M[u * 3 + j] * su * H[u] + M[t * 3 + j] * sv * H[t]; } return 4; }
  const align = s => { const M = s.R, x = X[1], y = X[2], z = X[3]; if (s.t === SPHERE) { T[7] = 0; return; } const b = Math.abs(x * M[3] + y * M[4] + z * M[5]); T[7] = s.t === CYL ? (b > .5 ? b : 0) : Math.max(b, Math.abs(x * M[0] + y * M[1] + z * M[2]), Math.abs(x * M[6] + y * M[7] + z * M[8])); };
  // 볼록 모양 둘 (A = 움직이는 물체 · B = 물체나 세계 상자). 접촉을 C 에 쌓는다
  function pair(ia, ib, key) {
    any = false; const MA = A.R, MB = B.R;
    if (A.t === SPHERE || B.t === SPHERE || A.t === CYL || B.t === CYL) {   // 둥근 모양: 가장 가까운 점끼리의 방향
      const s = A.t === BOX ? B : A, o = s === A ? B : A; core(s, o); const g = s === A ? 1 : -1, x = (t3[0] - t4[0]) * g, y = (t3[1] - t4[1]) * g, z = (t3[2] - t4[2]) * g;
      if (x * x + y * y + z * z > 1e-6) { T[3] = x; T[4] = y; T[5] = z; T[6] = 0; if (!axis(2)) return; } }
    const sa = A.t !== SPHERE, sb = B.t !== SPHERE, need = !any || (sa && sb);
    if (need) { for (let k = 0; k < 3; k++) { if (sb && (B.t === BOX || k === 1)) { T[3] = MB[k * 3]; T[4] = MB[k * 3 + 1]; T[5] = MB[k * 3 + 2]; T[6] = any && bk === 2 ? -.0005 : .0005; if (!axis(0)) return; } }
      for (let k = 0; k < 3; k++) { if (sa && (A.t === BOX || k === 1)) { T[3] = MA[k * 3]; T[4] = MA[k * 3 + 1]; T[5] = MA[k * 3 + 2]; T[6] = any && bk === 2 ? -.0005 : .001; if (!axis(0)) return; } }
      if (sa && sb) for (let i = A.t === CYL ? 1 : 0; i < (A.t === CYL ? 2 : 3); i++) for (let j = B.t === CYL ? 1 : 0; j < (B.t === CYL ? 2 : 3); j++) { const a = i * 3, b = j * 3; T[3] = MA[a + 1] * MB[b + 2] - MA[a + 2] * MB[b + 1]; T[4] = MA[a + 2] * MB[b] - MA[a] * MB[b + 2]; T[5] = MA[a] * MB[b + 1] - MA[a + 1] * MB[b]; T[6] = .003; if (!axis(1)) return; } }
    if (!any) { X[2] = 1; X[1] = X[3] = 0; X[0] = -.01; }
    const bs = X[0], nx = X[1], ny = X[2], nz = X[3], na = feat(A, -1, QA), nb = feat(B, 1, QB); align(A); const la = T[7]; align(B); const lb = T[7]; K[0] = nx; K[1] = ny; K[2] = nz; K[6] = bs;
    if (na === 1 || nb === 1) { const O = na === 1 ? QA : QB, g = na === 1 ? -bs / 2 : bs / 2; K[3] = O[0] + nx * g; K[4] = O[1] + ny * g; K[5] = O[2] + nz * g; emit(ia, ib, key); return; }
    if (Math.max(la, lb) < .9 || bk === 1 && Math.max(la, lb) < .996) { top2(QA, na, -1, E1); top2(QB, nb, 1, E2); segseg(); K[3] = (t3[0] + t4[0]) / 2; K[4] = (t3[1] + t4[1]) / 2; K[5] = (t3[2] + t4[2]) / 2; emit(ia, ib, key); return; }
    // 면 접촉: 기준 면의 옆 테두리로 상대 면을 잘라 남은 점
    const refB = lb >= la - .002, Q = refB ? QB : QA, nq = refB ? nb : na, I = refB ? QA : QB; let n = refB ? na : nb, src = P1, dst = P2; for (let k = 0; k < n * 3; k++) P1[k] = I[k];
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < nq; k++) { cx += Q[k * 3]; cy += Q[k * 3 + 1]; cz += Q[k * 3 + 2]; } cx /= nq; cy /= nq; cz /= nq;
    for (let k = 0; k < nq && n > 0; k++) { const a = k * 3, b = ((k + 1) % nq) * 3, ex = Q[b] - Q[a], ey = Q[b + 1] - Q[a + 1], ez = Q[b + 2] - Q[a + 2]; let sx = ey * nz - ez * ny, sy = ez * nx - ex * nz, sz = ex * ny - ey * nx; if (sx * (cx - Q[a]) + sy * (cy - Q[a + 1]) + sz * (cz - Q[a + 2]) > 0) { sx = -sx; sy = -sy; sz = -sz; }
      const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= l; sy /= l; sz /= l; const dd = sx * Q[a] + sy * Q[a + 1] + sz * Q[a + 2] + .001; let m = 0;
      if (n === 1) { if (sx * src[0] + sy * src[1] + sz * src[2] <= dd) { dst[0] = src[0]; dst[1] = src[1]; dst[2] = src[2]; m = 1; } }
      else for (let i = 0; i < (n === 2 ? 1 : n); i++) { const u = i * 3, t = ((i + 1) % n) * 3, d1 = sx * src[u] + sy * src[u + 1] + sz * src[u + 2] - dd, d2 = sx * src[t] + sy * src[t + 1] + sz * src[t + 2] - dd; if (d1 <= 0 && m < 31) { dst[m * 3] = src[u]; dst[m * 3 + 1] = src[u + 1]; dst[m * 3 + 2] = src[u + 2]; m++; }
        if ((d1 < 0 && d2 > 0) || (d1 > 0 && d2 < 0)) { if (m < 31) { const f = d1 / (d1 - d2); dst[m * 3] = src[u] + (src[t] - src[u]) * f; dst[m * 3 + 1] = src[u + 1] + (src[t + 1] - src[u + 1]) * f; dst[m * 3 + 2] = src[u + 2] + (src[t + 2] - src[u + 2]) * f; m++; } }
        if (n === 2 && d2 <= 0 && m < 31) { dst[m * 3] = src[t]; dst[m * 3 + 1] = src[t + 1]; dst[m * 3 + 2] = src[t + 2]; m++; } }
      n = m; const z = src; src = dst; dst = z; }
    T[3] = nx; T[4] = ny; T[5] = nz; extS(refB ? B : A); const fl = refB ? B.c[0] * nx + B.c[1] * ny + B.c[2] * nz + T[7] : A.c[0] * nx + A.c[1] * ny + A.c[2] * nz - T[7]; let m = 0;
    for (let i = 0; i < n; i++) { const s = (src[i * 3] * nx + src[i * 3 + 1] * ny + src[i * 3 + 2] * nz - fl) * (refB ? 1 : -1); if (s < X[4]) { QD[m] = s; if (m !== i) { src[m * 3] = src[i * 3]; src[m * 3 + 1] = src[i * 3 + 1]; src[m * 3 + 2] = src[i * 3 + 2]; } m++; } }
    if (!m) { edge(QA, na); emit(ia, ib, key); return; }
    if (m > 4) m = reduce(src, m);
    for (let i = 0; i < m; i++) { const g = QD[i] / 2 * (refB ? -1 : 1); K[3] = src[i * 3] + nx * g; K[4] = src[i * 3 + 1] + ny * g; K[5] = src[i * 3 + 2] + nz * g; K[6] = QD[i]; emit(ia, ib, key); }
  }
  const CS = [1, .7071067811865476, 0, -.7071067811865476, -1, -.7071067811865476, 0, .7071067811865476], SN = [0, .7071067811865476, 1, .7071067811865476, 0, -.7071067811865476, -1, -.7071067811865476];
  const swap = (P, a, b) => { if (a === b) return; for (let k = 0; k < 3; k++) { const z = P[a * 3 + k]; P[a * 3 + k] = P[b * 3 + k]; P[b * 3 + k] = z; } const z = QD[a]; QD[a] = QD[b]; QD[b] = z; };
  // 넷만 남긴다: 가장 깊은 점 · 거기서 가장 먼 점 · 그 선의 양쪽으로 가장 먼 점
  function reduce(P, n) { const nx = X[1], ny = X[2], nz = X[3]; let b = 0; for (let i = 1; i < n; i++) if (QD[i] < QD[b] - 1e-7) b = i; swap(P, 0, b); let bd = -1; b = 1; for (let i = 1; i < n; i++) { const d = sq(P[i * 3] - P[0]) + sq(P[i * 3 + 1] - P[1]) + sq(P[i * 3 + 2] - P[2]); if (d > bd + 1e-9) { bd = d; b = i; } } swap(P, 1, b);
    const ex = P[3] - P[0], ey = P[4] - P[1], ez = P[5] - P[2], sx = ey * nz - ez * ny, sy = ez * nx - ex * nz, sz = ex * ny - ey * nx; let hi = 1e-7, lo = -1e-7, ih = -1, il = -1; for (let i = 2; i < n; i++) { const d = (P[i * 3] - P[0]) * sx + (P[i * 3 + 1] - P[1]) * sy + (P[i * 3 + 2] - P[2]) * sz; if (d > hi) { hi = d; ih = i; } if (d < lo) { lo = d; il = i; } }
    let m = 2; if (ih >= 0) { swap(P, m, ih); if (il === m) il = ih; m++; } if (il >= 0) { swap(P, m, il); m++; } return m; }
  // 방향으로 가장 나온 두 꼭짓점 → 모서리 선분
  const E1 = new Float64Array(6), E2 = new Float64Array(6);
  function top2(Q, n, sg, E) { const x = X[1] * sg, y = X[2] * sg, z = X[3] * sg; let a = 0, b = -1, da = -1e9, db = -1e9; for (let i = 0; i < n; i++) { const d = Q[i * 3] * x + Q[i * 3 + 1] * y + Q[i * 3 + 2] * z; if (d > da) { db = da; b = a; da = d; a = i; } else if (d > db) { db = d; b = i; } } if (b < 0) b = a; for (let k = 0; k < 3; k++) { E[k] = Q[a * 3 + k]; E[3 + k] = Q[b * 3 + k]; } T[7] = da - db; }
  function edge(Q, n) { top2(Q, n, -1, E1); const g = T[7], f = g > .01 ? 0 : .5 * (1 - g / .01); for (let k = 0; k < 3; k++) K[3 + k] = E1[k] + (E1[3 + k] - E1[k]) * f; }
  function segseg() { const ax = E1[3] - E1[0], ay = E1[4] - E1[1], az = E1[5] - E1[2], cx = E2[3] - E2[0], cy = E2[4] - E2[1], cz = E2[5] - E2[2], rx = E1[0] - E2[0], ry = E1[1] - E2[1], rz = E1[2] - E2[2], a = ax * ax + ay * ay + az * az, e = cx * cx + cy * cy + cz * cz, f = cx * rx + cy * ry + cz * rz, c = ax * rx + ay * ry + az * rz, b = ax * cx + ay * cy + az * cz, dn = a * e - b * b; let s = dn > 1e-10 ? clamp((b * f - c * e) / dn, 0, 1) : .5, t = e > 1e-12 ? (b * s + f) / e : 0; if (t < 0) { t = 0; s = a > 1e-12 ? clamp(-c / a, 0, 1) : 0; } else if (t > 1) { t = 1; s = a > 1e-12 ? clamp((b - c) / a, 0, 1) : 0; }
    t3[0] = E1[0] + ax * s; t3[1] = E1[1] + ay * s; t3[2] = E1[2] + az * s; t4[0] = E2[0] + cx * t; t4[1] = E2[1] + cy * t; t4[2] = E2[2] + cz * t; }
  // 접촉 하나 등록: 지난 걸음의 같은 짝 · 같은 자리(2cm)에서 충격량을 이어받는다
  function emit(a, b, key) {
    if (nc >= CMAX) { S.dropped++; return; } const nx = K[0], ny = K[1], nz = K[2], x = K[3], y = K[4], z = K[5], vx = K[9], vz = K[11], c = nc++ * CF, k = a * 3; C[c] = a; C[c + 1] = b; C[c + 2] = nx; C[c + 3] = ny; C[c + 4] = nz; C[c + 5] = x - p[k]; C[c + 6] = y - p[k + 1]; C[c + 7] = z - p[k + 2]; if (b >= 0) { const l = b * 3; C[c + 8] = x - p[l]; C[c + 9] = y - p[l + 1]; C[c + 10] = z - p[l + 2]; } else C[c + 8] = C[c + 9] = C[c + 10] = 0;
    C[c + 11] = K[6] + SLOP; let tx, ty, tz; if (Math.abs(ny) > .7) { const l = 1 / Math.sqrt(nz * nz + ny * ny); tx = 0; ty = -nz * l; tz = ny * l; } else { const l = 1 / Math.sqrt(nx * nx + nz * nz); tx = nz * l; ty = 0; tz = -nx * l; } C[c + 15] = tx; C[c + 16] = ty; C[c + 17] = tz; C[c + 18] = ny * tz - nz * ty; C[c + 19] = nz * tx - nx * tz; C[c + 20] = nx * ty - ny * tx;
    const kA = b >= 0 && st[b] === AWAKE; eff(a, kA ? b : -1, c, 2, 12); eff(a, kA ? b : -1, c, 15, 13); eff(a, kA ? b : -1, c, 18, 14); C[c + 24] = K[7]; C[c + 25] = K[8]; C[c + 27] = vx; C[c + 28] = K[10]; C[c + 29] = vz; C[c + 30] = 0; C[c + 36] = b === -9 ? mass[a] * Math.max(1, Math.abs(vx) + Math.abs(vz)) : 1e9; C[c + 31] = key; C[c + 32] = x; C[c + 33] = y; C[c + 34] = z; C[c + 35] = b >= 0 ? 1 : b === -9 ? 1.2 : 2;
    relv(c, 2); C[c + 26] = T[0]; C[c + 21] = C[c + 22] = C[c + 23] = 0;
    for (let i = 0; i < nd; i++) { const d = i * CF; if (D[d + 31] !== key || D[d] !== a) continue; const ex = D[d + 32] - x, ey = D[d + 33] - y, ez = D[d + 34] - z; if (ex * ex + ey * ey + ez * ez < 4e-4 && D[d + 2] * nx + D[d + 3] * ny + D[d + 4] * nz > .97) { C[c + 21] = D[d + 21] * S.kick; C[c + 22] = (D[d + 22] * D[d + 15] + D[d + 23] * D[d + 18]) * tx + (D[d + 22] * D[d + 16] + D[d + 23] * D[d + 19]) * ty + (D[d + 22] * D[d + 17] + D[d + 23] * D[d + 20]) * tz; C[c + 23] = (D[d + 22] * D[d + 15] + D[d + 23] * D[d + 18]) * C[c + 18] + (D[d + 22] * D[d + 16] + D[d + 23] * D[d + 19]) * C[c + 19] + (D[d + 22] * D[d + 17] + D[d + 23] * D[d + 20]) * C[c + 20]; D[d + 31] = -1; break; } }
    if (b >= 0 && st[b] === ASLEEP && C[c + 26] < -.12) wake(b);
  }
  const eff = (a, b, c, o, t) => { T[2] = im[a]; part(a, c, 5, o); if (b >= 0) { T[2] += im[b]; part(b, c, 8, o); } C[c + t] = 1 / T[2]; };
  const part = (i, c, r, o) => { const x = C[c + o], y = C[c + o + 1], z = C[c + o + 2], rx = C[c + r], ry = C[c + r + 1], rz = C[c + r + 2], a = ry * z - rz * y, b = rz * x - rx * z, d = rx * y - ry * x, k = i * 6; T[2] += a * (iw[k] * a + iw[k + 3] * b + iw[k + 4] * d) + b * (iw[k + 3] * a + iw[k + 1] * b + iw[k + 5] * d) + d * (iw[k + 4] * a + iw[k + 5] * b + iw[k + 2] * d); };
  const relv = (c, o) => { const a = C[c] * 3, b = C[c + 1], rx = C[c + 5], ry = C[c + 6], rz = C[c + 7]; let x = v[a] + w[a + 1] * rz - w[a + 2] * ry - C[c + 27], y = v[a + 1] + w[a + 2] * rx - w[a] * rz - C[c + 28], z = v[a + 2] + w[a] * ry - w[a + 1] * rx - C[c + 29]; if (b >= 0 && st[b] === AWAKE) { const k = b * 3, sx = C[c + 8], sy = C[c + 9], sz = C[c + 10]; x -= v[k] + w[k + 1] * sz - w[k + 2] * sy; y -= v[k + 1] + w[k + 2] * sx - w[k] * sz; z -= v[k + 2] + w[k] * sy - w[k + 1] * sx; } T[0] = x * C[c + o] + y * C[c + o + 1] + z * C[c + o + 2]; };
  function apply(c, o) { const a = C[c], b = C[c + 1], j = T[1], x = C[c + o] * j, y = C[c + o + 1] * j, z = C[c + o + 2] * j; let k = a * 3, e = a * 6, m = im[a], u = C[c + 6] * z - C[c + 7] * y, g = C[c + 7] * x - C[c + 5] * z, t = C[c + 5] * y - C[c + 6] * x; v[k] += x * m; v[k + 1] += y * m; v[k + 2] += z * m; w[k] += iw[e] * u + iw[e + 3] * g + iw[e + 4] * t; w[k + 1] += iw[e + 3] * u + iw[e + 1] * g + iw[e + 5] * t; w[k + 2] += iw[e + 4] * u + iw[e + 5] * g + iw[e + 2] * t;
    if (b >= 0 && st[b] === AWAKE) { k = b * 3; e = b * 6; m = im[b]; u = C[c + 9] * z - C[c + 10] * y; g = C[c + 10] * x - C[c + 8] * z; t = C[c + 8] * y - C[c + 9] * x; v[k] -= x * m; v[k + 1] -= y * m; v[k + 2] -= z * m; w[k] -= iw[e] * u + iw[e + 3] * g + iw[e + 4] * t; w[k + 1] -= iw[e + 3] * u + iw[e + 1] * g + iw[e + 5] * t; w[k + 2] -= iw[e + 4] * u + iw[e + 5] * g + iw[e + 2] * t; } }

  // 바닥 판: 상자 꼭짓점 · 원기둥 마개 둘레(또는 옆선 두 점) · 공 아래점
  function floor(i) { const a = i * 3, m = i * 9, t = type[i], gy = sup[i]; if (p[a + 1] - rad[i] - gy > X[4]) return; const key = 1e6 + i; K[0] = K[2] = K[9] = K[10] = K[11] = 0; K[1] = 1; K[4] = gy; K[7] = fr[i]; K[8] = re[i]; if (t === SPHERE) { const s = p[a + 1] - h[a] - gy; if (s < X[4]) { K[3] = p[a]; K[5] = p[a + 2]; K[6] = s; emit(i, -1, key); } return; }
    if (t === BOX) { for (let k = 0; k < 8; k++) { const x = k & 1 ? h[a] : -h[a], y = k & 2 ? h[a + 1] : -h[a + 1], z = k & 4 ? h[a + 2] : -h[a + 2], Y = p[a + 1] + R[m + 1] * x + R[m + 4] * y + R[m + 7] * z, s = Y - gy; if (s < X[4]) { K[3] = p[a] + R[m] * x + R[m + 3] * y + R[m + 6] * z; K[5] = p[a + 2] + R[m + 2] * x + R[m + 5] * y + R[m + 8] * z; K[6] = s; emit(i, -1, key); } } return; }
    const ay = R[m + 4], g = ay > 0 ? -1 : 1, sd = Math.sqrt(R[m + 1] * R[m + 1] + R[m + 7] * R[m + 7]); let u = 1, z = 0; if (sd > .02) { u = -R[m + 1] / sd; z = -R[m + 7] / sd; }   // 가장 아래로 가는 반지름 방향
    const ring = Math.abs(ay) > .5; for (let k = 0; k < (ring ? 6 : 2); k++) { const cs = ring ? C6[k] : 1, sn = ring ? S6[k] : 0, e = ring ? g : k ? -1 : 1, x = (u * cs - z * sn) * h[a], y = e * h[a + 1], zz = (u * sn + z * cs) * h[a], s = p[a + 1] + R[m + 1] * x + R[m + 4] * y + R[m + 7] * zz - gy; if (s < X[4]) { K[3] = p[a] + R[m] * x + R[m + 3] * y + R[m + 6] * zz; K[5] = p[a + 2] + R[m + 2] * x + R[m + 5] * y + R[m + 8] * zz; K[6] = s; emit(i, -1, key); } } }
  const C6 = [1, .5, -.5, -1, -.5, .5], S6 = [0, .8660254037844386, .8660254037844386, 0, -.8660254037844386, -.8660254037844386];
  function push(i) { const a = i * 3; for (let k = 0; k < np; k++) { const o = k * 8, dx = p[a] - ps[o], dz = p[a + 2] - ps[o + 2], d = Math.sqrt(dx * dx + dz * dz); if (d > ps[o + 3] + rad[i] + X[4]) continue; T[3] = 0; T[4] = 1; T[5] = 0; extI(i); const e = T[7]; if (p[a + 1] + e < ps[o + 1] + .015 || p[a + 1] - e > ps[o + 1] + ps[o + 4]) continue; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, r = (T[3] = nx, T[4] = 0, T[5] = nz, extI(i), T[7]), s = d - ps[o + 3] - r; if (s > X[4]) continue;
      const sp = Math.sqrt(ps[o + 5] * ps[o + 5] + ps[o + 6] * ps[o + 6]), y = clamp(ps[o + 1] + .18 + sp * .05, p[a + 1] - e * .6, p[a + 1] + e * .75), g = ps[o + 7], c = nc; K[0] = nx; K[1] = K[8] = K[10] = 0; K[2] = nz; K[3] = p[a] - nx * r; K[4] = y; K[5] = p[a + 2] - nz * r; K[6] = s; K[7] = .25; K[9] = ps[o + 5] * g; K[11] = ps[o + 6] * g; emit(i, -9, 3e6 + k); if (nc > c && s + SLOP > 0) C[c * CF + 11] = Math.max(0, s); } }
  function gather(i) { const a = i * 3, k = i * 6, g = rad[i] + mg[i], M = cn[i]; if (M >= 0 && p[a] - g >= ck[k] && p[a] + g <= ck[k + 1] && p[a + 1] - g >= ck[k + 2] && p[a + 1] + g <= ck[k + 3] && p[a + 2] - g >= ck[k + 4] && p[a + 2] + g <= ck[k + 5]) return;
    const e = g + .5; ck[k] = p[a] - e; ck[k + 1] = p[a] + e; ck[k + 2] = p[a + 1] - e; ck[k + 3] = p[a + 1] + e; ck[k + 4] = p[a + 2] - e; ck[k + 5] = p[a + 2] + e; out.n = 0; world.gather(ck[k], ck[k + 1], ck[k + 2], ck[k + 3], ck[k + 4], ck[k + 5], out, i); const n = Math.min(out.n, PER); if (out.n > PER) closest(i); for (let j = 0; j < n; j++) { ref[i * PER + j] = out.rec[j]; knd[i * PER + j] = out.kind[j]; } for (let j = n; j < PER; j++) ref[i * PER + j] = null; cn[i] = n; }
  function closest(i) { const a = i * 3; for (let j = 0; j < PER; j++) { let b = j, bd = 1e9; for (let k = j; k < out.n; k++) { let d = 1e8; if (world.box(out.rec[k], out.kind[k], B)) { t3[0] = p[a]; t3[1] = p[a + 1]; t3[2] = p[a + 2]; clampTo(B, t3, t4); d = (t4[0] - p[a]) ** 2 + (t4[1] - p[a + 1]) ** 2 + (t4[2] - p[a + 2]) ** 2; } if (d < bd) { bd = d; b = k; } } const r = out.rec[j], n = out.kind[j]; out.rec[j] = out.rec[b]; out.kind[j] = out.kind[b]; out.rec[b] = r; out.kind[b] = n; } }

  // ── 한 걸음 ──
  function tick() { const dt = T[9];
    for (let k = 0; k < nc * CF; k++) D[k] = C[k]; nd = nc; nc = 0; const N = S.n, H = dt / S.substeps; energyOf(AWAKE); X[5] = T[10]; T[8] = H; const na = S.awake;
    for (let i = 0; i < N; i++) { if (st[i] !== AWAKE) continue; const a = i * 3; mg[i] = .008 + dt * (Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]) + G * dt) + dt * Math.min(rad[i] * Math.sqrt(w[a] * w[a] + w[a + 1] * w[a + 1] + w[a + 2] * w[a + 2]), 1.5); touch[i] = 0; }
    if (np) for (let i = 0; i < N; i++) if (st[i] === AWAKE) { X[4] = mg[i]; push(i); }   // 사람을 먼저 풀어야 벽이 마지막에 이긴다
    for (let i = 0; i < N; i++) { if (st[i] !== AWAKE) continue; const a = i * 3; gather(i); X[4] = mg[i];
      world.ground(p, a, i, GY); if (GY[0] === GY[0]) sup[i] = GY[0]; if (sup[i] === sup[i]) floor(i);
      load(A, i); B.t = BOX; K[7] = fr[i]; K[8] = re[i]; K[9] = K[10] = K[11] = 0; for (let k = 0; k < cn[i]; k++) { const r = ref[i * PER + k]; if (!r || !world.box(r, knd[i * PER + k], B)) continue; const d = rad[i] + X[4]; if (Math.abs(p[a] - B.c[0]) > d + B.h[0] + B.h[2] || Math.abs(p[a + 2] - B.c[2]) > d + B.h[0] + B.h[2] || Math.abs(p[a + 1] - B.c[1]) > d + B.h[1]) continue; pair(i, -2, 2e6 + i * 64 + k); }
      for (let j = 0; j < N; j++) { if (j === i || st[j] === FREE || st[j] === HELD || (st[j] === AWAKE && j < i)) continue; X[4] = mg[i] + (st[j] === AWAKE ? mg[j] : 0); if (!near(i, j, X[4])) continue; load(A, i); load(B, j); const c = nc; K[7] = Math.sqrt(fr[i] * fr[j]); K[8] = Math.max(re[i], re[j]) * .7; pair(i, j, i * 128 + j); if (nc > c) { touch[i] |= 2; touch[j] |= 2; } X[4] = mg[i]; load(A, i); } }
    for (let i = 0; i < nc; i++) { const c = i * CF; if (C[c + 1] >= 0) { const b = C[c + 1], a = C[c]; if (st[b] === AWAKE) { eff(a, b, c, 2, 12); eff(a, b, c, 15, 13); eff(a, b, c, 18, 14); } } }
    { const o0 = 2 * Math.PI * Math.min(30, .25 / H), o1 = o0 * 2; let a1 = 20 + H * o0, a2 = H * o0 * a1; SF[0] = o0 / a1; SF[1] = a2 / (1 + a2); SF[2] = 1 / (1 + a2); a1 = 20 + H * o1; a2 = H * o1 * a1; SF[3] = o1 / a1; SF[4] = a2 / (1 + a2); SF[5] = 1 / (1 + a2); }   // 부드러운 접촉: 물체끼리 · 세계
    for (let s = 0; s < S.substeps; s++) {
      for (let i = 0; i < N; i++) { if (st[i] !== AWAKE) continue; const a = i * 3; v[a + 1] -= G * H; if (type[i] !== SPHERE) gyro(i); }
      for (let k = 0; k < nc; k++) { const c = k * CF; if (T[1] = C[c + 21]) apply(c, 2); if (T[1] = C[c + 22]) apply(c, 15); if (T[1] = C[c + 23]) apply(c, 18); }
      solve(true);
      for (let i = 0; i < N; i++) if (st[i] === AWAKE) move(i);
      for (let k = 0; k < nc; k++) { const c = k * CF; relv(c, 2); C[c + 11] += H * T[0]; }
      solve(false);
    }
    let bn = false; for (let e = 0; e < 4; e++) for (let k = 0; k < nc; k++) { const c = k * CF, r = C[c + 25], v0 = C[c + 26]; if (r > 0 && v0 < -.6 && C[c + 30] > 0) { relv(c, 2); const dv = T[0], j0 = C[c + 21], j1 = Math.max(0, j0 - C[c + 12] * (dv + r * v0)); C[c + 21] = j1; T[1] = j1 - j0; apply(c, 2); bn = true; } }
    if (bn && S.awake === na) guard();
    for (let k = 0; k < nc; k++) { const c = k * CF, a = C[c], b = C[c + 1]; if (C[c + 30] > 0) { touch[a] |= 1; if (b >= 0) touch[b] |= 1; if (C[c + 26] < -.5 && b !== -9 && hit.n < 16) { let e = 0; while (e < hit.n && hit.i[e] !== a) e++; if (e === hit.n) { hit.i[e] = a; hit.v[e] = 0; hit.n++; } hit.v[e] = Math.max(hit.v[e], -C[c + 26]); } } }
    for (let i = 0; i < N; i++) { if (st[i] !== AWAKE) continue; settle(i); }
    S.contacts = nc; }
  // 에너지 지킴이: 여러 접촉이 한꺼번에 튀며 한 걸음 새 에너지가 늘었으면 그만큼 속도를 줄인다 (사람이 미는 걸음은 뺀다)
  function guard() { for (let k = 0; k < nc; k++) if (C[k * CF + 1] === -9 && C[k * CF + 30] > 0) return; energyOf(AWAKE); const d = T[10] - X[5]; if (d <= 0) return; T[10] = 0; for (let i = 0; i < S.n; i++) if (st[i] === AWAKE) kin(i); if (T[10] < 1e-9) return; const f = Math.sqrt(Math.max(0, 1 - d / T[10])); for (let i = 0; i < S.n; i++) if (st[i] === AWAKE) for (let e = i * 3; e < i * 3 + 3; e++) { v[e] *= f; w[e] *= f; } }
  function solve(bias) { const inv = 1 / T[8], b0 = SF[0], m0 = SF[1], i0 = SF[2], b1 = SF[3], m1 = SF[4], i1 = SF[5]; for (let k = 0; k < nc; k++) { const c = k * CF, own = C[c + 1] >= 0 && st[C[c + 1]] === AWAKE, s = C[c + 11]; let dv, j;
      const mx = C[c + 24] * C[c + 21]; if (mx > 0 || C[c + 22] || C[c + 23]) { relv(c, 15); dv = T[0]; const a = C[c + 22] - C[c + 13] * dv; relv(c, 18); dv = T[0]; const b = C[c + 23] - C[c + 14] * dv, l = Math.sqrt(a * a + b * b), f = l > mx ? mx / (l || 1) : 1; j = a * f - C[c + 22]; C[c + 22] = a * f; if (j) { T[1] = j; apply(c, 15); } j = b * f - C[c + 23]; C[c + 23] = b * f; if (j) { T[1] = j; apply(c, 18); } }
      let bs2 = 0, ms = 1, is = 0; if (s > 0) bs2 = s * inv; else if (bias) { bs2 = Math.max((own ? b0 : b1) * s, -C[c + 35]); ms = own ? m0 : m1; is = own ? i0 : i1; }
      relv(c, 2); dv = T[0]; const n0 = C[c + 21], n1 = Math.min(C[c + 36], Math.max(0, n0 - C[c + 12] * ms * (dv + bs2) - is * n0)); C[c + 21] = n1; if (n1 > C[c + 30]) C[c + 30] = n1; if (n1 !== n0) { T[1] = n1 - n0; apply(c, 2); } } }
  // 회전 관성이 고르지 않은 물건의 자이로 항 (암시적 한 번 — 에너지가 늘지 않는다)
  function gyro(i) { const H = T[8], a = i * 3, m = i * 9, x = w[a], y = w[a + 1], z = w[a + 2]; if (x * x + y * y + z * z < .01) return; const wx = R[m] * x + R[m + 1] * y + R[m + 2] * z, wy = R[m + 3] * x + R[m + 4] * y + R[m + 5] * z, wz = R[m + 6] * x + R[m + 7] * y + R[m + 8] * z, A1 = Il[a], A2 = Il[a + 1], A3 = Il[a + 2];
    const fx = H * (wy * A3 * wz - wz * A2 * wy), fy = H * (wz * A1 * wx - wx * A3 * wz), fz = H * (wx * A2 * wy - wy * A1 * wx);
    const j11 = A1, j12 = H * (wz * (A3 - A2)), j13 = H * (wy * (A3 - A2)), j21 = H * (wz * (A1 - A3)), j22 = A2, j23 = H * (wx * (A1 - A3)), j31 = H * (wy * (A2 - A1)), j32 = H * (wx * (A2 - A1)), j33 = A3;
    const d = j11 * (j22 * j33 - j23 * j32) - j12 * (j21 * j33 - j23 * j31) + j13 * (j21 * j32 - j22 * j31); if (Math.abs(d) < 1e-18) return;
    const e0 = .5 * (A1 * wx * wx + A2 * wy * wy + A3 * wz * wz); let nx = wx - (fx * (j22 * j33 - j23 * j32) - j12 * (fy * j33 - j23 * fz) + j13 * (fy * j32 - j22 * fz)) / d, ny = wy - (j11 * (fy * j33 - j23 * fz) - fx * (j21 * j33 - j23 * j31) + j13 * (j21 * fz - fy * j31)) / d, nz = wz - (j11 * (j22 * fz - fy * j32) - j12 * (j21 * fz - fy * j31) + fx * (j21 * j32 - j22 * j31)) / d;
    const e1 = .5 * (A1 * nx * nx + A2 * ny * ny + A3 * nz * nz); if (e1 > e0) { const f = Math.sqrt(e0 / e1); nx *= f; ny *= f; nz *= f; }
    w[a] = R[m] * nx + R[m + 3] * ny + R[m + 6] * nz; w[a + 1] = R[m + 1] * nx + R[m + 4] * ny + R[m + 7] * nz; w[a + 2] = R[m + 2] * nx + R[m + 5] * ny + R[m + 8] * nz; }
  function move(i) { const H = T[8], a = i * 3, b = i * 4, s = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]), r = Math.sqrt(w[a] * w[a] + w[a + 1] * w[a + 1] + w[a + 2] * w[a + 2]); if (s > V_MAX) { const f = V_MAX / s; v[a] *= f; v[a + 1] *= f; v[a + 2] *= f; } if (r > W_MAX) { const f = W_MAX / r; w[a] *= f; w[a + 1] *= f; w[a + 2] *= f; }
    p[a] += v[a] * H; p[a + 1] += v[a + 1] * H; p[a + 2] += v[a + 2] * H; if (r < 1e-9) return; const x = q[b], y = q[b + 1], z = q[b + 2], t = q[b + 3], k = H / 2, u = w[a] * k, o = w[a + 1] * k, e = w[a + 2] * k;
    let nx = x + u * t + o * z - e * y, ny = y + o * t + e * x - u * z, nz = z + e * t + u * y - o * x, nt = t - u * x - o * y - e * z; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nt * nt); q[b] = nx * l; q[b + 1] = ny * l; q[b + 2] = nz * l; q[b + 3] = nt * l; rot(i); }
  // 걸음 끝: 갈 수 없는 자리면 되돌리고, 구름 저항을 걸고, 느리면 재운다
  function settle(i) { const dt = T[9], a = i * 3, k = i * 4; if (!(Number.isFinite(p[a] + p[a + 1] + p[a + 2] + v[a] + v[a + 1] + v[a + 2] + w[a] + w[a + 1] + w[a + 2] + q[k]))) { S.lost = i; st[i] = ASLEEP; S.awake--; return; }
    world.ground(p, a, i, GY); const g = GY[0]; if (g !== g || (sup[i] === sup[i] && g > sup[i] + .06 && (T[3] = T[5] = 0, T[4] = 1, extI(i), g > p[a + 1] - T[7] + .06))) { p[a] = p0[a]; p[a + 2] = p0[a + 2]; v[a] *= -.25; v[a + 2] *= -.25; }
    const on = touch[i] & 1, d = Math.exp(-dt * (on ? rr[i] : .12)), l = Math.exp(-dt * (on ? rr[i] * .35 : .03)); w[a] *= d; w[a + 1] *= Math.exp(-dt * (on ? 2.4 : .12)); w[a + 2] *= d; v[a] *= l; v[a + 2] *= l;
    const s = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]), r = Math.sqrt(w[a] * w[a] + w[a + 1] * w[a + 1] + w[a + 2] * w[a + 2]) * Math.min(1, rad[i] / .12); if (on && s < .3 && type[i] !== BOX) { const f = Math.max(0, 1 - dt * .12 / Math.max(s, .02)); w[a] *= f; w[a + 2] *= f; v[a] *= f; v[a + 2] *= f; }   // 아주 느리게 구르는 것은 끝까지 구르지 않고 선다
    if (on && s < .05 && r < .25) { slow[i] += dt; } else slow[i] = 0;
    if (slow[i] > .5 && calm(i)) sleep(i); }
  function calm(i) { if (!(touch[i] & 2)) return true; for (let k = 0; k < nc; k++) { const c = k * CF, a = C[c], b = C[c + 1]; if (b < 0 || C[c + 30] <= 0) continue; const o = a === i ? b : b === i ? a : -1; if (o >= 0 && st[o] === AWAKE && slow[o] < .25) return false; } return true; }
  function doStep() { let mv = 1; for (let i = 0; i < S.n; i++) { if (st[i] !== AWAKE) continue; const a = i * 3, k = i * 4; for (let e = 0; e < 3; e++) p0[a + e] = p[a + e]; for (let e = 0; e < 4; e++) q0[k + e] = q[k + e]; const s = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]) * DT / Math.max(.02, hmin[i]); if (s > mv * .5 && s > .5) mv = Math.min(4, Math.max(mv, Math.ceil(s))); }
    for (let k = 0; k < mv; k++) { T[9] = DT / mv; tick(); }; S.steps++; }
  // 프레임: 밀린 시간만큼 고정 걸음 (최대 4). 탭을 쉬었다 와서 dt 가 커도 나머지는 버린다
  function step(dt) { if (!S.awake) { S.acc = 0; S.alpha = 0; nc = 0; return 0; } if (!(dt > 0)) return 0; S.acc += Math.min(dt, 4 * DT); let n = 0; while (S.acc >= DT - 1e-9 && n < 4) { S.acc -= DT; n++; doStep(); if (!S.awake) { S.acc = 0; break; } } if (S.acc > DT) S.acc = 0; S.alpha = clamp(S.acc / DT, 0, 1); return n; }
  // 그릴 자세(걸음 사이 보간) → o[0..2] 자리 · o[3..6] 회전
  function pose(i, o) { const a = i * 3, b = i * 4, t = st[i] === AWAKE ? S.alpha : 1, u = 1 - t, s = q0[b] * q[b] + q0[b + 1] * q[b + 1] + q0[b + 2] * q[b + 2] + q0[b + 3] * q[b + 3] < 0 ? -1 : 1; for (let e = 0; e < 3; e++) o[e] = p0[a + e] * u + p[a + e] * t; let l = 0; for (let e = 0; e < 4; e++) { const z = q0[b + e] * u + q[b + e] * t * s; o[3 + e] = z; l += z * z; } l = 1 / Math.sqrt(l); for (let e = 3; e < 7; e++) o[e] *= l; return o; }
  const energyOf = t => { T[10] = 0; for (let i = 0; i < S.n; i++) if (st[i] === t) { T[10] += mass[i] * G * p[i * 3 + 1]; kin(i); } }, energy = () => { energyOf(AWAKE); const e = T[10]; energyOf(ASLEEP); return e + T[10]; };
  function kin(i) { const a = i * 3, m = i * 9, x = w[a], y = w[a + 1], z = w[a + 2], b1 = R[m] * x + R[m + 1] * y + R[m + 2] * z, b2 = R[m + 3] * x + R[m + 4] * y + R[m + 5] * z, b3 = R[m + 6] * x + R[m + 7] * y + R[m + 8] * z; T[10] += .5 * mass[i] * (v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2]) + .5 * (Il[a] * b1 * b1 + Il[a + 1] * b2 * b2 + Il[a + 2] * b3 * b3); }
  return { S, st, type, p, q, v, w, h, R, mass, rad, hmin, touch, group, fr, re, slow, sup, ps, hit, add, place, wake, sleep, hold, drop, remove, wakeNear, impulse, pushers, step, doStep, pose, ext, energy, near };
}
