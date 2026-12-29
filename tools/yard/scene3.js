// 시험 장면 3: 연못 (pondWater.js + 식물 풀의 돌 · 수련 · 창포)
import * as THREE from '/vendor/three.module.js';
export async function pond(M, VIEWS, flat) {
  const L = [[-14, 3.3, -77.6], [-6, 3.3, -77.6], [6.2, 3.3, -77.8]], far = [[0, -50, 0], [0, -50, 0], [0, -50, 0]];
  Object.assign(VIEWS, { pondS: [-12.4, 1.62, -79.2, -9.5, .1, -87.0, 60, far], pondE: [-12.0, 1.62, -79.35, -12.6, 0, -82.0, 58, far], pondDeck: [-16.4, 1.92, -84.6, -9, .1, -86.0, 60, far], pondPav: [-4.6, 1.92, -86.9, -12, .1, -84.0, 60, far], pondNW: [-14.0, 1.62, -93.4, -7.5, .2, -85.5, 60, far], pondBr: [3.9, 1.87, -88.5, -4, .6, -87.0, 62, far], pondAir: [-9, 17, -66, -9, 0, -86.5, 52, far], pondClose: [-13.2, 1.62, -79.65, -13.9, 0, -81.6, 55, far] });
  const { outMat } = await import('/outdoorTex.js?v=572'), { buildPond } = await import('/pondWater.js?v=572'), { createPlants } = await import('/plantModels.js?v=572'), { rocks, planting } = await import('/pondPlan.js?v=572'), { hsh } = await import('/decorKit.js?v=572');
  flat(outMat('lawn'), -60, 45, -130, -40, -.018, 8); const W = buildPond(), P = createPlants(); M.sc.add(W.root, P.root);
  for (const [x, y, z, ry, s, v] of rocks()) { const t = .82 + .3 * hsh(x, z, 1); P.add('rock', v, x, y, z, ry, s, [t * (1 + .05 * hsh(x, z, 2)), t, t * (.93 + .09 * hsh(x, z, 3))]); } for (const [k, v, x, y, z, ry, s] of planting()) P.add(k, v, x, y, z, ry, s); P.ready(); M.P = P; M.W = W;
  // 둘레 나무 줄 흉내 (게임에서는 veg09 나무)
  const tm = new THREE.MeshStandardMaterial({ color: 0x2c3018, roughness: 1 }), tr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 2), tm, 40), m = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; tr.setMatrixAt(i, m.makeTranslation(-9 + Math.cos(a) * 34, 2.6 + (i % 3), -86 + Math.sin(a) * 27)); } M.sc.add(tr);
  M.ticks.push(({ night, cam }) => { P.tick(.016, { cam: cam.position }); W.api = W.tick(.5, { near: true, camera: cam, flash: M.flash, hemi: M.hemi, sun: M.moon, day: night ? 0 : 1, hi: !/lite/.test(M.mode || '') }); });
}
