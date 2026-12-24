import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

// 역사관 · 과학천문관 · 대강당 리모델링 (facilityRebuild.js put() · facExhibit.js · facLife.js)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), LIFE = await import('../facLife.js'), EX = await import('../facExhibit.js'), { MODEL_BOUNDS } = await import('../modelBounds.js');
const src = await readFile(new URL('../facilityRebuild.js', import.meta.url), 'utf8');

test('모델: 세 건물이 쓰는 실사 모델 파일 · 크기표 · 출처가 모두 있다', async () => {
  const cr = JSON.parse(await readFile(new URL('../assets/models/fac/credits.json', import.meta.url), 'utf8')), names = new Set([...src.matchAll(/'((?:fac|room|staff)\/SM_[A-Z]+_[A-Z0-9]+)'/g)].map(m => m[1])); for (const v of ['VITA', 'VITB', 'VITC', 'VITD', 'VITE', 'VTLA', 'VTLB', 'ARC1', 'ARC2', 'ARC3']) names.add('fac/SM_FAC_' + v);
  assert.ok(names.size > 30); for (const n of names) { if (/ARC$/.test(n)) continue; await access(new URL(`../assets/models/${n}.glb`, import.meta.url)); assert.ok(MODEL_BOUNDS[n], n); if (n.startsWith('fac/')) assert.ok(cr.assets.includes(n.slice(4)), n); }
});
test('전시 패널: 건물이 부르는 제목마다 그림 · 설명이 있고 한 메시로 합쳐진다', () => {
  const labels = [...src.matchAll(/F\.panel\(B,[^\n]*?'PANEL', (\[[^\]]+\]|'[^']+')/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(q => q[1])); assert.ok(labels.length >= 17, String(labels.length)); for (const l of labels) assert.ok(EX.SHEETS[l], l);
  const m = EX.panelMesh(labels.map((label, i) => ({ label, x: i * 2, y: 0, z: 0, ry: 0 }))); assert.ok(m.isMesh); assert.equal(m.geometry.attributes.position.count, labels.length * 4);
});
test('체육관 · 수영장은 한 층짜리 큰 홀이라 2층 시설 목록에 없고, 옛 껍데기 시공을 부르지 않는다', () => {
  const two = /TWO_STORY = (\[[^\]]+\])/.exec(src)[1]; assert.doesNotMatch(two, /gym|pool/); assert.match(src, /gymB = new Fac\(ctx, ZONES\.gym, \{[^}]*levels: 1/); assert.match(src, /poolB = new Fac\(ctx, ZONES\.pool, \{[^}]*levels: 1/); assert.doesNotMatch(src, /buildShellOnly\(ctx, ZONES\.(gym|pool)/);
});
test('글: 네 언어가 모두 있다', () => {
  for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1] + a[2] + a[3], /[가-힣]/, k); }
});
test('상호작용: 종류마다 눌리고 글이 나오며, 끄거나 정전이면 반복이 멈춘다', async () => {
  const scene = new THREE.Scene(), world = { props: [] }, q = [], S = { live: true, snd: [] }; let now = 1000; const Z = { cx: 10, cz: 20 };
  const tags = [...new Set([...src.matchAll(/t: '([a-z]+)'/g)].map(m => m[1]))].filter(t => LIFE.RULES.some(([re]) => re.test(t))).concat('vita', 'vitb', 'vitc', 'vitd', 'vite', 'vtla', 'vtlb'); assert.ok(tags.length >= 20, String(tags));
  const g = new THREE.Group(); g.name = 'FAC_aud'; g.userData.facBox = { x0: 0, x1: 20, z0: 10, z1: 30 }; g.userData.kit = [...tags, 'parl', 'parl'].map((t, i) => ({ m: 'fac/X', f: 0, x: i, z: 0, y: .025, ry: 0, t })); const dome = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); dome.name = 'ASTRO_dome'; g.add(dome); scene.add(g);
  const n = LIFE.installFacLife({ THREE, scene, world, zones: { aud: Z }, live: () => S.live, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P: { fear: .5, x: 10, z: 20 }, lang: () => 'ko', raf: f => q.push(f), cloneModel: async () => new THREE.Group() }); assert.equal(n, tags.length);
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  for (const p of world.props) { assert.ok(p.label.length > 2); const m = p.fn(p); assert.equal(typeof m, 'string', p.life); assert.ok(m.length > 5, p.life); } await play(3); assert.ok(g.getObjectByName('AUD_stage').visible); assert.ok(dome.material.color.r > 1);
  S.live = false; await play(40); assert.equal(q.length, 0); assert.equal(g.getObjectByName('AUD_stage').visible, false); for (const k of ['proj', 'ocon', 'mixr']) { const p = world.props.find(p => p.life === k); assert.match(p.fn(p), /전기|불이|켜지지|반응/, k); }
});
