// 2008년식 국산 보급형 승용차 키트 (상표 · 로고 없음): 세단 · 해치백(경차) · SUV
//   모양은 블렌더에서 만든다: tools/tex/car_kit.py → carMesh.js (직접 고치지 않는다). 여기서는 풀어서 지오메트리로 돌려주고 번호판을 붙인다
//   좌표: 길이 = +X (앞), 폭 = Z, 바닥 y = 0 (바퀴가 땅에 닿는다). 부품별 지오메트리를 돌려주므로 InstancedMesh(부품당 1) 또는 한 메시로 합쳐 쓴다.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { CAR_MESH } from './carMesh.js?v=580';

const bytes = b64 => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
function unpack([p, n, ix]) {   // 색인 없는 지오메트리로 (다른 상자들과 합치기 좋게)
  const P = new Int16Array(bytes(p)), N = new Int8Array(bytes(n)), I = new Uint16Array(bytes(ix)), pos = new Float32Array(I.length * 3), nor = new Float32Array(I.length * 3);
  for (let i = 0; i < I.length; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[I[i] * 3 + k] / 8000; nor[i * 3 + k] = N[I[i] * 3 + k] / 127; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g;
}
// 부품: paint(차체색) · glass · dark(타이어 · 범퍼 · 아치 · 그릴 · 틈) · chrome(휠) · head(전조등 렌즈) · tail(후미등) · plate(UV 있음)
//   lod 'hi' = 가까이 걸어가는 주차장 차(약 1.5만 삼각형) · 'lo' = 담장 밖 동네 배경(약 1,300)
export function carParts(kind = 'sedan', lod = 'hi') {
  const C = CAR_MESH[kind] || CAR_MESH.sedan, out = {};
  for (const [k, q] of Object.entries(C[lod])) out[k] = unpack(q);
  // 번호판 520 × 110 (2006년 신형 긴 번호판) — 앞 · 뒤, 바깥을 본다
  const at = ([x, y], s) => new THREE.PlaneGeometry(.52, .11).rotateY(s * Math.PI / 2).translate(x + s * (lod === 'lo' ? .012 : kind === 'suv' && s > 0 ? -.016 : 0), y, 0);
  out.plate = mergeGeometries([at(C.pf, 1), at(C.pb, -1)]); out.plate.computeBoundingSphere();
  return out;
}

// 차체 UV: 옆 · 앞뒤는 높이 그대로(먼지 · 흙탕이 아래쪽에) · 위를 보는 면(보닛 · 지붕)은 깨끗한 한 점 — 상자 투영은 보닛 한가운데에 이음매와 줄이 생겼다
export function carPaintUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = n.getY(i) + n.getY(i + 1) + n.getY(i + 2), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2)), up = ny > 1.7;
    for (let k = i; k < i + 3; k++) { uv[k * 2] = up ? .5 : (nx > nz ? p.getZ(k) : p.getX(k)) / 1.2; uv[k * 2 + 1] = up ? .97 : p.getY(k) / 1.8; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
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
    dark: new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: .85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })   /* 문 틈 · 몰딩: 차체에 4mm 띄운 얇은 띠라 멀리서 점선처럼 끊겼다 */,
    chrome: new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: .35, metalness: .8 }),
    head: new THREE.MeshStandardMaterial({ color: 0x868e94, roughness: .15, metalness: .3 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x5a0c0c, roughness: .3, emissive: 0x3a0404, emissiveIntensity: .6 }),
    plate: new THREE.MeshStandardMaterial({ map: carPlateTexture(), roughness: .5 }),
  };
  // 겹치는 순서: 차체 < 검은 테두리(dark) < 유리 · 등화 < 반사갓 < 번호판 — 멀리서도 뒤에 깔린 테두리가 비쳐 나오지 않게
  for (const [k, f] of [['glass', 2], ['head', 2], ['tail', 2], ['chrome', 3], ['plate', 3]]) Object.assign(mats[k], { polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -4 * f });
  return mats;
}
export const CAR_COLORS_2008 = [0xb8bcc0, 0xe6e6e2, 0x1c1e22, 0x4a4e54, 0x22304a, 0x5a1c22, 0x9aa0a6, 0xd8d4c8];
