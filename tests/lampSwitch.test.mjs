import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// v572: 꺼진 등 덮개는 등 모양 그대로(검은 네모 금지) · 복도 스위치는 복도 양 끝과 가운데에서 손이 닿는다 · 하부벽 색은 복도와 방이 같다
const { build } = await import('../tools/rooms/plan.mjs'), THREE = await import('../vendor/three.module.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), V = '?v=' + /VERSION\s*=\s*['"]?(\d+)/.exec(read('version.js'))[1];
const { lampCoverGeos, LAMP_OFF } = await import('../lampCover.js' + V), { switchSpots } = await import('../rebuild/corridor08.js' + V), { MODEL_BOUNDS } = await import('../modelBounds.js' + V);
const W = ['main', 'annex'], FH = 3.6, B = Object.fromEntries(W.map(w => { const b = build(w); b.root.position.set(0, 0, 0); b.root.rotation.set(0, 0, 0); b.root.updateMatrixWorld(true); return [w, b]; }));
const boxOf = g => { g.computeBoundingBox(); return g.boundingBox; };
const lampOf = l => ({ position: new THREE.Vector3(l.x, l.y, l.z), userData: { hx: l.a, hz: l.b, tube: l.tube, louver: l.louver, cb: l.cb } });

test('꺼진 등 덮개는 등보다 크지 않고, 방 한가운데 떠 있지 않다', () => {
  for (const w of W) { const lampBoxes = []; B[w].root.traverse(o => { if (o.isMesh && o.name === 'RB_lamp') lampBoxes.push(o); }); assert.ok(lampBoxes.length, w);
    const pos = lampBoxes[0].geometry.attributes.position; let covered = 0;
    for (const l of B[w].lights) { assert.ok('cb' in l || l.tube || l.louver, `${w} 등 모양 기록 없음 ${l.x},${l.y},${l.z}`); const gs = lampCoverGeos(THREE, lampOf(l)); if (l.cb === null) { assert.equal(gs.length, 0); continue; } assert.ok(gs.length, w); covered++;
      for (const g of gs) { const b = boxOf(g), s = b.getSize(new THREE.Vector3()); assert.ok(Math.max(s.x, s.z) < 1.25 && Math.min(s.x, s.z) < .33, `${w} 덮개 크기 ${s.x.toFixed(2)} × ${s.z.toFixed(2)}`);
        let n = 0; for (let i = 0; i < pos.count; i++) if (pos.getX(i) > b.min.x - .01 && pos.getX(i) < b.max.x + .01 && pos.getY(i) > b.min.y - .01 && pos.getY(i) < b.max.y + .01 && pos.getZ(i) > b.min.z - .01 && pos.getZ(i) < b.max.z + .01) n++;
        assert.ok(n >= 4, `${w} 덮개 자리에 발광면이 없다 ${[l.x, l.y, l.z]}`); } }
    assert.ok(covered > 60, w + ' 덮개 ' + covered); }
  const c = new THREE.Color(LAMP_OFF); assert.ok(Math.min(c.r, c.g, c.b) > .6, '꺼진 등은 밝은 유백색');
});

test('복도 스위치: 양 끝 · 계단실 · 가운데 여섯 곳, 벽 위에 있고 가구 · 문 · 게시물에 가리지 않는다', () => {
  for (const w of W) { const b = B[w], S = switchSpots(b); assert.equal(S.length, 6, w); const xs = S.filter(s => /복도|가운데/.test(s.at)).map(s => s.x).sort((p, q) => p - q); assert.ok(xs[0] < -b.layout.L / 2 + 7 && xs.at(-1) > b.layout.L / 2 - 7);
    for (let f = 0; f < b.spec.floors; f++) for (const s of S) { const y = f * FH + 1.2, at = `${w} ${f + 1}층 ${s.at}`, near = { x1: s.x - .06 + Math.min(0, s.nx * .1), x2: s.x + .06 + Math.max(0, s.nx * .1), z1: s.z - .06 + Math.min(0, s.nz * .1), z2: s.z + .06 + Math.max(0, s.nz * .1) };
      const hit = (q, e = 0) => q.x2 > near.x1 + e && q.x1 < near.x2 - e && q.z2 > near.z1 + e && q.z1 < near.z2 - e && (q.y1 ?? 0) < y + .08 && (q.y2 ?? 9) > y - .08;
      for (const d of b.wallDeco) assert.ok(!hit(d), `${at} 벽 장식 ${d.id}`);
      for (const m of b.models) { const q = MODEL_BOUNDS[m.name]; if (!q || Math.hypot(m.x - s.x, m.z - s.z) > 3) continue; const k = m.s || 1, [sx, sy, sz] = m.v || [k, k, k], c = Math.cos(m.ry || 0), n = Math.sin(m.ry || 0), X = [], Z = []; for (const x of [q[0], q[3]]) for (const z of [q[2], q[5]]) { X.push(m.x + x * sx * c + z * sz * n); Z.push(m.z - x * sx * n + z * sz * c); }
        assert.ok(!hit({ x1: Math.min(...X), x2: Math.max(...X), z1: Math.min(...Z), z2: Math.max(...Z), y1: m.y + q[1] * sy, y2: m.y + q[4] * sy }), `${at} 모형 ${m.name}`); }
      // 손이 닿는 자리(70 cm 안)에 설 수 있는가 — 별관 꼭대기 층 계단실은 난간이 있어 살짝 비켜 선다
      const free = (x, z) => !b.col.some(c => !c.off && (c.y1 ?? 0) < y && (c.y2 ?? 9) > f * FH + .3 && x + .2 > c.x1 && x - .2 < c.x2 && z + .2 > c.z1 && z - .2 < c.z2);
      assert.ok([0, -.2, -.4, -.5, .2, .4].some(o => free(s.x + s.nx * .5 + Math.abs(s.nz) * o, s.z + s.nz * .5 + Math.abs(s.nx) * o)), `${at} 앞에 설 수 없다`); } }
});

test('하부벽 재질은 복도와 방 · 계단실이 같다', () => { for (const w of W) { const m = {}; B[w].root.traverse(o => { if (o.isMesh && /^RB_wainC?$/.test(o.name)) m[o.name] = o.material; }); assert.ok(m.RB_wain && m.RB_wainC, w); assert.equal(m.RB_wain, m.RB_wainC, w); } });

test('전기 배선: 여러 스위치가 한 회로를 함께 쓴다', () => { const e = read('electrical.js'), g = read('rebuildGame.js'); assert.match(e, /poses: sw\.poses \|\| \[sw\.pose\]/); assert.match(e, /toggle\(p\.sw\._c, true, p\)/); assert.match(g, /for \(const s of switchSpots\(b\)\)/); assert.doesNotMatch(e, /PlaneGeometry\(1\.3, 1\.3\)/); assert.match(e, /ELEC_switchplates'[^\n]*rbKeep: true, facKeep: true, relaid: true, noCull: true/); });
