// 실사 소품 모델(Poly Haven CC0, assets/models/<name>/<name>.gltf · sf_ 팩은 assets/models/sf/<name>.glb)을 이름별 InstancedMesh 로 배치한다
//   list: [{ name, x, y, z, ry, s | v: [sx, sy, sz] }]  — 같은 모델 수백 개(책상 · 의자)도 드로콜 몇 개로 끝난다
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { retexSchoolModel } from './modelRetex.js?v=563';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

const loader = new GLTFLoader();
const cache = {};
const url = name => name.startsWith('sf_') ? `../assets/models/sf/${name}.glb` : name.includes('/') ? `../assets/models/${name}.glb` : `../assets/models/${name}/${name}.gltf`;   // 'h133/CLS-014' 처럼 폴더/이름 이면 .glb
const load = name => cache[name] || (cache[name] = new Promise((res, rej) => loader.load(new URL(url(name), import.meta.url).href, g => { retexSchoolModel(name, g.scene); res(g.scene); }, undefined, rej)));
// 같은 모델 수십 개가 똑같은 색이면 복제품처럼 보인다 → 위치로 정한 아주 작은 명도 · 색 차이 (instanceColor 하나, 비용 거의 없음)
const VARY = { SchoolDesk_01: .07, SchoolChair_01: .08, metal_trash_can: .06 };
const _c = new THREE.Color();
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

// 모델 부품을 재질별로 한 지오메트리로 (부품 위치는 미리 구워 넣는다) — 부품마다 InstancedMesh 하나 = 드로콜 하나라,
//   같은 재질 부품이 여럿인 모델(h133 가구 2~9 부품 · 1 재질 등)은 복도 · 교실 10m 안 드로콜의 상당 부분이었다. 모델마다 한 번만 (캐시)
function partsOf(src) {
  if (src.userData._parts) return src.userData._parts;
  const by = new Map(); src.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material)) return; (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
  const sig = g => (g.index ? 'i' : 'n') + Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + g.attributes[k].array.constructor.name + g.attributes[k].normalized).join() + Object.keys(g.morphAttributes).length;
  const out = [];
  for (const [mat, list] of by) {
    const groups = new Map(); for (const o of list) { const k = sig(o.geometry); (groups.get(k) || groups.set(k, []).get(k)).push(o); }
    for (const l of groups.values()) {
      let geo = null;
      if (l.length > 1 && !Object.keys(l[0].geometry.morphAttributes).length) { const gs = l.map(o => { const g = o.geometry.clone(); g.clearGroups(); g.applyMatrix4(o.matrixWorld); return g; }); geo = mergeGeometries(gs, false); gs.forEach(g => g.dispose()); }
      if (geo) { geo.computeBoundingBox(); geo.computeBoundingSphere(); out.push({ geometry: geo, material: mat, matrixWorld: new THREE.Matrix4() }); }
      else l.forEach(o => out.push(o));
    }
  }
  return src.userData._parts = out;
}

// 모델 하나를 그룹으로 (지오메트리 · 재질은 공유) — 가까이 갔을 때 만드는 조사 사물(smartObjects)용
export const cloneModel = name => load(name).then(src => { src.updateMatrixWorld(true); const g = new THREE.Group(); for (const o of partsOf(src)) { const m = new THREE.Mesh(o.geometry, o.material); o.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = true; g.add(m); } return g; });

// 책상 위 작은 물건은 그림자를 따로 그리지 않는다 (책상 · 칸막이 그림자에 묻힌다 — 그림자 패스 삼각형 절약)
const NO_SHADOW = /^staff\/SM_STF_(PC|PHONE|CUP|CLIP|BOXES)$|^room\/SM_RM_(LCD|TV|AC|CURT|BINF|LOCKD)$|^decor\//;

// 아직 놓는 중인 가구 묶음 수 (window.__furn): 책상 위 물건의 높이를 재는 쪽(game.js settleFloating)이 가구가 다 놓일 때까지 기다린다
const tally = n => { if (typeof window !== 'undefined') window.__furn = (window.__furn || 0) + n; };

// floorH 를 주면 층별로 따로 InstancedMesh 를 만든다 (im.userData.rbFloor) — 지금 층만 그리기 위해
export function placeModels(parent, list, { shadows = true, floorH = 0 } = {}) {
  const byName = new Map(); for (const m of list) { const k = floorH ? m.name + '|' + Math.max(0, Math.floor((m.y + .3) / floorH)) : m.name; (byName.get(k) || byName.set(k, []).get(k)).push(m); }
  const jobs = [];
  for (const [key, items] of byName) { const name = items[0].name, fl = floorH ? +key.split('|')[1] : null; jobs.push(load(name).then(src => {
    src.updateMatrixWorld(true);
    const _m = new THREE.Matrix4(), _p = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    partsOf(src).forEach(o => {
      const im = new THREE.InstancedMesh(o.geometry, o.material, items.length), vary = VARY[name], tint = items.some(it => it.tint != null);   // tint: 같은 모델의 색 가짓수 (가방)
      items.forEach((it, i) => { q.setFromEuler(e.set(it.rx || 0, it.ry || 0, it.rz || 0)); _p.compose(v.set(it.x, it.y, it.z), q, it.v ? sc.set(it.v[0], it.v[1], it.v[2]) : sc.setScalar(it.s || 1)); _m.multiplyMatrices(_p, o.matrixWorld); im.setMatrixAt(i, _m);
        if (tint) im.setColorAt(i, _c.set(it.tint ?? 0xffffff)); else if (vary) { const a = hash(it.x, it.z), b = hash(it.z + 3.1, it.x - 7.7), l = 1 - vary + a * vary; _c.setRGB(l, l * (1 - (b - .5) * vary * .5), l * (1 - (b - .3) * vary)); im.setColorAt(i, _c); } });
      im.castShadow = shadows && !NO_SHADOW.test(name); im.receiveShadow = true; im.name = 'RBM_' + name; im.userData.rbFloor = fl; im.userData.far = Math.max(0, ...items.map(i => i.far || 0)); im.computeBoundingSphere(); parent.add(im); if (typeof window !== 'undefined' && window.__perfAdopt) window.__perfAdopt(im);   // 거리 컬링에 바로 등록 (perfStabilizer)
    });
  }).catch(e => console.warn('[rebuild model]', name, e && e.message))); }
  tally(1); return Promise.all(jobs).finally(() => tally(-1));
}
