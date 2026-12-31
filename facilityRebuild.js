// 캠퍼스 8개 시설 재건축 (사용자 제공 「서린고 8개 시설 종합 콘셉트 설계」 PDF · 시설 면적 일람 · 가구/설비 일람 · 재질/벽지/천장 코드 CSV)
//   본관 · 별관을 뺀 예전 건물(청운학사 · 학생회관 · 대강당 · 분리수거/소각장 · 과학천문관 · 역사관)은 터(외곽 치수 그대로)의 메시 · 충돌 상자 · 조명을 걷어 내고 새로 짓는다.
//   급식실(v558) · 체육관 · 수영장(v562) · 대강당(v563)은 걸어 들어가는 진짜 건물이다 (설계 *Plan.js · 시공 *Build.js). 예전에는 실내가 5 · 6 · 7층 공간에 따로 있었다.
//   공통: 남측 중앙 출입구 · 북측/남측 실 + 가운데 복도 · 2층 건물은 직선 계단 · 600×600 T-bar 천장 · 2구 형광등 · 벽돌/철근콘크리트 외장
//   재질: F-01 ~ F-05 바닥 · W-01 ~ W-05 벽 · C-01 ~ C-04 천장 (assets/tex/fac_* · 미터 단위 UV — v546: tools/tex/building_mats.py 가 Poly Haven CC0 스캔 + 규격 타일 · 텍스를 굽는다)
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { whenIdle, idleTimeout, idleInterval, setIdleProbe } from './idleTasks.js?v=581';
import { pbr } from './tex.js?v=581';
import { placeModels } from './rebuild/models.js?v=581'; import { buildB1Fac } from './b1Build.js?v=581'; import { SITE as B1_SITE, D as B1_D } from './b1Plan.js?v=581';
import * as PT from './rebuild/periodTex.js?v=581';
import { installFacilityDetail2 } from './facilityDetail2.js?v=581';
import { buildDorm2 } from './dormBuild.js?v=581'; import { buildUnion2 } from './unionBuild.js?v=581'; import { buildLibrary2 } from './libraryBuild.js?v=581'; import { buildHist2 } from './histBuild.js?v=581'; import { buildAstro2 } from './astroBuild.js?v=581'; import { buildCafe2 } from './cafeBuild.js?v=581'; import { buildGym2 } from './gymBuild.js?v=581'; import { SITE as GYM_SITE, D as GYM_D, inGym } from './gymPlan.js?v=581'; import { buildPool2 } from './poolBuild.js?v=581'; import { buildAud2 } from './audBuild.js?v=581'; import { SITE as AUD_SITE, D as AUD_D, ANCHORS as AUD_AT, inAud } from './audPlan.js?v=581'; import { SITE as POOL_SITE, D as POOL_D } from './poolPlan.js?v=581'; import { SITE as CAFE_SITE, D as CAFE_D } from './cafePlan.js?v=581'; import { panelMesh } from './facExhibit.js?v=581';
import { setSeats, LITE } from './decorKit.js?v=581';   // 본관 · 별관과 같은 시대 재질 (데코타일 · 인조석 · 걸레받이 · 외벽 풍화) — 모듈 캐시로 한 벌만 만든다

const FH = 3.6, CEIL = 2.9, WALL_T = .24, LIN = .06;
const TL = new THREE.TextureLoader(), TEX = {};
const FAC_SAME = {};   // 트래픽: 바이트까지 같은 파일 → 한 번만 받고 같은 텍스처를 쓴다 (tests/perfDedupe.test.mjs)
const tex = (n0, ch) => {
  const n = (FAC_SAME[n0 + '_' + ch] || n0 + '_' + ch).slice(0, -ch.length - 1), k = n + ch; if (TEX[k]) return TEX[k];
  const file = `fac_${n}_${ch}.webp`, shared = globalThis.__texByFile?.get(file); if (shared) return (TEX[k] = shared);   // 본관 · 별관이 먼저 받은 같은 텍스처
  const t = TL.load(`assets/tex/${file}`); (globalThis.__texByFile ||= new Map()).set(file, t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (ch === 'map') t.colorSpace = THREE.SRGBColorSpace; return (TEX[k] = t);
};
const facMat = (n, o = {}) => new THREE.MeshStandardMaterial({ map: tex(n, 'map'), normalMap: n === 'oak' ? null : tex(n, 'normal'), roughnessMap: tex(n, 'rough'), roughness: 1, metalness: 0, ...o });
const oldMat = (n, o = {}) => { const t = pbr(n, () => ({})); return new THREE.MeshStandardMaterial({ map: t.map || null, normalMap: t.normalMap || null, roughnessMap: t.roughnessMap || null, roughness: t.roughnessMap ? 1 : .8, metalness: 0, ...o }); };
const PM = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });

// 재질 라이브러리: [재질, 텍스처 한 장이 덮는 길이(m)]
let LIB = null;
function lib() {
  if (LIB) return LIB;
  LIB = {
    F01: [facMat('vinyl', { color: 0xf0eee8 }), 2.4], F02: [facMat('f02', { color: 0xe6c8a8 }), 1.8], F03: [facMat('hallwood', { color: 0xe4d6c8 }), 2.1], CARPET: [facMat('carpet', { color: 0x8a4038 }), 1.2],
    F04: [facMat('ftile', { color: 0xf0f0ec }), 1.0], F05: [facMat('cfloor', { color: 0xf2f4f2 }), 2.4],
    W01: [facMat('wall', { color: 0xe6e1d3 }), 2.2], W02: [facMat('wall', { color: 0xbab4a8 }), 2.2], W03: [facMat('wall', { color: 0xe6d8bc }), 2.2], W04: [facMat('conc', { color: 0xdce0dc }), 2.7], W05: [facMat('wtile', { color: 0xf0f3f1 }), 1.2],
    C01: [facMat('ceil', { color: 0xe8e6e0, normalScale: new THREE.Vector2(.4, .4) }), 2.4], C02: [PM(0x44494a, .9), 1], C03: [facMat('ceil', { color: 0xe6eae8 }), 2.4], C04: [facMat('conc', { color: 0xb0b2ae }), 2.7],
    BRICK: [facMat('brick'), 1.4], PAINT: [facMat('stucco', { color: 0xd9d2c0 }), 2.0], BAND: [PM(0x2f6e8c, .55, .1), 1], CONC: [facMat('conc', { color: 0xe4e0d6 }), 2.7], GRANITE: [facMat('granite', { color: 0xe8e8e8 }), 1.8], SLAB: [facMat('conc', { color: 0xd0d0ca }), 2.7], ROOF: [facMat('roof'), 4.0],
    STEEL: [oldMat('paint', { color: 0x8a949a, metalness: .35 }), 1.0], GREENSTEEL: [oldMat('locker', { color: 0x7d9a88, metalness: .3 }), 1.4], GREYSTEEL: [oldMat('locker', { color: 0xb2b6b4, metalness: .3 }), 1.4],
    LPM: [facMat('oak', { color: 0xf6ecd8 }), 1.6], WOOD: [facMat('oak', { color: 0xb8926c }), 1.6], DARKWOOD: [facMat('walnut', { color: 0xc4a48c }), 1.6], CHECKER: [facMat('checker', { color: 0xd0d4d6, metalness: .55 }), .6],
    SS: [PM(0xc6cacc, .28, .85), 1], CHROME: [PM(0xe0e4e6, .18, .95), 1], BLACK: [PM(0x16181a, .45, .3), 1], LACQUER: [PM(0x08090a, .12, .2), 1], RUBBER: [PM(0x1c1c1c, .9), 1],
    FABRIC: [PM(0x2c3e5e, .95), 1], RED: [PM(0x7a1820, .9), 1], PIPE_R: [PM(0x8e1c16, .45, .1), 1], VELVET: [PM(0x6a1018, .95), 1], MATTRESS: [PM(0xd8d4c6, .9), 1], BLANKET: [PM(0x54708a, .95), 1],
    WHITE: [PM(0xeeeeea, .5), 1], PORC: [PM(0xf4f4f0, .2, .05), 1], HDPE_B: [PM(0x2e5aa8, .6), 1], HDPE_G: [PM(0x2e8a4a, .6), 1], HDPE_Y: [PM(0xd8b820, .6), 1], HDPE_GR: [PM(0x6a6e70, .6), 1],
    DECO: [PT.MAT.deco(), 2.4], SKIRT: [PT.MAT.skirt(), 1], STREAK: [PT.MAT.streak(), 1], GRIME: [PT.MAT.grime(), 1],   // 2008 교실 · 사무실 PVC 데코타일 · 진회녹색 걸레받이 · 빗물 자국 · 밑동 때
    TERR: [PT.shared('fac_terr', () => { const L = c => { const t = TL.load(`assets/tex/terrazzo_${c}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c === 'map') t.colorSpace = THREE.SRGBColorSpace; return t; }; return new THREE.MeshStandardMaterial({ map: L('map'), normalMap: L('normal'), normalScale: new THREE.Vector2(.6, .6), roughnessMap: L('rough'), roughness: .7 }); }), 2.4],   // 복도 · 로비 인조석 (본관과 같은 재질 객체)

    FRAME: [PM(0x3a4046, .48, .42), 1], SASH: [PM(0xd6dadd, .36, .42), 1], GRILLE: [PM(0xe9e9e4, .5, .35), 1], PVC: [PM(0x9fa3a3, .55, .1), 1], ACU: [PM(0xe4e4de, .5, .15), 1], TRIM: [PM(0xf2eee4, .78), 1], ALU: [PM(0xb8bcc0, .35, .8), 1], REFRACT: [PM(0x6a5446, .95), 1], SOOT: [PM(0x1a1614, .95), 1], PANEL: [PM(0xd8d2c4, .8), 1], CORK: [PM(0x9a7448, .95), 1],
    HOUSING: [PM(0xe8e8e4, .5, .2), 1], BRASS: [PM(0xb08a3a, .4, .7), 1], TOWEL: [PM(0xd8c8a0, .95), 1], SHOE: [PM(0xe4e2dc, .8), 1], GREEN: [PM(0x2e5a3a, .7), 1], BOARD: [PM(0x24382e, .85), 1], DOME: [PM(0xc8ccd0, .35, .7), 1], TEAL: [PM(0x2c7a8a, .5, .2), 1],
  };
  for (const [k, sf] of Object.entries({ F01: 'tile', F02: 'wood', F03: 'wood', F04: 'ceramic', F05: 'concrete', CARPET: 'carpet', DECO: 'pvc', TERR: 'terrazzo', GRANITE: 'stone', DARKWOOD: 'stage', CHECKER: 'metal', RUBBER: 'rubber' })) if (LIB[k] && !LIB[k][0].userData.surface) LIB[k][0].userData.surface = sf;   // 발소리 재질 태그 (footSurface.js)
  return LIB;
}
let EXITM = null;
const EXIT_MAT = () => EXITM || (EXITM = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');   // 비상구 유도등 (녹색 바탕 · 달리는 사람 · '비상구')
  g.fillStyle = '#1aa04a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#f4fff6'; g.fillRect(14, 14, 54, 68); g.fillStyle = '#1aa04a'; g.fillRect(22, 22, 38, 60);
  g.fillStyle = '#f4fff6'; g.beginPath(); g.arc(98, 26, 9, 0, 7); g.fill(); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#f4fff6';
  g.beginPath(); g.moveTo(96, 38); g.lineTo(86, 60); g.lineTo(100, 80); g.moveTo(86, 60); g.lineTo(72, 74); g.moveTo(93, 44); g.lineTo(78, 46); g.moveTo(95, 42); g.lineTo(110, 52); g.stroke();
  g.font = 'bold 40px sans-serif'; g.textBaseline = 'middle'; g.fillText('비상구', 126, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); })());
const LAMP_ON = () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.6, roughness: .4 });

// 상자 UV 를 면 크기(m) / 타일 길이로 맞춘다 (늘어진 텍스처 방지)
function boxUV(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
function canvasSign(text, sub = '', w = 1024, h = 200, bg = '#1e2a30', fg = '#f2ecd8') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.globalAlpha = 1;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${sub ? 84 : 100}px "Noto Sans KR", "Malgun Gothic", sans-serif`; g.fillText(text, w / 2, sub ? h * .4 : h / 2, w - 60);
  if (sub) { g.font = `500 40px "Noto Sans KR", sans-serif`; g.globalAlpha = .8; g.fillText(sub, w / 2, h * .78, w - 60); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// 태극기 (국기의 제작 방법: 3:2 · 태극 지름 = 세로 1/2 · 괘 길이 D/2 · 굵기 D/12 · 간격 D/24 · 태극과 괘 사이 D/4)
export function taegukgiTexture() {
  const c = document.createElement('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'), D = 300, cx = 450, cy = 300, R = D / 2;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 900, 600);
  g.save(); g.translate(cx, cy); g.rotate(Math.atan2(2, 3));
  g.fillStyle = '#0047a0'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(0, 0, R, Math.PI, 0); g.fill(); g.beginPath(); g.arc(-R / 2, 0, R / 2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0047a0'; g.beginPath(); g.arc(R / 2, 0, R / 2, 0, Math.PI * 2); g.fill(); g.restore();
  const bw = D / 12, gap = D / 24, len = D / 2;
  [[-1, -1, [1, 1, 1]], [1, 1, [0, 0, 0]], [1, -1, [0, 1, 0]], [-1, 1, [1, 0, 1]]].forEach(([sx, sy, bars]) => {   // 건(좌상) · 곤(우하) · 감(우상) · 리(좌하)
    g.save(); g.translate(cx, cy); g.rotate(Math.atan2(sy * 2, sx * 3)); g.fillStyle = '#000000';
    bars.forEach((solid, k) => { const x = R + D / 4 + k * (bw + gap); if (solid) g.fillRect(x, -len / 2, bw, len); else { const hh = (len - gap) / 2; g.fillRect(x, -len / 2, bw, hh); g.fillRect(x, gap / 2, bw, hh); } });
    g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ───────── 철거 ─────────
// 캠퍼스 재배치 (campusRelayout.js): 서쪽 = 학술 · 생활(청운학사 · 학생회관 · 역사관 · 과학천문관), 동쪽 = 스포츠(수영장 …), 체육관 자리 = 대강당, 소각장 철거
export const ZONES = {
  dorm: { cx: -86, cz: -42, W: 22, D: 14 }, union: { cx: -88, cz: 42, W: 22, D: 14 }, aud: AUD_SITE,   // 대강당: v563 재건축 — 운동장 서남쪽, 정면은 동쪽(운동장 산책로)
  library: { cx: 84, cz: 39, W: 22, D: 18 },   // 중앙학술정보관: v556 재건축 (제자리)
  astro: { cx: -88, cz: 14, W: 20, D: 16 }, hist: { cx: -88, cz: -16, W: 15.6, D: 10.6 },
  cafe: CAFE_SITE, pool: POOL_SITE, gym: GYM_SITE,   // 체육관 · 수영장: v562 재건축 (자리는 설계 파일의 SITE)   // 급식실: 운동장 서쪽 · 동측(운동장 쪽) 현관 — 예전 -39, 18.75
};
// 옛 자리 (걷어 낼 터)
const OLD_ZONES = { aud: { cx: -25, cz: -48, W: 18, D: 26 }, aud2: { cx: 38, cz: 24, W: 18, D: 26 }, cafe: { cx: -39, cz: 18.75, W: 18, D: 12.5 }, recy: { cx: 84, cz: 15, W: 16, D: 11 }, astro: { cx: 84, cz: -34, W: 20, D: 16 }, hist: { cx: 84, cz: -11, W: 15.6, D: 10.6 }, pool: { cx: -41, cz: 41, W: 14, D: 20 } };
export const FACILITY_ZONES = ZONES;
export const TWO_STORY = ['dorm', 'union', 'library', 'astro', 'hist'].map(k => ZONES[k]);
export const inTwoStory = (x, z) => TWO_STORY.some(Z => Math.abs(x - Z.cx) < Z.W / 2 + .1 && Math.abs(z - Z.cz) < Z.D / 2 + .1);

function demolish({ scene, floors, world }, zoneList, protect, cols = true) {
  const v = new THREE.Vector3(), bb = new THREE.Box3(), sz = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const rects = zoneList.map(Z => ({ x1: Z.cx - Z.W / 2 - 2, x2: Z.cx + Z.W / 2 + 2, z1: Z.cz - Z.D / 2 - 2, z2: Z.cz + Z.D / 2 + 2, Z }));   // 2m 띠: 옛 현관 캐노피 · 모서리 기둥 · 울타리 잔재까지
  const inR = (x, z, m = 0) => rects.find(r => x > r.x1 - m && x < r.x2 + m && z > r.z1 - m && z < r.z2 + m);
  // 2m 띠 안이라도 건물 밖 조사 지점(종 · 공중전화 · 게시판 등 메시 없는 상호작용)이 기대는 물체는 남긴다
  const inFoot = (x, z) => zoneList.some(Z => Math.abs(x - Z.cx) < Z.W / 2 + .3 && Math.abs(z - Z.cz) < Z.D / 2 + .3);
  const anchors = (world.props || []).filter(p => p.floor === 0 && !p.mesh && !inFoot(p.x, p.z) && inR(p.x, p.z, 1.6)).map(p => [p.x, p.z]);
  const anchored = (x, z) => !inFoot(x, z) && anchors.some(([ax, az]) => Math.hypot(ax - x, az - z) < 1.8);
  const kill = [];
  scene.updateMatrixWorld(true);
  const visit = o => {
    if (o.userData && (o.userData.facNew || o.userData.facKeep)) return;
    if (protect.has(o) || o.isCamera || o.isSkinnedMesh) return;
    if (o.isLight && o.userData.perfPool) return; if (o.isLight && !o.isAmbientLight && !o.isHemisphereLight && !o.isDirectionalLight) { o.getWorldPosition(v); if (inR(v.x, v.z) && v.y > -1 && v.y < 14) { o.visible = false; o.intensity = 0; } return; }
    if (o.isInstancedMesh) { let hit = 0; const p = new THREE.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (inR(p.x, p.z) && p.y > -1 && p.y < 14) { m4.makeScale(0, 0, 0); o.setMatrixAt(i, m4); hit++; } } if (hit) o.instanceMatrix.needsUpdate = true; return; }
    if (o.isMesh || o.isSprite || o.isLine || o.isPoints) {
      if (o.isSprite) { o.getWorldPosition(v); if (inR(v.x, v.z) && v.y > -1 && v.y < 16) kill.push(o); return; }
      bb.setFromObject(o); if (bb.isEmpty()) return; bb.getSize(sz); bb.getCenter(v);
      const r = inR(v.x, v.z); if (!r || anchored(v.x, v.z)) return;
      if (bb.max.y < -.5 || bb.min.y > 30) return;
      const big = sz.x > r.Z.W + 6 || sz.z > r.Z.D + 6;   // 캠퍼스 전체 바닥 · 길 합친 메시는 남긴다
      if (big) return;
      if (bb.max.y < .05 && (sz.x > r.Z.W * .9 || sz.z > r.Z.D * .9) && !(bb.min.x > r.x1 && bb.max.x < r.x2 && bb.min.z > r.z1 && bb.max.z < r.z2)) return;   // 길 · 보도블록
      kill.push(o); return;
    }
    for (let i = o.children.length - 1; i >= 0; i--) visit(o.children[i]);
  };
  // 그룹 단위로 보되, 그룹 안 메시는 하나씩 판정 (자식부터)
  const walk = o => { if (o.userData && (o.userData.facNew || o.userData.facKeep)) return; if (protect.has(o)) return; if (o.isMesh || o.isSprite || o.isLight || o.isInstancedMesh || o.isLine || o.isPoints) return visit(o); for (let i = o.children.length - 1; i >= 0; i--) walk(o.children[i]); };
  scene.children.forEach(c => { if (c.isCamera) return; walk(c); });
  kill.forEach(o => { if (o.parent) o.parent.remove(o); });
  // 충돌 상자 · 문 · 숨는 곳
  const F0 = floors[0];
  if (cols) for (const k of ['col', 'walls', 'doorWalls']) if (F0[k]) F0[k] = F0[k].filter(r => { if (r.facKeep) return true; const cx = ((r.x1 ?? 0) + (r.x2 ?? 0)) / 2, cz = ((r.z1 ?? 0) + (r.z2 ?? 0)) / 2; return !inR(cx, cz, 0) || anchored(cx, cz); });
  return { removed: kill.length, inR };
}

// ───────── 시설 빌더 ─────────
class Fac {
  constructor(ctx, Z, o) {
    this.ctx = ctx; this.Z = Z; this.o = o; this.levels = o.levels || 1;
    this.fl = Z.floor || 0; this.y0 = Z.y0 || 0;   // 땅 밑 층(본관 지하): 묶음을 그 층 묶음(y0 만큼 내려앉아 있고 다른 층에서는 숨는다) 안에 넣는다 — 안쪽 좌표는 바닥 0 그대로
    this.g = new THREE.Group(); this.g.name = 'FAC_' + o.id; this.g.userData.facNew = true; this.g.userData.rbKeep = true; this.g.userData.dynamic = true;
    (this.fl ? ctx.floors[this.fl].interior : ctx.scene).add(this.g);
    this.buckets = {}; this.lamps = {}; this.L = lib(); this.models = [];
    this.x0 = Z.cx - Z.W / 2; this.x1 = Z.cx + Z.W / 2; this.z0 = Z.cz - Z.D / 2; this.z1 = Z.cz + Z.D / 2;
    this.H = o.H || this.levels * FH;
    if (!this.fl) this.g.userData.facBox = { x0: this.x0, x1: this.x1, z0: this.z0, z1: this.z1, H: this.H, fh: FH };   // lateBatch 실내 컬링: 외벽 상자
  }
  // 로컬(시설 중심 기준) → 월드
  wx(x) { return this.Z.cx + x; } wz(z) { return this.Z.cz + z; }
  geo(g, mk, x, y, z, o = {}) {
    const e = new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0), q = new THREE.Quaternion().setFromEuler(e);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(this.wx(x), y, this.wz(z)), q, new THREE.Vector3(1, 1, 1)));
    if (!g.index) g = g.toNonIndexed ? g : g;
    (this.buckets[mk] ||= []).push(g); return g;
  }
  box(w, h, d, mk, x, y, z, o = {}) { const tile = o.tile ?? this.L[mk][1]; return this.geo(boxUV(w, h, d, tile), mk, x, y, z, o); }
  cyl(rt, rb, h, mk, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, o.seg || 14, 1, !!o.open), mk, x, y, z, o); }
  sph(r, mk, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.ws || 20, o.hs || 12, 0, o.phiL ?? Math.PI * 2, 0, o.thL ?? Math.PI), mk, x, y, z, o); }
  plane(w, d, mk, x, y, z, o = {}) { const tile = o.tile ?? this.L[mk][1], g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile); g.rotateX(o.up === false ? Math.PI / 2 : -Math.PI / 2); return this.geo(g, mk, x, y, z, o); }
  mesh(geom, mat, x, y, z, o = {}) { const m = new THREE.Mesh(geom, mat); m.position.set(this.wx(x), y, this.wz(z)); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); m.userData.dynamic = true; m.castShadow = !!o.cast; m.receiveShadow = true; (o.parent || this.g).add(m); return m; }
  sign(text, sub, w, h, x, y, z, ry = 0, colors) { const t = canvasSign(text, sub, 1024, sub ? 220 : 200, ...(colors || [])); return this.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), x, y, z, { ry }); }
  // 앉을 자리 (decorKit 등록부): 로컬 → 월드, 층 0 (땅 위 절대 높이)
  seat(x, y, z, yaw, kind) { (this.seats ||= []).push({ x: this.wx(x), y, z: this.wz(z), wy: y + this.y0, floor: this.fl, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), kind, building: this.o.name || this.o.id }); }
  // 실사 GLB 소품 (assets/models — sf_ 팩 · Poly Haven): 자리만 기록하고 installFacilityRebuild 가 이름별 InstancedMesh 로 붙인다
  model(name, x, y, z, ry = 0, s = 1) { this.models.push({ name, x: this.wx(x), y, z: this.wz(z), ry, s }); if (name === 'sf_sofa') { const c = Math.cos(ry), sn = Math.sin(ry); for (const a of [-.6, 0, .6]) this.seat(x + a * c, y + .45, z - a * sn, ry + Math.PI, 'sofa'); } }
  // 충돌: lvl 0/1 (2층 건물은 층마다 높이 범위를 나눈다), h 가 있으면 올라설 수 있는 가구
  col(x1, x2, z1, z2, o = {}) {
    const r = { x1: this.wx(Math.min(x1, x2)), x2: this.wx(Math.max(x1, x2)), z1: this.wz(Math.min(z1, z2)), z2: this.wz(Math.max(z1, z2)) }, lvl = o.lvl || 0, F0 = this.ctx.floors[this.fl];
    if (o.h != null) r.h = lvl * FH + o.h; if (o.water) r.water = 1;   // water: 물이 찬 수조 — 수영장 퍼즐이 off 로 끄고 켠다. 시야(walls)는 막지 않는다
    if (this.levels > 1) { if (lvl === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = lvl * FH - .1; }
    F0.col.push(r); if (o.h == null && this.levels === 1 && o.wall !== false && !o.water) F0.walls.push(r);
    return r;
  }
  lamp(x, z, lvl = 0, y = null, rot = 0, circ = '') {   // circ: 분기 회로 이름 (방마다 스위치가 따로인 건물)
    const yy = y ?? (lvl * FH + CEIL - .04);
    this.box(rot ? .32 : 1.26, .07, rot ? 1.26 : .32, 'HOUSING', x, yy, z);
    const g = new THREE.BoxGeometry(rot ? .22 : 1.18, .02, rot ? 1.18 : .22); g.translate(this.wx(x), yy - .045, this.wz(z)); (this.lamps[circ ? lvl + '|' + circ : lvl] ||= []).push(g);
    (this.g.userData.lampPts ||= []).push({ x: this.wx(x), y: yy - .55 + this.y0, z: this.wz(z), lvl, circ, vy: yy - .055 + this.y0, hx: rot ? .11 : .59, hz: rot ? .59 : .11 });   // 전기 배선(electrical.js): 등기구 자리 → 조명 풀 점조명
  }
  prop(p, x, z, y, lvl = 0) { p.floor = this.fl; p.x = this.wx(x); p.z = this.wz(z); p.y = lvl * FH + y; if (lvl > 0) p.minSh = undefined; return p; }
  // 형광등 스위치: 같은 층 형광등(emissive) 을 끄고 켠다 (game.js light_switch 처리와 같은 sw 구조)
  addSwitch(x, z, ry, lvl, label, o = {}) {   // o: { circ 회로, brk 차단기, gang 구수 }
    const nx = Math.sin(ry), nz = Math.cos(ry), y0 = lvl * FH;
    // 스위치 판 · 로커 키는 electrical.js 가 그린다 (1.2m · 출입문 옆)
    const rect = { x1: this.x0, x2: this.x1, z1: this.z0, z2: this.z1, y1: y0 + this.y0, y2: y0 + this.y0 + FH - .2 };
    this.ctx.world.props.push({ kind: 'robj', k: 'light_switch', t: 'fac', floor: this.fl, x: this.wx(x + nx * .45), z: this.wz(z + nz * .45), y: y0 + 1.2, r: 1.5, label: label + ' 끄기', sw: { ...o, grp: this.g, rect, on: true, base: label, bName: this.o.name || this.o.id, bid: this.o.id, lvl, fl: this.fl, pose: { x: this.wx(x), y: y0 + 1.2 + this.y0, z: this.wz(z), nx, nz } } });
  }
  finish() {
    if (this.panels) { this.g.add(panelMesh(this.panels)); this.panels = null; }
    if (this.seats) setSeats('fac:' + this.o.id, this.seats);
    const mats = this.L;
    for (const [k, list] of Object.entries(this.buckets)) {
      if (!list.length) continue;
      const g = mergeGeometries(list.map(q => q.index ? q : q), false); if (!g) { console.warn('[fac] merge fail', k); continue; }
      g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats[k][0]); m.name = this.o.id + '_' + k; m.userData.dynamic = true; m.castShadow = !/^(F0|C0|W0|SLAB|ROOF|CARPET|DECO|TERR|STREAK|GRIME)/.test(k); m.receiveShadow = true; this.g.add(m);
    }
    for (const [lvl, list] of Object.entries(this.lamps)) {
      const g = mergeGeometries(list, false); g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); c.y = parseInt(lvl) * FH + CEIL - .1; g.translate(-c.x, -c.y, -c.z);
      const m = new THREE.Mesh(g, LAMP_ON()); m.position.copy(c); m.userData.dynamic = true; m.userData.circ = lvl.split('|')[1] || ''; this.g.add(m);
    }
    this.buckets = {}; this.lamps = {};
  }
}

// ───────── 시설별 설계 ─────────

function buildDorm(ctx, Z) {   // 청운학사 22 × 14m · 2층: v555 재건축 — 설계 dormPlan.js · 시공 dormBuild.js
  return buildDorm2(new Fac(ctx, Z, { id: 'dorm', name: '청운학사', levels: 2 }), { LITE, exitMat: EXIT_MAT() });
}

function buildUnion(ctx, Z) {   // 학생회관 22 × 14m · 2층: v555 재건축 — 설계 unionPlan.js · 시공 unionBuild.js (전기 · 소방 포함)
  return buildUnion2(new Fac(ctx, Z, { id: 'union', name: '학생회관', levels: 2 }), { LITE, exitMat: EXIT_MAT() });
}

function retexture(F, rules) {   // 실내 층(지하 4번 층)의 바닥/벽/천장 메시 재질을 코드 재질로 (월드 좌표 UV 로 다시 깐다)
  if (!F || !F.interior) return 0; let n = 0; const bb = new THREE.Box3(), sz = new THREE.Vector3(), v = new THREE.Vector3(); F.interior.updateMatrixWorld(true);
  F.interior.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position || o.userData.facDone) return; const m = Array.isArray(o.material) ? null : o.material; if (!m || m.transparent || (m.emissive && m.emissiveIntensity > .3 && m.emissive.getHex())) return;
    bb.setFromObject(o); bb.getSize(sz); const y0 = F.y0 || 0; let key = null;
    if (sz.y < .25 && sz.x > 3 && sz.z > 3) key = (bb.max.y - y0) < .4 ? rules.F : (bb.min.y - y0) > 2.2 ? rules.C : null;
    else if (sz.y > 2.2 && Math.min(sz.x, sz.z) < .5 && Math.max(sz.x, sz.z) > 2.5) key = rules.W;
    if (!key) return; const L = lib()[key]; if (!L) return;
    const g = o.geometry.clone(), pos = g.attributes.position, nor = g.attributes.normal; if (!nor) return; o.updateMatrixWorld(); const mw = o.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(mw), nv = new THREE.Vector3();
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(mw); nv.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); const ax = Math.abs(nv.x), ay = Math.abs(nv.y), az = Math.abs(nv.z);
      const [u, w] = ay >= ax && ay >= az ? [v.x, v.z] : ax >= az ? [v.z, v.y] : [v.x, v.y]; uv[i * 2] = u / L[1]; uv[i * 2 + 1] = w / L[1]; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.geometry = g; o.material = L[0]; o.userData.facDone = true; n++; });
  return n;
}

// ───────── 설치 ─────────
export function installFacilityRebuild(ctx) {
  const { world, floors, scene } = ctx, t0 = performance.now();
  const ids = ['dorm', 'union', 'library', 'aud', 'astro', 'hist'], zones = [...ids.map(k => ZONES[k]), ...['aud', 'aud2', 'recy', 'astro', 'hist'].map(k => OLD_ZONES[k])];
  // 보존: 퀘스트 물건(메시 있는 것) · 사물함/숨는 곳 메시
  const protect = new Set(); const keep = o => { if (!o) return; o.traverse ? o.traverse(c => protect.add(c)) : protect.add(o); for (let a = o.parent; a; a = a.parent) protect.add(a); };
  // 조상까지 보호하면 그룹이 통째로 살아남으므로, 조상은 walk 단계에서만 통과시키고 메시는 개별 판정 → protect 에는 메시만
  const keepMesh = new Set(); (world.props || []).forEach(p => { if (p.mesh) p.mesh.traverse(c => keepMesh.add(c)); }); (world.items || []).forEach(i => { if (i.mesh) i.mesh.traverse(c => keepMesh.add(c)); });
  zones.push({ cx: -33.68, cz: 46.5, W: 2.65, D: 11.2 });   // 대강당 현관 계단 · 경사로 자리 (demolish 가 사방 2m 를 더한다)
  const res = demolish(ctx, zones, keepMesh);
  // 옛 시설 묶음(청운학사 · 학생회관 옛 현관 캐노피 · 간판)과 옛 분리수거장 동쪽 담장(구역 2m 밖)까지 통째로 걷는다 — 소품(keepMesh)은 남김
  { const extra = [[78.3, 94.8, 9.8, 21.2]], kill = [], b3 = new THREE.Box3(), c3 = new THREE.Vector3();
    scene.traverse(o => { if (!o.isMesh || keepMesh.has(o)) return; for (let a = o; a; a = a.parent) if (a.userData.facKeep) return; let old = false; for (let a = o.parent; a; a = a.parent) if (/^chunk_(dorm|union)$/.test(a.name)) old = true;
      if (!old) { b3.setFromObject(o); if (b3.isEmpty() || b3.max.y - b3.min.y < .5) return; b3.getCenter(c3); old = extra.some(r => c3.x > r[0] && c3.x < r[1] && c3.z > r[2] && c3.z < r[3]) && !o.isInstancedMesh; }
      if (old) kill.push(o); });
    kill.forEach(o => o.parent && o.parent.remove(o));
    const F0 = floors[0]; for (const k of ['col', 'walls']) if (F0[k]) F0[k] = F0[k].filter(r => r.facKeep || !extra.some(e => (r.x1 + r.x2) / 2 > e[0] && (r.x1 + r.x2) / 2 < e[1] && (r.z1 + r.z2) / 2 > e[2] && (r.z1 + r.z2) / 2 < e[3])); }
  // 옛 시설 안 물건 정리: 스위치 · 화장실 표시는 새로 만든다, 나머지는 새 위치로
  const inZone = (p, Z) => p.floor === 0 && Math.abs(p.x - Z.cx) < Z.W / 2 + .8 && Math.abs(p.z - Z.cz) < Z.D / 2 + .8;
  world.props = world.props.filter(p => !(ids.some(k => inZone(p, ZONES[k])) && (p.k === 'light_switch' || (p.k === 'campus_wc' && !inZone(p, ZONES.dorm)))));
  const audB = new Fac(ctx, ZONES.aud, { id: 'aud', name: '대강당', levels: 1, H: AUD_D.EAVE }); audB.doorY = AUD_D.Y;   // 대강당 재건축 (v563): 현관 · 로비가 1.2m 높다
  const built = { dorm: buildDorm(ctx, ZONES.dorm), union: buildUnion(ctx, ZONES.union), library: buildLibrary2(new Fac(ctx, ZONES.library, { id: 'library', name: '중앙학술정보관', levels: 2 }), { LITE, exitMat: EXIT_MAT() }), hist: buildHist2(new Fac(ctx, ZONES.hist, { id: 'hist', name: '역사관', levels: 2 }), { LITE }), astro: buildAstro2(new Fac(ctx, ZONES.astro, { id: 'astro', name: '과학천문관', levels: 2 }), { LITE }), aud: buildAud2(audB, { LITE, exitMat: EXIT_MAT() }) };
  // 시설 실사 GLB 소품: 건물 묶음(FAC_*) 안에 이름별 InstancedMesh 로 (옛 터 정리 again() 은 facNew 묶음을 건드리지 않는다)
  window.__facModels = Promise.all(Object.values(built).map(({ B }) => Promise.all([B.models.length ? placeModels(B.g, B.models, { shadows: false }) : null, B.ready])));
  const place = (p, B, a) => { const [x, z, y, lvl, extra] = a; B.prop(p, x, z, y, lvl || 0); if (extra) Object.assign(p, extra); if (p.mesh) { p.mesh.position.set(p.x, p.y, p.z); } };
  for (const id of ['dorm', 'union', 'library', 'hist', 'astro']) { const { B, anchors } = built[id];
    world.props.forEach(p => { if (p.floor === 0 && p.k && anchors[p.k] && inZone(p, ZONES[id])) place(p, B, anchors[p.k]); }); }
  // 대강당: 단상 콘솔 → 무대 연단, 명찰 → 객석 4줄, 테이프 → 조정실 조작대 끝, 숨는 자리 → 무대 막 뒤 (자리는 audPlan ANCHORS [x, z, 높이])
  { const Z = ZONES.aud; world.props.filter(p => p.kind === 'fz' && inZone(p, Z)).forEach(p => { const lab = p.label || '', con = /콘솔|단상/.test(lab), a = con ? AUD_AT.lectern : /명찰/.test(lab) ? AUD_AT.tag : /테이프/.test(lab) ? AUD_AT.tape04 : null; if (!a) return;
      const x = Z.cx + a[0], z = Z.cz + a[1]; if (p.mesh) { p.mesh.position.x += x - p.x; p.mesh.position.z += z - p.z; p.mesh.position.y += a[2] - (p.y ?? a[2]); if (con) p.mesh.visible = false; } p.x = x; p.z = z; p.y = a[2]; });   // 옛 연설대 상자는 감춘다 (새 연단이 같은 조사 지점)
    (world.lockers || []).forEach(l => { if (l.floor === 0 && inZone(l, Z)) { l.x = Z.cx + AUD_AT.curtain[0]; l.z = Z.cz + AUD_AT.curtain[1]; l.y = AUD_AT.curtain[2] + .05; } }); }
  // 급식실 · 체육관 · 수영장: 터를 걷고 새로 짓는다
  const ext = [];
  { const kill2 = demolishExterior(ctx, [OLD_ZONES.cafe, OLD_ZONES.pool]); ext.push(kill2); }
  ext.push(demolish(ctx, [{ cx: CAFE_SITE.cx, cz: 8.9, W: 12.6, D: 31 }], keepMesh).removed);   // 급식실 터 + 북쪽 검수 마당 (z -8.6 ~ 26.4)
  const cafe = buildCafe2(new Fac(ctx, ZONES.cafe, { id: 'cafe', name: '급식실', levels: 1, H: CAFE_D.H }), { LITE, exitMat: EXIT_MAT() });   // 급식실 재건축 (v558): 걸어 들어가는 진짜 건물
  window.__facModels = Promise.all([window.__facModels, cafe.B.models.length ? placeModels(cafe.B.g, cafe.B.models, { shadows: false }) : null, cafe.B.ready]); built.cafe = cafe;
  // 체육관 · 수영장 재건축 (v562): 걸어 들어가는 진짜 건물. 철거 범위는 demolish 가 사방 2m 를 더하므로 그만큼 줄여 적는다 (수영장은 현관 · 비상구 계단까지)
  ext.push(demolish(ctx, [{ cx: GYM_SITE.cx, cz: GYM_SITE.cz, W: GYM_SITE.W - 2, D: GYM_SITE.D - 2 }, { cx: 53.7, cz: -56.6, W: 23.4, D: 40.2 }], keepMesh).removed);
  const gymB = new Fac(ctx, ZONES.gym, { id: 'gym', name: '체육관', levels: 1, H: GYM_D.RIDGE }), poolB = new Fac(ctx, ZONES.pool, { id: 'pool', name: '수영장', levels: 1, H: POOL_D.RIDGE }); poolB.doorY = POOL_D.Y;   // 수영장 현관은 1.2m 높은 바닥에 있다
  built.gym = buildGym2(gymB, { LITE, exitMat: EXIT_MAT() }); built.pool = buildPool2(poolB, { LITE, exitMat: EXIT_MAT() });
  window.__facModels = Promise.all([window.__facModels, ...[gymB, poolB].map(B => Promise.all([B.models.length ? placeModels(B.g, B.models, { shadows: false }) : null, B.ready]))]);
  const rt = retexture(floors[4], { F: 'F05', W: 'W04', C: 'C04' });   // 지하 B1: 새 건물 설비층 마감 (에폭시 콘크리트 바닥 · 도장 블록벽 · 노출 설비 천장)
  built.b1 = buildB1Fac(new Fac(ctx, B1_SITE, { id: 'b1', name: '본관 지하', levels: 1, H: B1_D.H }), { LITE });   // 본관 지하 1층 재설계 (v559)
  world.facKits = Object.values(built).map(q => q && q.B).filter(B => B && B.models);   // 놓은 모형 목록 (충돌 모양 맞추기 · 구르는 물건 — colliders.js · physProps.js)
  try { installFacilityDetail2(ctx); } catch (e) { console.warn('[facility detail2]', e); }
  window.__facilityRebuild = { removed: res.removed, ext, retextured: rt, ms: Math.round(performance.now() - t0) };
  // 나중에 불러오는 모델(GLB)이 옛 터에 다시 나타나면 걷어 낸다
  //   씬 전체 판정을 다시 돌리면 수 초씩 멈췄다 → 설치 뒤 새로 생긴 메시(기존 묶음 안에 비동기로 붙은 GLB 포함)만 골라 본다
  const seen = new WeakSet(); scene.traverse(o => seen.add(o));
  const keepNew = o => { for (let a = o; a; a = a.parent) if (a.userData && (a.userData.facNew || a.userData.facKeep)) return true; return false; };
  const again = () => { const live = new Set(); [...(world.props || []), ...(world.items || [])].forEach(p => { for (const k of Object.keys(p)) { const o = p[k]; if (o && o.isObject3D && k !== 'parent') o.traverse(c => live.add(c)); } if (p.anim && p.anim.g) p.anim.g.traverse(c => live.add(c)); });   // 물건에 딸린 모든 모형(대역 녹음기 visMesh 등)을 살린다 — 예전엔 p.mesh 만 봐서 지워졌다   // 게임이 나중에 놓은 조사 소품 · 아이템은 건드리지 않는다
    const fresh = []; scene.traverse(o => { if (seen.has(o)) return; seen.add(o); if ((o.isMesh || o.isSprite || o.isLight) && !o.isSkinnedMesh && !live.has(o) && !keepNew(o)) fresh.push(o); }); if (!fresh.length) return;
    const tmp = { scene: { children: fresh, updateMatrixWorld: () => fresh.forEach(c => c.updateMatrixWorld(true)) }, floors, world }; demolish(tmp, zones, keepMesh, false); };
  [4000, 12000, 30000, 70000].forEach(ms => idleTimeout(again, ms));
  // 새 가구(객석 줄 · 진열장)가 옛 조사 지점 위에 놓여 다가설 자리가 없어진 경우 → 가까운 빈 바닥으로 옮긴다
  const rescue = () => { const C = floors[0].col || [], R = .3;
    const free = (x, z) => !C.some(c => !c.off && !(c.h != null && c.h <= .34) && !(c.y0 != null && c.y0 > 1.5) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
    const near = (x, z) => { for (const rr of [.5, .7, .9, 1.1, 1.3]) for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; if (free(x + Math.cos(an) * rr, z + Math.sin(an) * rr)) return true; } return false; };
    const inZ = (x, z) => !inGym(x, z) && !inAud(x, z) && zones.some(Z => Math.abs(x - Z.cx) < Z.W / 2 && Math.abs(z - Z.cz) < Z.D / 2);
    const fix = (o, get, set) => { const [x, z] = get(); if (!inZ(x, z) || near(x, z)) return;
      for (let d = .2; d < 4; d += .2) for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, nx = x + Math.cos(an) * d, nz = z + Math.sin(an) * d; if (free(nx, nz) && near(nx, nz)) { set(nx - x, nz - z); return; } } };
    (world.props || []).forEach(p => { if (p.floor !== 0 || (p.y ?? 0) > 3.2) return; fix(p, () => [p.x, p.z], (dx, dz) => { p.x += dx; p.z += dz; if (p.mesh) { p.mesh.position.x += dx; p.mesh.position.z += dz; } }); });
    (world.items || []).forEach(i => { if (i.floor !== 0 || !i.pos || i.pos.y > 3.2) return; fix(i, () => [i.pos.x, i.pos.z], (dx, dz) => { i.pos.x += dx; i.pos.z += dz; if (i.mesh) { i.mesh.position.x += dx; i.mesh.position.z += dz; } }); }); };
  [3000, 15000].forEach(ms => setTimeout(rescue, ms));
  return built;
}
// 급식실 · 수영장의 맨 처음 자리에 남은 옛 외관 (바깥 0층 메시) 만 걷어 낸다
function demolishExterior(ctx, zones) {
  const { scene, floors } = ctx, v = new THREE.Vector3(), bb = new THREE.Box3(), sz = new THREE.Vector3(); let n = 0;
  const inner = new Set(); [5, 6, 7].forEach(f => { const F = floors[f]; if (F) { inner.add(F.interior); if (F.shell) inner.add(F.shell); } });
  const kill = [];
  const walk = o => { if (inner.has(o) || o.isCamera || o.isSkinnedMesh || (o.userData && (o.userData.facNew || o.userData.facKeep))) return;
    if (o.isMesh && !o.isInstancedMesh) { bb.setFromObject(o); if (bb.isEmpty()) return; bb.getSize(sz); bb.getCenter(v);
      const Z = zones.find(Z => v.x > Z.cx - Z.W / 2 - .6 && v.x < Z.cx + Z.W / 2 + .6 && v.z > Z.cz - Z.D / 2 - .6 && v.z < Z.cz + Z.D / 2 + .6);
      if (Z && sz.x < Z.W + 8 && sz.z < Z.D + 8 && bb.max.y > .3 && bb.min.y > -1 && bb.max.y < 12) kill.push(o); return; }   // 옛 외벽 통짜 메시는 구역보다 조금 크다(예: 급식실 18.8 × 18.9m) — 가운데가 구역 안이면 걷는다
    for (let i = o.children.length - 1; i >= 0; i--) walk(o.children[i]); };
  scene.children.forEach(walk); kill.forEach(o => { o.parent && o.parent.remove(o); n++; });
  return n;
}
