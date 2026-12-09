// 비동기 길찾기: 워커 없는 경로(노드)에서도 동기 A* 와 같은 결과 · 막힘 패치 반영
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createNavGrid, buildNavGrid, astar } from '../npcAI.js';
import { createNavAsync } from '../navAsync.js';

test('find: 동기 astar 와 같은 경로 · 벽을 패치하면 돌아간다', async () => {
  const G = createNavGrid({ x0: 0, z0: 0, x1: 12, z1: 12, cell: .5 }); buildNavGrid(G, (x, z) => !(x > 5 && x < 6 && z < 10));
  const out = new Float32Array(128), n = astar(G, 1, 1, 11, 1, out);
  const N = createNavAsync({ worker: false }); N.setGrid('f0', G);
  const r = await N.find('f0', 1, 1, 11, 1, 64);
  assert.equal(N.usingWorker, false); assert.equal(r.n, n); assert.deepEqual([...r.path.slice(0, n * 2)], [...out.slice(0, n * 2)]);
  // 틈(z ≥ 10)도 막으면 길 없음
  const cells = []; for (let iz = 0; iz < G.nz; iz++) { const c = iz * G.nx + 11; cells.push(c, 0); } N.patch('f0', cells);
  assert.equal((await N.find('f0', 1, 1, 11, 1)).n, 0);
  assert.ok(G.w[11 + 20 * G.nx] === 1, '원본 격자는 그대로 (복사본)');
});

test('워커 파일: npcAI 의 같은 A* 를 쓰고 결과 버퍼를 넘긴다', async () => {
  const w = await readFile(new URL('../navWorker.js', import.meta.url), 'utf8');
  assert.match(w, /import \{ createNavGrid, astar \} from '\.\/npcAI\.js/); assert.match(w, /postMessage\(\{ q: m\.q, n, path: out \}, \[out\.buffer\]\)/);
});
