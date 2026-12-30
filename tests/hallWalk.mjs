// 시험 도우미: 높이를 따라 걷는 보행 (game.js 와 같은 규칙) — 체육관 · 수영장 · 공동구 시험이 함께 쓴다
//   걷는 사람 반지름 .32 (game.js collide) · 한 번에 .34 까지 올라선다 · 발밑 받침은 .1 안의 가장 높은 윗면 · 낮은 곳으로는 내려앉는다
export const STEP = .34, R = .32, G = .05;
export const boxes = list => list.map(([a, b, c, d, o = {}]) => ({ x1: Math.min(a, b), x2: Math.max(a, b), z1: Math.min(c, d), z2: Math.max(c, d), ...o }));
export function field(cols) {
  const C = 1, map = new Map(); for (const c of cols) for (let i = Math.floor((c.x1 - .35) / C); i <= Math.floor((c.x2 + .35) / C); i++) for (let j = Math.floor((c.z1 - .35) / C); j <= Math.floor((c.z2 + .35) / C); j++) { const k = i * 10000 + j; map.has(k) ? map.get(k).push(c) : map.set(k, [c]); }
  const near = (x, z) => map.get(Math.floor(x / C) * 10000 + Math.floor(z / C)) || [];
  const blocked = (x, z, foot, r = R) => near(x, z).some(c => !(c.h != null && c.h <= foot + STEP) && x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r);
  const support = (x, z, foot) => near(x, z).reduce((s, c) => c.h != null && c.h <= foot + STEP && c.h > s && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 ? c.h : s, 0);
  return { near, blocked, support };
}
// 걸어서 닿는 자리 [x, z, 발 높이]. box = [x1, x2, z1, z2] 밖으로는 나가지 않는다
export function walk(cols, [x0, z0, y0 = 0], box) {
  const F = field(cols), seen = new Set(), out = [], q = [[Math.round(x0 / G), Math.round(z0 / G), y0]], key = (i, j, y) => (i + 2000) * 4000 + j + 2000 + Math.round(y * 50) * 2e7;
  while (q.length) { const [i, j, y] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (x < box[0] || x > box[1] || z < box[2] || z > box[3] || F.blocked(x, z, y)) continue; const f = F.support(x, z, y), k = key(a, b, f); if (seen.has(k)) continue; seen.add(k); out.push([x, z, f]); q.push([a, b, f]); } }
  return out;
}
// 사람 자리 p 에서 물건 [x, z, 높이] 사이를 벽(높이 제한 없는 상자)이 막는가. 물건 쪽 끝 .16 은 벽에 붙은 물건이라 보지 않는다
export function sees(cols, p, x, z) { const d = Math.hypot(x - p[0], z - p[1]), n = Math.ceil(d / .06); for (let i = 1; i < n; i++) { const t = i / n; if (d * (1 - t) < .16) break; const a = p[0] + (x - p[0]) * t, b = p[1] + (z - p[1]) * t; if (cols.some(c => c.h == null && !c.water && a > c.x1 && a < c.x2 && b > c.z1 && b < c.z2)) return false; } return true; }
// 손이 닿는 자리가 있는가: 반경 r 안 · 벽 너머가 아니고 · 눈높이에서 너무 위아래가 아니다
export const touch = (cols, reach, x, z, h, r) => reach.find(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r && Math.hypot(p[0] - x, p[1] - z) < r && Math.abs(p[2] + 1.2 - h) < 1.75 && sees(cols, p, x, z)) || null;
export const area = (reach, r, y) => new Set(reach.filter(p => p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2 && (y == null || Math.abs(p[2] - y) < .02)).map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2))).size * G * G;
// 배치표 상호작용 자리의 실제 위치 (dormLife.installPlanLife 와 같은 셈)
export const spotAt = s => { const m = s.k, c = Math.cos(m.ry), n = Math.sin(m.ry), v = m.v || [1, 1, 1]; return [m.x + s.fx * v[0] * c + s.fz * v[2] * n, m.z - s.fx * v[0] * n + s.fz * v[2] * c, m.y + s.h]; };
// 브라우저 없는 문서 흉내
export function fakeDom() { const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 10 }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
  globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) }; globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop }; }
// 조사 지점 고르기 (game.js findInteract 의 점수): list = [{ x, z, y, r, prio, item }] 가운데 target 이 이기는 자리가 있는가. 사람은 target 을 바라본다 · 거리는 2.3(줍는 것) / 1.7
export function wins(cols, reach, target, list) {
  const wall = cols.filter(c => c.h == null && !c.water), los = (a, b, x, z) => !wall.some(r => { let t0 = 0, t1 = 1; for (const [o, d, p, q] of [[a, x - a, r.x1, r.x2], [b, z - b, r.z1, r.z2]]) { if (Math.abs(d) < 1e-9) { if (o < p || o > q) return false; continue; } let u = (p - o) / d, v = (q - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } return t0 < t1; });
  const score = (o, p, fx, fz) => { const dx = o.x - p[0], dz = o.z - p[1], d = Math.hypot(dx, dz), f = (dx * fx + dz * fz) / Math.max(d, .01); if (o.item) return d > 2.3 || f <= .72 || !los(p[0], p[1], o.x, o.z) ? -9 : f - d * .1 + (o.prio || 0);
    if (d > Math.min(o.r || 1.6, 1.7) || f <= (o.search ? .6 : d < .8 ? .2 : .55)) return -9; const k = Math.max(0, d - .35) / d; if (d > .45 && !los(p[0], p[1], p[0] + dx * k, p[1] + dz * k)) return -9; return f - d * .1 + (o.search ? -.05 : .1) + (o.prio || 0) - (o.y < 2.6 && p[2] < 2.5 ? Math.min(.15, Math.abs(1.55 + p[2] - o.y) * .35) : 0); };
  const near = reach.filter(p => { const d = Math.hypot(p[0] - target.x, p[1] - target.z); return d < 1.7 && d > .15; }); let n = 0; const lose = new Set();
  for (let i = 0; i < near.length; i += target.r < .7 ? 1 : 5) { const p = near[i], d = Math.hypot(target.x - p[0], target.z - p[1]), fx = (target.x - p[0]) / d, fz = (target.z - p[1]) / d, s = score(target, p, fx, fz); if (s <= 0) continue; const w = list.find(o => o !== target && Math.abs(o.x - p[0]) < 2.4 && Math.abs(o.z - p[1]) < 2.4 && score(o, p, fx, fz) >= s); if (w) lose.add(w.n); else n++; }
  return { n, lose: [...lose] };
}
// ── 두 건물이 함께 쓰는 검사 ──
const short = m => m.replace(/^fac\/SM_FAC_/, ''), sized = (PLAN, MB, k) => { if (MB[k.m]) return MB[k.m]; const s = PLAN.SZ[short(k.m)]; return s && (BACK.test(short(k.m)) ? [-s[0] / 2, 0, 0, s[0] / 2, s[2], s[1]] : [-s[0] / 2, 0, -s[1] / 2, s[0] / 2, s[2], s[1] / 2]); };
const BACK = /^(GSE[AYD]|GBAR|GPAD|GESB|GHOL|PCLK|PLWB)$/;   // 원점이 뒷면인 것 (벽 · 단에 붙인다)
const span = (k, b) => { const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); } return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
// 크기표에 없는 모델 이름 (설계 크기 SZ 로 대신 잰다)
export const noBounds = (PLAN, MB) => [...new Set(PLAN.KIT.map(k => k.m))].filter(m => !MB[m]).sort();
// 가구가 자기 방 벽을 넘거나 천장에 닿는가. skip = 벽을 가로지르는 물건
export function outside(PLAN, MB, skip = /$^/) { const bad = []; for (const k of PLAN.KIT) { const r = PLAN.roomAt(k.x, k.z), b = sized(PLAN, MB, k); if (!b) { bad.push('크기 없음 ' + k.m); continue; } if (!r || skip.test(k.m)) continue; const [x1, x2, z1, z2] = span(k, b), v = k.v || [1, 1, 1], top = k.y + b[4] * v[1], q = [k.x + x1 - r.x1, r.x2 - k.x - x2, k.z + z1 - r.z1, r.z2 - k.z - z2]; if (Math.min(...q) < -.07 || top > (r.y || 0) + r.ce + .02 && top > r.ce + .02) bad.push([short(k.m), k.t || '', r.id, ...q.map(a => a.toFixed(2)), top.toFixed(2)].join(' ')); } return bad; }
// 보이는 모델과 충돌 상자가 같은 쪽을 향하는가
export function askew(PLAN, MB, skip = /$^/) { const bad = []; for (const k of PLAN.KIT) { if (!k.c || skip.test(k.m)) continue; const b = sized(PLAN, MB, k); if (!b) continue; const m = span(k, b), X = k.cx || 0, W = k.cz || 0, q = [X - k.c[0], X + k.c[0], W - k.c[1], W + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .27)) bad.push(`${k.t || ''} ${short(k.m)} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); } return bad; }
// 본체 GLB(압축은 풀어서)의 삼각형 [x, y, z 세 벌, 재질 이름]
export async function shell(file) {
  const { readFile } = await import('node:fs/promises'), { plainGlb } = await import('../tools/glb_plain.mjs'), b = plainGlb(await readFile(new URL(`../assets/models/fac/${file}.glb`, import.meta.url))), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n).toString()), T = []; if (J.nodes.length !== 1 || Object.keys(J.nodes[0]).some(k => /matrix|translation|rotation|scale/.test(k))) throw Error('본체가 한 덩어리 · 제자리가 아니다');
  const get = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], [A, s] = { 5126: [Float32Array, 4], 5125: [Uint32Array, 4], 5123: [Uint16Array, 2] }[a.componentType], o = b.byteOffset + 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0); return new A(b.buffer.slice(o, o + a.count * (a.type === 'VEC3' ? 3 : 1) * s)); };
  for (const p of J.meshes[0].primitives) { const v = get(p.attributes.POSITION), ix = get(p.indices), m = J.materials[p.material].name; for (let i = 0; i < ix.length; i += 3) T.push([...[0, 1, 2].flatMap(k => [...v.subarray(ix[i + k] * 3, ix[i + k] * 3 + 3)]), m]); } return T;
}
// 눈에 보이는 본체와 충돌이 맞는가 (가구는 빼고 구조만): floor 밟는 높이 · door 막힌 문 구멍 · wall 보이지 않는 벽 · pass 무릎(.5) 위로 몸이 뚫고 지나가는 것 (난간 · 기둥 · 관. 벽에 붙은 때 그림 STREAK · GRIME 은 물건이 아니다)
export async function shellFit(PLAN, hallCols, reach) {
  const T = await shell(PLAN.META.file), S = boxes(hallCols({ ...PLAN, KIT: [] })).filter(c => !c.water), map = new Map(), bad = { floor: [], door: [], wall: [], pass: [] }, n = { floor: 0, door: 0, wall: 0 }, at = (x, z) => Math.floor(x * 2) * 1000 + Math.floor(z * 2), { D, IX, IZ } = PLAN, yOf = (x, z) => (PLAN.roomAt(x, z) || {}).y || 0;
  for (const t of T) for (let i = Math.floor(Math.min(t[0], t[3], t[6]) * 2); i <= Math.floor(Math.max(t[0], t[3], t[6]) * 2); i++) for (let j = Math.floor(Math.min(t[2], t[5], t[8]) * 2); j <= Math.floor(Math.max(t[2], t[5], t[8]) * 2); j++) { const k = i * 1000 + j; map.has(k) ? map.get(k).push(t) : map.set(k, [t]); }
  const cast = (a, b) => { const d = b.map((v, i) => v - a[i]), m = Math.ceil(Math.hypot(d[0], d[2]) / .2) || 1, L = new Set(), x3 = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; for (let i = 0; i <= m; i++) for (const t of map.get(at(a[0] + d[0] * i / m, a[2] + d[2] * i / m)) || []) L.add(t); let best = null;
    for (const t of L) { const e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], f = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], h = x3(d, f), q = dot(e, h); if (Math.abs(q) < 1e-9) continue; const s = [a[0] - t[0], a[1] - t[1], a[2] - t[2]], u = dot(s, h) / q, r = x3(s, e), v = dot(d, r) / q, w = dot(f, r) / q; if (u >= 0 && v >= 0 && u + v <= 1 && w >= 0 && w <= 1 && (!best || w < best[0])) best = [w, t[9]]; } return best; };
  // 밟는 높이: 딛는 상자 모서리 .1 여유(support)에 걸친 자리는 빼고 .3 간격
  const W = 1100, feet = new Map(); for (const p of reach) { const i = Math.round(p[0] / G), j = Math.round(p[1] / G), f = p[2].toFixed(2); if (!feet.has(f)) feet.set(f, new Uint8Array(W * W)); feet.get(f)[(i + 550) * W + j + 550] = 1; if (i % 6 || j % 6 || Math.abs(p[0]) > IX || Math.abs(p[1]) > IZ) continue; const x = p[0] + .003, z = p[1] + .003, top = S.reduce((s, c) => c.h != null && c.h <= p[2] + .01 && x > c.x1 + .02 && x < c.x2 - .02 && z > c.z1 + .02 && z < c.z2 - .02 ? Math.max(s, c.h) : s, 0); if (Math.abs(top - p[2]) > .01) continue; n.floor++; const h = cast([x, p[2] + .3, z], [x, p[2] - .7, z]), g = h ? .3 - h[0] : NaN; if (!(Math.abs(g) < .05)) bad.floor.push(`${x.toFixed(1)},${z.toFixed(1)} 발 ${p[2].toFixed(2)} 보이는 바닥 ${h ? (p[2] + g).toFixed(2) : '없음'}`); }
  const doors = [...PLAN.WALLS.flatMap(w => w.op.filter(q => ['door', 'dbl', 'pass', 'shut', 'stage'].includes(q.k)).map(q => ({ id: q.id, z: w.ax === 'z', at: w.at, c: q.c, w: q.w }))), ...PLAN.EXTDOORS.map(e => ({ id: e.s + e.c, z: e.s === 'N' || e.s === 'S', at: { N: -D.D / 2, S: D.D / 2, W: -D.W / 2, E: D.W / 2 }[e.s], c: e.c, w: e.w, y: e.y || 0 }))];
  for (const q of doors) for (const o of [-.25, 0, .25]) { const u = q.c + o * q.w, P = s => q.z ? [u, 0, q.at + s] : [q.at + s, 0, u], y = q.y ?? Math.max(...[-.4, .4].map(s => yOf(P(s)[0], P(s)[2]))), [a, b] = [P(-.4), P(.4)]; a[1] = b[1] = y + 1.1; n.door++; const h = cast(a, b); if (h) bad.door.push(q.id + ' ' + h[1]); }
  for (const c of S) { if (c.h != null) continue; const X = c.x2 - c.x1 > c.z2 - c.z1, m = X ? (c.z1 + c.z2) / 2 : (c.x1 + c.x2) / 2, t = Math.min(c.x2 - c.x1, c.z2 - c.z1) / 2 + .08; for (let u = (X ? c.x1 : c.z1) + .06; u < (X ? c.x2 : c.z2) - .05; u += .25) { const P = s => X ? [u, 0, m + s] : [m + s, 0, u], [a, b] = [P(-t), P(t)], y = Math.min(...[-.5, .5].map(s => { const r = PLAN.roomAt(P(s)[0], P(s)[2]); return r ? r.y : 9; })); a[1] = b[1] = (y > 5 ? 0 : y) + 1; n.wall++; if (!cast(a, b)) bad.wall.push(`${a[0].toFixed(1)},${a[2].toFixed(1)}`); } }
  // 삼각형을 발 높이 위 .5 ~ 1.75 의 수평면으로 자른 선분이 걸어 다니는 자리 위에 있는가
  for (const t of T) if (!/STREAK|GRIME/.test(t[9])) for (const [f, on] of feet) for (const e of [.5, .6, .75, .93, 1.1, 1.55, 1.75]) { const y = +f + e, P = []; if (Math.min(t[1], t[4], t[7]) > y || Math.max(t[1], t[4], t[7]) < y) continue; for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) { const p = t[a + 1] - y, q = t[b + 1] - y; if ((p < 0) !== (q < 0)) { const k = p / (p - q); P.push([t[a] + (t[b] - t[a]) * k, t[a + 2] + (t[b + 2] - t[a + 2]) * k]); } } if (P.length !== 2) continue; const L = Math.ceil(Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / .05) || 1; for (let i = 0; i <= L; i++) { const x = P[0][0] + (P[1][0] - P[0][0]) * i / L, z = P[0][1] + (P[1][1] - P[0][1]) * i / L; if (on[(Math.round(x / G) + 550) * W + Math.round(z / G) + 550]) bad.pass.push(`${x.toFixed(1)},${z.toFixed(1)} 발 ${f} ${t[9]}`); } }
  for (const k in bad) bad[k] = [...new Set(bad[k])].slice(0, 12); return { bad, n };
}
// 네 언어 글: 빈 칸 · 한글 섞임
export function badText(tables) { const bad = []; for (const T of tables) for (const [k, v] of Object.entries(T)) for (const a of Array.isArray(v[0]) ? v : [v]) if (a.length !== 4 || a.some(s => typeof s !== 'string' || s.length < 2) || !/[가-힣]/.test(a[0]) || /[가-힣]/.test(a[1] + a[2] + a[3])) bad.push(k); return bad; }
// 가짜 장면에 상호작용을 붙인다 (급식실 시험의 stage 와 같다)
export function stager({ THREE, PLAN, kitItem, RIGGED, root, install, extra = {} }) {
  const Z = { ...PLAN.SITE };
  return ({ power = true, off = [], more = {} } = {}) => {
    const scene = new THREE.Scene(), group = new THREE.Group(), world = { props: [] }, S = { power, snd: [], said: [] }, q = [], P = { fear: .5, x: Z.cx, z: Z.cz, floor: 0, jy: 0, yaw: 0 }, cols = []; let now = 1000; group.name = root; scene.add(group);
    const rigs = group.userData.rigs = {}; for (const k of PLAN.KIT) { if (RIGGED.test(k.m)) { group.add(rigs[k.t] = new THREE.Group()); continue; } const m = kitItem(Z, k), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry).setPosition(m.x, m.y, m.z)); group.add(im); }
    const n = install({ THREE, scene, world, Z, cols, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, elec: c => S.power && !off.includes(c), lang: () => 'ko', raf: f => q.push(f), say: s => S.said.push(s), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; }, ...extra, ...more });
    const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
    return { world, scene, group, S, P, n, q, play, of: k => world.props.find(p => p.life === k), all: k => world.props.filter(p => p.life === k) };
  };
}
// 전기: 등마다 분전반에 차단기가 있고 · 한 방만 비추고 · 스위치에 손이 닿는다
export function wiring(PLAN, rows, cols, reach) { const bad = [], of = br => PLAN.PANELS.find(p => p.rows.some(r => r[0] === br)); for (const L of PLAN.LIGHTS) { const p = of(L.br); if (!p || !rows.has(`${p.id} ${L.br}`)) bad.push('차단기 ' + L.id); const rm = new Set(L.lamps.map(([x, z]) => (PLAN.roomAt(x, z) || {}).id)); if (rm.size !== 1 || rm.has(undefined)) bad.push('방 ' + L.id + ' ' + [...rm]); const r = PLAN.roomAt(L.sw[0], L.sw[1], .15); if (!touch(cols, reach, L.sw[0], L.sw[1], 1.2 + ((r && r.y) || 0), 1.2)) bad.push('스위치 ' + L.id); } if (new Set(PLAN.LIGHTS.map(L => L.id)).size !== PLAN.LIGHTS.length) bad.push('등 이름 겹침'); return bad; }
// world.js 의 buildGym · buildPool 을 가짜 도구로 실제로 돌려, 놓은 순서 · 자리 · 이름표를 돌려준다
export async function runItems(src, fn) {
  const G1 = await import('../gymPlan.js'), Q = await import('../poolPlan.js'), burn = [], list = [], items = [], props = [], lockers = [], cur0 = { f: 0, lamps: [] }, V = class { constructor() { this.userData = {}; } add() {} };
  const mk = (arr, k, x, y, z) => { const o = { k, x, y, z, floor: api.cur().f }; arr.push(o); list.push(o); }, api = {};
  const env = { THREE: { Group: V }, scene: new V(), floors: [cur0], items, props, lockers: { push: o => { list.push(Object.assign(o, { k: 'locker' })); lockers.push(o); } }, gymAt: G1.siteAt, GYM_AT: G1.ANCHORS, GYM_LN: G1.LN, poolAt: Q.siteAt, POOL_AT: Q.ANCHORS, POOL_Y: Q.Y, burnRnd: n => burn.push(n), finishGraph() {}, areaFloor: f => ({ f, nodes: [], edges: [] }),
    addKey: (n, i, x, y, z) => mk(items, `key:${n}:${i}`, x, y, z), addNote: (n, x, y, z) => mk(items, 'note:' + n, x, y, z), addPhoto: (n, x, y, z) => mk(items, 'photo:' + n, x, y, z), tapeRecorder: (n, x, y, z) => mk(props, 'tape:' + n, x, y, z), addMedkit: (x, y, z) => mk(items, 'medkit', x, y, z), addBattery: (x, y, z) => mk(items, 'battery', x, y, z) };
  const run = new Function('api', ...Object.keys(env), `let cur = floors[0]; api.cur = () => cur;\n${src}\nreturn { buildGym, buildPool };`)(api, ...Object.values(env)); run[fn](); return { burn, list };
}
// game.js 의 옛 저장 옮기기(facOldSave · facSettle)를 실제로 돌린다: (층, x, z, 물을 뺐는가) → 새 자리
export async function oldSaves(g) {
  const G1 = await import('../gymPlan.js'), Q = await import('../poolPlan.js'), A = await import('../audPlan.js'), { guardRest } = await import('../guardPlan.js'), YARD = await import('../yardPlan.js'), { hallCols } = await import('../hallKit.js'), { createColIndex } = await import('../colliders.js'), cut = (a, b) => { const i = g.indexOf(a), j = g.indexOf(b, i); if (i < 0 || j < 0) throw Error('못 찾음 ' + a); return g.slice(i, j); };
  const col = [G1, Q, A].flatMap(X => boxes(hallCols(X)).map(c => ({ ...c, x1: c.x1 + X.SITE.cx, x2: c.x2 + X.SITE.cx, z1: c.z1 + X.SITE.cz, z2: c.z2 + X.SITE.cz }))), P = {}, FL = {};
  const F = new Function('RBG', 'YARD', 'P', 'FL', 'floors', 'STEP_UP', 'inGym', 'GYM_SITE', 'GYM_AT', 'gymAt', 'gymRoom', 'inPool', 'POOL_SITE', 'POOL_AT', 'poolAt', 'poolRoom', 'POOL_BASIN', 'POOL_Y', 'inAud', 'AUD_SITE', 'AUD_AT', 'audAt', 'audRoom', 'audFloor', 'CIX', 'guardRest', cut('const FAC_SURF', 'function zoneSurface(') + cut('function supportAt(', '// 걸어서 오르내리는') + ';return{facHere,facSettle,facOldSave,keyRoom,facFloor}')(null, YARD, P, FL, [{ col }], STEP, G1.inGym, G1.SITE, G1.ANCHORS, G1.siteAt, G1.roomAt, Q.inPool, Q.SITE, Q.ANCHORS, Q.siteAt, Q.roomAt, Q.BASIN, Q.Y, A.inAud, A.SITE, A.ANCHORS, A.siteAt, A.roomAt, A.floorY, createColIndex({ movers: () => null }), guardRest);
  const f = (floor, x, z, dry = false) => { Object.assign(P, { floor, x, z, sh: 0, jy: 0, vy: 0 }); FL.poolDrained = dry; F.facOldSave({}); F.facSettle(dry); const h = F.facHere(); return { floor: P.floor, x: P.x, z: P.z, jy: P.jy, room: h && h.id, bld: h && h.bld, blocked: col.some(c => !(c.water && dry) && !(c.h != null && c.h <= P.jy + STEP) && P.x > c.x1 - .3 && P.x < c.x2 + .3 && P.z > c.z1 - .3 && P.z < c.z2 + .3) }; }; f.keyRoom = F.keyRoom; return f;
}
