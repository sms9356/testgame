// 부속시설 2차 디테일 (2008 · 장식 전용): 경비실 벽 소품 · 구령대 (체육관 · 수영장은 v562, 급식실은 v558 재건축으로 빠졌다)
//   이야기 장치 · 문 · 스위치 · 조명 · 충돌 판정은 건드리지 않는다. 새 광원 · 그림자 없음 — 층(그룹)마다 재질별로 합친 메시만 더한다.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

const MAT = {};
const M = (k, c, r = .6, m = 0, o = {}) => MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }));
const P = {
  yellow: () => M('yellow', 0xd8b020, .55), stain: () => M('stain', 0x3a3228, .95), grate: () => M('grate', 0x2a2c2e, .4, .7), conc: () => M('conc', 0x9a9890, .9),
};
const SIGN = {};
function signMat(text, sub, bg, fg, w = 512, h = 160) {
  const key = [text, sub, bg, fg, w, h].join('|'); if (SIGN[key]) return SIGN[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = .6; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.globalAlpha = 1;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${Math.round(h * (sub ? .36 : .5))}px "Noto Sans KR", sans-serif`; g.fillText(text, w / 2, sub ? h * .38 : h / 2, w - 30);
  if (sub) { g.font = `500 ${Math.round(h * .2)}px "Noto Sans KR", sans-serif`; g.fillText(sub, w / 2, h * .76, w - 30); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (SIGN[key] = new THREE.MeshBasicMaterial({ map: t, color: 0xd8d6cc }));
}

class Kit {
  constructor(parent) { this.parent = parent; this.b = {}; }
  put(k, g, x, y, z, rx = 0, ry = 0, rz = 0) { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); (this.b[k] ||= []).push(g.index ? g.toNonIndexed() : g); }
  box(k, w, h, d, x, y, z, rx, ry, rz) { this.put(k, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  sign(text, sub, bg, fg, w, h, x, y, z, ry, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(text, sub, bg, fg)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.userData.dynamic = true; this.parent.add(m); }
  done() { for (const [k, list] of Object.entries(this.b)) { const g = mergeGeometries(list.map(q => { const n = q.clone(); for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); return n; }), false); if (!g) continue; g.computeBoundingSphere();
    const m = new THREE.Mesh(g, P[k]()); m.userData.dynamic = true; m.receiveShadow = true; m.name = 'fd2_' + k; this.parent.add(m); } this.b = {}; }
}
function guard(G) {   // 당직실 벽 소품만 (금고 · CCTV · 문 · 무전기 · 일지 동작은 그대로): 출입문 안 매트 (동벽 열쇠함은 기존 보관함과 겹쳐 뺐다)
  if (!G) return; const K = new Kit(G);
  K.box('grate', .78, .012, .5, 6.97, .028, 67.45);
  K.done();
}

function grounds(OUT) {   // 구령대 (x -11 · z 18.6 · 6 × 3 × 1.1m): 계단 미끄럼방지 노란 띠 · 앞면 화강석 띠 · 교훈 판 · 빗물 얼룩
  if (!OUT) return; const K = new Kit(OUT); const x0 = -11, z0 = 18.6, W = 6, D = 3, H = 1.1, sx = x0 + W / 2 - 1.0;
  for (let k = 0; k < 5; k++) { const h = (k + 1) * H / 5, zf = z0 + D / 2 + (4 - k) * .32; K.box('yellow', 1.6, .012, .05, sx, h + .006, zf - .04); }
  K.box('conc', W + .04, .08, .06, x0, H - .037, z0 + D / 2 + .02); K.box('conc', W + .04, .12, .06, x0, .06, z0 + D / 2 + .02);
  K.sign('성실 · 창의 · 봉사', '서린고등학교 교훈', '#2a2420', '#d8c890', 1.4, .4, x0 - 1.9, H / 2, z0 + D / 2 + .012, 0);
  for (let k = 0; k < 5; k++) K.box('stain', .3 + k * .07, .5, .004, x0 - 2.6 + k * 1.3, .45, z0 + D / 2 + .052);
  K.done();
}

export function installFacilityDetail2({ scene }) {
  const t0 = performance.now(), ran = [];
  const run = (n, f) => { try { f(); ran.push(n); } catch (e) { console.warn('[facility detail2]', n, e); } };
  run('guard', () => guard(scene.getObjectByName('GUARD_ANNEX')));
  run('grounds', () => { const g = new THREE.Group(); g.name = 'FD2_GROUNDS'; g.userData.facKeep = true; scene.add(g); grounds(g); });
  window.__facilityDetail2 = { ran, ms: Math.round(performance.now() - t0) };
}
