// 길막 · 가림: ① 문 앞뒤 60cm 에 들어온 물건 ② 스위치 · 분전반 · 벽 기기 앞을 가린 물건 ③ 어느 쪽에서도 보이지 않는 조사 지점
import { THREE } from './env.mjs'; import { firstHit } from './zfight.mjs'; import { boxesOf } from './penetrate.mjs';
const bx = new THREE.Box3(), B1 = 4, SEE = /glass|:G[FL]|curtain/i;
const clear = o => { const m = o.parts[0].mat; return m.transparent || SEE.test(m.name || ''); };
export const groundY = (S, p) => (p.rbY ?? 0) + (p.floor === B1 ? S.floors[B1].y0 : 0);
export function doorways(S) { const W = S.world, L = [];
  for (const D of W.facDoors || []) { const c = D.col; L.push({ name: D.name, x1: c.x1, x2: c.x2, z1: c.z1, z2: c.z2, y: c.y0 != null ? c.y0 + .1 : 0 }); }
  for (const D of W.doorList) { const r = D.rect; if (!r || (D.floor !== 0 && D.floor !== B1) || r.x1 == null) continue; L.push({ name: D.name, x1: r.x1, x2: r.x2, z1: r.z1, z2: r.z2, y: (D.rbY ?? r.y0 ?? 0) + (D.floor === B1 ? S.floors[B1].y0 : 0) }); }
  for (const b of [S.RBG.MAIN, S.RBG.ANX]) for (const d of b.doors || []) { if (d.cx1 == null) continue; const [ax, az] = b.toWorld(d.cx1, d.cz1), [cx, cz] = b.toWorld(d.cx2, d.cz2); L.push({ name: d.name || d.label || (b === S.RBG.MAIN ? '본관 ' : '별관 ') + (d.room || ''), x1: Math.min(ax, cx), x2: Math.max(ax, cx), z1: Math.min(az, cz), z2: Math.max(az, cz), y: d.py || 0 }); }
  return L; }
// 문틀 · 문짝 · 발판 · 벽체는 문의 일부다
const PART = /_[MA]?FRM|DOOR|DOR$|_BLDR|_KDOR|_SDOR|_DDOR|leaf|FRAME|RB_wall|RB_timber|RB_trim|ELEC_|RB_alu|GRIME|thresh|_STSP|TLTD/i, SHELL = /^(dorm|union|library|aud|cafe|gym|pool|b1|hist|astro|guard|store)_/;   // 시설 본체(벽 · 계단참 · 붙박이)는 벽으로 본다
const v3 = new THREE.Vector3(), tb = new THREE.Box3(), in4 = new THREE.Box3();
// 상자만 걸친 것(ㄷ자 문틀 …)은 빼고, 삼각형이 정말 들어온 것만
const tris = (p, c, q) => { in4.copy(q).expandByScalar(-.03); const { P, T } = p.info; return p.info.comps[c].tris.some(t => { tb.makeEmpty(); for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3; tb.expandByPoint(v3.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(p.m)); } return tb.intersectsBox(in4); }); };
export function blockedDoors(S, objs, find) { const out = [];
  for (const d of doorways(S)) { const alongX = d.x2 - d.x1 > d.z2 - d.z1, e = .6, k = .14; bx.min.set(d.x1 + (alongX ? k : -e), d.y + .15, d.z1 + (alongX ? -e : k)); bx.max.set(d.x2 - (alongX ? k : -e), d.y + 1.85, d.z2 - (alongX ? -e : k)); if (bx.max.x - bx.min.x < .2 || bx.max.z - bx.min.z < .2) continue; const q = bx.clone(), seen = new Set();
    find(q, i => { const o = objs[i]; if (seen.has(i) || clear(o)) return; const nm = o.name || o.path.join('/'); if (o.kind !== 'model' && SHELL.test(o.name)) return; for (const p of o.parts) { if (PART.test(nm) && (o.kind === 'model' || o.kind === 'inst') || PART.test(p.mat.name || '')) continue; const R = boxesOf(p); for (let c = 0; c < p.info.comps.length; c++) { const a = c * 6, w = Math.min(R[a + 3], q.max.x) - Math.max(R[a], q.min.x), h = Math.min(R[a + 4], q.max.y) - Math.max(R[a + 1], q.min.y), t = Math.min(R[a + 5], q.max.z) - Math.max(R[a + 2], q.min.z); if (w < .05 || h < .05 || t < .05 || R[a + 4] - R[a + 1] < .1) continue; if (Math.max(R[a + 3] - R[a], R[a + 5] - R[a + 2]) > 4) continue;
      if (!tris(p, c, q)) continue; seen.add(i); out.push({ o: i, p, c, d: Math.min(alongX ? w : t, .99), at: [(Math.max(R[a], q.min.x) + Math.min(R[a + 3], q.max.x)) / 2, Math.max(R[a + 1], q.min.y), (Math.max(R[a + 2], q.min.z) + Math.min(R[a + 5], q.max.z)) / 2], door: d.name }); return; } } }); }
  return out; }
// 벽 기기: 판 가운데와 네 귀에서 60cm 앞까지 트여 있어야 한다
export function covered(S, objs, find, elec) { const out = [], poses = [];
  for (const c of elec ? elec.circuits : []) for (const P of c.poses && c.poses.length ? c.poses : [c.pose]) if (P && P.nx != null && (c.floor === 0 || c.floor === B1 || c.floor == null)) poses.push({ n: '스위치 ' + c.label + ' ' + c.bld, x: P.x, y: P.y, z: P.z, nx: P.nx, nz: P.nz });
  for (const p of S.world.props) if (p.k === 'elec_panel' && p._vis) { const g = p._vis, a = g.rotation.y; poses.push({ n: '분전반 ' + p.bld, x: g.position.x + Math.sin(a) * .06, y: g.position.y, z: g.position.z + Math.cos(a) * .06, nx: Math.sin(a), nz: Math.cos(a), w: .16, h: .2 }); }
  for (const P of poses) { const w = P.w || .03, h = P.h || .04; let hit = null, n = 0; for (const [a, b] of [[0, 0], [-w, h], [w, h], [-w, -h], [w, -h]]) { const s = [P.x + P.nz * a + P.nx * .6, P.y + b, P.z - P.nx * a + P.nz * .6], r = firstHit(objs, find, s, [-P.nx, 0, -P.nz], .56, i => clear(objs[i]) || /ELEC_/.test(objs[i].path.join() + objs[i].name)); if (r) { n++; hit = r; } } if (n >= 2) out.push({ o: hit.i, d: n / 5, at: [P.x, P.y, P.z], what: P.n }); }
  return { list: out, n: poses.length }; }
// 조사 지점: 둘레 16방향 · 눈높이 둘에서 바라봐 한 줄이라도 70cm 안까지 닿으면 된다
export function hidden(S, objs, find) { const out = []; let n = 0;
  for (const p of S.world.props) { if ((p.floor !== 0 && p.floor !== B1) || p.y == null || p.k === 'light_switch' || p.k === 'fac_door' || p.k === 'elec_panel') continue; n++; const y0 = groundY(S, p), t = [p.px ?? p.x, p.y + y0, p.pz ?? p.z], base = p.rbY != null || p.floor === B1 ? y0 : Math.floor((p.y + .05) / 3.6) * 3.6; let ok = false, who = null;
    for (let k = 0; k < 16 && !ok; k++) for (const e of [1.1, 1.62]) { const s = [t[0] + Math.cos(k * Math.PI / 8) * 1.1, base + e, t[2] + Math.sin(k * Math.PI / 8) * 1.1], v = t.map((q, i) => q - s[i]), L = Math.hypot(...v), r = firstHit(objs, find, s, v.map(q => q / L), L, i => clear(objs[i])); if (!r || (L - r.d < .7 && !r.back)) { ok = true; break; } who = r; }
    if (!ok) out.push({ o: who.i, d: 1, at: t, what: p.label }); }
  return { list: out, n }; }
// 글씨판(그림을 그려 붙인 납작한 판): 앞 30cm 안에서 다른 물건이 글씨를 가리면 안 된다 — 5 × 5 점을 앞에서 쏘아 본다
export const STAIN = /trc|streak|grime|wear|stain|deco|leaf|leav|shadow|puddle|lamp|lens|screen|scr$/i, NIGHT = /^FAC_(hist|astro)$/;   // 역사관 · 천문관의 합친 판은 밤 창문 그림이라 앞에 진열장이 서도 된다
export function signs(S, objs, find, near = .3) { const out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), all = []; let N = 0;
  objs.forEach((o, i) => { if (o.kind === 'inst' || o.kind === 'merged' && NIGHT.test(o.name || '')) return; for (const p of o.parts) { const M = p.mat, im = M.map && M.map.image; if (!im || !im.getContext || !im._c || STAIN.test(M.name || '') || STAIN.test(o.name || '') || M.map.repeat.x > 1.01) continue; const { P, T, comps } = p.info, at = (v, t, k) => { const q = T[t * 3 + k] * 3; return v.set(P[q], P[q + 1], P[q + 2]).applyMatrix4(p.m); };
    for (const C of comps) { if (C.tris.length !== 2) continue; const t = C.tris[0]; at(a, t, 0); at(b, t, 1); at(c, t, 2); const L = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], h = L.indexOf(Math.max(...L)); const r = h === 0 ? c : h === 1 ? a : b, s = h === 0 ? a : h === 1 ? b : c, e = h === 0 ? b : h === 1 ? c : a; u.subVectors(s, r); w.subVectors(e, r); const lu = u.length(), lw = w.length(); if (Math.max(lu, lw) < .16 || Math.min(lu, lw) < .07 || Math.max(lu, lw) > 5) continue;
      n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); if (p.m.determinant() < 0) n.negate(); if (Math.abs(n.y) > .5) continue; N++; let k = 0, dep = 0; const who = new Map();
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) { const q = r.clone().addScaledVector(u, .06 + x * .22).addScaledVector(w, .06 + y * .22), f = firstHit(objs, find, [q.x + n.x * near, q.y + n.y * near, q.z + n.z * near], [-n.x, -n.y, -n.z], near - .0012, j => j === i && o.kind !== 'merged' || clear(objs[j])); if (f) { k++; dep = Math.max(dep, near - f.d); who.set(f.i, (who.get(f.i) || 0) + 1); } }
      all.push({ o: k ? [...who].sort((x, y) => y[1] - x[1])[0][0] : -1, sign: i, p, c: C.id, k, d: k / 25, dep, two: M.side === THREE.DoubleSide, at: [r.x + (u.x + w.x) / 2, r.y + (u.y + w.y) / 2, r.z + (u.z + w.z) / 2], what: '글씨판', nrm: n.toArray() }); } } });
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  for (const s of all) if (s.k >= (s.dep > .12 ? 10 : 4) && !s.two && !(s.k >= 10 && all.some(t => (t.sign === s.sign || objs[s.sign].name && objs[t.sign].name === objs[s.sign].name) && t.k < 4 && dot(t.nrm, s.nrm) < -.5 && Math.hypot(...t.at.map((v, q) => v - s.at[q])) < .16))) out.push(s);   // 벽에 붙인 양면 표지의 뒷면은 가려지는 게 맞다
  return { list: out, n: N }; }
