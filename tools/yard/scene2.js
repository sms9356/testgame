// 시험 장면 2: 화단 · 산울타리 · 연못 (scene.js 가 필요할 때만 부른다)
import * as THREE from '/vendor/three.module.js';
export async function extend(M, names, VIEWS, flat) {
  const has = re => names.some(n => re.test(n)), { outMat } = await import('/outdoorTex.js?v=572');
  Object.assign(VIEWS, {
    plantS: [0, 1.5, 3.4, 0, .4, 0, 46], plantS2: [-1.6, .9, 1.7, -1.6, .35, 0, 48], plantH: [2.0, 1.1, 2.2, 1.6, .5, 0, 50], plantF: [0, 1.25, 8.0, 0, .35, 6, 46], plantF1: [-1.35, .75, 7.15, -1.35, .55, 6, 48], plantF2: [.55, .6, 6.95, .5, .22, 6, 46],
    bedF: [6.6, 1.62, 11.6, 11.2, .6, 15.4, 58], bedC: [8.4, 1.45, 13.2, 9.6, .35, 15.2, 55], bedW: [-15.0, 1.62, 18.2, -10.6, .5, 15.0, 58], bedH: [-28.4, 1.62, 13.0, -21, .4, 15.2, 55], bedE: [-28.2, 1.5, 14.0, -26.2, .45, 14.8, 50], bedP: [-25.0, 1.62, 13.4, -26.2, .3, 14.9, 55], bedQ: [-12, 1.62, 40, -31, .6, 21, 40], bedY: [-6, 1.62, 11.2, 9, .9, 16.2, 62] });
  if (has(/^plant/)) { const { createPlants } = await import('/plantModels.js?v=572'), P = createPlants(); flat(outMat('masato'), -30, 30, -20, 30, 0, 2);
    P.add('ball', 0, -2.4, 0, 0, 0); P.add('ball', 1, -1.35, 0, -.4, 1); P.add('azalea', 0, -.1, 0, 0, 0); P.add('azalea', 1, -1.0, 0, .9, 1.4, .9); for (let i = 0; i < 2; i++) P.add('hbox', i, 1.2 + i, 0, 0, 0); for (let i = 0; i < 3; i++) P.add('hpri', i, 1.2 + i, 0, -1.2, 0); P.add('hbox', 2, 3.2, 0, 0, 0);
    [0, 1, 2, 3].forEach(v => { P.add('cosmos', v, -2.1 + v * .5, 0, 6 - (v % 2) * .3, v); P.add('mum', v, .05 + v * .5 - (v > 1 ? .75 : 0), 0, 5.7 + (v > 1 ? .45 : 0), v); }); [0, 1, 2].forEach(v => { P.add('marigold', v, .55 + v * .3, 0, 6.42, v); P.add('salvia', v, .9 + v * .3, 0, 6.05, v); }); P.add('withered', 0, 1.6, 0, 6.4); P.add('reed', 0, 2.4, 0, 6.0); P.add('reed', 1, 3.0, 0, 5.8); for (let i = 0; i < 2; i++) P.add('edge', i, .3 + i * 1.2, 0, 6.8); P.add('litter', 0, 0, .012, 1.4); P.add('litter', 2, -1.6, .012, 1.2);
    P.ready(); M.sc.add(P.root); M.P = P; }
  if (has(/^(bed|yard)/)) { const { installPlants } = await import('/plantBeds.js?v=572'), { yardColliders } = await import('/yardPlan.js?v=572'); flat(outMat('lawn'), -54, 50, 13.6, 17, .006, 8);
    const col = yardColliders().map(c => ({ ...c })); M.P = installPlants({ scene: M.sc, world: { OUT: M.sc, props: [], items: [], doors: [] }, floors: [{ col }] }); console.log('@심기', JSON.stringify(M.P.info)); }
  if (M.P) { const P = M.P; M.ticks.push(({ cam }) => P.tick(.016, { cam: cam.position })); }
  if (has(/^pond/)) { const m = await import('/tools/yard/scene3.js'); await m.pond(M, VIEWS, flat); }
}
