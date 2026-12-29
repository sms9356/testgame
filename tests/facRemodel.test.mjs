import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 역사관 · 과학천문관 · 대강당 리모델링 (facExhibit.js 전시 패널 · facLife.js 설치). 건물마다의 시험은 museumRebuild · audRebuild
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), LIFE = await import('../facLife.js'), EX = await import('../facExhibit.js');
const src = await readFile(new URL('../facilityRebuild.js', import.meta.url), 'utf8');

test('전시 패널: 건물이 부르는 제목마다 그림 · 설명이 있고 한 메시로 합쳐진다', async () => {
  const labels = new Set(Object.keys(EX.SHEETS)), used = [(await import('../histBuild.js')).PANELS_AT, (await import('../astroBuild.js')).PANELS_AT].flat(); assert.ok(used.length >= 14, String(used.length)); for (const l of used) assert.ok(labels.has(l), l);
  const m = EX.panelMesh(used.map((label, i) => ({ label, x: i * 2, y: 0, z: 0, ry: 0 }))); assert.ok(m.isMesh); assert.equal(m.geometry.attributes.position.count, used.length * 4);
});
test('체육관 · 수영장은 한 층짜리 큰 홀이고, 옛 껍데기 시공을 부르지 않는다', () => {
  assert.match(src, /gymB = new Fac\(ctx, ZONES\.gym, \{[^}]*levels: 1/); assert.match(src, /poolB = new Fac\(ctx, ZONES\.pool, \{[^}]*levels: 1/); assert.doesNotMatch(src, /buildShellOnly\(ctx, ZONES\.(gym|pool)/);
});
test('설치: 두 건물의 상호작용을 한 번에 붙이고 회로는 건물마다 따로 본다', () => {
  const scene = new THREE.Scene(), world = { props: [] }, ask = new Set(); for (const id of ['hist', 'astro']) { const g = new THREE.Group(); g.name = 'FAC_' + id; g.userData.rigs = {}; scene.add(g); }
  const n = LIFE.installFacLife({ THREE, scene, world, zones: { hist: { cx: -88, cz: -16 }, astro: { cx: -88, cz: 14 } }, cols: [], circuit: (id, z) => { ask.add(id); return false; }, sfx: new Proxy({}, { get: () => noop }), P: { fear: 0, x: 0, z: 0 }, lang: () => 'ko', raf: noop, cloneModel: async () => new THREE.Group() });
  assert.equal(n, world.props.length); for (const p of world.props.filter(p => /^(modl|sbrd|proj|vfan)$/.test(p.life))) p.fn(p); assert.deepEqual([...ask].sort(), ['astro', 'hist']);
});
