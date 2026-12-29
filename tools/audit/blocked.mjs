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
