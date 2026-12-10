// 길찾기 워커 (navWorker.js): npcAI.js 의 격자 A* 를 메인 스레드 밖에서 돌린다 — navAsync.js 가 부른다
import { createNavGrid, astar } from './npcAI.js?v=495';
const grids = new Map();
self.onmessage = e => {
  const m = e.data;
  if (m.t === 'grid') { const G = createNavGrid(m.box); G.w.set(m.w); G.ready = true; G.built = G.nx * G.nz; if (m.maxIter) G.maxIter = m.maxIter; grids.set(m.id, G); return; }
  if (m.t === 'patch') { const G = grids.get(m.id); if (G) for (let i = 0; i < m.cells.length; i += 2) G.w[m.cells[i]] = m.cells[i + 1]; return; }
  if (m.t === 'find') { const G = grids.get(m.id), out = new Float32Array(m.max * 2); const n = G ? astar(G, m.sx, m.sz, m.gx, m.gz, out, m.max) : 0;
    self.postMessage({ q: m.q, n, path: out }, [out.buffer]); }
};
