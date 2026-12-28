import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// 이야기 단서 게시판 다섯 장은 언제나 걸린다: 정해 둔 벽(invAnchors.js)이 가구 · 벽걸이 · 창 · 튀어나온 마감과 겹치지 않고, 그 앞에 설 수 있다
const { build } = await import('../tools/rooms/plan.mjs'), THREE = await import('../vendor/three.module.js'), { MODEL_BOUNDS } = await import('../modelBounds.js'), { INV_AT, invAnchor } = await import('../invAnchors.js');
const g = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'), b = build('main'), FH = b.spec.FH;
b.root.position.set(0, 0, 0); b.root.rotation.set(0, 0, 0); b.root.updateMatrixWorld(true); const L = { props: b.props, models: b.models, toWorld: (x, z) => [x, z] };
const hits = (a, q) => a.x2 > q.x1 && a.x1 < q.x2 && a.y2 > q.y1 && a.y1 < q.y2 && a.z2 > q.z1 && a.z1 < q.z2;
const modelBox = m => { const B = MODEL_BOUNDS[m.name]; if (!B) return null; const v = m.v || [m.s || 1, m.s || 1, m.s || 1], c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), X = [], Z = []; for (const x of [B[0] * v[0], B[3] * v[0]]) for (const z of [B[2] * v[2], B[5] * v[2]]) { X.push(m.x + x * c + z * s); Z.push(m.z - x * s + z * c); } return { x1: Math.min(...X), x2: Math.max(...X), z1: Math.min(...Z), z2: Math.max(...Z), y1: m.y + B[1] * v[1], y2: m.y + B[4] * v[1] }; };

test('게시판마다 자리가 있고 게임이 그 자리를 먼저 쓴다', () => {
  const ids = [...g.slice(g.indexOf('const INV_BOARDS'), g.indexOf('function boardTex')).matchAll(/id: '(inv_\w+)'/g)].map(m => m[1]); assert.deepEqual(Object.keys(INV_AT).sort(), ids.sort());
  assert.match(g, /let sp = invAnchor\(b, B\.id\)/); for (const id of ids) assert.ok(invAnchor(L, id), id);
  const old = build('main', '?norooms'); assert.equal(invAnchor({ props: old.props, models: old.models, toWorld: L.toWorld }, 'inv_library'), null, '배치표를 쓰지 않으면 예전 방식');
});

test('게시판 자리: 모형 · 창 · 튀어나온 마감과 겹치지 않고 바로 앞에 설 수 있다', () => {
  const bad = [], A = new THREE.Vector3(), S = Object.keys(INV_AT).map(id => { const s = invAnchor(L, id), y = INV_AT[id][1] * FH, [lx, lz, nx, nz] = s.local, w = .76; return { id, y, s, area: { x1: Math.min(lx - nx * .012, lx + nx * .22) - Math.abs(nz) * w, x2: Math.max(lx - nx * .012, lx + nx * .22) + Math.abs(nz) * w, z1: Math.min(lz - nz * .012, lz + nz * .22) - Math.abs(nx) * w, z2: Math.max(lz - nz * .012, lz + nz * .22) + Math.abs(nx) * w, y1: y + 1.06, y2: y + 2.04 }, px: lx + nx * .75, pz: lz + nz * .75 }; });
  for (const q of S) { for (const m of b.models) { const B = modelBox(m); if (B && hits(q.area, B)) bad.push(`${q.id} × ${m.name}`); }
    const st = b.col.find(c => !c.door && c.y1 < q.y + 1.2 && c.y2 > q.y + .3 && q.px > c.x1 - .18 && q.px < c.x2 + .18 && q.pz > c.z1 - .18 && q.pz < c.z2 + .18); if (st) q.blocked = st; }
  let wall = new Map(); b.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, glass = /glass|trc/i.test((o.material && o.material.name || '') + o.name);
    for (let i = 0; i < n; i += 3) { const t = { x1: 9e9, x2: -9e9, y1: 9e9, y2: -9e9, z1: 9e9, z2: -9e9 }; for (let k = 0; k < 3; k++) { A.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); t.x1 = Math.min(t.x1, A.x); t.x2 = Math.max(t.x2, A.x); t.y1 = Math.min(t.y1, A.y); t.y2 = Math.max(t.y2, A.y); t.z1 = Math.min(t.z1, A.z); t.z2 = Math.max(t.z2, A.z); }
      for (const q of S) { if (hits(q.area, t)) bad.push(`${q.id} × 마감 ${o.name}`); if (glass) { const e = .3, a = { ...q.area, x1: q.area.x1 - e * Math.abs(q.s.local[2]), x2: q.area.x2 + e * Math.abs(q.s.local[2]), z1: q.area.z1 - e * Math.abs(q.s.local[3]), z2: q.area.z2 + e * Math.abs(q.s.local[3]) }; if (hits(a, t)) bad.push(`${q.id} × 창 ${o.name}`); } } } });
  assert.deepEqual([...new Set(bad)], []);
  // 읽는 자리(벽에서 75cm, 손 닿는 거리 1.6m) 가까이에 설 바닥이 있다
  for (const q of S) { let ok = false; for (let a = -1; a <= 1; a += .1) for (let d = .4; d <= 2; d += .1) { const [lx, lz, nx, nz] = q.s.local, x = lx + nx * d + nz * a, z = lz + nz * d + nx * a; if (Math.hypot(x - q.px, z - q.pz) > 1.4) continue; if (!b.col.some(c => !c.door && c.y1 < q.y + 1.6 && c.y2 > q.y + .3 && x > c.x1 - .28 && x < c.x2 + .28 && z > c.z1 - .28 && z < c.z2 + .28)) ok = true; } assert.ok(ok, q.id + ' 앞에 설 곳이 없다'); }
});
