// 효과 키트 (v570): 증기 · 불꽃 · 먼지 · 물방울 · 입김 · 종이. 태어날 때 한 번만 값을 적고, 그 뒤의 움직임은 버텍스 셰이더가 닫힌 식으로 푼다
//   왜: 예전에는 입자 990칸을 매 프레임 CPU 로 옮기고 통째로 올렸다. 양도 프레임 수에 따라 달라졌고, 연기가 벽에 칼로 자른 듯 잘리고 어둠 속에서 스스로 빛났다
//   그리는 곳: resolve 뒤 RT2 (RT1 의 깊이를 읽어도 피드백 고리가 아니다). soft(연기 · 증기 · 먼지) = 절반(보통은 1/3) 크기 버퍼에 한 번 → 깊이를 보며 합치기, hard(불꽃 · 물방울 · 물결 · 종이 · 빛얼룩) = 원래 크기에 한 번
//   살아 있는 것이 없으면 그리기 0. 낮음 · 저사양 · 예전 사슬(?nopass7) · ?nofxkit 은 키트를 쓰지 않는다 = 예전 입자 그대로. 장면(scene)에 넣지 않으므로 CCTV · 거울에는 나오지 않는다
//   three 는 인자로 받는다 — 위쪽 절반(식 · 표 · 고리 버퍼)은 node 로 시험한다 (tests/fxKit.test.mjs)
export const wantKit = search => !/[?&]nofxkit\b/.test(search || '');
export const STRIDE = 20, NOFLOOR = -1e4;
// 종류: soft 0 뭉게 · 1 바닥에 깔림 / hard 0 불꽃 · 1 물방울 · 2 물결 고리 · 3 종이 · 4 알갱이 · 5 빛얼룩 · 6 낙엽
export const T = { puff: 0, mist: 1, spark: 0, drop: 1, ring: 2, paper: 3, grain: 4, glow: 5, leaf: 6 };
// 등급별 칸 수 [순간, 상시] · 상시 분사 합계(개/초) · 한 번에 나오는 양. 두 칸을 나눠 상시 증기가 문 먼지 · 불꽃을 덮지 않게
export const TIERS = {
  mid: { soft: [72, 120], hard: [152, 40], rate: 60, gain: .75 },
  high: { soft: [110, 220], hard: [240, 70], rate: 110, gain: 1 },
  ultra: { soft: [150, 310], hard: [340, 100], rate: 140, gain: 1.2 },
};
const MAX = TIERS.ultra;

/* ── 움직임: 저항 k · 중력 g 의 닫힌 식 (셰이더 FLY 와 같은 식) ── */
// k·t 가 작으면 1 - exp 가 단정밀도에서 뭉개져(저항 .001 이면 수십 cm) 급수로 푼다
export const dragE = (k, t) => { const q = k * t; return q < .05 ? t * (1 - q * (.5 - q / 6)) : (1 - Math.exp(-q)) / k; };
export const dragG = (k, t) => { const q = k * t; return q < .05 ? t * t * (.5 - q * (1 / 6 - q / 24)) : (t - dragE(k, t)) / k; };
export const bounceAt = (h, v, g, r, t) => { h = Math.max(0, h); const t1 = (v + Math.sqrt(v * v + 2 * g * h)) / g; if (t < t1) return h + v * t - .5 * g * t * t; const w = r * Math.max(0, g * t1 - v), s = t - t1; return s < 2 * w / g ? w * s - .5 * g * s * s : 0; };
export const RESTITUTION = .32;
// 칸 하나(20 float)의 t 초 뒤 자리. 가볍게 튀는 것(저항 작고 무거운 것)만 바닥에서 한 번 튄다
export function posAt(d, o, t) {
  const g = d[o + 14], k = d[o + 15], e = dragE(k, t), f = d[o + 18], p = [d[o] + d[o + 4] * e, d[o + 1] + d[o + 5] * e - g * dragG(k, t), d[o + 2] + d[o + 6] * e];
  if (f > NOFLOOR / 2) p[1] = k < 1.2 && g > 4 ? f + bounceAt(d[o + 1] - f, d[o + 5], g, RESTITUTION, t) : Math.max(p[1], f);
  return p;
}
const FLY = `
  uniform float uT; attribute vec4 iA, iB, iC, iD, iE;   // 자리 · 태어난 때 / 속도 · 수명 / 색 · 불투명도 / 크기 · 커짐 · 중력 · 저항 / 종류 · 씨앗 · 바닥 · 발광
  float dragE(float k, float t){ float q = k * t; return q < .05 ? t * (1. - q * (.5 - q / 6.)) : (1. - exp(-q)) / k; }
  float bounce(float h, float v, float g, float t){ h = max(0., h); float t1 = (v + sqrt(v * v + 2. * g * h)) / g; if (t < t1) return h + v * t - .5 * g * t * t; float w = ${RESTITUTION} * max(0., g * t1 - v), s = t - t1; return s < 2. * w / g ? w * s - .5 * g * s * s : 0.; }
  vec3 at(float t){ float g = iD.z, k = iD.w, e = dragE(k, t), q = k * t; vec3 p = iA.xyz + iB.xyz * e; p.y -= g * (q < .05 ? t * t * (.5 - q * (1. / 6. - q / 24.)) : (t - e) / k);
    if (iE.z > ${(NOFLOOR / 2).toFixed(1)}) p.y = k < 1.2 && g > 4. ? iE.z + bounce(iA.y - iE.z, iB.y, g, t) : max(p.y, iE.z); return p; }`;

/* ── 프리셋: 층마다 [개수, 수명, dir 쪽 빠르기, 위로, 흩어짐, 상자, 크기(반지름 m), 커짐(m/s), 중력, 저항, 불투명도, 색, 발광]. 크기 · 빠르기는 실제 방의 값 ── */
const S = (n, o) => ({ p: 'soft', t: T.puff, n, ...o }), H = (t, n, o) => ({ p: 'hard', t, n, ...o });
const WHITE = [.92, .94, .96], PLASTER = [.62, .58, .51];
export const PRESET = {
  steamJet: [S(1, { life: [.42, .68], sp: [2.7, 3.9], spread: .16, size: [.026, .036], grow: .42, drag: 2.2, a: .42, col: WHITE })],                                  // 밸브 틈의 고압 분사
  steam: [S(1, { life: [2.1, 3.3], sp: [.35, 1.0], up: [.04, .28], spread: .26, box: [.18, .1, .18], size: [.12, .2], grow: .16, grav: -.07, drag: .9, a: .34, col: WHITE })],   // 공기와 섞여 느려진 구름
  floorMist: [S(1, { t: T.mist, life: [3.4, 5.2], spread: .2, box: [.9, .08, 1.0], size: [.36, .52], grow: .10, drag: .4, a: .11, col: [.8, .84, .87] })],
  steamPuff: [S(1, { life: [1.5, 2.4], sp: [.8, 1.9], up: [.25, .8], spread: .32, box: [.12, .04, .04], size: [.07, .11], grow: .26, grav: -.08, drag: 1.0, a: .38, col: WHITE })],   // 보일러 이음매
  kettle: [S(1, { life: [.8, 1.3], up: [.32, .5], spread: .07, box: [.02, .01, .02], size: [.012, .018], grow: .075, grav: -.12, drag: 1.0, a: .26, col: WHITE })],
  bath: [S(1, { life: [2.4, 3.6], up: [.06, .2], spread: .14, box: [.3, .25, .25], size: [.13, .2], grow: .10, grav: -.04, drag: .6, a: .17, col: WHITE })],
  smokeWisp: [S(3, { life: [1.5, 2.3], up: [.22, .4], spread: .08, box: [.05, .04, .05], size: [.02, .035], grow: .085, grav: -.05, drag: .7, a: .24, col: [.42, .42, .44], delay: [.05, .5] })],
  breath: [S(3, { life: [.9, 1.4], sp: [.45, .75], up: [-.02, .06], spread: .07, box: [.015, .01, .015], size: [.018, .028], grow: .12, grav: -.05, drag: 2.4, a: .075, col: [.8, .84, .9], delay: [0, .35] })],
  doorDust: [S(7, { life: [1.1, 2.0], up: [-.22, 0], spread: .13, box: [.44, .03, .03], size: [.06, .12], grow: .11, grav: .34, drag: 1.8, a: .44, delay: [0, .25], col: PLASTER }), H(T.grain, 18, { life: [1.0, 1.7], up: [-.2, 0], spread: .14, box: [.44, .01, .03], size: [.0018, .004], grav: 3.2, drag: 3.4, a: .75, col: PLASTER, delay: [0, .3] })],
  slamDust: [S(7, { life: [.8, 1.3], sp: [.3, .6], up: [.03, .12], spread: .28, box: [.44, .015, .05], size: [.05, .10], grow: .20, grav: .1, drag: 2.6, a: .42, col: PLASTER })],   // 문턱에서 밀려 나온 먼지
  plaster: [S(7, { life: [1.4, 2.4], up: [-.1, .35], spread: .7, box: [.2, .1, .2], size: [.06, .10], grow: .16, grav: .22, drag: 1.7, a: .42, col: PLASTER }), H(T.grain, 14, { life: [1.0, 1.7], up: [.2, 1.3], spread: 1.1, box: [.18, .05, .18], size: [.0025, .0065], grav: 9.8, drag: .25, a: 1, col: [.66, .63, .57] })],
  soil: [S(4, { life: [1.0, 1.7], up: [.1, .5], spread: .5, box: [.25, .05, .25], size: [.045, .07], grow: .13, grav: .3, drag: 2, a: .42, col: [.46, .37, .26] }), H(T.grain, 20, { life: [.7, 1.2], up: [.8, 2.1], spread: 1.0, box: [.2, .04, .2], size: [.0025, .007], grav: 9.8, drag: .2, a: 1, col: [.34, .26, .17] })],
  chalk: [S(3, { life: [1.3, 2.1], up: [-.05, .1], spread: .16, box: [.12, .03, .02], size: [.022, .036], grow: .075, grav: .22, drag: 2.2, a: .38, col: [.95, .95, .92] }), H(T.grain, 9, { life: [.7, 1.2], up: [-.1, .1], spread: .12, box: [.12, .02, .01], size: [.001, .002], grav: 4, drag: 3, a: .8, col: [.95, .95, .92] })],
  footDust: [S(6, { life: [.6, 1.05], up: [.05, .18], spread: .5, box: [.09, .01, .09], size: [.075, .11], grow: .26, grav: .12, drag: 3.0, a: .34, col: [.70, .66, .58] })],
  splash: [H(T.drop, 7, { life: [.26, .46], up: [.9, 1.9], spread: .8, box: [.05, .01, .05], size: [.0016, .0032], grav: 9.8, drag: .3, a: .75, col: [.8, .88, .92] }), H(T.ring, 1, { life: [.55, .8], size: [.02, .03], grow: .2, a: .9, col: [.8, .88, .92] })],
  tapSplash: [H(T.drop, 1, { life: [.14, .26], up: [.45, .95], spread: .5, box: [.012, .003, .012], size: [.0011, .002], grav: 9.8, drag: .3, a: .75, col: [.82, .9, .94] })],
  spark: [H(T.spark, 24, { life: [.35, .95], sp: [.6, 2.2], up: [-.3, 1.5], spread: 1.9, box: [.02, .02, .02], size: [.0011, .002], grav: 9.8, drag: .7, a: 1, col: [1, 1, 1], emis: 1 })],
  arc: [H(T.spark, 16, { life: [.25, .7], sp: [.8, 2.4], up: [-.2, 1.4], spread: 1.7, box: [.05, .03, .02], size: [.0011, .0018], grav: 9.8, drag: .7, a: 1, col: [.72, .86, 1.25], emis: 1 })],
  embers: [H(T.grain, 4, { life: [1.2, 2.0], sp: [.1, .35], up: [.3, .7], spread: .25, box: [.12, .03, .03], size: [.0011, .0019], grav: -.05, drag: .9, a: 1, col: [1.6, .5, .12], emis: 1 })],
  paper: [H(T.paper, 2, { life: [5, 7], sp: [.7, 1.4], up: [.5, 1.0], spread: .35, box: [.25, 0, .15], size: [.05, .105], grav: 5, drag: 3.4, a: 1, col: [.72, .70, .63] })],
  leaf: [H(T.leaf, 5, { life: [4, 6], sp: [.8, 1.7], up: [.4, 1.1], spread: .6, box: [.3, 0, .2], size: [.032, .05], grav: 4.5, drag: 3.6, a: 1, col: [.52, .35, .10], col2: [.30, .16, .06] })],
};

/* ── 고리 버퍼 + 분사기 (three 없음) ── */
export function createCore({ rng = Math.random, onWrite = null } = {}) {
  const mk = name => ({ name, data: new Float32Array(STRIDE * (MAX[name][0] + MAX[name][1])), base: [0, MAX[name][0]], head: [0, 0], used: [0, 0], until: 0, writes: 0 });
  const P = { soft: mk('soft'), hard: mk('hard') }, streams = [], C = { P, streams, time: 0, tier: null, calm: false, still: false, glowAt: -9, glows: 0 };
  const rr = a => Array.isArray(a) ? a[0] + (a[1] - a[0]) * rng() : a || 0, R = () => rng() - .5;
  // 칸 하나 쓰기. st 1 = 상시(칸이 차 있으면 새것을 버린다) · 0 = 순간(가장 오래된 것을 덮는다)
  function put(p, st, x, y, z, vx, vy, vz, life, col, a, size, grow, grav, drag, type, floorY = NOFLOOR, emis = 0, delay = 0) {
    if (!C.tier || !(life > 0)) return false; const pool = P[p], n = C.tier[p][st], d = pool.data, t0 = C.time + delay; let k = pool.head[st] % n;
    if (st) { let c = 0; const busy = q => q < pool.used[1] && d[(pool.base[1] + q) * STRIDE + 3] + d[(pool.base[1] + q) * STRIDE + 7] > C.time; while (c < n && busy(k)) { k = (k + 1) % n; c++; } if (c === n) return false; }   // 오래 사는 안개 한 칸에 걸려 짧은 분사가 끊기지 않게 빈칸을 찾아 간다
    const i = pool.base[st] + k, o = i * STRIDE;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t0; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life; d[o + 8] = col[0]; d[o + 9] = col[1]; d[o + 10] = col[2]; d[o + 11] = a;
    d[o + 12] = size; d[o + 13] = grow; d[o + 14] = grav; d[o + 15] = drag; d[o + 16] = type; d[o + 17] = rng(); d[o + 18] = floorY; d[o + 19] = emis;
    pool.head[st] = k + 1; pool.used[st] = Math.max(pool.used[st], k + 1); pool.until = Math.max(pool.until, t0 + life); pool.writes++; if (onWrite) onWrite(pool, i); return true;
  }
  const layer = (L, st, x, y, z, o, delay) => { const d = o.dir || [0, 0, 0], s = rr(L.sp) * (o.k ?? 1), sp = L.spread || 0, b = o.box || L.box || [0, 0, 0], q = o.scale ?? 1, c = o.col || (L.col2 && rng() < .4 ? L.col2 : L.col), v = L.p === 'soft' ? .92 + rng() * .16 : .8 + rng() * .4;
    return put(L.p, st, x + R() * 2 * b[0], y + R() * 2 * b[1], z + R() * 2 * b[2], d[0] * s + R() * 2 * sp, d[1] * s + rr(L.up) * (o.k ?? 1) + R() * sp * .5, d[2] * s + R() * 2 * sp, rr(L.life), L.emis ? c : [c[0] * v, c[1] * v, c[2] * v], L.a * (o.a ?? 1), rr(L.size) * q, (L.grow || 0) * q, L.grav || 0, L.drag || 0, L.t, o.floorY ?? NOFLOOR, L.emis || 0, delay + rr(L.delay)); };
  // 한 번: o = { dir, n(배수), k(빠르기 배수), scale, a, col, box, floorY, delay }
  function burst(name, x, y, z, o = {}) {
    const Q = PRESET[name]; if (!Q || !C.tier || ![x, y, z].every(Number.isFinite)) return 0; let c = 0;
    for (const L of Q) { if ((L.t === T.paper || L.t === T.leaf) && L.p === 'hard' && C.still) continue;   // 동작 줄이기: 펄럭이는 종이 · 잎 없음
      const n = L.n * (o.n ?? 1) * (L.n > 3 ? C.tier.gain : 1) * (C.still ? .6 : 1), m = Math.max(1, Math.round(n)); for (let i = 0; i < m; i++) if (layer(L, 0, x, y, z, o, o.delay || 0)) c++; }
    return c;
  }
  // 이어서: rate 는 초당 개수 (프레임 수와 무관) · 합계가 등급 상한을 넘으면 모두 같은 비율로 줄인다. until 초 뒤 스스로 멈춘다
  function stream(name, o) { const e = { name, acc: rng(), k: 1, ...o, t: 0, dead: false, stop() { e.dead = true; } }; streams.push(e); return e; }
  // 물방울 하나: 떨어지는 줄기 → (닿는 순간) 고리와 작은 튐. 셋 다 지금 적어 두고 태어날 때만 미룬다
  function drip(x, y, z, floorY, o = {}) {
    if (!C.tier) return 0; const h = Math.max(.02, y - floorY), t = Math.sqrt(2 * h / 9.8), w = o.col || [.8, .88, .92], big = o.big ?? 1; put('hard', 0, x, y, z, 0, 0, 0, t, w, .85, .0022 * big, 0, 9.8, 0, T.drop);
    if (o.ring !== false) { put('hard', 0, x, floorY + .006, z, 0, 0, 0, .7, w, .9 * big, .012, .15 * big, 0, 0, T.ring, NOFLOOR, 0, t); if (h > .5) put('hard', 0, x, floorY + .006, z, 0, 0, 0, .8, w, .5 * big, .004, .09 * big, 0, 0, T.ring, NOFLOOR, 0, t + .1); }
    const n = C.still ? 1 : h > .5 ? 4 : 2, s = Math.min(1, .45 + h * .25); for (let i = 0; i < n; i++) { const a = rng() * 6.283, v = (.25 + rng() * .4) * s, u = (.6 + rng() * .7) * s; put('hard', 0, x, floorY + .008, z, Math.cos(a) * v, u, Math.sin(a) * v, 2 * u / 9.8, w, .75, .0012, 0, 9.8, 0, T.drop, NOFLOOR, 0, t); }
    return t;
  }
  // 벽 · 바닥에 번지는 짧은 빛 (진짜 조명 아님). 1초에 3번보다 자주 켜지지 않는다 · 번쩍임 줄이기면 ¼ 세기로 천천히 한 번
  function glow(x, y, z, r, rgb, sec = .22, k = 1) {
    if (!C.tier || C.time - C.glowAt < (C.calm ? .7 : .34) && C.time >= C.glowAt) return false; C.glowAt = C.time; C.glows++;
    return put('hard', 0, x, y, z, 0, 0, 0, C.calm ? Math.max(.7, sec) : sec, rgb, k * (C.calm ? .25 : 1), r, 0, 0, 0, T.glow, NOFLOOR, C.calm ? 0 : 1);
  }
  // 합선 · 차단기: 불꽃 + 빛얼룩 + 가는 연기. blue = 고압 방전
  function fault(x, y, z, o = {}) { const b = !!o.blue; burst(b ? 'arc' : 'spark', x, y, z, { ...o, n: (o.n ?? 1) * (C.calm ? .5 : 1) }); const d = o.dir || [0, 0, 0]; glow(x + d[0] * .08, y + d[1] * .08, z + d[2] * .08, o.r ?? 1.3, b ? [.35, .6, 1.3] : [1.25, .72, .3], o.sec ?? .2, o.glow ?? 1); if (o.smoke !== false) burst('smokeWisp', x, y + .04, z, { delay: .08 }); return true; }

  /* 예전 호출: 인자 순서 그대로. 크기는 화면 px 였으므로(size·320/거리) 반지름 m 로 바꾼다. 작고 커지지 않는 것은 또렷한 알갱이로 */
  function emit(x, y, z, vx, vy, vz, life, col, a, size, grav = 0, drag = 0, grow = 0, emis = .05) {
    return size <= .055 && !(grow > 0) ? put('hard', 0, x, y, z, vx, vy, vz, life, col, Math.min(1, a * 1.6), size * .16, 0, grav, drag, T.grain, NOFLOOR, emis) : put('soft', 0, x, y, z, vx, vy, vz, life, col, a, size * .25, grow * .25, grav, drag, T.puff, NOFLOOR, emis);
  }
  const spark = (x, y, z, n = 26, floorY) => fault(x, y, z, { n: n / 26, floorY });
  const dust = (x, y, z, n = 60, floorY) => burst('plaster', x, y, z, { n: Math.min(1.8, .35 + n / 45), floorY });

  // 모두 비우기: 수명까지 지운다 — 시각만 되감으면 묵은 칸의 태어난 때가 다시 돌아와 끝난 먼지 · 불꽃 · 빛얼룩이 옛 자리에서 되살아난다. reset = 버퍼를 통째로 다시 올리라는 표시
  const wipe = () => { for (const k in P) { const p = P[k]; for (let i = 7; i < p.data.length; i += STRIDE) p.data[i] = 0; p.head[0] = p.head[1] = p.used[0] = p.used[1] = p.until = 0; p.reset = true; } };
  function setTier(q) { const t = TIERS[q] || null; if (t === C.tier) return; C.tier = t; wipe(); }
  const live = p => !!C.tier && P[p].until > C.time && P[p].used[0] + P[p].used[1] > 0;
  // cam: 멀리 있는 분사는 쉰다 (기본 16m)
  function tick(dt, cam = null) {
    dt = Math.min(.1, Math.max(0, dt)); let sum = 0, on = [];
    for (let i = streams.length - 1; i >= 0; i--) { const e = streams[i]; e.t += dt; if (e.sec && e.t >= e.sec) e.dead = true; if (e.dead) { streams.splice(i, 1); continue; }
      if (cam && Math.hypot(cam.x - e.x, (cam.y - e.y) * 1.5, cam.z - e.z) > (e.far || 16)) continue; const r = e.rate * (typeof e.k === 'function' ? e.k(e.t) : e.k); if (r > 0) { sum += r; on.push([e, r]); } }
    if (!C.tier) return; if (!live('soft') && !live('hard') && !on.length) { if (C.time) { C.glowAt -= C.time; C.time = 0; wipe(); } return; }   // 다 비면 시계를 0 으로 — 오래 켜 두어도 단정밀도 시각이 거칠어지지 않게
    C.time += dt; const s = Math.min(1, C.tier.rate / sum) * (C.still ? .6 : 1);
    for (const [e, r] of on) { e.acc += dt * r * s; while (e.acc >= 1) { e.acc--; const back = Math.min(dt, e.acc / (r * s)); for (const L of PRESET[e.name]) layer(L, 1, e.x, e.y, e.z, e, (e.delay || 0) - back); } }   // 프레임 사이 제 시각에 태어나게 (느린 화면에서 뭉치지 않게)
  }
  const count = p => { let n = 0; const q = P[p]; for (const st of [0, 1]) for (let i = 0; i < q.used[st]; i++) { const o = (q.base[st] + i) * STRIDE, t = C.time - q.data[o + 3]; if (t >= 0 && t < q.data[o + 7]) n++; } return n; };
  return Object.assign(C, { put, burst, stream, drip, glow, fault, emit, spark, dust, setTier, tick, live, count });
}

/* ── 신규 엔진(WebGPU): GLSL 을 못 쓰므로 같은 프리셋을 예전 스프라이트 입자(emit · spark)로 흘려보낸다. 물결 · 종이 · 빛얼룩은 없다 ── */
export function legacyKit(emit, spark, opt = {}) {
  const C = createCore(opt); let day = .4; const setTier = C.setTier; C.setTier = q => setTier(q === 'low' || q === 'igpu' ? null : q);
  const pool = C.P, seen = { soft: 0, hard: 0 };
  // 고리 버퍼에 적힌 새 칸을 태어날 때가 되면 옮긴다
  C.flush = () => { for (const p of ['soft', 'hard']) { const q = pool[p]; if (q.writes === seen[p]) continue; seen[p] = q.writes; for (const st of [0, 1]) for (let i = 0; i < q.used[st]; i++) { const o = (q.base[st] + i) * STRIDE, d = q.data; if (!(d[o + 7] > 0) || d[o + 16] < 0) continue; if (d[o + 3] > C.time) { seen[p] = -1; continue; }
    const ty = d[o + 16], hard = p === 'hard'; d[o + 16] = -1; if (hard && (ty === T.ring || ty === T.paper || ty === T.leaf || ty === T.glow)) continue; const L = d[o + 19] > .5 ? 1 : .25 + .5 * day, sz = hard ? Math.max(.012, d[o + 12] * 6) : d[o + 12] * 2.8;
    if (hard && ty === T.spark) { spark(d[o], d[o + 1], d[o + 2], 1); continue; }
    emit(d[o], d[o + 1], d[o + 2], d[o + 4], d[o + 5], d[o + 6], d[o + 7], [d[o + 8] * L, d[o + 9] * L, d[o + 10] * L], d[o + 11], sz, d[o + 14], d[o + 15], hard ? 0 : d[o + 13] * 2.8); } } };
  return { on: () => !!C.tier, burst: C.burst, stream: C.stream, drip: C.drip, glow: C.glow, fault: C.fault, setTier: C.setTier, setOpts: o => Object.assign(C, o), setFlash() {}, core: C, update(dt, c, cam) { day = Math.min(1, (c.day ?? .4) + .3 * Math.min(1.5, c.lum ?? .5)); C.tick(dt, cam && cam.position); C.flush(); } };
}

/* ── 그리기 ── */
// 128×128 이어 붙는 노이즈 (R · G 서로 다른 fbm). 시작할 때 한 번 굽는다
export function noisePixels(n = 128) {
  const out = new Uint8Array(n * n * 4), lat = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, sm = f => f * f * f * (f * (f * 6 - 15) + 10);
  const f = (u, v, s) => { let a = 0, w = .5, t = 0; for (let p = 5; p <= 40; p *= 2) { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j), L = (q, r) => lat(q % p, r % p, s + p); a += w * ((L(i, j) * (1 - fx) + L(i + 1, j) * fx) * (1 - fy) + (L(i, j + 1) * (1 - fx) + L(i + 1, j + 1) * fx) * fy); t += w; w *= .55; } return a / t; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) out[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(255 * (.5 + (f(x / n, y / n, c * 19 + 3) - .5) * 1.9))));
  for (let i = 3; i < out.length; i += 4) out[i] = 255; return out;
}
const COMMON = `
  uniform highp sampler2D tDepth; uniform vec2 uNF; uniform float uPx, uFog; uniform vec3 uFogC, uAmb, uFlP, uFlD, uFlC; uniform vec2 uFlA;
  float dist(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }   // 깊이 → 눈에서의 거리
  // 손전등: 진짜 등의 자리 · 방향 · 세기. 너무 가까우면 하얗게 날아가지 않게 눌러 준다
  vec3 torch(vec3 w){ vec3 d = w - uFlP; float r = max(.05, length(d)), c = smoothstep(uFlA.x, uFlA.y, dot(d / r, uFlD)), e = c * c * pow(r, -1.3) * smoothstep(30., 18., r); vec3 L = uFlC * e; return L / (1. + max(L.r, L.b) * .45); }
  float torchK(vec3 w){ return mix(.24, .55, smoothstep(.3, 1.9, length(w - uFlP))); }   // 연기 · 먼지: 등 바로 앞의 것은 거의 투과한다 (발먼지 · 입김이 흰 덩어리로 타지 않게)`;
const SOFT_V = `${FLY} ${COMMON}
  varying vec2 vQ; varying vec3 vC, vW; varying vec4 vI; varying float vZ;   // vI: 불투명도 · 나이 · 부드러운 깊이 · 발광
  varying vec4 vS;
  void main(){
    vQ = position.xy; vC = iC.rgb; vW = iA.xyz; vI = vec4(0.); vZ = -1.; vS = vec4(0.); float t = uT - iA.w, u = t / iB.w;
    if (u < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec3 p = at(t); float s = iE.y * 6.283, R = max(0., iD.x + iD.y * t), fl = iE.x > .5 ? .34 : 1.;
    p += vec3(sin(s * 3. + t * 1.3), .35 * sin(s * 5. + t * .9), cos(s * 4. + t * 1.1)) * min(t, 2.) * .035;   // 공기의 느린 일렁임
    vec4 mv = viewMatrix * vec4(p, 1.); vec2 c = position.xy * R * vec2(1., fl); mv.xy += c; vZ = mv.z; float z = max(.01, -mv.z);
    vW = p + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * c.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * c.y;
    float a = iC.a * min(1., u * 9. + .08) * min(1., (1. - u) * 1.9); a *= smoothstep(.1, .45, z) * (1. - smoothstep(1.0, 2.0, R / z));   // 렌즈에 닿는 것 · 화면을 다 덮는 것은 옅게 (칠하는 넓이도 준다)
    vI = vec4(a, u, clamp(R * .4, .02, .22), iE.w); float rot = s + t * (iE.y - .5) * .5, k = iE.x > .5 ? 0. : 1.; vS = vec4(cos(rot * k), sin(rot * k), iE.y * 7.31, fract(iE.y * 23.7)); gl_Position = projectionMatrix * mv;
  }`;
const SOFT_F = `${COMMON}
  uniform sampler2D tNoise; uniform vec2 uLo; varying vec2 vQ; varying vec3 vC, vW; varying vec4 vI, vS; varying float vZ;
  void main(){
    float r = length(vQ); if (r > 1. || vI.x < .001) discard;
    // 이 화소가 맡은 깊이 칸 (합칠 때도 같은 칸을 본다)
    vec2 ds = vec2(textureSize(tDepth, 0)); float gap = dist(texelFetch(tDepth, ivec2(gl_FragCoord.xy / uLo * ds + .25), 0).r) + vZ; if (gap < 0.) discard;
    vec2 q = mat2(vS.x, -vS.y, vS.y, vS.x) * vQ, o = vS.zw; vec2 w = texture2D(tNoise, q * .21 + o).rg - .5; float n = texture2D(tNoise, q * .34 + w * .30 + o.yx + vec2(0., -vI.y * .10)).g;
    float a = 1. - smoothstep(.10, 1., r + (n - .5) * .85); a *= mix(.5, 1.25, n); a *= smoothstep(vI.y * .75 - .28, vI.y * .75 + .22, n + .28 * (1. - r));   // 가장자리가 울퉁불퉁하고, 나이 들수록 결을 따라 뜯겨 사라진다
    a *= vI.x * clamp(gap / vI.z, 0., 1.); if (a < .0015) discard;
    float up = texture2D(tNoise, q * .34 + w * .30 + o.yx + vec2(0., -vI.y * .10) + vec2(vS.y, vS.x) * .045).g, th = clamp(.85 + (n - up) * 1.6, .55, 1.3);   // 위쪽이 밝고 아래가 그늘진 두께
    vec3 L = uAmb * th + torch(vW) * torchK(vW) * mix(1., th, .6), col = mix(vC * L, vC, vI.w); float f = exp(-uFog * uFog * vZ * vZ);
    gl_FragColor = vec4((col * f + uFogC * (1. - f) * (1. - vI.w)) * a, a * (1. - vI.w));
  }`;
const HARD_V = `${FLY} ${COMMON}
  varying vec2 vQ; varying vec3 vC, vL, vV; varying vec4 vI;   // vI: 종류 · 나이 · 불투명도 · 씨앗
  void main(){
    vQ = position.xy; vC = iC.rgb; vL = vec3(0.); vV = vec3(0., 0., -1.); vI = vec4(iE.x, 0., 0., iE.y); float t = uT - iA.w, u = t / iB.w, T = iE.x;
    if (u < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec3 p = at(t); vec4 mv = viewMatrix * vec4(p, 1.); float z = max(.02, -mv.z), px = z * uPx, a = iC.a, s = iE.y;
    if (T < 1.5) {   // 불꽃 · 물방울: 잠깐 전 자리에서 지금 자리까지 늘인 선 (빠를수록 길다)
      vec4 b = viewMatrix * vec4(at(max(0., t - (T < .5 ? .030 : .014))), 1.); if (b.z > -.05 || mv.z > -.05) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec2 d = mv.xy / -mv.z - b.xy / -b.z; float l = length(d); d = l > 1e-5 ? d / l : vec2(0., 1.); float w = max(iD.x, px * .8); a *= max(.35, iD.x / w); mv = mix(b, mv, position.x * .5 + .5); mv.xy += (d * position.x + vec2(-d.y, d.x) * position.y) * w; }
    else if (T < 2.5) { float R = iD.x + iD.y * (1. - exp(-3.2 * t)) * 1.1; mv = viewMatrix * vec4(p + vec3(position.x, 0., position.y) * R, 1.); a *= (1. - u) * (1. - u); }
    else if (T > 4.5 && T < 5.5) { float d2 = max(.01, dot(mv.xyz, mv.xyz) - iD.x * iD.x); mv.xy += position.xy * iD.x * min(4., length(mv.xyz) / sqrt(d2)); vL = (viewMatrix * vec4(iA.xyz, 1.)).xyz; vC *= a; a = iE.w > .5 ? exp(-u * 4.2) * (1. - u) : sin(3.14159 * u); vQ = vec2(iD.x, 0.); }
    else if (T > 3.5 && T < 4.5) { float w = max(iD.x, px * .75); a *= max(.4, iD.x / w) * min(1., (1. - u) * 3.) * min(1., u * 12. + .3); mv.xy += position.xy * w * 1.25; }
    else {   // 종이 · 잎: 떠 있는 동안만 기울며 흔들리고, 바닥에 닿으면 눕는다
      float air = smoothstep(.004, .12, p.y - iE.z), g = s * 6.283 + (1. - exp(-1.6 * t)) * (s - .5) * 7., k = air * (.75 * sin(t * (4.2 + s * 2.) + s * 20.)), m = air * .6 * cos(t * 3.4 + s * 31.); vec2 c = position.xy * iD.x * (T < 3.5 ? vec2(1., .62 + .5 * fract(s * 13.7)) : vec2(1., .62));
      vec3 X = vec3(cos(g) * cos(k), sin(k), sin(g) * cos(k)), Z = vec3(-sin(g) * cos(m), sin(m), cos(g) * cos(m)), N = normalize(cross(Z, X)); p += X * c.x + Z * c.y; p.xz += vec2(sin(t * 4.2 + s * 20.), cos(t * 3.4 + s * 31.)) * .05 * air; p.y = max(p.y, iE.z + .006);
      mv = viewMatrix * vec4(p, 1.); a *= smoothstep(0., .03, u) * smoothstep(1., .8, u); vec3 l = normalize(uFlP - p); vL = uAmb * (.7 + .3 * abs(N.y)) + torch(p) * (.15 + .5 * abs(dot(N, l))); }
    if (T < 2.5 || (T > 3.5 && T < 4.5)) vL = uAmb + torch(p) * (T < 2.5 ? .8 : .45);
    vV = mv.xyz; vI.y = u; vI.z = a * smoothstep(.06, .2, z) * exp(-uFog * uFog * z * z); gl_Position = projectionMatrix * mv;
  }`;
const HARD_F = `${COMMON}
  uniform float uCalm; varying vec2 vQ; varying vec3 vC, vL, vV; varying vec4 vI;
  void main(){
    float T = vI.x, u = vI.y, a = vI.z, sd = dist(texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r); if (a < .002) discard;
    if (T > 4.5 && T < 5.5) {   // 빛얼룩: 깊이에서 되짚은 벽 · 바닥 자리까지의 거리로 — 공중에 뜬 원판이 아니라 실제 면에 번진다
      if (sd > 60.) discard; vec3 P = vV * (sd / max(.02, -vV.z)), d = vL - P; float q = dot(d, d) / (vQ.x * vQ.x); if (q >= 1.) discard; vec3 N = cross(dFdx(P), dFdy(P)); float nl = .5, on = 1.; if (dot(N, N) > 0.) { N = normalize(N); if (dot(N, P) > 0.) N = -N; float h = dot(N, d); nl = max(0., h / max(.02, length(d))); on = smoothstep(-.05, .02, h); }   // 빛을 등진 면(벽 · 문짝 반대쪽)에는 안 번진다. 5cm 는 판 속에 살짝 묻힌 자리의 여유
      float f = (1. - q) * (1. - q) / (1. + 14. * q); gl_FragColor = vec4(vC * f * on * (.35 + .65 * nl) * a * .60, 0.); return; }
    float gap = sd + vV.z; if (gap < (T > 1.5 && T < 2.5 ? -.03 : -.004)) discard;
    if (T < .5) {   // 불꽃: 흰노랑 → 주황 → 검붉음으로 식는다
      float w = exp(-vQ.y * vQ.y * 3.5) * smoothstep(-1.05, .7, vQ.x) * smoothstep(1., .8, abs(vQ.y)); vec3 c = u < .35 ? mix(vec3(6.5, 5.2, 3.1), vec3(5., 2.1, .5), u / .35) : mix(vec3(5., 2.1, .5), vec3(.7, .10, .015), min(1., (u - .35) / .55));
      gl_FragColor = vec4(c * vC * w * a * smoothstep(1., .75, u) * mix(1., .5, uCalm), 0.); return; }
    if (T < 1.5) { float w = smoothstep(1., .2, abs(vQ.y)) * smoothstep(-1.1, .1, vQ.x) * smoothstep(1., .6, vQ.x); a *= w; gl_FragColor = vec4(vC * vL * a * (.55 + .9 * smoothstep(.35, 0., abs(vQ.y + .15))), a * .45); return; }   // 물방울: 가운데 밝은 줄
    if (T < 2.5) { float r = length(vQ); vec3 g = (vec3(r) - vec3(.86, .70, .46)) * vec3(13., 11., 13.); g = exp(-g * g); float k = g.x, d = g.y, i = .5 * g.z; if (r > 1.) discard; gl_FragColor = vec4(vC * vL * (k + i) * a * .55, clamp((k * .25 + d * .5) * a, 0., 1.)); return; }   // 고리: 밝은 마루 + 어두운 골
    if (T > 3.5 && T < 4.5) { a *= smoothstep(1., .45, length(vQ)); float e = step(1.2, max(vC.r, vC.b)); gl_FragColor = vec4(vC * mix(vL, vec3(1.), e) * a, a * (1. - e)); return; }
    float edge = 1., sh = 1.; if (T > 5.5) { float x = vQ.x, y = vQ.y * 1.05, half_ = .62 * (1. - pow(abs(x), 1.8)) * (1. + .10 * sin(x * 21.)); edge = step(abs(y), half_); sh = .72 + .28 * smoothstep(0., .07, abs(y)) - .12 * step(.8, fract((x + abs(y) * .8) * 4.)); }
    else { float t = fract(vI.w * 7.7); vec2 q = abs(vQ); edge = step(q.x + .03 * sin(vQ.y * 19. + vI.w * 40.), .97) * step(q.y + .02 * sin(vQ.x * 23.), .97) * step(vQ.x * (t - .2) + vQ.y, 1.45 - t * .25); sh = .93 + .07 * sin(vQ.x * 3. + vI.w * 9.); float ln = step(.72, fract(vQ.y * 7.)) * step(abs(vQ.x), .72 - .3 * fract(floor(vQ.y * 7.) * .37 + vI.w * 9.)) * step(abs(vQ.y), .78); sh *= 1. - .30 * ln; }
    if (edge * a < .01) discard; gl_FragColor = vec4(vC * vL * sh * a, a);
  }`;
const QUAD_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// 절반 크기 연기를 가까운 네 칸에서 깊이가 비슷한 쪽으로 섞어 얹는다 — 앞 기둥 윤곽에 연기가 번지지 않게
const MERGE_F = `uniform sampler2D tFx; uniform highp sampler2D tDepth; uniform vec2 uNF; varying vec2 vUv;
  float dist(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
  void main(){
    vec4 l = texture2D(tFx, vUv); vec2 sz = vec2(textureSize(tFx, 0)), ds = vec2(textureSize(tDepth, 0)); if (l.a + l.r + l.b < .0015) discard; float z = dist(texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r);
    vec2 p = vUv * sz - .5, f = fract(p); ivec2 b = ivec2(floor(p)), hi = ivec2(sz) - 1; vec4 s = vec4(0.); float w = 0.;
    for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1), q = clamp(b + o, ivec2(0), hi); vec2 g = mix(1. - f, f, vec2(o)); float k = (g.x * g.y + .002) * exp2(-min(30., abs(dist(texelFetch(tDepth, ivec2((vec2(q) + .5) / sz * ds + .25), 0).r) - z) * 24. / z)); s += texelFetch(tFx, q, 0) * k; w += k; }
    gl_FragColor = w > 0. ? s / w : l;
  }`;

// 화면에 그리는 키트. o = { FullScreenQuad, depth: () => 깊이 텍스처, fog: () => scene.fog }
export function createKit(THREE, o) {
  const buf = {}, core = createCore({ rng: o.rng, onWrite: (p, i) => { const b = buf[p.name]; if (b.updateRanges.length > 48) { b.clearUpdateRanges(); b.full = true; } if (!b.full) b.addUpdateRange(i * STRIDE, STRIDE); b.needsUpdate = true; } });
  const u = { uT: { value: 0 }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(.05, 320) }, uPx: { value: .001 }, uFog: { value: 0 }, uFogC: { value: new THREE.Color(0) }, uAmb: { value: new THREE.Vector3(.05, .05, .05) }, uFlP: { value: new THREE.Vector3() }, uFlD: { value: new THREE.Vector3(0, 0, -1) }, uFlC: { value: new THREE.Vector3() }, uFlA: { value: new THREE.Vector2(.85, 1) },
    tNoise: { value: null }, uLo: { value: new THREE.Vector2(1, 1) }, uCalm: { value: 0 }, tFx: { value: null } };
  const pm = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };   // 앞곱셈: 연기와 빛나는 것을 한 번에
  const mat = (name, v, f, more = {}) => new THREE.ShaderMaterial({ name, uniforms: u, vertexShader: v, fragmentShader: f, ...pm, ...more });
  const M = { soft: mat('fxSoft', SOFT_V, SOFT_F), hard: mat('fxHard', HARD_V, HARD_F), merge: mat('fxMerge', QUAD_V, MERGE_F) }, mesh = {};
  for (const p of ['soft', 'hard']) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const b = buf[p] = new THREE.InstancedInterleavedBuffer(core.P[p].data, STRIDE, 1); b.setUsage(THREE.DynamicDrawUsage); ['iA', 'iB', 'iC', 'iD', 'iE'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = 0;
    const m = mesh[p] = new THREE.Mesh(g, M[p]); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'fx_' + p;
  }
  const flush = () => { for (const p in buf) if (core.P[p].reset) { core.P[p].reset = false; buf[p].clearUpdateRanges(); buf[p].full = true; buf[p].needsUpdate = true; } };   // 비운 버퍼는 다음에 그릴 때 통째로 올린다
  let rt = null, quad = null, flash = null; const v = new THREE.Vector3(), cc = new THREE.Color(), K = { core, uniforms: u, materials: [M.soft, M.hard, M.merge], drawn: 0,
    on: () => !!core.tier, get live() { return core.live('soft') || core.live('hard'); },
    burst: core.burst, stream: core.stream, drip: core.drip, glow: core.glow, fault: core.fault, emit: core.emit, spark: core.spark, dust: core.dust,
    setTier(q) { core.setTier(q === 'low' || q === 'igpu' ? null : q); if (!core.tier && rt) { rt.dispose(); rt = null; } flush(); },
    setOpts(q) { Object.assign(core, q); u.uCalm.value = core.calm ? 1 : 0; }, setFlash(l) { flash = l; }, get lit() { return !!flash && flash.intensity > 1; } };
  // 매 프레임 (그리기 전). c = fx.render 에 넘어온 값: lum 주변 조도 · day · outdoors
  K.update = (dt, c, camera) => {
    if (!core.tier) return; core.tick(dt, v.setFromMatrixPosition(camera.matrixWorld)); flush(); if (!K.live) { K.drawn = 0; return; }
    const L = Math.min(3, Math.max(0, c.lum ?? .5)), A = u.uAmb.value, out = !!c.outdoors; if (out) { const k = .035 + .6 * Math.max(0, Math.min(1, c.day ?? 0)) + .10 * Math.max(0, L - .6); A.set(k * .82, k * .9, k * 1.06); } else { const k = .018 + .17 * L; A.set(k * .97, k, k * .96); }   // 방 밝기에 맞춘 연기의 바탕빛 — 불 꺼진 곳에서는 거의 안 보이고 손전등에만 드러난다
    u.uT.value = core.time; u.tDepth.value = o.depth(); u.uNF.value.set(camera.near, camera.far); const f = o.fog && o.fog(); u.uFog.value = f && f.density ? f.density : 0; if (f) u.uFogC.value.copy(f.color);
    const I = flash ? flash.intensity / Math.PI : 0; if (I > 0) { flash.updateWorldMatrix(true, false); flash.target.updateWorldMatrix(true, false); u.uFlP.value.setFromMatrixPosition(flash.matrixWorld); u.uFlD.value.setFromMatrixPosition(flash.target.matrixWorld).sub(u.uFlP.value).normalize(); cc.copy(flash.color); u.uFlA.value.set(Math.cos(flash.angle), Math.cos(flash.angle * .35)); } else cc.setRGB(0, 0, 0); u.uFlC.value.set(cc.r * I, cc.g * I, cc.b * I);
  };
  // 합성기 패스: resolve 바로 뒤 · 블룸 앞. 읽는 버퍼(RT2)에 얹고 자리를 바꾸지 않는다
  K.pass = { enabled: false, needsSwap: false, clear: false, renderToScreen: false, isKit: true, camera: null, setSize() {}, dispose() { if (rt) rt.dispose(); },
    render(r, wb, rb) {
      K.drawn = 0; const cam = K.pass.camera, prevC = r.autoClear; if (!cam) return; r.autoClear = false; u.uPx.value = 2 / (cam.projectionMatrix.elements[5] * rb.height);
      for (const p of ['soft', 'hard']) { const q = core.P[p]; mesh[p].geometry.instanceCount = q.used[1] ? q.base[1] + q.used[1] : q.used[0]; }
      if (core.live('soft')) {
        if (!u.tNoise.value) { const t = new THREE.DataTexture(noisePixels(), 128, 128, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; u.tNoise.value = t; }
        const n = core.tier === TIERS.mid ? 3 : 2, w = Math.max(1, Math.floor(rb.width / n)), h = Math.max(1, Math.floor(rb.height / n));   // 보통은 1/3 크기: 연기는 흐릿해서 차이가 거의 없고 칠하는 값이 절반 아래다
        if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
        const a = r.getClearAlpha(); r.getClearColor(cc); u.uLo.value.set(w, h); u.tFx.value = null; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(true, false, false); r.setClearColor(cc, a); r.render(mesh.soft, cam);
        if (!quad) quad = new o.FullScreenQuad(M.merge); u.tFx.value = rt.texture; r.setRenderTarget(rb); quad.render(r); u.tFx.value = null; K.drawn += 2; }
      if (core.live('hard')) { r.setRenderTarget(rb); r.render(mesh.hard, cam); K.drawn++; }
      for (const p in buf) if (core.live(p)) buf[p].full = false; r.autoClear = prevC;
    } };
  return K;
}
