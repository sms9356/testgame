import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
// 구역별 환경광의 '불 켠 곳' 판정을 실제 본관 · 별관 · 시설 등 자리로 잰다: 벽 너머 불 켠 방 때문에 캄캄한 방 · 복도가 밝은 환경맵을 받으면 안 된다 (환경광 확산이 .029 → .056)
// ── 그리기 없는 최소 DOM (buildingPlacement.test.mjs 와 같은 방식) ──
const noop = () => {}, ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }),
  createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createConicGradient: () => ({ addColorStop: noop }), createPattern: () => ({ setTransform: noop }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = {}; this.width = 300; this.height = 150; this.dataset = {}; } getContext(k) { return k === '2d' ? (this._c || (this._c = ctx2d(this))) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} appendChild(c) { return c; } }
globalThis.document ??= { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), documentElement: new El('html'), addEventListener: noop, querySelector: () => null, getElementById: () => null };
globalThis.window ??= globalThis; globalThis.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop }; globalThis.Image ??= class extends El { constructor() { super('img'); } }; globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };
const MB = await import('../rebuild/mainBuilding.js'), { lumAround, rbSpace, facSpace, pickZone } = await import('../envZones.js');
const MAIN = MB.buildMainBuilding({ southEntry: true, roofStair: true, centerStair: 'east', bridge: true }), ANX = MB.buildMainBuilding({ spec: MB.ANNEX_SPEC, plan: MB.ANNEX_PLAN, x: -3, z: -20, ry: Math.PI, bridge: true, endExits: true, name: 'REBUILD_ANNEX', label: '별관', prefix: '', signText: '서린고 별관 · 예술 실습동', noLib: true, classLabel: (f, n) => `3학년 ${n + 5}반` }); globalThis.setInterval = si0;
const BLD = [MAIN, ANX], FH = 3.6, K = 1.6 * .86;
const lamps = BLD.flatMap(b => b.lights.map(l => { const [x, z] = b.toWorld(l.x, l.z); return { position: { x, y: l.y, z }, distance: 9, intensity: 0, sp: rbSpace(BLD, x, z, Math.floor(l.y / FH)) }; }));
const set = f => { for (const l of lamps) l.intensity = f(l) ? K : 0; };
const lit = (x, z, f, was = false) => { const here = rbSpace(BLD, x, z, f); return pickZone({ floor: 0, lum: lumAround(lamps, x, f * FH + 1.6, z, l => l.sp === here, 3) }, { lit: was }).zone === 'class'; };
// 방마다 · 복도마다 0.6m 이상 벽에서 떨어진 격자점
const rooms = [], halls = [];
for (const b of BLD) for (let f = 0; f < b.spec.floors; f++) { const grid = r => { const o = []; for (let x = r.x1 + .6; x <= r.x2 - .6; x += 1) for (let z = r.z1 + .6; z <= r.z2 - .6; z += .8) o.push(b.toWorld(x, z)); return o; };
  for (const r of b.props) if (r.kind === 'room' && !r.exit && r.floor === f && r.z1 > .05) { const [x, z] = b.toWorld((r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2); rooms.push({ f, label: b.name + ' ' + f + ' ' + r.label, sp: rbSpace(BLD, x, z, f), pts: grid(r) }); }
  halls.push({ f, b, pts: grid({ x1: -b.layout.L / 2, x2: b.layout.L / 2, z1: b.layout.zN, z2: 0 }) }); }
const share = (r, was) => r.pts.filter(q => lit(...q, r.f, was)).length / r.pts.length;

test('본관 · 별관: 불 꺼진 방은 나머지가 모두 켜져 있어도 어두운 구역이다 (방 안 모든 자리)', () => {
  assert.ok(rooms.length >= 50 && lamps.length > 500 && rooms.every(r => lamps.some(l => l.sp === r.sp)), `방 ${rooms.length} · 등 ${lamps.length}`);
  for (const r of rooms) { set(l => l.sp !== r.sp); assert.equal(share(r), 0, r.label); assert.equal(share(r, true), 0, r.label + ' (켜져 있던 방)'); }
});
test('본관 · 별관: 불 꺼진 복도는 교실을 하나만 켜도, 모두 켜도 어두운 구역이다', () => {
  set(l => !l.sp.endsWith('트인 곳')); for (const h of halls) assert.equal(share(h, true), 0, `${h.b.name} ${h.f}층 복도 · 모든 방 켬`);
  for (const r of rooms) { set(l => l.sp === r.sp); for (const h of halls) if (h.f === r.f) assert.equal(share(h), 0, r.label + ' 만 켬'); }
});
test('본관 · 별관: 제 불을 켠 방과 복도는 불 켠 구역이다', () => {
  for (const r of rooms) { set(l => l.sp === r.sp); assert.ok(share(r) > .9, `${r.label} ${share(r).toFixed(2)}`); assert.ok(share(r, true) > .95, r.label); }
  set(l => l.sp.endsWith('트인 곳')); for (const h of halls) assert.ok(share(h) > .99, `${h.b.name} ${h.f}층 복도 ${share(h)}`);
  set(() => false); for (const r of rooms) assert.equal(share(r, true), 0);
});

// 캠퍼스 시설: 층 등 풀은 가까운 넉 점(벽을 보지 않고 고른다)만 켠다. game.js 의 ezSpace 를 그대로 떼어 실제 설계 데이터로 돌린다
const g = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
test('시설(학생회관 · 도서관 · 급식실 · 체육관 · 수영장 · 대강당 · 역사관 · 천문관): 꺼진 방은 켠 옆방 때문에 밝아지지 않고, 켠 방은 밝다', async () => {
  const src = g.match(/function ezSpace\(x, z, f\) \{[\s\S]*?\n\}/)[0], Z0 = { cx: 0, cz: 0, W: 60, D: 60 }, out = [];
  for (const [id, file] of [['union', 'unionPlan'], ['library', 'libraryPlan'], ['cafe', 'cafePlan'], ['gym', 'gymPlan'], ['pool', 'poolPlan'], ['aud', 'audPlan'], ['hist', 'histPlan'], ['astro', 'astroPlan']]) { const PL = await import(`../${file}.js`), hall = /gym|pool|aud/.test(id);
    const sp = new Function('facHere', 'RBG', 'facZoneAt', 'facSpace', src + '; return ezSpace;')((x, z) => { const r = hall && (PL.roomAt(x, z) || PL.roomAt(x, z, .25)); return r ? { bld: id, id: r.id } : null; }, null, () => [id, Z0], facSpace);
    const L = PL.LIGHTS.flatMap(q => q.lamps.map(([x, z]) => ({ position: { x, y: (q.lvl || 0) * FH + (q.hi ? 4.6 : Math.min(q.y || 2.7, 6.9) - .55), z }, distance: 12, sp: sp(x, z, q.lvl || 0) })));
    for (const r of PL.ROOMS) { const f = r.lvl || 0, me = sp((r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2, f), pts = [], big = hall && /^(hall|stg)$/.test(r.id); if (!L.some(l => l.sp === me)) continue; for (let x = r.x1 + .5; x <= r.x2 - .5; x += 1) for (let z = r.z1 + .5; z <= r.z2 - .5; z += 1) pts.push([x, z]);
      const at = (on, x, z) => { const y = f * FH + (r.y || 0) + 1.6, near = L.filter(on).map(l => [Math.hypot(l.position.x - x, l.position.z - z, (l.position.y - y - .6) * .75), l]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => ({ ...q[1], intensity: 7 * .86 })); return pickZone({ floor: 0, lum: lumAround(near, x, y, z, l => l.sp === me, ...(big ? [2, .4, 9] : [])) }, {}).lit; };
      const off = pts.filter(q => at(l => l.sp !== me, ...q)).length, on = pts.filter(q => at(l => l.sp === me, ...q)).length / pts.length; assert.equal(off, 0, `${id} ${r.id}: 꺼진 방`); out.push([+on.toFixed(2), id + ' ' + r.id]); } }
  out.sort((a, b) => a[0] - b[0]); if (process.env.SHOW) console.log(out.length, out.slice(0, 25)); assert.ok(out.length > 60 && out[0][0] > .5 && out.reduce((a, q) => a + q[0], 0) / out.length > .9, JSON.stringify(out.slice(0, 5)));
});
test('배선: envZoneTick 은 지금 선 공간의 등만 센다 · 지하 계단실은 지하로 친다', () => {
  const t = g.slice(g.indexOf('function envZoneTick'), g.indexOf('function updateLighting(dt)'));
  assert.match(t, /lumAround\(RBG\.lamps, P\.x, y, P\.z, l => ezLampSpace\(l\) === here, 3\)/); assert.match(t, /lumAround\(pool,[^\n]*ezLampSpace\(l\) === here/); assert.match(t, /floor: inB1Stair\(\) \? 4 : P\.floor/);
});
