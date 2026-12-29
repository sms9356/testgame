// 청운호 연못 자리표 (v573): 물가 선 · 호안 돌 · 수련 · 창포 · 등 자리가 모두 여기서 나온다 (모델 · 물 셰이더 · 도면 · 시험이 같이 읽는다)
//   · 충돌 상자(megaCampus15000.js 의 물 · 데크 · 정자 · 목교)와 산책로는 예전 그대로다 — 난간 안쪽 모양만 바뀐다
//   · 좌표는 월드 m (x 동 · z 남). 땅 판이 y −.018 이라 물은 y 0 이고, 깊이는 셰이더가 굴절해서 보여 준다 (땅을 파지 않는다)
export const WY = 0, LAKE = { x1: -21, x2: 3, z1: -92, z2: -80, r: 3.5 }, SITE = { cx: -9, cz: -86, x1: -26, x2: 8, z1: -96, z2: -76 };
export const DECK = { x: -19.5, z: -85, rx: 4, rz: 3, top: .3 }, PAVILION = { x: -2, z: -88.5, r: 2.6, top: .3 }, BRIDGE = { x1: .4, x2: 4.6, z1: -89.5, z2: -87.5, top: .25 }, ISLET = { x: -8.5, z: -86 };
export const DEPTH = .55;   // 가장 깊은 곳
export const LAMPS = [[-24.2, -94.2], [6.2, -94.2], [-24.2, -77.8], [6.2, -77.8], [-9, -94.4], [-14, -77.6], [-6, -77.6]], LAMP_Y = 3.32;
// 물가 선: 조절점을 지나는 닫힌 곡선 (북서에서 시계 방향)
const CP = [[-19.5, -90.2], [-16.9, -91.15], [-13.2, -90.5], [-9.6, -91.2], [-5.6, -91.3], [-1.4, -91.45], [1.5, -91.0], [2.15, -89.3], [2.25, -87.3], [1.7, -84.6], [.5, -82.0], [-2.6, -80.95], [-6.2, -81.35], [-9.3, -82.3], [-12.3, -81.4], [-15.8, -80.95], [-18.7, -81.75], [-19.9, -83.4], [-20.2, -85.8], [-20.2, -88.4]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function shoreline(step = .3) {   // 고른 간격 점 [x, z] 목록
  const D = [], n = CP.length; for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) { const [a, b, c, d] = [0, 1, 2, 3].map(j => CP[(i + j - 1 + n) % n]), t = k / 24; D.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]); }
  const L = [0]; for (let i = 1; i <= D.length; i++) { const a = D[i - 1], b = D[i % D.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const T = L[D.length], m = Math.round(T / step), out = []; for (let i = 0, j = 0; i < m; i++) { const s = T * i / m; while (L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j]), a = D[j], b = D[(j + 1) % D.length]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  out.len = T; return out;
}
const LINE = shoreline(.25);
// 물가까지 거리 (물속 +, 땅 −)
export function shoreDist(x, z, P = LINE) {
  let d2 = 1e9, inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), ex = x - ax - ux * t, ez = z - az - uz * t; d2 = Math.min(d2, ex * ex + ez * ez); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside; }
  return (inside ? 1 : -1) * Math.sqrt(d2);
}
// 난간 줄(둥근 네모)까지 거리: 안쪽 −
export function railDist(x, z, q = 0) { const cx = (LAKE.x1 + LAKE.x2) / 2, cz = (LAKE.z1 + LAKE.z2) / 2, hx = (LAKE.x2 - LAKE.x1) / 2 + q, hz = (LAKE.z2 - LAKE.z1) / 2 + q, r = LAKE.r, dx = Math.abs(x - cx) - hx + r, dz = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - r; }
export const onDeck = (x, z, m = 0) => ((x - DECK.x) / (DECK.rx + m)) ** 2 + ((z - DECK.z) / (DECK.rz + m)) ** 2 < 1;
export const onStruct = (x, z, m = 0) => onDeck(x, z, m) || Math.hypot(x - PAVILION.x, z - PAVILION.z) < PAVILION.r + m || (x > BRIDGE.x1 - m && x < BRIDGE.x2 + m && z > BRIDGE.z1 - m && z < BRIDGE.z2 + m);
const rng = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const ROCK = { half: [.33, .21, .25], n: 6 };   // plantModels.js 'rock' 모형 하나의 반치수 (길이 · 높이 · 깊이) — 원점이 물 높이
// 호안 돌 [x, y, z, ry, 크기 3, 모양]: 물가를 따라 서로 물리게 눕히고, 자리가 있으면 뒤 · 위로 한 단 더
export function rocks() {
  const r = rng(5731), P = shoreline(.05), n = P.length, out = [], put = (i, off, y, s) => { const a = P[(i + n) % n], b = P[(i + 3 + n) % n], c = P[(i - 3 + n) % n], tx = b[0] - c[0], tz = b[1] - c[1], l = Math.hypot(tx, tz), nx = tz / l, nz = -tx / l, x = a[0] + nx * off, z = a[1] + nz * off;   // nx, nz = 땅 쪽
      if (railDist(x, z) > -.30 || onDeck(x, z, -.15) || Math.hypot(x - PAVILION.x, z - PAVILION.z) < PAVILION.r + .1 || (x > BRIDGE.x1 && x < BRIDGE.x2 && z > BRIDGE.z1 + .1 && z < BRIDGE.z2 - .1)) return false;
      out.push([x, y, z, -Math.atan2(tz, tx) + (r() - .5) * .5 + (r() < .5 ? Math.PI : 0), [s * (.9 + r() * .25), s * (.82 + r() * .4), s * (.88 + r() * .3)], (r() * ROCK.n) | 0]); return true; };
  for (let i = 0; i < n;) { const s = .82 + r() ** 1.7 * .95, w = ROCK.half[0] * 2 * s; put(i + Math.round(w / .1), .10 + r() * .10, WY + (r() - .5) * .03, s); if (r() < .42) put(i + Math.round(w * (.5 + r() * .6) / .05), .56 + r() * .12, WY + .05 + r() * .04, .8 + r() * .5); i += Math.max(5, Math.round(w * (.80 + r() * .22) / .05)); if (r() < .10) i += 7; }
  for (const [dx, dz, s] of [[0, 0, 1.25], [.62, .16, .95], [-.5, .28, .8], [.12, -.42, .7]]) out.push([ISLET.x + dx, WY - .03, ISLET.z + dz, r() * 6.28, [s, s * .85, s], (r() * ROCK.n) | 0]);   // 가운데 돌섬 (밤이라 꺼 둔 분수 자리)
  for (const [x, z, s] of [[-14.6, -89.4, .62], [-11.4, -82.9, .5], [-3.9, -82.2, .55], [.6, -84.6, .6], [-16.9, -82.4, .55], [-6.6, -90.2, .5]]) out.push([x, WY - .07, z, r() * 6.28, [s, s * .7, s], (r() * ROCK.n) | 0]);   // 얕은 곳에 머리만 내민 돌
  return out;
}
// 물에 사는 것 · 떠 있는 것 · 물가 덤불 [종, 모양, x, y, z, ry, 크기]
export function planting() {
  const r = rng(909), O = [], add = (k, v, x, z, s = 1, y = WY) => O.push([k, v, x, y, z, r() * 6.28, s]);
  for (const [x, z, n] of [[-12.6, -83.7, 3], [-4.4, -83.2, 3], [-13.7, -87.7, 2], [-7.4, -89.3, 2], [-.5, -84.2, 2], [-17.3, -90.0, 1]]) for (let i = 0; i < n; i++) { const a = i * 2.1 + x, d = i ? .82 : 0; add('lily', i + (x | 0) & 3, x + Math.cos(a) * d, z + Math.sin(a) * d * .8, .92 + r() * .2, WY + .012); }
  for (const [x, z, n] of [[-14.3, -81.5, 3], [-6.5, -81.75, 3], [1.0, -83.6, 3], [-16.3, -90.75, 2], [-10.9, -90.55, 3], [-4.6, -90.95, 2], [1.35, -90.4, 1]]) for (let i = 0; i < n; i++) add('reed', i, x + (i - (n - 1) / 2) * .34 + (r() - .5) * .1, z + (r() - .5) * .22, .85 + r() * .4);
  for (let i = 0, k = 0; i < 200 && k < 24; i++) { const P = LINE[(i * 97 + 13) % LINE.length], q = .5 + r() * .8, a = r() * 6.28, x = P[0] + Math.cos(a) * q, z = P[1] + Math.sin(a) * q; if (shoreDist(x, z) > .3 && !onStruct(x, z, .3)) add('floats', k++, x, z, 1, WY + .010); }   // 바람에 물가로 몰린 낙엽
  const S = shoreline(.9); S.forEach((p, i) => { const q = .35 + r() * .55, d = [p[0] - SITE.cx, p[1] - SITE.cz], c = S[(i + 1) % S.length], tx = c[0] - p[0], tz = c[1] - p[1], l = Math.hypot(tx, tz), x = p[0] + tz / l * q, z = p[1] - tx / l * q; if (railDist(x, z) > -.12 || onStruct(x, z, .1)) return; add('tuft', i, x, z, .8 + r() * .5, bankY(x, z) - .01); if (i % 3 === 0) add('litter', i, x, z, .8, bankY(x, z) + .015); });
  for (const [k, x, z, s] of [['ball', -19.7, -91.0, 1.05], ['azalea', .9, -80.95, .95], ['ball', 1.95, -82.0, .9], ['azalea', -18.9, -80.9, .8], ['ball', -9.4, -81.0, .92], ['azalea', -10.6, -80.85, .85], ['azalea', -13.4, -91.35, .72], ['ball', 2.1, -91.3, .7]]) if (railDist(x, z) < -.25) add(k, (x * 7 | 0) & 1, x, z, s, bankY(x, z) - .03);
  return O;
}
// 둑 높이: 물속 −.02 → 물가 .015 → 돌 뒤 마루 .24 → 난간 .06
export function bankY(x, z) { const d = -shoreDist(x, z), e = -railDist(x, z, .02), w = .5 + .5 * Math.sin(x * 1.7 + z * .9) * Math.sin(z * 1.3 - x * .6), ss = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }; if (d < 0) return WY + .015 + Math.max(-.045, d * .2); return .015 + (.045 + (.12 + .10 * w) * ss(.0, .55, e)) * ss(0, .5, d); }
