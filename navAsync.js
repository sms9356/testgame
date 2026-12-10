// 비동기 길찾기 API (navAsync.js): find(id, sx, sz, gx, gz) → Promise<{ n, path }>
//   Worker 가 있으면 navWorker.js 에서, 없으면(노드 테스트 · 워커 실패) 같은 A* 를 다음 마이크로태스크에서 돌린다 — 결과는 같다
//   격자는 setGrid 로 한 번 보내고(복사), 막힘이 바뀌면 patch 로 칸만 보낸다
import { createNavGrid, astar } from './npcAI.js?v=517';
export function createNavAsync({ worker = true } = {}) {
  let W = null, q = 0; const wait = new Map(), local = new Map();
  if (worker && typeof Worker !== 'undefined') { try { W = new Worker(new URL('./navWorker.js?v=517', import.meta.url), { type: 'module' });
    W.onmessage = e => { const r = wait.get(e.data.q); if (r) { wait.delete(e.data.q); r({ n: e.data.n, path: e.data.path }); } };
    W.onerror = () => { W = null; for (const [k, r] of wait) { wait.delete(k); r({ n: 0, path: new Float32Array(0), failed: true }); } }; } catch (e) { W = null; } }
  return {
    get usingWorker() { return !!W; },
    setGrid(id, G) { const box = { x0: G.x0, z0: G.z0, x1: G.x0 + G.nx * G.cell, z1: G.z0 + G.nz * G.cell, cell: G.cell };
      const L = createNavGrid(box); L.w.set(G.w); L.ready = true; L.built = L.nx * L.nz; L.maxIter = G.maxIter; local.set(id, L);
      if (W) W.postMessage({ t: 'grid', id, box, w: G.w.slice(), maxIter: G.maxIter }); },
    patch(id, cells) { const L = local.get(id); if (L) for (let i = 0; i < cells.length; i += 2) L.w[cells[i]] = cells[i + 1]; if (W) W.postMessage({ t: 'patch', id, cells }); },
    find(id, sx, sz, gx, gz, max = 64) {
      if (W) return new Promise(r => { const k = ++q; wait.set(k, r); W.postMessage({ t: 'find', q: k, id, sx, sz, gx, gz, max }); });
      return Promise.resolve().then(() => { const L = local.get(id), out = new Float32Array(max * 2); return { n: L ? astar(L, sx, sz, gx, gz, out, max) : 0, path: out }; });
    },
    dispose() { if (W) W.terminate(); W = null; local.clear(); },
  };
}
