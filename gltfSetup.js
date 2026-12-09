// GLTFLoader 공통 설정 — game.js 가 가장 먼저 import 한다 (docs/TRAFFIC_2008.md)
// 1) 모든 GLTFLoader 에 MeshoptDecoder 를 꽂는다: assets 의 GLB · glTF 는 EXT_meshopt_compression(무손실 FILTER 모드 — 정점은
//    원래 float 그대로, 양자화 없음)으로 줄여 두었다. GLTFLoader 를 만드는 곳이 십여 군데(동적 import 포함)라 하나하나 고치는 대신
//    공용 클래스의 parse 에서 디코더가 비어 있으면 채운다 — vendor 모듈은 ?v 없이 한 벌만 뜨므로 모든 인스턴스에 적용된다.
// 2) 같은 모델 파일을 여러 로더가 거의 동시에 요청해 두 번 받던 것(측정: 약 7MB)을 막는다: THREE.Cache 를 assets/models 아래
//    파일에만 켜고(진행 중 요청도 공유), 2분 뒤 지워 메모리에 오래 남기지 않는다.
import { Cache } from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/addons/libs/meshopt_decoder.module.js';

// CPU 분산: meshopt 정점 · 인덱스 풀기를 워커 2개에서 (decodeGltfBufferAsync — 결과는 같은 바이트). 워커를 못 만들면 예전처럼 메인 스레드
try { if (typeof Worker !== 'undefined' && typeof window !== 'undefined' && MeshoptDecoder.useWorkers) MeshoptDecoder.useWorkers(Math.max(1, Math.min(2, ((navigator.hardwareConcurrency || 4) >> 1) - 1))); } catch (e) { /* ignore */ }
if (!GLTFLoader.prototype.__meshoptPatched) {
  const parse = GLTFLoader.prototype.parse;
  GLTFLoader.prototype.parse = function (...a) { if (!this.meshoptDecoder) this.meshoptDecoder = MeshoptDecoder; return parse.apply(this, a); };
  GLTFLoader.prototype.__meshoptPatched = true;
}

export const MODEL_CACHE_MS = 120000;
export const sharedModelKey = key => /^(file|image-bitmap):(.*\/)?assets\/models\//.test(String(key));
// 'assets/models/x' (문서 기준 상대) 와 new URL(.., import.meta.url) 로 만든 절대 주소가 같은 파일이므로 키를 절대 주소로 맞춘다
const normKey = key => { const m = /^(file|image-bitmap):(.*)$/.exec(key); if (!m || typeof document === 'undefined') return key; try { return m[1] + ':' + new URL(m[2], document.baseURI).href; } catch (e) { return key; } };
if (!Cache.__modelShare) {
  const add = Cache.add, get = Cache.get, remove = Cache.remove;
  Cache.add = function (key, file) {
    if (!sharedModelKey(key)) return;
    const k = normKey(key); add.call(this, k, file);
    setTimeout(() => { if (this.files[k] === file) remove.call(this, k); }, MODEL_CACHE_MS);
  };
  Cache.get = function (key) { return sharedModelKey(key) ? get.call(this, normKey(key)) : undefined; };
  Cache.remove = function (key) { return remove.call(this, sharedModelKey(key) ? normKey(key) : key); };
  Cache.enabled = true; Cache.__modelShare = true;
}
export { MeshoptDecoder };
