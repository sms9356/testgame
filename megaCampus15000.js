// 15,000평(약 50,000㎡) 캠퍼스 3대 섹션(①학술·생활 건물 섹션 ②종합 운동·스포츠 섹션 ③제1·제2 대형 주차장 섹션) 및 10종 .glb 모델(애니메이션 5종 포함) 빌더
import * as THREE from './vendor/three.module.js';
import { dedupeMaterials } from './rebuild/staticBatch.js?v=576';
import { chainlinkMaterial, outTex } from './outdoorTex.js?v=576';
import { out08Instances, out08Mat, placeMatrix } from './outdoorModels.js?v=576';
import { buildPond, pondLights } from './pondWater.js?v=576';
import { LITE } from './decorKit.js?v=576';
import { vegCarrier } from './vegModels.js?v=576';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

export const MEGA_CAMPUS_ZONES = [   // 위치 이름표 (캠퍼스 재배치 후 좌표: 서쪽 학술 · 생활 / 동쪽 스포츠)
  { id: 'dorm', name: '청운학사 (기숙사 단지)', x: -86, z: -42, w: 22, d: 14, color: '#4a322c' },
  { id: 'lake', name: '호수 공원 · 호심정', x: -9, z: -86, w: 34, d: 20, color: '#244e58' },
  { id: 'astro', name: '과학천문관 · 관측돔', x: -88, z: 14, w: 20, d: 16, color: '#2c3e54' },
  { id: 'history', name: '서린고 역사관 · 개교기념관', x: -88, z: -16, w: 16, d: 11, color: '#5a382e' },
  { id: 'fountain', name: '야외수돗가 · 씨름장', x: 56, z: -16, w: 12, d: 16, color: '#2e4a44' },
  { id: 'library', name: '중앙학술정보관 (대도서관)', x: 84, z: 39, w: 22, d: 18, color: '#4a3628' },
  { id: 'gym', name: '체육관', x: 90, z: -30, w: 28, d: 40, color: '#3a2a2a' },
  { id: 'tennis', name: '테니스 · 양궁 훈련장', x: 57, z: 38, w: 16, d: 20, color: '#224868' },
  { id: 'sports', name: '서린고 야구 스타디움', x: 84, z: 8, w: 24, d: 26, color: '#284a3a' },
  { id: 'bball', name: '야외농구장', x: 58, z: 6, w: 14, d: 15, color: '#3a2a22' },
  { id: 'pool', name: '실내 수영장', x: 53, z: -58, w: 24, d: 38, color: '#2a3a46' },
  { id: 'union', name: '학생회관 · 동아리관', x: -88, z: 42, w: 22, d: 14, color: '#48382e' },
];

export function buildMegaCampus15000({ THREE, OUT, F0, PM, pbox, pmesh, pcyl, makeSign, makeGlowTex, world, megaP, engine = null }) {
  const chunks = [];
  const wallTpl = world.guardRoom?.templates?.wall;
  const brickM = wallTpl ? Object.assign(wallTpl.clone(), { color: new THREE.Color(0x7c4e40), roughness: .85 }) : PM(0x7c4e40, .85);
  const stoneM = wallTpl ? Object.assign(wallTpl.clone(), { color: new THREE.Color(0x9a948a), roughness: .82 }) : PM(0x9a948a, .82);
  const whiteWall = PM(0xd8d4c8, .78);
  const darkMetal = PM(0x242a30, .42, .65), chromeM = PM(0xd4dade, .22, .88), woodDark = PM(0x462e1b, .74), woodLight = PM(0x8a643e, .72);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x8ab8cc, roughness: .12, metalness: .22, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false });
  const lampEm = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffd898, emissiveIntensity: .95 });
  const greenLamp = new THREE.MeshStandardMaterial({ color: 0x50ffb0, emissive: 0x28d880, emissiveIntensity: .85 });
  const redFabric = PM(0x7a1e24, .85), blueFabric = PM(0x224468, .82), goldM = PM(0xc89a28, .3, .7);

  const addCol = (x1, x2, z1, z2, isWall = true, h = null, extra = null) => {
    const r = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) };
    if (h != null) r.h = h;
    if (extra) Object.assign(r, extra);
    F0.col.push(r);
    if (isWall && h == null && !extra) F0.walls.push(r);
  };

  // 캠퍼스 건물 실내 칸막이벽 (축 정렬 · 두께 .14 · 천장 3.85) — gaps: 벽 축을 따라 [a, b] 출입 개구부 (문틀 위 인방 포함)
  const iwall = (grp, ax, az, bx, bz, gaps = [], mat = whiteWall) => {
    const alongX = Math.abs(bz - az) < 1e-6, a0 = alongX ? Math.min(ax, bx) : Math.min(az, bz), a1 = alongX ? Math.max(ax, bx) : Math.max(az, bz), t = .14, H = 3.85;
    const seg = (s, e, y1 = 0, y2 = H, col = true) => { if (e - s < .02) return; const m = (s + e) / 2;
      if (alongX) pbox(e - s, y2 - y1, t, mat, m, (y1 + y2) / 2, az, grp); else pbox(t, y2 - y1, e - s, mat, ax, (y1 + y2) / 2, m, grp);
      if (col) alongX ? addCol(s, e, az - t / 2, az + t / 2) : addCol(ax - t / 2, ax + t / 2, s, e); };
    let p = a0; [...gaps].sort((u, v) => u[0] - v[0]).forEach(([g1, g2]) => { seg(p, g1); seg(g1, g2, 2.2, H, false);
      alongX ? pbox(.06, 2.2, t + .04, darkMetal, g1, 1.1, az, grp, { cast: false }) : pbox(t + .04, 2.2, .06, darkMetal, ax, 1.1, g1, grp, { cast: false });
      alongX ? pbox(.06, 2.2, t + .04, darkMetal, g2, 1.1, az, grp, { cast: false }) : pbox(t + .04, 2.2, .06, darkMetal, ax, 1.1, g2, grp, { cast: false }); p = g2; });
    seg(p, a1);
  };
  // 공용 가구: 철제 선반 · 책상
  const steelShelf = (grp, x, z, w, d, h = 1.8, boxM = null) => { const sM = PM(0x6a6e72, .5, .55); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => pbox(.04, h, .04, sM, x + a * (w / 2 - .02), h / 2, z + b * (d / 2 - .02), grp, { cast: false }));
    for (let r = 0; r < 4; r++) { pbox(w, .025, d, sM, x, .1 + r * (h - .15) / 3, z, grp, { cast: false }); if (boxM && r < 3) pbox(w * .8, .26, d * .8, boxM, x, .25 + r * (h - .15) / 3, z, grp, { cast: false }); }
    addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2); };
  const deskT = (grp, x, z, w, d, h = .74, top = woodLight, leg = darkMetal) => { pbox(w, .04, d, top, x, h - .02, z, grp); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => pbox(.05, h - .04, .05, leg, x + a * (w / 2 - .05), (h - .04) / 2, z + b * (d / 2 - .05), grp, { cast: false })); addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2, false, h); };
  const monitor = (grp, x, y, z, ry) => { pbox(.5, .32, .04, PM(0x101418, .4, .5), x, y + .26, z, grp, { ry, cast: false }); pbox(.46, .28, .01, new THREE.MeshBasicMaterial({ color: 0x2a6ab8 }), x + Math.sin(ry) * .025, y + .26, z + Math.cos(ry) * .025, grp, { ry, cast: false }); pbox(.06, .1, .06, darkMetal, x, y + .05, z, grp, { cast: false }); };
  // 야외 체육시설 철망 펜스 (아연도 기둥 + 녹색 철망 · 높이 h) — gaps: 출입구 [a, b]
  const fenceMesh = chainlinkMaterial();   // 실사 마름모 철망 (ambientCG Fence006 CC0 · 월드 좌표 UV 0.6m 한 칸) — 예전: 녹색 반투명 판
  const fenceLine = (grp, ax, az, bx, bz, h = 3.0, gaps = []) => { const alongX = Math.abs(bz - az) < 1e-6, a0 = alongX ? Math.min(ax, bx) : Math.min(az, bz), a1 = alongX ? Math.max(ax, bx) : Math.max(az, bz), postM = PM(0x8a9094, .45, .6);
    const post = (x, z) => { const k = Math.round(x * 20) + ',' + Math.round(z * 20), S = grp.userData.fencePosts ||= new Set(); if (S.has(k)) return; S.add(k); pcyl(.04, .04, h, postM, x, h / 2, z, grp); };   // 모서리에서 만나는 두 줄이 기둥을 두 개 겹쳐 세우지 않게
    const seg = (s, e) => { if (e - s < .05) return; const m = (s + e) / 2; alongX ? pbox(e - s, h, .02, fenceMesh, m, h / 2, az, grp, { cast: false }) : pbox(.02, h, e - s, fenceMesh, ax, h / 2, m, grp, { cast: false });
      alongX ? pbox(e - s, .05, .05, postM, m, h, az, grp, { cast: false }) : pbox(.05, .05, e - s, postM, ax, h, m, grp, { cast: false });
      for (let p = s; p <= e + .01; p += Math.max(1, (e - s) / Math.ceil((e - s) / 2.0))) alongX ? post(p, az) : post(ax, p);
      alongX ? addCol(s, e, az - .06, az + .06) : addCol(ax - .06, ax + .06, s, e); };
    let p = a0; [...gaps].sort((u, v) => u[0] - v[0]).forEach(([g1, g2]) => { seg(p, g1); p = g2; }); seg(p, a1); };
  const benchS = (grp, x, z, w = 1.8, alongZ = false) => { pbox(alongZ ? .45 : w, .06, alongZ ? w : .45, woodLight, x, .45, z, grp); [-1, 1].forEach(s => pbox(alongZ ? .4 : .06, .42, alongZ ? .06 : .4, darkMetal, x + (alongZ ? 0 : s * (w / 2 - .15)), .21, z + (alongZ ? s * (w / 2 - .15) : 0), grp, { cast: false })); addCol(x - (alongZ ? .25 : w / 2), x + (alongZ ? .25 : w / 2), z - (alongZ ? w / 2 : .25), z + (alongZ ? w / 2 : .25), false, .5); };
  const shed = (grp, x, z, w, d, label) => { pbox(w, 2.2, d, PM(0x8a8e90, .5, .45), x, 1.1, z, grp); pbox(w + .2, .08, d + .2, PM(0x6a6e72, .5, .5), x, 2.24, z, grp); for (let k = 0; k < Math.round(w / .3); k++) pbox(.02, 2.1, .01, PM(0x6a6e72, .5, .5), x - w / 2 + .15 + k * .3, 1.1, z + d / 2 + .005, grp, { cast: false });
    pbox(1.2, 1.9, .03, PM(0x7a7e82, .5, .4), x, .95, z + d / 2 + .02, grp, { cast: false }); addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    if (label) pmesh(new THREE.PlaneGeometry(1.4, .24), new THREE.MeshBasicMaterial({ map: makeSign(label, '#1c2a24', '#e8f0e8', 18) }), x, 2.0, z + d / 2 + .04, grp, { cast: false }); };
  const lightPole = (grp, x, z, h = 6.0) => { pcyl(.08, .12, h, PM(0x8a9094, .45, .6), x, h / 2, z, grp); pbox(.9, .3, .25, lampEm, x, h + .1, z, grp, { cast: false }); };

  const addChair = (grp, x, z, ry = 0, colMat = woodDark) => {
    const cg = new THREE.Group(); cg.position.set(x, 0, z); cg.rotation.y = ry; grp.add(cg);
    pbox(.44, .05, .44, colMat, 0, .44, 0, cg);
    pbox(.44, .42, .05, colMat, 0, .66, -.20, cg);
    [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([lx, lz]) => pbox(.04, .44, .04, darkMetal, lx, .22, lz, cg));
  };

  // ── 섹션 게이트 아치 현판 (동쪽 둘은 v562 에서 뺐다: 수영장 앞길 · 테니스장 자리) ──
  [
    [-52, -33.8, Math.PI / 2, '◀ 청운학사 · 역사관 · 과학천문관'],
    [-9, -64, 0, '▲ 호수 공원 · 호심정'],
  ].forEach(([gx, gz, ry, title]) => {
    const ag = new THREE.Group(); ag.position.set(gx, 0, gz); ag.rotation.y = ry; ag.userData.dynamic = true; OUT.add(ag);
    [-3.2, 3.2].forEach(ox => {
      pbox(.42, 3.45, .42, stoneM, ox, 1.725, 0, ag);
      pbox(.56, .32, .56, darkMetal, ox, .16, 0, ag);
    });
    pbox(7.8, .42, .65, stoneM, 0, 3.45, 0, ag);
    pbox(6.4, .56, .14, darkMetal, 0, 3.85, 0, ag, { cast: false });
    pmesh(new THREE.PlaneGeometry(6.2, .48), new THREE.MeshBasicMaterial({ map: makeSign(title, '#162834', '#f2ead2', 20), side: THREE.DoubleSide }), 0, 3.85, .08, ag, { cast: false });
    pmesh(new THREE.PlaneGeometry(6.2, .48), new THREE.MeshBasicMaterial({ map: makeSign(title, '#162834', '#f2ead2', 20), side: THREE.DoubleSide }), 0, 3.85, -.08, ag, { ry: Math.PI, cast: false });
  });

  // ① 청운학사: 옛 건물(chunk_dorm · sf_pro_dorm_* 6종)은 v555 에서 철거 — 새 건물은 dormPlan.js · dormBuild.js. 여기는 조사 지점 3곳만 등록하고 자리는 facilityRebuild.js 가 새 방으로 옮긴다
  for (const [k, x, z, y, label] of [['dorm_log', -80.2, -38.6, .95, '사감실 점호 일지 읽기'], ['dorm_locker', -87.8, -36.25, 4.7, '204호 사물함 열어 보기'], ['dorm_study', -81.8, -38.8, 4.6, '2층 정독실 자석 시간표 살펴보기']])
    world.props.push({ kind: 'robj', k, t: 'mega15k', floor: 0, x, z, y, r: 2.4, label });

  /* =========================================================================
     ② [생태공원 섹션] 청운호(靑雲湖) 생태수변공원 & 호심정(湖心亭) 팔각정 — 북측 (x: -9, z: -86)
     ========================================================================= */
  {
    // 청운호 수변공원 (34 × 20 m): 산책로 안쪽 — 물 · 둑 · 데크 전망대 · 육각 정자 · 목교 · 난간 · 등은 v573 에서 새로 지었다 (pondWater.js, 자리 pondPlan.js). 여기는 묶음 · 충돌 · 조사 지점만 둔다
    const cx = -9, cz = -86, x0 = cx - 17, x1 = cx + 17, z0 = cz - 10, z1 = cz + 10, lx0 = -21, lx1 = 3, lz0 = -92, lz1 = -80;
    const g = new THREE.Group(); g.name = 'chunk_lake'; g.userData.dynamic = true; OUT.add(g);
    try { world.POND = buildPond({ engine, lite: LITE }); g.add(world.POND.root); if (world.campusDesign) world.campusDesign.lights.push(...pondLights()); } catch (e) { console.error('[pond]', e); }
    // 수면 충돌 (데크 · 정자 · 목교 자리는 비운다)
    [[lx0, lx1, lz0, -91], [lx0, -4.5, -91, -88], [.5, lx1, -91, -89.5], [-15.5, -4.5, -88, -86], [.5, lx1, -87.5, -86], [-15.5, lx1, -86, -82], [lx0, lx1, -82, lz1]].forEach(([a, b, c, d]) => addCol(a, b, c, d, false));
    const dx = -19.5, dz = -85, cx2 = -2, cz2 = -88.5; addCol(dx - 4.0, dx + 4.0, dz - 3.0, dz + 3.0, false, .3);   // 데크 · 정자 바닥 · 목교 윗면
    addCol(cx2 - 2.4, cx2 + 2.4, cz2 - 2.4, cz2 + 2.4, false, .3); addCol(.4, 4.6, cz2 - 1.0, cz2 + 1.0, false, .25);
    pmesh(new THREE.PlaneGeometry(1.8, .38), new THREE.MeshBasicMaterial({ map: makeSign('호 심 정 (湖 心 亭)', '#281810', '#f2df98', 26) }), cx2 + 2.048, 2.76, cz2, g, { ry: Math.PI / 2, cast: false });   // 현판: 목교로 들어서는 동쪽 변
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, px = cx2 + Math.cos(a) * 2.3, pz = cz2 + Math.sin(a) * 2.3; addCol(px - .11, px + .11, pz - .11, pz + .11, false); }   // 정자 기둥
    const spL = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTex('255,210,125'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .34 }));
    spL.scale.setScalar(.95); spL.position.set(cx2, 2.56, cz2); g.add(spL); if (world.POND) world.POND.glow = spL;   // 정자 등갓 둘레의 옅은 빛 (예전에는 4.5 m 라 처마에 네모나게 잘려 화면처럼 보였다)
    pcyl(.65, .55, .78, stoneM, cx2, .62, cz2, g, { seg: 12 });
    pbox(.48, .22, .36, PM(0x7a5824, .45, .65), cx2, 1.12, cz2, g);
    const capLidPiv = new THREE.Group(); capLidPiv.userData.dynamic = true; capLidPiv.position.set(cx2, 1.23, cz2 - .17); g.add(capLidPiv);
    pbox(.50, .07, .38, PM(0xa88238, .3, .8), 0, .035, .17, capLidPiv);
    pbox(.08, .05, .04, goldM, 0, .02, .36, capLidPiv);
    addCol(cx2 - .65, cx2 + .65, cz2 - .65, cz2 + .65);
    world.props.push({ kind: 'robj', k: 'lake_capsule', t: 'mega15k', floor: 0, x: cx2, z: cz2 + 1.25, y: 1.1, r: 2.2, label: '호심정 나무 상자 열어 보기', anim: { type: 'lid', lidPiv: capLidPiv, openAngle: -1.45, t: 0, active: false } });
    // 벤치 충돌 (모양은 pondWater.js) · 쓰레기통 · 안내 표지판
    [-16, -11, -3, 2].forEach(x => addCol(x - .9, x + .9, z1 - 1.85, z1 - 1.3, false, .5));
    [[-8.0, z1 - 1.6], [5.5, z1 - 1.6]].forEach(([x, z]) => { pbox(.4, .8, .4, woodDark, x, .4, z, g); addCol(x - .2, x + .2, z - .2, z + .2); });
    { const sx = cx + 1.8, sz = z1 - .6; pbox(.9, 1.8, .1, woodDark, sx, .9, sz, g); pmesh(new THREE.PlaneGeometry(.8, 1.0), new THREE.MeshBasicMaterial({ map: makeSign('호수 공원 · 데크 전망대 · 호심정 · 산책로', '#f2ead6', '#2a4a2a', 14) }), sx, 1.2, sz + .06, g, { cast: false }); addCol(sx - .45, sx + .45, sz - .05, sz + .05); }
    // 외곽 수목 (벚나무 · 느티) — 실물 모델 (veg09 · 예전 다면체 덩어리 자리 그대로 · 높이 약 4.4m) · 10월: 벚 붉은 단풍 · 느티 마른 올리브
    { const lake = [], up = new THREE.Vector3(0, 1, 0);
      for (let k = 0; k < 18; k++) { const t2 = k / 18 * Math.PI * 2, x = cx + Math.cos(t2) * 16.3, z = cz + Math.sin(t2) * 9.3; if (Math.abs(x - cx) < 2.5 && z > cz) continue;
        const ch = k % 3 === 0, s = ch ? .92 : .66;
        lake.push({ k: ch ? 'cherry' : 'zelkova', m: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(up, k * 2.39), new THREE.Vector3(s, s, s)),
          c: new THREE.Color().setHSL(ch ? .04 + (k % 2) * .02 : .14 + (k % 4) * .015, ch ? .62 : .38, ch ? .3 : .12 + (k % 3) * .015) }); }
      vegCarrier(g, 'lake', lake, { near: 36, far: 220 }); }
    chunks.push({ id: 'chunk_lake', g, x: cx, z: cz });
  }

  // ③ 과학천문관: 옛 건물(chunk_astro)은 v574 에서 철거 — 새 건물은 astroPlan.js · astroBuild.js. 여기는 조사 지점 4곳만 등록하고 자리는 facilityRebuild.js 가 새 방으로 옮긴다
  [['astro_console', 77, -27.9, 2.2, '관측 기록계 살펴보기'], ['astro_orrery', 82.3, -33.8, 2.2, '태양계 행성 모형 돌려 보기', { anim: { type: 'orrery', orreryPiv: null, t: 0, active: false } }], ['astro_case', 82.3, -36.7, 2.2, '운석 · 광물 표본 진열장 조사하기'], ['astro_scope', 88.3, -30.1, 2.0, '관측 일지 읽기']]
    .forEach(([k, x, z, r, label, o]) => world.props.push({ kind: 'robj', k, t: 'mega15k', floor: 0, x, z, y: 1.1, r, label, ...o }));

  // ④ 중앙학술정보관: 옛 건물(chunk_library)은 v556 에서 철거 — 새 건물은 libraryPlan.js · libraryBuild.js. 여기는 조사 지점 2곳만 등록하고 자리는 facilityRebuild.js 가 새 방으로 옮긴다
  world.props.push({ kind: 'robj', k: 'lib_desk', t: 'mega15k', floor: 0, x: 90.6, z: 33.4, y: .9, r: 2.2, label: '대출 데스크 서랍과 미반납 목록 보기' },
    { kind: 'robj', k: 'lib_microfilm', t: 'mega15k', floor: 0, x: 82.8, z: 43.1, y: 1.1, r: 2.2, label: '서린일보 합본 넘겨 보기' });

  /* =========================================================================
     ④-B [동편 캠퍼스 신규 학교 특화 구역 4종] (기존에 없던 한국 고등학교 대표 야외·부속 시설 완비!)
     1) 학생 자전거 보관소(폴리카보네이트 캐노피 · 자전거 14대) & 야외 타일 수돗가(단체 음수대 8구) (x: 58, z: -6.5)
     2) 체육부 전통 씨름장(원형 모래판 · 4주 차양막) & 3단 철봉 · 평행봉 체력단련장 (x: 58, z: -20.5)
     3) 구관 동종(학교 종) 종각 (x: 66, z: -8.5)
     4) 90년대 옥색 공중전화 부스 2동 · 학우매점 야외 평상/파라솔 쉼터 & 학교 분리수거장 · 구식 벽돌 소각장 (x: 84, z: +15.0)
     ========================================================================= */
  {
    const g = new THREE.Group(); g.name = 'chunk_east_plaza'; g.userData.dynamic = true; OUT.add(g);
    const polyRoofM = new THREE.MeshStandardMaterial({ color: 0x5898b8, roughness: .22, metalness: .15, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false });
    const mintBoothM = PM(0x3a8880, .38, .35);
    const sandPitM = PM(0xc8a868, .92);
    const blueTarpM = PM(0x245888, .65);
    const emberEm = new THREE.MeshStandardMaterial({ color: 0xff5018, emissive: 0xff3808, emissiveIntensity: 1.4 });
    const tireM = PM(0x1c1e20, .88);

    // ── (1) 학생 자전거 보관소 & 야외 타일 수돗가(단체 음수대) (x: 58.0, z: -6.5) ──
    {
      const bxC = 58.0, bzC = -4.5;
      // 서린고 자전거보관소 (참고 배치도 · 규격도 · 평면도): 12.0 × 4.6m 개방형 · 콘크리트 슬래브 · 아연도금 각관 기둥 □150 × 6 (H2500, 베이스 250×250) · H형강 보 100×200 · 아연도강판 골지붕 · 방수형 형광등 3 · 학교명 현판 3000×250 · 양면 거치대 2열 (중앙 통행로 약 1.5m) · 배수 트렌치 그레이팅
      const galvM = PM(0xa8acb0, .38, .75), roofM = PM(0x9aa0a4, .45, .6), ledM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.2 });
      pbox(12.0, .1, 4.6, PM(0xbcb8ae, .85), bxC, .05, bzC, g, { cast: false });
      [-5.85, 0, 5.85].forEach(dx => [-2.15, 2.15].forEach(dz => { pbox(.15, 2.5, .15, galvM, bxC + dx, 1.35, bzC + dz, g); pbox(.25, .02, .25, galvM, bxC + dx, .11, bzC + dz, g, { cast: false }); addCol(bxC + dx - .1, bxC + dx + .1, bzC + dz - .1, bzC + dz + .1); }));
      [-2.15, 2.15].forEach(dz => pbox(12.0, .2, .1, galvM, bxC, 2.7, bzC + dz, g));
      [-5.85, 0, 5.85].forEach(dx => pbox(.1, .2, 4.4, galvM, bxC + dx, 2.7, bzC, g));
      pbox(12.3, .04, 4.9, roofM, bxC, 2.82, bzC, g);
      for (let k = 0; k < 40; k++) pbox(.06, .03, 4.9, roofM, bxC - 6.1 + k * .31, 2.855, bzC, g, { cast: false });   // 골지붕 리브
      [-4, 0, 4].forEach(dx => { pbox(1.24, .08, .1, galvM, bxC + dx, 2.56, bzC, g, { cast: false }); pbox(1.18, .03, .06, ledM, bxC + dx, 2.51, bzC, g, { cast: false }); });
      pbox(3.0, .25, .05, PM(0x1e2e5a, .5, .3), bxC + 2.0, 2.7, bzC + 2.23, g, { cast: false });
      pmesh(new THREE.PlaneGeometry(2.96, .23), new THREE.MeshBasicMaterial({ map: makeSign('서린고등학교 자전거보관소', '#1e2e5a', '#ffffff', 24) }), bxC + 2.0, 2.7, bzC + 2.26, g, { cast: false });
      // 양면 거치대 (1400×580×600 모듈 · 강관 루프) + 자전거 40대 — 북열 · 남열, 각 2구간 × 10대 (형상은 재질별로 합쳐 메시 수를 줄인다)
      const bikeColors = [0x9a2222, 0x1e4878, 0xe8e8e4, 0x585c64, 0x6a2858, 0x2a2a2c];
      const gRack = [], gTire = [], gChrome = [], gSeat = [], gCol = bikeColors.map(() => []);
      const T = (geo, x, y, z, ry = 0, rx = 0) => { geo.rotateX(rx); geo.rotateY(ry); geo.translate(x, y, z); return geo; };
      [-1, 1].forEach(row => { const rz = bzC + row * 1.95, dir = -row;   // 거치대는 바깥 가장자리, 자전거는 안쪽(통행로)으로
        [-1, 1].forEach(seg => { const x0 = bxC + seg * 3.0 - 2.25;
          gRack.push(T(new THREE.BoxGeometry(4.7, .04, .04), x0 + 2.25, .14, rz - .29), T(new THREE.BoxGeometry(4.7, .04, .04), x0 + 2.25, .14, rz + .29));
          for (let i = 0; i < 10; i++) { const x = x0 + i * .5, c = (i * 7 + seg * 3 + row * 5 + 12) % bikeColors.length, bz = rz + dir * .55;
            gRack.push(T(new THREE.TorusGeometry(.28, .014, 5, 12, Math.PI), x, .14, rz, Math.PI / 2));
            if ((i + seg + row) % 7 === 3) continue;   // 빈 칸
            [-.5, .5].forEach(w => gTire.push(T(new THREE.TorusGeometry(.3, .025, 5, 14), x, .32, bz + w * dir, Math.PI / 2)));
            gCol[c].push(T(new THREE.BoxGeometry(.035, .04, .85), x, .58, bz), T(new THREE.BoxGeometry(.035, .5, .035), x, .55, bz + .25 * dir, 0, .3 * dir), T(new THREE.BoxGeometry(.035, .5, .035), x, .55, bz - .4 * dir, 0, -.25 * dir));
            gChrome.push(T(new THREE.BoxGeometry(.03, .5, .03), x, .7, bz - .48 * dir), T(new THREE.BoxGeometry(.5, .025, .025), x, .95, bz - .48 * dir), T(new THREE.BoxGeometry(.24, .16, .2), x, .82, bz - .62 * dir));
            gSeat.push(T(new THREE.BoxGeometry(.13, .05, .24), x, .86, bz + .32 * dir)); } });
        addCol(bxC - 5.75, bxC + 5.75, Math.min(rz, rz + dir * 1.25) - .05, Math.max(rz, rz + dir * 1.25) + .05); });
      const mm = (arr, m) => { if (!arr.length) return; const geo = mergeGeometries(arr); const me = new THREE.Mesh(geo, m); me.castShadow = true; g.add(me); };
      mm(gRack, galvM); mm(gTire, tireM); mm(gChrome, chromeM); mm(gSeat, darkMetal); gCol.forEach((a, i) => mm(a, PM(bikeColors[i], .4, .5)));
      // 배수 트렌치 그레이팅 (남측 도로 가장자리, 200 폭)
      pbox(12.0, .02, .2, darkMetal, bxC, .005, bzC + 2.45, g, { cast: false }); for (let k = 0; k < 60; k++) pbox(.02, .025, .18, chromeM, bxC - 5.9 + k * .2, .012, bzC + 2.45, g, { cast: false });
      world.props.push({ kind: 'robj', k: 'east_bikes', t: 'mega15k', floor: 0, x: bxC, z: bzC, y: .9, r: 2.4, label: '자전거 바구니 살펴보기' });

      // ★ 한국 학교 상징: 야외 타일 수돗가 · 단체 음수대 (x: 58.0, z: -11.2, 길이 8.4m × 양면 수도꼭지 8구)
      const fxC = 58.0, fzC = -11.2;
      pbox(9.2, .10, 3.2, stoneM, fxC, .05, fzC, g, { cast: false });
      // 중앙 수돗가 타일 수조 & 중앙 수도 배관 벽
      pbox(8.0, .62, 1.35, PM(0x88a8a4, .55), fxC, .31, fzC, g);
      pbox(7.6, .18, 1.05, PM(0x3a5254, .35), fxC, .58, fzC, g);
      pbox(7.98, .58, .22, PM(0xa8c2be, .50), fxC, .90, fzC, g);
      pbox(8.2, .08, .32, stoneM, fxC, 1.22, fzC, g);
      for (let tx = -3.0; tx <= 3.0; tx += 1.5) {
        [-1, 1].forEach(side => {
          pcyl(.022, .022, .16, goldM, fxC + tx, .96, fzC + side * .18, g, { rx: Math.PI / 2 });
          pcyl(.018, .018, .08, chromeM, fxC + tx, 1.02, fzC + side * .16, g);
        });
      }
      pmesh(new THREE.PlaneGeometry(2.6, .28), new THREE.MeshBasicMaterial({ map: makeSign('야외 음수대 (수돗가) · 물을 아껴 씁시다', '#163832', '#e8fff8', 20) }), fxC, 1.395, fzC, g, { cast: false });
      pmesh(new THREE.PlaneGeometry(2.6, .28), new THREE.MeshBasicMaterial({ map: makeSign('야외 음수대 (수돗가) · 물을 아껴 씁시다', '#163832', '#e8fff8', 20) }), fxC, 1.395, fzC, g, { ry: Math.PI, cast: false });
      addCol(fxC - 4.1, fxC + 4.1, fzC - .75, fzC + .75);
      world.props.push({ kind: 'robj', k: 'east_fountain', t: 'mega15k', floor: 0, x: fxC, z: fzC + 1.25, y: .95, r: 2.2, label: '수돗가에서 세수하기' });
    }

    // ── (2) 체육부 전통 씨름장(원형 모래판 · 차양막) & 3단 철봉·평행봉 체력단련장 (x: 58.0, z: -21.5) ──
    {
      // 씨름장 리모델링 (참고 배치도 · 8.0 × 8.0m · 개방형 · 높이 약 4.0m): 석조 각기둥 8 · 사각 금속 지붕 · 남측 계단 출입 · 청색 바닥 매트 · 모래 원형 경기장 Ø5500 (모래층 300) · 관람석 목재 벤치 (3000×700) 동 · 서 · 용품 보관 선반 · 씨름 매트 · 샅바 걸이대 · 간이 탈의실 파티션
      const sxC = 55.5, szC = -21.5, sx0 = sxC - 4, sx1 = sxC + 4, sz0 = szC - 4, sz1 = szC + 4, colM = PM(0xb8b2a6, .8);
      pbox(8.2, .12, 8.2, stoneM, sxC, .06, szC, g, { cast: false }); pbox(7.2, .02, 7.2, PM(0x2e5a78, .7), sxC, .13, szC, g, { cast: false });
      [[-4, -4], [0, -4], [4, -4], [-4, 0], [4, 0], [-4, 4], [0, 4], [4, 4]].forEach(([a, b]) => { if (a === 0 && b === 4) return; pbox(.42, 3.4, .42, colM, sxC + a * .97, 1.82, szC + b * .97, g); addCol(sxC + a * .97 - .21, sxC + a * .97 + .21, szC + b * .97 - .21, szC + b * .97 + .21); });
      [[-1.9, 4], [1.9, 4]].forEach(([a, b]) => { pbox(.42, 3.4, .42, colM, sxC + a, 1.82, szC + b * .97, g); addCol(sxC + a - .21, sxC + a + .21, szC + b * .97 - .21, szC + b * .97 + .21); });
      pbox(8.6, .3, 8.6, colM, sxC, 3.65, szC, g); pmesh(new THREE.ConeGeometry(6.4, 1.6, 4), PM(0x3a3e42, .5, .5), sxC, 4.6, szC, g, { ry: Math.PI / 4 });
      // 낮은 난간벽 (출입 계단 쪽 제외)
      [[sx0 + .1, szC, .2, 7.4], [sx1 - .1, szC, .2, 7.4], [sxC, sz0 + .1, 7.4, .2]].forEach(([x, z, w, d]) => { pbox(w, .6, d, colM, x, .42, z, g); pbox(w + .04, .05, d + .04, darkMetal, x, 1.0, z, g, { cast: false }); addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2); });
      [[sx0 + 1.0, sxC - 1.6], [sxC + 1.6, sx1 - 1.0]].forEach(([a, b]) => { pbox(b - a, .6, .2, colM, (a + b) / 2, .42, sz1 - .1, g); addCol(a, b, sz1 - .2, sz1); });
      for (let k = 0; k < 3; k++) pbox(3.0, .12, .35, stoneM, sxC, .06 + k * .0, sz1 + .3 + k * .35, g, { cast: false });   // 남측 계단
      // 모래 원형 경기장 (Ø5500 · 테두리)
      pcyl(2.9, 2.95, .3, PM(0xe8e2d4, .6), sxC, .15, szC, g, { seg: 32 }); pcyl(2.75, 2.75, .32, sandPitM, sxC, .16, szC, g, { seg: 32 }); addCol(sxC - 2.9, sxC + 2.9, szC - 2.9, szC + 2.9, false, .32);
      pbox(.65, .04, .18, blueFabric, sxC - .45, .34, szC, g, { ry: .4 }); pbox(.65, .04, .18, redFabric, sxC + .45, .34, szC, g, { ry: -.5 });
      // 관람석 목재 벤치 (3000×700×800 · 등받이) 동 · 서
      [sx0 + .65, sx1 - .65].forEach((x, i) => { pbox(.45, .06, 3.0, woodLight, x, .45, szC - 1.0, g); pbox(.06, .4, 3.0, woodLight, x + (i ? .22 : -.22), .675, szC - 1.0, g); [-1.3, 1.3].forEach(d => pbox(.4, .42, .06, darkMetal, x, .21, szC - 1.0 + d, g, { cast: false })); addCol(x - .3, x + .3, szC - 2.5, szC + .5, false, .5); });
      // 용품 보관 선반 (북서) · 씨름 매트 적재 (북동) · 샅바 걸이대 · 간이 탈의실 파티션 (동남)
      steelShelf(g, sx0 + 1.3, sz0 + .45, 1.8, .45, 1.8, PM(0x8a3a28, .7));
      for (let k = 0; k < 4; k++) pbox(2.0, .05, 1.0, blueFabric, sx1 - 1.5, .18 + k * .05, sz0 + .75, g, { cast: false }); addCol(sx1 - 2.5, sx1 - .5, sz0 + .25, sz0 + 1.25, false, .4);
      { const x = sxC, z = sz0 + .5; [-.7, .7].forEach(d => pbox(.05, 1.5, .05, darkMetal, x + d, .75, z, g, { cast: false })); pbox(1.5, .04, .04, chromeM, x, 1.45, z, g, { cast: false }); [0xb02020, 0x2a4ea8, 0xd8b020, 0xb02020, 0x2a4ea8].forEach((c, k) => pbox(.12, .8, .02, PM(c, .8), x - .5 + k * .25, 1.05, z, g, { cast: false })); addCol(x - .75, x + .75, z - .15, z + .15); }
      [[sx1 - .55, sz1 - 1.6], [sx1 - .55, sz1 - 2.55]].forEach(([x, z]) => { pbox(.9, 2.0, .04, PM(0xa8a49a, .5, .3), x, 1.05, z - .45, g); pbox(.04, 2.0, .9, PM(0xa8a49a, .5, .3), x - .45, 1.05, z, g); addCol(x - .47, x + .45, z - .47, z + .45); });
      // 현판 (남측 보)
      pbox(1.6, .5, .08, woodDark, sxC, 3.255, sz1 + .12, g, { cast: false });
      pmesh(new THREE.PlaneGeometry(1.5, .42), new THREE.MeshBasicMaterial({ map: makeSign('씨름장', '#4a2e1a', '#f4e4c0', 34) }), sxC, 3.255, sz1 + .17, g, { cast: false });
      // 우측(x = 63.2): 고·중·저 3단 철봉(Pull-up Bars) & 평행봉(Parallel Bars)
      const bx0 = 62.2, bz0 = -21.5;
      [-3.0, -1.0, 1.0, 3.0].forEach(dz => pcyl(.045, .045, 2.4, chromeM, bx0, 1.2, bz0 + dz, g));
      pcyl(.028, .028, 2.0, chromeM, bx0, 2.32, bz0 - 2.0, g, { rx: Math.PI / 2 });
      pcyl(.028, .028, 2.0, chromeM, bx0, 1.98, bz0,       g, { rx: Math.PI / 2 });
      pcyl(.028, .028, 2.0, chromeM, bx0, 1.62, bz0 + 2.0, g, { rx: Math.PI / 2 });
      // 평행봉
      [-0.35, 0.35].forEach(ox => {
        [-1.4, 1.4].forEach(dz => pcyl(.035, .035, 1.35, darkMetal, bx0 + 2.2 + ox, .675, bz0 + dz, g));
        pcyl(.028, .028, 3.0, chromeM, bx0 + 2.2 + ox, 1.35, bz0, g, { rx: Math.PI / 2 });
      });
      world.props.push({ kind: 'robj', k: 'east_ssireum', t: 'mega15k', floor: 0, x: sxC, z: szC + 3.3, y: .4, r: 2.5, label: '씨름장 모래판 살펴보기' });
    }

    // ── (3) 서린고 역사관 · 개교기념관: 옛 건물은 v574 에서 철거 (새 건물은 histPlan.js · histBuild.js) — 조사 지점 1곳과 구관 동종(학교 종) 종각만 남는다 ──
    {
      world.props.push({ kind: 'robj', k: 'east_museum', t: 'mega15k', floor: 0, x: 85.5, z: -12.4, y: 1.1, r: 2.4, label: '방송부 30년 사진 살펴보기' });

      // ★ 역사관 앞마당(x: 74.5, z: -4.2): 구관 청동 학교 종(銅鍾) 종각 파빌리온
      const bxB = 66.0, bzB = -8.5;   // 동편 대로 서쪽 마당 (예전 72.0: 대로 2.4m 중 1.05m 를 기단이 막았다 · 그 전 74.8, −3.8 은 역사관 진입로 · 건물 모서리)
      pbox(2.8, .28, 2.8, stoneM, bxB, .14, bzB, g);
      [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].forEach(([px, pz]) => {
        pcyl(.11, .13, 2.8, woodDark, bxB + px, 1.54, bzB + pz, g);
      });
      pmesh(new THREE.ConeGeometry(2.35, .95, 4), darkMetal, bxB, 3.38, bzB, g, { ry: Math.PI / 4 });
      // 청동 학교 종 & 타종 당목
      pcyl(.32, .46, .78, goldM, bxB, 2.18, bzB, g, { seg: 16 });
      pcyl(.03, .03, .36, darkMetal, bxB, 2.745, bzB, g, { seg: 8 });   // 종고리 (지붕 보에 매단다)
      pbox(.12, .12, .95, woodLight, bxB - .93, 2.08, bzB, g, { ry: Math.PI / 2 }); [-.7, -1.08].forEach(d => pcyl(.01, .01, .8, darkMetal, bxB + d, 2.53, bzB, g, { cast: false, seg: 6 }));   // 당목은 종 밖에 줄로 매단다 (예전엔 종 속에 박혀 있었다)
      pmesh(new THREE.PlaneGeometry(1.8, .28), new THREE.MeshBasicMaterial({ map: makeSign('구관 학교 종 (1968~2008)', '#221a12', '#f6e4b8', 20) }), bxB - 1.18, 2.75, bzB, g, { ry: -Math.PI / 2, cast: false });
      addCol(bxB - 1.35, bxB + 1.35, bzB - 1.35, bzB + 1.35);
      world.props.push({ kind: 'robj', k: 'east_bell', t: 'mega15k', floor: 0, x: bxB - 1.65, z: bzB, y: 1.4, r: 2.2, label: '학교 종 쳐 보기' });
    }

    // ── (4) 90년대 공중전화 부스 2동 · 학우매점 야외 평상/파라솔 쉼터 & 학교 분리수거장 · 벽돌 소각장 (x: 84.0, z: +15.0) ──
    {
      // ① 학우매점 맞은편(x: 75.5, z: 10.5 ~ 19.5): 낡은 옥색 공중전화 부스 2동 & 야외 목재 평상·파라솔 테이블 2조
      [10.24, 11.84].forEach((pz, pi) => {
        const px = 74.6;
        pbox(1.05, .10, 1.05, stoneM, px, .05, pz, g);
        pbox(.96, .14, .96, mintBoothM, px, 2.28, pz, g);
        [[-.44, -.44], [.44, -.44], [-.44, .44], [.44, .44]].forEach(([cx0, cz0]) => {
          pbox(.06, 2.15, .06, mintBoothM, px + cx0, 1.12, pz + cz0, g);
        });
        pbox(.88, 2.1, .04, glassM, px, 1.12, pz - .44, g, { cast: false });
        pbox(.88, 2.1, .04, glassM, px, 1.12, pz + .44, g, { cast: false });
        pbox(.04, 2.1, .88, glassM, px + .44, 1.12, pz, g, { cast: false });   // 뒷벽 유리 (예전엔 가로세로가 뒤바뀌어 부스 한가운데를 가르며 전화기를 관통했다)
        // 부스 내부 은색 카드/동전 겸용 공중전화기 & 천장 조명
        pbox(.22, .42, .28, chromeM, px + .312, 1.32, pz, g);
        pbox(.65, .04, .65, lampEm, px, 2.18, pz, g, { cast: false });
        if (pi === 0) {
          pmesh(new THREE.PlaneGeometry(1.9, .26), new THREE.MeshBasicMaterial({ map: makeSign('공중전화 · PUBLIC PHONE', '#144842', '#e8fff8', 20) }), px - .49, 2.28, pz + .8, g, { ry: -Math.PI / 2, cast: false });
        }
        addCol(px - .52, px + .52, pz - .52, pz + .52);
      });
      world.props.push({ kind: 'robj', k: 'east_payphone', t: 'mega15k', floor: 0, x: 73.6, z: 11.0, y: 1.3, r: 2.2, label: '매점 옆 공중전화 살펴보기' });

      // 학우매점 야외 목재 평상 2기 & 파라솔 원형 테이블 2기 (x: 76.8, z: 15.5, 19.5)
      [15.2, 19.2].forEach((pz, idx) => {
        const px = 76.8;
        // 한국 매점 앞 특유의 넓은 나무 평상(Pyeongsang) & 파라솔
        pbox(2.4, .42, 1.8, woodLight, px, .21, pz, g);
        pcyl(.05, .05, 2.35, chromeM, px, 1.2, pz, g);
        pmesh(new THREE.ConeGeometry(1.75, .58, 8), idx === 0 ? redFabric : blueTarpM, px, 2.42, pz, g);
        addCol(px - 1.2, px + 1.2, pz - .9, pz + .9, false, .42);
      });

      // ② 분리수거장 · 소각시설 리모델링 (참고 배치도 · 16.0 × 11.0m · 높이 약 4.0m): 서쪽(도로) 개방 분리수거장 (철골 기둥 · 금속 지붕 · 대형 컨테이너 · 철제 케이지) / 남측 저장 · 작업공간 · 관리실 / 동남 소각장 (소각로 · 집진 장치 · 배출 굴뚝 Ø600 × 8000)
      const rx0 = 78.5, rx1 = 94.5, rz0 = 10.0, rz1 = 21.0, rzM = 16.0, roofH = 4.0, galv = PM(0x8a9094, .45, .6);
      pbox(rx1 - rx0, .12, rz1 - rz0, stoneM, (rx0 + rx1) / 2, .06, (rz0 + rz1) / 2, g, { cast: false });
      // 분리수거장 (북측 6m): 동벽 · 북벽 시멘트 담장 + 서쪽 개방 기둥 + 금속 지붕 + 현판
      pbox(rx1 - rx0, 2.4, .22, stoneM, (rx0 + rx1) / 2, 1.2, rz0 + .11, g); addCol(rx0, rx1, rz0, rz0 + .22);
      [rx0 + .15, rx0 + 5.4, rx0 + 10.7].forEach(x => { pbox(.2, roofH, .2, galv, x, roofH / 2, rzM - .1, g); addCol(x - .1, x + .1, rzM - .2, rzM); });
      pbox(rx1 - rx0 + .4, .14, rzM - rz0 + .4, darkMetal, (rx0 + rx1) / 2, roofH + .07, (rz0 + rzM) / 2, g, { rx: -.03 });
      pbox(4.8, .6, .1, PM(0x3a4038, .5, .3), rx0 + 4.0, roofH - .4, rzM + .06, g, { cast: false });
      pmesh(new THREE.PlaneGeometry(4.6, .5), new THREE.MeshBasicMaterial({ map: makeSign('분리수거장 · 소각시설', '#2a2e28', '#f0ecd8', 26) }), rx0 + 4.0, roofH - .4, rzM + .12, g, { cast: false });
      const binC = [0x2e6a3a, 0x2a4e8a, 0xc8a020, 0x6a6e72];
      for (let k = 0; k < 9; k++) { const x = rx0 + 1.0 + k * 1.45, c = binC[k % 4]; pbox(1.37, 1.1, .77, PM(c, .6, .1), x, .65, rz0 + .7, g); pbox(1.4, .08, .8, PM(c, .5, .1), x, 1.24, rz0 + .7, g, { rx: -.15 }); [-.55, .55].forEach(d => pcyl(.06, .06, .08, PM(0x1a1a1a, .8), x + d, .06, rz0 + .7, g, { rx: Math.PI / 2 })); }
      addCol(rx0 + .3, rx0 + 13.6, rz0 + .25, rz0 + 1.12);
      pmesh(new THREE.PlaneGeometry(3.2, .3), new THREE.MeshBasicMaterial({ map: makeSign('① 일반 · ② 플라스틱 · ③ 캔 · 고철 · ④ 폐지', '#1c2826', '#d8f0e4', 18) }), rx0 + 6.0, 2.0, rz0 + .24, g, { cast: false });
      const cage = (x, z) => { const cg = []; [[-.6, -.5], [.6, -.5], [-.6, .5], [.6, .5]].forEach(([a, b]) => pbox(.04, 1.2, .04, chromeM, x + a, .6, z + b, g, { cast: false })); [.1, 1.2].forEach(y => pbox(1.2, .03, 1.0, chromeM, x, y, z, g, { cast: false }));
        for (let k = -5; k <= 5; k++) { pbox(.01, 1.1, .01, chromeM, x + k * .12, .65, z - .5, g, { cast: false }); pbox(.01, 1.1, .01, chromeM, x + k * .12, .65, z + .5, g, { cast: false }); } pbox(1.0, .8, .8, PM(0xe8e4dc, .9), x, .55, z, g); addCol(x - .6, x + .6, z - .5, z + .5); };
      [rx0 + 12.0, rx0 + 13.4].forEach(x => cage(x, rz0 + 2.4)); cage(rx0 + 14.9, rz0 + 3.9);
      // 남측 실: 저장/작업공간 (서) · 관리실 (가운데, 창) · 소각장 (동, 북쪽 분리수거장 쪽 출입)
      const xs1 = rx0 + 4.6, xs2 = rx0 + 8.2;
      iwall(g, rx0, rzM, rx1, rzM, [[rx0 + 12.0, rx0 + 13.6]], stoneM); iwall(g, rx0, rz1, rx1, rz1, [], stoneM); iwall(g, rx1, rz0, rx1, rz1, [], stoneM);
      iwall(g, rx0, rzM, rx0, rz1, [[rzM + 1.4, rzM + 2.6]], stoneM); iwall(g, xs1, rzM, xs1, rz1, [], stoneM); iwall(g, xs2, rzM, xs2, rz1, [], stoneM);
      iwall(g, xs1, rzM, xs2, rzM, [[xs1 + 1.2, xs1 + 2.2]], stoneM);   // 관리실 문 (북측 분리수거장에서)
      pbox(rx1 - rx0, .14, rz1 - rzM, darkMetal, (rx0 + rx1) / 2, roofH + .07, (rzM + rz1) / 2, g);
      pmesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshStandardMaterial({ color: 0x9ab8c8, roughness: .1, metalness: .3, transparent: true, opacity: .5 }), (xs1 + xs2) / 2, 1.6, rz1 + .09, g, { cast: false });
      // 저장/작업공간: 선반 랙 · 작업 테이블 · 드럼통 (200L) · 바퀴 수레 · 마대
      steelShelf(g, rx0 + .4, rz1 - 1.6, .45, 1.8, 1.8, PM(0xc8a020, .6)); deskT(g, rx0 + 2.5, rz1 - .6, 1.8, .75, .85, chromeM, chromeM);
      [[rx0 + 4.0, rzM + .6], [rx0 + 4.0, rzM + 1.3]].forEach(([x, z]) => pcyl(.29, .29, .88, PM(0x1e4a9a, .45, .4), x, .44, z, g)); addCol(rx0 + 3.65, rx0 + 4.35, rzM + .25, rzM + 1.65);
      // 관리실: 사무 책상 · PC · 캐비닛 · 벽시계 자리
      deskT(g, (xs1 + xs2) / 2, rz1 - .8, 1.6, .8); monitor(g, (xs1 + xs2) / 2 - .3, .74, rz1 - .9, 0); addChair(g, (xs1 + xs2) / 2, rz1 - 1.6, 0, blueFabric); pbox(.9, 1.8, .45, PM(0x8a8e90, .5, .4), xs2 - .5, .9, rzM + .4, g); addCol(xs2 - .95, xs2 - .05, rzM + .17, rzM + .63);
      // 소각장: 소각로 (2500×4500×3200 · 투입구 잔불) · 집진 장치 · 배출 굴뚝 (Ø600 × 8000) · 안전보관함
      const ixC = rx1 - 2.6, izC = (rzM + rz1) / 2;
      pbox(2.5, 2.9, 2.6, PM(0x6a6e70, .55, .55), ixC, 1.45, izC, g); pbox(2.6, .3, 2.7, PM(0x4a4e50, .5, .6), ixC, 3.05, izC, g);
      pbox(.08, .9, .9, PM(0xb02020, .5, .4), ixC - 1.29, 1.0, izC, g); pmesh(new THREE.PlaneGeometry(.6, .6), emberEm, ixC - 1.34, 1.0, izC, g, { ry: -Math.PI / 2, cast: false });
      addCol(ixC - 1.3, ixC + 1.3, izC - 1.35, izC + 1.35);
      pbox(1.0, 2.6, 1.2, PM(0x8a9094, .5, .6), ixC - 3.3, 1.3, izC + 1.4, g); pcyl(.35, .1, .6, PM(0x8a9094, .5, .6), ixC - 3.3, .3, izC + 1.4, g); addCol(ixC - 3.8, ixC - 2.8, izC + .8, izC + 2.0);
      pcyl(.3, .3, 8.0, chromeM, ixC + .6, 4.0, izC - .6, g); pcyl(.36, .36, .3, darkMetal, ixC + .6, 8.0, izC - .6, g);
      pcyl(.2, .2, 2.6, chromeM, ixC - 1.9, 3.3, izC + .2, g, { rz: Math.PI / 2 });
      pbox(.7, 1.0, .3, PM(0xb02020, .5, .3), rx1 - .3, .5, rzM + .5, g); addCol(rx1 - .45, rx1, rzM + .35, rzM + .65);
      world.props.push({ kind: 'robj', k: 'east_incinerator', t: 'mega15k', floor: 0, x: ixC - 1.9, z: izC, y: 1.0, r: 2.3, label: '소각로 투입구 열어 보기' });
    }

    // ── (5) 동편 중앙 교차로(x: 74.8, z: 3.2): 서린 백주년 학술 시계탑 & 동편 대로 가로등 17기 ──
    {
      const cx = 67.3, cz = -1.6;   // 67.0 이면 기단이 농구장 진입로 끝에 20cm · 옛 자리(74.8, 3.2)는 재배치된 야구장 1루 덕아웃과 겹쳤다 → 동편 대로 서쪽 농구장 북동 모서리 앞
      pbox(2.4, .42, 2.4, stoneM, cx, .21, cz, g);
      pbox(1.12, 4.5, 1.12, brickM, cx, 2.65, cz, g);
      pbox(1.42, .30, 1.42, stoneM, cx, 5.05, cz, g);
      pbox(.92, .82, .92, darkMetal, cx, 5.60, cz, g);
      [[-0.566, 0, -Math.PI / 2], [0.566, 0, Math.PI / 2], [0, -0.566, Math.PI], [0, 0.566, 0]].forEach(([ox, oz, ry]) => {
        pmesh(new THREE.CircleGeometry(.40, 18), lampEm, cx + ox, 4.25, cz + oz, g, { ry, cast: false });
      });
      pmesh(new THREE.SphereGeometry(.38, 16, 12), goldM, cx, 6.32, cz, g);
      pmesh(new THREE.PlaneGeometry(2.1, .34), new THREE.MeshBasicMaterial({ map: makeSign('개교 40주년 기념 시계탑 · 동편 광장', '#18242c', '#f4e8c8', 20) }), cx + .58, 2.05, cz, g, { ry: Math.PI / 2, cast: false });
      addCol(cx - 1.2, cx + 1.2, cz - 1.2, cz + 1.2);

      // 동편 대로 가로등은 streetPlan.js 에서 한꺼번에 세운다 (예전 17기는 본관 벽 속 · 길 양쪽에 겹쳐 있었다)
    }
  }

  /* =========================================================================
     ⑤-A [종합 스포츠 섹션 1] 야외 하드코트 테니스장 & 양궁 전용 훈련장 — 서중북 (x: -88, z: -14)
     ========================================================================= */
  {
    // 테니스 · 양궁 훈련장 리모델링 (참고 평면도 · 배치도 · 20.0 × 16.0m): 서측 축소형 테니스 코트 (적색 외곽 + 녹색 코트 · 네트 6100×914) · 동측 양궁 연습 레인 3 (표적 백스탑 1220 · 안전 방호 네트 4000 · 사수선) · 사수선 캐노피 · 관람석 벤치 · 코치 구역 · 장비 보관소 (3000×2000×2400) · 화살 거치대 · 조명 폴 · 외곽 펜스 3000 · 남측 출입구
    const cx = -88, cz = -16, x0 = cx - 10, x1 = cx + 10, z0 = cz - 8, z1 = cz + 8;
    const g = new THREE.Group(); g.name = 'chunk_tennis'; g.userData.dynamic = true; OUT.add(g);
    pbox(20, .04, 16, PM(0x6a6e64, .85), cx, .02, cz, g, { cast: false });
    // 테니스 코트 (서측 8.6 × 13.5)
    const tx = x0 + 4.6, tz = cz - .5;
    pbox(8.6, .05, 13.0, PM(0x9a3a2c, .8), tx, .03, tz, g, { cast: false }); pbox(5.6, .055, 10.4, PM(0x2a6a44, .75), tx, .035, tz, g, { cast: false });
    [[5.6, .06, 0, -5.2], [5.6, .06, 0, 5.2], [5.6, .06, 0, -2.6], [5.6, .06, 0, 2.6]].forEach(([w, d, a, b]) => pbox(w, .06, d, whiteWall, tx + a, .04, tz + b, g, { cast: false }));
    [-2.8, 2.8, 0].forEach(a => pbox(.06, .06, a ? 10.4 : 5.2, whiteWall, tx + a, .04, tz, g, { cast: false }));
    [-3.05, 3.05].forEach(a => pcyl(.04, .04, 1.07, darkMetal, tx + a, .535, tz, g)); pbox(6.1, .85, .02, PM(0x1a1c1e, .9), tx, .5, tz, g, { cast: false }); pbox(6.1, .05, .04, whiteWall, tx, .92, tz, g, { cast: false }); addCol(tx - 3.1, tx + 3.1, tz - .08, tz + .08);
    // 양궁 레인 (동측): 표적 백스탑 3 (북) · 방호 네트 (높이 4m) · 사수선 · 레인 구분선
    const ax = x1 - 5.3; pbox(9.6, .05, 15.4, PM(0x5a7a6a, .85), ax, .028, cz, g, { cast: false });
    [-3.0, 0, 3.0].forEach(d => { const x = ax + d, z = z0 + 1.2; pbox(1.22, 1.22, .3, PM(0xe8e2d0, .8), x, 1.0, z, g); [[.55, 0xf0f0f0], [.45, 0x1a1a1a], [.35, 0x2a6ac8], [.24, 0xd82820], [.12, 0xf0d020]].forEach(([r, c], k) => pmesh(new THREE.CircleGeometry(r, 24), PM(c, .6), x, 1.0, z + .16 + k * .002, g, { cast: false }));
      [-.5, .5].forEach(s => pbox(.06, 1.6, .06, woodDark, x + s, .8, z - .25, g, { rx: .15, cast: false })); addCol(x - .65, x + .65, z - .4, z + .2); pbox(.04, .02, 9.0, whiteWall, x + 1.5, .06, cz - .4, g, { cast: false }); });
    pbox(9.6, 4.0, .02, fenceMesh, ax, 2.0, z0 + .25, g, { cast: false });
    pbox(9.0, .03, .12, PM(0xc82828, .6), ax, .06, z1 - 5.0, g, { cast: false }); pmesh(new THREE.PlaneGeometry(1.6, .3), new THREE.MeshBasicMaterial({ map: makeSign('사수선 (70m 축소연습)', '#5a1414', '#ffffff', 18) }), ax, .07, z1 - 4.7, g, { rx: -Math.PI / 2, cast: false });
    // 사수선 캐노피 (반투명 지붕) + 벤치 · 화살 거치대
    { const cz2 = z1 - 3.6; [[-3.8, -1.3], [3.8, -1.3], [-3.8, 1.3], [3.8, 1.3]].forEach(([a, b]) => pcyl(.05, .05, 2.6, PM(0x8a9094, .45, .6), ax + a, 1.3, cz2 + b, g)); pbox(8.0, .06, 3.0, new THREE.MeshStandardMaterial({ color: 0x8ab8d8, roughness: .2, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }), ax, 2.62, cz2, g, { cast: false });
      benchS(g, ax - 2.4, cz2 + .6); benchS(g, ax + .4, cz2 + .6); pbox(1.0, 1.2, .5, woodDark, ax + 3.2, .6, cz2 + .8, g); for (let k = 0; k < 8; k++) pcyl(.006, .006, .9, chromeM, ax + 2.8 + k * .11, 1.0, cz2 + .8, g); addCol(ax + 2.7, ax + 3.7, cz2 + .55, cz2 + 1.05); }
    // 관람석 벤치 (테니스 남측) · 코치 구역 · 장비 보관소 (동남)
    benchS(g, tx - 2.0, z1 - .6); benchS(g, tx + .4, z1 - .6);
    shed(g, x1 - 1.8, z1 - 1.3, 3.0, 2.0, '장비 보관소');
    pmesh(new THREE.PlaneGeometry(1.4, .4), new THREE.MeshBasicMaterial({ map: makeSign('코치 구역', '#1c2a24', '#e8f0e8', 20) }), cx + 1.6, 1.6, z1 - .045, g, { ry: Math.PI, cast: false });
    // 외곽 펜스 (3.0m) · 남측 출입구 · 학교명 현판 · 조명 폴
    fenceLine(g, x0, z0, x1, z0, 4.0); fenceLine(g, x0, z0, x0, z1, 3.0); fenceLine(g, x1, z0, x1, z1, 3.0); fenceLine(g, x0, z1, x1, z1, 3.0, [[cx - .2, cx + 1.4]]);
    pbox(2.4, .5, .08, PM(0x1e2e5a, .5, .3), cx - 1.8, 1.4, z1 + .08, g, { cast: false }); pmesh(new THREE.PlaneGeometry(2.3, .45), new THREE.MeshBasicMaterial({ map: makeSign('서린고등학교 테니스 · 양궁장', '#1e2e5a', '#ffffff', 20) }), cx - 1.8, 1.4, z1 + .13, g, { cast: false });
    [[x0 + .3, z0 + .3], [x0 + .3, z1 - .3], [x1 - .3, z0 + .3], [cx, z0 + .3]].forEach(([x, z]) => lightPole(g, x, z));
    chunks.push({ id: 'chunk_tennis', g, x: cx, z: cz });
  }

  /* =========================================================================
     ⑤-B [종합 스포츠 섹션 2] 서린고 야구 스타디움 (내야 다이아몬드 · 양측 덕아웃 · 전광판) — 서중남 (x: -88, z: 17)
     ========================================================================= */
  {
    const cx = -88, cz = 14;
    const g = new THREE.Group(); g.name = 'chunk_sports'; g.userData.dynamic = true; OUT.add(g);
    pbox(24, .04, 26, PM(0x265838, .85), cx, .02, cz, g, { cast: false });
    const dirtM = PM(0x8a6848, .92);
    pmesh(new THREE.PlaneGeometry(11.5, 11.5), dirtM, cx, .035, cz + 2.0, g, { rx: -Math.PI / 2, rz: Math.PI / 4, cast: false });
    pcyl(1.3, 1.6, .18, dirtM, cx, .09, cz + 2.0, g, { seg: 16 });
    pbox(.45, .04, .22, whiteWall, cx, .19, cz + 2.0, g, { cast: false });
    [[0, 7.3], [5.3, 2.0], [0, -3.3], [-5.3, 2.0]].forEach(([bx0, bz0]) => pbox(.42, .05, .42, whiteWall, cx + bx0, .045, cz + bz0, g, { cast: false }));
    [[-9.2, Math.PI / 2], [9.2, -Math.PI / 2]].forEach(([dx, ry], di) => {
      const dg = new THREE.Group(); dg.position.set(cx + dx, 0, cz + 2.5); dg.rotation.y = ry; g.add(dg);
      pbox(8.38, .12, 2.78, PM(0x285a3a, .85), 0, .06, 0, dg, { cast: false });   // 바닥 끝은 벽 바깥 면보다 1cm 안
      pbox(8.4, 2.6, .24, stoneM, 0, 1.3, -1.28, dg);
      [-4.08, 4.08].forEach(sx => pbox(.24, 2.6, 2.8, stoneM, sx, 1.3, 0, dg));
      pbox(8.8, .26, 3.2, stoneM, 0, 2.72, .1, dg);
      pbox(8.2, .85, .08, darkMetal, 0, .425, 1.25, dg);
      pbox(7.2, .45, .45, woodLight, 0, .225, -.75, dg);
      pbox(7.18, .45, .08, woodDark, 0, .62, -.95, dg);
      pmesh(new THREE.PlaneGeometry(3.2, .38), new THREE.MeshBasicMaterial({ map: makeSign(di === 0 ? 'HOME DUGOUT · 서린고 야구부' : 'GUEST DUGOUT · 방문팀 덕아웃', '#162836', '#f0ead6', 22) }), 0, 2.72, 1.72, dg, { cast: false });
      addCol(cx + dx - 1.5, cx + dx + 1.5, cz - 1.8, cz + 6.8);
    });
    pbox(.85, .58, .55, PM(0x2468b8, .4), cx + 6.8, .29, cz + 7.8, g);
    [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]].forEach(([lx, lz]) => {
      pcyl(.12, .16, 7.5, chromeM, cx + lx, 3.75, cz + lz, g);
      pbox(1.4, .45, .35, lampEm, cx + lx, 7.6, cz + lz, g, { cast: false });
      const spS = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTex('255,245,215'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .65 }));
      spS.scale.setScalar(8.5); spS.position.set(cx + lx, 7.2, cz + lz); g.add(spS);
    });
    const coolerLidPiv = new THREE.Group(); coolerLidPiv.userData.dynamic = true; coolerLidPiv.position.set(cx + 6.8, .58, cz + 8.06); g.add(coolerLidPiv);
    pbox(.87, .07, .57, whiteWall, 0, .035, -.28, coolerLidPiv);
    world.props.push({ kind: 'robj', k: 'sports_cooler', t: 'mega15k', floor: 0, x: cx + 6.8, z: cz + 6.8, y: .6, r: 2.2, label: '야구부 덕아웃 아이스박스 열기', anim: { type: 'lid', lidPiv: coolerLidPiv, openAngle: 1.45, t: 0, active: false } });
    // 야구 스타디움 리모델링 (참고 평면도 · 배치도 · 24.0 × 26.0m): 외곽 펜스 (높이 4m) · 남측 관람 출입구 · 백스톱 스크린 (8000×6000) · 북서 관람석 스탠드 (6000×4500 · 3단 · 지붕) · 북동 수동식 스코어보드 (4000×2000) · 북측 볼펜/장비 보관 창고 (3000×2000×2200) · 그라운드 정비 카트 · 학교명 현판
    { const x0 = cx - 12, x1 = cx + 12, z0 = cz - 13, z1 = cz + 13;
      fenceLine(g, x0, z0, x1, z0, 4.0); fenceLine(g, x0, z0, x0, z1, 4.0); fenceLine(g, x1, z0, x1, z1, 4.0); fenceLine(g, x0, z1, x1, z1, 4.0, [[cx - 6.2, cx - 4.2]]);
      pbox(8.0, 6.0, .03, fenceMesh, cx, 3.0, cz + 10.1, g, { cast: false }); addCol(cx - 4, cx + 4, cz + 10.02, cz + 10.18); [-4, -1.3, 1.3, 4].forEach(d => pcyl(.07, .07, 6.0, PM(0x8a9094, .45, .6), cx + d, 3.0, cz + 10.1, g));
      // 관람석 스탠드 (북서): 3단 알루미늄 벤치 + 계단 받침 + 지붕
      { const sx = x0 + 3.6, sz = z0 + 3.0; for (let r = 0; r < 3; r++) { pbox(6.0, .45 * (r + 1), 1.0, PM(0x8a8e90, .5, .4), sx, .225 * (r + 1), sz + 1.0 - r * 1.0, g); pbox(6.0, .05, .35, chromeM, sx, .45 * (r + 1) + .03, sz + 1.25 - r * 1.0, g, { cast: false }); }
        [-2.9, 2.9].forEach(d => [-1.6, 1.7].forEach(e => pcyl(.06, .06, 2.6, PM(0x8a9094, .45, .6), sx + d, 1.3 + (e < 0 ? .4 : 0), sz + e, g))); pbox(6.4, .08, 4.0, PM(0x6a7076, .5, .5), sx, 2.75, sz, g, { rx: .08 });
        addCol(sx - 3.0, sx + 3.0, sz - 1.5, sz + 1.5, false, 1.35); }
      // 스코어보드 (북동): TEAM 1~9 R · B · S · O
      { const bx = x1 - 4.0, bz = z0 + .6; [-1.6, 1.6].forEach(d => pcyl(.08, .08, 2.6, darkMetal, bx + d, 1.3, bz, g)); pbox(4.0, 2.0, .15, PM(0x1e4a32, .6), bx, 3.4, bz, g);
        pmesh(new THREE.PlaneGeometry(3.8, 1.8), new THREE.MeshBasicMaterial({ map: makeSign('TEAM  1 2 3 4 5 6 7 8 9  R  ·  B ●● S ●● O ●●', '#1e4a32', '#f0f0e0', 20) }), bx, 3.4, bz + .08, g, { cast: false }); addCol(bx - 1.7, bx + 1.7, bz - .1, bz + .1); }
      shed(g, cx - 1.0, z0 + 2.2, 3.0, 2.0, '볼펜 · 장비 보관소');
      // 그라운드 정비 카트 (롤러) · 남측 현판 벽
      { const rx = cx + 2.4, rz = z0 + 2.0; pcyl(.4, .4, 1.0, PM(0x2a6a3a, .5, .4), rx, .4, rz, g, { rz: Math.PI / 2 }); pbox(.8, .5, .6, PM(0x2a6a3a, .5, .4), rx, .9, rz + .6, g); addCol(rx - .55, rx + .55, rz - .45, rz + .95); }
      pbox(3.2, 1.6, .4, stoneM, cx - 9.0, .8, z1 + .4, g); addCol(cx - 10.6, cx - 7.4, z1 + .2, z1 + .6);
      pmesh(new THREE.PlaneGeometry(3.0, 1.1), new THREE.MeshBasicMaterial({ map: makeSign('서린고등학교 야구 스타디움', '#6a6a60', '#1a1a1a', 26) }), cx - 9.0, .9, z1 + .61, g, { cast: false }); }
    chunks.push({ id: 'chunk_sports', g, x: cx, z: cz });
  }

  /* =========================================================================
     ⑥ [학생문화 섹션] 학생회관 · 동아리연합회관 (소극장 · 합주실 · 라운지) — 서남 (x: -88, z: 50)
     ========================================================================= */
  // 옛 건물(chunk_union)은 v555 에서 철거 — 새 건물은 unionPlan.js · unionBuild.js. 여기는 조사 지점 2곳만 등록하고 자리는 facilityRebuild.js 가 새 방으로 옮긴다
  world.props.push({ kind: 'robj', k: 'union_locker', t: 'mega15k', floor: 0, x: -97.6, z: 39.1, y: 1.1, r: 2.2, label: '동아리연합회 보관함 열어 보기' },
    { kind: 'robj', k: 'union_console', t: 'mega15k', floor: 0, x: -87.4, z: 37.2, y: 1.0, r: 2.2, label: '소극장 음향 · 조명 콘솔 켜 보기' });

  /* =========================================================================
     ⑦ [주차·교통 섹션] 서남 제2대형주차장 (스쿨버스 · 체육부 구단버스 전용 주차장 & 승강장, x: -96 ~ -54, z: 61 ~ 69)
     ========================================================================= */
  {
    const g = new THREE.Group(); g.name = 'chunk_parking2'; g.userData.dynamic = true; OUT.add(g);
    // 제2주차장 리모델링 (참고 단독 설계안 · 44.0 × 7.7m 노천 아스팔트): 북측 한 열 평행주차 6면 (5500×2500) + 여유 구획 (7000×2500) · 단방향 통행로 5.2m (서측 진입 → 동측 출차) · 진입 차단기 · 차량 스토퍼 · 조명등주 (H4000) · 주차 표지판 (600×900)
    const px0 = -98.0, px1 = -54.0, pz0 = 61.45, pz1 = 69.15, pzR = pz0 + 2.5;
    pbox(px1 - px0, .02, pz1 - pz0, PM(0x2e3034, .9), (px0 + px1) / 2, .01, (pz0 + pz1) / 2, g, { cast: false });
    pbox(px1 - px0, .025, .1, whiteWall, (px0 + px1) / 2, .016, pzR, g, { cast: false });
    for (let k = 0; k <= 6; k++) { const x = px0 + 1.5 + k * 5.5; pbox(.1, .025, 2.5, whiteWall, x, .016, pz0 + 1.25, g, { cast: false }); }
    pmesh(new THREE.PlaneGeometry(2.4, .5), new THREE.MeshBasicMaterial({ map: makeSign('보조 주차구역', '#2e3034', '#e8e8e0', 22) }), px1 - 4.75, .02, pz0 + 1.25, g, { rx: -Math.PI / 2, cast: false });
    [px0 + 10, px0 + 22, px0 + 34].forEach(x => { pbox(2.6, .02, .14, PM(0xe8d8a0, .6), x, .02, pzR + 2.8, g, { cast: false }); pmesh(new THREE.ConeGeometry(.3, .6, 3), PM(0xe8d8a0, .6), x + 1.5, .03, pzR + 2.8, g, { rx: -Math.PI / 2, rz: -Math.PI / 2, cast: false }); });
    // 주차 차량 5대 (2008년식 세단 · 해치백)
    const carC = [0xd8dce0, 0x2a4a5a, 0xf0ece0, 0x9aa4ac, 0x50565c];
    for (let k = 0; k < 6; k++) { if (k === 3) continue; const x = px0 + 4.25 + k * 5.5, z = pz0 + 1.25, cM = PM(carC[k % 5], .35, .55);
      pbox(4.3, .7, 1.75, cM, x, .55, z, g); pbox(2.3, .55, 1.6, cM, x - .2, 1.15, z, g); pbox(2.2, .45, 1.62, new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: .1, metalness: .4 }), x - .2, 1.15, z, g, { cast: false });
      [[-1.4, -.8], [1.4, -.8], [-1.4, .8], [1.4, .8]].forEach(([a, b]) => pcyl(.32, .32, .22, PM(0x1a1a1a, .8), x + a, .32, z + b, g, { rx: Math.PI / 2 })); addCol(x - 2.15, x + 2.15, z - .9, z + .9); }
    // 차량 스토퍼 (1800×150×120) · 진입 차단기 (서측) · 조명등주 · 주차 표지판
    for (let k = 0; k < 6; k++) pbox(1.8, .12, .15, PM(0xd8b020, .6), px0 + 4.25 + k * 5.5, .06, pz0 + .25, g, { cast: false });
    { const bx = px0 + 1.0, bz = pzR + .6; pbox(.35, 1.1, .35, PM(0xd8b020, .5, .3), bx, .55, bz, g); addCol(bx - .2, bx + .2, bz - .2, bz + .2); const arm = new THREE.Group(); arm.position.set(bx, 1.0, bz); arm.rotation.z = 1.2; g.add(arm);
      for (let k = 0; k < 8; k++) pbox(.5, .08, .06, k % 2 ? PM(0xd82020, .6) : whiteWall, .25 + k * .5, 0, 0, arm, { cast: false }); }
    [px0 + 8, px0 + 22, px0 + 36].forEach(x => { pcyl(.06, .08, 4.0, PM(0x8a9094, .45, .6), x, 2.0, pz0 + .1, g); pbox(.5, .15, .3, lampEm, x, 4.0, pz0 + .35, g, { cast: false }); });
    pcyl(.04, .04, 2.2, darkMetal, px0 + .4, 1.1, pz1 - .4, g); pbox(.6, .9, .04, PM(0x1e4a9a, .5, .3), px0 + .4, 2.2, pz1 - .4, g);
    pmesh(new THREE.PlaneGeometry(.56, .86), new THREE.MeshBasicMaterial({ map: makeSign('P 제2주차장 · 서측 진입 → 동측 출차', '#1e4a9a', '#ffffff', 20) }), px0 + .4, 2.2, pz1 - .37, g, { cast: false });
  }

  // 옛 정문 유리문 4곳은 모두 철거: 새 건물의 현관문은 dormBuild.js(buildPlan)가 단다

  // ── Google Flow & Meta AI 극사실적 시트지 기반 16종 .glb 3D 모델 (네트워크 캐시 디듀플리케이션 + 거리 기반 AnimationMixer 컬링 적용!) ──
  {
    const loader = new GLTFLoader();
    const glbCache = (window.__glbCache ||= new Map());
    const mixers = [];
    window.__campusAnimMixers = mixers;

    const loadCachedGlb = url => {
      const fullUrl = url + '?v=139';
      let p = glbCache.get(fullUrl);
      if (!p) {
        p = new Promise(resolve => {
          loader.load(fullUrl, gltf => resolve(gltf), undefined, () => resolve(null));
        });
        glbCache.set(fullUrl, p);
      }
      return p;
    };

    // 순수 3D Blender 멀티-PBR 다각형 모델용 고해상도 절차적 PBR 재질 텍스처(나뭇결·가죽결·금속헤어라인·석재·벽돌·패브릭 직조 + 범프맵) 및 Box-Projection UV 생성기!
    const pbrMatCache = new Map();
    const getBlenderPbrMaterial = origMat => {
      if (!origMat || origMat.map) return origMat;
      const key = origMat.name || origMat.uuid;
      if (pbrMatCache.has(key)) return pbrMatCache.get(key);
      const nm = origMat.name || '';
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const baseHex = origMat.color ? '#' + origMat.color.getHexString() : '#555555';
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
      let seed = 1337; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      if (/Walnut|Oak|Wood/i.test(nm)) {
        // 리얼 원목 나뭇결 섬유 & 옹이 패턴
        for (let y = 0; y < 256; y += 2) {
          ctx.fillStyle = y % 4 === 0 ? 'rgba(18,10,4,0.22)' : 'rgba(255,220,180,0.07)';
          ctx.fillRect(0, y, 256, 1 + (rnd() * 2 | 0));
        }
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = rnd() < .5 ? 'rgba(12,6,2,0.25)' : 'rgba(210,165,110,0.10)';
          ctx.fillRect(rnd() * 256, rnd() * 256, 24 + rnd() * 64, 1.5);
        }
      } else if (/Leather/i.test(nm)) {
        // 빈티지 가죽 엠보싱 주름 & 그레인
        for (let i = 0; i < 900; i++) {
          const x = rnd() * 256, y = rnd() * 256;
          ctx.fillStyle = i % 2 ? 'rgba(10,5,2,0.24)' : 'rgba(255,215,180,0.08)';
          ctx.fillRect(x, y, 3, 3);
        }
      } else if (/Plaid|Fabric|Mattress/i.test(nm)) {
        // 패브릭 직조 위빙 & 체크무늬 패턴
        if (/Plaid/i.test(nm)) {
          ctx.fillStyle = 'rgba(185,45,38,0.28)';
          for (let k = 0; k < 256; k += 32) { ctx.fillRect(k, 0, 10, 256); ctx.fillRect(0, k, 256, 10); }
          ctx.fillStyle = 'rgba(240,215,140,0.22)';
          for (let k = 14; k < 256; k += 32) { ctx.fillRect(k, 0, 3, 256); ctx.fillRect(0, k, 256, 3); }
        }
        for (let y = 0; y < 256; y += 3) for (let x = 0; x < 256; x += 3) {
          ctx.fillStyle = ((x + y) % 6 === 0) ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.06)';
          ctx.fillRect(x, y, 2, 2);
        }
      } else if (/Brick/i.test(nm)) {
        // 붉은 벽돌 & 시멘트 줄눈
        ctx.fillStyle = 'rgba(165,158,142,0.55)';
        for (let r = 0; r < 8; r++) {
          const y = r * 32; ctx.fillRect(0, y, 256, 3);
          for (let c2 = 0; c2 < 4; c2++) ctx.fillRect(((c2 * 64 + (r % 2) * 32) % 256), y, 3, 32);
        }
      } else {
        // 브러시드 메탈 / 녹슨 스틸 / 화강암 스페클 마이크로 그레인
        for (let i = 0; i < 700; i++) {
          ctx.fillStyle = i % 3 === 0 ? 'rgba(18,14,10,0.26)' : (i % 3 === 1 ? 'rgba(95,48,24,0.16)' : 'rgba(255,250,240,0.09)');
          ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 10, 1 + rnd() * 4);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = origMat.clone();
      mat.color.setHex(0xffffff);
      mat.map = tex;
      mat.bumpMap = tex;
      mat.bumpScale = 0.025;
      mat.needsUpdate = true;
      pbrMatCache.set(key, mat);
      return mat;
    };
    const ensureBoxUV = geo => {
      if (!geo || geo.attributes.uv) return;
      const p = geo.attributes.position, n = geo.attributes.normal;
      if (!p || !n) return;
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
        if (ny >= nx && ny >= nz) { uv[i * 2] = x * 1.4; uv[i * 2 + 1] = z * 1.4; }
        else if (nx >= nz) { uv[i * 2] = z * 1.4; uv[i * 2 + 1] = y * 1.4; }
        else { uv[i * 2] = x * 1.4; uv[i * 2 + 1] = y * 1.4; }
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    };
    window.__upgradePure3DScene = root => {
      root.traverse(o => {
        o.userData.dynamic = true;
        if (o.isMesh) {
          o.castShadow = false;
          o.receiveShadow = true;
          ensureBoxUV(o.geometry);
          if (o.material?.map) o.material.map.colorSpace = THREE.SRGBColorSpace;
          else if (o.material) o.material = getBlenderPbrMaterial(o.material);
        }
      });
    };
    // facilityRebuild.js ZONES 가 새로 지은 건물 터 (청운학사 · 학생회관 · 과학천문관 · 역사관 · 대강당 · 체육관 외관 — 외관만 있는 닫힌 상자)
    const REBUILT = [[-86, -42, 22, 14], [-88, 42, 22, 14], [-88, 14, 20, 16], [-88, -16, 15.6, 10.6], [-50.7, 41.7, 34, 24], [90, -30, 28, 40], [53, -58, 24, 38]].map(([cx, cz, w, d]) => [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2]);
    const placeGlb = (url, placements) => {
      loadCachedGlb(url).then(gltf => {
        if (!gltf) return;
        window.__upgradePure3DScene(gltf.scene);
        placements.forEach(([px, py, pz, ry = 0, sx = 1, sy = 1, sz = 1, keep = false]) => {
          if (REBUILT.some(([x1, x2, z1, z2]) => px > x1 && px < x2 && pz > z1 && pz < z2)) return;   // 새로 지은 시설 안 옛 GLB (청운학사 화강암 코너 기둥 쉘 · 2층 침대 등) — 늦게 불러오면 facilityRebuild 정리(70초)를 지나 새 외벽 밖에 떠 있었다
          const m = gltf.scene.clone(true);
          m.position.set(px, py, pz); m.rotation.y = ry; m.scale.set(sx, sy, sz);
          m.traverse(o => { o.userData.dynamic = true; });
          if (keep) m.userData.facKeep = m.userData.relaid = m.userData.rbKeep = true;
          OUT.add(m);
          if (gltf.animations && gltf.animations.length) {
            const mx = new THREE.AnimationMixer(m);
            mx.userData = { x: px, z: pz };
            gltf.animations.forEach(clip => mx.clipAction(clip).play());
            mixers.push(mx);
          }
        });
      });
    };

    // 1) 2008 구관 학우매점(x=63.5, z=18.0, 9.2m×6.4m) CAD 단면도 기반 실내외 .glb 5종 정밀 배치

    // 2) 야구 스타디움 외야(x=-88, z=4.5) 전광판 .glb
    placeGlb('assets/models/sf/sf_baseball_scoreboard.glb', [[-88.0, 0, 1.5, 0, 1.15, 1.15, 1.15]]);

    // 3) (철거) 정문 강화유리문 .glb — 같은 자리의 여닫이 유리문(world.doorList)과 겹친 두 번째 문틀이었다 (도서관 현관의 흰 문틀 · 다른 3곳은 새 건물 벽 속)

    // 4) 주차 차단기 · 회전 기상레이더 · 회전 플라네타리움 · 발광 자판기 · 진자 괘종시계 · 버스정류장 · 소화전/게시판
    placeGlb('assets/models/sf/sf_anim_parking_gate.glb', [
      [15.2, 0, 58.2, 0, 1, 1, 1],
      [-55.5, 0, 61.2, Math.PI, 1, 1, 1]
    ]);
    placeGlb('assets/models/sf/sf_anim_weather_radar.glb', [
      [-23.5, 0, -43.7, 0, 1, 1, 1, true]
    ]);
    placeGlb('assets/models/sf/sf_anim_orrery_planetarium.glb', [
      [84.0, 0, -34.0, 0, 1, 1, 1]
    ]);
    // (8차) 발광 자판기 → 2008 음료 자판기 모델 (out08 vending · 진열창 캔 3단 6열 발광 · 동전부 · 꺼내는 곳) — 같은 세 자리 · 같은 방향 (재질 3 InstancedMesh)
    out08Instances(OUT, 'vending', [[57.76, 0, 20.8, 0], [-74.53, 0, -36.5, Math.PI / 2], [-76.53, 0, 36.5, Math.PI / 2]]
      .filter(([px, , pz]) => !REBUILT.some(([x1, x2, z1, z2]) => px > x1 && px < x2 && pz > z1 && pz < z2)).map(([x, y, z, ry]) => placeMatrix(x, y, z, ry)), { cast: true, userData: { facNew: true, facKeep: true } });   // 기숙사 · 학생회관 앞 두 대가 옛 터 정리에 지워지던 것 → 남기고, 벽에 붙인다
    placeGlb('assets/models/sf/sf_anim_trophy_clock.glb', [
      [75.2, 0, 31.2, 0, 1, 1, 1],
      [-76.5, 0, -47.8, 0, 1, 1, 1],
      [-79.2, 0, 36.2, 0, 1, 1, 1]
    ]);
    // (버스정류장 쉘터 2곳 철거 — 교내에 어울리지 않음 · 급식실 옆 자리와 겹쳤다)
    placeGlb('assets/models/sf/sf_horror_fire_bulletin.glb', [
      [-80.0, 0, -48.6, 0, 1, 1, 1],
      [80.0, 0, -41.6, 0, 1, 1, 1],
      [80.0, 0, 30.4, 0, 1, 1, 1],
      [-82.0, 0, 35.4, 0, 1, 1, 1]
    ]);

    // 5) [신규 극사실적 파손 가구·사물·콘크리트 블록 잔해·노후 외관 설비 .glb 4종] 캠퍼스 및 건물 빈 공간 적재적소 배치!
    // ① 부러진 책걸상 바리케이드 (보행로 및 별관 뒤쪽 통로를 절대 침범하지 않는 외곽 구석에만 배치!)
    placeGlb('assets/models/sf/sf_broken_desk_barricade.glb', [
      [-92.0, 0, -36.5, 0.5, 1, 1, 1],
      [-92.5, 0,  49.5, -0.4, 1, 1, 1],
      [ 97.5, 0,  50.5, 0.3, 1, 1, 1]   // 도서관 벽 속 → 바깥 구석
    ]);
    // ② 찌그러진 3연동 철제 사물함 & 추락한 칠판 (sf_dented_locker_set.glb)
    placeGlb('assets/models/sf/sf_dented_locker_set.glb', [
      [-78.5, 0, -48.5, 0, 1, 1, 1],   // 계단 밑 → 1층 북벽 동쪽
      [-89.0, 0,  35.5, 0, 1, 1, 1],
      [ 89.0, 0, -41.5, 0, 1, 1, 1]
    ]);
    // ③ 깨진 콘크리트 블록 및 적벽돌 파편 더미 (보행로 및 별관 주변 침범 0건!)
    placeGlb('assets/models/sf/sf_rubble_concrete_blocks.glb', [
      [-74.0, 0, -49.5, 1.7, 1, 1, 1],
      [ 73.5, 0,  48.5, 0.9, 1, 1, 1]
    ]);
    // ④ 노후 외벽 2단 에어컨 실외기 & 통풍 루버 (sf_weathered_ac_louver.glb)
    placeGlb('assets/models/sf/sf_weathered_ac_louver.glb', [
      [ 68.57, .13,  15.6, Math.PI / 2, 1, 1, 1],   // 매점 동쪽 벽 (예전엔 벽 속 · 매점 실외기와 겹쳤다)
      // 본관: 예전엔 북쪽 복도 창 앞에 옆으로 서서 벽 · 창을 파고들었다 → 창 없는 동 · 서 끝벽(x = ±49.8) 1층에 등을 붙인다 (모델 뒷면 = 로컬 -z 0.19m)
      [-50.02, 0,  4.0, -Math.PI / 2, 1, 1, 1],
      [ 50.02, 0,  4.6, Math.PI / 2, 1, 1, 1],
      [-74.1, 0, -46.5, Math.PI / 2, 1, 1, 1],
      [ 72.8, 0,  44.5, -Math.PI / 2, 1, 1, 1]
    ]);

    // 거리 기반 AnimationMixer 업데이트 (플레이어가 야외에 있고 45m 이내인 모델만 매 프레임 업데이트하여 CPU 부하 80% 절감!)
    let lastAnimT = performance.now();
    const tickCampusAnims = now => {
      const dt = Math.min(.066, (now - lastAnimT) / 1000); lastAnimT = now;
      const g = window.__g;
      const pf = g?.P?.floor ?? 0, px = g?.P?.x ?? 0, pz = g?.P?.z ?? 0;
      for (let i = 0; i < mixers.length; i++) {
        const mx = mixers[i], u = mx.userData;
        const mf = u?.floor ?? 0;
        if (pf === mf && (!u || Math.hypot(u.x - px, u.z - pz) < 48)) mx.update(dt);
      }
      requestAnimationFrame(tickCampusAnims);
    };
    requestAnimationFrame(tickCampusAnims);
  }

  // 정적 소품 합치기: 청크 바로 아래의 움직이지 않는 상자 · 원기둥 · 판(서가의 책 칸 · 책상 다리 · 의자 …)을 재질별 한 덩어리로
  //   (도서관 하나가 메시 ~800개 = 드로우콜 ~800). 모양 · 재질 · 그림자 설정은 그대로, 위치만 미리 구워 넣는다.
  //   예전 본관 터 근처 메시는 재건축 정리(rebuildGame hideIn)가 하나씩 감추므로 건드리지 않는다.
  for (const { g } of chunks) { dedupeMaterials(g); if (!/[?&]nobake/.test(location.search)) batchStaticChunk(g); }   // 같은 설정 · 같은 텍스처 원본 재질을 먼저 하나로 → 합칠 수 있는 묶음이 커진다
  return chunks;
}

function batchStaticChunk(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), buckets = new Map(), box = new THREE.Box3(), ctr = new THREE.Vector3();
  const sig = geo => (geo.index ? 'i' : 'n') + Object.keys(geo.attributes).sort().map(k => k + geo.attributes[k].itemSize).join();
  for (const m of g.children) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || !m.visible || Array.isArray(m.material)) continue;
    const mat = m.material, geo = m.geometry;
    if (!mat || mat.transparent || mat.opacity < 1 || mat.alphaTest > 0 || Object.keys(geo.morphAttributes).length || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) continue;
    if (Object.keys(m.userData).some(k => k !== 'dynamic')) continue;   // 이름 · 표식이 붙은 메시는 다른 코드가 찾을 수 있다
    box.setFromObject(m).getCenter(ctr);
    if (ctr.x > -54 && ctr.x < 54 && ctr.z > -40 && ctr.z < 17) continue;
    const key = mat.uuid + '|' + m.castShadow + m.receiveShadow + '|' + sig(geo);
    (buckets.get(key) || buckets.set(key, []).get(key)).push(m);
  }
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map(m => { const c = m.geometry.clone(); c.applyMatrix4(inv.clone().multiply(m.matrixWorld)); return c; });
    const merged = mergeGeometries(geos, false); geos.forEach(c => c.dispose());
    if (!merged) continue;
    merged.computeBoundingBox(); merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.name = g.name + '_batch'; mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
    mesh.userData.dynamic = true; mesh.userData.rbChk = true; mesh.matrixAutoUpdate = false; g.add(mesh);
    for (const m of list) { g.remove(m); m.geometry.dispose(); }
  }
}
