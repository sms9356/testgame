// 인물 노멀맵 픽셀 계산을 메인 스레드 밖에서 (모듈 워커) — 결과 버퍼는 복사 없이 넘긴다
import { genNormalMaps } from './normalMapGen.js?v=495';
self.onmessage = () => {
  try { const r = genNormalMaps(); self.postMessage({ ok: true, maps: r }, Object.values(r).map(m => m.data.buffer)); }
  catch (e) { self.postMessage({ ok: false, error: String(e && e.message || e) }); }
};
