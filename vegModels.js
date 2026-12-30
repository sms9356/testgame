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
import { boxUV } from './decorKit.js?v=576';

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
  }   // 관목 속 · 화분 · 흙: Blender 절차적 굽기(이음매 없는 512px 타일 · veg_<이름>_map / _normal) — 색은 예전 단색 밝기에 맞춘 배수
  else if (name === 'core') m = new THREE.MeshStandardMaterial({ map: vegTex('core'), normalMap: vegTex('core', 'normal'), color: 0xa8a8a8, vertexColors: true, roughness: 1 });
  else if (name === 'pot') m = new THREE.MeshStandardMaterial({ map: vegTex('pot'), normalMap: vegTex('pot', 'normal'), color: 0xe0e0e0, vertexColors: true, roughness: .82 });
  else if (name === 'soil') m = new THREE.MeshStandardMaterial({ map: vegTex('soil'), normalMap: vegTex('soil', 'normal'), color: 0xadadad, vertexColors: true, roughness: 1 });
  else if (name === 'stem') m = new THREE.MeshStandardMaterial({ map: vegTex('bark_zelkova'), normalMap: vegTex('bark_zelkova', 'normal'), color: 0xb8a890, vertexColors: true, roughness: .9 });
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
  if (out.core) boxUV(out.core, 2.5); if (out.soil) boxUV(out.soil, 6);   // 관목 속 UV 는 한 점에 몰려 있고 흙은 반원 — 상자 투영으로 새로 편다
  PARTS.set(name, out); return out;
}
const blank = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); g.computeBoundingSphere(); return g; };

// ── 공용 그리기 풀: 모든 배치(캠퍼스 · 동네 · 광장 · 화단 · 운동장 · 호수)가 모델 × LOD × 재질마다 InstancedMesh 하나를 같이 쓴다 ──
//   배치(VegSet)는 자리 · 색 원본과 기준 그룹(g: 부모 아래 빈 그룹 — 재배치 · 청크 숨김을 그대로 받는다)만 갖고,
//   틱마다(약 8 프레임 · 카메라 2m 이동 · 원본 · 기준 그룹 행렬 · 보임이 바뀔 때만) 전부 모아 월드 행렬로 풀에 다시 채운다.
//   → 드로콜 = 지금 보이는 (모델 × LOD × 재질) 수, 최대 28 (배치 수와 무관)
const SETS = new Set(); let hooked = null, fr = 0; if (typeof window !== 'undefined') window.__veg = SETS;
export const VEG_POOL = new THREE.Group(); VEG_POOL.name = 'veg09:pool';
Object.assign(VEG_POOL.userData, { veg09: 'pool', relaid: true, facNew: true, facKeep: true, rbKeep: true, dynamic: true, noCull: true });
const POOL = {}; let GEO = null, poolDirty = true; const lastCam = new THREE.Vector3(1e9, 0, 0);
export function installVegTick(scene) {
  if (hooked === scene) return; hooked = scene; scene.add(VEG_POOL);
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, cam, ...rest) {
    if (prev) prev.call(this, r, s, cam, ...rest);
    const main = typeof window !== 'undefined' && window.__g && window.__g.camera; if (main ? cam !== main : !cam.isPerspectiveCamera) return;
    if (fr++ % 8) return;
    vegUpdate(cam);
  };
}
loadVeg().then(gltf => { if (!gltf) return; GEO = {}; for (const k in VEG_PARTS) for (const l of [0, 1]) { const p = partsOf(gltf, `${k}_l${l}`); if (p) GEO[`${k}_l${l}`] = p; }
  for (const id in POOL) POOL[id].forEach(im => { const ge = GEO[id] && GEO[id][im.userData.vegPart]; if (ge) { im.geometry.dispose(); im.geometry = ge; } }); poolDirty = true; });

// 풀 InstancedMesh (모델 × LOD 의 재질 부품들) — 용량은 모든 배치의 그 모델 개체 수 합 (모자랄 때만 새로)
//   잎 재질은 한 벌 (배치마다 다른 밝기는 개체 색에 곱한다) · 그림자: 화분만 (o.cast 배치) — 공용 나무 · 관목은 안 드리운다
function poolMeshes(k, lod, cap, cast) {
  const id = `${k}_l${lod}`; let ims = POOL[id];
  if (ims && ims[0].instanceMatrix.count >= cap) { ims.forEach(im => { im.castShadow = cast && im.userData.vegPart !== 'leaf'; }); return ims; }
  if (ims) ims.forEach(im => { VEG_POOL.remove(im); im.dispose(); });
  ims = POOL[id] = VEG_PARTS[k].map(part => {
    const leaf = part === 'leaf', ge = GEO && GEO[id] && GEO[id][part];
    const im = new THREE.InstancedMesh(ge || blank(), vegMat(part, leaf ? { glow: 0x0d0904 } : {}), Math.max(1, cap));
    if (leaf) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 3).fill(1), 3);
    im.name = `veg09_${id}_${part}`; im.userData.vegModel = id; im.userData.vegPart = part; im.frustumCulled = true; im.castShadow = cast && !leaf; im.receiveShadow = true; im.count = 0; im.visible = false;
    VEG_POOL.add(im); return im; });
  return ims;
}
// 기준 그룹이 지금 그려지는가 (부모 사슬이 모두 보이고 장면(또는 틱이 없을 때는 아무 뿌리)에 붙어 있다)
function shown(g) { let a = g; for (; a; a = a.parent) { if (!a.visible) return false; if (!a.parent) return !hooked || a === hooked; } return false; }
const _c = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Matrix4(), _m = new THREE.Matrix4();
// 성능 6차: 건물 안이면 나무를 그리는 거리 상한 (interiorCull — 공개 반경 · 4m 단위). 바깥이면 Infinity
let FAR_CAP = null, lastCap = Infinity;
export function setVegFarCap(fn) { FAR_CAP = fn || null; poolDirty = true; }
// v573: 옛 관목(shrub_box · shrub_azalea) 자리는 새 회양목 · 철쭉 모형(plantModels.js)이 그린다 — 자리 · 재배치 · 숨김은 여기서 그대로 따라가고 그리기만 넘긴다
let SHRUB = null, shrubSig = '';
export function setShrubSink(fn) { SHRUB = fn || null; poolDirty = true; }
export function vegUpdate(cam) {
  let dirty = poolDirty; const cap = FAR_CAP ? FAR_CAP() : Infinity; if (cap !== lastCap) { lastCap = cap; dirty = true; }
  for (const s of SETS) { if (s.sync) s.sync(); const on = shown(s.g); if (on !== s.on) { s.on = on; dirty = true; }
    if (on && !s.gm.equals(s.g.matrixWorld)) { s.gm.copy(s.g.matrixWorld); dirty = true; } if (s.dirty) { s.dirty = false; dirty = true; } }
  _v.setFromMatrixPosition(cam.matrixWorld);
  if (!dirty && _v.distanceToSquared(lastCam) < 4) return;
  lastCam.copy(_v); poolDirty = false;
  const by = {}, total = {}, cast = {}, shrubs = [];
  for (const s of SETS) {
    for (const k in s.total) total[k] = (total[k] || 0) + s.total[k];
    if (s.o.cast && s.total.potted) cast.potted = true;   // 그림자는 화분만 (공용 관목 · 나무 메시는 모든 배치 몫이라 그림자 패스를 늘린다)
    if (!s.on) continue;
    const o = s.o, far = Math.min(cap, typeof o.far === 'function' ? o.far() : (o.far ?? LOD_FAR)), near = o.lod === false ? far : (o.near ?? LOD_NEAR), far2 = far * far, near2 = near * near, gain = o.leafGain ?? 1;
    for (const e of s.entries) {
      const a = e.m.elements; if (a[0] === 0 && a[5] === 0 && a[10] === 0) continue; if (a[13] < -100) continue;
      const w = _w.multiplyMatrices(s.gm, e.m).elements, dx = w[12] - _v.x, dz = w[14] - _v.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue;
      if (SHRUB && (e.k === 'shrub_box' || e.k === 'shrub_azalea')) { shrubs.push([e.k, w.slice()]); continue; }
      (by[`${e.k}|${d2 < near2 ? 0 : 1}`] ||= []).push([w.slice(), e.c || o.color || null, gain]);
    }
  }
  if (SHRUB) { const sig = shrubs.length + ':' + shrubs.reduce((a, [, w]) => a + w[12] * 1.7 + w[13] + w[14] * 2.3 + w[0], 0).toFixed(2); if (sig !== shrubSig) { shrubSig = sig; SHRUB(shrubs); } }
  const seen = new Set();
  for (const key in by) {
    const [k, l] = key.split('|'), list = by[key], ims = poolMeshes(k, +l, Math.max(list.length, total[k] || 0), !!cast[k]); seen.add(`${k}_l${l}`);
    ims.forEach(im => { const ma = im.instanceMatrix.array, ca = im.instanceColor && im.instanceColor.array;
      list.forEach(([w, c, gain], i) => { ma.set(w, i * 16); if (ca) { const cc = c || _c.setRGB(1, 1, 1); ca[i * 3] = cc.r * gain; ca[i * 3 + 1] = cc.g * gain; ca[i * 3 + 2] = cc.b * gain; } });
      im.count = list.length; im.visible = true; im.instanceMatrix.needsUpdate = true; if (ca) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); });   // 지금 그리는 개체만 감싸는 경계구 → 시야 밖이면 통째로 빠진다
  }
  for (const id in POOL) if (!seen.has(id)) POOL[id].forEach(im => { im.count = 0; im.visible = false; });
}

// 배치 하나: entries = [{ k: 모델, m: Matrix4(부모 기준), c: Color|null }] — 그리기는 공용 풀이 한다
//   o.far: 숫자 또는 () => 숫자 · o.near · o.lod(false = LOD0 만) · o.cast(화분 · 관목 그림자) · o.leafGain(잎 밝기 배율 → 개체 색) · o.color(개체 색이 없을 때 잎 색) · o.onReady(ok)
export class VegSet {
  constructor(parent, name, o = {}) {
    this.o = o; this.name = name; this.entries = []; this.total = {}; this.dirty = true; this.on = false; this.gm = new THREE.Matrix4();
    const g = this.g = new THREE.Group(); g.name = 'veg09:' + name;
    // 기준 그룹: 재배치 · 시설 정리 · 담장 밖 숨김이 다시 옮기지 않게 (원본 쪽에서 이미 옮겨진다)
    //   dynamic: 정적 배칭(bakeStatic)이 빈 그룹으로 치우지 않게 · noCull: 성능 안정기의 안개 컬링 대상 아님 (거리 컬링은 풀이 한다)
    Object.assign(g.userData, { veg09: name, relaid: true, facNew: true, facKeep: true, rbKeep: true, dynamic: true, noCull: true });
    parent.add(g); SETS.add(this);
    this.ready = loadVeg().then(gltf => { const ok = !!gltf; this.dirty = true; o.onReady && o.onReady(ok); return ok; });
  }
  get ims() { return POOL; }   // 풀 (모든 배치 공용) — 진단 · 테스트용
  setEntries(list) { this.entries = list; this.dirty = true; const t = this.total = {}; for (const e of list) t[e.k] = (t[e.k] || 0) + 1; return this; }
  update(cam) { this.g.updateWorldMatrix(true, false); vegUpdate(cam); }
  dispose() { SETS.delete(this); poolDirty = true; if (this.g.parent) this.g.parent.remove(this.g); }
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
      const m = new THREE.Matrix4(); src.getMatrixAt(i, m); const c = src.instanceColor ? new THREE.Color() : null; if (c) src.getColorAt(i, c);   // 개체 색 없음 → 배치 색(o.color)
      const k = o.species ? o.species(i, c) : speciesOfColor(c || _c.setRGB(1, 1, 1)), s = S[k] ?? 1; if (s !== 1) m.multiply(_m.makeScale(s, s, s));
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
