// 2008년 10월 밤 · 서린동 동네 (학교 담장 바깥 배경): 담 너머 네 방향 거리 · 보도 · 전봇대(엉킨 전선 · 변압기) · 나트륨 가로등 ·
//   상가 줄(문구점 · 분식집 · PC방 · 세탁소 · 슈퍼 …) · 빌라 · 양옥 · 놀이터 · 서린동 버스 정류장 · 세워 둔 차 · 가로수 · 먼 아파트 단지 · 스카이라인.
//   v574 다시 지음: 창은 벽에 구멍을 내어 안쪽에 앉히고, 간판 · 실외기 · 배관 · 난간 · 옥상 물탱크가 실제 두께를 갖는다. 그림은 아틀라스 한 장(townKit) · 자리는 배치표(townPlan).
//   ── 상호작용 없는 배경: 충돌 상자는 담 밖 가로수뿐 · 진짜 조명 없음(가로등 · 가게 불빛은 정점에 굽는다 + 길 위 빛 웅덩이 · 젖은 길 반사) ·
//      구역마다 몸통(props) 하나 + 가까울 때만 켜는 잔손질(detail) 하나 · 저사양(low/igpu)은 잔손질과 뒷줄 집을 끄고 컬링 거리를 줄인다.
import * as THREE from './vendor/three.module.js';
import { SET } from './settings.js?v=573';
import { VegSet, installVegTick } from './vegModels.js?v=573';
import { Geo, VIEW_BOX, TU, townMaterial, townTexture, reseed, rnd, rr, pick, mulc, WHITE, cellUV, stripV, WRAP } from './townKit.js?v=573';
import { FRONT, BACK, POLES, CARS, TREES, APTS } from './townPlan.js?v=573';
import { shopHouse, house, yardWall, church, redCross, resetPicks } from './townBuild.js?v=573';
import { SODIUM, pole, wires, car, scooter, busStop, playground, apartment, skyline } from './townStreet.js?v=573';

const DETAIL_FAR = 95;                          // m: 이보다 멀면 실외기 · 배관 같은 잔손질을 끈다
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// 먼 능선: 안개를 일부만 먹인다 (완전히 지워지지 않게 · 실루엣에 공기 원근) — 상한(cap)은 uniform
function partialFog(m, cap) {
  const U = { value: cap };
  m.onBeforeCompile = s => { s.uniforms.hoodFogCap = U; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float hoodFogCap;').replace('#include <fog_fragment>', `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float hoodFog = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float hoodFog = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, min( hoodFog, hoodFogCap ) );
#endif`); };
  m.customProgramCacheKey = () => 'hood08fogu'; return m;
}
// 둥근 빛 웅덩이 · 후광
// 빛 동그라미 두 장: glow(등 둘레 빛무리 — 가장자리가 안 보이게 가파르게 진다) · road(차도에 떨어진 빛 — 아스팔트 알갱이 · 기름때 · 땜질 자국에서 덜 번쩍인다. 빛만 더하면 길이 민무늬 판처럼 보인다)
function radialTex(road) {
  const n = road ? 512 : 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), h = n / 2, gr = g.createRadialGradient(h, h, 0, h, h, h);
  for (let i = 0; i <= 10; i++) { const r = i / 10, f = (1 - r * r) ** 2; gr.addColorStop(r, `rgba(255,255,255,${(road ? f * (.55 + .45 * (1 - r)) : f / (1 + 16 * r * r)).toFixed(3)})`); }
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  if (road) { let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, cut = (a) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = `rgba(0,0,0,${a})`; };
    for (let i = 0; i < 46; i++) { const x = rnd() * n, y = rnd() * n, r = 8 + rnd() * 44, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${(.16 + rnd() * .3).toFixed(2)})`); q.addColorStop(.6, 'rgba(0,0,0,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 5; i++) { cut(.2); g.fillRect(rnd() * n, rnd() * n, 40 + rnd() * 70, 26 + rnd() * 40); }
    for (let i = 0; i < 9; i++) { cut(.32); g.lineWidth = 1; let x = rnd() * n, y = rnd() * n, w = rnd() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { w += (rnd() - .5) * 1.1; x += Math.cos(w) * 11; y += Math.sin(w) * 11; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 3; k++) { cut([.07, .11, .17][k]); for (let i = 0; i < 7000; i++) g.fillRect(rnd() * n | 0, rnd() * n | 0, 1, 1); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = road ? 4 : 1; t.name = road ? 'T_town_wet' : 'T_town_glow'; return t;
}

// 가로수 몸통 충돌 상자(반폭 .22 — 은행나무 campusGrounds2008 과 같은 크기). 학교 담 안쪽(걸어 다니는 구역)은 만들지 않는다.
export const TREE_HALF = .22, CAMPUS_BOX = VIEW_BOX;
export function treeCollider(x, z) { const [a, b, c, d] = CAMPUS_BOX; if (x > a && x < b && z > c && z < d) return null; return { x1: x - TREE_HALF, x2: x + TREE_HALF, z1: z - TREE_HALF, z2: z + TREE_HALF, hood08: true }; }

// ── 동네 전체를 정점으로 쌓는다 (장면 · 재질 없이도 돌아간다 — 시험이 이 함수를 직접 부른다) ──
export function buildTown() {
  reseed(20081012 ^ 0x5e11); resetPicks();
  const lamps = [], halos = [], line = [], base = {}, det = {}, back = {}, at = (o, k) => o[k] ||= new Geo(16384);
  // 앞줄 구역 이름: 남북은 x 로 넷, 동서는 z 로 둘
  const zone = (side, x, z) => side[0] === 'S' || side[0] === 'N' ? side.slice(0, 2) + (Math.abs(x) < 62 ? 'a' : 'b') : side[0] + (z < -22 ? '0' : '1');
  const near = (side, x, z) => { const k = zone(side, x, z); return [at(base, k), at(det, k)]; };
  // 길바닥은 구역 경계에서 잘라 담는다
  const cutX = (side, x1, x2, fn) => { for (const [a, b] of [[-180, -62], [-62, 0], [0, 62], [62, 180]]) { const l = Math.max(x1, a), r = Math.min(x2, b); if (r - l > .05) fn(near(side + (a < 0 ? '0' : '1'), (l + r) / 2, 0)[0], l, r); } };
  const cutZ = (side, z1, z2, fn) => { for (const [a, b] of [[-130, -22], [-22, 90]]) { const l = Math.max(z1, a), r = Math.min(z2, b); if (r - l > .05) fn(near(side, 0, (l + r) / 2)[0], l, r); } };
  const curbX = (g, x1, x2, z) => { for (let x = x1; x < x2 - .01; x += 6) { const b = Math.min(x2, x + 6); g.box(x, b, 0, .17, z - .1, z + .1, WHITE, [x / WRAP, stripV('curb', .01), b / WRAP, stripV('curb', .24)], 'bew'); } }, curbZ = (g, x, z1, z2) => { for (let z = z1; z < z2 - .01; z += 6) { const b = Math.min(z2, z + 6); g.box(x - .1, x + .1, 0, .17, z, b, WHITE, [z / WRAP, stripV('curb', .01), b / WRAP, stripV('curb', .24)], 'bns'); } };
  const paint = (g, x1, x2, z1, z2, y, c = WHITE) => g.ground(x1, x2, z1, z2, y, 'paint', c, { m: 99, step: 99 }), YEL = [.95, .72, .18];
  const PAVE = [.95, .93, .9], LOT = [.62, .6, .57], ROAD = [.78, .78, .8];

  // ═══ 남쪽 (정문 앞 길 건너): 보도 z 82~86 · 상가 줄 z 86.5~ · 놀이터 · 버스 정류장 ═══
  cutX('S', -180, 180, (g, a, b) => { g.ground(a, b, 82, 86.3, .14, 'pave', PAVE, { step: 4 }); curbX(g, a, b, 82); });
  for (const [a, b, z] of [[-180, -126, 86.3], [-126, -115.5, 88], [-115.5, 180, 86.3]]) cutX('S', a, b, (g, l, r) => g.ground(l, r, z, 100, .003, 'lot', LOT, { m: 4.5, step: 6 }));   // 서쪽 대로와 겹쳐 깜빡이던 2m 띠는 비운다
  cutX('S', 120, 180, (g, a, b) => g.ground(a, b, 73, 82, .004, 'asph', ROAD)); cutX('S', -180, -126, (g, a, b) => g.ground(a, b, 73, 82, .004, 'asph', ROAD));
  for (const [a, b] of [[-63.5, -57.5], [27, 33], [96, 102], [-122, -116]]) { const g = near(a < 0 ? 'S0' : 'S1', (a + b) / 2)[0]; g.ground(a + .2, b - .2, 82.3, 100, .145, 'asph', ROAD, { along: 'z', step: 4 }); for (let x = a + .5; x < b - .8; x += .9) paint(g, x, x + .45, 82.4, 85.8, .16); }
  { const g = near('S0', -7)[0]; for (let x = -9.5; x < -4.5; x += .9) paint(g, x, x + .45, 73.4, 81.6, .022); paint(g, -10.4, -10.2, 73.4, 81.6, .022); paint(g, -3.8, -3.6, 73.4, 81.6, .022); }   // 정문 서쪽 횡단보도
  // ═══ 동쪽: 보도 · 차도 x 116.5~127 · 상가 줄 x 131~ ═══
  cutZ('E', -121, 73, (g, a, b) => { g.ground(114.7, 116.5, a, b, .14, 'pave', PAVE, { along: 'z', step: 5 }); curbZ(g, 116.5, a, b); g.ground(116.5, 127, a, b, .005, 'asph', ROAD, { step: 5 }); curbZ(g, 127, a, b); });
  cutZ('E', -124.5, 73, (g, a, b) => g.ground(127, 130.8, a, b, .14, 'pave', PAVE, { along: 'z', step: 4 })); cutZ('E', -124.5, 82, (g, a, b) => g.ground(130.8, 180, a, b, .003, 'lot', LOT, { along: 'z', m: 12, step: 9 }));
  for (let z = -112; z <= 66; z += 5) paint(near('E', 0, z)[0], 121.65, 121.85, z, z + 2.5, .012, YEL); for (let z = 60; z < 63.7; z += .9) paint(near('E', 0, z)[0], 116.7, 126.8, z, z + .45, .02);
  // ═══ 북쪽: 보도 · 차도 z -121~-110.5 · 상가 줄 / 주택가 z -125~ ═══
  cutX('N', -114.3, 114.7, (g, a, b) => g.ground(a, b, -110.5, -108.7, .14, 'pave', PAVE)); cutX('N', -126, 127, (g, a, b) => { curbX(g, a, b, -110.5); g.ground(a, b, -121, -110.5, .005, 'asph', ROAD); }); cutX('N', -180, 180, (g, a, b) => { g.ground(a, b, -124.7, -121, .14, 'pave', PAVE, { step: 4 }); curbX(g, a, b, -121); g.ground(a, b, -150, -124.7, .003, 'lot', LOT, { m: 8, step: 9 }); });
  for (let x = -176; x <= 176; x += 5) if (x > -126 && x < 125) paint(near(x < 0 ? 'N0' : 'N1', x)[0], x, x + 2.5, -115.9, -115.7, .012, YEL);
  // ═══ 서쪽 대로(학교 쪽이 만든 x -126~-115.5) 건너편 ═══
  cutZ('W', -121, -90, (g, a, b) => g.ground(-126, -115.5, a, b, .004, 'asph', ROAD, { along: 'z' })); cutZ('W', -124.5, 73, (g, a, b) => g.ground(-129.8, -126, a, b, .14, 'pave', PAVE, { along: 'z', step: 4 })); cutZ('W', -121, 73, (g, a, b) => curbZ(g, -126, a, b)); cutZ('W', -124.5, 82, (g, a, b) => g.ground(-180, -129.8, a, b, .003, 'lot', LOT, { along: 'z', m: 12, step: 9 }));

  // ── 전봇대 줄 · 전선 · 가로등 ──
  const DIR = { S: [1, 0, 0, -1], E: [0, 1, -1, 0], N: [1, 0, 0, 1], W: [0, 1, 1, 0] }, runs = {};
  for (const [s, x, z, k] of POLES) { const [b, d] = near(s, x, z), D = DIR[s[0]]; (runs[s[0]] ||= []).push(pole(b, d, x, z, ...D, k, lamps, halos)); }
  for (const s in runs) { const P = runs[s], D = DIR[s]; for (let i = 0; i < P.length - 1; i++) wires(line, near(s === 'S' || s === 'N' ? s + (P[i][0] < 0 ? '0' : '1') : s, P[i][0], P[i][1])[1], [P[i], P[i + 1]], D[2], D[3]); }
  const roadLamps = halos.map(h => h.slice(0, 3));

  // ── 앞줄 건물 ──
  const KEY = { S: 'n', E: 'w', N: 's', W: 'e' }, OFF = { S0: 4, S1: 1, E: 2, N0: 6, W: 5 }, BATH = { N0: 5, W: 5 }, CROSS = { S1: 6, N0: 9, E: 4 }, HOUSES = ['villa', 'tileroof', 'villa', 'pilotis', 'tileroof', 'villa', 'pilotis', 'old', 'villa', 'pilotis', 'villa', 'tileroof', 'villa'], foot = [];
  for (const s in FRONT) FRONT[s].forEach((b, i) => {
    const [x1, x2, z1, z2, fl] = b, [B, D] = near(s, (x1 + x2) / 2, (z1 + z2) / 2); foot.push([x1, x2, z1, z2]);
    if (s === 'N1') { yardWall(B, x1, x2, z2 - .1, 1, lamps); house(B, D, [x1 + .2, x2 - .2, z1, z2 - 2.1, fl], 's', HOUSES[i % HOUSES.length], lamps, true); return; }
    shopHouse(B, D, b, KEY[s[0]], i + OFF[s], lamps, BATH[s] === i ? 'bath' : undefined);
    if (CROSS[s] === i) redCross(B, (x1 + x2) / 2, (z1 + z2) / 2, 3.4 + fl * 3, 4.2, 1.1);
  });
  // ── 뒷줄 집 (골목 외등이 드문드문) ──
  let ch = 0; for (const s in BACK) { const B = at(back, s), k = KEY[s[0]]; BACK[s].forEach((b, i) => { const [x1, x2, z1, z2, fl] = b; foot.push([x1, x2, z1, z2]);
    B.ground(x1 - 2, x2 + 2, z1 - 2, z2 + 2, .006, 'lot', LOT, { m: 7, step: 8 });
    if ((s === 'S1d' && i === 9) || (s === 'N0d' && i === 13)) { church(B, b, k); ch++; return; }
    const t = fl >= 5 ? 'pilotis' : fl === 4 ? pick(['villa', 'villa', 'pilotis']) : pick(['villa', 'tileroof', 'tileroof', 'old']); house(B, null, b, k, t, lamps);
    if (rnd() < .22) { const lx = x2 + 1.6, lz = z1 + rr(1, z2 - z1 - 1); B.rod(lx, 0, lz, lx, 5.2, lz, .07, [.4, .4, .4], 4); B.lit(1); B.box(lx - .16, lx + .16, 5.05, 5.2, lz - .16, lz + .16, WHITE, cellUV('lamp'), 't'); B.lit(); lamps.push([lx, 5, lz, ...mulc(SODIUM, .8), 19]); halos.push([lx, 5.1, lz, ...mulc(SODIUM, .8)]); }
  }); }

  // ── 세워 둔 차 · 정류장 · 놀이터 ──
  for (const [s, x, z, ry, kind] of CARS) { const g = s.endsWith('d') ? at(back, s) : near(s, x, z)[0]; g.oy = s[0] === 'S' && s.length === 2 ? .143 : 0; kind >= .9 ? scooter(g, x, z, ry) : car(g, x, z, ry, kind, s[0] === 'S' && s.length === 2); g.oy = 0; }
  busStop(near('S1', 11)[0], lamps, halos); playground(near('S0', -31)[0], lamps, halos);

  // ── 먼 아파트 ──
  const far = new Geo(16384); APTS.forEach(([x, z, along, fl], i) => apartment(far, x, z, !!along, fl, i));
  for (const o of [base, det, back]) for (const k in o) o[k].bake(lamps);
  return { base, det, back, far, line, lamps, halos, roadLamps, foot, churches: ch };
}

// view(o): 게임 쪽 지금 상태를 o 에 적어 준다 { day 해 0~1, floor 층 번호, inside 건물 안, q 지금 화질 } — window.__g 는 점검용(?debug)에만 있어서, 거기서 읽으면 실제 게임은 늘 밤이 된다
export function installNeighborhood({ scene, camera, colliders, view = null }) {
  const VW = { day: 0, floor: 0, inside: false, q: '' }, look = () => { if (view) view(VW); return VW; }; look();
  const t0 = performance.now(), isLow = () => { const q = VW.q || SET.quality; return camera.far < 300 || q === 'low' || q === 'igpu'; }; let treeCols = 0;
  const T = buildTown(), atlas = townTexture(isLow());
  const M = {
    near: townMaterial(atlas.tex, { cap: .78 }), back: townMaterial(atlas.tex, { dim: .5, cap: .74, amb: 1.1 }), far: townMaterial(atlas.tex, { dim: .36, cap: .6, amb: .7, gain: 1.25, taper: 0 }),
    pool: new THREE.MeshBasicMaterial({ map: radialTex(true), vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    wire: new THREE.LineBasicMaterial({ color: 0x0c0c0e }),
  };
  M.halo = new THREE.PointsMaterial({ map: radialTex(false), vertexColors: true, size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 });
  const root = new THREE.Group(); root.name = 'NEIGHBORHOOD_2008'; Object.assign(root.userData, { rbKeep: true, facKeep: true, facNew: true, hood08: true, noBatch: true, noCull: true });   // 이미 한 벌로 묶었다 — 늦은 배칭이 구역 켜고 끄기를 풀지 않게. noCull: 건물 안 컬링(26m) · 안개 컬링(실내 44m)에 맡기면 복도 창 · 옥상에서 동네가 비고 등불만 떠 있다 → 거리는 아래 틱이 직접 정한다
  const groups = [], add = (p, o, nm) => { o.name = nm; o.matrixAutoUpdate = false; o.updateMatrix(); p.add(o); return o; }; let tris = 0;
  const group = (k, g, m, kind) => { if (!g || g.empty) return; const q = new THREE.Group(); q.name = 'hood_' + k + (kind === 'detail' ? '_det' : ''); const o = add(q, new THREE.Mesh(g.build(), m), 'hood_' + k + (kind === 'detail' ? '_detail' : '_props')); tris += o.geometry.index.count / 3; q.userData = { kind, geo: o.geometry, detail: kind !== 'base', box: o.geometry.boundingBox.clone() }; root.add(q); groups.push(q); };   // 발소리: 이름이 hood_*_props 인 메시는 아스팔트
  for (const k in T.base) group(k, T.base[k], M.near, 'base'); for (const k in T.det) group(k, T.det[k], M.near, 'detail'); for (const k in T.back) group(k, T.back[k], M.back, 'back');
  const farMesh = add(root, new THREE.Mesh(T.far.build(), M.far), 'hood_far_apts'); tris += farMesh.geometry.index.count / 3;
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.line, 3)); add(root, new THREE.LineSegments(g, M.wire), 'hood_wires'); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.halos.flatMap(h => h.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(T.halos.flatMap(h => h.slice(3, 6)), 3)); add(root, new THREE.Points(g, M.halo), 'hood_halos').renderOrder = 3; }

  // ── 길 위 빛: 학교 쪽이 만든 남 · 서쪽 차도의 빛 웅덩이(고정) + 젖은 아스팔트에 길게 늘어지는 등불 반사(보는 자리에 따라 움직인다) ──
  const ROADS = [[-126, 120, 73.05, 81.85], [116.6, 126.9, -121, 73], [-126, 127, -120.9, -110.6], [-125.9, -115.6, -121, 82]];
  const wet = (() => {
    const P = [], U = [], K = [], I = [], quad = (x1, x2, z1, z2, y, u, c) => { const b = P.length / 3; P.push(x1, y, z2, x2, y, z2, x2, y, z1, x1, y, z1); U.push(u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[1]); for (let k = 0; k < 4; k++) K.push(...c); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const [x, , z] of T.roadLamps) { const R = 8, road = z > 70 && x > -126 && x < 120 ? ROADS[0] : x < -120 && z > -92 ? ROADS[3] : null; if (!road) continue; const a = Math.max(road[0], x - R), b = Math.min(road[1], x + R), c = Math.max(road[2], z - R), d = Math.min(road[3], z + R); if (b > a && d > c) quad(a, b, c, d, .028, [(a - x + R) / 2 / R, (c - z + R) / 2 / R, (b - x + R) / 2 / R, (d - z + R) / 2 / R].map((v, i) => i % 2 === 0 && Math.round(x / 7) % 2 ? 1 - v : v), [.4, .155, .026]); }
    const n0 = P.length / 3, L = T.roadLamps.map(([x, y, z]) => ({ x, y, z, r: ROADS.find(r => x > r[0] - 3 && x < r[1] + 3 && z > r[2] - 3 && z < r[3] + 3) })).filter(l => l.r); for (const l of L) quad(l.x, l.x, l.z, l.z, .034, [0, 0, 1, 1], [0, 0, 0]);
    const g = new THREE.BufferGeometry(), pa = new THREE.Float32BufferAttribute(P, 3), ca = new THREE.Float32BufferAttribute(K, 3), ua = new THREE.Float32BufferAttribute(U, 2); g.setAttribute('position', pa); g.setAttribute('color', ca); g.setAttribute('uv', ua); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 260); const m = add(root, new THREE.Mesh(g, M.pool), 'hood_pools'); m.renderOrder = 2; m.frustumCulled = false; pa.setUsage(THREE.DynamicDrawUsage); ca.setUsage(THREE.DynamicDrawUsage);
    let lx = 1e9, ly = 0, lz = 0, s0 = 0, s1 = 0;
    const clip = (o, d, lo, hi) => { if (d < 1e-5 && d > -1e-5) { if (o < lo || o > hi) s1 = s0; return; } const m = (lo - o) / d, n = (hi - o) / d; s0 = Math.max(s0, Math.min(m, n)); s1 = Math.min(s1, Math.max(m, n)); };
    return cam => { const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; if (cy < .4 || Math.abs(cx - lx) + Math.abs(cy - ly) + Math.abs(cz - lz) < .04) return; lx = cx; ly = cy; lz = cz; const p = pa.array, c = ca.array, u = ua.array;
      for (let i = 0; i < L.length; i++) { const l = L[i], r = l.r, dx = cx - l.x, dz = cz - l.z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D, t = D * l.y / (l.y + cy), h = Math.min(9, 1.6 + D * .1), w = .8 + D * .012, k = (n0 + i * 4) * 3, q = (n0 + i * 4) * 2, wx = w * Math.abs(uz), wz = w * Math.abs(ux), mx = l.x + ux * t, mz = l.z + uz * t;
        s0 = -h; s1 = h; clip(mx, ux, r[0] + wx, r[1] - wx); clip(mz, uz, r[2] + wz, r[3] - wz); if (s1 <= s0) s0 = s1 = 0;   // 거울 자리에서 보는 쪽으로 늘인 띠를 차도 안으로 자른다
        const px = -uz * w, pz = ux * w, A = mx + ux * s0, B = mz + uz * s0, E = mx + ux * s1, F = mz + uz * s1; p[k] = A + px; p[k + 2] = B + pz; p[k + 3] = E + px; p[k + 5] = F + pz; p[k + 6] = E - px; p[k + 8] = F - pz; p[k + 9] = A - px; p[k + 11] = B - pz;
        const v0 = (s0 + h) / 2 / h, v1 = (s1 + h) / 2 / h; u[q] = 0; u[q + 1] = v0; u[q + 2] = 0; u[q + 3] = v1; u[q + 4] = 1; u[q + 5] = v1; u[q + 6] = 1; u[q + 7] = v0; const I2 = s1 > s0 ? .2 / (1 + D * D / 9000) : 0; for (let j = 0; j < 4; j++) { c[k + j * 3] = I2; c[k + j * 3 + 1] = I2 * .42; c[k + j * 3 + 2] = I2 * .08; } }
      pa.needsUpdate = ca.needsUpdate = ua.needsUpdate = true; };
  })();

  // ── 가로수: 실물 모델(veg09 은행 · 느티) 인스턴스. 자리 · 크기 · 잎 색은 배치표 그대로 ──
  const entries = TREES.map(([x, z, gk, ry, sc, r, g, b]) => { const c = colliders && treeCollider(x, z); if (c) { colliders.push(c); treeCols++; } return { k: gk ? 'ginkgo' : 'zelkova', m: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc)), c: new THREE.Color(r, g, b) }; });
  new VegSet(root, 'hood', { far: () => isLow() ? 150 : 250, leafGain: 1.35 }).setEntries(entries); installVegTick(scene);

  // ── 산 능선 + 먼 시내 윤곽 + 창불 (카메라를 따라다니는 배경 고리) ──
  const sky = new THREE.Group(); sky.name = 'hood_skyline'; const K = skyline(), glowM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
  { const m = new THREE.Mesh(K.sil, partialFog(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false }), .7)), g = new THREE.Mesh(K.glow, glowM); m.renderOrder = -9.5; g.renderOrder = -9; m.frustumCulled = g.frustumCulled = false; m.name = 'hood_sky_sil'; g.name = 'hood_sky_glow'; sky.add(m, g); }
  root.add(sky); scene.add(root);

  // ── 담장 밖 기존 나무 인스턴스 중 새 건물 안에 박힌 것은 숨긴다 ──
  let treesHidden = 0; const core = low => { for (const g of [...groups.map(q => q.userData.geo), farMesh.geometry]) g.setDrawRange(0, low ? g.userData.core : Infinity); }; let wasLow = null;   // 저사양: 턱 · 관 · 바퀴 같은 잔 부재를 뺀다
  { const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    scene.traverse(o => { if (!o.isInstancedMesh || o.parent === root || root.getObjectById(o.id)) return; let ch = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
        if (p.x > -114.5 && p.x < 114.5 && p.z > -108.5 && p.z < 82) continue;
        if (T.foot.some(([a, b, c, d]) => p.x > a - 1.5 && p.x < b + 1.5 && p.z > c - 1.5 && p.z < d + 1.5)) { o.setMatrixAt(i, zero); ch = true; treesHidden++; } }
      if (ch) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere?.(); } }); }

  // ── 매 프레임(가볍게): 배경 고리 위치 · 젖은 길 반사 · 밤낮 · 구역 거리 컬링 · 실내 깊은 곳에서는 통째로 끔 ──
  const HIDE_FLOORS = new Set([4, 5, 6, 7]); let fr = 0, night = -1; const cp = new THREE.Vector3();
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, cam, ...rest) {
    if (prev) prev.call(this, r, s, cam, ...rest);
    if (cam !== camera) return;
    const R = camera.far * .8; sky.position.set(camera.position.x, 0, camera.position.z); sky.scale.set(R, R, R); sky.updateMatrixWorld(true);
    if (root.visible && night > .02) wet(camera);
    if (fr++ % 12) return;
    look(); const hide = HIDE_FLOORS.has(VW.floor); root.visible = !hide; if (hide) return;
    const k = clamp(1 - (VW.day - .12) / .42, 0, 1);   // 해가 기울면 창 · 가로등이 차츰 켜진다
    if (k !== night) { night = k; TU.night.value = k; M.pool.color.setScalar(k); M.halo.opacity = .55 * k; glowM.color.setScalar(k); }
    // 그리는 거리: 안개가 완전히 덮는 곳까지. 저사양은 v573 처럼 건물 안에서는 가까운 구역만
    const low = isLow(), f = scene.fog, lim = low ? VW.inside ? 44 : 150 : Math.min(250, Math.max(165, f && f.density > 0 ? 1.87 / f.density : 250)), dl = VW.inside ? 60 : DETAIL_FAR; cp.copy(camera.position); if (low !== wasLow) core(wasLow = low); farMesh.visible = camera.far > 200;
    if (atlas.low !== low && fr > 40 && SET.quality !== 'auto') atlas.load(low);   // 화질을 직접 바꾸면 아틀라스도 맞춰 다시 올린다 (자동 조정 때는 큰 그림을 다시 올리다 멈칫하지 않게 그대로)
    for (const g of groups) g.visible = !(low && g.userData.detail) && g.userData.box.distanceToPoint(cp) < (g.userData.kind === 'detail' ? dl : lim);
  };

  const info = { chunks: groups.length, meshes: groups.length + 6, buildings: T.foot.length, lamps: T.lamps.length, tris: tris | 0, treesHidden, treeCols, texBytes: atlas.bytes + 512 * 512 * 4 * 4 / 3, ms: Math.round(performance.now() - t0), ready: atlas.ready };
  window.__hood08 = info; return info;
}
