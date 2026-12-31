// 화단 · 산울타리 심기 (v573): plantPlan.js 의 줄을 따라가며 한 칸씩 살펴 심고, 흙 · 벽돌 테두리 · 낙엽을 깐다. 식물 모형 · 그리기는 plantModels.js
//   · 난수는 자리로 정한다(hsh) — 다시 불러와도 같은 포기, world.js 전역 난수 차례도 그대로
//   · 막지 않는 것: 길 · 문 · 조사 지점 · 가로등 · 벤치 · NPC 가 다니는 틈. 울타리와 화단에는 낮은 충돌 상자를 둬 밟고 지나가지 않는다
import * as THREE from './vendor/three.module.js';
import { createPlants, plantMaterials, cellUV, EDGE } from './plantModels.js?v=581';
import { BEDS, HEDGES, MOUNDS, CLUMPS, HEDGE_H } from './plantPlan.js?v=581';
import { NET, LAMPS, TACTILE, DOOR_FRONT } from './streetPlan.js?v=581';
import { rocks, planting } from './pondPlan.js?v=581';
import { inYardFoot } from './yardPlan.js?v=581';
import { inOutdoorFoot, sejongHedge, FLOWERS, FILL, GIRL, SEJONG, POT_GAP, JUNIPER } from './outdoorPlan.js?v=581';
import { hsh, LITE } from './decorKit.js?v=581';

export function installPlants({ scene, world, floors, footprints = [], doors = [], blocks = [], lite = LITE, pond = true }) {
  const OUT = world.OUT || scene, C = floors[0].col || (floors[0].col = []), own = [], keep = ((typeof window !== 'undefined' && window.__pathKEEP) || []).filter(b => !(b[0] < 0 && b[1] > 20 && b[2] < 20 && b[3] > 40));   // 시설 금지 구역 (운동장 칸은 앞마당 화단이 걸치므로 뺀다 — 조회대 · 관중석 자리는 inYardFoot 이 지킨다)
  const P = createPlants({ lite }), info = { hedge: 0, mound: 0, bed: 0, flower: 0, skipped: 0 };
  const spots = [...(world.props || []), ...(world.items || [])].filter(p => !p.floor).map(p => { const v = p.pos || (p.mesh && p.mesh.position) || p; return [v.x, v.z]; }).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const gates = [...(world.doors || []).filter(d => !d.floor).map(d => [d.x, d.z]), ...DOOR_FRONT, ...doors];
  const solid = [...C.filter(c => !c.off && c.x1 != null && !((c.y0 || 0) > 1.4)), ...blocks.map(([x1, x2, z1, z2]) => ({ x1, x2, z1, z2 }))], cell = new Map(), key = (i, k) => i * 1000 + k;   // 5 m 칸으로 나눠 가까운 충돌 상자만 본다
  for (const c of solid) for (let i = Math.floor((c.x1 - 1) / 5); i <= Math.floor((c.x2 + 1) / 5); i++) for (let k = Math.floor((c.z1 - 1) / 5); k <= Math.floor((c.z2 + 1) / 5); k++) { const q = key(i, k); (cell.get(q) || cell.set(q, []).get(q)).push(c); }
  const hitCol = (x, z, rx, rz) => (cell.get(key(Math.floor(x / 5), Math.floor(z / 5))) || []).some(c => x > c.x1 - rx && x < c.x2 + rx && z > c.z1 - rz && z < c.z2 + rz);
  const onPath = (x, z, rx, rz) => NET.some(r => x > r[0] - rx && x < r[1] + rx && z > r[2] - rz && z < r[3] + rz) || TACTILE.some(r => x > r[0] - rx && x < r[1] + rx && z > r[2] - rz && z < r[3] + rz);
  const inside = (x, z, m) => footprints.some(b => x > b[0] + m && x < b[1] - m && z > b[2] + m && z < b[3] - m);
  const onField = (x, z) => { const dx = Math.max(0, Math.abs(x) - 11), dz = z - 40; return dx * dx + dz * dz < 13.6 * 13.6; };   // 트랙 바깥선 안쪽 (world.js PG)
  // 심어도 되는 자리인가 (rx · rz = 포기 반 너비). pass = 길에서 띄우는 여유
  const ok = (x, z, rx, rz, pass = .08) => !onPath(x, z, rx + pass, rz + pass) && !hitCol(x, z, rx + .06, rz + .06) && !inside(x, z, .2) && !keep.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]) && !inYardFoot(x, z, .35) && !inOutdoorFoot(x, z, .3) && !spots.some(([a, b]) => Math.hypot(a - x, b - z) < 1.5) && !gates.some(([a, b]) => Math.hypot(a - x, b - z) < 2.0) && !LAMPS.some(l => l[4] !== 'canopy' && Math.abs(l[0] - x) < rx + .25 && Math.abs(l[1] - z) < rz + .25) && !own.some(o => x > o[0] - rx && x < o[1] + rx && z > o[2] - rz && z < o[3] + rz);
  const jit = (x, z, k, a = .88, b = 1.08) => { const v = a + (b - a) * hsh(x, z, k), w = (hsh(x, z, k + 9) - .5) * .12; return [v * (1 + w), v, v * (1 - w * .6)]; };
  const col = (x1, x2, z1, z2, h) => { C.push({ x1, x2, z1, z2, h, plant573: true, facKeep: true }); };

  // ── 흙바닥: 0.5 m 칸을 이어 깐 낮은 둔덕 (흙 그림 한 칸 = 1 m) ──
  const soil = { p: [], n: [], u: [], c: [], s: [], i: [] }, GR = [];
  const flushSoil = name => { if (!soil.i.length) return; const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(soil.p, 3)); g.setAttribute('normal', new F(soil.n, 3)); g.setAttribute('uv', new F(soil.u, 2)); g.setAttribute('color', new F(soil.c, 3)); g.setAttribute('aSway', new F(soil.s, 1)); g.setIndex(soil.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, plantMaterials().base); m.name = 'SM_PLANT_SOIL_' + name; m.receiveShadow = true; Object.assign(m.userData, { dynamic: true, noBatch: true, relaid: true, facNew: true, facKeep: true, rbKeep: true }); P.root.add(m); GR.push(m); for (const k in soil) soil[k] = []; };
  const ground = (x1, x2, z1, z2, y0, hump, tone = 1) => { const S = .5, H = (x, z) => { const e = Math.min(x - x1, x2 - x, z - z1, z2 - z), k = Math.min(1, Math.max(0, e / .22)); return y0 + .004 + k * (hump + (Math.sin(x * 5.3 + z * 2.1) + Math.sin(z * 7.7 - x * 3.1)) * hump * .22); };
    const xs = [x1], zs = [z1]; for (let v = Math.ceil((x1 + .02) / S) * S; v < x2 - .02; v += S) xs.push(v); xs.push(x2); for (let v = Math.ceil((z1 + .02) / S) * S; v < z2 - .02; v += S) zs.push(v); zs.push(z2);
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) { const b = soil.p.length / 3, a = [[xs[i], zs[k]], [xs[i], zs[k + 1]], [xs[i + 1], zs[k + 1]], [xs[i + 1], zs[k]]], fx = Math.floor(xs[i] + 1e-6), fz = Math.floor(zs[k] + 1e-6);
      for (const [x, z] of a) { const d = .06, n = new THREE.Vector3(H(x - d, z) - H(x + d, z), 2 * d, H(x, z - d) - H(x, z + d)).normalize(), edge = Math.min(x - x1, x2 - x, z - z1, z2 - z) < .01, v = (edge ? .78 : .95) * (.86 + .2 * hsh(x, z, 3)) * tone; soil.p.push(x, H(x, z), z); soil.n.push(n.x, n.y, n.z); soil.u.push(...cellUV('base', 'soil', x - fx, z - fz)); soil.c.push(v, v, v); soil.s.push(0); }
      soil.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } return H; };

  // ── 화단 ──
  for (const [id, x1, x2, z1, z2, face, mix, y0, brick] of BEDS) {
    const ax = face === 'n' || face === 's', L = ax ? x2 - x1 : z2 - z1, D = ax ? z2 - z1 : x2 - x1, sg = face === 'n' || face === 'w' ? -1 : 1, W = (s, d) => (ax ? [x1 + s, sg > 0 ? z1 + d : z2 - d] : [sg > 0 ? x1 + d : x2 - d, z1 + s]);   // s 길이 방향 · d 뒤에서 앞으로
    // 1.2 m 마디마다 살펴 이어지는 구간만 만든다
    const N = Math.max(1, Math.round(L / EDGE.len)), step = L / N, good = []; for (let i = 0; i < N; i++) { const [x, z] = W((i + .5) * step, D / 2); good.push(y0 > 0 || ok(x, z, ax ? step / 2 : D / 2, ax ? D / 2 : step / 2, .05)); if (!good[i]) info.skipped++; }
    for (let i = 0; i < N;) { if (!good[i]) { i++; continue; } let j = i; while (j < N && good[j]) j++; const s0 = i * step, s1 = j * step, [ax1, az1] = W(s0, 0), [ax2, az2] = W(s1, D), bx = [Math.min(ax1, ax2), Math.max(ax1, ax2), Math.min(az1, az2), Math.max(az1, az2)]; i = j; if (s1 - s0 < 2) continue; info.bed++;
      const H = ground(...bx, y0, brick ? .055 : .07); flushSoil('BED_' + id + '_' + (s0 | 0));
      if (brick) { const e = .02, put = (x, z, ry, s) => P.add('edge', (hsh(x, z, 1) * 3) | 0, x, 0, z, ry, [s, 1, 1], jit(x, z, 2, .85, 1.1)); const run = (a, b, f) => { const n = Math.max(1, Math.round((b - a) / EDGE.len)), l = (b - a) / n; for (let q = 0; q < n; q++) f(a + (q + .5) * l, l / EDGE.len); };
        run(bx[0], bx[1], (x, s) => { put(x, bx[3] - e, 0, s); put(x, bx[2] + e, Math.PI, s); }); run(bx[2], bx[3], (z, s) => { put(bx[1] - e, z, Math.PI / 2, s); put(bx[0] + e, z, -Math.PI / 2, s); }); col(bx[0], bx[1], bx[2], bx[3], .5); own.push(bx); }
      const len = s1 - s0, plant = (k, v, s, d, sc) => { const [x, z] = W(s, d); P.add(k, v, x, H(x, z) - .008, z, hsh(x, z, 5) * 6.283, sc * (.9 + .22 * hsh(x, z, 6)), jit(x, z, 7)); info.flower++; };
      const row = (d0, d1, gap, f) => { for (let s = s0 + gap * .5, n = 0; s < s1 - gap * .2; s += gap, n++) { const [x, z] = W(s, d0), a = hsh(x, z, 11), b = hsh(x, z, 12), c = hsh(x, z, 13); f(s + (a - .5) * gap * .5, d0 + (d1 - d0) * b, c, n); } };
      // 포기 색은 서너 포기씩 무리 지어 바뀐다
      const wave = (s, q, m) => ((Math.floor((s + 40 + q * 1.7) / (1.15 + q * .3)) * 7 + q * 3) % m + m) % m;
      if (mix === 'full') { row(.16, .30, .30, (s, d, c) => { if (c > .10) plant('cosmos', c > .80 ? 3 : wave(s, 1, 3), s, d, 1); }); row(.36, .48, .44, (s, d, c) => { if (c > .48) plant('cosmos', wave(s, 2, 4), s, d, .82); }); }
      if (mix === 'mum') { row(.28, .4, .46, (s, d, c) => plant('mum', wave(s, 0, 2) + (c > .7 ? 2 : 0), s, d, 1.1)); row(D * .5, D * .55, .46, (s, d, c) => plant('mum', 1 - wave(s, 0, 2) + (c > .75 ? 2 : 0), s, d, 1.0)); row(D - .42, D - .3, .32, (s, d, c) => plant(c > .5 ? 'marigold' : 'salvia', (c * 30 | 0) % 3, s, d, 1)); }
      else { const lowBack = mix === 'low'; if (lowBack) row(.2, .32, .44, (s, d, c) => plant('mum', wave(s, 0, 2) + (c > .75 ? 2 : 0), s, d, 1.12)); row(D * .52, D * .60, .47, (s, d, c) => { if (c < .09) plant('withered', c * 40 | 0, s, d, 1.1); else plant('mum', wave(s, 0, 2) + (c > .72 ? 2 : 0), s, d, 1); }); row(D - .34, D - .22, .27, (s, d, c) => { const g = wave(s, 3, 5); if (c < .07) plant('withered', 1, s, d, .8); else if (g < 3) plant('marigold', (c * 30 | 0) % 3, s, d, 1); else plant('salvia', c > .62 ? 2 : g - 3, s, d, .95); }); }
      for (let s = s0 + .4; s < s1; s += 1.5) { const [x, z] = W(s, D * .7); P.add('litter', (hsh(x, z, 4) * 3) | 0, x, H(x, z) + .012, z, hsh(x, z, 8) * 6, .7, null); } }
  }
  flushSoil('BEDS');
  // ── 산울타리 ──
  for (const [k, ax, az, bx, bz, ...gaps] of HEDGES) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L), dx = (bx - ax) / n, dz = (bz - az) / n, alongX = Math.abs(dx) > Math.abs(dz), ry = alongX ? 0 : Math.PI / 2, hw = k === 'hpri' ? .27 : .26; let run = null;
    const end = () => { if (run && run.n >= 2) { const [p, q] = [run.a, run.b], m = .5; const b = alongX ? [p[0] - m, q[0] + m, az - hw, az + hw] : [ax - hw, ax + hw, p[1] - m, q[1] + m]; col(...b, HEDGE_H[k]); own.push(b); ground(b[0] - .16, b[1] + .16, b[2] - .16, b[3] + .16, -.012, .022, .8); for (const [x, z] of run.at) { P.add(k, (hsh(x, z, 1) * 3) | 0, x, 0, z, ry + (hsh(x, z, 2) > .5 ? Math.PI : 0), [1.012, .96 + .08 * hsh(x, z, 3), 1], jit(x, z, 4, .9, 1.06)); info.hedge++; if (hsh(x, z, 6) > .55) P.add('litter', (hsh(x, z, 7) * 3) | 0, x + (alongX ? 0 : .55), .016, z + (alongX ? .55 : 0), hsh(x, z, 8) * 6, .9, null); } } run = null; };
    for (let i = 0; i < n; i++) { const s = i + .5, x = ax + dx * s, z = az + dz * s, open = gaps.some(([g, w]) => s > g - .01 && s < g + w + .01); if (!open && ok(x, z, alongX ? .5 : hw, alongX ? hw : .5)) { (run ||= { a: [x, z], n: 0, at: [] }).b = [x, z]; run.n++; run.at.push([x, z]); if (run.n >= 14) { end(); i += 1; } } else { if (!open) info.skipped++; end(); } } end(); }   // 14 m 마다 한 칸(사람 하나 지나갈 틈)을 비운다
  // ── 둥근 관목 ──
  const shrub = (k, x, z) => { const s = .84 + .34 * hsh(x, z, 1), r = (k === 'azalea' ? .56 : .45) * s; if (!ok(x, z, r, r, .02)) { info.skipped++; return; } P.add(k, (hsh(x, z, 2) * 3) | 0, x, -.012, z, hsh(x, z, 3) * 6.28, [s, s * (.92 + .16 * hsh(x, z, 5)), s], jit(x, z, 4, .88, 1.08)); col(x - r * .75, x + r * .75, z - r * .75, z + r * .75, k === 'azalea' ? .6 : .66); own.push([x - r, x + r, z - r, z + r]); ground(x - r * .8, x + r * .8, z - r * .8, z + r * .8, -.012, .02, .74); if (hsh(x, z, 6) > .4) P.add('litter', (hsh(x, z, 7) * 3) | 0, x + r * .7, .014, z + r * .5, hsh(x, z, 8) * 6, .9, null); info.mound++; };
  for (const [k, ax, az, bx, bz, gap] of MOUNDS) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / gap); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n), x = ax + (bx - ax) * t, z = az + (bz - az) * t, ox = (hsh(x, z, 21) - .5) * .28, oz = (hsh(x, z, 22) - .5) * .22; shrub(k === 'mix' ? (i % 4 === 2 ? 'ball' : 'azalea') : k, x + ox, z + oz); } }
  for (const [cx, cz, R, n] of CLUMPS) for (let i = 0; i < n; i++) { const a = i * 2.39996, r = R * Math.sqrt((i + .3) / n); shrub(hsh(cx + i, cz, 3) > .72 ? 'ball' : 'azalea', cx + Math.cos(a) * r, cz + Math.sin(a) * r); }
  flushSoil('SHRUBS');
  // ── 길섶 · 담 밑 풀포기: world.js 가 뽑아 둔 자리(OUT.userData.grass)에 풀잎 모형을 심고, 검게 보이던 옛 십자 카드는 감춘다. 트랙 · 경기장 · 길 · 건물 안은 비운다 ──
  { const G = OUT.userData && OUT.userData.grass, card = OUT.userData && OUT.userData.grassMesh; info.tuft = 0; if (G) { for (const m of G) { const a = m.elements, s = Math.hypot(a[0], a[1], a[2]), x = a[12], z = a[14]; if (s < .05 || onField(x, z) || onPath(x, z, .1, .1) || inside(x, z, -.05) || inYardFoot(x, z, .2) || inOutdoorFoot(x, z, .05) || hitCol(x, z, .05, .05) || own.some(o => x > o[0] - .1 && x < o[1] + .1 && z > o[2] - .1 && z < o[3] + .1)) continue;
      const g = .74 + .3 * hsh(x, z, 2), dry = hsh(x, z, 3); P.add('tuft', (hsh(x, z, 1) * 3) | 0, x, 0, z, hsh(x, z, 4) * 6.283, .9 + s * .55, dry > .6 ? [g * 1.12, g, g * .72] : [g * .9, g, g * .8]); info.tuft++; } if (card && info.tuft) { card.visible = false; card.userData.replaced573 = true; } } }
  // ── 연못 (pondPlan.js): 호안 돌 · 수련 · 창포 · 뜬 낙엽 · 물가 덤불. 난간 안쪽이라 길 · 조사 지점을 가리지 않는다 (물 충돌 상자가 덮는다) ──
  if (pond) { for (const [x, y, z, ry, s, v] of rocks()) { const t = .82 + .3 * hsh(x, z, 1); P.add('rock', v, x, y, z, ry, s, [t * (1 + .05 * hsh(x, z, 2)), t, t * (.93 + .09 * hsh(x, z, 3))]); } for (const [k, v, x, y, z, ry, s] of planting()) P.add(k, v, x, y, z, ry, s, k === 'litter' ? null : jit(x, z, 4, .86, 1.08)); info.pond = true; }
  // ── 야외 시설 둘레 (outdoorPlan.js): 세종상 회양목 울타리 · 둥근 향나무, 동상 · 시계탑 화단의 꽃, 소녀상 벽돌 턱, 새 화단 · 화분 (흙 · 화강석 턱 · 충돌은 outdoorBuild.js) ──
  { let n = 0; const put = (k, x, y, z, s = 1, q = 7) => { P.add(k, (hsh(x, z, 1) * 4) | 0, x, y, z, hsh(x, z, 5) * 6.283, s, jit(x, z, q)); n++; };
    for (const [x, z, ry, l] of sejongHedge()) { P.add('hbox', (hsh(x, z, 1) * 3) | 0, x, .08, z, ry + (hsh(x, z, 2) > .5 ? Math.PI : 0), [l, .62 + .05 * hsh(x, z, 3), .78], jit(x, z, 4, .9, 1.06)); n++; }
    for (const [x, z, r] of SEJONG.junipers) P.add('ball', 1, x, .08, z, hsh(x, z) * 6, [r / .45, r / .45 * 1.12, r / .45], [.62, .74, .60]);
    { const v = new THREE.Vector3(); for (const m of world.junipers || []) { const k = Math.hypot(m.elements[0], m.elements[2]); JUNIPER.forEach(([x, y, z, r], i) => { const s = r / .45 * k; v.set(x, y, z).applyMatrix4(m); P.add('ball', i % 3, v.x, v.y - .39 * s * 1.1, v.z, i * 2.1, [s, s * 1.1, s], [.50, .62, .48]); n++; }); } }
    const F = FLOWERS(), Y = { sejong: .10, admiral: .13, girl: .10, clock: .385 }; for (const id in F) for (const [k, x, z] of F[id]) put(k, x, Y[id], z, k === 'cosmos' ? .85 : k === 'azalea' ? .62 : 1);
    { const B = GIRL.bed, L = EDGE.len, run = (a, b, f) => { const m = Math.max(1, Math.round((b - a) / L)), l = (b - a) / m; for (let q = 0; q < m; q++) f(a + (q + .5) * l, l / L); }, e = (x, z, ry, s) => P.add('edge', (hsh(x, z, 1) * 3) | 0, x, 0, z, ry, [s, 1.05, 1], jit(x, z, 2, .85, 1.1)); run(B.x1, B.x2, (x, s) => { e(x, B.z2 - .02, 0, s); e(x, B.z1 + .02, Math.PI, s); }); run(B.z1, B.z2, (z, s) => { e(B.x2 - .02, z, Math.PI / 2, s); e(B.x1 + .02, z, -Math.PI / 2, s); }); }
    FILL.forEach(([k, x, z, ry, q], i) => { if (k === 'kerbBed') { const [w, d] = q, c = Math.max(1, Math.round(w / 1.3)); for (let a = 0; a < c; a++) put(['azalea', 'ball', 'azalea'][(a + i) % 3], x - w / 2 + (a + .5) * w / c, .09, z - d * .12, .86); for (let a = 0; a < w * 3.4; a++) { const u = x - w / 2 + .3 + (w - .6) * hsh(a, i, 1), v = z + d / 2 - .34 + .12 * hsh(a, i, 2); put(['mum', 'mum', 'marigold', 'salvia'][(a + i) % 4], u, .10, v, .92); } put('litter', x + w * .2, .15, z + d * .2, .8); }
      if (k === 'pots') for (let a = 0; a < q; a++) { const dd = (a - (q - 1) / 2) * POT_GAP, v = (a * 3 + (x > -50 ? 0 : 2)) % 5, y = [.33, .335, .21, .25, .235][v]; put(['mum', 'azalea', 'mum', 'marigold', 'withered'][(a + i) % 5], x + dd * Math.cos(ry), y, z - dd * Math.sin(ry), (a + i) % 5 === 1 ? .34 : .86); } });
    info.outdoor = n; }
  P.ready(); OUT.add(P.root); info.plants = P.list.length; P.info = info; P.ok = ok; P.soil = GR; return P;
}
