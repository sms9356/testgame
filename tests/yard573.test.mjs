// 조회대 · 관중석 (v573): 자리 · 단 높이 · 걸어 오르기 · 옛 모형이 남지 않았는가
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
globalThis.document ||= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => ({})), set: (o, k, v) => { o[k] = v; return true; } }) }) };
const Y = await import('../yardPlan.js'), { buildYard, STRIP } = await import('../yardStand.js'), { NET, LAMPS } = await import('../streetPlan.js'), THREE = await import('../vendor/three.module.js'), src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, '');
const { PODIUM: P, STAND: S } = Y, C = Y.yardColliders(), UP = .34;
// 게임 규칙(game.js collide · supportAt)으로 한 걸음 6 cm 씩 걷는다
const walk = (path, foot = 0) => { let [x, z] = path[0]; for (const [tx, tz] of path.slice(1)) { const n = Math.ceil(Math.hypot(tx - x, tz - z) / .06), x0 = x, z0 = z; for (let i = 1; i <= n; i++) { x = x0 + (tx - x0) * i / n; z = z0 + (tz - z0) * i / n; for (const c of C) { if (c.h != null && c.h <= foot + UP) continue; if (c.y0 != null && foot + 1.5 < c.y0) continue; const dx = x - Math.max(c.x1, Math.min(c.x2, x)), dz = z - Math.max(c.z1, Math.min(c.z2, z)); if (dx * dx + dz * dz < .32 * .32) return { ok: false, x, z, foot, c }; } let s = 0; for (const c of C) if (c.h != null && c.h <= foot + UP && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1) s = Math.max(s, c.h); foot = s; } } return { ok: true, foot }; };
test('조회대는 운동장 긴 변 가운데 축에, 관중석은 같은 앞줄에 선다 (본관과 트랙 사이)', () => {
  assert.equal((P.x1 + P.x2) / 2, 0); assert.equal(P.z2, S.zF); assert.ok(P.z1 > 13.6 && S.zF < 26.8 - 4, '트랙(z 26.8) 앞에 조회 줄 설 자리'); assert.ok(S.x1 - (P.x2 + Y.stairRun) > 1.5, '계단과 관중석 사이 통로'); assert.ok(S.x2 < 27);
  for (const f of Y.FOOT) for (const r of NET) assert.ok(f[1] <= r[0] || f[0] >= r[1] || f[3] <= r[2] || f[2] >= r[3], '보행로와 겹침 ' + r); for (const l of LAMPS) assert.ok(!Y.inYardFoot(l[0], l[1], .1), '가로등 ' + l);
});
test('양쪽 계단으로 조회대에, 통로로 관중석 맨 윗단까지 걸어 오른다', () => {
  assert.ok(Y.RISE <= UP && S.rise <= UP); for (const d of [-1, 1]) { const r = walk([[d * 5.9, 19.05], [d * 1.6, 19.05], [d * 1.6, 18.2]]); assert.ok(r.ok && Math.abs(r.foot - P.H) < 1e-6, JSON.stringify(r)); }
  for (const [a, b] of S.aisles) for (const x of [a + .3, b - .3]) { const r = walk([[x, 23], [x, 17.5]]); assert.ok(r.ok && Math.abs(r.foot - Y.tierTop(4)) < 1e-6, JSON.stringify(r)); }
  assert.equal(walk([[0, 24], [0, 19]]).ok, false, '앞에서는 못 오른다'); assert.equal(walk([[15, 14], [15, 18]]).ok, false, '뒷벽은 막힌다');
});
test('모형: 재질 다섯 이하 · 삼각형 예산 · 좌표가 자리표 안 · 값이 온전하다', () => {
  const g = buildYard({ LITE: false }), mats = new Set(); let tris = 0; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; mats.add(o.material.name || o.name); const n = o.geometry; tris += (n.index ? n.index.count : n.attributes.position.count) / 3 * (o.count || 1); const b = new THREE.Box3().setFromObject(o); for (const v of [b.min.x, b.max.x, b.min.z, b.max.z]) assert.ok(Number.isFinite(v)); assert.ok(b.min.x > -7 && b.max.x < 24.6 && b.min.z > 15 && b.max.z < 22.2, o.name + JSON.stringify(b)); });
  assert.ok(mats.size <= 5, [...mats].join()); assert.ok(tris > 6000 && tris < 26000, tris); assert.deepEqual(STRIP, Object.assign({}, ...Object.values(JSON.parse(src('tools/yard/strips.json')))));
});
test('저장한 자리: 조회대 · 관중석 위면 그 윗면에, 콘크리트 · 산울타리 속이면 가까운 빈 바닥에 선다', () => {
  const near = (a, b) => Math.abs(a - b) < .35, R = (x, z, c = C) => Y.yardRest(c, x, z); assert.equal(R(0, 30), null, '운동장 한가운데는 그대로');
  const d = R(-1.4, 18.6); assert.deepEqual(d, { x: -1.4, z: 18.6, y: P.H }); const x = (S.aisles[0][0] + S.aisles[0][1]) / 2 - .32, t = R(x, 17.6); assert.ok(t && t.x === x && near(t.y, Y.tierTop(4)), JSON.stringify(t));
  const l = R(Y.LECTERN.x, Y.LECTERN.z); assert.ok(l && l.y === 0 && !Y.inYardFoot(l.x, l.z), '교탁 속이면 땅으로 ' + JSON.stringify(l));
  const hedge = [{ x1: -20, x2: -10, z1: 4, z2: 4.9, h: .9, plant573: true }], h = R(-15, 4.45, hedge); assert.ok(h && h.y === 0 && (h.z > 5.4 || h.z < 3.5), JSON.stringify(h)); assert.equal(R(-15, 8, hedge), null);
  for (let a = P.x1 - 2; a < S.x2 + .3; a += .37) for (let b = 15.7; b < 21.3; b += .31) if (Y.inYardFoot(a, b)) { const q = R(a, b); assert.ok(q, a + ',' + b); assert.ok(!C.some(c => q.x > c.x1 - .19 && q.x < c.x2 + .19 && q.z > c.z1 - .19 && q.z < c.z2 + .19 && !(c.h != null && c.h <= q.y + UP) && !(c.y0 != null && q.y + 1.5 < c.y0)), '아직 끼어 있다 ' + a + ',' + b); }
});
test('옛 단상 · 관중석 · 깃대 코드가 없고, 지도 · 게임이 자리표를 읽는다', () => {
  const w = src('world.js'), g = src('game.js'), m = src('map.js'); assert.match(w, /buildYard\(/); assert.match(w, /yardColliders\(\)/); assert.match(g, /from '\.\/yardPlan\.js/); assert.match(m, /PODIUM/); assert.match(m, /STAND/); assert.doesNotMatch(src('facilityDetail2.js'), /function grounds\(/);
  assert.ok(Math.abs(Y.MIC.x) < 3.2 && Y.MIC.z > P.z1 && Y.MIC.z < P.z2, '마이크는 조회대 위');
});
