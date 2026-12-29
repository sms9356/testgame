// 담장 밖 동네 (v574): 실제로 지은 정점 · 배치표 · 아틀라스 · 무게를 본다 (글자 검사가 아니라 지은 결과)
import { VERSION } from '../version.js';   // 게임 모듈과 같은 한 벌을 쓰도록 버전 꼬리를 맞춘다 (다르면 딴 모듈이 하나 더 생긴다)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createHash } from 'node:crypto';
import '../tools/rooms/plan.mjs';
import * as THREE from '../vendor/three.module.js';
const { SET } = await import(`../settings.js?v=${VERSION}`);
import { buildTown, installNeighborhood, treeCollider, CAMPUS_BOX } from '../neighborhood2008.js';
const { FRONT, BACK, POLES, CARS, TREES } = await import(`../townPlan.js?v=${VERSION}`);
const { ATLAS, STRIP, CELL } = await import(`../townAtlas.js?v=${VERSION}`);
const { TU } = await import(`../townKit.js?v=${VERSION}`);
const T = buildTown(), all = ['base', 'det', 'back'].flatMap(k => Object.entries(T[k]).map(([n, g]) => [k + ':' + n, g])).concat([['far', T.far]]), [A, B, C, D] = CAMPUS_BOX;
const install = q => { SET.quality = q; globalThis.window ||= globalThis; delete window.__g; const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 16 / 9, .05, q === 'igpu' ? 170 : 320), colliders = [], st = { day: 0, floor: 0, inside: false, q: '' }, info = installNeighborhood({ scene, camera, colliders, view: o => Object.assign(o, st) }), root = scene.children.find(o => o.name === 'NEIGHBORHOOD_2008'); return { scene, camera, colliders, info, root, st, tick(n = 13) { for (let i = 0; i < n; i++) scene.onBeforeRender(null, scene, camera); } }; };

test('자리는 v573 그대로: 가로수 충돌 88개 · 건물 · 전봇대 · 차 자리', () => {
  const { colliders } = install('mid'), h = o => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
  assert.equal(colliders.length, 88); assert.deepEqual(colliders, TREES.map(t => treeCollider(t[0], t[1])));
  assert.equal(Object.values(FRONT).flat().length + Object.values(BACK).flat().length, 296); assert.equal(POLES.length, 48); assert.equal(CARS.length, 120);
  assert.deepEqual([h(TREES.map(t => t.slice(0, 2))), h(FRONT), h(POLES)], ['bc6ce0ff8f2c', '4209a41860ec', '97db3b752ba3']);
});
test('건물은 학교 안 · 차도 · 골목 · 놀이터 · 정류장을 비워 둔다', () => {
  const free = [[A, B, C, D], [-126, 130, 73, 86.3], [116.5, 130.8, -121, 73], [-126, 127, -124.7, -110.5], [-129.8, -115.5, -121, 73], [-37.6, -24.4, 86.4, 99.5], ...[[-63.5, -57.5], [27, 33], [96, 102], [-122, -116]].map(([a, b]) => [a, b, 82, 100])];
  for (const [x1, x2, z1, z2] of T.foot) for (const [a, b, c, d] of free) assert.ok(x2 <= a + .01 || x1 >= b - .01 || z2 <= c + .01 || z1 >= d - .01, `${[x1, x2, z1, z2]} 가 ${[a, b, c, d]} 안에`);
  for (const [, x, z] of POLES) assert.ok(!(x > 7.4 && x < 14.6 && z > 83 && z < 86), '정류장 앞 전봇대'); for (const [x, z] of TREES) assert.ok(!(x > 7.4 && x < 16 && z > 82 && z < 86), '정류장 앞 가로수');
});
test('지은 정점: 숫자가 온전하고, 길 표시 · 머리 위 가로등 팔 말고는 학교 담 안으로 들어오지 않는다', () => {
  for (const [n, g] of all) { let bad = 0; for (let i = 0; i < g.n * 3; i++) if (!Number.isFinite(g.p[i])) bad++; for (let i = 0; i < g.n * 2; i++) if (!Number.isFinite(g.uv[i]) || Math.abs(g.uv[i]) > 40) bad++; assert.equal(bad, 0, n + ' 깨진 값');
    for (const [I, c] of [[g.i, g.ni], [g.i2, g.n2]]) for (let i = 0; i < c; i++) if (I[i] >= g.n) assert.fail(n + ' 색인');
    for (let i = 0; i < g.n; i++) { const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2]; if (x > A + .3 && x < B - .3 && z > C + .3 && z < D - .15 && y > .06 && y < 5) assert.fail(`${n} 이 학교 안에 (${x}, ${y}, ${z})`); if (y < -.2) assert.fail(n + ' 땅속 ' + y); } }
});
test('면은 바깥을 본다: 저장한 법선 = 감긴 방향, 뒤만 보이는 벽은 만들지 않았다', () => {
  for (const [n, g] of all) { let flip = 0, hid = 0, cnt = 0; for (let k = 0; k < g.ni; k += 3) { const [a, b, c] = [g.i[k], g.i[k + 1], g.i[k + 2]].map(i => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]]), u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], i = g.i[k] * 4, d = N[0] * g.nr[i] + N[1] * g.nr[i + 1] + N[2] * g.nr[i + 2]; cnt++; if (d < -1e-4) flip++; if (Math.abs(g.nr[i + 1]) < 20) { const nx = g.nr[i], nz = g.nr[i + 2]; if (nx * ((nx > 0 ? B : A) - a[0]) + nz * ((nz > 0 ? D : C) - a[2]) < -1) hid++; } } assert.ok(flip < cnt * .002, `${n} 뒤집힌 면 ${flip}/${cnt}`); if (!/^(base:S|far)/.test(n)) assert.ok(hid < cnt * .02, `${n} 안 보이는 면 ${hid}/${cnt}`); }
});
test('앞줄 창은 벽보다 안쪽에 있다 (그린 창이 아니라 깊이)', () => {
  const g = T.base.S1a, front = 86.5; let deep = 0, flat = 0; for (let i = 0; i < g.n; i += 4) if (g.t[i * 4 + 2] > 20000 && g.nr[i * 4 + 2] < -100 && g.p[i * 3 + 1] > 3.4) { const z = g.p[i * 3 + 2]; if (z > front + .08 && z < front + 2) deep++; else if (z > front - .02 && z <= front + .08) flat++; } assert.ok(deep > 40, '안쪽 유리 ' + deep); assert.equal(flat, 0);
});
test('밤에 켠 창 · 간판은 아틀라스의 밤 칸을 읽고, 일부만 켜져 있다', () => {
  const inCell = (u, v) => { const x = u * ATLAS.w, y = (1 - v) * ATLAS.h; return Object.entries(CELL).find(([, [a, b, w, h]]) => x >= a - .1 && x <= a + w + .1 && y >= b - .1 && y <= b + h + .1)?.[0]; }; let on = 0, off = 0; const seen = new Set();
  for (const g of Object.values(T.base)) for (let i = 0; i < g.n; i += 4) if (g.t[i * 4 + 2] > 20000) { if (g.g[i * 4 + 3] > 20) { on++; const c = inCell((g.uv[i * 2] + g.uv[i * 2 + 4]) / 2 + g.t[i * 4] / 32767, (g.uv[i * 2 + 1] + g.uv[i * 2 + 5]) / 2 + g.t[i * 4 + 1] / 32767); if (!c) assert.fail('밤 칸을 벗어남'); seen.add(c); assert.ok(/^(wn|nn|n_|ribbonN|officeN|blindN|shut2|church|s_)/.test(c), c); } else off++; }
  assert.ok(on / (on + off) > .1 && on / (on + off) < .5, '켜진 비율 ' + on / (on + off)); assert.ok(seen.size > 14, '불 켠 창 종류 ' + seen.size);
});
test('가로등 불빛이 길 · 벽에 구워졌다 (주황 · 가까울수록 밝다)', () => {
  const g = T.base.N0a, L = T.roadLamps.filter(l => l[2] < -100 && l[0] > -60 && l[0] < 0), near = [], away = []; for (let i = 0; i < g.n; i++) { const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2]; if (Math.abs(y - .005) > .003) continue; const d = Math.min(...L.map(l => Math.hypot(l[0] - x, l[2] - z))); (d < 5 ? near : d > 10 ? away : []).push(g.g.slice(i * 4, i * 4 + 3)); } const m = (a, k) => a.reduce((s, v) => s + v[k], 0) / a.length; assert.ok(near.length && away.length && m(near, 0) > m(away, 0) * 1.6); assert.ok(m(near, 0) > m(near, 2) * 3);
});
test('아틀라스: 파일 크기 · 칸이 겹치지 않고 그림 안에 있다 · 띠 32m 되풀이', () => {
  const b = fs.readFileSync(new URL('../assets/tex/town_atlas.webp', import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); const k = b.toString('latin1', 12, 16), w = k === 'VP8 ' ? b.readUInt16LE(26) & 0x3fff : (b.readUIntLE(24, 3) + 1), h = k === 'VP8 ' ? b.readUInt16LE(28) & 0x3fff : (b.readUIntLE(27, 3) + 1); assert.deepEqual([w, h], [ATLAS.w, ATLAS.h]); assert.ok(b.length < 1.5e6);
  const R = Object.entries(CELL).map(([n, [x, y, w, h]]) => [n, x, y, x + w, y + h]), end = Math.max(...Object.values(STRIP).map(s => s[0] + s[1])); for (const [n, a, b2, c, d] of R) { assert.ok(a >= 0 && c <= ATLAS.w && b2 >= end && d <= ATLAS.h, n); for (const [m, e, f, g, h2] of R) if (m !== n && a < g && c > e && b2 < h2 && d > f) assert.fail(n + ' x ' + m); } assert.equal(ATLAS.w / ATLAS.wrap, 64);
});
test('무게: v573 보다 그리기 횟수 · 재질이 늘지 않고, 텍스처 +6MB 안, 저사양은 뒷줄 · 잔손질 · 잔 부재를 끈다', () => {
  const M = install('mid'), L = install('low'), tris = o => Math.min(o.geometry.drawRange.count, o.geometry.index.count) / 3, vis = r => { const a = []; r.root.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLineSegments) && !o.isInstancedMesh) a.push(o); }); return a; };
  for (const [r, k] of [[M, 'mid'], [L, 'low']]) { SET.quality = k; r.camera.position.set(0, 1.62, 40); r.tick(); } const m = vis(M), l = vis(L); assert.ok(m.length <= 45 && l.length <= 20, `${m.length} · ${l.length}`); assert.ok(M.info.texBytes <= 45 * 1048576 && L.info.texBytes <= 13 * 1048576); assert.ok(M.info.tris < 320000);
  assert.ok(!l.some(o => /_detail$|d_props$/.test(o.name)), '저사양에 뒷줄 · 잔손질이 보임'); const q = a => a.filter(o => /[ab]_props$/.test(o.name)).reduce((s, o) => s + tris(o), 0); assert.ok(q(l) < q(m) * .9, '저사양 잔 부재 ' + q(l) / q(m));
  assert.ok(M.root.userData.noBatch && M.root.userData.rbKeep && M.root.userData.noCull, '늦은 배칭 · 실내 컬링 · 안개 컬링은 안 받는다 (거리는 스스로 정한다)');
  const mats = new Set(); M.root.traverse(o => { if (o.material?.userData?.town) mats.add(o.material); }); assert.equal(new Set([...mats].map(x => x.customProgramCacheKey())).size, 1); let lights = 0; M.scene.traverse(o => { if (o.isLight) lights++; }); assert.equal(lights, 0, '진짜 조명은 없다');
});
test('밤낮: 해가 있으면 창 · 가로등 · 젖은 길이 꺼지고, 지하 · 옛 건물 안(4~7층 번호)에서는 통째로 꺼진다', () => {
  const r = install('mid'); r.camera.position.set(0, 1.62, 67); r.tick(); assert.equal(TU.night.value, 1); const pool = r.root.children.find(o => o.name === 'hood_pools'); assert.ok(pool.material.color.r > .9); const c = pool.geometry.attributes.color.array; assert.ok(c.some(v => v > .1)); r.st.day = .92; r.tick(); assert.equal(TU.night.value, 0); assert.equal(pool.material.color.r, 0); r.st.floor = 5; r.tick(); assert.equal(r.root.visible, false); r.st.floor = 0; r.st.day = 0; r.tick(); assert.equal(r.root.visible, true);
});
test('젖은 길 반사는 차도 밖(보도 · 학교 담 안)으로 나가지 않는다', () => {
  const r = install('mid'), p = r.root.children.find(o => o.name === 'hood_pools').geometry.attributes.position; for (const [x, y, z] of [[0, 1.6, 67], [0, 13, 0], [100, 9, -60], [-97, 5, -42], [11, 1.6, 77]]) { r.camera.position.set(x, y, z); r.tick(2); const C2 = r.root.children.find(o => o.name === 'hood_pools').geometry.attributes.color; for (let i = 0; i < p.count; i++) { if (!C2.getX(i)) continue; const X = p.getX(i), Z = p.getZ(i), S = Z > 72 && Z < 83.4, E = X > 115.4 && X < 128.1, N = Z < -109.4 && Z > -122.1, W = X < -114.4 && X > -127.1; assert.ok(Number.isFinite(X + Z) && (S || E || N || W), `${X} ${Z}`); } }
});
test('실제 게임(점검용 window.__g 없음)에서도 낮 · 층 · 안팎을 안다: game.js 가 건네는 view 로만', async () => {
  const src = fs.readFileSync(new URL('../neighborhood2008.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(src, /__g\b/); assert.equal(typeof window.__g, 'undefined');
  const r = install('mid'), vis = () => { const a = []; r.root.traverseVisible(o => { if (/_(props|detail)$|far_apts/.test(o.name)) a.push(o.name); }); return a; };
  r.scene.fog = new THREE.FogExp2(0x05070d, .042); r.st.inside = true; r.camera.position.set(4, 8.9, 8); r.tick(); const mid = vis(); assert.ok(mid.includes('hood_S0a_props') && mid.includes('hood_S1a_props') && mid.includes('hood_far_apts'), '복도 창밖에 길 건너 건물이 있다: ' + mid); assert.ok(!mid.some(n => /_detail$/.test(n)), '건물 안에서는 잔손질을 안 그린다');
  r.st.q = 'low'; r.tick(); assert.ok(!vis().some(n => /_props$/.test(n)), '자동으로 낮음이 되면(SET 은 그대로) 건물 안에서 먼 구역을 뺀다: ' + vis()); r.st.inside = false; r.tick(); assert.ok(vis().includes('hood_S0a_props'));
});
test('젖은 길 계산은 카메라가 움직여도 새 배열 · 버퍼를 만들지 않는다 (같은 버퍼에 덮어쓴다)', () => {
  const r = install('mid'), g = r.root.children.find(o => o.name === 'hood_pools').geometry, a = g.attributes.position.array; r.tick(); const v = g.attributes.position.version; r.camera.position.set(3, 1.6, 60); r.tick(1); assert.equal(g.attributes.position.array, a); assert.ok(g.attributes.position.version > v); const w = g.attributes.position.version; r.tick(5); assert.equal(g.attributes.position.version, w, '가만히 있으면 다시 올리지 않는다');
});
