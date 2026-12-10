// 이미지 디코드를 메인 스레드 밖으로 (성능 2차 · 로딩): TextureLoader → ImageLoader 가 받은 <img> 를 바로 텍스처에 넘기면
//   처음 GPU 로 올리는 순간(첫 렌더 · initTexture · 텍스처 예산 축소용 drawImage)에 메인 스레드에서 동기 디코드를 했다
//   (webp 634장 · jpg 161장 — 2K 한 장에 수십 ms, 최소 사양 CPU 에서는 그 몇 배). img.decode() 로 디코더 스레드에서 먼저 풀어 둔 뒤 넘긴다.
//   텍스처 객체 · flipY · 색공간 · 반환값은 그대로(HTMLImageElement) — 넘기는 시점만 늦어진다. ?perfbase · ?nodecode 면 예전처럼.
import * as THREE from './vendor/three.module.js';

export function installImageDecode(Loader = THREE.ImageLoader, { enabled = true } = {}) {
  if (!enabled || !Loader || Loader.prototype.__decodePatched) return false;
  const load0 = Loader.prototype.load;
  const stats = { n: 0, ms: 0, fail: 0 };
  Loader.prototype.load = function (url, onLoad, onProgress, onError) {
    if (!onLoad) return load0.call(this, url, onLoad, onProgress, onError);
    const wrapped = img => {
      if (!img || typeof img.decode !== 'function' || img.__decoded) { onLoad(img); return; }
      const t0 = performance.now();
      img.decode().then(() => { img.__decoded = true; stats.n++; stats.ms += performance.now() - t0; onLoad(img); }, () => { stats.fail++; onLoad(img); });
    };
    return load0.call(this, url, wrapped, onProgress, onError);
  };
  Loader.prototype.__decodePatched = true;
  if (typeof window !== 'undefined') window.__imgDecode = stats;
  return true;
}

if (typeof location !== 'undefined' && typeof document !== 'undefined') installImageDecode(THREE.ImageLoader, { enabled: !/[?&](perfbase|nodecode|nopass2)\b/.test(location.search) });
