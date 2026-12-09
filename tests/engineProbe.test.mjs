// WebGPU 어댑터 확인: 무응답이면 짧게 기다리고 포기 · 기억 · 강제 모드는 기다림
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location ||= { search: '' };
const { probeAdapter } = await import('../engine.js');
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

test('무응답 어댑터는 wait 뒤 포기하고 기억한다 · 다음엔 묻지도 않는다', async () => {
  const store = mem(); let asked = 0; const gpu = { requestAdapter: () => { asked++; return new Promise(() => {}); } };
  const t = Date.now(); await assert.rejects(probeAdapter(gpu, 'auto', { store, wait: 30 }), /응답 없음/); assert.ok(Date.now() - t < 1000);
  assert.match(store.getItem('webgpuProbe'), /^none:\d+$/);
  await assert.rejects(probeAdapter(gpu, 'auto', { store, wait: 30 }), /지난 확인/); assert.equal(asked, 1);
});
test('기억은 7일이 지나면 다시 묻고, 성공하면 지운다', async () => {
  const store = mem(); store.setItem('webgpuProbe', 'none:' + (Date.now() - 8 * 864e5)); const A = { ok: 1 };
  assert.equal(await probeAdapter({ requestAdapter: async () => A }, 'auto', { store, wait: 30 }), A); assert.equal(store.getItem('webgpuProbe'), null);
});
test('?webgpu 강제는 기억을 무시하고 끝까지 기다린다', async () => {
  const store = mem(); store.setItem('webgpuProbe', 'none:' + Date.now()); const A = { ok: 1 };
  const gpu = { requestAdapter: () => new Promise(r => setTimeout(() => r(A), 60)) };
  assert.equal(await probeAdapter(gpu, 'webgpu', { store, wait: 10 }), A);
});
