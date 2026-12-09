// 성능 오버레이(CPU ms 대 GPU ms)와 동적 해상도 목표 변경
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPerfOverlay } from '../perfOverlay.js';
import { createDynRes } from '../igpu.js';

function fakeGL(gpuNs) {
  const EXT = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }; let id = 0;
  return { QUERY_RESULT_AVAILABLE: 3, QUERY_RESULT: 4, getExtension: n => n === 'EXT_disjoint_timer_query_webgl2' ? EXT : null,
    createQuery: () => ({ id: ++id }), beginQuery() {}, endQuery() {}, deleteQuery() {}, getParameter: () => false,
    getQueryParameter: (q, p) => p === 3 ? true : gpuNs };
}
function fakeDoc() { return { body: { appendChild() {} }, createElement: () => ({ style: {}, textContent: '' }) }; }

test('오버레이: 켜져 있을 때만 재고, GPU 가 길면 GPU 병목으로 표시', () => {
  let t = 0; const po = createPerfOverlay({ gl: fakeGL(20e6), doc: fakeDoc(), now: () => t });
  po.begin(); t += 5; po.end(); assert.equal(po.stats().samples.cpu, 0);   // 꺼져 있으면 아무것도 안 함
  po.toggle(true); assert.ok(po.hasGpuTimer);
  for (let i = 0; i < 5; i++) { po.begin(); t += 5; po.end(); t += 300; }
  const s = po.stats(); assert.equal(Math.round(s.cpu), 5); assert.equal(Math.round(s.gpu), 20);
});

test('오버레이: 타이머 확장이 없으면 CPU 만', () => {
  let t = 0; const po = createPerfOverlay({ gl: { getExtension: () => null }, doc: fakeDoc(), now: () => t });
  po.toggle(true); po.begin(); t += 7; po.end(); assert.equal(po.hasGpuTimer, false); assert.equal(Math.round(po.stats().cpu), 7);
});

test('동적 해상도: 목표 25ms 를 넘는 프레임이 이어지면 배율을 낮춘다', () => {
  const seen = []; const d = createDynRes({ apply: s => seen.push(s) }); d.setTarget(25); d.setEnabled(true);
  for (let i = 0; i < 60; i++) d.tick(.03); assert.ok(d.scale < 1); assert.equal(d.targetMs, 25);
  const low = d.scale; for (let i = 0; i < 400; i++) d.tick(.012); assert.ok(d.scale > low);
});
