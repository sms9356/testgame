// 성능 오버레이 (F3): 한 프레임의 CPU 시간(게임 로직 + 그리기 명령 제출)과 GPU 시간(EXT_disjoint_timer_query_webgl2)을 나란히 보여 준다
//   → 어느 쪽이 병목인지 바로 보인다. 확장이 없으면(WebGPU · 일부 브라우저) GPU 는 '측정 불가'.
//   쿼리는 끝난 것만 다음 프레임들에서 읽는다(동기 대기 없음) · 동시에 최대 4개.
export function createPerfOverlay({ gl = null, doc = typeof document !== 'undefined' ? document : null, now = () => performance.now() } = {}) {
  const ext = gl && gl.getExtension ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
  const pending = [], N = 30; let on = false, el = null, cur = null, t0 = 0;
  const cpu = [], gpu = []; let shownAt = 0;
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
  const push = (a, v) => { a.push(v); if (a.length > N) a.shift(); };
  function ensureEl() {
    if (el || !doc) return el; el = doc.createElement('div'); el.id = 'perfOverlay';
    el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;padding:6px 9px;background:rgba(0,0,0,.62);color:#cfe8cf;font:12px/1.45 monospace;white-space:pre;pointer-events:none;border-radius:4px';
    doc.body.appendChild(el); return el;
  }
  function poll() {
    if (!ext) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (pending.length) {
      const q = pending[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      pending.shift(); if (!disjoint) push(gpu, gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q);
    }
  }
  const api = {
    get on() { return on; },
    get hasGpuTimer() { return !!ext; },
    stats() { return { cpu: avg(cpu), gpu: avg(gpu), samples: { cpu: cpu.length, gpu: gpu.length } }; },
    toggle(v = !on) { on = !!v; if (on) ensureEl(); if (el) el.style.display = on ? '' : 'none'; return on; },
    begin() {
      if (!on) return; t0 = now();
      if (ext && !cur && pending.length < 4) { cur = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, cur); }
    },
    end(extra = '') {
      if (!on) return; push(cpu, now() - t0);
      if (cur) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(cur); cur = null; }
      poll();
      const t = now(); if (t - shownAt < 250 || !el) return; shownAt = t;
      const c = avg(cpu), g = avg(gpu), bott = !ext || !(g >= 0) ? '' : g > c * 1.15 ? '  ← GPU 병목' : c > g * 1.15 ? '  ← CPU 병목' : '';
      el.textContent = `CPU ${c.toFixed(1)} ms\nGPU ${ext ? (g >= 0 ? g.toFixed(1) + ' ms' : '…') : '측정 불가'}${bott}${extra ? '\n' + extra : ''}`;
    },
  };
  return api;
}
