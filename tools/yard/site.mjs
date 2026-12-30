// 바깥마당을 Node 로 세워 본다 (게임 · 브라우저 없이): world → 재배치 → 시설 재건축 → 인도 → 거리 시설 → 마당 — 화단 · 산울타리 자리 시험과 도면이 함께 쓴다
//   game.js 안에서만 짓는 것(중정 · 야외음악당 · 5대 구역 소품)은 빠져 있다. 그 자리는 campusPaths.js KEEP_OUT 이 막고, 게임에서는 세울 때 실제 충돌 상자로 한 번 더 거른다
import { build } from '../rooms/plan.mjs';
globalThis.window.addEventListener ??= () => {}; globalThis.window.dispatchEvent ??= () => {}; globalThis.requestAnimationFrame ??= () => 0;
const at = f => import(new URL('../../' + f, import.meta.url).href), V = '?v=572';
export const THREE = await at('vendor/three.module.js');
export async function site({ plants = false, log = () => {} } = {}) {
  const say = console.info, warn = console.warn; console.info = console.warn = () => {}; const err = []; const step = (n, f) => { try { return f(); } catch (e) { err.push(n + ': ' + (e.stack || e).slice(0, 400)); } };
  const W = await at('world.js' + V), R = await at('campusRelayout.js' + V), F = await at('facilityRebuild.js' + V), M = await at('megaCampus15000.js' + V), P = await at('campusPaths.js' + V), S = await at('streetV2.js' + V), G = await at('campusGrounds2008.js' + V), OB = await at('outdoorBuild.js?v=577');
  const scene = new THREE.Scene(), world = W.buildWorld(scene), floors = world.floors;
  // game.js 의 상자 · 원통 도우미와 같은 모양
  const PM = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), pmesh = (g, mat, x, y, z, parent, o = {}) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; parent.add(m); return m; };
  const pbox = (w, h, d, mat, x, y, z, parent, o) => pmesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, o), pcyl = (r1, r2, h, mat, x, y, z, parent, o = {}) => pmesh(new THREE.CylinderGeometry(r1, r2, h, o.seg || 14), mat, x, y, z, parent, o), tex = () => new THREE.Texture();
  step('mega', () => M.buildMegaCampus15000({ THREE, OUT: world.OUT, F0: floors[0], PM, pbox, pmesh, pcyl, makeSign: tex, makeGlowTex: tex, world, megaP: null }));
  step('relayout', () => R.relayoutCampus({ scene, floors, world })); step('facility', () => F.installFacilityRebuild({ THREE, scene, floors, world }));
  const bl = ['main', 'annex'].map(k => build(k)), foot = bl.map(b => { const c = [[-b.layout.L / 2 - .5, b.layout.zN - .5], [b.layout.L / 2 + .5, b.layout.zS + .5]].map(([a, d]) => b.toWorld(a, d)); return [Math.min(c[0][0], c[1][0]), Math.max(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][1], c[1][1])]; });
  // 옛 본관 · 별관(world.js)의 충돌 상자를 걷고 새 건물 것으로 — rebuildGame.js 가 게임에서 하는 일
  { const C = floors[0].col, old = [[-37, 37, -10.6, 10.4], [-34, 29, -33, -15.6]], isOld = c => c.x1 != null && old.some(o => (c.x1 + c.x2) / 2 > o[0] && (c.x1 + c.x2) / 2 < o[1] && (c.z1 + c.z2) / 2 > o[2] && (c.z1 + c.z2) / 2 < o[3]); for (let i = C.length - 1; i >= 0; i--) if (isOld(C[i])) C.splice(i, 1); world.doors = world.doors.filter(d => d.floor || !isOld({ x1: d.x, x2: d.x, z1: d.z, z2: d.z }));
    for (const b of bl) { for (const c of b.col) { if ((c.y1 ?? 0) > 1.4) continue; const [a, d] = [b.toWorld(c.x1, c.z1), b.toWorld(c.x2, c.z2)]; C.push({ x1: Math.min(a[0], d[0]), x2: Math.max(a[0], d[0]), z1: Math.min(a[1], d[1]), z2: Math.max(a[1], d[1]), h: c.y2, rb: true, door: c.door }); } } }
  step('paths', () => P.relayCampusPaths({ world, footprints: foot })); step('outdoor', () => OB.installOutdoor({ scene, world, floors, load: null })); step('street', () => S.installStreetscape({ scene, world, floors, footprints: foot })); const grounds = step('grounds', () => G.installCampusGrounds({ scene, world, floors, footprints: foot }));
  let planted = null; if (plants) { const PL = await at('plantBeds.js' + V); planted = step('plants', () => PL.installPlants({ scene, world, floors, footprints: foot })); }
  console.info = say; console.warn = warn; err.forEach(e => log(e)); return { scene, world, floors, foot, grounds, planted, err, zones: F.ZONES };
}
