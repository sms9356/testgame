import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 본관 · 별관 배치 회귀 (v532 배치 감사): 실제 buildMainBuilding() 을 노드에서 지어 배치 데이터로 규칙을 잰다
//   문 앞뒤 통로 · 계단실 · 엘리베이터 승강장 비움 / 모델이 벽을 뚫지 않음 / 바닥에 서는 모델은 바닥이나 받침 윗면에 선다
//   (예전: 계단실 방화문 앞 화분 14 · 방화문 여닫이 안 소화기 7 · 화장실 문 앞 미끄럼 주의 · 회의실 화분 6cm 박힘 · 서고 상자 선반 밖)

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

// 상자 형상 기록: box() 는 BoxGeometry 를 만들어 제자리로 옮긴다 → 옮긴 자리 = 받침 윗면 후보 (받침 판 · 선반 판 · 탁자 상판)
const THREE = await import('../vendor/three.module.js');
const BOXES = []; const tr0 = THREE.BufferGeometry.prototype.translate;
THREE.BufferGeometry.prototype.translate = function (x, y, z) { const p = this.type === 'BoxGeometry' && this.parameters; if (p && globalThis.__placeRec) BOXES.push({ x1: x - p.width / 2, x2: x + p.width / 2, y1: y - p.height / 2, y2: y + p.height / 2, z1: z - p.depth / 2, z2: z + p.depth / 2 }); return tr0.call(this, x, y, z); };
const { MODEL_BOUNDS } = await import('../modelBounds.js');
const MB = await import('../rebuild/mainBuilding.js');
const RG = await readFile(new URL('../rebuildGame.js', import.meta.url), 'utf8');
const OPT = {
  MAIN: { southEntry: true, roofStair: true, centerStair: 'east', bridge: true, noClues: true },
  ANX: { spec: MB.ANNEX_SPEC, plan: MB.ANNEX_PLAN, x: -3, z: -20, ry: Math.PI, bridge: true, endExits: true, name: 'REBUILD_ANNEX', label: '별관', prefix: '', signText: '서린고 별관 · 예술 실습동', noLib: true, classLabel: (f, n) => `3학년 ${n + 5}반` },
};
const B = {}, si0 = globalThis.setInterval;
globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };   // 복도 시계 1초 틱: 테스트 프로세스를 붙잡지 않게
for (const k in OPT) { BOXES.length = 0; globalThis.__placeRec = true; const b = MB.buildMainBuilding(OPT[k]); globalThis.__placeRec = false; B[k] = { b, boxes: BOXES.slice() }; }
THREE.BufferGeometry.prototype.translate = tr0; globalThis.setInterval = si0;

const ov = (a, b) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), oz = (a, b) => Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1), oy = (a, b) => Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
const hit = (a, b, e = .03) => oy(a, b) > .05 && ov(a, b) > e && oz(a, b) > e;
const fp = m => { const v = MODEL_BOUNDS[m.name]; if (!v) return null; const s = m.s || 1, [sx, sy, sz] = m.v || [s, s, s], c = Math.cos(m.ry || 0), sn = Math.sin(m.ry || 0), xs = [], zs = [];
  for (const x of [v[0], v[3]]) for (const z of [v[2], v[5]]) { xs.push(m.x + sx * x * c + sz * z * sn); zs.push(m.z - sx * x * sn + sz * z * c); }   // v: 축마다 다른 배율 (rmRow)
  return { x1: Math.min(...xs), x2: Math.max(...xs), z1: Math.min(...zs), z2: Math.max(...zs), y1: m.y + sy * v[1], y2: m.y + sy * v[4] }; };
// 복도 문틀(v571)은 문을 둘러싼 ㅁ자라 몸은 양쪽 문설주(62mm)뿐이다 — 통째 상자로 재면 문구멍까지 막힌 것으로 센다
const solid = o => /SM_FAC_[MA]FRM$/.test(o.m.name) ? [{ ...o.a, x2: o.a.x1 + .062 }, { ...o.a, x1: o.a.x2 - .062 }] : [o.a];
const parts = b => {
  const walls = b.col.filter(c => !c.door && c.y2 - c.y1 >= 2.4 && Math.min(c.x2 - c.x1, c.z2 - c.z1) <= .45 && Math.max(c.x2 - c.x1, c.z2 - c.z1) >= .9), W = new Set(walls);
  const furn = b.col.filter(c => !W.has(c) && !c.door && c.y2 - c.y1 < 2.4 && Math.max(c.x2 - c.x1, c.z2 - c.z1) < 8);
  const models = b.models.map(m => ({ m, a: fp(m) })).filter(o => o.a);
  return { walls, furn, models, things: [...furn.map(a => ({ a, n: `충돌 상자 ${[a.x1, a.x2, a.z1, a.z2].map(v => v.toFixed(2))}` })), ...models.filter(o => (o.a.x2 - o.a.x1) * (o.a.z2 - o.a.z1) >= .04).flatMap(o => solid(o).map(a => ({ a, n: o.m.name, m: o.m })))] };
};
const where = (k, b, x, z, f) => { const r = b.props.find(r => r.kind === 'room' && r.floor === f && x > r.x1 - .05 && x < r.x2 + .05 && z > r.z1 - .05 && z < r.z2 + .05); return `${k} ${f + 1}F ${r ? r.label : '복도'} (${x.toFixed(2)}, ${z.toFixed(2)})`; };

test('배치 회귀: rebuildGame 과 같은 옵션으로 본관 · 별관을 짓는다', () => {
  assert.match(RG, /buildMainBuilding\(\{ southEntry: true, roofStair: true, centerStair: 'east', bridge: true, noClues: true \}\)/);
  assert.match(RG, /buildMainBuilding\(\{ spec: ANNEX_SPEC, plan: ANNEX_PLAN, x: -3, z: -20, ry: Math\.PI, bridge: true, endExits: true, name: 'REBUILD_ANNEX'/);
  for (const k in B) { assert.ok(B[k].b.doors.length > 40 && B[k].b.models.length > 80 && B[k].boxes.length > 1000, k + ' 빌드 데이터'); }
});

// 문 (여닫이 · 미닫이 · 방화문): 문폭 - 0.1 × 양쪽 0.85m · 높이 0.1 ~ 1.8m 를 모델 · 가구 충돌 상자가 3cm 넘게 가리지 않는다
//   예외 1건: 별관 1층 음악실 앞문 안쪽 의자 걸이 6cm (서쪽 벽 칠판 · 교탁 사이에 옮길 자리 없음 — 디자인 판단 대기)
const DOOR_OK = [{ B: 'ANX', label: '음악실 앞문', max: .07 }];
test('배치 회귀: 문 앞뒤 0.85m 통로를 가구가 막지 않는다', () => {
  const bad = [];
  for (const k in B) { const { b } = B[k], { things } = parts(b), FH = b.spec.FH;
    for (const d of b.doors) { const x1 = Math.min(d.cx1, d.cx2), x2 = Math.max(d.cx1, d.cx2), z1 = Math.min(d.cz1, d.cz2), z2 = Math.max(d.cz1, d.cz2);
      const along = d.axisZ ? 'z' : 'x', w = along === 'x' ? x2 - x1 : z2 - z1, mid = along === 'x' ? (x1 + x2) / 2 : (z1 + z2) / 2, wc = along === 'x' ? (z1 + z2) / 2 : (x1 + x2) / 2, half = Math.min(w, 2.4) / 2 - .05;
      for (const s of [-1, 1]) { const n1 = s < 0 ? wc - .85 : wc + .1, n2 = s < 0 ? wc - .1 : wc + .85;
        const zone = along === 'x' ? { x1: mid - half, x2: mid + half, z1: n1, z2: n2, y1: d.py + .1, y2: d.py + 1.8 } : { z1: mid - half, z2: mid + half, x1: n1, x2: n2, y1: d.py + .1, y2: d.py + 1.8 };
        for (const t of things) { if (!hit(t.a, zone)) continue; const cut = Math.min(ov(t.a, zone), oz(t.a, zone)), ok = DOOR_OK.find(e => e.B === k && e.label === d.label && cut <= e.max);
          if (!ok) bad.push(`${where(k, b, d.mx, d.mz, Math.round(d.py / FH))} ${d.label || '문'}: ${t.n} ${(cut * 100).toFixed(0)}cm`); } } } }
  assert.deepEqual(bad, []);
});

test('배치 회귀: 계단실 · 엘리베이터 승강장 (문 앞 1.4m) 에 모델이나 가구가 없다', () => {
  const bad = [];
  for (const k in B) { const { b } = B[k], { things, models } = parts(b), FH = b.spec.FH, zN = b.layout.zN;
    for (const s of b.stairwells) { const zone = { ...s, y1: s.f * FH + .05, y2: s.f * FH + 1.9 }; for (const o of models) if (hit(o.a, zone, .05)) bad.push(`${where(k, b, o.m.x, o.m.z, s.f)} 계단실 안 ${o.m.name}`); }
    for (let f = 0; f < b.spec.floors; f++) { const zone = { x1: b.elevX - .8, x2: b.elevX + .8, z1: zN, z2: zN + 1.4, y1: f * FH + .05, y2: f * FH + 1.9 };
      for (const t of things) if (hit(t.a, zone, .05)) bad.push(`${where(k, b, (t.a.x1 + t.a.x2) / 2, (t.a.z1 + t.a.z2) / 2, f)} 승강장 ${t.n}`); } }
  assert.deepEqual(bad, []);
});

test('배치 회귀: 모델이 벽 (층 높이 벽 · 기둥 충돌 상자) 을 4cm 넘게 뚫지 않는다', () => {
  const bad = [];
  for (const k in B) { const { b } = B[k], { walls, models } = parts(b), FH = b.spec.FH;
    for (const { m, a } of models) for (const w of walls) { if (oy(a, w) < .05 || (/XPNL$/.test(m.name) && m.x > w.x1 - .16 && m.x < w.x2 + .16 && Math.abs(m.z - (w.z1 + w.z2) / 2) < .16)) continue;   // 전시 칸막이는 층 높이 충돌 상자가 제 몸이다 (밑동 발이 10cm 더 넓다)
      const p = Math.min(ov(a, w), oz(a, w)); if (ov(a, w) > .04 && oz(a, w) > .04) { bad.push(`${where(k, b, m.x, m.z, Math.round(a.y1 / FH))} ${m.name} ${(p * 100).toFixed(0)}cm`); break; } } }
  assert.deepEqual(bad, []);
});

// 가구 · 설비 모델이 다른 충돌 상자(기둥 · 라디에이터 · 장 · 서가)에 3cm 넘게 파묻히지 않는다
//   자기 충돌 상자(겹친 넓이가 둘 중 작은 쪽의 절반 넘음)는 정상 — 예전: 복도 소화기 52개가 기둥에 4cm · 정수기 기둥 속 9cm · 화분 라디에이터 · 장식장 · 서가 속
const SOLO = ['potted_plant_04', 'WetFloorSign_01', 'korean_fire_extinguisher_01', 'sf_water_cooler', 'sf_vending', 'milk_crate', 'wheelchair_01', 'medical_box', 'drawer_cabinet', 'wooden_bookshelf_worn', 'h133/CLS-014', 'h133/STO-001'];
test('배치 회귀: 설비 · 화분 모델이 기둥이나 다른 가구 충돌 상자에 파묻히지 않는다', () => {
  const bad = [];
  for (const k in B) { const { b } = B[k], { walls, models } = parts(b), FH = b.spec.FH, W = new Set(walls);
    for (const { m, a } of models) { if (!SOLO.includes(m.name)) continue; const am = (a.x2 - a.x1) * (a.z2 - a.z1);
      for (const c of b.col) { if (W.has(c) || c.door || oy(a, c) < .05) continue; const px = ov(a, c), pz = oz(a, c); if (px <= .03 || pz <= .03) continue;
        if (px * pz > .5 * Math.min(am, (c.x2 - c.x1) * (c.z2 - c.z1))) continue;
        bad.push(`${where(k, b, m.x, m.z, Math.round(a.y1 / FH))} ${m.name} ↔ 상자 ${[c.x1, c.x2, c.z1, c.z2].map(v => v.toFixed(2))} ${(Math.min(px, pz) * 100).toFixed(0)}cm`); } } }
  assert.deepEqual(bad, []);
});

// 바닥에 서는 모델: 밑면이 층 바닥 ±3cm, 아니면 받침(충돌 상자 · 형상 상자 · 다른 모델) 윗면 ±4cm 에 닿는다 — 뜨거나 박히지 않는다
//   앵글 선반(SM_RM_RACK)은 4단 판 하나하나가 받침이다 (높이 2.0 에 판 윗면 .228 + .48k — tools/tex/room_kit3.py · 이어 붙인 칸 사이 2cm 틈은 한 판으로 본다)
const rackTops = models => models.filter(o => o.m.name === 'room/SM_RM_RACK').flatMap(({ a }) => [0, 1, 2, 3].map(k => ({ x1: a.x1 - .012, x2: a.x2 + .012, z1: a.z1 - .012, z2: a.z2 + .012, y1: a.y1, y2: a.y1 + (.228 + k * .48) * (a.y2 - a.y1) / 2 })));
const STANDS = ['potted_plant_04', 'WetFloorSign_01', 'korean_fire_extinguisher_01', 'sf_vending', 'sf_sofa', 'sf_water_cooler', 'SchoolDesk_01', 'SchoolChair_01', 'milk_crate', 'wheelchair_01', 'wooden_bookshelf_worn', 'drawer_cabinet', 'medical_box', 'cardboard_box_01', 'h133/CLS-014', 'h133/STO-001', 'h133/ART-001', 'h133/ART-004'];
test('배치 회귀: 바닥에 서는 모델은 바닥이나 받침 윗면에 선다 (뜸 · 박힘 없음)', () => {
  const bad = []; let n = 0;
  for (const k in B) { const { b, boxes } = B[k], { models } = parts(b), FH = b.spec.FH, tops = [...b.col, ...boxes, ...rackTops(models), ...models.map(o => o.a)];
    for (const { m, a } of models) { if (!STANDS.includes(m.name)) continue; n++;
      const base = a.y1, fy = Math.round(base / FH) * FH, cx = (a.x1 + a.x2) / 2, cz = (a.z1 + a.z2) / 2;
      if (Math.abs(base - fy) <= .03) continue;
      if (tops.some(t => t !== a && Math.abs(t.y2 - base) <= .04 && t.x1 < cx && t.x2 > cx && t.z1 < cz && t.z2 > cz)) continue;
      bad.push(`${where(k, b, m.x, m.z, Math.round(base / FH))} ${m.name} 밑면 ${base.toFixed(3)} (층 ${fy.toFixed(2)})`); } }
  assert.ok(n > 850, '검사한 모델 수 ' + n);   // v565: 배치표 방은 fac 모델을 써서 이 목록의 옛 모델 수가 줄었다
  assert.deepEqual(bad, []);
});

// 선반 · 받침 위 물건: 받침 윗면 안에 다 들어간다 (서고 맨 끝 상자가 선반 끝판을 3cm 넘어 허공에 걸쳤었다) · 같은 자리 같은 모델 두 번 없음
const ON_TOP = ['cardboard_box_01', 'potted_plant_04', 'medical_box'];
test('배치 회귀: 받침 위 물건은 받침 밖으로 삐져나오지 않는다 · 같은 자리 중복 없음', () => {
  const bad = [];
  for (const k in B) { const { b, boxes } = B[k], { models } = parts(b), FH = b.spec.FH, tops = [...b.col, ...boxes, ...rackTops(models)], seen = new Set();
    for (const { m, a } of models) { const id = [m.name, m.x, m.y, m.z].map(v => (typeof v === 'number' ? Math.round(v * 50) : v)).join(); if (seen.has(id)) bad.push(`${k} 중복 ${m.name} (${m.x.toFixed(2)}, ${m.z.toFixed(2)})`); seen.add(id);
      if (!ON_TOP.includes(m.name) || Math.abs(a.y1 - Math.round(a.y1 / FH) * FH) <= .03) continue;
      const cx = (a.x1 + a.x2) / 2, cz = (a.z1 + a.z2) / 2, sup = tops.filter(t => Math.abs(t.y2 - a.y1) <= .04 && t.x1 < a.x2 && t.x2 > a.x1 && t.z1 < a.z2 && t.z2 > a.z1);
      if (!sup.some(t => t.x1 < cx && t.x2 > cx && t.z1 < cz && t.z2 > cz)) continue;   // 받침 없음은 위 규칙(뜸 · 박힘)에서 잡는다
      // 발자국 네 모서리 (2cm 안쪽) 가 모두 어떤 받침 윗면 위에 있어야 한다 (긴 선반 판은 4m 토막으로 나뉘어 있어 한 토막만 보면 안 된다)
      const e = .02, off = [[a.x1 + e, a.z1 + e], [a.x1 + e, a.z2 - e], [a.x2 - e, a.z1 + e], [a.x2 - e, a.z2 - e]].filter(([x, z]) => !sup.some(t => x >= t.x1 && x <= t.x2 && z >= t.z1 && z <= t.z2));
      if (off.length) bad.push(`${where(k, b, m.x, m.z, Math.round(a.y1 / FH))} ${m.name} 받침 밖 모서리 ${off.length}`); } }
  assert.deepEqual(bad, []);
});
