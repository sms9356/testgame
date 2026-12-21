import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 성능 6차: 본관 병합 메시 층 나누기 회귀 — 실제 buildMainBuilding() 을 노드에서 나눔 없이 / 나눠서 지어 비교한다
// ── 그리기 없는 최소 DOM (캔버스 텍스처는 그려지지 않아도 된다) ──
const noop = () => {};
const ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }),
  createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }),
  getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = {}; this.width = 300; this.height = 150; this.dataset = {}; }
  getContext(k) { return k === '2d' ? (this._c || (this._c = ctx2d(this))) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} appendChild(c) { return c; } }
if (!globalThis.document) globalThis.document = { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), documentElement: new El('html'), addEventListener: noop, querySelector: () => null, getElementById: () => null };
if (!globalThis.window) globalThis.window = globalThis;
globalThis.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.Image ??= class extends El { constructor() { super('img'); } };
globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };   // 복도 시계 1초 틱: 테스트 프로세스를 붙잡지 않게
const THREE = await import('../vendor/three.module.js');
const MB = await import('../rebuild/mainBuilding.js');
const OPT = { southEntry: true, roofStair: true, centerStair: 'east', bridge: true };
const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const rb = b => b.root.children.filter(o => o.isMesh && /^RB_/.test(o.name) && o.geometry);
const sum = b => { const m = new Map(); for (const o of rb(b)) m.set(o.name, (m.get(o.name) || 0) + tris(o.geometry)); return m; };

test('본관 층 나누기: 재질별 삼각형 합은 그대로 · 이름 그대로 · 층 조각은 그 층 안(경계면에서 떨어져) · 실내 / 외벽 쪽 표시 · 늦은 배칭 제외', () => {
  const a = MB.buildMainBuilding({ ...OPT }), b = MB.buildMainBuilding({ ...OPT, storeySplit: true });
  assert.deepEqual([...sum(b).entries()].sort(), [...sum(a).entries()].sort(), '나눠도 그리는 것은 같다');
  const FH = b.spec.FH, L = b.layout, st = rb(b).filter(o => o.userData.rbStorey >= 0);
  assert.ok(st.length > 40, '층 조각 ' + st.length);
  assert.deepEqual([...new Set(st.map(o => o.userData.rbStorey))].sort(), [0, 1, 2, 3]);
  for (const o of st) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, k = o.userData.rbStorey;
    assert.ok(bb.min.y > k * FH && bb.max.y < (k + 1) * FH, o.name + ' 층 ' + k);
    const inner = bb.min.x >= -L.L / 2 + .45 - 1e-6 && bb.max.x <= L.L / 2 - .45 + 1e-6 && bb.min.z >= L.zN + .45 - 1e-6 && bb.max.z <= L.zS - .45 + 1e-6;
    assert.equal(inner, !o.userData.rbFacade, o.name + ' 실내 / 외벽 쪽'); assert.equal(o.userData.noBatch, true); }
  const share = st.reduce((n, o) => n + tris(o.geometry), 0) / [...sum(b).values()].reduce((n, v) => n + v, 0);
  assert.ok(share > .4, '층별로 나뉜 삼각형 비율 ' + share.toFixed(2));
});
