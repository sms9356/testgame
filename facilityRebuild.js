// 캠퍼스 8개 시설 재건축 (사용자 제공 「서린고 8개 시설 종합 콘셉트 설계」 PDF · 시설 면적 일람 · 가구/설비 일람 · 재질/벽지/천장 코드 CSV)
//   본관 · 별관을 뺀 예전 건물(청운학사 · 학생회관 · 대강당 · 분리수거/소각장 · 과학천문관 · 역사관)은 터(외곽 치수 그대로)의 메시 · 충돌 상자 · 조명을 걷어 내고 새로 짓는다.
//   급식실 · 수영장은 실내가 따로 된 층(6 · 7층 공간)이라 퀘스트 장치(배수구 · 냉동창고 · 철문)를 살리고, 바깥 건물을 새로 짓고 실내 마감을 재질 코드로 바꾼다.
//   공통: 남측 중앙 출입구 · 북측/남측 실 + 가운데 복도 · 2층 건물은 직선 계단 · 600×600 T-bar 천장 · 2구 형광등 · 벽돌/철근콘크리트 외장
//   재질: F-01 ~ F-05 바닥 · W-01 ~ W-05 벽 · C-01 ~ C-04 천장 (assets/tex/fac_* · 미터 단위 UV — v546: tools/tex/building_mats.py 가 Poly Haven CC0 스캔 + 규격 타일 · 텍스를 굽는다)
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { whenIdle, idleTimeout, idleInterval, setIdleProbe } from './idleTasks.js?v=552';
import { pbr } from './tex.js?v=552';
import { placeModels } from './rebuild/models.js?v=552';
import * as PT from './rebuild/periodTex.js?v=552';
import { installFacilityDetail2 } from './facilityDetail2.js?v=552';
import { clutterKit, hsh, setSeats } from './decorKit.js?v=552';   // 본관 · 별관과 같은 시대 재질 (데코타일 · 인조석 · 걸레받이 · 외벽 풍화) — 모듈 캐시로 한 벌만 만든다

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
    FABRIC: [PM(0x2c3e5e, .95), 1], RED: [PM(0x7a1820, .9), 1], VELVET: [PM(0x6a1018, .95), 1], MATTRESS: [PM(0xd8d4c6, .9), 1], BLANKET: [PM(0x54708a, .95), 1],
    WHITE: [PM(0xeeeeea, .5), 1], PORC: [PM(0xf4f4f0, .2, .05), 1], HDPE_B: [PM(0x2e5aa8, .6), 1], HDPE_G: [PM(0x2e8a4a, .6), 1], HDPE_Y: [PM(0xd8b820, .6), 1], HDPE_GR: [PM(0x6a6e70, .6), 1],
    DECO: [PT.MAT.deco(), 2.4], SKIRT: [PT.MAT.skirt(), 1], STREAK: [PT.MAT.streak(), 1], GRIME: [PT.MAT.grime(), 1],   // 2008 교실 · 사무실 PVC 데코타일 · 진회녹색 걸레받이 · 빗물 자국 · 밑동 때
    TERR: [PT.shared('fac_terr', () => { const L = c => { const t = TL.load(`assets/tex/terrazzo_${c}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c === 'map') t.colorSpace = THREE.SRGBColorSpace; return t; }; return new THREE.MeshStandardMaterial({ map: L('map'), normalMap: L('normal'), normalScale: new THREE.Vector2(.6, .6), roughnessMap: L('rough'), roughness: .7 }); }), 2.4],   // 복도 · 로비 인조석 (본관과 같은 재질 객체)

    FRAME: [PM(0x3a4046, .45, .6), 1], SASH: [PM(0xd6dadd, .32, .55), 1], GRILLE: [PM(0xe9e9e4, .5, .35), 1], PVC: [PM(0x9fa3a3, .55, .1), 1], ACU: [PM(0xe4e4de, .5, .15), 1], TRIM: [PM(0xf2eee4, .78), 1], ALU: [PM(0xb8bcc0, .35, .8), 1], REFRACT: [PM(0x6a5446, .95), 1], SOOT: [PM(0x1a1614, .95), 1], PANEL: [PM(0xd8d2c4, .8), 1], CORK: [PM(0x9a7448, .95), 1],
    HOUSING: [PM(0xe8e8e4, .5, .2), 1], BRASS: [PM(0xb08a3a, .4, .7), 1], TOWEL: [PM(0xd8c8a0, .95), 1], SHOE: [PM(0xe4e2dc, .8), 1], GREEN: [PM(0x2e5a3a, .7), 1], BOARD: [PM(0x24382e, .85), 1], DOME: [PM(0xc8ccd0, .35, .7), 1], TEAL: [PM(0x2c7a8a, .5, .2), 1],
  };
  for (const [k, sf] of Object.entries({ F01: 'tile', F02: 'wood', F03: 'wood', F04: 'ceramic', F05: 'concrete', CARPET: 'carpet', DECO: 'pvc', TERR: 'terrazzo', GRANITE: 'stone', DARKWOOD: 'stage', CHECKER: 'metal', RUBBER: 'rubber' })) if (LIB[k] && !LIB[k][0].userData.surface) LIB[k][0].userData.surface = sf;   // 발소리 재질 태그 (footSurface.js)
  return LIB;
}
const GLASS = () => new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: .06, metalness: .3, transparent: true, opacity: .32, depthWrite: false });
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
// 손글씨 포스터 (세로 전지 · 매직): 제목 + 줄 몇 개 — 압정 네 귀퉁이
function posterTex(title, lines, bg, fg) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 500; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 360, 500); g.fillStyle = fg; g.textAlign = 'center'; g.font = 'bold 58px "Noto Sans KR", sans-serif'; g.fillText(title, 180, 90, 330);
  g.fillRect(40, 118, 280, 5); g.font = '500 36px "Noto Sans KR", sans-serif'; lines.forEach((t, i) => g.fillText(t, 180, 190 + i * 70, 320));
  g.fillStyle = '#c03030'; [[14, 14], [346, 14], [14, 486], [346, 486]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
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
  dorm: { cx: -86, cz: -42, W: 22, D: 14 }, union: { cx: -88, cz: 42, W: 22, D: 14 }, aud: { cx: -50, cz: 41.8, W: 18, D: 24 },   // 운동장 서남쪽 (본관에서 운동장 전망이 트이게 — 예전 38, 24)
  astro: { cx: -88, cz: 14, W: 20, D: 16 }, hist: { cx: -88, cz: -16, W: 15.6, D: 10.6 },
  cafe: { cx: -61, cz: 13, W: 12.5, D: 18 }, pool: { cx: 58, cz: 35, W: 14, D: 20 }, gym: { cx: 84, cz: -39, W: 20, D: 22 },   // 체육관: 벽 없이 창틀 · 창만 떠 있던 옛 골조 → 새 외관 (실내는 5층 공간)   // 급식실: 운동장 서쪽 · 동측(운동장 쪽) 현관 — 예전 -39, 18.75
};
// 옛 자리 (걷어 낼 터)
const OLD_ZONES = { aud: { cx: -25, cz: -48, W: 18, D: 26 }, aud2: { cx: 38, cz: 24, W: 18, D: 26 }, cafe: { cx: -39, cz: 18.75, W: 18, D: 12.5 }, recy: { cx: 84, cz: 15, W: 16, D: 11 }, astro: { cx: 84, cz: -34, W: 20, D: 16 }, hist: { cx: 84, cz: -11, W: 15.6, D: 10.6 }, pool: { cx: -41, cz: 41, W: 14, D: 20 } };
export const FACILITY_ZONES = ZONES;
export const TWO_STORY = ['dorm', 'union', 'astro', 'hist'].map(k => ZONES[k]);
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
    this.g = new THREE.Group(); this.g.name = 'FAC_' + o.id; this.g.userData.facNew = true; this.g.userData.rbKeep = true; this.g.userData.dynamic = true;
    ctx.scene.add(this.g);
    this.buckets = {}; this.lamps = {}; this.glass = []; this.L = lib(); this.models = [];
    this.x0 = Z.cx - Z.W / 2; this.x1 = Z.cx + Z.W / 2; this.z0 = Z.cz - Z.D / 2; this.z1 = Z.cz + Z.D / 2;
    this.H = o.H || this.levels * FH;
    this.g.userData.facBox = { x0: this.x0, x1: this.x1, z0: this.z0, z1: this.z1, H: this.H, fh: FH };   // lateBatch 실내 컬링: 외벽 상자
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
  seat(x, y, z, yaw, kind) { (this.seats ||= []).push({ x: this.wx(x), y, z: this.wz(z), wy: y, floor: 0, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), kind, building: this.o.name || this.o.id }); }
  // 생활감 (정점 색 한 메시 · 그림자 없음 · 시설당 드로콜 1): 책상 · 식탁 위 위치 해시 소품 — 책 · 공책 · 컵 · 펜꽂이 · 폴더폰
  clut() { return this.ck ||= clutterKit('fac_' + this.o.id + '_clutter'); }
  topClutter(x, y, z, w, d, ry, kind) { const K = this.clut(); if (K.lite) return; const c = Math.cos(ry), s = Math.sin(ry), h = k => hsh(this.wx(x), this.wz(z), k), P = (lx, lz) => [this.wx(x + lx * c + lz * s), this.wz(z - lx * s + lz * c)];
    const BK = [0x2f4f8a, 0x8a2f2f, 0x2f7a4a, 0xd8c690, 0x6a4a8a, 0xc87830];
    if (h(1) < .65) { let yy = y; const [bx, bz] = P((h(2) - .5) * w * .5, (h(3) - .5) * d * .3); for (let k = 0; k < 1 + (h(4) * 3 | 0); k++) { const t = .015 + h(5 + k) * .02; K.box(.19, t, .26, BK[(h(9 + k) * 6) | 0], bx, yy, bz, ry + (h(12 + k) - .5) * .5); yy += t; } }
    if (h(20) < (kind === 'table' ? .7 : .4)) { const [cx, cz] = P((h(21) - .5) * w * .7, (h(22) - .5) * d * .5); K.cyl(.04, .035, .1, [0xf2eee4, 0x2a4a8a, 0xc8a040, 0xb8bcbe][(h(23) * 4) | 0], cx, y, cz, 10); }
    if (kind === 'desk' && h(30) < .45) { const [px, pz] = P(w / 2 - .12, -d / 2 + .12); K.cyl(.04, .04, .11, 0x3a3a3e, px, y, pz, 8); for (let k = 0; k < 3; k++) K.cyl(.005, .005, .15, [0x10308a, 0x101010, 0xc02020][k], px + (k - 1) * .015, y + .05, pz, 5); }
    if (h(40) < .12) { const [px, pz] = P((h(41) - .5) * w * .6, (h(42) - .5) * d * .4); K.box(.048, .018, .095, [0x1a1a1e, 0xb8bcc4, 0x8a1e2a][(h(43) * 3) | 0], px, y, pz, h(44) * 3); }
    if (h(50) < .3) { const [px, pz] = P((h(51) - .5) * w * .5, (h(52) - .5) * d * .4); K.box(.21, .0015, .297, 0xf2efe4, px, y, pz, ry + (h(53) - .5) * 1.2); } }
  // 실사 GLB 소품 (assets/models — sf_ 팩 · Poly Haven): 자리만 기록하고 installFacilityRebuild 가 이름별 InstancedMesh 로 붙인다
  model(name, x, y, z, ry = 0, s = 1) { this.models.push({ name, x: this.wx(x), y, z: this.wz(z), ry, s }); if (name === 'sf_sofa') { const c = Math.cos(ry), sn = Math.sin(ry); for (const a of [-.6, 0, .6]) this.seat(x + a * c, y + .45, z - a * sn, ry + Math.PI, 'sofa'); } }
  // 충돌: lvl 0/1 (2층 건물은 층마다 높이 범위를 나눈다), h 가 있으면 올라설 수 있는 가구
  col(x1, x2, z1, z2, o = {}) {
    const r = { x1: this.wx(Math.min(x1, x2)), x2: this.wx(Math.max(x1, x2)), z1: this.wz(Math.min(z1, z2)), z2: this.wz(Math.max(z1, z2)) }, lvl = o.lvl || 0, F0 = this.ctx.floors[0];
    if (o.h != null) r.h = lvl * FH + o.h;
    if (this.levels > 1) { if (lvl === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = lvl * FH - .1; }
    F0.col.push(r); if (o.h == null && this.levels === 1 && o.wall !== false) F0.walls.push(r);
    return r;
  }
  lamp(x, z, lvl = 0, y = null, rot = 0) {
    const yy = y ?? (lvl * FH + CEIL - .04);
    this.box(rot ? .32 : 1.26, .07, rot ? 1.26 : .32, 'HOUSING', x, yy, z);
    const g = new THREE.BoxGeometry(rot ? .22 : 1.18, .02, rot ? 1.18 : .22); g.translate(this.wx(x), yy - .045, this.wz(z)); (this.lamps[lvl] ||= []).push(g);
    (this.g.userData.lampPts ||= []).push({ x: this.wx(x), y: yy - .1, z: this.wz(z), lvl });   // 전기 배선(electrical.js): 등기구 자리 → 조명 풀 점조명
  }
  prop(p, x, z, y, lvl = 0) { p.floor = 0; p.x = this.wx(x); p.z = this.wz(z); p.y = lvl * FH + y; if (lvl > 0) p.minSh = undefined; return p; }
  // 형광등 스위치: 같은 층 형광등(emissive) 을 끄고 켠다 (game.js light_switch 처리와 같은 sw 구조)
  addSwitch(x, z, ry, lvl, label) {
    const nx = Math.sin(ry), nz = Math.cos(ry), y0 = lvl * FH;
    // 스위치 판 · 로커 키는 electrical.js 가 그린다 (1.2m · 출입문 옆)
    const rect = { x1: this.x0, x2: this.x1, z1: this.z0, z2: this.z1, y1: y0, y2: y0 + FH - .2 };
    this.ctx.world.props.push({ kind: 'robj', k: 'light_switch', t: 'fac', floor: 0, x: this.wx(x + nx * .45), z: this.wz(z + nz * .45), y: y0 + 1.2, r: 1.5, label: label + ' 끄기', sw: { grp: this.g, rect, on: true, base: label, bName: this.o.name || this.o.id, bid: this.o.id, lvl, pose: { x: this.wx(x), y: y0 + 1.2, z: this.wz(z), nx, nz } } });
  }
  finish() {
    if (this.ck) { this.ck.finish(this.g); this.ck = null; } if (this.seats) setSeats('fac:' + this.o.id, this.seats);
    const mats = this.L;
    for (const [k, list] of Object.entries(this.buckets)) {
      if (!list.length) continue;
      const g = mergeGeometries(list.map(q => q.index ? q : q), false); if (!g) { console.warn('[fac] merge fail', k); continue; }
      g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats[k][0]); m.name = this.o.id + '_' + k; m.userData.dynamic = true; m.castShadow = !/^(F0|C0|W0|SLAB|ROOF|CARPET|DECO|TERR|STREAK|GRIME)/.test(k); m.receiveShadow = true; this.g.add(m);
    }
    for (const [lvl, list] of Object.entries(this.lamps)) {
      const g = mergeGeometries(list, false); g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); c.y = +lvl * FH + CEIL - .1; g.translate(-c.x, -c.y, -c.z);
      const m = new THREE.Mesh(g, LAMP_ON()); m.position.copy(c); m.userData.dynamic = true; this.g.add(m);
    }
    this.buckets = {}; this.lamps = {};
  }
}

// ── 공통 시공: 실(방) 하나 = 바닥 · 천장 · 사방 벽 라이너(실 쪽 마감) ──
//   r = { name, x1, x2, z1, z2 (로컬), lvl, F, W, C, ceil, gaps: { N:[[a,b,h]], S, W, E } }
function room(B, r) {
  const y0 = r.lvl * FH, ch = r.ceil ?? CEIL, w = r.x2 - r.x1, d = r.z2 - r.z1, cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2;
  if (!r.noFloor) B.plane(w, d, r.F, cx, y0 + .025, cz);
  if (!r.noCeil && r.stair) {   // 계단실 천장: 계단이 지나가는 구멍을 남긴다 (통째로 덮어 계단을 오르면 천장을 뚫고 지나갔다)
    const h = stairHoleOf(r), P = (x1, x2, z1, z2) => { if (x2 - x1 > .02 && z2 - z1 > .02) B.plane(x2 - x1, z2 - z1, r.C, (x1 + x2) / 2, y0 + ch, (z1 + z2) / 2, { up: false }); };
    P(r.x1, r.x2, h.z2, r.z2); P(r.x1, h.x1, r.z1, h.z2); P(h.x2, r.x2, r.z1, h.z2);
  } else if (!r.noCeil) B.plane(w, d, r.C, cx, y0 + ch, cz, { up: false });
  const side = (dir, a1, a2, fixed) => {   // 벽 라이너 한 면 (gaps 는 구멍 [a,b,높이])
    const gaps = (r.gaps && r.gaps[dir] || []).slice().sort((p, q) => p[0] - q[0]); let a = a1;
    const seg = (p, q, yb, yt) => { if (q - p < .02 || yt - yb < .02) return; const L = q - p, m = (p + q) / 2, hh = yt - yb;
      if (dir === 'N') B.box(L, hh, LIN, r.W, m, y0 + yb + hh / 2, fixed + LIN / 2); else if (dir === 'S') B.box(L, hh, LIN, r.W, m, y0 + yb + hh / 2, fixed - LIN / 2);
      else if (dir === 'W') B.box(LIN, hh, L, r.W, fixed + LIN / 2, y0 + yb + hh / 2, m); else B.box(LIN, hh, L, r.W, fixed - LIN / 2, y0 + yb + hh / 2, m); };
    for (const [p, q, gh] of gaps) { seg(a, p, 0, ch); seg(p, q, gh ?? 2.1, ch); a = q; }
    seg(a, a2, 0, ch);
    // 걸레받이 (높이 10cm)
    if (!r.noBase && r.W !== 'W05') { let b = a1; for (const [p, q] of gaps) { baseb(B, dir, b, p, fixed, y0); b = q; } baseb(B, dir, b, a2, fixed, y0); }
  };
  side('N', r.x1, r.x2, r.z1); side('S', r.x1, r.x2, r.z2); side('W', r.z1, r.z2, r.x1); side('E', r.z1, r.z2, r.x2);
}
function baseb(B, dir, p, q, fixed, y0) { if (q - p < .05) return; const L = q - p, m = (p + q) / 2, o = LIN + .012, H = .12;   // 진회녹색 PVC 걸레받이 12cm (본관과 같은 재질)
  if (dir === 'N') B.box(L, H, .024, 'SKIRT', m, y0 + H / 2, fixed + o); else if (dir === 'S') B.box(L, H, .024, 'SKIRT', m, y0 + H / 2, fixed - o);
  else if (dir === 'W') B.box(.024, H, L, 'SKIRT', fixed + o, y0 + H / 2, m); else B.box(.024, H, L, 'SKIRT', fixed - o, y0 + H / 2, m); }

// 문틀 + 여닫는 문짝 (닫힌 채 시작 · [E] 로 연다 — 예전엔 열린 채 고정된 장식이라 닫을 수 없었다). open: 열리는 쪽(실 방향) 부호 · 0 이면 문틀만
function doorway(B, axis, at, a, b, lvl, open = 1, leafMat = 'DARKWOOD') {
  const y0 = lvl * FH, w = b - a, m = (a + b) / 2;
  if (axis === 'z') { B.box(.06, 2.12, .2, 'FRAME', a, y0 + 1.06, at); B.box(.06, 2.12, .2, 'FRAME', b, y0 + 1.06, at); B.box(w + .12, .08, .2, 'FRAME', m, y0 + 2.14, at); }
  else { B.box(.2, 2.12, .06, 'FRAME', at, y0 + 1.06, a); B.box(.2, 2.12, .06, 'FRAME', at, y0 + 1.06, b); B.box(.2, .08, w + .12, 'FRAME', at, y0 + 2.14, m); }
  if (!open) return;
  const sgn = Math.sign(open), L = B.L[leafMat][0], lw = w - .06;
  const pivot = new THREE.Group(); pivot.userData.dynamic = true; B.g.add(pivot);
  if (axis === 'z') pivot.position.set(B.wx(a + .03), y0, B.wz(at)); else pivot.position.set(B.wx(at), y0, B.wz(a + .03));
  const leaf = new THREE.Mesh(axis === 'z' ? new THREE.BoxGeometry(lw, 2.04, .045) : new THREE.BoxGeometry(.045, 2.04, lw), L); leaf.castShadow = true; leaf.receiveShadow = true;
  axis === 'z' ? leaf.position.set(lw / 2, 1.03, 0) : leaf.position.set(0, 1.03, lw / 2); pivot.add(leaf);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .14), B.L.CHROME[0]); axis === 'z' ? knob.position.set(lw - .1, 1.0, 0) : (knob.rotation.y = Math.PI / 2, knob.position.set(0, 1.0, lw - .1)); pivot.add(knob);
  const c = B.col(0, 0, 0, 0, { lvl });   // 문짝 충돌 (닫힘: 구멍을 막는다 · 열림: 문짝이 벽에 붙은 자리)
  const D = { pivot, col: c, open: false, t: 0, target: 0,
    sync() { const ang = (axis === 'z' ? 1 : -1) * sgn * Math.PI / 2 * this.t; pivot.rotation.y = ang;
      const vx = axis === 'z' ? lw : 0, vz = axis === 'z' ? 0 : lw, cs = Math.cos(ang), sn = Math.sin(ang), hx = pivot.position.x, hz = pivot.position.z, ex = hx + vx * cs + vz * sn, ez = hz - vx * sn + vz * cs;
      c.x1 = Math.min(hx, ex) - .04; c.x2 = Math.max(hx, ex) + .04; c.z1 = Math.min(hz, ez) - .04; c.z2 = Math.max(hz, ez) + .04; } };
  D.sync();
  const px = axis === 'z' ? B.wx(m) : B.wx(at), pz = axis === 'z' ? B.wz(at) : B.wz(m);
  B.ctx.world.props.push({ kind: 'robj', k: 'fac_door', t: 'fac', floor: 0, x: px, z: pz, y: y0 + 1.1, r: 1.6, label: '문 열기', fdoor: D });
  (B.ctx.world.facDoors ||= []).push(D);
}

// ── 평면 생성: 북측 실 열 · 복도 · 남측 실 열 (위 → 아래), 남측 가운데 현관 ──
//   spec.N / spec.S = [{ name, w, fin:'gen'|'wet'|'dorm'|'exh'|'ind', door:x(로컬 실 안 상대 위치 0~1) , lobby, stair, stairTop, open }]
const FIN = { gen: ['F01', 'W01', 'C01'], wet: ['F04', 'W05', 'C03'], dorm: ['F02', 'W03', 'C01'], exh: ['F01', 'W02', 'C01'], read: ['F02', 'W01', 'C01'], ind: ['F05', 'W04', 'C04'], aud: ['F03', 'W01', 'C02'] };
function layoutLevel(B, lvl, spec) {
  const { W, D } = B.Z, hx = W / 2 - WALL_T, hz = D / 2 - WALL_T, [c0, c1] = spec.corr, rooms = [];
  const row = (list, z1, z2, north) => { let x = -W / 2 + WALL_T; const tot = list.reduce((s, q) => s + q.w, 0), k = (W - 2 * WALL_T) / tot;
    list.forEach((q, i) => { const w = q.w * k, r = { ...q, x1: x, x2: x + w, z1, z2, lvl, north }; x += w; rooms.push(r); }); };
  row(spec.N, -hz, c0 - .06, true); row(spec.S, c1 + .06, hz, false);
  const corr = { name: spec.corrName || '복도', x1: -hx, x2: hx, z1: c0 + .06, z2: c1 - .06, lvl, fin: spec.corrFin || 'gen', corridor: true }; rooms.push(corr);
  // 구멍: 실 ↔ 복도 문 (1.0m), 로비는 복도 쪽 전면 개방, 현관은 남쪽 외벽 2.0m
  rooms.forEach(r => { r.gaps = { N: [], S: [], W: [], E: [] }; const f = FIN[r.fin || 'gen']; r.F = r.F || ((r.fin || 'gen') === 'gen' ? (r.corridor || r.lobby ? 'TERR' : 'DECO') : f[0]); r.W = r.W || f[1]; r.C = r.C || f[2]; });   // 일반 실: 본관 교실과 같은 데코타일 · 복도 · 로비: 인조석
  const doorW = 1.0;
  rooms.filter(r => !r.corridor).forEach(r => {
    const dir = r.north ? 'S' : 'N', cd = r.north ? 'N' : 'S';
    if (r.lobby || r.open) { const p = r.x1 + .15, q = r.x2 - .15; r.gaps[dir].push([p, q, CEIL - .2]); corr.gaps[cd].push([p, q, CEIL - .2]); }
    else { const dx = r.x1 + (r.x2 - r.x1) * (r.door ?? .5); const p = Math.max(r.x1 + .25, dx - doorW / 2), q = Math.min(r.x2 - .25, p + doorW);
      r.gaps[dir].push([p, q, 2.1]); corr.gaps[cd].push([p, q, 2.1]); r.doorAt = [p, q]; doorway(B, 'z', r.north ? r.z2 + .06 : r.z1 - .06, p, q, lvl, .9); }
    if (r.lobby && lvl === 0) r.gaps.S.push([-1.0, 1.0, 2.4]);   // 현관 (남측 외벽 가운데)
    if (r.stair && lvl === 0) stairFlight(B, r);
    if (r.stairTop) r.stairHole = stairHoleOf(r);
  });
  // 충돌: 실 사이 칸막이 (x 경계), 복도 벽 (문 구멍 제외)
  const L = { lvl };
  const segCols = (list, north) => { for (let i = 0; i < list.length - 1; i++) { const a = rooms.find(r => r === list[i]); } };
  const rowRooms = n => rooms.filter(r => !r.corridor && r.north === n);
  [true, false].forEach(n => { const rr = rowRooms(n); for (let i = 0; i < rr.length - 1; i++) B.col(rr[i].x2 - .08, rr[i].x2 + .08, rr[i].z1, rr[i].z2, L);
    const zw = n ? c0 : c1; let a = -hx; const gaps = rr.flatMap(r => r.gaps[n ? 'S' : 'N']).sort((p, q) => p[0] - q[0]);
    for (const [p, q] of gaps) { if (p - a > .02) B.col(a, p, zw - .08, zw + .08, L); a = q; } if (hx - a > .02) B.col(a, hx, zw - .08, zw + .08, L); });
  return rooms;
}
// 직선 계단: 실 북쪽 벽을 따라 동쪽으로 오른다 (단 높이 0.2m × 18단 · 디딤판 0.28m · 폭 1.3m)
const ST_N = 18, ST_RUN = .28, ST_W = 1.3;
function stairFlight(B, r) {
  const sx = r.x1 + .35, z1 = r.z1 + .02, z2 = z1 + ST_W, rise = FH / ST_N;
  for (let i = 0; i < ST_N; i++) { const a = sx + i * ST_RUN, h = (i + 1) * rise;
    B.box(ST_RUN, h, ST_W, 'SLAB', a + ST_RUN / 2, h / 2, (z1 + z2) / 2); B.box(ST_RUN + .02, .025, ST_W, 'GRANITE', a + ST_RUN / 2, h + .012, (z1 + z2) / 2);
    B.box(ST_RUN + .02, .012, .05, 'RUBBER', a + ST_RUN - .03, h + .028, (z1 + z2) / 2, { ry: Math.PI / 2, tile: 1 });
    B.col(a, a + ST_RUN, z1, z2, { lvl: 0, h }); }
  // 난간 (남쪽 열린 면): 동자 기둥 + 손잡이 (경사)
  const len = ST_N * ST_RUN, ang = Math.atan2(FH, len);
  for (let i = 1; i < ST_N; i += 2) B.cyl(.016, .016, .9, 'STEEL', sx + i * ST_RUN + .14, (i + 1) * rise + .45, z2 + .02, { seg: 8 });
  B.box(Math.hypot(len, FH) + .2, .05, .06, 'DARKWOOD', sx + len / 2, FH / 2 + .95, z2 + .02, { rz: ang });
  B.col(sx + .6, sx + len, z2 - .02, z2 + .08, { lvl: 0, maxY: 3.3 });   // 계단 옆으로 떨어지지 않게 (1층에서는 계단 밑 벽)
  r.stairX = [sx, sx + len]; r.stairZ = [z1, z2];
}
function stairHoleOf(r) { const sx = r.x1 + .35; return { x1: sx - .05, x2: sx + ST_N * ST_RUN, z1: r.z1, z2: r.z1 + .02 + ST_W + .04 }; }

// 바깥 껍데기: 외벽(벽돌) · 기단 · 층 띠 · 처마 · 파라펫 · 창 · 현관 캐노피 · 간판 · 지붕 · 슬래브 충돌
function shell(B, o = {}) {
  const { W, D } = B.Z, H = B.H, t = WALL_T, hw = W / 2, hd = D / 2, ext = o.ext || 'PAINT';   // 본관 · 별관과 같은 미색 도장 외벽 (예전 적벽돌 → 학교 통일 외관)
  const doorGap = o.door ?? 2.0;
  // 외벽 (현관 구멍 포함) — 바깥 벽돌 · 안쪽은 실 라이너가 덮는다. side: 'S'(남측 가운데, 기본) | 'E'(동측 가운데)
  const E = o.side === 'E', C = (x1, x2, z1, z2) => { const r = B.col(x1, x2, z1, z2, { lvl: 0, maxY: 99 }); delete r.maxY; if (B.levels > 1) B.ctx.floors[0].walls.push(r); };
  B.box(W, H, t, ext, 0, H / 2, -hd + t / 2); B.box(t, H, D - 2 * t, ext, -hw + t / 2, H / 2, 0); C(-hw, hw, -hd, -hd + t); C(-hw, -hw + t, -hd, hd);
  let sw;
  if (!E) { B.box(t, H, D - 2 * t, ext, hw - t / 2, H / 2, 0); C(hw - t, hw, -hd, hd);
    sw = (W - doorGap) / 2; B.box(sw, H, t, ext, -hw + sw / 2, H / 2, hd - t / 2); B.box(sw, H, t, ext, hw - sw / 2, H / 2, hd - t / 2); B.box(doorGap, H - 2.4, t, ext, 0, 2.4 + (H - 2.4) / 2, hd - t / 2);
    C(-hw, -doorGap / 2, hd - t, hd); C(doorGap / 2, hw, hd - t, hd); }
  else { B.box(W, H, t, ext, 0, H / 2, hd - t / 2); C(-hw, hw, hd - t, hd); sw = (D - doorGap) / 2;
    B.box(t, H, sw - t, ext, hw - t / 2, H / 2, -hd + t + (sw - t) / 2); B.box(t, H, sw - t, ext, hw - t / 2, H / 2, hd - t - (sw - t) / 2); B.box(t, H - 2.4, doorGap, ext, hw - t / 2, 2.4 + (H - 2.4) / 2, 0);
    C(hw - t, hw, -hd, -doorGap / 2); C(hw - t, hw, doorGap / 2, hd); }
  // 기단 (화강석 0.6m) · 층 띠 · 처마 코니스 · 파라펫
  const ring = (y, h, out, mk, gap = 0) => {   // gap: 현관 면에서 문 폭만큼 비운다 (예전엔 띠가 출입구를 가로질렀다)
    const seg = (L, f) => { if (!gap) return f(L, 0); const a = L / 2 - gap / 2; f(a, -(gap / 2 + a / 2)); f(a, gap / 2 + a / 2); };
    B.box(W + 2 * out, h, out + .02, mk, 0, y, -hd - out / 2); B.box(out + .02, h, D + 2 * out, mk, -hw - out / 2, y, 0);
    if (E) { B.box(W + 2 * out, h, out + .02, mk, 0, y, hd + out / 2); seg(D + 2 * out, (l, c) => B.box(out + .02, h, l, mk, hw + out / 2, y, c)); }
    else { B.box(out + .02, h, D + 2 * out, mk, hw + out / 2, y, 0); seg(W + 2 * out, (l, c) => B.box(l, h, out + .02, mk, c, y, hd + out / 2)); } };
  // 2008 외관 리모델링: 화강석 기단 0.3m + 치장벽돌 하부 벽(창대 밑까지) — 출입구 폭은 비운다
  // 문틀 바깥 케이싱(양옆 .12m)까지 비운다 — 예전엔 기단 · 벽돌 띠 끝이 문틀과 5cm 어긋나 벽 단면이 보였다
  const jamb = doorGap + .24; ring(.15, .3, .05, 'GRANITE', jamb); ring(.575, .55, .03, 'BRICK', jamb);
  {   // 치장벽돌 위 밑동 흙때 · 백화 (투명 덧칠 — 벽돌 겉면 4mm 앞, 현관 폭은 비운다)
    const off = .043, gap = jamb, gp = (L, x, z, ry) => { const g = new THREE.PlaneGeometry(L, .55), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 2 + x * .13); B.geo(g, 'GRIME', x, .575, z, { ry }); };
    const side = (L, at, ry, cut) => { if (!cut) return at(L, 0, ry); const a = L / 2 - gap / 2; at(a, -(gap / 2 + a / 2), ry); at(a, gap / 2 + a / 2, ry); };
    side(W + .06, (L, u, ry) => gp(L, u, -hd - off, ry), Math.PI, false); side(W + .06, (L, u, ry) => gp(L, u, hd + off, ry), 0, !E);
    side(D + .06, (L, u, ry) => gp(L, -hw - off, u, ry), -Math.PI / 2, false); side(D + .06, (L, u, ry) => gp(L, hw + off, u, ry), Math.PI / 2, E);
  }
  for (let l = 1; l < B.levels; l++) ring(l * FH, .3, .06, 'BAND');   // 층 띠: 학교 상징 청록
  if (B.levels === 1) ring(H * .62, .26, .05, 'BAND', 4.6);   // 단층 창 위 띠: 현관 캐노피(폭 4.4) 양끝에서 멈춘다 (예전엔 캐노피를 뚫고 지나갔다)   // 단층(강당 · 식당): 창 위 청록 띠
  ring(H - .15, .3, .1, 'CONC');
  B.box(W + .3, .9, .18, 'CONC', 0, H + .45, -hd + .05); B.box(W + .3, .9, .18, 'CONC', 0, H + .45, hd - .05); B.box(.18, .9, D, 'CONC', -hw + .05, H + .45, 0); B.box(.18, .9, D, 'CONC', hw - .05, H + .45, 0);
  B.box(W + .4, .06, .26, 'ALU', 0, H + .93, -hd + .05); B.box(W + .4, .06, .26, 'ALU', 0, H + .93, hd - .05); B.box(.26, .06, D + .4, 'ALU', -hw + .05, H + .93, 0); B.box(.26, .06, D + .4, 'ALU', hw - .05, H + .93, 0);
  // 지붕 슬래브 (방수 시트) + 옥상 실외기 · 환기구 · 선홈통
  B.box(W, .25, D, 'SLAB', 0, H + .12, 0, { tile: 3 });
  const RT = H + .25, rw = hw - .04, rd = hd - .04; B.plane(2 * rw, 2 * rd, 'ROOF', 0, RT, 0);   // 녹색 우레탄 방수 도막 + 파라펫 치켜올림 30cm
  B.box(2 * rw, .3, .014, 'ROOF', 0, RT + .15, -rd + .007); B.box(2 * rw, .3, .014, 'ROOF', 0, RT + .15, rd - .007); B.box(.014, .3, 2 * rd, 'ROOF', -rw + .007, RT + .15, 0); B.box(.014, .3, 2 * rd, 'ROOF', rw - .007, RT + .15, 0);
  [[-hw + .5, hd - .5], [hw - .5, hd - .5]].forEach(([x, z]) => B.model('sf_roof_drain', x, RT, z));
  if (!o.noRoofKit) { [2.2, 3.6].forEach(u => B.model('sf_roof_ac', -hw + u, RT, -hd + 1.6, Math.PI)); B.model('sf_roof_pipe', -hw + 3.0, RT, -hd + .9); [[0, -hd + 2], [hw - 2, hd - 2.4], [-2.5, hd - 2.4]].forEach(([x, z], i) => B.model('sf_roof_vent', x, RT, z, i * 1.3)); }   // Blender 옥상 설비 (본관과 같은 모델)
  // 회색 PVC 선홈통 (네 모서리 · 처마 집수기 → 지면 엘보)
  [[-1, 1], [1, -1], [-1, -1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (hw + .1), z = sz * (hd + .1); B.cyl(.06, .06, H + .5, 'PVC', x, (H + .5) / 2, z, { seg: 10 }); B.box(.18, .22, .18, 'PVC', x, H + .35, z); B.box(.14, .1, .14, 'PVC', x + sx * .06, .05, z + sz * .06); });
  // 에어컨 실외기 (2008 냉방 설치): 현관 반대쪽 벽 밑 2대 — 콘크리트 받침 + 팬 격자 + 냉매관
  { const back = E ? (u, n) => [-hw - n, u] : (u, n) => [u, -hd - n], span = (E ? hd : hw) - 1.3;
    [-span, span].forEach(u => { const [x, z] = back(u, .42), a = E ? .27 : .56, b = E ? .56 : .27; B.model('sf_roof_ac', x, .02, z, E ? Math.PI / 2 : 0); B.col(x - a, x + a, z - b, z + b, { lvl: 0, h: .82 }); }); }
  // 현관 캐노피 + 기둥 2 + 간판 + 디딤판 + 유리 양개문 — 로컬 (u: 출입면을 따라, n: 바깥쪽) 로 그린다
  const P = (u, n) => E ? [hw + n, -u] : [u, hd + n], RY = E ? Math.PI / 2 : 0;
  const bx = (wu, h, wn, mk, u, y, n, oo = {}) => { const [x, z] = P(u, n); return E ? B.box(wn, h, wu, mk, x, y, z, oo) : B.box(wu, h, wn, mk, x, y, z, oo); };
  const cl = (u1, u2, n1, n2, oo) => { const [ax, az] = P(u1, n1), [bx2, bz] = P(u2, n2); B.col(Math.min(ax, bx2), Math.max(ax, bx2), Math.min(az, bz), Math.max(az, bz), oo); };
  bx(4.4, .22, 2.6, 'CONC', 0, 3.0, 1.25); bx(4.5, .06, 2.7, 'ALU', 0, 3.13, 1.25);
  [-1.9, 1.9].forEach(u => { const [x, z] = P(u, 2.3); B.cyl(.12, .12, 3.0, 'CONC', x, 1.5, z, { seg: 16 }); cl(u - .14, u + .14, 2.16, 2.44, { lvl: 0, maxY: 99 }); });
  {   // 캐노피 전면 간판 띠 (0.42m 알루미늄 복합판 · 흰 바탕 청록 글씨 · 위아래 은색 테) — 벽면 간판은 캐노피에 가려 걸어 오는 눈높이에서 안 보였다
    bx(4.4, .42, .06, 'ALU', 0, 3.32, 2.56); bx(4.44, .03, .08, 'FRAME', 0, 3.545, 2.56); const [x, z] = P(0, 2.595); B.sign(o.sign || B.o.name, o.signSub || '', 4.1, .36, x, 3.32, z, RY, ['#f4f2ea', '#1f5f78']); }
  bx(4.2, .12, 2.2, 'GRANITE', 0, .06, 1.2); cl(-2.1, 2.1, 0, 2.3, { lvl: 0, h: .12 });
  { const [x, z] = P(0, .14); B.sign(o.sign || B.o.name, o.signSub || '', 3.4, .62, x, 3.55, z, RY, ['#1c2a34', '#f4eedc']); }
  {   // 출입문: 벽 구멍 폭(doorGap)에 맞춘 문틀 · 문짝 — 예전엔 2.0m 고정이라 2.4 · 2.6m 구멍 양옆에 틈이 나고, 열린 유리문 옆판이 벽 속에 박혀 있었다
    const hg = doorGap / 2, dh = 2.4;
    [-1, 1].forEach(s => { bx(.06, dh, t + .04, 'FRAME', s * (hg - .03), dh / 2, -t / 2); bx(.12, dh + .06, .04, 'FRAME', s * (hg + .06), (dh + .06) / 2, .02); });   // 문틀(벽 두께 덮개) · 바깥 케이싱
    bx(doorGap, .06, t + .04, 'FRAME', 0, dh - .03, -t / 2); bx(doorGap + .36, .1, .04, 'FRAME', 0, dh + .05, .02);   // 상인방 · 머리 케이싱
    if (o.closedDoor) { const lw = hg - .07;
      [-1, 1].forEach(s => { bx(lw, dh - .08, .05, 'DARKWOOD', s * (lw / 2 + .01), (dh - .08) / 2, -.12); bx(.04, .8, .02, 'CHROME', s * .12, 1.1, -.085); });
      bx(.02, dh - .08, .06, 'FRAME', 0, (dh - .08) / 2, -.12); cl(-hg, hg, -.2, -.05, { lvl: 0, maxY: 99 }); }
    else { const lw = hg - .08;   // 유리 양개문: 안쪽으로 90° 열어 벽 안면에 붙여 둔 짝 (통로 폭 그대로)
      [-1, 1].forEach(s => { const u = s * (hg - .1), n = -t - .02 - lw / 2; bx(.04, dh - .1, lw, 'FRAME', u, (dh - .1) / 2, n, {}); const [gx, gz] = P(u - s * .03, n); const gl = B.mesh(new THREE.PlaneGeometry(lw - .1, dh - .3), GLASS(), gx, (dh - .1) / 2, gz, { ry: RY + Math.PI / 2 }); gl.renderOrder = 2; }); } }
  // 현관 비상구 유도등 (문 위)
  { const [x, z] = P(0, .035); bx(.46, .17, .05, 'WHITE', 0, 2.62, .025); B.mesh(new THREE.PlaneGeometry(.42, .14), EXIT_MAT(), x, 2.62, z + (E ? 0 : .021), { ry: RY }).position.x += E ? .021 : 0; }
  // (CCTV 개편: 경비실과 이어지지 않던 단독 카메라 모형은 뺐다 — 카메라는 rebuild/cctvSet.js 한 세트로)
  // 창: 층마다 외벽 4면 (현관 · 모서리 피함) — 바깥 프레임 + 유리 + 창턱, 안쪽 프레임 + 은은한 달빛 유리
  const winM = new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: .08, metalness: .5, emissive: 0x0c1418, emissiveIntensity: .4 });
  const winIn = new THREE.MeshStandardMaterial({ color: 0x6a8494, roughness: .1, metalness: .2, emissive: 0x1a2a38, emissiveIntensity: .55 });
  const wins = [], ww = 1.6, wh = 1.5, step = o.winStep || 3.2;
  for (let l = 0; l < B.levels; l++) { const y = l * FH + 1.65; if (o.noWin && o.noWin(l)) continue;
    // 창 배열: 면 가운데를 기준으로 대칭 (예전엔 한쪽 모서리에서 step 씩 세어 반대쪽 끝이 비어 비대칭) · 현관 면은 캐노피 폭(±2.2) + 창 반폭 밖만
    const row = (L, m) => { const n = Math.max(1, Math.floor((L - 2 * m) / step + 1e-6) + 1), a = -(n - 1) * step / 2; return Array.from({ length: n }, (_, i) => a + i * step); }, clear = Math.max(2.3 + ww / 2, doorGap / 2 + .2 + ww / 2);
    for (const x of row(W, 2.0)) { wins.push([x, y, -hd, 0]); if (E || Math.abs(x) > clear) wins.push([x, y, hd, 0]); }
    for (const z of row(D, 2.2)) { wins.push([-hw, y, z, 1]); if (!E || Math.abs(z) > clear) wins.push([hw, y, z, 1]); } }
  const wg = [], wgIn = [];
  wins.forEach(([x, y, z, side]) => {
    const out = side ? Math.sign(x) : Math.sign(z), ry = side ? Math.PI / 2 : 0;
    const p = (dd) => side ? [x + out * dd, z] : [x, z + out * dd];
    const [ox, oz] = p(.008), [ix, iz] = p(-(WALL_T + LIN + .01));
    const g1 = new THREE.PlaneGeometry(ww, wh); g1.rotateY(ry + (out < 0 ? Math.PI : 0)); g1.translate(B.wx(ox), y, B.wz(oz)); wg.push(g1);
    const g2 = new THREE.PlaneGeometry(ww - .1, wh - .1); g2.rotateY(ry + (out < 0 ? 0 : Math.PI)); g2.translate(B.wx(ix), y, B.wz(iz)); wgIn.push(g2);
    // 2008 창호 교체: 은백색 알루미늄 이중창 (문틀 · 가운데 짝 맞춤 살 · 위 고정창 가로살) + 백색 창대
    const fr = (dd, w2, h2, yy, d2 = .06, mk = 'SASH', uo = 0) => { const [fx, fz] = p(dd); if (side) B.box(d2, h2, w2, mk, fx, yy, fz + uo); else B.box(w2, h2, d2, mk, fx + uo, yy, fz); };
    fr(.03, ww + .1, .07, y + wh / 2); fr(.03, ww + .1, .07, y - wh / 2); fr(.03, .07, wh, y); fr(.03, .07, wh, y, .06, 'SASH', -ww / 2); fr(.03, .07, wh, y, .06, 'SASH', ww / 2);
    fr(.034, ww, .045, y + wh / 2 - .42, .05); [-ww / 4, ww / 4].forEach((uo, k) => fr(k ? .05 : .018, .035, wh - .5, y - .21, .02, 'SASH', uo));   // 위 고정창 가로살 · 미서기 짝 살
    const [sx, sz] = p(.09); if (side) B.box(.16, .05, ww + .2, 'TRIM', sx, y - wh / 2 - .05, sz); else B.box(ww + .2, .05, .16, 'TRIM', sx, y - wh / 2 - .05, sz);
    { const lo = y < FH, top = y - wh / 2 - .075, bot = lo ? .32 : top - .6, [qx, qz] = p(lo ? .047 : .004), sg = new THREE.PlaneGeometry(ww + .1, top - bot), uv = sg.attributes.uv;   // 창대 밑 빗물 자국 (1층은 치장벽돌 겉면 위)
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (ww + .1) / 1.6 + ((x + z) * .37 % 1)); B.geo(sg, 'STREAK', qx, (top + bot) / 2, qz, { ry: ry + (out < 0 ? Math.PI : 0) }); }
    if (y < FH) {   // 1층 방범창: 백색 철봉 12cm 간격 + 가로 띠철 3줄 (창대 위)
      for (let u = -ww / 2 + .08; u < ww / 2 - .04; u += .12) fr(.085, .016, wh - .04, y, .016, 'GRILLE', u);
      [y - wh / 2 + .06, y, y + wh / 2 - .06].forEach(yy => fr(.085, ww + .1, .03, yy, .03, 'GRILLE'));
      [-1, 1].forEach(s2 => fr(.05, .04, wh - .04, y, .07, 'GRILLE', s2 * (ww / 2 + .07))); }
    const [kx, kz] = p(-(WALL_T + LIN + .03)); if (side) { B.box(.05, .06, ww + .1, 'FRAME', kx, y - wh / 2, kz); B.box(.05, .06, ww + .1, 'FRAME', kx, y + wh / 2, kz); B.box(.05, wh, .05, 'FRAME', kx, y, kz); } else { B.box(ww + .1, .06, .05, 'FRAME', kx, y - wh / 2, kz); B.box(ww + .1, .06, .05, 'FRAME', kx, y + wh / 2, kz); B.box(.05, wh, .05, 'FRAME', kx, y, kz); }
  });
  if (wg.length) { const m = new THREE.Mesh(mergeGeometries(wg), winM); m.userData.dynamic = true; B.g.add(m); const m2 = new THREE.Mesh(mergeGeometries(wgIn), winIn); m2.userData.dynamic = true; B.g.add(m2); }
  B.wins = wins;
}
// 위층 바닥 슬래브 (메시 + 충돌), 구멍(계단) 제외
function levelSlab(B, lvl, hole) {
  const { W, D } = B.Z, hw = W / 2 - WALL_T, hd = D / 2 - WALL_T, y = lvl * FH;
  const rects = hole ? [[-hw, hw, -hd, hole.z1], [-hw, hw, hole.z2, hd], [-hw, hole.x1, hole.z1, hole.z2], [hole.x2, hw, hole.z1, hole.z2]] : [[-hw, hw, -hd, hd]];
  rects.forEach(([x1, x2, z1, z2]) => { if (x2 - x1 < .02 || z2 - z1 < .02) return; B.box(x2 - x1, .3, z2 - z1, 'SLAB', (x1 + x2) / 2, y - .15, (z1 + z2) / 2); B.col(x1, x2, z1, z2, { lvl, h: 0 }); });
  if (hole) {   // 구멍 둘레 난간 (위층)
    const yy = y; B.box(hole.x2 - hole.x1 - 1.0, .05, .06, 'DARKWOOD', (hole.x1 + hole.x2 - 1.0) / 2, yy + 1.0, hole.z2);
    for (let x = hole.x1 + .1; x < hole.x2 - 1.0; x += .3) B.cyl(.014, .014, 1.0, 'STEEL', x, yy + .5, hole.z2, { seg: 6 });
    B.box(.06, .05, hole.z2 - hole.z1, 'DARKWOOD', hole.x1, yy + 1.0, (hole.z1 + hole.z2) / 2); for (let z = hole.z1 + .15; z < hole.z2; z += .3) B.cyl(.014, .014, 1.0, 'STEEL', hole.x1, yy + .5, z, { seg: 6 });
    B.col(hole.x1 - .05, hole.x2 - 1.0, hole.z2 - .04, hole.z2 + .06, { lvl }); B.col(hole.x1 - .06, hole.x1 + .04, hole.z1, hole.z2, { lvl });
  }
}

// ───────── 가구 (CSV 규격, mm → m) ─────────
const FURN = {
  desk(B, x, z, ry = 0, lvl = 0, w = 1.2, d = .6, h = .72, top = 'LPM') { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);
    B.box(w, .03, d, top, x, y + h - .015, z, { ry }); B.box(w - .06, .3, .02, 'GREYSTEEL', x + s * (d / 2 - .04), y + h - .2, z + c * (d / 2 - .04), { ry });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .04), lz = b * (d / 2 - .04); B.box(.035, h - .03, .035, 'GREYSTEEL', x + lx * c + lz * s, y + (h - .03) / 2, z - lx * s + lz * c); });
    B.topClutter(x, y + h, z, w, d, ry, 'desk');
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl, h }); },
  chair(B, x, z, ry = 0, lvl = 0, seat = 'FABRIC', w = .45, d = .5, h = .8, solid = false) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry), sh = .45; B.seat(x, y + sh + .05, z, ry + Math.PI, 'chair');
    B.box(w, .05, d - .04, seat, x, y + sh, z, { ry }); B.box(w, h - sh - .05, .04, seat, x - s * (d / 2 - .03), y + sh + (h - sh) / 2, z - c * (d / 2 - .03), { ry });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .03), lz = b * (d / 2 - .05); B.box(.022, sh, .022, 'FRAME', x + lx * c + lz * s, y + sh / 2, z - lx * s + lz * c); });
    if (solid) { const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl, h: .5 }); } },
  table(B, x, z, w, d, h, lvl = 0, top = 'LPM', leg = 'GREYSTEEL', ry = 0) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);
    B.box(w, .035, d, top, x, y + h - .018, z, { ry }); B.box(w - .1, .06, d - .1, leg, x, y + h - .07, z, { ry });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .08), lz = b * (d / 2 - .08); B.box(.05, h - .04, .05, leg, x + lx * c + lz * s, y + (h - .04) / 2, z - lx * s + lz * c); });
    if (h > .6) B.topClutter(x, y + h, z, w, d, ry, 'table');
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl, h }); },
  cabinet(B, x, z, ry, lvl, w, d, h, mk = 'GREYSTEEL', doors = 2) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);
    B.box(w, h, d, mk, x, y + h / 2, z, { ry });
    for (let k = 0; k < doors; k++) { const lx = -w / 2 + w / doors * (k + .5); B.box(w / doors - .02, h - .06, .01, mk, x + lx * c + s * (d / 2 + .005), y + h / 2, z - lx * s + c * (d / 2 + .005), { ry }); B.box(.02, .14, .02, 'CHROME', x + (lx + (k % 2 ? -1 : 1) * (w / doors / 2 - .06)) * c + s * (d / 2 + .02), y + h / 2, z - (lx + (k % 2 ? -1 : 1) * (w / doors / 2 - .06)) * s + c * (d / 2 + .02), { ry }); }
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl }); },
  shelf(B, x, z, ry, lvl, w, d, h, mk = 'GREYSTEEL', n = 5, goods = null) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);
    for (let k = 0; k < n; k++) B.box(w, .025, d, mk, x, y + .08 + k * (h - .1) / (n - 1), z, { ry });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .02), lz = b * (d / 2 - .02); B.box(.035, h, .035, mk, x + lx * c + lz * s, y + h / 2, z - lx * s + lz * c); });
    if (goods) for (let k = 0; k < n - 1; k++) for (let j = 0; j < 3; j++) { const lx = -w / 2 + .18 + j * (w - .3) / 2, gy = y + .08 + k * (h - .1) / (n - 1) + .13; if ((k + j) % 3 === 2) continue; B.box(.26, .22, d - .1, goods[(k + j) % goods.length], x + lx * c, gy, z - lx * s, { ry }); }
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl }); },
  lockers(B, x, z, ry, lvl, n, w = .4, d = .5, h = 1.8, mk = 'GREENSTEEL') { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry), W = n * w;
    B.box(W, h, d, mk, x, y + h / 2, z, { ry });
    for (let k = 0; k < n; k++) { const lx = -W / 2 + w * (k + .5); B.box(w - .02, h - .08, .012, mk, x + lx * c + s * (d / 2 + .006), y + h / 2, z - lx * s + c * (d / 2 + .006), { ry });
      for (let v = 0; v < 3; v++) B.box(w * .5, .012, .014, 'BLACK', x + lx * c + s * (d / 2 + .013), y + h - .2 - v * .04, z - lx * s + c * (d / 2 + .013), { ry });
      B.box(.02, .1, .02, 'CHROME', x + (lx + w / 2 - .07) * c + s * (d / 2 + .02), y + 1.0, z - (lx + w / 2 - .07) * s + c * (d / 2 + .02), { ry }); }
    const hw = (Math.abs(c) * W + Math.abs(s) * d) / 2, hd = (Math.abs(s) * W + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl }); },
  bunk(B, x, z, ry, lvl) { const y = lvl * FH, w = 1.0, d = 2.1, h = 1.5, c = Math.cos(ry), s = Math.sin(ry);   // 2층침대 1000×2100×1500 (목재 상판 · 철제 프레임)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .03), lz = b * (d / 2 - .03); B.box(.05, h, .05, 'FRAME', x + lx * c + lz * s, y + h / 2, z - lx * s + lz * c); });
    [.3, 1.2].forEach(hy => { B.box(w, .05, d, 'WOOD', x, y + hy, z, { ry }); B.box(w - .08, .14, d - .1, 'MATTRESS', x, y + hy + .1, z, { ry }); B.box(w - .1, .05, d * .6, 'BLANKET', x, y + hy + .19, z + c * .3, { ry }); B.box(.5, .1, .3, 'WHITE', x - s * (d / 2 - .25), y + hy + .22, z - c * (d / 2 - .25), { ry }); });
    B.box(.04, .3, d * .7, 'FRAME', x + c * (w / 2) , y + 1.45, z - s * (w / 2), { ry }); for (let k = 0; k < 4; k++) B.box(.4, .03, .03, 'FRAME', x + c * (w / 2 + .02) + s * (d / 2 - .1), y + .3 + k * .25, z - s * (w / 2 + .02) + c * (d / 2 - .1), { ry: ry + Math.PI / 2 });
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl, h: .5 }); },
  sinkCounter(B, x, z, ry, lvl, w = 2.4, d = .65, h = .85, basins = 2) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);
    B.box(w, h - .04, d, 'SS', x, y + (h - .04) / 2, z, { ry }); B.box(w + .02, .04, d + .02, 'SS', x, y + h - .02, z, { ry });
    for (let k = 0; k < basins; k++) { const lx = -w / 2 + w / basins * (k + .5); B.box(.42, .02, .34, 'BLACK', x + lx * c, y + h + .002, z - lx * s, { ry }); B.cyl(.012, .012, .24, 'CHROME', x + lx * c - s * (d / 2 - .07), y + h + .12, z - lx * s - c * (d / 2 - .07)); }
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl, h }); },
  // 화장실: 칸막이 n 칸 (변기) + 세면대 + 거울
  // 화장실: 칸막이 n 칸 (변기) — 복도 문 반대편(바깥벽)에 붙이고, 문에서 먼 쪽 끝부터 / 세면대는 문 쪽 옆벽
  toilets(B, r, n) { const lvl = r.lvl, y = lvl * FH, sw = .95, sd = 1.45, north = r.north, dc = r.doorAt ? (r.doorAt[0] + r.doorAt[1]) / 2 : (r.x1 + r.x2) / 2, fromLeft = dc > (r.x1 + r.x2) / 2;
    const zw = north ? r.z1 + .08 : r.z2 - .08, zs = north ? 1 : -1, zc = zw + zs * sd / 2, x0 = fromLeft ? r.x1 + .1 : r.x2 - .1 - n * sw;
    for (let k = 0; k <= n; k++) { const x = x0 + k * sw; B.box(.03, 1.9, sd, 'PANEL', x, y + 1.05, zc); B.col(x - .03, x + .03, Math.min(zw, zw + zs * sd), Math.max(zw, zw + zs * sd), { lvl }); }
    for (let k = 0; k < n; k++) { const x = x0 + k * sw, xm = x + sw / 2; B.box(sw - .62, 1.8, .03, 'PANEL', x + sw - .29, y + 1.0, zw + zs * sd);
      B.box(.38, .4, .5, 'PORC', xm, y + .2, zw + zs * .32); B.box(.36, .05, .44, 'PORC', xm, y + .42, zw + zs * .34); B.box(.38, .38, .16, 'PORC', xm, y + .6, zw + zs * .1); B.col(xm - .2, xm + .2, Math.min(zw, zw + zs * .58), Math.max(zw, zw + zs * .58), { lvl, h: .45 }); }
    const sx = fromLeft ? r.x2 - .35 : r.x1 + .35, sz = (zw + zs * (sd + .3) + (north ? r.z2 : r.z1)) / 2; FURN.sinkCounter(B, sx, sz, fromLeft ? -Math.PI / 2 : Math.PI / 2, lvl, 1.6, .55, .82, 2);
    B.box(.02, .8, 1.4, 'CHROME', fromLeft ? r.x2 - .07 : r.x1 + .07, y + 1.55, sz); r.sinkAt = [fromLeft ? sx - .8 : sx + .8, sz]; },
  showers(B, r, n) { const lvl = r.lvl, y = lvl * FH, bw = .9, north = r.north, dc = r.doorAt ? (r.doorAt[0] + r.doorAt[1]) / 2 : (r.x1 + r.x2) / 2, fromLeft = dc > (r.x1 + r.x2) / 2;   // 샤워부스 900×900×2100 방수 패널
    const zw = north ? r.z1 + .08 : r.z2 - .08, zs = north ? 1 : -1, zc = zw + zs * .45, x0 = fromLeft ? r.x1 + .12 : r.x2 - .12 - n * bw;
    for (let k = 0; k <= n; k++) { const x = x0 + k * bw; B.box(.03, 2.1, .9, 'PANEL', x, y + 1.05, zc); B.col(x - .02, x + .02, Math.min(zw, zw + zs * .9), Math.max(zw, zw + zs * .9), { lvl }); }
    for (let k = 0; k < n; k++) { const xm = x0 + k * bw + bw / 2; B.cyl(.012, .012, .5, 'CHROME', xm, y + 2.0, zw + zs * .12, { rx: Math.PI / 2 }); B.cyl(.07, .07, .02, 'CHROME', xm, y + 1.95, zw + zs * .35); B.box(.5, .01, .5, 'RUBBER', xm, y + .035, zc); }
    const bx = fromLeft ? r.x2 - .45 : r.x1 + .45, bz = (r.z1 + r.z2) / 2; B.box(.4, .06, 1.6, 'WOOD', bx, y + .45, bz); B.col(bx - .2, bx + .2, bz - .8, bz + .8, { lvl, h: .48 }); },
  vitrine(B, x, z, ry, lvl, w, d, h, base = 'DARKWOOD', fill = null) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry), bh = h > 1.5 ? .4 : h - .3;   // 전시 진열장 (유리/목재)
    B.box(w, bh, d, base, x, y + bh / 2, z, { ry }); B.box(w + .02, .03, d + .02, 'FRAME', x, y + bh + .015, z, { ry });
    const gl = new THREE.BoxGeometry(w - .02, h - bh - .03, d - .02); const m = B.mesh(gl, GLASS(), x, y + bh + (h - bh) / 2, z, { ry }); m.renderOrder = 2;
    B.box(w, .04, d, 'FRAME', x, y + h, z, { ry }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (w / 2 - .01), lz = b * (d / 2 - .01); B.box(.025, h - bh, .025, 'FRAME', x + lx * c + lz * s, y + bh + (h - bh) / 2, z - lx * s + lz * c); });
    if (fill) fill(y + bh + .03);
    const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(s) * w + Math.abs(c) * d) / 2; B.col(x - hw, x + hw, z - hd, z + hd, { lvl }); },
  panel(B, x, z, ry, lvl, colorMk = 'PANEL', label = null) { const y = lvl * FH, c = Math.cos(ry), s = Math.sin(ry);   // 벽면/전시 패널 1200×60×2400
    B.box(1.2, 2.4, .06, colorMk, x, y + 1.25, z, { ry }); B.box(1.0, .7, .01, 'WHITE', x + s * .036, y + 1.55, z + c * .036, { ry }); B.box(1.0, .5, .01, 'CORK', x + s * .036, y + .85, z + c * .036, { ry });
    {   // 패널 내용: 흑백 사진 3장(액자) + 설명문 줄 · 코르크 면 메모 2장 + 압정 — 빈 흰 판이던 것
      const at = (u, yy, d) => [x + c * u + s * d, z - s * u + c * d];
      [-.32, 0, .32].forEach((u, k) => { const [px, pz] = at(u, 0, .044); B.box(.26, .2, .012, 'FRAME', px, y + 1.7, pz, { ry }); const [qx, qz] = at(u, 0, .051); B.box(.22, .16, .004, k % 2 ? 'SOOT' : 'GREYSTEEL', qx, y + 1.7, qz, { ry }); });
      for (let i = 0; i < 4; i++) { const [px, pz] = at(-.06 + (i % 2) * .04, 0, .043); B.box(.82 - (i % 2) * .16, .012, .004, 'BLACK', px, y + 1.5 - i * .045, pz, { ry }); }
      [[-.25, .9, .2], [.2, .82, .26]].forEach(([u, yy, w], k) => { const [px, pz] = at(u, 0, .043); B.box(w, w * 1.3, .004, k ? 'TRIM' : 'WHITE', px, y + yy, pz, { ry, rz: k ? .04 : -.03 }); const [tx, tz] = at(u, 0, .047); B.cyl(.008, .008, .01, 'RED', tx, y + yy + w * .55, tz, { rx: Math.PI / 2, ry, seg: 6 }); }); }
    if (label) { const m = B.sign(label, '', 1.0, .18, x + s * .045, y + 2.25, z + c * .045, ry, ['#2a2622', '#efe6d0']); } },
  railLamps(B, x1, x2, z, y) { B.box(x2 - x1, .04, .06, 'BLACK', (x1 + x2) / 2, y, z); for (let x = x1 + .4; x < x2; x += 1.1) { B.cyl(.04, .05, .14, 'BLACK', x, y - .1, z, { seg: 10 }); } },
};

// ───────── 시설별 설계 ─────────
function lampsGrid(B, r, step = 2.4) { const w = r.x2 - r.x1, d = r.z2 - r.z1, nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step));
  const h = r.stair ? stairHoleOf(r) : null;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x1 + w * (i + .5) / nx, z = r.z1 + d * (j + .5) / nz; if (h && x > h.x1 - .3 && x < h.x2 + .3 && z < h.z2 + .3) continue; B.lamp(x, z, r.lvl, r.lvl * FH + (r.ceil ?? CEIL) - .04); } }
function roomSign(B, r) { if (r.corridor || r.lobby || !r.doorAt) return; const y = r.lvl * FH + 2.42, [p, q] = r.doorAt, z = r.north ? r.z2 + .195 : r.z1 - .195;   // 복도 벽 마감 겉면(.18) 앞 — 예전 .14 는 벽 속에 묻혀 이름표가 안 보였다 (v545)
  B.box(.62, .16, .02, 'FRAME', (p + q) / 2, y, z); B.sign(r.name, '', .58, .13, (p + q) / 2, y, r.north ? z + .012 : z - .012, r.north ? 0 : Math.PI, ['#f2efe6', '#1c2226']); }
function buildRooms(B, rooms) { rooms.forEach(r => { room(B, r); if (!r.noLamps) { lampsGrid(B, r, r.corridor ? 3.0 : 2.4); fireGrid(B, r, r.corridor ? 3.0 : 2.4); } roomSign(B, r); }); }
// 2008 소방 보강: 형광등 격자 옆 하향식 스프링클러 헤드 (등마다 0.8m 옆) + 방마다 감지기 1 (복도 = 연기식, 실 = 차동식) — 재질별 버킷에 합쳐진다
function fireGrid(B, r, step) { if (r.stair) return; const w = r.x2 - r.x1, d = r.z2 - r.z1, nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step)), y = r.lvl * FH + (r.ceil ?? CEIL);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x1 + w * (i + .5) / nx, z = r.z1 + d * (j + .5) / nz + (d > 1.8 ? .8 : 0); B.cyl(.011, .011, .07, 'CHROME', x, y - .035, z, { seg: 6 }); B.cyl(.032, .032, .008, 'CHROME', x, y - .075, z, { seg: 10 }); }
  const cx = r.x1 + w * .5 / nx + (w > 3 ? .9 : 0), cz = r.z1 + d * .5 / nz - (d > 1.8 ? .7 : 0); B.cyl(.07, .06, .045, 'WHITE', cx, y - .022, cz, { seg: 14 }); }

function buildTwoStory(B, spec) {
  shell(B, spec.shell || {});
  const R0 = layoutLevel(B, 0, spec.L0), R1 = layoutLevel(B, 1, spec.L1);
  const top = R1.find(r => r.stairTop), hole = top && top.stairHole;
  // 계단실: 1층 천장 / 2층 바닥에 계단 구멍
  const st0 = R0.find(r => r.stair); if (st0) { st0.ceil = FH - .32; }
  if (top) { top.noFloor = true; const h = hole; B.plane(top.x2 - top.x1, top.z2 - h.z2, top.F, (top.x1 + top.x2) / 2, FH + .025, (h.z2 + top.z2) / 2); if (top.x2 > h.x2) B.plane(top.x2 - h.x2, h.z2 - top.z1, top.F, (h.x2 + top.x2) / 2, FH + .025, (top.z1 + h.z2) / 2); if (h.x1 > top.x1) B.plane(h.x1 - top.x1, h.z2 - top.z1, top.F, (top.x1 + h.x1) / 2, FH + .025, (top.z1 + h.z2) / 2); }
  levelSlab(B, 1, hole);
  buildRooms(B, R0); buildRooms(B, R1); [R0, R1].forEach(R => corridorKit(B, R.find(r => r.corridor)));
  const ent = R0.find(r => r.lobby); if (ent) entryKit(B, ent);
  return { R0, R1 };
}
// 복도 마감 (2층 시설 공통): 양쪽 벽 걸레받이 위 0.9m 목재 보호대(문 · 개방부는 끊는다) + 가장 긴 북쪽 벽에 코르크 게시판(10월 게시물) · 벽시계, 남쪽 벽에 옥내소화전함
function corridorKit(B, c) { if (!c) return; const y0 = c.lvl * FH, solid = side => { const g = c.gaps[side].map(q => [q[0], q[1]]).sort((a, b) => a[0] - b[0]), out = []; let a = c.x1 + .05; for (const [p, q] of g) { if (p - a > .3) out.push([a, p]); a = Math.max(a, q); } if (c.x2 - .05 - a > .3) out.push([a, c.x2 - .05]); return out; };
  [['N', c.z1 + LIN + .015, 0], ['S', c.z2 - LIN - .015, Math.PI]].forEach(([side, z, ry]) => { const segs = solid(side);
    segs.forEach(([a, b]) => { B.box(b - a, .09, .022, 'DARKWOOD', (a + b) / 2, y0 + .9, z); B.box(b - a, .012, .03, 'TRIM', (a + b) / 2, y0 + .95, z); });
    const best = segs.reduce((m, q) => (q[1] - q[0] > (m ? m[1] - m[0] : 0) ? q : m), null); if (!best || best[1] - best[0] < 2.2) return; const mx = (best[0] + best[1]) / 2, sgn = side === 'N' ? 1 : -1;
    if (side === 'N') { B.box(1.8, 1.0, .03, 'FRAME', mx, y0 + 1.55, z + sgn * .02); B.box(1.72, .92, .01, 'CORK', mx, y0 + 1.55, z + sgn * .04); notice08(B, 1.6, .82, mx, y0 + 1.55, z + sgn * .047, ry);
      B.cyl(.15, .15, .04, 'WHITE', mx, y0 + 2.45, z + sgn * .03, { rx: Math.PI / 2, seg: 20 }); B.cyl(.155, .155, .045, 'BLACK', mx, y0 + 2.45, z + sgn * .025, { rx: Math.PI / 2, seg: 20, open: true }); }
    else { const hx = best[1] - .7; B.box(.75, .95, .16, 'RED', hx, y0 + 1.0, z - .08); B.box(.6, .3, .005, 'WHITE', hx, y0 + 1.25, z - .162); B.box(.05, .2, .01, 'CHROME', hx + .28, y0 + .95, z - .165); B.cyl(.06, .06, .02, 'RED', hx, y0 + 1.7, z - .02, { rx: Math.PI / 2, seg: 12 }); B.col(hx - .38, hx + .38, z - .17, z, { lvl: c.lvl }); } }); }
// 2008 현관 소품 (2층 시설 공통): 출입문 옆 스테인리스 우산꽂이 · 소화기 + '2008.03 점검' 표 · 문 위 축광 비상구 표지 — 문 폭(-1 ~ 1) 밖 구석만 쓴다
function entryKit(B, r) {
  const ux = r.x1 + .32, uz = r.z2 - .32; B.cyl(.16, .16, .55, 'SS', ux, .275, uz, { seg: 16 }); B.cyl(.165, .165, .02, 'BLACK', ux, .55, uz, { seg: 16, open: true });
  [['RED', .05, .04], ['BLACK', -.05, .03], ['TEAL', .02, -.06]].forEach(([k, a, b]) => B.cyl(.012, .03, .85, k, ux + a, .45, uz + b, { seg: 6, rz: a * 1.2, rx: b * 1.2 }));
  B.col(ux - .18, ux + .18, uz - .18, uz + .18);
  extTagged(B, r.x2 - .25, r.z2 - .3, Math.PI, 0);
  exitPicto(B, 0, Math.min(2.62, CEIL - .2), r.z2 - .015, Math.PI);
}
// 소화기 (실사 모델) + 목에 건 노란 점검표 '2008.03 점검' — ry: 앞(손잡이 쪽)이 보는 방향
function extTagged(B, x, z, ry, lvl = 0) { B.model('korean_fire_extinguisher_01', x, lvl * FH, z, ry);
  B.mesh(new THREE.PlaneGeometry(.05, .075), PT.MAT.extTag(), x + Math.sin(ry) * .09 + Math.cos(ry) * .03, lvl * FH + .42, z + Math.cos(ry) * .09 - Math.sin(ry) * .03, { ry, rz: .08 }); }
// 벽부착 축광 피난구 유도표지 (녹색 · 달리는 사람) — 판 앞면이 ry 방향을 본다
function exitPicto(B, x, y, z, ry) { B.mesh(new THREE.PlaneGeometry(.5, .19), PT.MAT.exitPicto(), x, y, z, { ry }); }
// 코르크 게시판 위 2008년 10월 게시물 (가정통신문 · 방과후학교 안내 · 학교폭력 예방 포스터)
function notice08(B, w, h, x, y, z, ry) { B.mesh(new THREE.PlaneGeometry(w, h), PT.MAT.notice08(), x, y, z, { ry }); }
const byName = (R, n) => R.find(r => r.name === n);
// ── 2008 소품 보강 (브랜드 · 로고 없음 · 작은 절차 생성물) ──
//   방 종류별로 벽시계 · 월 달력 · 화분 · 정수기 · 상자 더미를 가구와 겹치지 않는 벽 · 모서리에 놓는다. 충돌 상자가 이미 있는 자리 · 출입문 앞 · 개구부는 건너뛴다.
const D08_SKIP = /화장실|샤워|세면|계단|로비|현관|투영|돔|복도/;
const D08_KIND = r => /창고|보관|보존|장비/.test(r.name) ? 'store' : /사무|사감|관리|학생회/.test(r.name) ? 'office' : /기숙사/.test(r.name) ? 'dorm' : /식당|부엌|휴게|라운지/.test(r.name) ? 'food' : 'study';
const colLevel = (B, k) => B.levels < 2 ? 0 : k.y0 != null ? (k.y0 >= FH - .3 ? 1 : 0) : k.h != null ? (k.h >= FH - .2 ? 1 : 0) : 0;
function colFree(B, x1, x2, z1, z2, lvl, pad = .08, tallOnly = false) {
  const a = B.wx(x1) - pad, b = B.wx(x2) + pad, c = B.wz(z1) - pad, d = B.wz(z2) + pad;
  return !B.ctx.floors[0].col.some(k => !k.off && k.x1 < b && k.x2 > a && k.z1 < d && k.z2 > c && colLevel(B, k) === lvl && !(k.h != null && k.h - lvl * FH < .05) && (!tallOnly || k.h == null || k.h - lvl * FH > 1.3));   // 위층 바닥판(윗면 = 층 바닥 높이) 충돌체는 가구가 아니다 — 이걸 막힘으로 보아 2층 바닥 소품이 하나도 놓이지 않았다
}
function d08Group(B, x, y, z, ry, fn) { const g = new THREE.Group(); g.position.set(B.wx(x), y, B.wz(z)); g.rotation.y = ry; g.userData.dynamic = true; g.userData.d08 = true; fn(g); B.g.add(g); return g; }
const d08Mesh = (g, geo, mk, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, lib()[mk][0]); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry; m.receiveShadow = true; g.add(m); return m; };
// 벽 장식 등록(월드 상자): 벽시계 · 달력 — game.js 가 RBG.wallDeco 에 넣어 벽걸이 장치가 피하게 한다
export const FAC_WALL_DECO = [];
const facDeco = (id, B, x, y, z, hw, hh) => FAC_WALL_DECO.push({ id: 'fac_' + id, x1: B.wx(x) - hw, x2: B.wx(x) + hw, z1: B.wz(z) - hw, z2: B.wz(z) + hw, y1: y - hh, y2: y + hh });
function wallClock08(B, x, y, z, ry, t = 10.17) {
  facDeco('clock', B, x, y, z, .22, .22);   // 둥근 벽시계 (검은 테 · 흰 판 · 시침 · 분침) — 시각은 방마다 다르게
  d08Group(B, x, y, z, ry, g => { d08Mesh(g, new THREE.CylinderGeometry(.21, .21, .03, 24).rotateX(Math.PI / 2), 'BLACK', 0, 0, .015); d08Mesh(g, new THREE.CylinderGeometry(.185, .185, .01, 24).rotateX(Math.PI / 2), 'WHITE', 0, 0, .033);
    for (let k = 0; k < 4; k++) d08Mesh(g, new THREE.BoxGeometry(k % 2 ? .035 : .012, k % 2 ? .012 : .035, .006), 'BLACK', Math.sin(k * Math.PI / 2) * .15, Math.cos(k * Math.PI / 2) * .15, .04);
    const hr = Math.floor(t) % 12, mn = (t % 1) * 100, hand = (len, w, a) => { const m = d08Mesh(g, new THREE.BoxGeometry(w, len, .006).translate(0, len / 2, 0), 'BLACK', 0, 0, .044); m.rotation.z = -a; };
    hand(.1, .014, (hr + mn / 60) / 12 * Math.PI * 2); hand(.15, .01, mn / 60 * Math.PI * 2); d08Mesh(g, new THREE.CylinderGeometry(.014, .014, .012, 10).rotateX(Math.PI / 2), 'BRASS', 0, 0, .048); });
}
let CAL08 = null;
function wallCalendar08(B, x, y, z, ry) {
  facDeco('cal', B, x, y, z, .16, .22);   // 2008년 10월 달력 (10월 1일 = 수요일) — 12일 붉은 동그라미
  if (!CAL08) { const c = document.createElement('canvas'); c.width = 280; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, 280, 400); g.fillStyle = '#7a3a2a'; g.fillRect(0, 0, 280, 120); g.fillStyle = '#f4f1e6'; g.textAlign = 'center'; g.font = 'bold 64px "Noto Sans KR", sans-serif'; g.fillText('10월', 140, 78); g.font = '24px "Noto Sans KR", sans-serif'; g.fillText('2008', 140, 108);
    g.font = '22px "Noto Sans KR", sans-serif'; ['일', '월', '화', '수', '목', '금', '토'].forEach((d, i) => { g.fillStyle = i === 0 ? '#b02a2a' : i === 6 ? '#2a4a9a' : '#2a2a2a'; g.fillText(d, 22 + i * 39, 150); });
    for (let d = 1; d <= 31; d++) { const idx = d + 2, col = idx % 7, row = Math.floor(idx / 7); g.fillStyle = col === 0 || d === 3 || d === 9 ? '#b02a2a' : col === 6 ? '#2a4a9a' : '#2a2a2a'; g.fillText(String(d), 22 + col * 39, 190 + row * 42); if (d === 12) { g.strokeStyle = '#c03030'; g.lineWidth = 3; g.beginPath(); g.arc(22 + col * 39, 183 + row * 42, 19, 0, 7); g.stroke(); } }
    CAL08 = new THREE.CanvasTexture(c); CAL08.colorSpace = THREE.SRGBColorSpace; CAL08.anisotropy = 4; }
  d08Group(B, x, y, z, ry, g => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.26, .37), new THREE.MeshStandardMaterial({ map: CAL08, roughness: .85 })); p.position.z = .006; g.add(p); d08Mesh(g, new THREE.BoxGeometry(.04, .02, .01), 'RED', 0, .195, .006); });
}
function plant08(B, x, z, lvl) {   // 화분 (토분 + 고무나무 풍 잎) — 바닥에 놓인 작은 장식, 충돌 있음
  const y = lvl * FH; d08Group(B, x, y, z, 0, g => { d08Mesh(g, new THREE.CylinderGeometry(.15, .11, .26, 14), 'REFRACT', 0, .13, 0); d08Mesh(g, new THREE.CylinderGeometry(.14, .14, .02, 14), 'SOOT', 0, .26, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; d08Mesh(g, new THREE.ConeGeometry(.07, .5 + (k % 3) * .12, 5), 'GREEN', Math.cos(a) * .09, .55 + (k % 3) * .06, Math.sin(a) * .09, { rz: -Math.cos(a) * .35, rx: Math.sin(a) * .35 }); } });
  B.col(x - .17, x + .17, z - .17, z + .17, { lvl });
}
function waterDispenser08(B, x, z, ry, lvl) {   // 냉온수기 (정수통 + 컵 받침) — 로고 없음
  const y = lvl * FH; d08Group(B, x, y, z, ry, g => { d08Mesh(g, new THREE.BoxGeometry(.32, .98, .34), 'WHITE', 0, .49, 0); d08Mesh(g, new THREE.CylinderGeometry(.15, .15, .4, 16), 'HDPE_B', 0, 1.18, 0); d08Mesh(g, new THREE.BoxGeometry(.2, .03, .1), 'STEEL', 0, .66, .2); d08Mesh(g, new THREE.BoxGeometry(.04, .035, .04), 'RED', -.06, .78, .18); d08Mesh(g, new THREE.BoxGeometry(.04, .035, .04), 'HDPE_B', .06, .78, .18); d08Mesh(g, new THREE.CylinderGeometry(.03, .025, .07, 10), 'WHITE', .09, .7, .2); });
  B.col(x - .22, x + .22, z - .22, z + .22, { lvl });
}
function boxStack08(B, x, z, ry, lvl) {   // 골판지 상자 더미 (바닥 2 + 위 1, 한쪽으로 살짝 틀어짐)
  const y = lvl * FH; d08Group(B, x, y, z, ry, g => { d08Mesh(g, new THREE.BoxGeometry(.5, .32, .4), 'CORK', -.26, .16, 0); d08Mesh(g, new THREE.BoxGeometry(.46, .32, .4), 'PANEL', .24, .16, .02, { ry: .08 }); d08Mesh(g, new THREE.BoxGeometry(.44, .28, .36), 'CORK', -.2, .46, .01, { ry: -.12 }); d08Mesh(g, new THREE.BoxGeometry(.5, .01, .06), 'WHITE', -.26, .325, 0); });
  B.col(x - .55, x + .55, z - .3, z + .3, { lvl });
}
function decor08(B, rooms) {
  let n = 0, k = 0;
  for (const r of rooms) {
    // 위층(lvl ≥ 1)의 개방형 방(휴게실 · 기획전시실 등 복도 쪽 전면 개방)도 꾸민다 — 개방된 복도 쪽 모서리는 비우고 바깥벽 쪽만
    const openUp = r.open && r.lvl > 0 && !r.stairTop && !r.stair;
    if (r.corridor || r.lobby || r.stair || r.stairTop || (r.open && !openUp) || (!r.doorAt && !openUp) || D08_SKIP.test(r.name) || r.x2 - r.x1 < 3.6) continue; k++;
    const lvl = r.lvl, y0 = lvl * FH, kind = D08_KIND(r), W = r.gaps || {}, inGap = (arr, a, b) => (arr || []).some(([p, q]) => a < q + .3 && b > p - .3);
    // 바깥 옆벽의 창(폭 1.6m + 틀)과 겹치는 자리는 뺀다 (v545: 창 모서리에 걸린 벽시계)
    const onWin = (side, z) => (B.wins || []).some(([wx, wy, wz, s]) => s && Math.abs(wx - (side === 'W' ? r.x1 : r.x2)) < .5 && Math.abs(wy - 1.65 - y0) < 1 && Math.abs(wz - z) < .85 + .24);
    const wallSpot = zs => { for (const side of (k % 2 ? ['E', 'W'] : ['W', 'E'])) for (const z of zs) { if (z < r.z1 + .5 || z > r.z2 - .5 || inGap(W[side], z - .3, z + .3) || onWin(side, z)) continue; const x = side === 'W' ? r.x1 + LIN + .02 : r.x2 - LIN - .02; if (!colFree(B, side === 'W' ? r.x1 + .08 : r.x2 - .5, side === 'W' ? r.x1 + .5 : r.x2 - .08, Math.max(r.z1 + .08, z - .3), Math.min(r.z2 - .08, z + .3), lvl, 0, true)) continue; return [x, z, side === 'W' ? Math.PI / 2 : -Math.PI / 2]; } return null; };
    const mid = (r.z1 + r.z2) / 2, q1 = r.z1 + (r.z2 - r.z1) * .3, q3 = r.z1 + (r.z2 - r.z1) * .7;
    // 위층은 침대 · 책장 · 전시장이 옆벽을 많이 차지한다 → 후보 높이 · 위치를 더 둔다 (같은 규칙: 옆벽 · 개구부 밖 · 키 큰 충돌체 없는 곳)
    const zsA = lvl > 0 ? [mid, r.z1 + 1.3, r.z2 - 1.3, q1, q3, r.z1 + .8, r.z2 - .8] : [mid, r.z1 + 1.3, r.z2 - 1.3, q1, q3];
    let clockAt = null;
    if (kind !== 'store') { const w = wallSpot(zsA); if (w) { clockAt = w; wallClock08(B, w[0], y0 + 2.25, w[1], w[2], [10.17, 3.4, 7.25, 12.42, 9.08][(k + lvl) % 5]); n++; } }
    if (kind === 'office' || kind === 'study') { const zsC = (lvl > 0 ? [r.z1 + 1.0, r.z2 - 1.0, mid, q1, q3] : [r.z1 + 1.0, r.z2 - 1.0, mid, q1, q3]).filter(z => !clockAt || Math.abs(z - clockAt[1]) > .7); const w = wallSpot(zsC); if (w) { wallCalendar08(B, w[0], y0 + 1.55, w[1], w[2]); n++; } }
    // 바닥 소품: 문에서 먼 모서리부터 (출입문 앞 · 기존 충돌체 · 개구부는 제외)
    const xm = (r.x1 + r.x2) / 2, dc = r.doorAt ? (r.doorAt[0] + r.doorAt[1]) / 2 : xm, ext = r.north ? r.z1 + .45 : r.z2 - .45, inn = r.north ? r.z2 - .45 : r.z1 + .45, doorZ = r.north ? r.z2 : r.z1;
    const cand = [[r.x1 + .45, ext], [r.x2 - .45, ext], ...(openUp ? [] : [[r.x1 + .45, inn], [r.x2 - .45, inn]])];
    if (lvl > 0) cand.push([r.x1 + .45, mid], [r.x2 - .45, mid], [xm - (r.x2 - r.x1) * .25, ext], [xm + (r.x2 - r.x1) * .25, ext]);   // 위층: 옆벽 가운데 · 바깥벽 1/4 지점도 후보
    const corners = cand.filter(([x, z]) => openUp || Math.abs(x - dc) > 1.6 || Math.abs(z - doorZ) > 1.2).filter(([x, z]) => !inGap(W[x < xm ? 'W' : 'E'], z - .4, z + .4)).sort((a, b) => Math.abs(b[0] - dc) - Math.abs(a[0] - dc));
    const want = kind === 'store' ? ['box', 'box'] : kind === 'office' ? ['plant', 'water'] : kind === 'food' ? ['water', 'plant'] : kind === 'dorm' ? (lvl > 0 ? ['plant', 'box'] : ['plant']) : (k % 2 ? ['plant'] : ['water']);
    if (lvl > 0 && kind === 'study') want.push(k % 2 ? 'water' : 'plant');
    for (const wt of want) { const c = corners.find(([x, z]) => colFree(B, Math.max(r.x1 + .08, x - .6), Math.min(r.x2 - .08, x + .6), Math.max(r.z1 + .08, z - .45), Math.min(r.z2 - .08, z + .45), lvl, 0)); if (!c) { if (lvl === 0) break; continue; } corners.splice(corners.indexOf(c), 1);
      if (wt === 'plant') plant08(B, c[0], c[1], lvl); else if (wt === 'water') waterDispenser08(B, c[0], c[1], r.north ? 0 : Math.PI, lvl); else boxStack08(B, c[0] + (c[0] < xm ? .35 : -.35), c[1], 0, lvl); n++; }
  }
  return n;
}

function buildDorm(ctx, Z) {   // 청운학사 22 × 14m · 2층 (기숙사 · 생활)
  const B = new Fac(ctx, Z, { id: 'dorm', name: '청운학사', levels: 2 });
  const { R0, R1 } = buildTwoStory(B, { shell: { sign: '청 운 학 사', signSub: 'CHEONGUN DORMITORY · 서린고등학교 기숙사' },
    L0: { corr: [-1.2, 1.2], N: [{ name: '로비 · 계단', w: 6.6, stair: true, open: true }, { name: '사감실', w: 5.0 }, { name: '공용부엌', w: 5.2, fin: 'wet', W: 'W05', F: 'F01' }, { name: '창고', w: 5.2, fin: 'ind' }],
      S: [{ name: '화장실', w: 4.8, fin: 'wet', door: .8 }, { name: '세면장 · 샤워실', w: 4.7, fin: 'wet', door: .75 }, { name: '현관', w: 3.0, lobby: true }, { name: '식당 · 라운지', w: 9.5, door: .12 }] },
    L1: { corr: [-1.2, 1.2], N: [{ name: '계단홀', w: 6.6, stairTop: true, open: true }, { name: '기숙사 A (4인실)', w: 7.7, fin: 'dorm' }, { name: '기숙사 B (4인실)', w: 7.7, fin: 'dorm' }],
      S: [{ name: '공부방', w: 7.0, fin: 'read' }, { name: '휴게실', w: 5.0, fin: 'dorm', open: true }, { name: '화장실 (2층)', w: 5.0, fin: 'wet', door: .3 }, { name: '샤워실 (2층)', w: 5.0, fin: 'wet', door: .3 }] } });
  const F = FURN;
  // 1층 — 사감실: CCTV 관제석 (dorm_log) · 서류장 · 의자
  { const r = byName(R0, '사감실'), cx = (r.x1 + r.x2) / 2; F.desk(B, cx, r.z1 + .5, 0, 0, 1.6, .7, .74); F.chair(B, cx, r.z1 + 1.2, Math.PI, 0);
    [-.45, .45].forEach(dx => B.model('sf_crt_tv', cx + dx, .74, r.z1 + .4, 0));   // CCTV 관제 CRT 모니터 2 (예전: 검은 상자 + 청록 판)
    F.cabinet(B, r.x2 - .4, r.z1 + 1.6, -Math.PI / 2, 0, .9, .45, 1.8, 'GREYSTEEL'); B.box(1.2, .8, .02, 'CORK', cx, 1.7, r.z1 + .07); }
  // 공용부엌: 싱크대 2400 · 냉장고 · 상부장
  { const r = byName(R0, '공용부엌'), cx = (r.x1 + r.x2) / 2; F.sinkCounter(B, cx, r.z1 + .4, 0, 0); B.box(2.4, .7, .35, 'WHITE', cx, 1.9, r.z1 + .24); F.cabinet(B, r.x2 - .45, r.z1 + 1.7, -Math.PI / 2, 0, .7, .7, 1.8, 'WHITE', 2); F.table(B, cx, r.z2 - 1.2, 1.2, .7, .76, 0, 'LPM'); }
  // 식당 · 라운지: 식탁 2 (1800×900) + 의자 4
  { const r = byName(R0, '식당 · 라운지'), cz = (r.z1 + r.z2) / 2 + .4; [r.x1 + 3.4, r.x1 + 6.6].forEach(x => { F.table(B, x, cz, 1.8, .9, .75, 0, 'LPM'); [-1, 1].forEach(s => F.chair(B, x + s * .45, cz + .75, Math.PI, 0, 'FABRIC', .45, .5, .8, true)); }); B.model('sf_sofa', r.x2 - 1.4, 0, r.z2 - .55, Math.PI); B.col(r.x2 - 2.4, r.x2 - .4, r.z2 - 1.0, r.z2 - .1, { h: .45 }); }
  // 로비 · 계단: 신발장 · 게시판
  { const r = byName(R0, '로비 · 계단'); F.shelf(B, r.x1 + 3.2, r.z2 - .3, Math.PI, 0, 2.4, .35, 1.2, 'WOOD', 4); B.box(1.4, .9, .02, 'CORK', r.x1 + 4.6, 1.6, r.z1 + .08); notice08(B, 1.3, .49, r.x1 + 4.6, 1.6, r.z1 + .095, 0);
    // 신발장 안 실내화 · 운동화 (칸마다 몇 켤레 비움) + 호실 안내 표지
    for (let k = 0; k < 3; k++) for (let j = 0; j < 8; j++) { if ((j * 5 + k * 3) % 7 === 2) continue; const x = r.x1 + 3.2 - 1.05 + j * .3, y = .08 + k * (1.1 / 3) + .045; [-.045, .045].forEach(d => B.box(.08, .07, .24, (j + k) % 3 ? 'SHOE' : 'BLANKET', x + d, y, r.z2 - .3 + .02)); }
    B.sign('신발장 · 실내화로 갈아 신을 것', '201 ~ 204호 칸 · 사감', 1.4, .26, r.x1 + 3.2, 1.45, r.z2 - .07, Math.PI, ['#f2ecd8', '#3a2a1a']); }
  { const r = byName(R0, '화장실'); F.toilets(B, r, 4); }
  { const r = byName(R0, '세면장 · 샤워실'); F.showers(B, r, 4); }
  { const r = byName(R0, '창고'); [0, 1].forEach(k => F.shelf(B, r.x1 + 1.3 + k * 2.4, r.z1 + .35, 0, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['PANEL', 'CORK', 'WHITE'])); F.shelf(B, r.x2 - .35, r.z1 + 2.4, -Math.PI / 2, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['BLANKET', 'WHITE']); }
  // 2층 — 기숙사 A/B: 2층침대 2 + 사물함 4 + 책상 2 + 의자 2
  const piv = {};
  ['기숙사 A (4인실)', '기숙사 B (4인실)'].forEach((n, i) => { const r = byName(R1, n);
    F.bunk(B, r.x1 + .7, r.z1 + 1.2, 0, 1); F.bunk(B, r.x1 + 2.0, r.z1 + 1.2, 0, 1);
    F.lockers(B, r.x2 - .35, r.z1 + 1.4, -Math.PI / 2, 1, 4);
    ['김정민', '이상훈', '박성호', '최재원', '정우진', '한승철', '오동규', '윤태식'].slice(i * 4, i * 4 + 4).forEach((nm, k) => { if (i === 0 && k === 3) return;   // 여닫는 문(dorm_locker)엔 붙이지 않는다
      B.sign(nm, `${201 + i}호 · ${k + 1}`, .26, .07, r.x2 - .35 - .278, FH + 1.42, r.z1 + 1.4 - .6 + k * .4, -Math.PI / 2, ['#f4f0e2', '#1a1a1a']); });
    F.desk(B, r.x1 + 4.0, r.z1 + .45, 0, 1); F.desk(B, r.x1 + 5.3, r.z1 + .45, 0, 1); F.chair(B, r.x1 + 4.0, r.z1 + 1.05, Math.PI, 1); F.chair(B, r.x1 + 5.3, r.z1 + 1.05, Math.PI, 1);
    // 4인실 = 책상 4: 나머지 2개는 복도 벽 (문 서쪽) — 스탠드 · 교과서 더미
    [1.0, 2.3].forEach(dx => { F.desk(B, r.x1 + dx, r.z2 - .45, Math.PI, 1); F.chair(B, r.x1 + dx, r.z2 - 1.05, 0, 1); B.box(.22, .16, .3, (dx > 2 ? 'RED' : 'GREEN'), r.x1 + dx - .3, FH + .82, r.z2 - .4); });
    if (i === 0) { const p = new THREE.Group(); p.position.set(B.wx(r.x2 - .1), FH, B.wz(r.z1 + 1.4 + .6)); p.userData.dynamic = true; B.g.add(p); const d = new THREE.Mesh(new THREE.BoxGeometry(.012, 1.74, .38), lib().GREENSTEEL[0]); d.position.set(-.01, .9, -.19); p.add(d); piv.locker = p; piv.lockerAt = [r.x2 - .8, r.z1 + 1.6]; } });
  // 공부방: 책상 4 (카렐) + 의자 4 + 서가
  { const r = byName(R1, '공부방'); for (let k = 0; k < 4; k++) { const x = r.x1 + .9 + k * 1.4; F.desk(B, x, r.z2 - .45, Math.PI, 1); F.chair(B, x, r.z2 - 1.05, 0, 1); B.box(.03, .5, .6, 'PANEL', x + .62, FH + 1.0, r.z2 - .45); }
    F.shelf(B, r.x1 + .4, (r.z1 + r.z2) / 2, Math.PI / 2, 1, 1.8, .35, 1.8, 'WOOD', 5, ['RED', 'BLANKET', 'GREEN']); piv.studyAt = [r.x1 + 2.3, r.z2 - .9]; }
  { const r = byName(R1, '휴게실'), rx = r.x2 - .45, rz = (r.z1 + r.z2) / 2 - .3;   // 빨래건조대 (X자 접이식 · 수건 · 체육복)
    [-.6, .6].forEach(dz => { B.box(.025, 1.0, .025, 'ALU', rx - .2, FH + .5, rz + dz, { rz: .38 }); B.box(.025, 1.0, .025, 'ALU', rx + .2, FH + .5, rz + dz, { rz: -.38 }); });
    for (let k = 0; k < 4; k++) B.box(.012, .012, 1.25, 'ALU', rx - .27 + k * .18, FH + .9 + (k % 3 ? .02 : 0), rz);
    [['TOWEL', -.4], ['WHITE', .05], ['BLANKET', .42], ['TOWEL', .3]].forEach(([m, dz], k) => B.box(.01, .42 + (k % 2) * .1, .34, m, rx - .27 + k * .18, FH + .7 - (k % 2) * .05, rz + dz));
    B.col(rx - .35, rx + .35, rz - .7, rz + .7, { lvl: 1 }); }
  { const r = byName(R1, '휴게실'); F.table(B, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2 + .6, 1.2, .7, .45, 1, 'WOOD'); B.model('sf_sofa', (r.x1 + r.x2) / 2, FH, r.z2 - .55, Math.PI); B.col((r.x1 + r.x2) / 2 - 1, (r.x1 + r.x2) / 2 + 1, r.z2 - 1.0, r.z2 - .1, { lvl: 1, h: .45 });
    // 휴게실 CRT TV (낮은 TV장 위 · 소파를 본다) + 시청 시간 안내
    { const tx = r.x1 + 1.1, tz = (r.z1 + r.z2) / 2 + .6; B.box(.5, .5, 1.0, 'WOOD', tx, FH + .25, tz); B.col(tx - .25, tx + .25, tz - .5, tz + .5, { lvl: 1, h: .5 }); B.model('sf_crt_tv', tx, FH + .5, tz, Math.PI / 2);
      B.sign('TV 시청 22:00 까지', '점호 22:30 · 소등 23:00 · 사감', .7, .2, r.x1 + .08, FH + 1.55, tz, Math.PI / 2, ['#f2ecd8', '#2a2a2a']); } }
  { const r = byName(R1, '화장실 (2층)'); F.toilets(B, r, 3); piv.wcAt = r.sinkAt; }
  { const r = byName(R1, '샤워실 (2층)'); F.showers(B, r, 4); }
  B.addSwitch(1.6, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '1층 형광등 스위치'); B.addSwitch(byName(R1, '계단홀').x2 - .3, byName(R1, '계단홀').z1 + LIN + .01, 0, 1, '2층 형광등 스위치');
  decor08(B, [...R0, ...R1]);   // 2008 소품 보강: 벽시계 · 달력 · 화분 · 정수기 · 상자 더미
  B.finish();
  const sl = byName(R0, '사감실');
  return { B, anchors: { dorm_log: [(sl.x1 + sl.x2) / 2, sl.z1 + 1.15, .95, 0], dorm_locker: [...piv.lockerAt, 1.1, 1, { anim: { type: 'hinge', doorPiv: piv.locker, openAngle: 1.45, t: 0, active: false } }], dorm_study: [...piv.studyAt, 1.0, 1], campus_wc: [...piv.wcAt, .85, 1] } };
}

function buildUnion(ctx, Z) {   // 학생회관 22 × 14m · 2층 (학생자치 · 동아리)
  const B = new Fac(ctx, Z, { id: 'union', name: '학생회관', levels: 2 });
  const { R0, R1 } = buildTwoStory(B, { shell: { sign: '학 생 회 관', signSub: 'STUDENT UNION · 동아리연합회관' },
    L0: { corr: [-1.2, 1.2], N: [{ name: '중앙 로비 · 계단', w: 6.6, stair: true, open: true }, { name: '학생회실', w: 7.7 }, { name: '동아리실 1', w: 7.7 }],
      S: [{ name: '교지편집부실', w: 4.5, door: .5 }, { name: '공용 창고', w: 5.0, fin: 'ind', door: .5 }, { name: '현관', w: 3.0, lobby: true }, { name: '학생식당', w: 9.5, door: .1 }] },
    L1: { corr: [-1.2, 1.2], N: [{ name: '계단홀', w: 6.6, stairTop: true, open: true }, { name: '동아리실 2', w: 7.7 }, { name: '동아리실 3', w: 7.7 }],
      S: [{ name: '회의실', w: 7.0 }, { name: '다목적실', w: 8.5, F: 'F03' }, { name: '휴게공간', w: 6.5, open: true }] } });
  const F = FURN, piv = {};
  // 학생식당: 테이블 6 (1800×750) × 의자 36
  { const r = byName(R0, '학생식당'); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = r.x1 + 2.7 + i * 3.9, z = r.z1 + 1.15 + j * 1.75;
      F.table(B, x, z, 1.8, .75, .74, 0, 'LPM'); for (let k = -1; k <= 1; k++) { F.chair(B, x + k * .58, z - .62, 0, 0, 'WOOD', .42, .45, .82); F.chair(B, x + k * .58, z + .62, Math.PI, 0, 'WOOD', .42, .45, .82); } }
    // 퇴식대 (식판 반납 · 동쪽 벽): 스테인리스 선반 + 쌓인 식판 · 수저통 · 잔반통 + 안내 / 남쪽 벽 이번 주 식단표
    const tx = r.x2 - .38, tz = r.z1 + 2.75; F.table(B, tx, tz, 1.8, .6, .9, 0, 'SS', 'SS', Math.PI / 2);
    for (let k = 0; k < 3; k++) for (let n = 0; n < 7 - k * 2; n++) B.box(.36, .018, .48, n % 4 ? 'SS' : 'HDPE_GR', tx, .9 + .01 + n * .02, tz - .55 + k * .42);
    [-.03, .09].forEach((dx, k) => { B.cyl(.07, .065, .18, 'SS', tx + dx, .99, tz + .55, { open: true }); for (let j = 0; j < 6; j++) B.box(.008, .22, .008, k ? 'CHROME' : 'SS', tx + dx + Math.sin(j * 2.1) * .03, 1.02, tz + .55 + Math.cos(j * 2.1) * .03, { rz: Math.sin(j) * .12 }); });   // 수저통 (숟가락 · 젓가락)
    B.cyl(.22, .2, .55, 'HDPE_GR', tx - .05, .275, tz + 1.25); B.col(tx - .27, tx + .17, tz + 1.03, tz + 1.47, {});
    B.box(.02, .26, .84, 'ALU', tx + .285, 1.15, tz - .1); B.sign('퇴 식 구', '식판 · 수저 분리해서 반납', .8, .2, tx + .27, 1.15, tz - .1, -Math.PI / 2, ['#2a2a2a', '#f0f0f0']);   // 탁상 안내판 (뒤 벽은 창)
    const mz = r.z1 + 3.0; B.box(.03, 1.0, 1.5, 'BOARD', r.x1 + .08, 1.75, mz); B.sign('이번 주 식단 (10월 2주)', '월 김치볶음밥 · 화 카레 · 수 짜장 · 목 비빔밥 · 금 떡볶이', 1.36, .3, r.x1 + .1, 2.05, mz, Math.PI / 2, ['#24382e', '#f2ecd8']);   // 서쪽 칸막이벽 (남쪽 벽은 창)
    for (let k = 0; k < 4; k++) B.box(.005, .27, .2, k % 2 ? 'WHITE' : 'PANEL', r.x1 + .1, 1.6 - (k % 2) * .05, mz + .45 - k * .3, { rx: (k - 1.5) * .04 }); }
  // 교지편집부실 (v545 · 예전 매점 — 매점은 야외 학우매점 하나만): Flow 도면 · 배치도 → Blender 세트 하나 (tools/tex/mag_room.py, 원점 = 방 북서 모서리)
  { const r = byName(R0, '교지편집부실'), X = r.x1, Z = r.z1; B.model('sf_magazine_room08', X, 0, Z, 0);
    B.col(X + .16, X + 1.5, Z + 1.72, Z + 3.06, { h: .74 });   // 마주 붙인 편집 책상 2 (서쪽 창가)
    B.col(X + .66, X + 1.04, Z + 1.18, Z + 1.56, { h: .45 }); B.col(X + .69, X + 1.07, Z + 3.27, Z + 3.65, { h: .45 });   // 의자 2
    B.col(X + 3.84, X + 4.4, Z + .53, Z + 1.52, { h: .75 }); B.col(X + 3.73, X + 4.4, Z + 1.58, Z + 2.5, { h: 1.32 }); B.col(X + 4.0, X + 4.4, Z + 2.62, Z + 4.55, {});   // 프린터 수납장 · 서류함 · 책장
    B.col(X + 1.96, X + 3.56, Z + 4.74, Z + 5.42, { h: 1.0 }); B.col(X + .1, X + .98, Z + 4.52, Z + 5.4, { h: .5 }); }   // 라이트 테이블 · 종이 묶음
  { const r = byName(R0, '공용 창고'); F.shelf(B, r.x1 + 1.2, r.z2 - .35, Math.PI, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['PANEL', 'CORK']); F.shelf(B, r.x2 - 1.2, r.z2 - .35, Math.PI, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['WHITE', 'CORK']); }
  // 학생회실: 수납장 2 (union_locker) + 회의 책상
  { const r = byName(R0, '학생회실'); F.cabinet(B, r.x1 + .9, r.z1 + .3, 0, 0, .9, .45, 1.8, 'GREYSTEEL'); F.cabinet(B, r.x1 + 1.85, r.z1 + .3, 0, 0, .9, .45, 1.8, 'WOOD');
    F.desk(B, (r.x1 + r.x2) / 2 + 1, (r.z1 + r.z2) / 2, 0, 0, 1.2, .7, .74); F.desk(B, (r.x1 + r.x2) / 2 + 2.25, (r.z1 + r.z2) / 2, 0, 0, 1.2, .7, .74); F.chair(B, (r.x1 + r.x2) / 2 + 1, (r.z1 + r.z2) / 2 + .7, Math.PI, 0); F.chair(B, (r.x1 + r.x2) / 2 + 2.25, (r.z1 + r.z2) / 2 + .7, Math.PI, 0);
    const p = new THREE.Group(); p.position.set(B.wx(r.x1 + .9 - .45), 0, B.wz(r.z1 + .3 + .23)); p.userData.dynamic = true; B.g.add(p); const d = new THREE.Mesh(new THREE.BoxGeometry(.44, 1.74, .012), lib().GREYSTEEL[0]); d.position.set(.22, .9, .01); p.add(d); piv.locker = p; piv.lockerAt = [r.x1 + .9, r.z1 + 1.0];
    B.box(2.4, 1.2, .03, 'WHITE', (r.x1 + r.x2) / 2 + 1.6, 1.5, r.z1 + .08); }
  // 동아리실 1·2·3: 동아리 책상 8 (1200×700) + 수납장
  [[R0, '동아리실 1', 3], [R1, '동아리실 2', 3], [R1, '동아리실 3', 2]].forEach(([R, n, cnt]) => { const r = byName(R, n), l = r.lvl;
    for (let k = 0; k < cnt; k++) { const x = r.x1 + 1.4 + k * 1.6; F.desk(B, x, (r.z1 + r.z2) / 2 - .4, 0, l, 1.2, .7, .74); F.chair(B, x, (r.z1 + r.z2) / 2 + .3, Math.PI, l); }
    F.cabinet(B, r.x2 - .35, r.z1 + 1.0, -Math.PI / 2, l, .9, .45, 1.8, 'GREYSTEEL'); B.box(2.0, 1.0, .03, 'BOARD', (r.x1 + r.x2) / 2, l * FH + 1.5, r.z1 + .08);
    // 동아리 현판 + 손으로 그린 모집 포스터 (전지 · 매직) — 칠판 양옆 벽
    const club = { '동아리실 1': ['사진부 「빛그림」', '흑백 현상 · 10월 출사 · 신입 부원 모집', '#2a2a2a', '#f2ecd8'], '동아리실 2': ['밴드부 「소리샘」', '축제 공연 연습 · 화 · 목 17:00', '#7a1f1f', '#f8e8c8'], '동아리실 3': ['문예부 「글나래」', '교지 원고 마감 10월 24일', '#1f3a5a', '#eef2f6'] }[n];
    B.sign(club[0], club[1], 1.6, .34, (r.x1 + r.x2) / 2, l * FH + 2.32, r.z1 + .1, 0, [club[2], club[3]]);
    [-1.6, 1.6].forEach((dx, k) => B.mesh(new THREE.PlaneGeometry(.62, .86), new THREE.MeshStandardMaterial({ map: posterTex(k ? '부원 모집' : club[0].split(' ')[0], k ? ['2008 2학기', '학생회관 ' + (l + 1) + '층', '관심 있는 1학년', '누구나 환영!'] : ['가을 축제', '「서린제」', '10. 31 (금)', '많이 와 주세요'], k ? '#f0d848' : '#e9e3d2', k ? '#1a1a1a' : club[2]), roughness: .9 }), (r.x1 + r.x2) / 2 + dx, l * FH + 1.45, r.z1 + .1, { rz: (k - .5) * .04 })); });
  // 회의실: 회의 테이블 2 (2400×1200) + 의자
  { const r = byName(R1, '회의실'), cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2; F.table(B, cx - 1.25, cz, 2.4, 1.2, .74, 1, 'LPM'); F.table(B, cx + 1.25, cz, 2.4, 1.2, .74, 1, 'LPM');
    for (let k = -2; k <= 2; k++) { if (!k) continue; F.chair(B, cx + k * 1.0, cz - .9, 0, 1); F.chair(B, cx + k * 1.0, cz + .9, Math.PI, 1); } F.cabinet(B, r.x1 + .5, r.z2 - .3, Math.PI, 1, .9, .45, 1.8, 'WOOD'); }
  // 다목적실 (소극장): 낮은 무대 + 음향 콘솔 (union_console) + 접이식 의자
  { const r = byName(R1, '다목적실'), cx = (r.x1 + r.x2) / 2; B.box(r.x2 - r.x1 - .2, .4, 2.0, 'DARKWOOD', cx, FH + .2, r.z2 - 1.1); B.col(r.x1 + .1, r.x2 - .1, r.z2 - 2.1, r.z2 - .1, { lvl: 1, h: .4 });
    B.box(r.x2 - r.x1 - .4, 2.4, .05, 'VELVET', cx, FH + 1.6, r.z2 - .15);
    F.table(B, r.x1 + 1.2, r.z1 + .6, 1.2, .6, .76, 1, 'BLACK', 'FRAME'); B.box(.9, .08, .45, 'BLACK', r.x1 + 1.2, FH + .82, r.z1 + .6, { rx: -.2 }); piv.consoleAt = [r.x1 + 1.2, r.z1 + 1.2];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) F.chair(B, r.x1 + 2.6 + j * .9, r.z1 + 1.1 + i * .95, 0, 1, 'RED'); }   // 무대(+z)를 본다 — 예전엔 열다섯 개가 다 무대를 등졌다
  { const r = byName(R1, '휴게공간'); B.model('sf_sofa', (r.x1 + r.x2) / 2, FH, r.z2 - .55, Math.PI); B.col((r.x1 + r.x2) / 2 - 1, (r.x1 + r.x2) / 2 + 1, r.z2 - 1.0, r.z2 - .1, { lvl: 1, h: .45 }); F.table(B, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2, .9, .6, .45, 1, 'WOOD'); }
  { const r = byName(R0, '중앙 로비 · 계단'); B.box(1.6, 1.0, .02, 'CORK', r.x1 + 4.5, 1.6, r.z1 + .08); F.table(B, r.x1 + 1.4, r.z2 - .6, 1.6, .6, .9, 0, 'WOOD', 'WOOD'); }
  B.addSwitch(1.6, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '1층 형광등 스위치'); B.addSwitch(byName(R1, '계단홀').x2 - .3, byName(R1, '계단홀').z1 + LIN + .01, 0, 1, '2층 형광등 스위치');
  decor08(B, [...R0, ...R1]);   // 2008 소품 보강: 벽시계 · 달력 · 화분 · 정수기 · 상자 더미
  B.finish();
  return { B, anchors: { union_locker: [...piv.lockerAt, 1.1, 0, { anim: { type: 'hinge', doorPiv: piv.locker, openAngle: -1.5, t: 0, active: false } }], union_console: [...piv.consoleAt, 1.0, 1] } };
}

function buildHistory(ctx, Z) {   // 역사관 15.6 × 10.6m · 2층 (학교 · 지역 기록 전시)
  const B = new Fac(ctx, Z, { id: 'hist', name: '역사관', levels: 2 });
  const { R0, R1 } = buildTwoStory(B, { shell: { sign: '서린고 역사관', signSub: '개교기념관 · SEORIN HISTORY HALL', winStep: 2.8 },
    L0: { corr: [-1.0, 1.0], corrFin: 'exh', N: [{ name: '중앙 로비 · 계단', w: 5.6, stair: true, open: true, fin: 'exh' }, { name: '학교역사 전시', w: 5.0, fin: 'exh', open: true }, { name: '지역역사 전시', w: 5.0, fin: 'exh', open: true }],
      S: [{ name: '사무실', w: 6.3, door: .8 }, { name: '현관', w: 3.0, lobby: true, fin: 'exh' }, { name: '자료 보관실', w: 6.3, fin: 'ind', door: .2 }] },
    L1: { corr: [-1.0, 1.0], corrFin: 'exh', N: [{ name: '계단홀', w: 5.6, stairTop: true, open: true, fin: 'exh' }, { name: '기획전시실', w: 5.0, fin: 'exh', open: true }, { name: '아카이브 열람실', w: 5.0, fin: 'read' }],
      S: [{ name: '보존실', w: 7.8, fin: 'ind', door: .3 }, { name: '관리실', w: 7.8, door: .7 }] } });
  const F = FURN, an = {};
  const exhibit = (y, x, z, k) => { const cols = ['RED', 'CORK', 'WHITE', 'BLANKET', 'PANEL']; for (let i = 0; i < 4; i++) B.box(.22, .02 + (i % 2) * .16, .16, cols[(k + i) % 5], x - .6 + i * .4, y + .02 + (i % 2) * .08, z); };
  // 1층 로비: 안내 데스크 (1800×700×1000)
  { const r = byName(R0, '중앙 로비 · 계단'); B.box(1.8, 1.0, .7, 'WOOD', r.x2 - 1.3, .5, r.z2 - .55); B.box(1.84, .04, .74, 'DARKWOOD', r.x2 - 1.3, 1.02, r.z2 - .55); B.col(r.x2 - 2.2, r.x2 - .4, r.z2 - .9, r.z2 - .2, { lvl: 0, h: 1.0 }); }
  // 학교역사 전시: 대형 진열장 4 (1800×750×950) + 벽면 패널 3 + 타임캡슐 진열 (east_museum)
  { const r = byName(R0, '학교역사 전시'), cx = (r.x1 + r.x2) / 2; [[-1.15, -.9], [1.15, -.9], [-1.15, .9], [1.15, .9]].forEach(([dx, dz], k) => F.vitrine(B, cx + dx, (r.z1 + r.z2) / 2 + dz, 0, 0, 1.4, .75, .95, 'DARKWOOD', y => exhibit(y, cx + dx, (r.z1 + r.z2) / 2 + dz, k)));
    [-1.5, 0, 1.5].forEach((dx, k) => F.panel(B, cx + dx, r.z1 + .1, 0, 0, 'PANEL', ['2008 · 개교 40주년', '역대 교장 · 졸업 앨범', '방송부 30년사'][k]));
    {   // 타임캡슐 (2008 매설 · 스테인리스 원통 + 뚜껑 띠 + 볼트 + 황동 명판) — 예전 회색 상자
      const tx = cx + 1.1, tz = (r.z1 + r.z2) / 2 - 1.0; B.box(.62, .04, .4, 'DARKWOOD', tx, .97, tz); B.cyl(.17, .17, .44, 'SS', tx, 1.2, tz, { rz: Math.PI / 2, seg: 18 });
      [-.2, .2].forEach(d => B.cyl(.185, .185, .04, 'CHROME', tx + d, 1.2, tz, { rz: Math.PI / 2, seg: 18 })); B.box(.18, .07, .005, 'BRASS', tx, 1.2, tz + .172); } an.museum = [cx + 1.1, (r.z1 + r.z2) / 2 - .3]; }
  // 지역역사 전시: 진열장 2 + 벽면 패널 3
  { const r = byName(R0, '지역역사 전시'), cx = (r.x1 + r.x2) / 2; [-1.15, 1.15].forEach((dx, k) => F.vitrine(B, cx + dx, (r.z1 + r.z2) / 2, 0, 0, 1.4, .75, .95, 'DARKWOOD', y => exhibit(y, cx + dx, (r.z1 + r.z2) / 2, k + 2)));
    [-1.5, 0, 1.5].forEach((dx, k) => F.panel(B, cx + dx, r.z1 + .1, 0, 0, 'PANEL', ['서린동 옛 지도', '1970년대 학교 앞 거리', '지역 신문 스크랩'][k]));
    [['기증품 · 졸업생 기증', '1회 졸업 앨범 · 교복 단추 · 학생증 (1971)'], ['기증품 · 서린동 주민 기증', '옛 교문 현판 탁본 · 등사기 (1999)']].forEach(([t, d], k) => B.sign(t, d, .62, .13, cx + (k ? 1.15 : -1.15), .62, (r.z1 + r.z2) / 2 + .39, 0, ['#efe6cf', '#3a2a18'])); }
  // 사무실: 책상 2 + 서가 2
  { const r = byName(R0, '사무실'); F.desk(B, r.x1 + 1.3, r.z1 + 1.4, 0, 0, 1.2, .6, .72); F.desk(B, r.x1 + 2.7, r.z1 + 1.4, 0, 0, 1.2, .6, .72); F.chair(B, r.x1 + 1.3, r.z1 + 2.0, Math.PI, 0); F.chair(B, r.x1 + 2.7, r.z1 + 2.0, Math.PI, 0);
    F.shelf(B, r.x2 - .35, r.z1 + 1.3, -Math.PI / 2, 0, .9, .45, 1.8, 'GREYSTEEL', 5, ['WHITE', 'PANEL']); F.shelf(B, r.x2 - .35, r.z1 + 2.3, -Math.PI / 2, 0, .9, .45, 1.8, 'GREYSTEEL', 5, ['CORK', 'WHITE']); }
  // 자료 보관실: 자료 서가 5
  { const r = byName(R0, '자료 보관실'); for (let k = 0; k < 5; k++) F.shelf(B, r.x1 + .7 + k * 1.05, r.z2 - .35, Math.PI, 0, .9, .45, 1.8, 'GREYSTEEL', 5, ['PANEL', 'CORK', 'WHITE']); }
  // 2층 기획전시실: 진열장 2 + 패널 3 + 레일 조명
  { const r = byName(R1, '기획전시실'), cx = (r.x1 + r.x2) / 2; [-1.1, 1.1].forEach((dx, k) => F.vitrine(B, cx + dx, (r.z1 + r.z2) / 2, 0, 1, 1.8, .75, .95, 'DARKWOOD', y => exhibit(y, cx + dx, (r.z1 + r.z2) / 2, k)));
    [-1.5, 0, 1.5].forEach((dx, k) => F.panel(B, cx + dx, r.z1 + .1, 0, 1, 'PANEL', ['기획전 · 잊힌 이름들', '2008.10.12', '방송실 마지막 큐시트'][k])); F.railLamps(B, r.x1 + .3, r.x2 - .3, r.z1 + 1.2, FH + CEIL - .06); }
  // 아카이브 열람실: 열람 테이블 3 (1800×900) + 자료 서가 4
  { const r = byName(R1, '아카이브 열람실'); [0, 1].forEach(k => { F.table(B, r.x1 + 1.4 + k * 2.2, (r.z1 + r.z2) / 2 + .3, 1.8, .9, .74, 1, 'WOOD'); F.chair(B, r.x1 + 1.4 + k * 2.2, (r.z1 + r.z2) / 2 + 1.0, Math.PI, 1); });
    for (let k = 0; k < 4; k++) F.shelf(B, r.x1 + .6 + k * 1.0, r.z1 + .3, 0, 1, .9, .45, 1.8, 'GREYSTEEL', 5, ['WHITE', 'CORK', 'PANEL']); }
  // 보존실: 철제 보존함 4 + 열람 테이블 1
  { const r = byName(R1, '보존실'); for (let k = 0; k < 4; k++) F.cabinet(B, r.x1 + .7 + k * 1.0, r.z2 - .3, Math.PI, 1, .9, .45, 1.8, 'STEEL', 2); F.table(B, r.x2 - 1.6, r.z1 + 1.4, 1.8, .9, .74, 1, 'WOOD'); }
  // 관리실: 책상 + 캐비닛
  { const r = byName(R1, '관리실'); F.desk(B, r.x1 + 1.6, r.z1 + 1.2, 0, 1, 1.4, .7, .74); F.chair(B, r.x1 + 1.6, r.z1 + 1.85, Math.PI, 1); F.cabinet(B, r.x2 - .4, r.z1 + 1.2, -Math.PI / 2, 1, .9, .45, 1.8, 'GREYSTEEL'); }
  // 1층 복도 연표 띠 (사무실 복도 벽 · 1968 개교 ~ 2008 개교 40주년) — 한 장의 캔버스
  { const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#2b2219'; g.fillRect(0, 0, 2048, 256); g.fillStyle = '#c9a85a'; g.fillRect(40, 128, 1968, 6);
    g.textAlign = 'center'; g.font = 'bold 34px "Noto Sans KR", sans-serif'; g.fillText('서린고등학교 발자취 · 1968 ~ 2008', 1024, 52);
    [['1968', '개교 · 6학급'], ['1971', '제1회 졸업'], ['1978', '신관 준공'], ['1988', '체육관 준공'], ['2008', '개교 40주년 · 방송제'], ['2003', '급식실 개관'], ['2008', '개교 40주년']].forEach(([y, t], i) => { const x = 140 + i * 295;
      g.fillStyle = '#c9a85a'; g.beginPath(); g.arc(x, 131, 12, 0, 7); g.fill(); g.font = 'bold 40px "Noto Sans KR", sans-serif'; g.fillText(y, x, 105); g.fillStyle = '#efe6cf'; g.font = '500 28px "Noto Sans KR", sans-serif'; g.fillText(t, x, 190, 280); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; B.mesh(new THREE.PlaneGeometry(3.6, .45), new THREE.MeshStandardMaterial({ map: t, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }), -5.3, 1.55, .845, { ry: Math.PI }); B.box(3.68, .53, .025, 'DARKWOOD', -5.3, 1.55, .865); B.box(3.72, .03, .05, 'BRASS', -5.3, 1.29, .85);
    (B.g.userData.artAvoid ||= []).push(...[-6.6, -5.3, -4.0].map(x => ({ x: B.wx(x), z: B.wz(.85), y: 1, r: .8 }))); }   // 액자(artFrames)가 연표 위에 걸리지 않게
  // 벽면 패널 (나머지 3): 복도 · 계단홀
  F.panel(B, 2.5, -1.0 + .1, 0, 1, 'PANEL', '연혁 1968 ~ 2008'); F.panel(B, 4.0, -1.0 + .1, 0, 1, 'PANEL', '교가 · 교훈'); F.panel(B, -2.0, 1.0 - .1, Math.PI, 0, 'PANEL', '관람 안내');
  B.addSwitch(1.6, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '1층 형광등 스위치'); B.addSwitch(byName(R1, '계단홀').x2 - .3, byName(R1, '계단홀').z1 + LIN + .01, 0, 1, '2층 형광등 스위치');
  decor08(B, [...R0, ...R1]);   // 2008 소품 보강: 벽시계 · 달력 · 화분 · 정수기 · 상자 더미
  B.finish();
  return { B, anchors: { east_museum: [...an.museum, 1.1, 0] } };
}

function buildAstro(ctx, Z) {   // 과학천문관 20 × 16m · 2층 (천문 교육 · 관측) + 관측돔
  const B = new Fac(ctx, Z, { id: 'astro', name: '과학천문관', levels: 2 });
  const { R0, R1 } = buildTwoStory(B, { shell: { sign: '서린 과학천문관', signSub: 'SEORIN SCIENCE & ASTRONOMY HALL', ext: 'CONC', noRoofKit: true },
    L0: { corr: [-1.2, 1.2], N: [{ name: '로비 · 계단', w: 6.6, stair: true, open: true }, { name: '천체투영실', w: 7.4, noLamps: true }, { name: '전시실', w: 6.0, fin: 'exh' }],
      S: [{ name: '장비보관', w: 8.5, fin: 'ind', door: .8 }, { name: '현관', w: 3.0, lobby: true }, { name: '관측 제어실', w: 8.5, door: .15 }] },
    L1: { corr: [-1.2, 1.2], corrFin: 'exh', N: [{ name: '계단홀', w: 6.6, stairTop: true, open: true }, { name: '관측돔 · 망원경', w: 13.4, noCeil: true, noLamps: true }],
      S: [{ name: '관측 준비실', w: 6.0, door: .8 }, { name: '전시 복도', w: 8.0, fin: 'exh', open: true }, { name: '장비 점검실', w: 6.0, fin: 'ind', door: .2 }] } });
  const F = FURN, an = {}, H = B.H;
  // 천체투영실 (소형 플라네타리움): 지름 5.6m 반구 스크린 (천장 아래 · 별 그림) + 가운데 투영기 + 둘러앉는 객석 3열
  { const r = byName(R0, '천체투영실'), cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2, rad = 2.8;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#0b1226'; g.fillRect(0, 0, 1024, 256);
    for (let k = 0; k < 900; k++) { const a = (Math.sin(k * 12.9898) * 43758.5453) % 1, b = (Math.sin(k * 78.233) * 12543.21) % 1; g.fillStyle = k % 9 ? 'rgba(230,236,255,.75)' : '#fff6d0'; g.fillRect(Math.abs(a) * 1024, Math.abs(b) * 256, k % 9 ? 1.5 : 3, k % 9 ? 1.5 : 3); }
    g.strokeStyle = 'rgba(160,190,255,.35)'; g.lineWidth = 1.5; g.beginPath(); [[300, 60], [360, 90], [420, 80], [470, 120], [430, 160], [360, 150], [360, 90]].forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();   // 페가수스 사각형 (가을 별자리)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const dg = new THREE.SphereGeometry(rad, 36, 10, 0, Math.PI * 2, 0, Math.PI / 2); dg.scale(1, .28, 1);
    B.mesh(dg, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }), cx, CEIL - rad * .28 - .02, cz);
    B.cyl(rad + .04, rad + .04, .08, 'WHITE', cx, CEIL - rad * .28 - .02, cz, { seg: 36, open: true });   // 스크린 테두리
    {   // 돔 둘레 간접조명 코브 (형광등 대신): 스크린 테두리 바깥 석고 턱 + 위로 향한 띠 조명 — 같은 층 형광등 묶음(스위치) · 전기 배선 점에 넣는다
      const ry = CEIL - rad * .28 - .02; B.cyl(rad + .34, rad + .34, .16, 'WHITE', cx, ry - .06, cz, { seg: 40, open: true }); B.geo(new THREE.RingGeometry(rad + .06, rad + .34, 40, 1).rotateX(-Math.PI / 2), 'WHITE', cx, ry - .14, cz);
      const tg = new THREE.TorusGeometry(rad + .2, .018, 4, 48); tg.rotateX(Math.PI / 2); tg.translate(B.wx(cx), ry + .01, B.wz(cz)); (B.lamps[0] ||= []).push(tg);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; (B.g.userData.lampPts ||= []).push({ x: B.wx(cx + Math.cos(a) * (rad + .2)), y: ry - .1, z: B.wz(cz + Math.sin(a) * (rad + .2)), lvl: 0 }); }
      // 객석 통로 바닥 유도등 (작은 호박색 점) · 감지기 하나
      [-1, 1].forEach(s => B.box(.08, .03, .04, 'BRASS', cx + s * .9, .02, r.z2 - .6)); B.cyl(.07, .06, .045, 'WHITE', r.x2 - .6, CEIL - .022, r.z2 - .6, { seg: 14 }); }
    B.cyl(.12, .2, .9, 'BLACK', cx, .45, cz, { seg: 12 }); B.sph(.26, 'SOOT', cx, 1.1, cz, { ws: 14, hs: 10 }); B.col(cx - .3, cx + .3, cz - .3, cz + .3, { lvl: 0, h: 1.3 });   // 투영기
    for (let row = 0; row < 3; row++) for (let k = -2; k <= 2; k++) { if ((row === 2 && Math.abs(k) === 2) || (row && !k)) continue; const a = k * .42, rr = 1.2 + row * .9, x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr; if (z > r.z2 - .5) continue; F.chair(B, x, z, Math.PI + a, 0, 'RED'); }
    B.sign('천체투영실', '상영 중 출입 자제 · 가을 별자리 (10월)', .9, .2, r.x1 + .1, 1.6, cz, Math.PI / 2, ['#0b1226', '#dfe6ff']); }
  // 전시실: 전시 진열장 4 (1200×600×2100) + 패널 4 + 태양계 모형 (astro_orrery)
  { const r = byName(R0, '전시실'), cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2;
    for (let k = 0; k < 4; k++) F.vitrine(B, r.x1 + .9 + k * 1.4, r.z1 + .45, 0, 0, 1.2, .6, 2.1, 'DARKWOOD', y => { for (let i = 0; i < 3; i++) B.sph(.07 + i * .02, ['SOOT', 'REFRACT', 'GREYSTEEL'][i], r.x1 + .6 + k * 1.4 + i * .3, y + .4 + i * .5, r.z1 + .45, { ws: 10, hs: 8 }); });
    [-2.0, -.7, .7, 2.0].forEach((dx, k) => F.panel(B, cx + dx, r.z2 - .1, Math.PI, 0, 'PANEL', ['태양계', '은하수와 성운', '혜성 · 운석', '별자리 지도'][k]));
    B.cyl(.4, .5, .9, 'DARKWOOD', cx, .45, cz + .4, { seg: 18 }); B.col(cx - .5, cx + .5, cz - .1, cz + .9, { lvl: 0, h: .9 });
    const op = new THREE.Group(); op.position.set(B.wx(cx), 1.0, B.wz(cz + .4)); op.userData.dynamic = true; B.g.add(op);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xff9020, emissiveIntensity: .9 })); sun.position.y = .12; op.add(sun);
    [.18, .26, .34, .42].forEach((rad, i) => { const pl = new THREE.Mesh(new THREE.SphereGeometry(.025 + i * .006, 10, 8), PM([0x9a8a7a, 0xd8b070, 0x3a70c0, 0xc05030][i], .6)); pl.position.set(Math.cos(i * 1.7) * rad, .12, Math.sin(i * 1.7) * rad); op.add(pl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, .003, 4, 48), PM(0xb8a060, .4, .8)); ring.rotation.x = Math.PI / 2; ring.position.y = .12; op.add(ring); });
    an.orrery = { piv: op, at: [cx, cz + 1.3] }; an.caseAt = [r.x1 + 2.3, r.z1 + 1.1]; }
  // 관측 제어실: 관측 콘솔 2 (1800×800) + 모니터 + 서버랙 (astro_console)
  { const r = byName(R0, '관측 제어실'); [0, 1].forEach(k => { const x = r.x1 + 2.6 + k * 3.2, z = r.z2 - .55; F.table(B, x, z, 1.8, .8, .75, 0, 'LPM', 'FRAME', Math.PI);
      [-.5, 0, .5].forEach(dx => { B.box(.48, .32, .04, 'BLACK', x + dx, .75 + .22, z + .15); B.box(.44, .28, .01, 'TEAL', x + dx, .75 + .22, z + .128); }); F.chair(B, x, z - .7, 0, 0); });
    B.box(.6, 2.0, .8, 'BLACK', r.x2 - .5, 1.0, r.z2 - .6); B.col(r.x2 - .8, r.x2 - .2, r.z2 - 1.0, r.z2 - .2, { lvl: 0 }); an.consoleAt = [r.x1 + 2.6, r.z2 - 1.35]; }
  // 장비보관: 수납장 3 (900×450×1800)
  { const r = byName(R0, '장비보관'); for (let k = 0; k < 3; k++) F.cabinet(B, r.x1 + .8 + k * 1.0, r.z2 - .3, Math.PI, 0, .9, .45, 1.8, 'GREYSTEEL'); B.box(1.0, .6, .6, 'GREYSTEEL', r.x1 + 1.0, .3, r.z1 + 1.0); B.col(r.x1 + .5, r.x1 + 1.5, r.z1 + .7, r.z1 + 1.3, { lvl: 0, h: .6 }); }
  // 2층 전시 복도: 진열장 4 + 패널 4
  { const r = byName(R1, '전시 복도'); for (let k = 0; k < 4; k++) F.vitrine(B, r.x1 + 1.0 + k * 2.0, r.z2 - .4, 0, 1, 1.2, .6, 2.1, 'DARKWOOD');
    [0, 1, 2, 3].forEach(k => F.panel(B, r.x1 + 1.0 + k * 2.0, r.z1 + .1 + .6, 0, 1, 'PANEL', ['2008 관측 일지', '천문부 연혁', '페가수스자리', '망원경의 구조'][k])); }
  // 관측 준비실 · 장비 점검실: 수납장 2 + 작업대
  { const r = byName(R1, '장비 점검실'); [0, 1].forEach(k => F.cabinet(B, r.x1 + .8 + k * 1.0, r.z2 - .3, Math.PI, 1, .9, .45, 1.8, 'GREYSTEEL')); F.table(B, r.x2 - 1.4, r.z1 + 1.2, 1.6, .7, .85, 1, 'SS', 'FRAME'); }
  { const r = byName(R1, '관측 준비실'); F.table(B, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2, 1.6, .8, .74, 1, 'LPM'); F.chair(B, (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2 + .7, Math.PI, 1); B.box(1.4, .9, .02, 'BOARD', (r.x1 + r.x2) / 2, FH + 1.6, r.z1 + .08); }
  // 관측돔 (2층 북측 · 반지름 4.6m 은빛 돔 + 슬릿) + 천체망원경 (2500×800×2000, astro_scope)
  { const r = byName(R1, '관측돔 · 망원경'), cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2, rad = 3.0;
    // 돔 아래 둥근 드럼 (지붕 위) + 돔
    B.cyl(rad + .15, rad + .15, .6, 'CONC', cx, H + .3, cz, { seg: 40 });
    const dome = B.sph(rad, 'DOME', cx, H + .6, cz, { ws: 40, hs: 16, thL: Math.PI / 2 });
    B.box(.9, .05, rad * 1.6, 'BLACK', cx, H + .6 + rad * .62, cz - rad * .2, { rx: -.6 });
    // 돔 안쪽 (2층 실에서 올려다보는 면): 뒤집힌 반구 + 천장 링
    const inner = new THREE.SphereGeometry(rad - .05, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); inner.scale(1, 1, 1); const im = B.mesh(inner, new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .7, side: THREE.BackSide }), cx, H + .6, cz);
    B.plane(r.x2 - r.x1, r.z2 - r.z1, 'C02', cx, FH + 3.2, cz, { up: false }); // 돔 둘레 평천장 (구멍은 돔이 보이게 아래 링으로 처리)
    B.cyl(rad + .05, rad + .05, .4, 'C02', cx, FH + 3.0, cz, { seg: 40, open: true });
    // 망원경 받침 · 경통
    B.cyl(.35, .45, .9, 'GREYSTEEL', cx, FH + .45, cz, { seg: 16 }); B.box(.5, .3, .5, 'BLACK', cx, FH + 1.05, cz); B.cyl(.17, .17, 2.4, 'WHITE', cx, FH + 1.6, cz - .4, { rx: -.95, seg: 18 }); B.cyl(.2, .2, .2, 'BLACK', cx, FH + 2.55, cz - 1.12, { rx: -.95, seg: 18 }); B.cyl(.05, .05, .4, 'BLACK', cx + .25, FH + 1.3, cz + .1, { rx: -.95 });
    B.col(cx - .5, cx + .5, cz - .5, cz + .5, { lvl: 1 }); an.scopeAt = [cx, cz + 1.0];
    lampsGrid(B, { x1: r.x1, x2: r.x2, z1: r.z1, z2: r.z2, lvl: 1, ceil: 3.2 }, 3.2); }
  B.addSwitch(1.6, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '1층 형광등 스위치'); B.addSwitch(byName(R1, '계단홀').x2 - .3, byName(R1, '계단홀').z1 + LIN + .01, 0, 1, '2층 형광등 스위치');
  decor08(B, [...R0, ...R1]);   // 2008 소품 보강: 벽시계 · 달력 · 화분 · 정수기 · 상자 더미
  B.finish();
  return { B, anchors: { astro_console: [...an.consoleAt, 1.1, 0], astro_orrery: [...an.orrery.at, 1.1, 0, { anim: { type: 'orrery', orreryPiv: an.orrery.piv, t: 0, active: false } }], astro_case: [...an.caseAt, 1.1, 0], astro_scope: [...an.scopeAt, 1.3, 1] } };
}

function buildRecycle(ctx, Z) {   // 분리수거 · 소각장 16 × 11m · 1층 (산업공간 F-05 / W-04 / C-04)
  const B = new Fac(ctx, Z, { id: 'recy', name: '분리수거 · 소각장', levels: 1, H: 4.6 });
  const H = B.H, ch = 4.2;
  shell(B, { sign: '분리수거장 · 소각장', signSub: '폐기물 관리 · 관계자 외 출입 주의', ext: 'CONC', winStep: 3.0, door: 2.4 });
  const hz = B.Z.D / 2 - WALL_T, hx = B.Z.W / 2 - WALL_T, zr = -.4;   // 북측 실(깊이 6.5) | 남측 작업 · 통로 (깊이 4.5)
  const mk = (name, x1, x2, z1, z2, gaps, extra = {}) => ({ name, x1, x2, z1, z2, lvl: 0, F: 'F05', W: 'W04', C: 'C04', ceil: ch, gaps: { N: [], S: [], W: [], E: [], ...gaps }, ...extra });
  const xA = -hx + 5.8, xB = xA + 5.8;
  const R = [
    mk('분리수거 · 선별', -hx, xA - .06, -hz, zr - .06, { S: [[-hx + 1.4, -hx + 4.2, 3.0]], E: [] }),
    mk('소각시설 연출구역', xA + .06, xB - .06, -hz, zr - .06, { S: [[xA + 1.6, xA + 4.2, 3.0]] }),
    mk('관리실', xB + .06, hx, -hz, zr - .06, { S: [[xB + .9, xB + 1.9, 2.1]] }, { F: 'F01', W: 'W01', C: 'C01', ceil: 2.7 }),
    mk('작업 · 보관 / 안전 완충 통로', -hx, hx, zr + .06, hz, { N: [[-hx + 1.4, -hx + 4.2, 3.0], [xA + 1.6, xA + 4.2, 3.0], [xB + .9, xB + 1.9, 2.1]], S: [[-1.2, 1.2, 2.4]] }),
  ];
  R.forEach(r => room(B, r));
  B.col(xA - .08, xA + .08, -hz, zr, {}); B.col(xB - .08, xB + .08, -hz, zr, {});
  [[-hx, -hx + 1.4], [-hx + 4.2, xA + 1.6], [xA + 4.2, xB + .9], [xB + 1.9, hx]].forEach(([a, b]) => B.col(a, b, zr - .08, zr + .08, {}));
  doorway(B, 'z', zr + .06, xB + .9, xB + 1.9, 0, .9, 'GREYSTEEL');
  // 셔터 개구부 머리 (롤 셔터 박스)
  [[-hx + 1.4, -hx + 4.2], [xA + 1.6, xA + 4.2]].forEach(([a, b]) => { B.box(b - a + .2, .35, .3, 'GREYSTEEL', (a + b) / 2, 3.2, zr + .2); for (let y = 3.05; y > 2.85; y -= .08) B.box(b - a, .05, .03, 'GREYSTEEL', (a + b) / 2, y, zr + .1); B.box(.08, 3.0, .12, 'GREYSTEEL', a, 1.5, zr); B.box(.08, 3.0, .12, 'GREYSTEEL', b, 1.5, zr); });
  const F = FURN;
  // 분리수거 · 선별: 대형 수거함 8 (1370×770×1200, HDPE) — 색별 + 라벨
  { const r = R[0]; const cols = ['HDPE_B', 'HDPE_G', 'HDPE_Y', 'HDPE_GR'], labels = ['종이', '플라스틱', '캔 · 고철', '일반쓰레기'];
    for (let k = 0; k < 8; k++) { const i = k % 4, j = (k / 4) | 0, x = r.x1 + .85 + i * 1.45 * (5.4 / 5.8), z = r.z1 + .55 + j * 1.1;
      if (x + .7 > r.x2) continue; B.box(1.3, 1.1, .74, cols[i], x, .55, z); B.box(1.34, .06, .78, cols[i], x, 1.15, z, { rx: -.08 }); [-.5, .5].forEach(dx => B.cyl(.07, .07, .05, 'RUBBER', x + dx, .07, z + .3, { rz: Math.PI / 2, seg: 10 }));
      if (j === 0) B.sign(labels[i], '', .7, .16, x, .8, z + .375, 0, ['#f4f4ee', '#1a1a1a']); B.col(x - .66, x + .66, z - .38, z + .38, { h: 1.15 }); }
    // 철제 메쉬 카트 2
    [0, 1].forEach(k => { const x = r.x1 + 1.3 + k * 2.6, z = r.z2 - .9; B.box(1.2, .03, 1.0, 'GREYSTEEL', x, .3, z); for (let a = -1; a <= 1; a += 2) { B.box(1.2, .9, .02, 'GREYSTEEL', x, .75, z + a * .5, { tile: .1 }); B.box(.02, .9, 1.0, 'GREYSTEEL', x + a * .6, .75, z); } B.col(x - .6, x + .6, z - .5, z + .5, { h: 1.2 }); }); }
  // 소각시설: 소각로 외형 2500×3500×3000 (강판/내화재) + 투입구 + 굴뚝 (지붕 위 8m) (east_incinerator)
  const an = {};
  { const r = R[1], cx = (r.x1 + r.x2) / 2, cz = r.z1 + 2.2; B.box(2.5, 3.0, 3.5, 'GREYSTEEL', cx, 1.5, cz); B.box(2.3, .9, .04, 'REFRACT', cx, 1.0, cz + 1.77); B.box(1.0, .7, .06, 'SOOT', cx, 1.1, cz + 1.79);
    B.box(1.1, .08, .12, 'STEEL', cx, 1.5, cz + 1.82); [-.8, .8].forEach(dx => B.cyl(.08, .08, .1, 'BLACK', cx + dx, 2.4, cz + 1.8, { rx: Math.PI / 2 }));
    B.cyl(.32, .32, H + 8 - 3.0, 'GREYSTEEL', cx + .6, 3.0 + (H + 8 - 3.0) / 2, cz - .9, { seg: 18 }); B.cyl(.4, .4, .3, 'SOOT', cx + .6, H + 8, cz - .9, { seg: 18 });
    for (let y = H + 1; y < H + 8; y += 1.6) B.cyl(.36, .36, .06, 'BLACK', cx + .6, y, cz - .9, { seg: 18 });
    B.col(cx - 1.25, cx + 1.25, cz - 1.75, cz + 1.75, {}); an.incAt = [cx, cz + 2.4];
    // 작업대 1 (스테인리스) · 철제 선반 1
    F.table(B, r.x1 + .6, r.z2 - 1.2, 1.8, .75, .85, 0, 'SS', 'FRAME', Math.PI / 2); F.shelf(B, r.x2 - .3, r.z1 + 1.2, -Math.PI / 2, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['REFRACT', 'PANEL']); }
  // 관리실: 책상 · 의자 · 일지
  { const r = R[2]; F.desk(B, (r.x1 + r.x2) / 2, r.z1 + .5, 0, 0, 1.2, .6, .72); F.chair(B, (r.x1 + r.x2) / 2, r.z1 + 1.1, Math.PI, 0); B.box(.9, .02, .6, 'CORK', (r.x1 + r.x2) / 2, 1.6, r.z1 + .08, { rx: Math.PI / 2 }); }
  // 작업 · 보관 / 통로: 작업대 1 · 철제 선반 2 · 메쉬 카트 2 · 노란 안전 통로 선
  { const r = R[3]; F.table(B, r.x1 + 1.8, r.z2 - .55, 1.8, .75, .85, 0, 'SS', 'FRAME'); F.shelf(B, r.x2 - 1.2, r.z2 - .35, Math.PI, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['PANEL', 'HDPE_GR']); F.shelf(B, r.x2 - 3.2, r.z2 - .35, Math.PI, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['CORK', 'WHITE']);
    [0, 1].forEach(k => { const x = r.x1 + 4.4 + k * 1.4, z = r.z2 - .7; B.box(1.2, .03, 1.0, 'GREYSTEEL', x, .3, z); B.box(1.2, .9, .02, 'GREYSTEEL', x, .75, z - .5, { tile: .1 }); B.col(x - .6, x + .6, z - .5, z + .5, { h: 1.2 }); });
    [-1.6, 1.6].forEach(dx => B.box(.1, .01, r.z2 - r.z1 - .2, 'HDPE_Y', dx, .03, (r.z1 + r.z2) / 2)); }
  [R[0], R[1], R[3]].forEach(r => lampsGrid(B, { ...r, ceil: ch }, 3.0)); lampsGrid(B, { ...R[2], ceil: 2.7 }, 2.4);
  B.addSwitch(1.9, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '형광등 스위치');
  B.finish();
  return { B, anchors: { east_incinerator: [...an.incAt, 1.0, 0] } };
}

function buildAuditorium(ctx, Z) {   // 대강당 18 × 26m · 1층 (공연 · 행사) — 북측 무대 · 측면 준비실 / 객석 200석 / 남측 로비 · 음향조명 조정실 · 장비창고
  const B = new Fac(ctx, Z, { id: 'aud', name: '대강당', levels: 1, H: 8.0 });
  const H = B.H, hx = B.Z.W / 2 - WALL_T, hz = B.Z.D / 2 - WALL_T, F = FURN, an = {};
  shell(B, { sign: '대 강 당', signSub: 'GRAND AUDITORIUM · 2008 개교 40주년 기념관', winStep: 4.2, door: 2.6, noWin: () => false });
  const zStage = -hz + 6.2, zLobby = hz - 4.6, stageH = 1.0, hallCeil = 7.2;
  const mk = (name, x1, x2, z1, z2, gaps, fin) => ({ name, x1, x2, z1, z2, lvl: 0, F: fin[0], W: fin[1], C: fin[2], ceil: fin[3], gaps: { N: [], S: [], W: [], E: [], ...gaps } });
  // 실: 객석 홀 (무대 포함) / 준비실 2 (무대 좌우) / 로비 / 음향·조명 조정실 / 장비창고
  const wing = 3.0;
  const hall = mk('객석 · 무대', -hx, hx, -hz, zLobby - .06, { S: [[-1.4, 1.4, 2.6], [-hx + 1.0, -hx + 2.2, 2.1], [hx - 2.2, hx - 1.0, 2.1]] }, ['F03', 'W01', 'C02', hallCeil]);
  const lobby = mk('로비', -hx + 5.2, hx - 5.2, zLobby + .06, hz, { N: [[-1.4, 1.4, 2.6]], S: [[-1.3, 1.3, 2.6]] }, ['F01', 'W01', 'C01', 3.0]);
  const ctl = mk('음향 · 조명 조정실', -hx, -hx + 5.1, zLobby + .06, hz, { N: [[-hx + 1.0, -hx + 2.2, 2.1]] }, ['F01', 'W01', 'C01', 3.0]);
  const sto = mk('장비창고', hx - 5.1, hx, zLobby + .06, hz, { N: [[hx - 2.2, hx - 1.0, 2.1]] }, ['F05', 'W04', 'C04', 3.0]);
  [hall, lobby, ctl, sto].forEach(r => room(B, r));
  // 조정실 · 창고 ↔ 로비 칸막이, 홀 ↔ 남측 실 벽 (구멍 제외)
  B.col(-hx + 5.1, -hx + 5.26, zLobby, hz); B.col(hx - 5.26, hx - 5.1, zLobby, hz);
  [[-hx, -hx + 1.0], [-hx + 2.2, -1.4], [1.4, hx - 2.2], [hx - 1.0, hx]].forEach(([a, b]) => B.col(a, b, zLobby - .08, zLobby + .08));
  doorway(B, 'z', zLobby - .06, -hx + 1.0, -hx + 2.2, 0, .9); doorway(B, 'z', zLobby - .06, hx - 2.2, hx - 1.0, 0, .9);
  // 조정실 관람창 (홀 쪽)
  { const gl = B.mesh(new THREE.PlaneGeometry(2.6, 1.0), GLASS(), -hx + 3.0, 1.7, zLobby, {}); gl.renderOrder = 2; B.box(2.7, .06, .2, 'FRAME', -hx + 3.0, 1.2, zLobby); B.box(2.7, .06, .2, 'FRAME', -hx + 3.0, 2.2, zLobby); }
  // 무대 (높이 1.0m) + 앞면 + 계단 (좌우 5단) + 준비실 칸막이 (무대 좌우 날개)
  const sx1 = -hx + wing, sx2 = hx - wing;
  B.box(sx2 - sx1, stageH - .004, zStage - (-hz) - .01, 'DARKWOOD', 0, (stageH - .004) / 2, (-hz + .01 + zStage) / 2);   // 뒷벽 라이너와 1cm 띄운다 (같은 면 깜빡임) B.box(sx2 - sx1, .03, zStage + hz, 'F03', 0, stageH + .015, (-hz + zStage) / 2);
  B.box(sx2 - sx1, stageH - .1, .04, 'BLACK', 0, (stageH - .1) / 2, zStage + .02);
  B.col(sx1, sx2, -hz, zStage, { h: stageH });
  [sx1 + .6, sx2 - .6].forEach(x => { for (let i = 0; i < 5; i++) { const h = (i + 1) * .2, z = zStage + 1.25 - i * .25; B.box(1.0, h, .25, 'DARKWOOD', x, h / 2, z); B.col(x - .5, x + .5, z - .125, z + .125, { h }); } });
  // 준비실 (무대 측면 · 좌우): 칸막이벽 + 문
  [[-hx, sx1, '무대 측면 준비실 (서)'], [sx2, hx, '무대 측면 준비실 (동)']].forEach(([a, b, nm], i) => { const xw = i ? a : b;
    B.box(.12, hallCeil, zStage + hz, 'W01', xw, hallCeil / 2, (-hz + zStage) / 2); B.box(b - a, hallCeil - 2.2, .12, 'W01', (a + b) / 2, 2.2 + (hallCeil - 2.2) / 2, zStage);
    B.box(b - a - 1.2, 2.2, .12, 'W01', i ? a + .6 + (b - a - 1.2) / 2 + .6 : a + (b - a - 1.2) / 2, 1.1, zStage);
    B.col(xw - .08, xw + .08, -hz, zStage); const dx = i ? [a, a + 1.2] : [b - 1.2, b]; B.col(i ? a + 1.2 : a, i ? b : b - 1.2, zStage - .08, zStage + .08); doorway(B, 'z', zStage + .06, dx[0], dx[1], 0, .9);
    B.box(b - a - .1, .02, zStage + hz - .1, 'C01', (a + b) / 2, 3.0, (-hz + zStage) / 2); B.lamp((a + b) / 2, (-hz + zStage) / 2, 0, 2.96, 1);
    F.cabinet(B, (a + b) / 2, -hz + .3, 0, 0, .9, .45, 1.8, 'GREYSTEEL'); B.box(.9, .02, .5, 'CHROME', (a + b) / 2, 1.5, -hz + .08, { rx: Math.PI / 2 });
    B.sign(nm.replace(/ \(.\)/, ''), '', .9, .14, dx[0] + .6, 2.4, zStage + .075, 0, ['#f2efe6', '#1c2226']); });
  // 무대 커튼 (방염 벨벳) · 상부 막 · 무대 조명바 3 (6000×300×500) · 태극기 · 강연대 · 그랜드피아노
  B.box(sx2 - sx1, 1.1, .1, 'VELVET', 0, hallCeil - .6, zStage - .2); [-1, 1].forEach(s => { for (let k = 0; k < 6; k++) B.box(.32, hallCeil - 1.2 - stageH, .12, 'VELVET', s * ((sx2 - sx1) / 2 - .2 - k * .26), stageH + (hallCeil - 1.2 - stageH) / 2, zStage - .25 - (k % 2) * .06); });
  [-1, 1].forEach(s => { const bx0 = s * ((sx2 - sx1) / 2 - .85), y = stageH + 1.35;   // 커튼 묶음 끈 (금색 술 · 무대 측벽 고리)
    B.box(1.62, .06, .24, 'BRASS', bx0, y, zStage - .28, { rz: s * .05 }); B.cyl(.012, .012, .5, 'BRASS', bx0 - s * .7, y - .28, zStage - .16); B.cyl(.045, .02, .16, 'BRASS', bx0 - s * .7, y - .58, zStage - .16, { seg: 8 });
    B.box(.05, .1, .1, 'BRASS', s * ((sx2 - sx1) / 2 - .02), y, zStage - .28); });
  B.box(sx2 - sx1 - .4, hallCeil - 1.6 - stageH, .06, 'VELVET', 0, stageH + (hallCeil - 1.6 - stageH) / 2, -hz + .5);   // 무대 뒤 배경막
  [-hz + 1.6, -hz + 3.4, zStage - 1.2].forEach(z => { B.box(6.0, .3, .3, 'BLACK', 0, hallCeil - .9, z); for (let k = -2; k <= 2; k++) { B.cyl(.12, .14, .3, 'BLACK', k * 1.2, hallCeil - 1.2, z, { seg: 12 }); } B.cyl(.012, .012, .9, 'STEEL', -2.9, hallCeil - .45, z); B.cyl(.012, .012, .9, 'STEEL', 2.9, hallCeil - .45, z); });
  // 프로시니엄 (무대 개구부 액자): 상부 머리벽 + 좌우 기둥 몰딩 (짙은 목재) — 막 · 커튼은 그 뒤에 걸린다
  B.box(sx2 - sx1, 1.0, .22, 'W01', 0, hallCeil - .5, zStage + .02); B.box(sx2 - sx1, .16, .06, 'DARKWOOD', 0, hallCeil - 1.06, zStage + .15);
  [sx1 + .08, sx2 - .08].forEach(x => B.box(.16, hallCeil - stageH - 1.0, .06, 'DARKWOOD', x, stageH + (hallCeil - stageH - 1.0) / 2, zStage + .15));
  B.box(sx2 - sx1 - .3, .1, .05, 'DARKWOOD', 0, stageH - .05, zStage + .06);   // 무대 앞 단 몰딩
  // 교기 (깃대 받침 · 무대 동측) — 국기는 뒷벽 중앙, 교기는 무대 위 오른편에 세우는 것이 행사 관례
  { const fx = sx2 - 1.3, fz = -hz + 1.6, t = canvasSign('서 린', '서린고등학교 · 1968', 512, 340, '#1d2f5e', '#f0dc98');
    B.cyl(.18, .22, .1, 'BRASS', fx, stageH + .05, fz, { seg: 12 }); B.cyl(.02, .02, 2.6, 'BRASS', fx, stageH + 1.35, fz); B.sph(.05, 'BRASS', fx, stageH + 2.68, fz, { ws: 8, hs: 6 });
    B.mesh(new THREE.PlaneGeometry(1.05, .7), new THREE.MeshStandardMaterial({ map: t, roughness: .85, side: THREE.DoubleSide }), fx + .55, stageH + 2.2, fz, { rz: -.04 });
    B.box(.06, .06, .1, 'BRASS', fx + 1.1, stageH + 1.82, fz); B.col(fx - .22, fx + .22, fz - .22, fz + .22, { h: stageH + 2.6 }); }
  { const fm = new THREE.MeshStandardMaterial({ map: taegukgiTexture(), roughness: .8 }); B.mesh(new THREE.PlaneGeometry(2.7, 1.8), fm, 0, 4.4, -hz + .54); B.box(2.8, 1.9, .03, 'DARKWOOD', 0, 4.4, -hz + .52); }
  { const lx = 0, lz = zStage - 1.4; B.box(.7, 1.15, .6, 'WOOD', lx, stageH + .575, lz); B.box(.74, .04, .5, 'DARKWOOD', lx, stageH + 1.17, lz + .04, { rx: -.25 }); B.cyl(.01, .01, .35, 'BLACK', lx + .15, stageH + 1.35, lz + .15, { rx: -.5 }); B.col(lx - .35, lx + .35, lz - .3, lz + .3, { h: stageH + 1.2 }); an.lectern = [lx, lz + .9]; }
  { const px = sx1 + 2.4, pz = -hz + 2.6, y = stageH; B.box(1.5, .32, 2.0, 'LACQUER', px, y + .62, pz); B.box(1.46, .03, 1.9, 'LACQUER', px - .2, y + 1.15, pz, { rz: .55 }); B.box(1.3, .06, .25, 'WHITE', px, y + .8, pz + 1.0); B.box(1.3, .02, .1, 'BLACK', px, y + .835, pz + 1.0);
    [[-.6, -.8], [.6, -.8], [0, .8]].forEach(([a, b]) => B.cyl(.05, .04, .62, 'LACQUER', px + a, y + .31, pz + b)); B.box(.6, .5, .35, 'LACQUER', px, y + .25, pz + 1.45); B.col(px - .75, px + .75, pz - 1.0, pz + 1.1, { h: y + .95 }); }
  // 스피커 2 (무대 앞 좌우)
  [-1, 1].forEach(s => { const x = s * (hx - 1.0), z = zStage + .6; B.box(.6, 1.0, .5, 'BLACK', x, .5, z); B.cyl(.18, .18, .02, 'RUBBER', x, .65, z + .26, { rx: Math.PI / 2 }); B.col(x - .3, x + .3, z - .25, z + .25, {}); });
  // 객석 200석 (접이식 극장 의자 550 × 900 · 패브릭 좌판/등판 + 스틸 등받이 셸 + 공용 옆판 · 팔걸이): 좌우 블록 10석 × 10열 · 가운데 통로 1.4m · 측면 통로 2.6m
  //   열 수는 홀 안쪽(로비 칸막이 zLobby 앞 1.3m 뒤통로 확보)에서 계산한다 — 예전엔 12열 고정이라 26m 터 기준 배치가 24m 터에서 마지막 열 · 카펫이 로비 칸막이를 뚫고 나왔다
  const rowGap = .9, seatZ0 = zStage + 2.4, seatPer = 10, sw = .55, zBackAisle = zLobby - 1.3;
  const nRow = Math.floor((zBackAisle - .35 - seatZ0) / rowGap) + 1;
  const seatBlocks = [[-.7 - seatPer * sw, -.7], [.7, .7 + seatPer * sw]];
  const seatPos = []; for (let rI = 0; rI < nRow; rI++) seatBlocks.forEach(([a]) => { for (let k = 0; k < seatPer; k++) seatPos.push([a + sw * (k + .5), seatZ0 + rI * rowGap, rI]); });
  { const gS = [], gF = [], gA = [], geo = (w, h, d, rx, x, y, z, uv) => { const g = uv ? boxUV(w, h, d, 1) : new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); return g.translate(B.wx(x), y, B.wz(z)); };
    seatPos.forEach(([x, z]) => {
      gS.push(geo(.47, .09, .44, -.06, x, .45, z - .01, 1), geo(.47, .52, .08, .12, x, .78, z + .22, 1));   // 좌판 (앞쪽이 살짝 들린 접이식) · 등판 쿠션 (뒤로 젖힘)
      gF.push(geo(.49, .56, .025, .12, x, .78, z + .275), geo(.42, .03, .36, -.06, x, .395, z - .01)); });   // 등받이 스틸 셸 · 좌판 밑판
    for (let rI = 0; rI < nRow; rI++) { const z = seatZ0 + rI * rowGap;
      seatBlocks.forEach(([a, b]) => { for (let k = 0; k <= seatPer; k++) { const x = a + k * sw;   // 좌석 사이 공용 옆판(스탠다드) + 팔걸이 (목재 캡)
          gF.push(geo(.045, .6, .5, 0, x, .3, z + .03), geo(.05, .03, .08, 0, x, .015, z - .18), geo(.05, .03, .08, 0, x, .015, z + .24)); gA.push(geo(.065, .04, .44, 0, x, .62, z)); }
        B.col(a, b, z - .25, z + .32, { h: .5 }); }); }
    const ms = new THREE.Mesh(mergeGeometries(gS), lib().FABRIC[0]), mf = new THREE.Mesh(mergeGeometries(gF), lib().FRAME[0]), ma = new THREE.Mesh(mergeGeometries(gA), lib().DARKWOOD[0]);
    [ms, mf, ma].forEach(m => { m.userData.dynamic = true; m.castShadow = true; B.g.add(m); });
    // 통로 카펫: 맨 앞 열 앞 ~ 뒤통로 끝 (홀 안쪽만 — 로비 칸막이 0.15m 앞에서 끝난다)
    { const cz1 = seatZ0 - .9, cz2 = zLobby - .15; B.plane(1.3, cz2 - cz1, 'CARPET', 0, .03, (cz1 + cz2) / 2); }
    an.tag = [-.7 - 3 * sw, seatZ0 + 4 * rowGap - .45];
    seatPos.forEach(([x, z]) => B.seat(x, .5, z, 0, 'auditorium'));   // 좌석 목록(decorKit setSeats)에 등록
    // 객석 열 번호판 (통로 쪽 옆판 끝): 숫자를 한 장의 캔버스에 그리고 UV 로 잘라 한 메시로 합친다
    { const cv = document.createElement('canvas'); cv.width = 64 * nRow; cv.height = 64; const g2 = cv.getContext('2d'); g2.fillStyle = '#d8c48a'; g2.fillRect(0, 0, cv.width, 64); g2.fillStyle = '#2a1e10'; g2.font = 'bold 40px "Noto Sans KR", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      for (let i = 0; i < nRow; i++) g2.fillText(`${i + 1}열`, 32 + i * 64, 34);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace; const gN = [];
      for (let rI = 0; rI < nRow; rI++) [-1, 1].forEach(sd => { const pg = new THREE.PlaneGeometry(.12, .08), uv = pg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (rI + uv.getX(k)) / nRow);
        pg.rotateY(sd < 0 ? Math.PI / 2 : -Math.PI / 2); pg.translate(B.wx(sd * .73), .32, B.wz(seatZ0 + rI * rowGap + .02)); gN.push(pg); });
      const mn = new THREE.Mesh(mergeGeometries(gN), new THREE.MeshBasicMaterial({ map: t2, color: 0x9a9a90 })); mn.userData.dynamic = true; B.g.add(mn); } }
  // 노출 트러스 (C-02 차콜 천장 아래) + 형광등 · 무대 PAR
  for (let z = -hz + 2; z < zLobby; z += 3.2) { B.box(2 * hx, .3, .12, 'BLACK', 0, hallCeil - .2, z); B.box(2 * hx, .06, .06, 'BLACK', 0, hallCeil - .65, z); for (let x = -hx + .8; x < hx; x += 1.6) B.box(.04, .5, .04, 'BLACK', x, hallCeil - .42, z, { rz: .6 }); }
  // 객석 형광등: 트러스 사이(트러스 z + 1.6) 에 매달고 천장까지 걸이봉 2개 — 예전엔 트러스와 0.2m 어긋난 채 천장 0.7m 아래 허공에 떠 있었다
  { const ly = hallCeil - 1.1; for (let x = -6; x <= 6; x += 3) for (let z = -hz + 3.6; z < zLobby - 1; z += 3.2) { if (z < zStage + 1) continue; B.lamp(x, z, 0, ly); [-.5, .5].forEach(d => B.cyl(.008, .008, hallCeil - ly - .035, 'STEEL', x + d, (hallCeil + ly + .035) / 2, z)); } }
  // 조정실: 음향 믹서대 (1200×800×750) + 랙 + 의자 / 창고: 선반 · 접이식 의자 묶음
  { const r = ctl; F.table(B, r.x1 + 3.0, r.z1 + .6, 1.2, .8, .75, 0, 'BLACK', 'FRAME', Math.PI); B.box(1.1, .08, .6, 'BLACK', r.x1 + 3.0, .82, r.z1 + .6, { rx: .18 }); for (let k = 0; k < 10; k++) B.box(.02, .04, .3, 'WHITE', r.x1 + 2.55 + k * .1, .88, r.z1 + .6);
    F.chair(B, r.x1 + 3.0, r.z1 + 1.3, Math.PI, 0); B.box(.6, 1.8, .6, 'BLACK', r.x1 + .5, .9, r.z2 - .5); B.col(r.x1 + .2, r.x1 + .8, r.z2 - .8, r.z2 - .2, {}); an.mixer = [r.x1 + 3.0, r.z1 + 1.35];
    lampsGrid(B, { ...r, ceil: 3.0 }, 2.4); }
  { const r = sto; [0, 1].forEach(k => F.shelf(B, r.x1 + 1.2 + k * 2.0, r.z2 - .35, Math.PI, 0, 1.8, .45, 1.8, 'GREYSTEEL', 5, ['BLACK', 'PANEL'])); for (let k = 0; k < 6; k++) B.box(.45, .9, .06, 'FRAME', r.x1 + 1.0 + k * .07, .45, r.z1 + 1.2, { rz: .12 }); lampsGrid(B, { ...r, ceil: 3.0 }, 2.4); }
  { const r = lobby; lampsGrid(B, { ...r, ceil: 3.0 }, 2.4); B.box(1.6, 1.0, .02, 'CORK', 2.6, 1.6, r.z1 + .08); notice08(B, 1.5, .56, 2.6, 1.6, r.z1 + .095, 0);
    { const ux = -2.0, uz = r.z2 - .35; B.cyl(.16, .16, .55, 'SS', ux, .275, uz, { seg: 16 }); [['RED', .05, .04], ['BLACK', -.04, -.05]].forEach(([k, a, b]) => B.cyl(.012, .03, .85, k, ux + a, .45, uz + b, { seg: 6, rz: a * 1.2, rx: b * 1.2 })); B.col(ux - .18, ux + .18, uz - .18, uz + .18); }   // 우산꽂이
    exitPicto(B, 0, 2.8, r.z2 - .015, Math.PI); B.sign('객석 입구', '', 1.4, .22, 0, 2.85, r.z1 + .07, 0, ['#1c2a34', '#f4eedc']); }
  // 디테일 보강: 측벽 흡음 패널 · 객석 통로 발밑등 · 행사 현수막 · 보면대 · 마이크 스탠드 · 모니터 스피커 · 흩어진 팸플릿 · 소화기
  for (let z = zStage + 2.2; z < zLobby - 1; z += 2.4) [-1, 1].forEach(s => { B.box(.05, 2.2, 1.9, (Math.round(z) % 2) ? 'FABRIC' : 'VELVET', s * (hx - .03), 3.2, z); B.box(.06, .08, 2.0, 'DARKWOOD', s * (hx - .04), 1.0, z); });
  for (let k = 0; k < nRow; k++) { const z = seatZ0 + k * rowGap; [-.62, .62].forEach(x => B.box(.08, .05, .04, 'WHITE', x, .2, z + .3)); }
  B.sign('제1회 서린고 방송제 · 방송부 창립 30주년 기념 하교 방송', '2008. 10. 12 리허설 22:00 · 하교 방송 23:40', 7.2, .9, 0, hallCeil - 1.9, zStage - .32, 0, ['#5a1020', '#f4e6c0']);
  [[-1.8, -.9], [-1.0, -1.1], [1.2, -1.0]].forEach(([dx, dz]) => { const x = dx, z = zStage + dz - 1.2; B.cyl(.012, .012, 1.1, 'STEEL', x, stageH + .55, z); B.box(.45, .32, .02, 'BLACK', x, stageH + 1.15, z, { rx: -.35 }); B.cyl(.18, .18, .02, 'STEEL', x, stageH + .01, z, { seg: 12 }); });
  [-.6, .6].forEach(x => { B.cyl(.01, .01, 1.5, 'STEEL', x, stageH + .75, zStage - .9); B.cyl(.02, .02, .14, 'BLACK', x, stageH + 1.55, zStage - .85, { rx: -.6 }); B.cyl(.16, .16, .02, 'BLACK', x, stageH + .01, zStage - .9, { seg: 12 }); });
  [-2.6, 2.6].forEach(x => { const m = B.box(.55, .3, .4, 'BLACK', x, stageH + .15, zStage - .35, { rx: .5 }); });
  for (let k = 0; k < 14; k++) { const x = (Math.sin(k * 7.3) * .5) * 2 * hx * .7, z = zStage + 2.6 + ((k * 3.7) % (zLobby - zStage - 3.2)); B.box(.21, .004, .3, 'WHITE', x, .035, z, { ry: k * 1.3 }); }
  [-1, 1].forEach(s => extTagged(B, s * (hx - .25), zLobby - .6, -s * Math.PI / 2));   // 분말 소화기 (실사)
  // 2차 디테일: 무대 앞 단 황동 노싱 · 풋라이트 갓 9 (형광등 묶음에 넣어 스위치로 같이 꺼진다 · 새 광원 없음) · 앞 바닥 검정 에이프런 띠
  B.box(sx2 - sx1 - .3, .025, .05, 'BRASS', 0, stageH + .005, zStage + .05); B.box(sx2 - sx1, .01, .5, 'BLACK', 0, .012, zStage + .3);
  for (let k = -4; k <= 4; k++) { const x = k * 1.15; B.box(.42, .08, .12, 'BLACK', x, stageH + .045, zStage - .1, { rx: -.35 }); const g = new THREE.BoxGeometry(.36, .02, .05); g.rotateX(-.35); g.translate(B.wx(x), stageH + .07, B.wz(zStage - .06)); (B.lamps[0] ||= []).push(g); }
  // 객석 닳은 자리: 해진 좌판 덧천 · 테이프 보수 (열 · 자리별 고정 난수)
  { for (let k = 0; k < 26; k++) { const [x, z] = seatPos[(k * 37) % seatPos.length];
    B.box(.26 + (k % 3) * .06, .006, .2, k % 4 ? 'SOOT' : 'GREYSTEEL', x + ((k % 5) - 2) * .03, .503, z - .02, { ry: (k % 7) * .2 }); if (k % 6 === 0) B.box(.04, .02, .3, 'TRIM', x, .78, z + .222); } }
  // 조정실 관람창: 가운데 멀리언 · 창대 · 위 '조정실' 표지 · 창 안쪽 블라인드 반쯤
  B.box(.05, 1.0, .1, 'FRAME', -hx + 3.0, 1.7, zLobby); B.box(2.8, .04, .3, 'TRIM', -hx + 3.0, 1.18, zLobby - .05); B.sign('음향 · 조명 조정실', '', 1.2, .16, -hx + 3.0, 2.4, zLobby - .13, Math.PI, ['#1c2a34', '#f4eedc']);
  for (let k = 0; k < 6; k++) B.box(2.55, .012, .04, 'WHITE', -hx + 3.0, 2.15 - k * .05, zLobby + .07, { rx: .9 });
  B.addSwitch(1.9, B.Z.D / 2 - WALL_T - LIN - .01, Math.PI, 0, '대강당 형광등 스위치');
  // 외관 보강 (남측 현관 앞): 공연 포스터 게시함 2 · 세로 현수막 2 · 화분 4 · 벤치 2 · 바닥 안내판
  { const zf = B.Z.D / 2 + .02;
    [-1, 1].forEach(s => { const x = s * 4.2; B.box(1.3, 1.7, .12, 'ALU', x, 1.45, zf + .06); B.box(1.15, 1.5, .02, 'CORK', x, 1.45, zf + .13);
      B.sign(s < 0 ? '방송제 리허설' : '하교 방송 30주년', s < 0 ? '10.12 PM 10:00 · 4층 방송실' : '10.12 PM 11:40 · 하교 방송', 1.0, .5, x, 1.75, zf + .15, 0, ['#f2eadb', '#5a1020']);
      B.box(.9, 3.2, .02, 'VELVET', s * 6.6, 4.4, zf + .03); B.sign('서린고', '', .8, .3, s * 6.6, 5.6, zf + .045, 0, ['#5a1020', '#f4e6c0']);
      [2.9, 7.6].forEach(px => { const x2 = s * px, z2 = zf + 1.1; B.box(.7, .45, .7, 'CONC', x2, .225, z2); B.box(.62, .03, .62, 'SOIL' in lib() ? 'SOIL' : 'DARKWOOD', x2, .45, z2); B.model('potted_plant_04', x2, .46, z2, px, 3.4); B.col(x2 - .35, x2 + .35, z2 - .35, z2 + .35, {}); });   // 콘크리트 화분대 + 실사 화분 (예전: 갓 모양 원통 덤불)
      const bx = s * 5.3, bz = zf + 2.4; B.model('sf_park_bench', bx, 0, bz, 0); B.col(bx - .92, bx + .92, bz - .3, bz + .3, { h: .5 }); });   // 실사 공원 벤치 (예전: 판자 + 상자 다리)
    B.box(.6, .9, .04, 'WHITE', 2.0, .7, zf + 3.0, { rx: -.2 }); B.sign('관계자 외 출입금지', '2008 안전 점검 · 폐쇄', .55, .3, 2.0, .78, zf + 3.04, 0, ['#f4f0e4', '#b01818']); }
  B.finish();
  // 비상구 2 (동 · 서 측벽 앞쪽) 표지
  [-1, 1].forEach(s => B.sign('비 상 구', '', .7, .2, s * (hx - .02), 2.5, zStage + 3, -s * Math.PI / 2, ['#0a3a1a', '#7dffa0']));
  return { B, anchors: { lectern: an.lectern, tag: an.tag, mixer: an.mixer, curtain: [sx1 + .6, zStage - .6] } };
}

// 급식실 · 수영장: 바깥 건물 신축 (실내는 6 · 7층 공간에서 그대로) + 실내 마감 재질 코드로 교체
function buildShellOnly(ctx, Z, id, name, sub, H, side) {
  const B = new Fac(ctx, Z, { id, name, levels: 1, H });
  shell(B, { sign: name, signSub: sub, winStep: 3.2, closedDoor: true, side, door: 2.4 });   // 실내는 별도 공간 — 기존 출입문(E)으로 들어간다
  B.finish(); return B;
}
function retexture(F, rules) {   // 실내 층(6 · 7)의 바닥/벽/천장 메시 재질을 코드 재질로 (월드 좌표 UV 로 다시 깐다)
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
  const ids = ['dorm', 'union', 'aud', 'astro', 'hist'], zones = [...ids.map(k => ZONES[k]), ...['aud', 'aud2', 'recy', 'astro', 'hist'].map(k => OLD_ZONES[k])];
  // 보존: 퀘스트 물건(메시 있는 것) · 사물함/숨는 곳 메시
  const protect = new Set(); const keep = o => { if (!o) return; o.traverse ? o.traverse(c => protect.add(c)) : protect.add(o); for (let a = o.parent; a; a = a.parent) protect.add(a); };
  // 조상까지 보호하면 그룹이 통째로 살아남으므로, 조상은 walk 단계에서만 통과시키고 메시는 개별 판정 → protect 에는 메시만
  const keepMesh = new Set(); (world.props || []).forEach(p => { if (p.mesh) p.mesh.traverse(c => keepMesh.add(c)); }); (world.items || []).forEach(i => { if (i.mesh) i.mesh.traverse(c => keepMesh.add(c)); });
  const res = demolish(ctx, zones, keepMesh);
  // 옛 시설 묶음(청운학사 · 학생회관 · 천문관 옛 현관 캐노피 · 간판)과 옛 분리수거장 동쪽 담장(구역 2m 밖)까지 통째로 걷는다 — 소품(keepMesh)은 남김
  { const extra = [[78.3, 94.8, 9.8, 21.2]], kill = [], b3 = new THREE.Box3(), c3 = new THREE.Vector3();
    scene.traverse(o => { if (!o.isMesh || keepMesh.has(o)) return; for (let a = o; a; a = a.parent) if (a.userData.facKeep) return; let old = false; for (let a = o.parent; a; a = a.parent) if (/^chunk_(dorm|astro|union)$/.test(a.name)) old = true;
      if (!old) { b3.setFromObject(o); if (b3.isEmpty() || b3.max.y - b3.min.y < .5) return; b3.getCenter(c3); old = extra.some(r => c3.x > r[0] && c3.x < r[1] && c3.z > r[2] && c3.z < r[3]) && !o.isInstancedMesh; }
      if (old) kill.push(o); });
    kill.forEach(o => o.parent && o.parent.remove(o));
    const F0 = floors[0]; for (const k of ['col', 'walls']) if (F0[k]) F0[k] = F0[k].filter(r => r.facKeep || !extra.some(e => (r.x1 + r.x2) / 2 > e[0] && (r.x1 + r.x2) / 2 < e[1] && (r.z1 + r.z2) / 2 > e[2] && (r.z1 + r.z2) / 2 < e[3])); }
  // 옛 시설 안 물건 정리: 스위치 · 화장실 표시는 새로 만든다, 나머지는 새 위치로
  const inZone = (p, Z) => p.floor === 0 && Math.abs(p.x - Z.cx) < Z.W / 2 + .8 && Math.abs(p.z - Z.cz) < Z.D / 2 + .8;
  world.props = world.props.filter(p => !(ids.some(k => inZone(p, ZONES[k])) && (p.k === 'light_switch' || (p.k === 'campus_wc' && !inZone(p, ZONES.dorm)))));
  const built = { dorm: buildDorm(ctx, ZONES.dorm), union: buildUnion(ctx, ZONES.union), hist: buildHistory(ctx, ZONES.hist), astro: buildAstro(ctx, ZONES.astro), aud: buildAuditorium(ctx, ZONES.aud) };
  // 시설 실사 GLB 소품: 건물 묶음(FAC_*) 안에 이름별 InstancedMesh 로 (옛 터 정리 again() 은 facNew 묶음을 건드리지 않는다)
  window.__facModels = Promise.all(Object.values(built).map(({ B }) => B.models.length ? placeModels(B.g, B.models, { shadows: false }) : null));
  const place = (p, B, a) => { const [x, z, y, lvl, extra] = a; B.prop(p, x, z, y, lvl || 0); if (extra) Object.assign(p, extra); if (p.mesh) { p.mesh.position.set(p.x, p.y, p.z); } };
  for (const id of ['dorm', 'union', 'hist', 'astro']) { const { B, anchors } = built[id];
    world.props.forEach(p => { if (p.floor === 0 && p.k && anchors[p.k] && inZone(p, ZONES[id])) place(p, B, anchors[p.k]); }); }
  // 대강당: 단상 콘솔 → 강연대, 명찰 → 객석, 테이프 → 조정실 믹서, 숨는 곳 → 무대 커튼 뒤
  { const { B, anchors } = built.aud, Z = ZONES.aud; const fz = world.props.filter(p => p.kind === 'fz' && inZone(p, Z));
    fz.forEach(p => { const lab = p.label || ''; const a = /콘솔|단상/.test(lab) ? [...anchors.lectern, 2.2, 0] : /명찰/.test(lab) ? [...anchors.tag, .6, 0] : /테이프/.test(lab) ? [...anchors.mixer, .95, 0] : null; if (!a) return;
      const [x, z, y] = a; const wx = B.wx(x), wz = B.wz(z); if (p.mesh) { const dx = wx - p.x, dz = wz - p.z; p.mesh.position.x += dx; p.mesh.position.z += dz; p.mesh.position.y += (y - (p.y ?? y)); } p.x = wx; p.z = wz; p.y = y;
      if (/콘솔|단상/.test(lab) && p.mesh) p.mesh.visible = false; });   // 옛 체육관 연설대 상자(짙은 갈색 0.9 × 1.25m)가 새 강연대 0.9m 앞 무대 끝에 겹쳐 서 있었다 — 강연대가 같은 조사 지점이므로 상자만 감춘다
    (world.lockers || []).forEach(l => { if (l.floor === 0 && inZone(l, Z)) { l.x = B.wx(anchors.curtain[0]); l.z = B.wz(anchors.curtain[1]); l.y = 1.0; } }); }
  // 급식실 · 수영장: 외관 신축 + 실내 마감 재질 코드 (F-01/W-05/C-01 · F-04/W-05/C-03)
  const ext = [];
  { const kill2 = demolishExterior(ctx, [ZONES.cafe, OLD_ZONES.cafe, OLD_ZONES.pool, ZONES.pool]); ext.push(kill2); }
  buildShellOnly(ctx, ZONES.cafe, 'cafe', '급 식 실', 'CAFETERIA · 배식 · 식사', 5.0, 'E');
  { const Z = ZONES.cafe, ex = Z.cx + Z.W / 2;   // 급식실 이사: 바깥 출입문(들어가기) · 실내에서 나가기 도착점을 새 동측 현관으로
    for (const d of world.doors || []) { if (d.floor === 0 && d.to && d.to.floor === 7) { d.x = ex + 1.4; d.z = Z.cz; } if (d.floor === 7 && d.to && d.to.floor === 0) d.to = { floor: 0, x: ex + 1.6, z: Z.cz, yaw: -Math.PI / 2 }; } }
  buildShellOnly(ctx, ZONES.pool, 'pool', '실내 수영장', 'INDOOR POOL · 학교 수영 교육', 6.4, 'E');
  buildShellOnly(ctx, ZONES.gym, 'gym', '체 육 관', 'GYMNASIUM · 실내 체육관', 9.0, 'S');
  const rt = retexture(floors[7], { F: 'F01', W: 'W05', C: 'C01' }) + retexture(floors[6], { F: 'F04', W: 'W05', C: 'C03' }) + retexture(floors[4], { F: 'F05', W: 'W04', C: 'C04' });   // 지하 B1: 새 건물 설비층 마감 (에폭시 콘크리트 바닥 · 도장 블록벽 · 노출 설비 천장)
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
    const inZ = (x, z) => zones.some(Z => Math.abs(x - Z.cx) < Z.W / 2 && Math.abs(z - Z.cz) < Z.D / 2);
    const fix = (o, get, set) => { const [x, z] = get(); if (!inZ(x, z) || near(x, z)) return;
      for (let d = .2; d < 4; d += .2) for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, nx = x + Math.cos(an) * d, nz = z + Math.sin(an) * d; if (free(nx, nz) && near(nx, nz)) { set(nx - x, nz - z); return; } } };
    (world.props || []).forEach(p => { if (p.floor !== 0 || (p.y ?? 0) > 3.2) return; fix(p, () => [p.x, p.z], (dx, dz) => { p.x += dx; p.z += dz; if (p.mesh) { p.mesh.position.x += dx; p.mesh.position.z += dz; } }); });
    (world.items || []).forEach(i => { if (i.floor !== 0 || !i.pos || i.pos.y > 3.2) return; fix(i, () => [i.pos.x, i.pos.z], (dx, dz) => { i.pos.x += dx; i.pos.z += dz; if (i.mesh) { i.mesh.position.x += dx; i.mesh.position.z += dz; } }); }); };
  [3000, 15000].forEach(ms => setTimeout(rescue, ms));
  return built;
}
// 급식실 · 수영장 옛 외관 (바깥 0층 메시) 만 걷어 낸다 — 실내 층(6 · 7)은 건드리지 않는다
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
