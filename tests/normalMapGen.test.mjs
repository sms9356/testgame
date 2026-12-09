// 워커로 옮긴 인물 노멀맵 계산이 예전(메인 스레드 · 해시 표 없음) 식과 바이트까지 같은지
import test from 'node:test';
import assert from 'node:assert/strict';
import { genNormalMaps, NORMAL_MAP_SPECS } from '../normalMapGen.js';

function reference() {   // 옛 npcVisuals.js getNormalMaps 의 식 그대로 (캔버스 대신 배열)
  const buildNormal = (size, rep, amp, heightFn) => {
    const hBuf = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) hBuf[y * size + x] = heightFn(x, y, size);
    const d = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) { const ym = (y - 1 + size) % size, yp = (y + 1) % size;
      for (let x = 0; x < size; x++) { const xm = (x - 1 + size) % size, xp = (x + 1) % size;
        const dx = (hBuf[y * size + xm] - hBuf[y * size + xp]) * amp, dy = (hBuf[ym * size + x] - hBuf[yp * size + x]) * amp, dz = 1.0, inv = 1 / Math.hypot(dx, dy, dz), idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, Math.round((dx * inv * 0.5 + 0.5) * 255))); d[idx + 1] = Math.max(0, Math.min(255, Math.round((dy * inv * 0.5 + 0.5) * 255)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round((dz * inv * 0.5 + 0.5) * 255))); d[idx + 3] = 255; } }
    return { size, rep, data: d };
  };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y, cell, size) => { const n = size / cell, gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const h = (i, j) => hash(((i % n) + n) % n, ((j % n) + n) % n);
    return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy; };
  return {
    skinNormal: buildNormal(256, 22, 1.6, (x, y, s) => { const fine = vnoise(x, y, 2, s) * 0.35 + vnoise(x, y, 4, s) * 0.25; const p = hash(x, y); return fine - (p > 0.93 ? (p - 0.93) * 6 : 0); }),
    fabricNormal: buildNormal(256, 24, 2.2, (x, y, s) => Math.abs(((x + y) % 4) - 2) / 2 * 0.5 + vnoise(x, y, 2, s) * 0.3 + vnoise(x, y, 8, s) * 0.2),
    leatherNormal: buildNormal(256, 10, 2.0, (x, y, s) => vnoise(x, y, 4, s) * 0.6 + vnoise(x, y, 2, s) * 0.3),
    hairNormal: buildNormal(256, 6, 2.4, (x, y, s) => vnoise(x, 0, 2, s) * 0.6 + vnoise(x, 0, 1, s) * 0.2 + vnoise(x, y, 16, s) * 0.2),
    fabricFoldNormal: buildNormal(512, 5, 2.0, (x, y, s) => { const twill = Math.abs(((x + y) % 4) - 2) / 2;
      const fold = vnoise(x, Math.floor(y / 3) * 3, 64, s) * 0.55 + vnoise(x, y, 32, s) * 0.35; const crease = Math.pow(1 - Math.abs(vnoise(x, y, 48, s) * 2 - 1), 6) * 0.35;
      return fold * 2.4 + crease * 1.6 + twill * 0.16 + vnoise(x, y, 2, s) * 0.08; }),
  };
}

test('워커용 노멀맵 계산은 예전 식과 같은 바이트', () => {
  const a = genNormalMaps(), b = reference();
  for (const k of NORMAL_MAP_SPECS) {
    assert.equal(a[k].size, b[k].size, k); assert.equal(a[k].rep, b[k].rep, k);
    assert.ok(Buffer.from(a[k].data.buffer).equals(Buffer.from(b[k].data.buffer)), k);
  }
});
