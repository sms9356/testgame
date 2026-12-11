// 렌더링 엔진 선택: WebGPU (신규 · Three.js WebGPURenderer + TSL 노드 후처리) ↔ WebGL (기존 · 호환 모드)
//   기본은 자동: 브라우저가 WebGPU 를 지원하고 어댑터를 얻으면 WebGPU, 아니면 WebGL. ?webgl / ?webgpu 또는 설정(SET.engine)으로 강제.
//   WebGPU 렌더러에는 WebGL 전용 API(extensions · info.programs · capabilities · getContext · 동기 픽셀 읽기)가 없어서,
//   게임 코드가 그대로 돌도록 같은 이름의 호환 계층을 붙인다.
import * as THREE from './vendor/three.module.js';

export const ADAPTER_WAIT_MS = 1500;
export const ENGINE = { name: 'webgl', webgpu: false, W: null, TSL: null, reason: '' };

function want(pref) {
  const q = new URLSearchParams(location.search);
  if (q.has('webgl')) return 'webgl';
  if (q.has('webgpu')) return 'webgpu';
  try { if (localStorage.getItem('engineFallback') === 'webgl') return 'webgl'; } catch (e) {}   // 지난번 WebGPU 장치가 끊겨(화면이 새까매짐) 자동으로 WebGL 로 바꾼 상태
  if ((pref || 'auto') === 'auto' && preferWebGL(gpuName())) return 'webgl';   // 외장 GPU: 높음 품질 후처리(GTAO · MSAA · 블룸)가 다 있는 WebGL 경로 — GTX 1650 실측에서 WebGPU 경로보다 빨랐다
  return pref || 'auto';
}
// GPU 이름 (WEBGL_debug_renderer_info) — 작은 캔버스 하나로 한 번만 읽는다
let _gpuName = null;
export function gpuName() { if (_gpuName != null) return _gpuName; _gpuName = '';
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), e = gl && gl.getExtension('WEBGL_debug_renderer_info'); if (e) _gpuName = String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)); const lo = gl && gl.getExtension('WEBGL_lose_context'); if (lo) lo.loseContext(); } catch (e) {}
  return _gpuName; }
// 외장 GPU(NVIDIA · AMD Radeon · Intel Arc)인가: 소프트웨어 · 내장(UHD · Iris · Vega 내장)은 아니다
export function isDiscreteGPU(name) { const n = String(name || ''); if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return false; return /nvidia|geforce|quadro|rtx|gtx|radeon(?!.*(vega \d|graphics\b))|\barc\b/i.test(n) && !/intel\(r\) (uhd|hd|iris)/i.test(n); }
// 성능 4차: 보급형 외장 GPU (최소 사양 GTX 1650 Max-Q 급 이하) — 자동 품질을 '보통'으로 시작. 이름으로만 판단하고, 모르는 이름은 보급형으로 보지 않는다(강한 GPU 품질을 낮추지 않게)
export function isLowEndDiscrete(name) { const n = String(name || ''); if (!isDiscreteGPU(n)) return false;
  return /GTX\s*(7\d\d|9[0-6]\d|10[0-5]\d|16[0-5]0)|\bMX\s*\d{3}\b|\bGT\s*\d{3,4}\b|Quadro\s*(P|T|M|K)\d{3,4}\b|\bT(5|6|12)00\b|RX\s*(4[0-6]0|5[0-5]0|540|550|560|6400|6500)\b|Radeon\s*(RX\s*)?(5300M|5500M|6300M|6500M|R[5-7]\s)/i.test(n); }
export function preferWebGL(name) { return isDiscreteGPU(name); }

function shim(r) {
  if (!r.extensions) r.extensions = { has: () => false, get: () => null };
  if (!r.capabilities) r.capabilities = { isWebGL2: true, getMaxAnisotropy: () => (r.getMaxAnisotropy ? r.getMaxAnisotropy() : 16), maxTextures: 16, precision: 'highp' };
  if (r.info && !r.info.programs) r.info.programs = [];
  if (!r.getContext) r.getContext = () => null;
  if (!r.compile && r.compileAsync) r.compile = (s, c, t) => { r.compileAsync(s, c, t).catch(() => {}); };
  return r;
}

// WebGPU 어댑터 확인: 강제(?webgpu)가 아니면 ADAPTER_WAIT_MS 경주. 없음 · 무응답은 7일 동안 기억(다음 방문엔 바로 WebGL), 성공하면 기억을 지운다
export async function probeAdapter(gpu, mode, { store = (() => { try { return localStorage; } catch (e) { return null; } })(), wait = ADAPTER_WAIT_MS, now = Date.now } = {}) {
  let remembered = null; try { remembered = store && store.getItem('webgpuProbe'); } catch (e) {}
  if (mode === 'auto' && /^none:\d+$/.test(remembered || '') && now() - +remembered.slice(5) < 7 * 864e5) throw new Error('WebGPU 어댑터 없음 (지난 확인)');
  const req = gpu.requestAdapter({ powerPreference: 'high-performance' });
  let timer = 0; const adapter = mode === 'webgpu' ? await req : await Promise.race([req, new Promise(r => { timer = setTimeout(() => r('timeout'), wait); })]); clearTimeout(timer);
  if (!adapter || adapter === 'timeout') { try { store && store.setItem('webgpuProbe', 'none:' + now()); } catch (e) {} throw new Error(adapter === 'timeout' ? 'WebGPU 어댑터 응답 없음 (' + wait + 'ms)' : 'WebGPU 어댑터 없음'); }
  try { store && store.removeItem('webgpuProbe'); } catch (e) {}
  return adapter;
}
export async function createRenderer({ canvas, pref = 'auto', antialias = true } = {}) {
  const mode = want(pref);
  if (mode !== 'webgl' && typeof navigator !== 'undefined' && navigator.gpu) {
    try {
      // 어댑터가 없는 환경에서 requestAdapter 가 ~8초 뒤에야 null 을 돌려 시작을 막았다 → 1.5초 경주, 실패는 7일 동안 기억해 다음 방문엔 바로 WebGL
      //   (사용자가 ?webgpu 로 강제하면 기다린다 · 성공하면 기억을 지운다)
      const adapter = await probeAdapter(navigator.gpu, mode);
      const [W, TSL] = await Promise.all([import('./vendor/three.webgpu.js'), import('./vendor/three.tsl.js')]);
      const r = new W.WebGPURenderer({ canvas, antialias, powerPreference: 'high-performance' });
      await r.init();
      if (!r.backend || !r.backend.isWebGPUBackend) throw new Error('WebGPU 백엔드 초기화 실패');
      Object.assign(ENGINE, { name: 'webgpu', webgpu: true, W, TSL, reason: '' });
      // 안정화: WebGPU 장치가 끊기거나(device lost) 검증 오류가 쏟아지면 화면이 새까매진다 → WebGL 로 바꿔 다시 연다 (한 번만)
      try { const dev = r.backend.device; let errs = 0;
        const fall = why => { try { if (localStorage.getItem('engineFallback') === 'webgl') return; localStorage.setItem('engineFallback', 'webgl'); } catch (e) { return; } console.warn('[엔진] WebGPU 문제 → WebGL 로 다시 시작:', why); setTimeout(() => location.reload(), 300); };
        dev && dev.lost && dev.lost.then(info => { if (info && info.reason !== 'destroyed') fall('device lost ' + (info.message || '')); });
        dev && dev.addEventListener && dev.addEventListener('uncapturederror', ev => { if (++errs >= 20) fall('GPU 오류 ' + (ev.error && ev.error.message || '')); });
      } catch (e) {}
      r.isWebGPU = true;
      return shim(r);
    } catch (e) { ENGINE.reason = String(e && e.message || e); console.warn('[엔진] WebGPU 사용 불가 → WebGL', e); }
  } else if (mode !== 'webgl') ENGINE.reason = '브라우저가 WebGPU 를 지원하지 않음';
  const r = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance' });
  Object.assign(ENGINE, { name: 'webgl', webgpu: false });
  return r;
}

// 렌더 타깃: WebGPU 는 범용 RenderTarget, WebGL 은 WebGLRenderTarget
export function makeRenderTarget(w, h, o) { return ENGINE.webgpu ? new THREE.RenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o); }
// PMREM(환경광 필터링): 엔진에 맞는 생성기
export function makePMREM(renderer) { return ENGINE.webgpu ? new ENGINE.W.PMREMGenerator(renderer) : new THREE.PMREMGenerator(renderer); }
