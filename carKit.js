// 2008년식 국산 보급형 승용차 로우폴리 키트 (상표 · 로고 없음): 세단 · 해치백(경차) · SUV
//   차체 옆모습(휠 아치 홈 포함)을 압출 + 모서리 베벨 → 좁아지는 캐빈 · 검은 유리 · 범퍼 · 휠 아치 · 타이어 + 휠캡 · 전조등(밤: 꺼짐) · 후미등(어둑한 빨강) · 사이드미러 · 흰 번호판(차마다 다른 번호 · 아틀라스)
//   좌표: 길이 = +X (앞), 폭 = Z, 바닥 y = 0 (바퀴가 땅에 닿는다). 부품별 지오메트리를 돌려주므로 InstancedMesh(부품당 1) 또는 한 메시로 합쳐 쓴다.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

// 차종 치수 [m]: L 길이 · W 폭 · wb 축간 · r 바퀴 반지름 · sill 차체 밑 · belt 허리선 높이 · roof 지붕 · prof 차체 윗선(뒤→앞) · cab 캐빈 [뒤 밑, 뒤 위, 앞 위, 앞 밑](x)
export const CAR_SPEC = {
  sedan: { L: 4.6, W: 1.76, wb: 2.68, r: .31, sill: .2, roof: 1.42, cab: [-1.3, -.72, .42, 1.12],
    prof: [[-2.3, .62], [-2.27, .86], [-1.3, .92], [1.12, .9], [2.12, .76], [2.3, .62]] },
  mini: { L: 3.5, W: 1.6, wb: 2.36, r: .29, sill: .2, roof: 1.48, cab: [-1.62, -1.58, .22, .86],
    prof: [[-1.75, .58], [-1.73, .9], [-1.6, .94], [.86, .92], [1.62, .74], [1.75, .6]] },
  suv: { L: 4.6, W: 1.84, wb: 2.64, r: .36, sill: .3, roof: 1.76, cab: [-2.12, -2.05, .55, 1.05],
    prof: [[-2.3, .7], [-2.28, 1.06], [-2.12, 1.1], [1.05, 1.08], [2.18, .96], [2.3, .76]] },
};

const pathShape = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; };
const extrude = (shape, width, bevel) => {
  const t = bevel ? bevel : 0, g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * t, bevelEnabled: !!bevel, bevelThickness: t, bevelSize: t * .8, bevelSegments: 2, curveSegments: 6 });
  return g.translate(0, 0, -(width - 2 * t) / 2);
};
const flat = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const merge = L => { const g = mergeGeometries(L.map(flat)); g.computeBoundingSphere(); return g; };
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// 부품: paint(차체색) · glass · dark(타이어 · 범퍼 · 아치 · 그릴) · chrome(휠캡) · head(전조등 렌즈) · tail(후미등) · plate(UV 있음)
export function carParts(kind = 'sedan') {
  const S = CAR_SPEC[kind] || CAR_SPEC.sedan, { L, W, wb, r, sill, roof } = S, hx = L / 2, ax = wb / 2, ar = r + .07;
  // 차체 옆모습: 바닥선에 휠 아치 홈
  const body = new THREE.Shape(); const pr = S.prof;
  body.moveTo(hx - .08, sill); body.lineTo(ax + Math.sqrt(Math.max(.01, ar * ar - (sill - r) ** 2)), sill);
  const a0 = Math.atan2(sill - r, Math.sqrt(Math.max(.01, ar * ar - (sill - r) ** 2)));
  body.absarc(ax, r, ar, a0, Math.PI - a0, false); body.lineTo(-ax + Math.sqrt(Math.max(.01, ar * ar - (sill - r) ** 2)), sill);
  body.absarc(-ax, r, ar, a0, Math.PI - a0, false); body.lineTo(-hx + .08, sill); body.lineTo(-hx, sill + .12);
  for (const [x, y] of pr) body.lineTo(x, y); body.lineTo(hx, sill + .12); body.closePath();
  const bodyTop = x => { for (let i = 1; i < pr.length; i++) if (x <= pr[i][0]) { const [x0, y0] = pr[i - 1], [x1, y1] = pr[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pr[pr.length - 1][1]; };
  const [c0, c1, c2, c3] = S.cab, yb0 = bodyTop(c0) - .03, yb3 = bodyTop(c3) - .03, cw = W - .2;
  const paint = [extrude(body, W, .06), extrude(pathShape([[c0, yb0], [c1, roof], [c2, roof], [c3, yb3]]), cw, .05)];
  // 유리: 캐빈보다 살짝 넓고 낮게 — 지붕 띠 · 아래 허리선만 차체색으로 남는다
  const gT = roof - .07, gB = Math.max(yb0, yb3) + .04, lerp = (xa, ya, xb, yb, y) => xa + (xb - xa) * (y - ya) / (yb - ya);
  const glass = [extrude(pathShape([[lerp(c0, yb0, c1, roof, gB) - .07, gB], [lerp(c0, yb0, c1, roof, gT) - .07, gT], [lerp(c3, yb3, c2, roof, gT) + .07, gT], [lerp(c3, yb3, c2, roof, gB) + .07, gB]]), cw + .1, 0)];
  // B 필러 (차체색 띠)
  const bx = (c1 + c2) / 2 - .05; paint.push(box(.09, gT - gB, cw + .13, bx, (gT + gB) / 2, 0));
  // 사이드미러
  const mx = lerp(c3, yb3, c2, roof, gB + .1) - .05; for (const s of [-1, 1]) paint.push(box(.14, .1, .16, mx, gB + .06, s * (W / 2 + .06)));
  const dark = [];
  // 타이어 · 휠캡
  const chrome = [];
  for (const x of [ax, -ax]) for (const s of [-1, 1]) {
    dark.push(new THREE.CylinderGeometry(r, r, .2, 14).rotateX(Math.PI / 2).translate(x, r, s * (W / 2 - .12)));
    chrome.push(new THREE.CylinderGeometry(r * .6, r * .62, .03, 10).rotateX(Math.PI / 2).translate(x, r, s * (W / 2 - .01)));
    // 휠 아치 안쪽 그늘 (차체 안 검은 판)
    dark.push(new THREE.CylinderGeometry(ar - .01, ar - .01, W - .5, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, r, 0));
  }
  // 범퍼 (무도장 회색 몰딩) · 앞 그릴 · 사이드 몰딩
  for (const s of [-1, 1]) dark.push(box(.16, .2, W - .04, s * (hx - .01), sill + .12, 0));
  dark.push(box(.04, .12, W * .42, hx + .005, sill + .38, 0));
  for (const s of [-1, 1]) dark.push(box(L * .42, .05, .02, -.05, sill + .26, s * (W / 2 + .045)));
  // 전조등 (꺼진 렌즈) · 후미등
  const yH = bodyTop(hx - .1) - .1, yT = bodyTop(-hx + .1) - .13, head = [], tail = [];
  for (const s of [-1, 1]) { head.push(box(.06, .13, .36, hx - .02, yH, s * (W / 2 - .26))); tail.push(box(.06, .15, .34, -hx + .02, yT, s * (W / 2 - .24))); }
  // 번호판 520 × 110 (2006년 신형 긴 번호판) — 앞 · 뒤, 바깥을 본다
  const pf = new THREE.PlaneGeometry(.52, .11).rotateY(Math.PI / 2).translate(hx + .085, sill + .2, 0), pb = new THREE.PlaneGeometry(.52, .11).rotateY(-Math.PI / 2).translate(-hx - .085, yT - .2, 0);
  const plate = mergeGeometries([pf, pb]); plate.computeBoundingSphere();
  return { paint: merge(paint), glass: merge(glass), dark: merge(dark), chrome: merge(chrome), head: merge(head), tail: merge(tail), plate };
}

// 번호판 텍스처 (흰 바탕 · 검은 글씨 · 상표 없음) — 아틀라스 한 장(4 × 8 = 32칸)에 서로 다른 번호를 그려 차마다 다른 칸을 UV 로 고른다
//   예전: 256 × 54 한 장에 모든 차가 '12가 3456' (같은 번호 반복 · 밉맵 없는 흐린 글씨)
export const PLATE_COLS = 4, PLATE_ROWS = 8, PLATE_N = PLATE_COLS * PLATE_ROWS;
const PLATE_HANGUL = '가나다라마거너더러머버서어저고노도로모보소오조구누두루무부수우주';   // 2006~ 자가용 용도 기호 (영업용 바사아자 · 렌터카 허하호 제외)
let plateTex = null;
export function carPlateNumber(i) {   // 결정적 번호 (같은 칸 = 같은 번호)
  let h = (i + 1) * 2654435761 >>> 0; const r = n => { h = (h ^ (h >>> 13)) * 1274126177 >>> 0; h = (h + 0x6d2b79f5) >>> 0; return (h >>> 15) % n; };
  return `${String(10 + r(89)).padStart(2, '0')}${PLATE_HANGUL[r(PLATE_HANGUL.length)]} ${String(1000 + r(9000))}`;
}
export function carPlateTexture() {
  if (plateTex) return plateTex;
  const CW = 256, CH = 64, c = document.createElement('canvas'); c.width = CW * PLATE_COLS; c.height = CH * PLATE_ROWS; const g = c.getContext('2d');
  g.fillStyle = '#e8e8e0'; g.fillRect(0, 0, c.width, c.height);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < PLATE_N; i++) {
    const x = (i % PLATE_COLS) * CW, y = (i / PLATE_COLS | 0) * CH, dirt = (i * 37 % 10) / 10;
    g.fillStyle = `rgb(${242 - dirt * 22},${242 - dirt * 22},${236 - dirt * 26})`; g.fillRect(x + 2, y + 3, CW - 4, CH - 6);
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.strokeRect(x + 5, y + 6, CW - 10, CH - 12);
    g.fillStyle = '#9a9a96'; for (const bx of [x + 22, x + CW - 22]) { g.beginPath(); g.arc(bx, y + CH / 2, 3.5, 0, 7); g.fill(); }   // 고정 볼트
    g.fillStyle = '#111'; g.font = 'bold 40px "Noto Sans KR", sans-serif'; g.fillText(carPlateNumber(i), x + CW / 2, y + CH / 2 + 2, CW - 60);
    if (dirt > .5) { g.fillStyle = 'rgba(60,50,40,.18)'; g.fillRect(x + 4, y + CH - 18, CW - 8, 12); }   // 아래쪽 흙탕 자국
  }
  plateTex = new THREE.CanvasTexture(c); plateTex.colorSpace = THREE.SRGBColorSpace; plateTex.anisotropy = 4;
  plateTex.generateMipmaps = true; plateTex.minFilter = THREE.LinearMipmapLinearFilter; return plateTex;
}
// 번호판 지오메트리의 UV(0~1)를 아틀라스 i 번째 칸으로 옮긴 복제본
export function plateGeometryFor(plateGeo, i) {
  const g = plateGeo.clone(), uv = g.attributes.uv, k = ((i % PLATE_N) + PLATE_N) % PLATE_N, u0 = (k % PLATE_COLS) / PLATE_COLS, v0 = 1 - ((k / PLATE_COLS | 0) + 1) / PLATE_ROWS;
  for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + uv.getX(j) / PLATE_COLS, v0 + uv.getY(j) / PLATE_ROWS);
  return g;
}

// 공용 재질 (밤: 전조등 꺼짐 · 후미등은 어둑한 빨강만)
let mats = null;
export function carMaterials(paintMap) {
  if (mats) return mats;
  mats = {
    paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .38, metalness: .45, map: paintMap || null }),
    glass: new THREE.MeshStandardMaterial({ color: 0x080a0c, roughness: .12, metalness: .2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: .85 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: .35, metalness: .8 }),
    head: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: .15, metalness: .3 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x5a0c0c, roughness: .3, emissive: 0x3a0404, emissiveIntensity: .6 }),
    plate: new THREE.MeshStandardMaterial({ map: carPlateTexture(), roughness: .5 }),
  };
  return mats;
}
export const CAR_COLORS_2008 = [0xb8bcc0, 0xe6e6e2, 0x1c1e22, 0x4a4e54, 0x22304a, 0x5a1c22, 0x9aa0a6, 0xd8d4c8];
