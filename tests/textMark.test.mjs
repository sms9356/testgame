// 글씨가 깨져 보이던 문제 (v562): 문패 · 안내문 그림은 메모리 예산이 모자라도 읽을 수 있는 크기 밑으로 줄이지 않는다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { fontPx, noteText, readPx, installTextMark } from '../textMark.js';
import { planBudget, metersPerUV, auditTextures, shrinkCanvasSource, canvasDim, texBytes } from '../vramBudget.js';

const MiB = 1048576, R = o => { const r = { source: {}, tex: new Set(), kind: 'image', w: 1024, h: 1024, mip: true, hero: false, users: 1, ...o }; r.bytes = texBytes(r.w, r.h, true); return r; };

test('글씨 표식: 글꼴 크기 × 확대 배율을 캔버스에 적는다 · 화면에 붙은 UI 캔버스는 세지 않는다', () => {
  assert.equal(fontPx('bold 34px "Noto Sans KR", sans-serif'), 34); assert.equal(fontPx('500 12.5px serif'), 12.5);
  let drawn = 0; const proto = { fillText() { drawn++; } }; assert.equal(installTextMark(proto), true); assert.equal(installTextMark(proto), false, '두 번 걸지 않는다');
  const c = { isConnected: false }, ui = { isConnected: true }, g = Object.assign(Object.create(proto), { canvas: c, font: 'bold 20px sans-serif', getTransform: () => ({ b: 0, d: 2 }) });
  g.fillText('저수조실', 0, 0); assert.equal(readPx(c), 40, '2배로 그린 캔버스는 40화소'); g.canvas = ui; g.fillText('HUD', 0, 0); assert.equal(readPx(ui), 0); assert.equal(drawn, 2, '그리기는 그대로');
});

test('읽어야 하는 글씨 크기: 글자 수로 작은 쪽 4분의 1 — 한두 글자짜리 작은 장식에 끌려가지 않는다', () => {
  const c = {}; noteText(c, 60, 10); noteText(c, 24, 80); noteText(c, 6, 5); assert.equal(readPx(c), 24); assert.equal(readPx({}), 0); assert.equal(readPx(null), 0);
});

test('UV 한 칸이 몇 m 인지: 판 · 배율 · 반복', () => {
  const g = new THREE.PlaneGeometry(4, 1); assert.ok(Math.abs(metersPerUV(g) - 2) < 1e-6); assert.ok(Math.abs(metersPerUV(g, 2, 2, 2) - 4) < 1e-6); assert.equal(metersPerUV(new THREE.BufferGeometry()), 0);
  const s = new THREE.Scene(), tx = new THREE.Texture({ width: 512, height: 512 }), m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tx })); tx.repeat.set(4, 4); s.add(m); s.updateMatrixWorld(true);
  assert.ok(Math.abs(auditTextures(s).list[0].mpu - 2) < 1e-6, '8m 벽에 네 번 반복 = 한 장이 2m');
});

test('문패 모음 그림: 예산이 아무리 모자라도 글씨 높이 12화소 밑으로 줄지 않는다', () => {
  const sheet = R({ kind: 'canvas', w: 2048, h: 3032, hero: true, txt: 28, mpu: 2.5 }), small = R({ kind: 'canvas', w: 480, h: 630, txt: 12, mpu: .9 }), rest = Array.from({ length: 300 }, () => R({ mpu: 1 }));
  for (const mb of [1, 60, 200]) { const p = planBudget([sheet, small, ...rest], { budgetBytes: mb * MiB }); const k = p.plan.get(sheet.source) / 3032; assert.ok(28 * k >= 12, `예산 ${mb}: 문패 글씨 ${(28 * k).toFixed(1)}화소`); assert.equal(p.plan.get(small.source), 630, '작은 글씨 시간표는 그대로'); }
  const img = R({ w: 2048, h: 2048, text: true, mpu: 1 }); assert.ok(planBudget([img, ...rest], { budgetBytes: MiB }).plan.get(img.source) >= 1024, '글씨가 든 그림 파일(userData.text)');
});

test('촘촘함으로 나누기: 10cm 소품이 먼저 줄고 넓은 벽이 남는다 · 요철은 색의 절반 · 예산을 넘지 않는다', () => {
  const prop = Array.from({ length: 40 }, () => R({ mpu: .12 })), wall = Array.from({ length: 10 }, () => R({ mpu: 3 })), nor = R({ mpu: 3, aux: true });
  const p = planBudget([...prop, ...wall, nor], { budgetBytes: 62 * MiB }), d = r => p.plan.get(r.source); assert.ok(p.fits && p.totalBytes <= 62 * MiB);
  assert.ok(prop.every(r => d(r) <= 512), '소품'); assert.ok(wall.every(r => d(r) === 1024), '벽은 그대로'); assert.ok(d(nor) <= d(wall[0]));
  assert.ok(prop.every(r => d(r) / .12 >= 256), '줄여도 256화소/m 는 남는다'); assert.ok(p.density > 0);
});

test('캔버스는 늘 원래 그림에서 다시 줄인다: 품질을 올리면 커지고, 끝까지 올리면 원래 캔버스', () => {
  class Fake { constructor() { this.width = 0; this.height = 0; this.from = null; } getContext() { return { drawImage: s => { this.from = s; }, imageSmoothingQuality: '' }; } }
  globalThis.HTMLCanvasElement = Fake;
  try {
    const orig = new Fake(); orig.width = 1024; orig.height = 512; const t = new THREE.Texture(orig), r = { source: t.source, tex: new Set([t]), kind: 'canvas', w: 1024, h: 512, mip: true }, mk = () => new Fake();
    assert.ok(shrinkCanvasSource(r, 256, mk)); assert.equal(canvasDim(r), 1024, '원래 크기를 안다'); assert.equal(shrinkCanvasSource(r, 256, mk), false, '같은 크기면 그대로');
    assert.ok(shrinkCanvasSource(r, 512, mk)); assert.equal(t.image.width, 512); assert.equal(t.image.from, orig, '줄인 그림이 아니라 원래 그림에서');
    t.needsUpdate = true; assert.equal(t.image, orig, '다시 그리면 원래 캔버스'); assert.ok(shrinkCanvasSource(r, 256, mk)); assert.ok(shrinkCanvasSource(r, 1024, mk)); assert.equal(t.image, orig); assert.ok(!Object.hasOwn(t, 'needsUpdate'), '훅이 남지 않는다');
  } finally { delete globalThis.HTMLCanvasElement; }
});

test('게임: 글씨 표식을 다른 모듈보다 먼저 건다 · 예산에 글씨 한도를 넘긴다', () => {
  const s = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'); const first = [...s.matchAll(/^import .*? from '|^import '(\.\/[^'?]+)/gm)].map(m => m[1]).filter(Boolean)[0];
  assert.equal(first, './textMark.js'); assert.match(s, /textCap: VRAM_TEXT\[tier\]/); assert.match(s, /canvasDim\(r\)/);
});
