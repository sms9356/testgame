// 급식실 리모델 (12차 · 참고 시안): Blender headless 로 지은 GLB 한 벌(assets/models/cafe09/cafe09.glb · 모양 · UV · 재질 이름만, 이미지 없음)
//   + 재질 이름으로 입히는 게임 쪽 재질 → 모델 · 재질마다 InstancedMesh 하나 (그리기 호출 = 모델 수 × 재질 수, 개수와 무관)
//   재질: steel(스테인리스) · steel_dk(어두운 스테인리스) · frame(회색 도장 철) · glass(가림막 유리) · atlas(아래 캔버스 아틀라스 8 × 8 칸)
//   글자는 OFL 글꼴(vendor/fonts — Noto Sans KR · Nanum Pen Script)로 캔버스에 그린다: 글꼴이 늦게 오면 받은 뒤 다시 그린다
//   바닥 타일 · 기둥 징두리 타일 텍스처 출처: docs/TEXTURE_SOURCES.md 6차
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

export const CAFE09_URL = 'assets/models/cafe09/cafe09.glb';
// 모델별 재질 부품 (GLB 와 같은 순서 · 테스트가 GLB 와 맞춰 본다)
export const CAFE09_PARTS = {
  cafe_table: ['steel', 'steel_dk', 'frame', 'atlas'], serve_line: ['steel', 'steel_dk', 'glass', 'atlas'], tray_stack: ['steel', 'atlas'], tray_cart: ['steel', 'atlas'],
  bin_set: ['atlas'], tv: ['atlas'], clock: ['atlas'], plant: ['atlas'], vending: ['atlas', 'vend'], kettle: ['steel', 'steel_dk', 'frame'], hood: ['steel', 'steel_dk'], duct: ['steel', 'steel_dk'],
};
// Blender 에서 구운 모델별 AO (UV2 · assets/tex/cafe09_ao_<모델>.webp) — 벽걸이 TV · 시계 · 화분은 없음
export const AO_MODELS = ['cafe_table', 'serve_line', 'tray_stack', 'tray_cart', 'bin_set', 'vending', 'kettle', 'hood', 'duct'];
export const STEEL_TILE_M = .6;   // 브러시드 스테인리스 텍스처 한 장 = 0.6m (UV = 미터)
// 아틀라스 칸 (Blender 스크립트와 같은 번호 · 128px 칸)
export const ATLAS = ['rice', 'jeyuk', 'soup', 'egg', 'kimchi', 'salad', 'orange', 'white', 'binB', 'binY', 'binG', 'lblB', 'lblY', 'lblG', 'black', 'screen',
  'clock', 'pot', 'leaf', 'leaf2', 'soil', 'red', 'grey', 'rubber', 'wood'];
// 일체형 식탁 의자 자리 (모델 공간: 식탁 가운데 기준 x · z, 좌판 윗면 높이)
export const STOOLS = { dx: [-.58, 0, .58], dz: .56, y: .472 };
// 오늘의 급식 (배식대 웰 순서 · 메뉴판 카드 순서)
export const DISHES = ['쌀밥', '제육볶음', '미역국', '계란말이', '김치', '샐러드'];

const SANS = "'Noto Sans KR',sans-serif", PEN = "'Nanum Pen Script','Noto Sans KR',sans-serif";
const TL = new THREE.TextureLoader(), TEX = new Map();
export function cafeTex(name, kind = 'map', rep = 1) {
  const key = name + kind + rep; if (TEX.has(key)) return TEX.get(key);
  const t = TL.load(new URL(`./assets/tex/${name}_${kind}.webp`, import.meta.url).href);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (kind === 'map') t.colorSpace = THREE.SRGBColorSpace;
  TEX.set(key, t); return t;
}
// 캔버스 텍스처: 지금 그리고, OFL 글꼴이 오면 한 번 더 그린다
function canvasTex(w, h, draw, fonts = [SANS]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const run = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; run();
  if (document.fonts && document.fonts.load) Promise.all(fonts.map(f => document.fonts.load(`700 40px ${f}`, '오늘의 급식 건강한 식습관 맛있는 식사'))).then(run, () => {});
  return t;
}
const txt = (g, s, x, y, px, col, { al = 'center', w = 700, font = SANS, max = 0 } = {}) => { g.font = `${w} ${px}px ${font}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; max ? g.fillText(s, x, y, max) : g.fillText(s, x, y); };
// 작은 결 (음식 · 플라스틱): 정해진 씨앗 난수
const prng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// 음식 한 칸 (x, y, 크기) — 아틀라스와 메뉴판 카드가 같이 쓴다
function drawFood(g, kind, x, y, S, r = prng(11)) {
  const dots = (n, cols, rw, rh, rot = 0) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.save(); g.translate(x + r() * S, y + r() * S); g.rotate(rot ? r() * 6 : 0); g.fillRect(-rw / 2, -rh / 2, rw * (.6 + r() * .8), rh * (.6 + r() * .8)); g.restore(); } };
  const base = c => { g.fillStyle = c; g.fillRect(x, y, S, S); };
  if (kind === 'rice') { base('#ece8dc'); dots(S * 1.6, ['#f8f6ee', '#dcd6c4', '#fffdf6'], S * .05, S * .025, 1); }
  else if (kind === 'jeyuk') { base('#7a2a14'); dots(S * .5, ['#9a3818', '#6a2010', '#b04a20', '#58180c'], S * .16, S * .09, 1); dots(S * .25, ['#e8e0c0'], S * .02, S * .015, 1); dots(S * .18, ['#4a8a2a', '#6aa83a'], S * .05, S * .03, 1); }
  else if (kind === 'soup') { base('#4a3a22'); const gr = g.createRadialGradient(x + S * .4, y + S * .35, 2, x + S / 2, y + S / 2, S * .7); gr.addColorStop(0, 'rgba(255,230,170,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, S, S); dots(S * .35, ['#1e3418', '#2a4420', '#16280f'], S * .22, S * .05, 1); }
  else if (kind === 'egg') { base('#e8b830'); for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? '#f6d860' : '#d89820'; g.lineWidth = S * .03; g.strokeRect(x + S * (.08 + i * .1), y + S * (.08 + i * .1), S * (.84 - i * .2), S * (.84 - i * .2)); } dots(S * .2, ['#5a9a3a', '#c83020'], S * .03, S * .03); }
  else if (kind === 'kimchi') { base('#b8401c'); dots(S * .45, ['#d85a28', '#a03014', '#f0c8a0', '#e8d8b8'], S * .2, S * .06, 1); dots(S * .3, ['#c02810'], S * .03, S * .03); }
  else if (kind === 'salad') { base('#4a8a32'); dots(S * .5, ['#6aaa3a', '#8ac848', '#3a7a28', '#b8d878'], S * .14, S * .1, 1); dots(S * .12, ['#d83020', '#f08a20'], S * .07, S * .07); dots(S * .2, ['#f4f0e0'], S * .05, S * .02, 1); }
}

let ATLAS_T = null;
export function cafeAtlas() {
  if (ATLAS_T) return ATLAS_T;
  const C = 128;
  ATLAS_T = canvasTex(1024, 1024, g => {
    const at = n => { const i = ATLAS.indexOf(n); return [(i % 8) * C, ((i / 8) | 0) * C]; };
    const fill = (n, c) => { const [x, y] = at(n); g.fillStyle = c; g.fillRect(x, y, C, C); };
    g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 1024);
    ['rice', 'jeyuk', 'soup', 'egg', 'kimchi', 'salad'].forEach((k, i) => { const [x, y] = at(k); drawFood(g, k, x, y, C, prng(31 + i)); });
    fill('orange', '#e06a22'); fill('white', '#efeee8'); fill('binB', '#2a5aa8'); fill('binY', '#d89a1a'); fill('binG', '#2e8a4a'); fill('black', '#1c1d20');
    fill('pot', '#8a8278'); fill('leaf', '#3e7634'); fill('leaf2', '#2a5526'); fill('soil', '#3a2a1e'); fill('red', '#a82020'); fill('grey', '#8a8e92'); fill('rubber', '#222224'); fill('wood', '#5a3a22');
    { const [x, y] = at('orange'); const gr = g.createLinearGradient(x, y, x, y + C); gr.addColorStop(0, '#ea7628'); gr.addColorStop(1, '#d05e1c'); g.fillStyle = gr; g.fillRect(x, y, C, C); }
    { const [x, y] = at('screen'); const gr = g.createLinearGradient(x, y, x + C, y + C); gr.addColorStop(0, '#2a3036'); gr.addColorStop(.45, '#14181c'); gr.addColorStop(1, '#0a0c0e'); g.fillStyle = gr; g.fillRect(x, y, C, C); }
    [['lblB', '#2a5aa8', '일반쓰레기', '종이컵 · 휴지'], ['lblY', '#d89a1a', '음식물', '국물은 따로'], ['lblG', '#2e8a4a', '재활용', '캔 · 우유갑 · 플라스틱']].forEach(([n, c, a, b]) => {
      const [x, y] = at(n); g.fillStyle = '#f4f2ea'; g.fillRect(x, y, C, C); g.fillStyle = c; g.fillRect(x, y, C, 40);
      txt(g, a, x + C / 2, y + 21, a.length > 3 ? 19 : 24, '#ffffff', { max: C - 8 }); txt(g, b, x + C / 2, y + 66, 13, '#333', { w: 500, max: C - 8 });
      g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(x + C / 2, y + 100, 13, 0, 6.3); g.stroke(); });
    { const [x, y] = at('clock'), cx = x + C / 2, cy = y + C / 2; g.fillStyle = '#f6f4ee'; g.fillRect(x, y, C, C);
      for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, r1 = k % 5 ? 56 : 50; g.strokeStyle = '#222'; g.lineWidth = k % 5 ? 1 : 3; g.beginPath(); g.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); g.lineTo(cx + Math.sin(a) * 60, cy - Math.cos(a) * 60); g.stroke(); }
      for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; txt(g, String(k), cx + Math.sin(a) * 40, cy - Math.cos(a) * 40 + 1, 12, '#222'); }
      const hand = (a, L, w) => { g.strokeStyle = '#1a1a1a'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * L, cy - Math.cos(a) * L); g.stroke(); };
      hand((5 + 50 / 60) / 12 * Math.PI * 2, 30, 4); hand(50 / 60 * Math.PI * 2, 46, 3); g.fillStyle = '#b02020'; g.beginPath(); g.arc(cx, cy, 3, 0, 6.3); g.fill(); }
  });
  ATLAS_T.generateMipmaps = true; ATLAS_T.minFilter = THREE.LinearMipmapLinearFilter;
  return ATLAS_T;
}

// 자판기 앞판 (512 × 1024 · 0.96 × 1.74m): 위 진열창 (캔 4단 × 6 · 가격표) · 선택 단추 · 동전부 · 꺼내는 곳 — 상표 없는 색 캔, 진열창만 발광
function vendTex() {
  const can = (g, x, y, i) => { const C = ['#c82828', '#2a6ac8', '#f0c020', '#2a9a4a', '#e8e8e8', '#e06a22', '#7a3aa8', '#1a1a1a'][i % 8];
    g.fillStyle = C; g.fillRect(x, y, 44, 84); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 6, y + 4, 6, 76); g.fillStyle = '#c8ccd0'; g.fillRect(x, y, 44, 8); g.fillRect(x, y + 78, 44, 6);
    g.fillStyle = i % 3 ? '#ffffff' : '#1a1a1a'; g.fillRect(x + 4, y + 34, 36, 12); };
  const draw = (g, W, H, em) => {
    g.fillStyle = em ? '#000' : '#d8dadc'; g.fillRect(0, 0, W, H);
    if (!em) { g.fillStyle = '#b02020'; g.fillRect(0, 0, W, 70); txt(g, '시원한 음료', W / 2, 38, 40, '#ffffff'); }
    const wx = 30, wy = 90, ww = W - 60, wh = 560;
    g.fillStyle = em ? '#c8d8e8' : '#eef4f8'; g.fillRect(wx, wy, ww, wh);
    if (!em) for (let r = 0; r < 4; r++) { for (let k = 0; k < 6; k++) { can(g, wx + 18 + k * 74, wy + 14 + r * 136, r * 6 + k * 5 + r); g.fillStyle = '#1a1a1a'; g.fillRect(wx + 14 + k * 74, wy + 104 + r * 136, 52, 20); txt(g, String(600 + ((r + k) % 3) * 100), wx + 40 + k * 74, wy + 115 + r * 136, 15, '#ff4a3a', { font: "'Nanum Gothic Coding',monospace" }); }
      g.fillStyle = '#9aa0a4'; g.fillRect(wx, wy + 128 + r * 136, ww, 6); }
    if (!em) { for (let k = 0; k < 12; k++) { g.fillStyle = '#e8e4d8'; g.fillRect(40 + (k % 6) * 74, 672 + ((k / 6) | 0) * 34, 52, 24); g.fillStyle = '#30c050'; g.fillRect(60 + (k % 6) * 74, 678 + ((k / 6) | 0) * 34, 12, 10); }
      txt(g, '동전 · 1,000원권', 380, 760, 16, '#333', { w: 500 }); g.fillStyle = '#2a2a2a'; g.fillRect(396, 790, 40, 90); g.fillStyle = '#111'; g.fillRect(100, 880, 312, 110); txt(g, 'PUSH', 256, 935, 28, '#888'); }
    else { g.fillStyle = '#20a040'; for (let k = 0; k < 12; k++) g.fillRect(60 + (k % 6) * 74, 678 + ((k / 6) | 0) * 34, 12, 10); }
  };
  return [canvasTex(512, 1024, (g, W, H) => draw(g, W, H, false), [SANS, "'Nanum Gothic Coding'"]), canvasTex(512, 1024, (g, W, H) => draw(g, W, H, true))];
}

const MATS = new Map();
// PBR: 브러시드 스테인리스 (ambientCG Metal009 결 + Metal012 얼룩 거칠기) · 도장 철 (Metal012 노멀 · 거칠기) — keepGloss: 손전등 눈부심 방지(antiGlare)의 거칠기 하한을 받지 않는다 (거칠기 맵이 이미 .3 ~ .6)
const steelMat = (color, rough) => { const r = 1 / STEEL_TILE_M; return new THREE.MeshStandardMaterial({ color, map: cafeTex('cafe_steel', 'map', r), normalMap: cafeTex('cafe_steel', 'normal', r), roughnessMap: cafeTex('cafe_steel', 'rough', r), roughness: rough, metalness: .88, envMapIntensity: 1.2 }); };
export function cafeMat(name) {
  if (MATS.has(name)) return MATS.get(name);
  let m;
  if (name === 'steel') m = steelMat(0xe4e8ea, .78);
  else if (name === 'steel_dk') m = steelMat(0x9a9ea2, .95);
  else if (name === 'frame') m = new THREE.MeshStandardMaterial({ color: 0x7c8286, normalMap: cafeTex('cafe_paint', 'normal', 2), roughnessMap: cafeTex('cafe_paint', 'rough', 2), roughness: .85, metalness: .35 });
  else if (name === 'glass') m = new THREE.MeshStandardMaterial({ color: 0xd8e8ec, roughness: .06, metalness: .1, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });
  else if (name === 'atlas') m = new THREE.MeshStandardMaterial({ map: cafeAtlas(), roughness: .42, side: THREE.DoubleSide });
  else if (name === 'vend') { const [map, em] = vendTex(); m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: .7, roughness: .3 }); }
  else m = new THREE.MeshStandardMaterial({ color: 0x808080 });
  m.name = 'cafe09-' + name; if (name.startsWith('steel')) m.userData.keepGloss = true; MATS.set(name, m); return m;
}
// 모델 × 재질: 그 모델의 AO 맵(UV2)을 단 사본 (그리기 호출 수는 그대로 — 원래도 모델 × 재질마다 하나)
export function cafeModelMat(model, part) {
  const key = model + '|' + part; if (MATS.has(key)) return MATS.get(key);
  const base = cafeMat(part); let m = base;
  if (AO_MODELS.includes(model) && part !== 'glass' && part !== 'vend') {
    m = base.clone(); m.userData = { ...base.userData }; const ao = cafeTex('cafe09_ao_' + model, 'map'); ao.colorSpace = THREE.NoColorSpace; ao.channel = 1; ao.wrapS = ao.wrapT = THREE.ClampToEdgeWrapping;
    m.aoMap = ao; m.aoMapIntensity = 1; m.name = base.name + '@' + model; }
  MATS.set(key, m); return m;
}

let loading = null; const PARTS = new Map();
export function loadCafe09() {
  if (loading) return loading;
  loading = new Promise(res => {
    if (typeof document === 'undefined') { res(null); return; }
    new GLTFLoader().load(CAFE09_URL, g => res(g), undefined, e => { console.warn('[cafe09]', e && e.message); res(null); });
  });
  return loading;
}
function partsOf(gltf, name) {
  if (PARTS.has(name)) return PARTS.get(name);
  const node = gltf.scene.getObjectByName(name); if (!node) return null;
  gltf.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), M = new THREE.Matrix4(), by = {};
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    for (const k of ['uv', 'uv1']) { const uv = g.attributes[k]; if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }   // glTF UV(위 = 0) → 게임 텍스처(flipY, 아래 = 0) · UV2(AO) 도
    if (!g.attributes.uv1 && g.attributes.uv) g.setAttribute('uv1', g.attributes.uv);   // AO 없는 모델: 합칠 때 속성을 맞춘다
    (by[o.material.name] ||= []).push(g); });
  const out = {}; for (const k in by) { out[k] = by[k].length > 1 ? mergeGeometries(by[k]) : by[k][0]; out[k].computeBoundingSphere(); }
  PARTS.set(name, out); return out;
}
const blank = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); return g; };

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _y = new THREE.Vector3(0, 1, 0);
export const cafeMatrix = (x, y, z, ry = 0, sc = null) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromAxisAngle(_y, ry), sc ? new THREE.Vector3(...sc) : _s);   // sc: [sx, sy, sz] (큰 후드)

// 모델 name 을 [x, y, z, ry] 자리에: 재질마다 InstancedMesh 하나 (지금 만들어 parent 에 붙이고, GLB 가 오면 모양을 채운다)
export function cafeInstances(parent, name, places, o = {}) {
  const g = new THREE.Group(); g.name = 'cafe09:' + name; g.userData.cafe09 = name; g.userData.dynamic = true; g.userData.facNew = true;
  const mats = places.map(p => p.isMatrix4 ? p : cafeMatrix(...p));
  const ims = (CAFE09_PARTS[name] || []).map(mn => {
    const im = new THREE.InstancedMesh(blank(), cafeModelMat(name, mn), mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.name = `cafe09_${name}_${mn}`; im.userData.cafe09Part = mn; im.castShadow = false; im.receiveShadow = mn !== 'glass'; if (mn === 'glass') im.renderOrder = 2; g.add(im); return im; });
  parent.add(g);
  g.userData.ready = loadCafe09().then(gltf => {
    const parts = gltf && partsOf(gltf, name); if (!parts) { o.onReady && o.onReady(false); return false; }
    ims.forEach(im => { const geo = parts[im.userData.cafe09Part]; if (!geo) return; im.geometry.dispose(); im.geometry = geo; im.computeBoundingSphere(); });
    o.onReady && o.onReady(true); return true; });
  return g;
}

// ── 바닥 · 징두리 타일 재질 ──
export const FLOOR_TILE_M = 1.6, WAIN_TILE_M = .8;   // 텍스처 한 장 = 1.6m (40cm 데코타일 4 × 4) · 0.8m (10cm 유약 타일 8 × 8)
export function cafeFloorMat() {   // 광택 데코타일: 거칠기 맵 .25 ~ .7 (칸마다 · 닳은 자리) + 환경 반사 · antiGlare 하한 제외
  if (MATS.has('floor')) return MATS.get('floor');
  const m = new THREE.MeshStandardMaterial({ map: cafeTex('cafe_floor'), normalMap: cafeTex('cafe_floor', 'normal'), normalScale: new THREE.Vector2(.6, .6), roughnessMap: cafeTex('cafe_floor', 'rough'), roughness: 1, metalness: 0, envMapIntensity: 1.4, name: 'cafe09-floor' });
  m.userData.keepGloss = true; MATS.set('floor', m); return m;
}
// 식당 바닥 AO (Blender 에서 같은 배치로 구운 접지 그림자 · 구석 — 2048 × 1024 한 장 = x -47.7 ~ -30.3 · z 12.4 ~ 21.7)
//   aoMap 은 간접광에만 듣고 이 방은 밤 형광등(직접광)이 주인이라, 같은 텍스처를 곱하기 섞기 판으로 바닥 위에 한 번 더 깐다 (그림자가 등 아래에서도 보인다)
export const FLOOR_AO_RECT = [-47.7, -30.3, 12.4, 21.7];
export function cafeFloorAO(y) {
  const [x1, x2, z1, z2] = FLOOR_AO_RECT, t = cafeTex('cafe_floor_ao'); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
  const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, name: 'cafe09-floor-ao' });
  const m = new THREE.Mesh(g, mat); m.name = 'cafe09-floor-ao'; m.renderOrder = 1; m.userData.facDone = true; m.userData.dynamic = true; m.raycast = () => {}; return m;
}
// 식탁 상판 (스테인리스 1.776 × .73, 윗면 .74): 정적 메시 하나 — 조사 물건(쪽지 · 녹음기 · 배터리)을 받치는 면 (InstancedMesh 는 물건 받침 광선 검사가 보지 않는다)
export function cafeTableTops(list) {
  const gs = list.map(([x, z]) => { const g = new THREE.BoxGeometry(1.776, .03, .73); g.translate(x, .725, z); const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getY(i)) > .5 ? 1 : Math.abs(n.getX(i)) > .5 ? 0 : 2; const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); uv.setXY(i, ax === 1 ? X : ax === 0 ? Z : X, ax === 1 ? Z : Y); }
    return g; });
  const m = new THREE.Mesh(mergeGeometries(gs), cafeMat('steel')); m.name = 'cafe09-table-tops'; m.receiveShadow = true; return m;
}
export function cafeWainMat(color = 0xffffff) {
  const k = 'wain' + color; if (MATS.has(k)) return MATS.get(k);
  const m = new THREE.MeshStandardMaterial({ map: cafeTex('cafe_wain'), normalMap: cafeTex('cafe_wain', 'normal'), color, roughness: .22, metalness: 0, name: 'cafe09-wain-' + color.toString(16) });
  MATS.set(k, m); return m;
}
// 바닥 판: UV = 월드 미터 / 1.6 (방 어디서나 같은 줄눈)
export function cafeFloorMesh(x1, x2, z1, z2, y) {
  const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / FLOOR_TILE_M, -p.getZ(i) / FLOOR_TILE_M);
  const m = new THREE.Mesh(g, cafeFloorMat()); m.name = 'cafe09-floor'; m.receiveShadow = true; m.userData.facDone = true; return m;
}
// 상자(징두리 · 띠): UV = 면마다 미터 / 0.8 — [w, h, d, x, y(아래), z]
export function cafeTileBoxes(list, mat, name) {
  const gs = list.map(([w, h, d, x, y, z]) => {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)) > .5 ? 0 : Math.abs(n.getY(i)) > .5 ? 1 : 2, X = p.getX(i) + x, Y = p.getY(i) + y + h / 2, Z = p.getZ(i) + z;
      const [u, v] = ax === 0 ? [Z, Y] : ax === 1 ? [X, Z] : [X, Y]; uv.setXY(i, u / WAIN_TILE_M, v / WAIN_TILE_M); }
    g.translate(x, y + h / 2, z); return g; });
  const m = new THREE.Mesh(mergeGeometries(gs), mat); m.name = name; m.userData.facDone = true; m.receiveShadow = true; return m;
}

// ── 글자 판 (메뉴판 · 포스터 · 현수막) ──
// 오늘의 급식: 6.4 × 1.0m (1600 × 250) — 제목 칸 + 음식 카드 6장 (그림 · 이름)
export function cafeMenuBoardTex() {
  return canvasTex(1600, 250, (g, W, H) => {
    g.fillStyle = '#2c4a34'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c8b27a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = '#f2e6c4'; g.fillRect(24, 26, 300, H - 52); txt(g, '오늘의 급식', 174, 98, 50, '#2c3a24'); txt(g, '10월 12일 · 중식', 174, 158, 26, '#6a4a20', { w: 500 });
    txt(g, '알레르기: 1 난류 · 5 대두 · 10 돼지고기', 174, 198, 15, '#7a5a3a', { w: 500 });
    const cw = 196, x0 = 350;
    DISHES.forEach((d, i) => { const x = x0 + i * (cw + 12), y = 24;
      g.fillStyle = '#f8f4ea'; g.fillRect(x, y, cw, H - 48); g.strokeStyle = '#d8ccb0'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, cw - 8, H - 56);
      const cx = x + cw / 2, cy = y + 74;   // 그릇 (위에서 본 원 · 음식 결을 원 안에)
      g.save(); g.beginPath(); g.arc(cx, cy, 54, 0, 6.3); g.fillStyle = i === 2 ? '#8a5a30' : '#e8e8e4'; g.fill(); g.lineWidth = 4; g.strokeStyle = i === 2 ? '#5a3a1a' : '#b8bcbe'; g.stroke();
      g.beginPath(); g.arc(cx, cy, 44, 0, 6.3); g.clip(); drawFood(g, ['rice', 'jeyuk', 'soup', 'egg', 'kimchi', 'salad'][i], cx - 44, cy - 44, 88, prng(70 + i)); g.restore();
      txt(g, d, cx, y + 160, 34, '#2a2a2a'); txt(g, ['', '5 · 10', '5', '1', '9', '1 · 5'][i], cx, y + 190, 14, '#8a6a4a', { w: 500 }); });
  });
}
// 건강한 식습관 포스터 (0.7 × 1.0m · 420 × 600): kind 'habit' (식습관 4가지) · 'plate' (골고루 한 접시)
export function cafePosterTex(kind) {
  return canvasTex(420, 600, (g, W, H) => {
    g.fillStyle = kind === 'habit' ? '#fdf6e0' : '#eaf4ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = kind === 'habit' ? '#e06a22' : '#2e8a4a'; g.fillRect(0, 0, W, 104);
    txt(g, '건강한 식습관', W / 2, 46, 44, '#ffffff'); txt(g, kind === 'habit' ? '오늘부터 하나씩!' : '골고루 한 접시', W / 2, 86, 20, '#fff4d8', { w: 500 });
    if (kind === 'habit') {
      [['아침밥 꼭 먹기', '#e8b830'], ['골고루 먹기', '#4a8a32'], ['천천히 꼭꼭 씹기', '#2a5aa8'], ['물 자주 마시기', '#38a0c8']].forEach(([s, c], i) => {
        const y = 150 + i * 106; g.fillStyle = c; g.beginPath(); g.arc(64, y, 34, 0, 6.3); g.fill(); txt(g, String(i + 1), 64, y + 2, 38, '#fff');
        txt(g, s, 116, y, 30, '#2a2a2a', { al: 'left' }); g.fillStyle = '#e8dcc0'; g.fillRect(116, y + 30, 270, 3); });
      txt(g, '서린고등학교 보건실 · 영양교사', W / 2, H - 26, 15, '#7a6a5a', { w: 500 });
    } else {
      const cx = W / 2, cy = 300; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 150, 0, 6.3); g.fill(); g.strokeStyle = '#c8ccc8'; g.lineWidth = 6; g.stroke();
      [['곡류', '#e8d8a0', 0], ['채소', '#6aaa3a', 1], ['고기 · 생선 · 달걀', '#c8603a', 2], ['과일', '#e84a3a', 3]].forEach(([s, c, k]) => { const a0 = -Math.PI / 2 + k * Math.PI / 2;
        g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 138, a0 + .03, a0 + Math.PI / 2 - .03); g.closePath(); g.fill();
        const am = a0 + Math.PI / 4; txt(g, s, cx + Math.cos(am) * 78, cy + Math.sin(am) * 78, s.length > 4 ? 15 : 24, '#1a1a1a'); });
      g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(cx + 150, 150, 40, 0, 6.3); g.fill(); g.strokeStyle = '#38a0c8'; g.lineWidth = 5; g.stroke(); txt(g, '우유', cx + 150, 152, 20, '#2a5aa8');
      txt(g, '한 끼에 네 가지를 골고루', W / 2, 492, 24, '#2a4a2a'); txt(g, '편식하지 말고 남기지 말아요', W / 2, 530, 20, '#4a6a4a', { w: 500 });
    }
  });
}
// 현수막 "맛있는 식사, 건강한 우리" (4.4 × 0.7m · 1408 × 224)
export function cafeBannerTex() {
  return canvasTex(1408, 224, (g, W, H) => {
    g.fillStyle = '#fbfaf2'; g.fillRect(0, 0, W, H); g.fillStyle = '#e06a22'; g.fillRect(0, 0, W, 16); g.fillRect(0, H - 16, W, 16);
    g.fillStyle = '#2e8a4a'; g.fillRect(0, 16, W, 6); g.fillRect(0, H - 22, W, 6);
    txt(g, '맛있는 식사, 건강한 우리', W / 2, H / 2 + 4, 100, '#2a5a2a');
    for (const s of [-1, 1]) { const x = W / 2 + s * 610; g.fillStyle = '#e06a22'; g.beginPath(); g.ellipse(x, H / 2 - 30, 22, 30, 0, 0, 6.3); g.fill(); g.fillRect(x - 7, H / 2 - 4, 14, 70);   // 숟가락
      g.fillStyle = '#2e8a4a'; for (let k = -1; k <= 1; k++) g.fillRect(x + s * 50 + k * 12 - 3, H / 2 - 60, 6, 50); g.fillRect(x + s * 50 - 18, H / 2 - 14, 36, 10); g.fillRect(x + s * 50 - 7, H / 2 - 6, 14, 72); }   // 포크
  });
}
// 바닥 얼룩 데칼 (국물 · 물 자국 · 발자국 때): 캔버스에 그린 불규칙 얼룩 4종 (알파) → 판 여러 장을 메시 하나로 · 바닥 위 1.8cm (z-fighting 없게 polygonOffset)
let STAIN_T = null;
function stainTex() {
  return STAIN_T || (STAIN_T = canvasTex(512, 512, g => {
    const r = prng(5);
    for (let k = 0; k < 4; k++) { const ox = (k % 2) * 256 + 128, oy = ((k / 2) | 0) * 256 + 128;
      for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = Math.pow(r(), 1.6) * 92, rad = 8 + r() * 34 * (1 - d / 110);
        const gr = g.createRadialGradient(ox + Math.cos(a) * d, oy + Math.sin(a) * d, 0, ox + Math.cos(a) * d, oy + Math.sin(a) * d, rad);
        gr.addColorStop(0, `rgba(${k === 1 ? '70,52,30' : '40,34,26'},${.05 + r() * .07})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(ox - 128, oy - 128, 256, 256); }
      if (k === 3) { g.strokeStyle = 'rgba(30,26,20,.10)'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(ox - 40 + i * 20, oy - 60 + i * 30, 14, 28, .3, 0, 6.3); g.stroke(); } }   // 신발 자국
    } }));
}
export function cafeStains(list, y = .018) {   // [x, z, 크기, 종류 0~3, 회전]
  const gs = list.map(([x, z, s, k, ry = 0]) => { const g = new THREE.PlaneGeometry(s, s); g.rotateX(-Math.PI / 2); g.rotateY(ry); g.translate(x, y, z);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((k % 2) + uv.getX(i)) / 2, (uv.getY(i) + (((k / 2) | 0) ? 0 : 1)) / 2); return g; });   // 칸: 위 줄(k 0 · 1) = v .5 ~ 1 });
  const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: stainTex(), transparent: true, depthWrite: false, roughness: .3, polygonOffset: true, polygonOffsetFactor: -3, name: 'cafe09-stains' }));
  m.name = 'cafe09-stains'; m.renderOrder = 2; m.userData.dynamic = true; m.userData.facDone = true; m.raycast = () => {}; return m;
}
