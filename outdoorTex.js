// 바깥 캠퍼스 실사 텍스처 (4차 · CC0 원본을 Blender 에서 게임 UV 한 칸(미터)에 맞춰 이음매 없이 구움 — docs/TEXTURE_SOURCES.md)
//   재질만 바꾼다: 메시 · 위치 · 충돌은 그대로, 새 드로우콜 없음. 텍스처는 이름+종류+반복마다 한 번만 받는다.
//   TextureLoader 로 바로 만든 Texture 라 다른 모듈이 clone() 해도(운동장 · 옛 터 보도) 이미지가 오면 같이 올라간다.
import * as THREE from './vendor/three.module.js';

const TL = new THREE.TextureLoader(), CACHE = new Map();

// 한 칸 크기(m): 구울 때 맞춘 값 — UV 가 미터/칸 인 곳(flat · boxMesh)은 반복 1 그대로
export const OUT_TILE = { track: 4, masato: 2, lawn: 8, paver: 4, asph: 8, curb: 2, wallbrick: 4, bark: 1.2, ginkgo_leaf: 1.6, chainlink: .6 };

// 거칠기 맵은 굽고 보니 거의 한 값(표준편차 < 7/255)이라 받지 않고 평균값만 쓴다 (GPU 메모리 · 내려받기 절약)
export const OUT_ROUGH = { masato: .79, lawn: .95, paver: .89, asph: .87, curb: .54 };

export function outTex(name, kind = 'map', repeat = null, offset = null) {
  const key = name + '|' + kind + '|' + (repeat ? repeat.join(',') : '') + (offset ? '@' + offset.join(',') : ''); if (CACHE.has(key)) return CACHE.get(key);
  let t;
  if (repeat) {   // 반복만 다른 사본: 원본과 이미지(Source)를 나눠 GPU 에 한 번만 올린다 — 원본이 도착하면 사본도 갱신
    const base = outTex(name, kind); t = base.clone(); t.version = 0; t.repeat.set(repeat[0], repeat[1]); if (offset) t.offset.set(offset[0], offset[1]);   // clone() 이 needsUpdate 를 켜 이미지 오기 전 매 프레임 경고 → 0 으로
    if (base.image) t.needsUpdate = true; else (base.userData.copies ||= []).push(t);
  } else {
    t = TL.load(new URL(`./assets/tex/${name}_${kind}.webp`, import.meta.url).href, tx => (tx.userData.copies || []).forEach(c => { c.needsUpdate = true; }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kind === 'map') t.colorSpace = THREE.SRGBColorSpace;
  }
  CACHE.set(key, t); return t;
}

// 색 · 노멀 (+ 거칠기 맵을 넣은 세트만 'rough')
export function outMat(name, o = {}, kinds = ['map', 'normal']) {
  return new THREE.MeshStandardMaterial({
    map: outTex(name), normalMap: kinds.includes('normal') ? outTex(name, 'normal') : null, roughnessMap: kinds.includes('rough') ? outTex(name, 'rough') : null,
    roughness: OUT_ROUGH[name] ?? 1, metalness: 0, ...o,
  });
}

// 같은 세트를 여러 곳(연석 · 보도 · 차도)에서 쓸 때 재질 하나를 나눈다
const MATS = new Map();
export const sharedOutMat = (name, kinds) => MATS.get(name) || (MATS.set(name, outMat(name, {}, kinds)), MATS.get(name));

// 운동장 · 테니스장 철망 펜스: 펜스 판(BoxGeometry)의 UV 는 면마다 0~1 이라 늘어난다 → 월드 좌표(x+z, y)로 UV 를 만든다 (메시 · 기하는 그대로)
//   (WebGPU 엔진은 onBeforeCompile 을 안 쓰므로 면 UV 0~1 에 10 × 5 반복 — 보통 펜스 칸 6 × 3m 에 맞춤)
//   알파 블렌딩 + opacity > 1: 멀리서 밉맵 평균 알파(≈.08)가 사라지지 않고 회색 막으로 읽히게 (가까이선 1 로 잘린다)
export function chainlinkMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: outTex('chainlink', 'map', [10, 5]), color: 0xb8bcbc, roughness: .55, metalness: .45, transparent: true, opacity: 2.2, alphaTest: .02, side: THREE.DoubleSide, depthWrite: false, ...o });
  const tile = OUT_TILE.chainlink.toFixed(3);
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      { vec4 cwp = modelMatrix * vec4(position, 1.0); vMapUv = vec2(cwp.x + cwp.z, cwp.y) / ${tile}; }`);
  };
  m.customProgramCacheKey = () => 'chainlinkWorldUV' + tile;
  m.name = 'out-chainlink';
  return m;
}
