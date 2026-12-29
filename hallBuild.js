// 큰 홀 건물(체육관 · 수영장 · 대강당) 공용 시공 (v562~) — 설계 *Plan.js → CAD(tools/cad/hall_cad.py) → 블렌더 본체(tools/tex/hall_shell.py) 를 게임에 세운다
//   · 충돌 · 문 · 회로 · 표지 붙이기는 여기서, 건물마다 다른 표지와 장치는 gymBuild.js 처럼 따로 둔다. 좌표는 설계 파일에만 있다
import * as THREE from './vendor/three.module.js';
import { hallCols, innerDoors } from './hallKit.js?v=574';
import { loadShell, signAtlas, kitItem, swingDoor, glassDoor } from './dormBuild.js?v=574';
import { elecPlan, rigDoor } from './unionBuild.js?v=574';
const PI = Math.PI, HP = PI / 2, FH = 3.6, FL = .012;
export const RIGGED = /SM_FAC_(HYDD|LPND)$/;   // 여닫는 문짝: 인스턴스로 묶지 않는다
export const NAVY = ['#24485a', '#f3efe0'], RED = ['#a83226', '#fff4e6'], YEL = ['#f0c818', '#1a1a1a'], GRN = ['#2f6a48', '#f4f2e4'], BLU = ['#1f5f9a', '#f2f6fa'], PAP = ['#f6f3e6', '#26323a'];
let TL = null;
const tx = (n, c) => { TL ||= new THREE.TextureLoader(); const t = TL.load(`assets/tex/${n}_${c}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c === 'map') t.colorSpace = THREE.SRGBColorSpace; return t; };
const pic = (n, o = {}) => new THREE.MeshStandardMaterial({ map: tx(n, 'map'), normalMap: tx(n, 'normal'), roughnessMap: tx(n, 'rough'), roughness: 1, metalness: 0, ...o }), std = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
// 본체 재질 가운데 학교 공용 재질(lib)에 없는 것
export const hallMats = L => ({
  MAPLE: () => { const m = pic('sp_maple'); m.userData.surface = 'stage'; return m; }, STAGE: () => { const m = pic('sp_maple', { color: 0xc89a72 }); m.userData.surface = 'stage'; return m; }, MOSA: () => pic('sp_mosa'), SLAT: () => pic('sp_slat'),
  METALR: () => std(0xb4b9b6, .62, { metalness: .15, side: THREE.DoubleSide }), ROOFF: () => { const m = L.CONC[0].clone(); m.color.setHex(0x7d8f82); return m; }, ROOFR: () => std(0x2c5a44, .55, { metalness: .25 }), LINEW: () => std(0xe9e7dd, .4), LINEB: () => std(0x2a4f9a, .42), LPM: () => L.LPM[0].clone(), NOSE: () => std(0xc79a22, .6),
});
export const HALLAO = /^(MAPLE|STAGE|MOSA|SLAT|METALR|LPM|ROOFF|DARKWOOD|TRIM|PANEL|PIL)$/;
const SIDE = (P, s, c) => { const W2 = P.D.W / 2, D2 = P.D.D / 2; return { E: { U: (u, n) => [W2 + n, c - u], q: HP }, W: { U: (u, n) => [-W2 - n, c + u], q: -HP }, S: { U: (u, n) => [c + u, D2 + n], q: 0 }, N: { U: (u, n) => [c - u, -D2 - n], q: PI } }[s]; };

export function buildHall(B, P, { LITE = false, exitMat, doorNames = {}, leaf = {}, signs = null, keepLite = () => false } = {}) {
  const { D, META, ROOMS, WALLS, EXTDOORS, KIT, PANELS, HI_Y = 6.5 } = P, Z = B.Z, W2 = D.W / 2, D2 = D.D / 2, yOf = (x, z) => (ROOMS.find(r => x > r.x1 - .1 && x < r.x2 + .1 && z > r.z1 - .1 && z < r.z2 + .1) || { y: 0 }).y;
  const items = B.kit = KIT.map(k => { const i = kitItem(Z, k); if (k.y && Math.abs(k.y - yOf(k.x, k.z)) < 1e-6) i.y += FL; return i; });
  for (const [x1, x2, z1, z2, o] of hallCols(P)) B.col(x1, x2, z1, z2, o);
  // 큰 홀 안의 가구는 끝에서 끝까지 보인다: 실내 가구 거리(14 ~ 30m)를 쓰면 무대에서 객석 의자가 모두 사라졌다 (perfStabilizer 의 far)
  const BIG = ROOMS.filter(r => (r.x2 - r.x1) * (r.z2 - r.z1) > 120), far = LITE ? 30 : 42, wide = k => BIG.some(r => k.x > r.x1 - .4 && k.x < r.x2 + .4 && k.z > r.z1 - .4 && k.z < r.z2 + .4);
  B.models.push(...items.filter(i => !RIGGED.test(i.name) && !(P.RIGGED && P.RIGGED.test(i.name)) && (!LITE || i.k.c || i.k.cs || i.k.t || i.k.y > yOf(i.k.x, i.k.z) + .01 || keepLite(i.k))).map(({ k, ...i }) => (wide(k) ? { ...i, far } : i)));
  for (const i of items) { const n = i.name, c = Math.cos(i.ry), s = Math.sin(i.ry), at = (a, h, b = 0) => B.seat(i.k.x + a * c + b * s, i.y + h, i.k.z - a * s + b * c, i.ry + PI, 'chair'); if (/_(FCHR|CHAIR|CHR|ASEA)$/.test(n)) at(0, .46); else if (/_BNCH$/.test(n)) for (const a of [-.45, .45]) at(a, .45); else if (/_GSE[AY]$/.test(n)) { if (i.k.sit) at(0, .44, .24); } else if (n === 'sf_sofa') for (const a of [-.6, 0, .6]) B.seat(i.k.x + a * c, i.y + .45, i.k.z - a * s, i.ry + PI, 'sofa'); }
  // 문
  const doors = {}, mdl = l => 'fac/SM_FAC_' + (leaf[l] || (l === 'S' ? 'SDOR' : 'WDOR'));
  for (const q of innerDoors(WALLS)) doors[q.id] = swingDoor(B, { hx: q.hx, hz: q.hz, lvl: q.y / FH, base: q.base, da: q.da, w: q.w, sx: q.sx, model: mdl(q.leaf), label: doorNames[q.of] || '문', px: q.px, pz: q.pz });
  for (const e of EXTDOORS) { const a = HP * 1.05, lvl = (e.y || 0) / FH, { U, q } = SIDE(P, e.s, e.c);
    if (e.k === 'main') { glassDoor(B, U, q); continue; }
    const two = e.w > 1.3, ns = e.s === 'N' || e.s === 'S', at = (ns ? D2 : W2) - .12, sg = e.s === 'N' || e.s === 'W' ? -1 : 1, lw = two ? e.w / 2 - .005 : .9;
    for (const s of two ? [-1, 1] : [e.s === 'E' ? 1 : -1]) { const u = e.c + s * (two ? e.w / 2 : .45), p = e.c + (two ? s * .43 : 0);
      swingDoor(B, { hx: ns ? u : sg * at, hz: ns ? sg * at : u, lvl, base: ns ? 0 : HP, da: (ns ? sg * s : -sg * s) * a, w: .84, sx: (ns ? -s : s) * lw / .84, model: mdl('S'), label: e.name || '비상구', px: ns ? p : sg * at, pz: ns ? sg * at : p }); }
    if (exitMat && e.k !== 'load') { const [x, z] = U(.31, .012); B.mesh(new THREE.PlaneGeometry(.36, .13), exitMat, x, (e.y || 0) + 2.24, z, { ry: q }); }   /* 문등(가운데 20cm) 옆 */ }
  B.g.userData.doors = doors;
  // 전기: 회로별 등기구 · 스위치 · 분전반
  const brk = br => { const p = PANELS.find(p => p.rows.some(r => r[0] === br)); return `${p.id} ${br}`; };
  for (const q of P.LIGHTS) {
    for (const [x, z, rot] of q.lamps) if (q.hi) { B.models.push({ far, name: 'fac/SM_FAC_GMLP', x: Z.cx + x, y: q.y || HI_Y, z: Z.cz + z, ry: 0, s: 1 }); const g = new THREE.CylinderGeometry(.196, .196, .015, 20); g.translate(Z.cx + x, (q.y || HI_Y) + .03, Z.cz + z); (B.lamps['0|' + q.id] ||= []).push(g); (B.g.userData.lampPts ||= []).push({ x: Z.cx + x, y: q.py || 4.6, z: Z.cz + z, lvl: 0, circ: q.id, vy: (q.y || HI_Y) + .02, hx: .6, hz: .6, hi: true }); } else B.lamp(x, z, 0, (q.y || (ROOMS.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || { ce: D.CEIL }).ce) - .036, rot, q.id);   // hx · hz .6: 실제 갓은 반지름 .2 이지만 광속이 형광등의 네 배라 바닥 반사 지도에는 그만큼 넓게 적는다
    const [x, z, ry] = q.sw; B.addSwitch(x, z, ry, yOf(x, z) / FH, q.name + (q.hi ? '' : ' 형광등'), { circ: q.id, brk: brk(q.br), gang: q.lamps.length > 4 ? 3 : q.lamps.length > 2 ? 2 : 1 }); }
  (B.ctx.world.elecPlans ||= []).push(elecPlan(Z, P, 'fac:' + META.id));
  // 현관 간판 · 표지
  { const e = EXTDOORS.find(e => e.k === 'main'), { U, q } = SIDE(P, e.s, e.c), w = META.signW || 4.1, sh = META.signH || .36, y = (D.CANOPY || 2.75) + .29 + sh / 2, [a, b] = U(0, 2.36), [c, d] = U(0, 2.395), ns = Math.abs(Math.cos(q)) > .5; B.box(ns ? w + .29 : .05, sh + .06, ns ? .05 : w + .29, 'ALU', a, y, b); B.box(ns ? w + .34 : .08, .03, ns ? .08 : w + .34, 'FRAME', a, y + sh / 2 + .045, b); B.sign(META.sign, META.signSub, w, sh, c, y, d, q, META.signCol || ['#f4f2ea', '#1f5f78']); }
  const S = [], add = (t, s, w, h, x, y, z, ry, col = []) => S.push({ t, s, w, h, x, y, z, ry, bg: col[0], fg: col[1] });
  if (signs) signs(add); if (S.length) signAtlas(B, S);
  B.ready = loadShell(B, { ...META, own: hallMats, aok: HALLAO });
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  // 액자(artFrames)가 이 건물 벽에 걸리지 않게
  const no = (x, z, r = 1.0) => (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: 1.6, r });
  for (const r of ROOMS) { for (const x of [r.x1, r.x2]) for (let z = r.z1 + .5; z < r.z2; z += 1.8) no(x, z, 1.3); for (const z of [r.z1, r.z2]) for (let x = r.x1 + .5; x < r.x2; x += 1.8) no(x, z, 1.3); }
  B.finish(); return { B, items, doors, anchors: {} };
}
