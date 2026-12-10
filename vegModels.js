// 나무 · 관목 · 화분 실물 모델 (veg09): Blender headless 로 지은 GLB 한 벌(assets/models/veg09/veg09.glb — 모양 · UV · 정점 AO · 바깥 법선 · 재질 이름만)
//   은행(가을 노랑) · 느티 · 벚 = 줄기 + 가지 원통 메시 + 알파 잎 뭉치 카드(양면 = 뒤집은 삼각형 한 벌, 법선은 수관 바깥) · LOD 2 단(가까이 약 2.4k / 멀리 약 550 삼각형)
//   관목 2(회양목 · 철쭉) · 화분(고무나무) 도 같은 GLB. 잎 = ambientCG LeafSet(CC0) 뭉치 아틀라스 1장, 수피 = Poly Haven(CC0) 종마다 1장.
//   ── 그리기: 모델 × LOD × 재질마다 InstancedMesh 하나. 몇 걸음마다 카메라 거리로 인스턴스를 LOD0 / LOD1 / 안 그림 으로 다시 나눈다 (행렬 복사뿐).
//      잎 InstancedMesh 만 instanceColor 를 갖는다 (가을 재채색 · 개체 색 그대로). 수피는 개체 색 없음.
//   ── 원본(행렬 · 색)은 바깥에서 받는다: 캠퍼스 나무는 예전 수관 InstancedMesh(숨김)를 그대로 원본으로 써서
//      재배치 · 담장 밖 숨김 · 가을 재채색(전역 난수열 소비 포함)이 예전과 똑같이 그 원본에 일어나고, 여기서는 따라 그리기만 한다.
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';

export const VEG_URL = 'assets/models/veg09/veg09.glb';
export const TREE_SPECIES = ['ginkgo', 'zelkova', 'cherry'];
// 모델별 재질 부품 (GLB 와 같은 순서 · 테스트가 GLB 와 맞춰 본다)
export const VEG_PARTS = {
  ginkgo: ['bark_ginkgo', 'leaf'], zelkova: ['bark_zelkova', 'leaf'], cherry: ['bark_cherry', 'leaf'],
  shrub_box: ['core', 'leaf'], shrub_azalea: ['core', 'leaf'], potted: ['pot', 'soil', 'stem', 'leaf'],
};
// 모델 높이 (m, 배율 1): 은행 7.0 · 느티 6.8 · 벚 4.8 · 회양목 1.0 · 철쭉 .9 · 화분 .95
export const VEG_H = { ginkgo: 7.0, zelkova: 6.8, cherry: 4.8, shrub_box: 1.04, shrub_azalea: .87, potted: .95 };
export const LOD_NEAR = 42, LOD_FAR = 300;   // m: LOD0 / LOD1 경계 · 이보다 멀면 안 그림
export const LEAF_GAIN = 2.4;                // 잎 아틀라스(평균 밝기 .6 sRGB) × AO → 예전 단색 수관 밝기에 맞춤

const TL = typeof document !== 'undefined' ? new THREE.TextureLoader() : null, TEX = new Map();
export function vegTex(name, kind = 'map') {
  const key = name + kind; if (TEX.has(key)) return TEX.get(key);
  const t = TL ? TL.load(new URL(`./assets/tex/veg_${name}_${kind}.webp`, import.meta.url).href) : new THREE.Texture();
  t.wrapS = t.wrapT = name === 'leaf' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4;
  if (kind === 'map') t.colorSpace = THREE.SRGBColorSpace;
  TEX.set(key, t); return t;
}

const MATS = new Map();
// name: 재질 이름 · o.leafColor: 잎 기본 색(개체 색이 없을 때) · o.glow: 스스로 내는 약한 빛(동네 가로수 — 예전 나트륨 바탕 빛 대신)
export function vegMat(name, o = {}) {
  const key = name + '|' + (o.leafColor ?? '') + '|' + (o.glow ?? '') + '|' + (o.gain ?? '');
  if (MATS.has(key)) return MATS.get(key);
  let m;
  if (name === 'leaf') {
    m = new THREE.MeshStandardMaterial({ map: vegTex('leaf'), alphaTest: .42, vertexColors: true, roughness: .86, metalness: 0 });
    m.color.setScalar(LEAF_GAIN * (o.gain ?? 1)); if (o.leafColor != null) m.color.multiply(new THREE.Color(o.leafColor));
  } else if (name.startsWith('bark_')) {
    const sp = name.slice(5); m = new THREE.MeshStandardMaterial({ map: vegTex('bark_' + sp), normalMap: vegTex('bark_' + sp, 'normal'), vertexColors: true, roughness: .94, metalness: 0 });
  } else if (name === 'core') m = new THREE.MeshStandardMaterial({ color: 0x2a3a1e, vertexColors: true, roughness: 1 });
  else if (name === 'pot') m = new THREE.MeshStandardMaterial({ color: 0x9a5434, vertexColors: true, roughness: .82 });
  else if (name === 'soil') m = new THREE.MeshStandardMaterial({ color: 0x2c2118, vertexColors: true, roughness: 1 });
  else if (name === 'stem') m = new THREE.MeshStandardMaterial({ color: 0x5a4630, vertexColors: true, roughness: .9 });
  else m = new THREE.MeshStandardMaterial({ color: 0x808080 });
  if (o.glow != null) { m.emissive.set(o.glow); m.emissiveIntensity = 1; }
  m.name = 'veg09-' + name; m.userData.veg09 = name;
  MATS.set(key, m); return m;
}

let loading = null; const PARTS = new Map();
export function loadVeg() {
  if (loading) return loading;
  loading = new Promise(res => {
    if (typeof document === 'undefined') { res(null); return; }
    new GLTFLoader().load(new URL('./' + VEG_URL, import.meta.url).href, g => res(g), undefined, e => { console.warn('[veg09]', e && e.message); res(null); });
  });
  return loading;
}
// 노드 → { 재질 이름: 지오메트리 } (glTF UV(위 = 0) → 게임 텍스처(아래 = 0))
function partsOf(gltf, name) {
  if (PARTS.has(name)) return PARTS.get(name);
  const node = gltf.scene.getObjectByName(name); if (!node) return null;
  gltf.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), M = new THREE.Matrix4(), by = {};
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    const uv = g.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    (by[o.material.name] ||= []).push(g); });
  const out = {}; for (const k in by) { out[k] = by[k].length > 1 ? mergeGeometries(by[k]) : by[k][0]; out[k].computeBoundingSphere(); }
  PARTS.set(name, out); return out;
}
const blank = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); g.computeBoundingSphere(); return g; };

// ── LOD 틱: 장면 onBeforeRender 에 한 번만 걸고, 만든 VegSet 을 모두 돈다 (본 카메라만 · 약 8 프레임마다) ──
const SETS = new Set(); let hooked = null, fr = 0; if (typeof window !== 'undefined') window.__veg = SETS;
export function installVegTick(scene) {
  if (hooked === scene) return; hooked = scene;
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, cam, ...rest) {
    if (prev) prev.call(this, r, s, cam, ...rest);
    const main = typeof window !== 'undefined' && window.__g && window.__g.camera; if (main ? cam !== main : !cam.isPerspectiveCamera) return;
    if (fr++ % 8) return;
    for (const v of SETS) v.update(cam);
  };
}

const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _inv = new THREE.Matrix4();
// 인스턴스 묶음: entries = [{ k: 모델, m: Matrix4(부모 기준), c: Color|null }] — 모델 · LOD · 재질마다 InstancedMesh
//   o.far: 숫자 또는 () => 숫자 · o.near · o.lod(false = LOD0 만) · o.cast · o.leafColor · o.leafGain · o.glow · o.glowBark · o.onReady(ok)
export class VegSet {
  constructor(parent, name, o = {}) {
    this.o = o; this.name = name; this.entries = []; this.total = {}; this.ims = {}; this.dirty = true; this.last = new THREE.Vector3(1e9, 0, 0); this.geo = null;
    const g = this.g = new THREE.Group(); g.name = 'veg09:' + name;
    // 재배치 · 시설 정리 · 담장 밖 숨김이 이 묶음을 다시 옮기지 않게 (원본 쪽에서 이미 옮겨진다)
    //   dynamic: 정적 배칭(bakeStatic)이 지을 때 비어 있는 이 그룹을 '빈 그룹'으로 치우지 않게 (인스턴스는 첫 프레임에 채운다)
    //   noCull: 성능 안정기의 안개 컬링이 처음 잰 경계구(빈 · 일부 인스턴스)로 묶음을 숨기지 않게 — 거리 컬링은 여기서 직접 한다
    Object.assign(g.userData, { veg09: name, relaid: true, facNew: true, facKeep: true, rbKeep: true, dynamic: true, noCull: true });
    parent.add(g); SETS.add(this);
    this.ready = loadVeg().then(gltf => {
      if (!gltf) { o.onReady && o.onReady(false); return false; }
      this.geo = {}; for (const k in VEG_PARTS) for (const l of [0, 1]) { const p = partsOf(gltf, `${k}_l${l}`); if (p) this.geo[`${k}_l${l}`] = p; }
      for (const id in this.ims) this.ims[id].forEach(im => { const ge = this.geo[im.userData.vegModel] && this.geo[im.userData.vegModel][im.userData.vegPart]; if (ge) { im.geometry.dispose(); im.geometry = ge; } });
      this.dirty = true; o.onReady && o.onReady(true); return true; });
  }
  // 같은 모델 × LOD 의 재질 부품 InstancedMesh 들 — 용량은 처음부터 그 모델 개체 수 전부 (LOD 가 바뀔 때마다 새로 만들지 않게)
  _meshes(k, lod, need) {
    const id = `${k}_l${lod}`; let ims = this.ims[id];
    if (ims && ims[0].instanceMatrix.count >= need) return ims;
    const cap = Math.max(need, this.total[k] || 0);
    if (ims) ims.forEach(im => { this.g.remove(im); im.dispose(); });
    ims = this.ims[id] = VEG_PARTS[k].map(part => {
      const leaf = part === 'leaf', ge = this.geo && this.geo[id] && this.geo[id][part];
      const im = new THREE.InstancedMesh(ge || blank(), vegMat(part, leaf ? { leafColor: this.o.leafColor, glow: this.o.glow, gain: this.o.leafGain } : { glow: this.o.glowBark }), Math.max(1, cap));
      if (leaf && this.o.colors !== false) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3).fill(1), 3);
      im.name = `veg09_${id}_${part}`; im.userData.vegModel = id; im.userData.vegPart = part; im.frustumCulled = true; im.castShadow = !!this.o.cast && !leaf; im.receiveShadow = true; im.count = 0; im.visible = false;
      this.g.add(im); return im; });
    return ims;
  }
  setEntries(list) { this.entries = list; this.dirty = true; const t = this.total = {}; for (const e of list) t[e.k] = (t[e.k] || 0) + 1; return this; }
  update(cam) {
    if (this.sync) this.sync();
    if (!this.g.parent) return;
    _inv.copy(this.g.matrixWorld).invert(); _v.copy(cam.position).applyMatrix4(_inv);
    if (!this.dirty && _v.distanceToSquared(this.last) < 4) return;
    this.last.copy(_v); this.dirty = false;
    const far = typeof this.o.far === 'function' ? this.o.far() : (this.o.far ?? LOD_FAR), near = this.o.lod === false ? far : (this.o.near ?? LOD_NEAR), far2 = far * far, near2 = near * near;
    const by = {};
    for (const e of this.entries) {
      const a = e.m.elements; if (a[0] === 0 && a[5] === 0 && a[10] === 0) continue; if (a[13] < -100) continue;
      const dx = a[12] - _v.x, dz = a[14] - _v.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue;
      const lod = d2 < near2 ? 0 : 1; (by[`${e.k}|${lod}`] ||= []).push(e);
    }
    const seen = new Set();
    for (const key in by) {
      const [k, l] = key.split('|'), list = by[key], ims = this._meshes(k, +l, list.length); seen.add(`${k}_l${l}`);
      ims.forEach(im => { const ma = im.instanceMatrix.array, ca = im.instanceColor && im.instanceColor.array;
        list.forEach((e, i) => { ma.set(e.m.elements, i * 16); if (ca) { const c = e.c || _c.setRGB(1, 1, 1); ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; } });
        im.count = list.length; im.visible = true; im.instanceMatrix.needsUpdate = true; if (ca) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere(); });   // 지금 그리는 개체만 감싸는 경계구 → 시야 밖 묶음 · 그림자 패스에서 통째로 빠진다
    }
    for (const id in this.ims) if (!seen.has(id)) this.ims[id].forEach(im => { im.count = 0; im.visible = false; });
  }
  dispose() { SETS.delete(this); if (this.g.parent) this.g.parent.remove(this.g); for (const id in this.ims) this.ims[id].forEach(im => im.dispose()); }
}

// 캠퍼스 나무: 예전 수관 InstancedMesh(src, 숨김)를 원본으로 — 행렬 · 색이 바뀌면(재배치 · 담장 밖 숨김 · 가을 재채색) 따라 그린다.
//   종: 색으로 고른다 — 분홍 · 붉은 단풍(H < .08 또는 > .8) = 벚, 밝은 노랑(L ≥ .16) = 은행, 나머지(마른 올리브 · 짙은 초록) = 느티.
//   배율: 예전 수관 높이(약 6.7m) 기준 — 은행 · 느티는 모델 높이 그대로, 벚은 낮고 넓게.
export function speciesOfColor(c) { const h = {}; c.getHSL(h); return h.h > .8 || h.h < .08 ? 'cherry' : h.l >= .16 ? 'ginkgo' : 'zelkova'; }
export function vegFromInstanced(parent, src, name, o = {}) {
  const set = new VegSet(parent, name, { ...o, onReady: ok => { if (!src.userData.vegSrc) src.visible = !ok; if (o.hideWith) o.hideWith.forEach(m => { m.visible = !ok; }); o.onReady && o.onReady(ok); } });
  let mv = -1, cv = -1; const S = o.scale || { ginkgo: .96, zelkova: .98, cherry: 1.0 };
  set.sync = () => {
    const iv = src.instanceMatrix.version, icv = src.instanceColor ? src.instanceColor.version : 0; if (iv === mv && icv === cv) return; mv = iv; cv = icv;
    const list = []; for (let i = 0; i < src.count; i++) {
      const m = new THREE.Matrix4(); src.getMatrixAt(i, m); const c = new THREE.Color(1, 1, 1); if (src.instanceColor) src.getColorAt(i, c);
      const k = o.species ? o.species(i, c) : speciesOfColor(c), s = S[k] ?? 1; if (s !== 1) m.multiply(_m.makeScale(s, s, s));
      list.push({ k, m, c }); }
    set.setEntries(list);
  };
  return set;
}

// 고정 자리 식물(화단 · 화분 · 광장): 보이지 않는 원본 InstancedMesh(빈 삼각형 · 숨김)에 행렬 · 색을 담아 예전 덩어리 메시 자리에 둔다
//   → 캠퍼스 재배치(구역 이동 · 철거)와 담장 밖 숨김이 예전 메시처럼 이 원본을 옮기고, 모델은 따라 그린다. entries: [{ k, m, c }]
export function vegCarrier(parent, name, entries, o = {}) {
  const n = entries.length, src = new THREE.InstancedMesh(blank(), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(1, n));
  src.name = 'veg09src_' + name; src.visible = false; src.frustumCulled = false; src.userData.vegSrc = true;
  const white = new THREE.Color(1, 1, 1); entries.forEach((e, i) => { src.setMatrixAt(i, e.m); src.setColorAt(i, e.c || white); });
  src.count = n; src.instanceMatrix.needsUpdate = true; if (src.instanceColor) src.instanceColor.needsUpdate = true; src.computeBoundingSphere(); src.computeBoundingBox();
  parent.add(src); const keys = entries.map(e => e.k);
  return vegFromInstanced(parent, src, name, { ...o, species: i => keys[i], scale: {} });
}
