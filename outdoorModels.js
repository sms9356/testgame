// 바깥 소품 모델 (8차 감사 후속): Blender 라이브 창에서 만든 GLB 한 벌(assets/models/out08/out08.glb · 모양 · UV · 재질 이름만, 이미지 없음)
//   + CC0 텍스처 재질(outdoorTex) → 모델 · 재질마다 InstancedMesh 하나 (그리기 호출 = 모델 수 × 재질 수, 개수와 무관)
//   ── InstancedMesh 는 지을 때 바로(빈 삼각형 하나) 만들어 둔다: 캠퍼스 재배치 · 시설 정리가 보는 시점에 이미 있어서
//      인스턴스 행렬이 다른 소품과 똑같이 옮겨진다. GLB 가 오면 모양만 갈아 끼운다 (못 오면 예전 단순 메시를 그대로 둔다)
//   재질 이름: wood(rough_wood → timber_*) · paint(green_metal_rust) · grey(같은 원본 회색) · iron(짙은 주철) · conc(콘크리트 연석) · lens(나트륨 등 렌즈) · leaf(등나무 잎 카드) · signs(자판기 · 분리수거 표지 아틀라스)
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { outTex } from './outdoorTex.js?v=527';

export const OUT08_URL = 'assets/models/out08/out08.glb';
// 모델별 재질 부품 (GLB 와 같은 순서 · 테스트가 GLB 와 맞춰 본다)
export const OUT08_PARTS = {
  lamp_cobra: ['conc', 'grey', 'iron', 'lens'], bench: ['iron', 'wood'], bin: ['paint', 'iron'], recycle_station: ['paint', 'signs', 'iron'],
  vending: ['grey', 'iron', 'signs'], gate_leaf: ['paint'], vine: ['leaf'],
};
// 코브라 가로등: 렌즈 중심 (모델 공간 — 팔이 +z 로 1.15m · 높이 4.7m) → 가로등 빛을 여기에 둔다
export const LAMP_LENS = { z: 1.15, y: 4.7 };

const MATS = new Map();
export function out08Mat(name, color = null) {
  const key = name + '|' + (color ?? '');
  if (MATS.has(key)) return MATS.get(key);
  const P = { roughness: .6, metalness: 0 };
  let m;
  if (name === 'wood') m = new THREE.MeshStandardMaterial({ ...P, map: outTex('timber'), normalMap: outTex('timber', 'normal'), roughness: .82 });
  else if (name === 'paint') m = new THREE.MeshStandardMaterial({ ...P, map: outTex('paintmetal'), normalMap: outTex('paintmetal', 'normal'), roughness: .55, metalness: .35 });
  else if (name === 'grey') m = new THREE.MeshStandardMaterial({ ...P, map: outTex('greymetal'), normalMap: outTex('paintmetal', 'normal'), roughness: .5, metalness: .45, color: 0x9ea2a4 });
  else if (name === 'iron') m = new THREE.MeshStandardMaterial({ ...P, map: outTex('greymetal'), normalMap: outTex('paintmetal', 'normal'), roughness: .62, metalness: .5, color: 0x34363a });
  else if (name === 'conc') m = new THREE.MeshStandardMaterial({ ...P, map: outTex('curb'), normalMap: outTex('curb', 'normal'), roughness: .9 });
  else if (name === 'lens') m = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffa448, emissiveIntensity: 1.5, roughness: .3 });
  else if (name === 'leaf') m = new THREE.MeshStandardMaterial({ map: outTex('vine_leaf'), alphaTest: .42, side: THREE.DoubleSide, roughness: .85, color: 0x9aaa86 });   // 10월 등나무: 조금 어둡게
  else if (name === 'signs') { const em = outTex('signs08', 'em'); em.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshStandardMaterial({ map: outTex('signs08'), emissiveMap: em, emissive: 0xffffff, emissiveIntensity: .85, roughness: .45 }); }
  else m = new THREE.MeshStandardMaterial({ color: 0x808080 });
  if (color != null) m.color.set(color);
  m.name = 'out08-' + name + (color != null ? '-' + color.toString(16) : '');
  MATS.set(key, m); return m;
}

let loading = null; const PARTS = new Map();
export function loadOut08() {
  if (loading) return loading;
  loading = new Promise(res => {
    if (typeof document === 'undefined') { res(null); return; }
    new GLTFLoader().load(OUT08_URL, g => res(g), undefined, e => { console.warn('[out08]', e && e.message); res(null); });
  });
  return loading;
}
// 모델 → { 재질 이름: 지오메트리 } (노드 기준 좌표 · 같은 재질 조각은 합친다)
function partsOf(gltf, name) {
  if (PARTS.has(name)) return PARTS.get(name);
  const node = gltf.scene.getObjectByName(name); if (!node) return null;
  gltf.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), M = new THREE.Matrix4(), by = {};
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    const uv = g.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));   // glTF UV(위 = 0) → 게임 텍스처(flipY, 아래 = 0): 표지가 거꾸로 · 녹이 위로 흐르던 것
    (by[o.material.name] ||= []).push(g); });
  const out = {}; for (const k in by) { out[k] = by[k].length > 1 ? mergeGeometries(by[k]) : by[k][0]; out[k].computeBoundingSphere(); }
  PARTS.set(name, out); return out;
}
// 자리 표시용 지오메트리: 넓이 0 삼각형 하나 (경계 구가 정상 · 그려도 안 보임)
const blank = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); g.computeBoundingSphere(); return g; };

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
// [x, y, z, ry, s?] → 행렬
export const placeMatrix = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromAxisAngle(_y, ry), Array.isArray(s) ? _s.set(s[0], s[1], s[2]) : _s.set(s, s, s));   // s: 배율 또는 [sx, sy, sz]

// 모델 name 을 matrices 자리에 인스턴스로: 재질마다 InstancedMesh 하나 (지금 바로 만들어 parent 에 붙이고, GLB 가 오면 모양을 채운다)
//   o.colors: { 재질 이름: 색 } (같은 원본 텍스처에 색만 다른 재질) · o.cast: 그림자 · o.onReady(ok): 모양이 들어온 뒤 (예전 메시 치우기)
export function out08Instances(parent, name, matrices, o = {}) {
  const g = new THREE.Group(); g.name = 'out08:' + name; g.userData.out08 = name; Object.assign(g.userData, o.userData || {});
  const ims = (OUT08_PARTS[name] || []).map(mn => {
    const im = new THREE.InstancedMesh(blank(), out08Mat(mn, o.colors && o.colors[mn] != null ? o.colors[mn] : null), matrices.length);
    matrices.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.name = `out08_${name}_${mn}`; im.userData.out08Part = mn; im.castShadow = !!o.cast && mn !== 'lens'; im.receiveShadow = true; g.add(im); return im; });
  parent.add(g);
  g.userData.ready = loadOut08().then(gltf => {
    const parts = gltf && partsOf(gltf, name); if (!parts) { o.onReady && o.onReady(false); return false; }
    ims.forEach(im => { const geo = parts[im.userData.out08Part]; if (!geo) return; im.geometry.dispose(); im.geometry = geo; im.computeBoundingSphere(); });
    o.onReady && o.onReady(true); return true; });
  return g;
}
// 한 개짜리 (움직이는 문짝 등): 재질마다 Mesh 하나 · 모양이 오면 채운다
export function out08Mesh(parent, name, o = {}) {
  const g = new THREE.Group(); g.name = 'out08:' + name;
  const ms = (OUT08_PARTS[name] || []).map(mn => { const m = new THREE.Mesh(blank(), out08Mat(mn, o.colors && o.colors[mn] != null ? o.colors[mn] : null)); m.userData.out08Part = mn; m.castShadow = !!o.cast; m.receiveShadow = true; g.add(m); return m; });
  parent.add(g);
  g.userData.ready = loadOut08().then(gltf => { const parts = gltf && partsOf(gltf, name); if (!parts) { o.onReady && o.onReady(false); return false; }
    ms.forEach(m => { const geo = parts[m.userData.out08Part]; if (geo) { m.geometry.dispose(); m.geometry = geo; } }); o.onReady && o.onReady(true); return true; });
  return g;
}
// 기존 InstancedMesh(같은 자리 · 같은 회전으로 놓인 단순 부품들)를 모델로 바꾼다: src 의 인스턴스 행렬을 그대로 쓰고, 모양이 오면 old 부품들을 치운다
export function swapInstanced(root, name, srcName, oldNames, o = {}) {
  const src = root.getObjectByName(srcName); if (!src || !src.isInstancedMesh || !src.count) return null;
  const mats = []; const m4 = new THREE.Matrix4(); for (let i = 0; i < src.count; i++) { src.getMatrixAt(i, m4); mats.push(m4.clone()); }
  return out08Instances(root, name, mats, { ...o, onReady: ok => { if (ok) oldNames.forEach(n => { const old = root.getObjectByName(n); if (old) { old.parent.remove(old); old.dispose && old.dispose(); } }); o.onReady && o.onReady(ok); } });
}

// 상자 여러 개 → 텍스처 재질 메시 하나: UV 는 1m = 1 상자 투영 (grain: 긴 축을 V 로 = 나뭇결이 부재를 따라 흐른다)
//   list: [w, h, d, x, y, z, ry?]
export function texBoxes(list, mat, { grain = false, name = 'out08-boxes' } = {}) {
  const gs = list.map(([w, h, d, x, y, z, ry = 0], bi) => {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, dims = [w, h, d], L = dims.indexOf(Math.max(w, h, d)), off = (bi * .37) % 1;
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)], nn = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], ax = nn.indexOf(Math.max(...nn));
      let [ua, va] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1];
      if (grain && (ua === L || va === L) && va !== L) [ua, va] = [va, ua];
      uv.setXY(i, c[ua] + off + x * .13, c[va] + off * 1.7 + z * .11);
    }
    if (ry) g.rotateY(ry); g.translate(x, y, z); return g;
  });
  const m = new THREE.Mesh(mergeGeometries(gs), mat); m.name = name; m.castShadow = false; m.receiveShadow = true; return m;
}

// 농구 골대 아크릴 백보드 (sf_basketball_hoop 의 판 재질): 흰 바탕은 비치고(알파 .28) 칠한 선 · 사각형은 불투명 · 매끈한 반사
//   셰이더 고리 대신 판 텍스처에서 알파를 구운 캔버스 (WebGL · WebGPU 둘 다 같은 결과)
export function acrylicBoard(src) {
  const m = src.clone(); m.name = 'out08-acrylic-board'; m.transparent = true; m.depthWrite = false; m.roughness = .08; m.metalness = .05; m.side = THREE.DoubleSide;
  const t0 = src.map, im = t0 && t0.image;
  if (!im || typeof document === 'undefined') { m.opacity = .45; return m; }
  const W = Math.min(1024, im.width || 512), H = Math.min(1024, im.height || 512), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 765, k = Math.min(1, Math.max(0, (l - .55) / .3)), w = k * k * (3 - 2 * k);
    a[i] *= 1 - .14 * w; a[i + 1] *= 1 - .06 * w; a[i + 3] = 255 * (1 - .72 * w); }   // 흰 바탕 → 옅은 청록 투명 · 선 그대로
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = t0.flipY; t.colorSpace = t0.colorSpace; t.wrapS = t0.wrapS; t.wrapT = t0.wrapT; t.channel = t0.channel; t.offset.copy(t0.offset); t.repeat.copy(t0.repeat); t.anisotropy = 4;
  m.map = t; return m;
}
