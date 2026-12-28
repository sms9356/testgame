import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 본관 교무실 3D 가구 (assets/models/staff · tools/tex/staff_kit.py) + 의자 방향 회귀: 실제 buildMainBuilding() 을 노드에서 켠 채 / 끈 채(?nostaff3d) 지어 비교한다
// ── 그리기 없는 최소 DOM (pass6Build 와 같다) ──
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
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };   // 복도 시계 1초 틱: 테스트 프로세스를 붙잡지 않게
const MB = await import('../rebuild/mainBuilding.js');
const MAIN = { southEntry: true, roofStair: true, centerStair: 'east', bridge: true };
const ANX = { spec: MB.ANNEX_SPEC, plan: MB.ANNEX_PLAN, x: -3, z: -20, ry: Math.PI, bridge: true, endExits: true, name: 'REBUILD_ANNEX', label: '별관', prefix: '', signText: '서린고 별관 · 예술 실습동', noLib: true, classLabel: (f, n) => `3학년 ${n + 5}반` };
const build = (o, q = '') => { globalThis.location.search = q; const b = MB.buildMainBuilding({ ...o }); globalThis.location.search = ''; return b; };
const on = build(MAIN), off = build(MAIN, '?nostaff3d'), anx = build(ANX);
const room = on.props.find(p => p.kind === 'room' && p.type === 'staff' && p.floor === 0) || on.props.find(p => p.kind === 'room' && /교무실/.test(p.label) && p.floor === 0);
const inOffice = m => m.name.startsWith('staff/') && m.y < 3 && m.x > room.x1 - .3 && m.x < room.x2 + .3;   // 회전의자 · 냉장고 · 복합기는 다른 방(roomModels.test.mjs)에서도 쓴다
const STF = on.models.filter(inOffice), NAMES = [...new Set(STF.map(m => m.name))];
const glb = async n => { const b = await readFile(new URL(`../assets/models/${n}.glb`, import.meta.url)); return { j: JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')), kb: b.length / 1024 }; };
const BB = {}; for (const n of NAMES) { const { j } = await glb(n), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } } BB[n] = [lo, hi]; }
const box = m => { const [lo, hi] = BB[m.name], s = m.s || 1, c = Math.cos(m.ry || 0), sn = Math.sin(m.ry || 0), X = [], Z = []; for (const x of [lo[0], hi[0]]) for (const z of [lo[2], hi[2]]) { X.push(m.x + s * (x * c + z * sn)); Z.push(m.z + s * (-x * sn + z * c)); } return { x1: Math.min(...X), x2: Math.max(...X), y1: m.y + s * lo[1], y2: m.y + s * hi[1], z1: Math.min(...Z), z2: Math.max(...Z) }; };
const pen = (a, b) => Math.min(Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1), Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1));
const of = n => STF.filter(m => m.name === 'staff/SM_STF_' + n);

test('교무실 모델: 종류와 개수 · 1층 교무실 안에만 · 끄면(?nostaff3d) 하나도 없다', () => {
  const n = Object.fromEntries(NAMES.map(k => [k.slice(13), STF.filter(m => m.name === k).length]));
  assert.deepEqual(n, { DESK: 16, CHAIR: 25, PC: 16, PHONE: 8, CUP: 8, CLIP: 16, POD: 4, TABLE: 1, MDESK: 1, CABG: 3, CABS: 3, BOXES: 3, SINK: 1, FRIDGE: 1, COPIER: 1 });
  for (const m of STF) { const b = box(m); assert.ok(b.x1 > room.x1 - .012 && b.x2 < room.x2 + .012 && b.z1 > room.z1 && b.z2 < room.z2, `${m.name} 방 밖 ${JSON.stringify(b)}`); }
  assert.equal(off.models.filter(inOffice).length, 0);
});

test('모습만 바뀐다: 조사 지점 자리 · 바닥 가구 충돌 상자 · 앉을 자리 수가 예전 상자 가구와 같다', () => {
  const P = b => b.props.filter(p => p.kind !== 'door').map(p => [p.kind, p.id || p.label, p.x?.toFixed(3), p.z?.toFixed(3), p.floor].join());
  assert.deepEqual(P(on), P(off));
  const C = b => b.col.filter(c => !c.door && c.y1 < .5).map(c => [c.x1, c.x2, c.z1, c.z2, c.y1, c.y2].map(v => v.toFixed(3)).join()).sort();
  assert.deepEqual(C(on), C(off)); assert.equal(on.seats.length, off.seats.length);
  for (const p of on.props) { const q = off.props[on.props.indexOf(p)]; if (p.y != null && q) assert.ok(Math.abs(p.y - q.y) < .03, p.label); }
});

test('서로 파고들지 않는다: 본체 · 전화 · 서류철이 칸막이를 뚫지 않고, 의자가 책상을 뚫지 않는다', () => {
  const bad = [], chk = (A, B, e) => { for (const a of A) for (const b of B) { const p = pen(box(a), box(b)); if (p > e) bad.push(`${a.name} × ${b.name} ${(p * 100).toFixed(1)}cm (${a.x.toFixed(2)}, ${a.z.toFixed(2)})`); } };
  // 칸막이는 십자라 전체 상자 대신 두 판으로 잰다
  const pods = of('POD').flatMap(m => [{ x1: m.x - 1.24, x2: m.x + 1.24, z1: m.z - .018, z2: m.z + .018 }, { x1: m.x - .018, x2: m.x + .018, z1: m.z - .72, z2: m.z + .72 }].map(b => ({ ...b, y1: m.y, y2: m.y + .42 })));
  for (const m of [...of('PC'), ...of('PHONE'), ...of('CUP'), ...of('CLIP')]) for (const b of pods) { const p = pen(box(m), b); if (p > .004) bad.push(`${m.name} 칸막이 ${(p * 100).toFixed(1)}cm`); }
  chk(of('CHAIR'), of('DESK'), .03); chk(of('CHAIR'), of('TABLE'), .03); chk(of('COPIER'), [...of('CABS'), ...of('FRIDGE')], .01); chk(of('SINK'), of('FRIDGE'), .01);
  assert.deepEqual(bad, []);
});

test('의자는 탁자를 본다: 본관 · 별관의 회전의자 · 스툴 가운데 1m 안 탁자를 등지거나 옆으로 앉은 것이 없다', () => {
  const bad = [];
  for (const [k, b] of [['본관', on], ['본관(상자)', off], ['별관', anx]]) { const FH = b.spec.FH, tops = b.col.filter(c => !c.door && c.y2 - c.y1 > .25);
    for (const s of b.seats) { if (!['officeChair', 'stool'].includes(s.kind)) continue; const f = Math.round((s.y - .5) / FH), fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
      const rm = b.props.find(p => p.kind === 'room' && p.floor === f && s.x > p.x1 && s.x < p.x2 && s.z > p.z1 && s.z < p.z2), far = c => rm && !((c.x1 + c.x2) / 2 > rm.x1 && (c.x1 + c.x2) / 2 < rm.x2 && (c.z1 + c.z2) / 2 > rm.z1 && (c.z1 + c.z2) / 2 < rm.z2);   // 벽 너머 옆방 책상은 세지 않는다
      const T = tops.filter(c => !far(c)).map(c => { const h = c.y2 - f * FH, qx = Math.max(c.x1, Math.min(c.x2, s.x)) - s.x, qz = Math.max(c.z1, Math.min(c.z2, s.z)) - s.z, d = Math.hypot(qx, qz); return h > .6 && h < 1.28 && d < .9 && d > .01 ? (qx * fx + qz * fz) / d : null; }).filter(v => v != null);   // 1.28: 독서실 칸막이 책상 · 현관 안내대(1.25)
      if (T.length && !T.some(v => v > .7)) bad.push(`${k} ${f + 1}F ${s.kind} (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`); } }
  assert.deepEqual(bad, []);
});

test('모델 파일: 재질 1~2 · 텍스처 1024 이하 · 삼각형 한도 · 바닥 밑으로 안 내려간다 · 출처 기록', async () => {
  let tri = 0; for (const n of NAMES) { const { j, kb } = await glb(n), t = j.meshes.flatMap(m => m.primitives).reduce((a, p) => a + j.accessors[p.indices].count / 3, 0); tri += t * STF.filter(m => m.name === n).length;
    assert.ok(j.materials.length <= 2, n); assert.ok(t <= 3300, `${n} ${t}`); assert.ok(kb < 700, `${n} ${kb}KB`); assert.ok(BB[n][0][1] > -.006, `${n} 밑면 ${BB[n][0][1]}`); }
  assert.ok(tri < 170000, '교무실 전체 ' + tri);
  const c = JSON.parse(await readFile(new URL('../assets/models/staff/credits.json', import.meta.url), 'utf8')); for (const n of NAMES) assert.ok(c.assets.includes(n.slice(6)), n); for (const n of ['CABO', 'CABL', 'CABR', 'FRB', 'FRD', 'DRW']) assert.ok(c.assets.includes('SM_STF_' + n), n);
});

test('예전 상자 가구는 그려지지 않는다: 책상 · 캐비닛 · 냉장고 자리에 병합 상자 면이 없다 (겹쳐 그리면 얼룩진다)', () => {
  const inRoom = b => { let n = 0; const at = [...of('CABS'), ...of('CABG'), ...of('FRIDGE'), ...of('COPIER'), ...of('CHAIR')].map(box);
    b.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !/^RB_/.test(o.name)) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > .12 && y < 1.85 && at.some(a => x > a.x1 + .06 && x < a.x2 - .06 && y < a.y2 - .03 && z > a.z1 + .02 && z < a.z2 - .02)) n++; } }); return n; };
  const a = inRoom(on), b = inRoom(off); assert.ok(b > 500, '상자 판 ' + b); assert.ok(a < b * .05, `모델 자리에 남은 상자 꼭짓점 ${a} / ${b}`);
});

test('시설 의자: 학생회관 소극장 관객석은 무대(-x)를, 대강당 조정실 의자는 믹서대(-x)를 본다', async () => {
  const A = await import('../audPlan.js'), q = A.room('booth'), a = A.KIT.filter(k => /FCHR/.test(k.m) && k.x > q.x1 && k.x < q.x2 && k.z > q.z1 && k.z < q.z2); assert.equal(a.length, 2); assert.ok(a.every(k => Math.sin(k.ry) < -.95), '조정실 의자는 서쪽 관찰창 · 믹서대를 본다');
  const { KIT, room } = await import('../unionPlan.js'), h = room('hall'), c = KIT.filter(k => /FCHR/.test(k.m) && k.f === 1 && k.x > h.x1 && k.x < h.x2 && k.z > h.z1); assert.ok(c.length >= 12); assert.ok(c.every(k => Math.sin(k.ry) < -.95), '관객석은 서쪽 무대를 본다');
});

// ── 생활 상호작용 (staffLife.js) ──
const THREE = await import('../vendor/three.module.js'), LIFE = await import('../staffLife.js');
function stage(b, { power = true, lang = 'ko', load } = {}) {
  const world = { props: [] }, scene = new THREE.Scene(), S = { power, lang, snd: [] }, q = []; let now = 1000;
  const sfx = new Proxy({}, { get: (t, k) => (...a) => S.snd.push(k) }), P = { fear: .5 };
  const n = LIFE.installStaffLife({ THREE, scene, world, RBG: { BLD: [b] }, sfx, P, power: () => S.power, lang: () => S.lang, raf: f => q.push(f), cloneModel: load || (async name => { const g = new THREE.Group(); g.name = name; return g; }) });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { world, scene, S, P, n, play, of: k => world.props.filter(p => p.life === k) };
}

test('상호작용 자리: 종류와 수 · 앞에 설 수 있는 곳 · 단서 쪽지와 겹치지 않는다 · 모델이 없으면(?nostaff3d · 별관) 0', () => {
  const s = stage(on), c = Object.fromEntries(['fridge', 'cab', 'copy', 'tap', 'drw', 'pc'].map(k => [k, s.of(k).length]));
  assert.equal(c.fridge, 1);   // 4층 교사 휴게실 냉장고는 방 배치표(rooms/part1.js)가 맡는다
  assert.equal(c.cab, 2); assert.equal(c.copy, 1);   // 2층 회의실 복사기는 rooms/office.js 가 맡는다
  assert.equal(c.tap, 1); assert.ok(c.drw >= 5 && c.pc >= 5, JSON.stringify(c)); assert.equal(s.n, s.world.props.length);
  const plan = LIFE.planStaff(STF, on.props.filter(p => p.kind === 'note')), notes = on.props.filter(p => p.kind === 'note' && p.floor === 0);
  for (const q of plan) {
    assert.ok(q.lx > room.x1 && q.lx < room.x2 && q.lz > room.z1 && q.lz < room.z2, q.kind + ' 방 안');
    assert.ok(!on.col.some(k => q.lx > k.x1 && q.lx < k.x2 && q.lz > k.z1 && q.lz < k.z2 && k.y1 < 1.2 && k.y2 > .9), `${q.kind} 조사 지점이 가구 속 ${q.lx.toFixed(2)}/${q.lz.toFixed(2)}`);
    for (const n of notes) assert.ok(Math.hypot(n.x - q.lx, n.z - q.lz) > .45, `${q.kind} ↔ 쪽지 ${n.id}`);
  }
  assert.equal(stage(off).n, 0, '교사 휴게실 냉장고 · 도서실 복합기는 방 배치표(rooms) 쪽 상호작용'); assert.equal(stage(anx).n, 2, '가정실 냉장고 둘');
});

test('냉장고 · 캐비닛 · 서랍: 열면 움직이고 닫으면 제자리로 · 라벨이 바뀐다 · 닫힌 모델은 감춘다', async () => {
  const s = stage(on), fr = s.of('fridge')[0], m = on.models.find(q => /FRIDGE$/.test(q.name)), im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
  im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(m.x, m.y, m.z)); on.root.add(im); const src = im.instanceMatrix.array.slice(); window.__perfInst = o => o === im ? { src, n: 1 } : null;
  assert.equal(fr.label, '냉장고 열기'); assert.match(fr.fn(fr), /불이 켜진다/); assert.equal(fr.label, '냉장고 닫기'); await s.play(3);
  const door = s.scene.getObjectByName('staff/SM_STF_FRD'); assert.ok(Math.abs(door.rotation.y + 1.62) < .01, '문 각도 ' + door.rotation.y);
  const mt = new THREE.Matrix4(); im.getMatrixAt(0, mt); assert.equal(mt.elements[0], 0, '닫힌 모델을 감춘다'); assert.equal(src[0], 0, '거리 컬링 원본도'); assert.ok(Math.abs(src[12] - m.x) < .001); on.root.remove(im); delete window.__perfInst;
  const free = new THREE.Vector3(.6, 1, 0); s.scene.updateMatrixWorld(true); door.localToWorld(free); const g = door.parent, tip = g.worldToLocal(free.clone()); assert.ok(tip.z > .7, '문 끝은 방 쪽으로 ' + tip.z);
  fr.fn(fr); await s.play(3); assert.equal(door.rotation.y, -0);
  for (const c of s.of('cab')) { c.fn(c); } await s.play(3); let k = 0; s.scene.traverse(o => { if (/CABR$/.test(o.name)) { k++; assert.ok(o.rotation.y > 1.8); } if (/CABL$/.test(o.name)) assert.ok(o.rotation.y < -1.8); }); assert.equal(k, 2);
  const d = s.of('drw')[0]; d.fn(d); await s.play(3); const dr = s.scene.getObjectByName('staff/SM_STF_DRW'); assert.ok(dr.position.z > .62 && dr.position.z < .64); d.fn(d); await s.play(3); assert.equal(dr.visible, false);
});

test('전기: 정전이면 PC · 복합기가 켜지지 않고, 켜진 PC 는 정전 때 꺼진다 · 종이는 여덟 장까지', async () => {
  const s = stage(on, { power: false }), pc = s.of('pc')[0], cp = s.of('copy')[0];
  assert.match(pc.fn(pc), /전기가 들어오지 않는다/); assert.equal(pc.label, '교사 PC 켜기'); assert.match(cp.fn(cp), /불빛 하나/); assert.match(s.of('fridge')[0].fn(), /미지근한/);
  s.S.power = true; assert.match(pc.fn(pc), /로그인/); await s.play(.5); assert.equal(pc.label, '교사 PC 끄기'); s.S.power = false; await s.play(.2); assert.equal(pc.label, '교사 PC 켜기');
  s.S.power = true; for (let i = 0; i < 8; i++) { assert.match(cp.fn(cp), /복사돼/); assert.equal(cp.fn(cp), '', '돌아가는 중에는 겹쳐 누르지 못한다'); await s.play(3.6); } assert.match(cp.fn(cp), /용지 없음/); assert.ok(s.world.props.every(p => p._rf && p._eq && p.life), '자리 보정(방 이름 · 허공 조사 지점)에서 뺀다');
});

test('수도: 저절로 잠긴다 · 두려움이 조금 준다 · 모델을 못 불러와도 오류 없이 글은 나온다 · 4개 언어', async () => {
  const s = stage(on), t = s.of('tap')[0]; t.fn(t); assert.ok(s.P.fear < .5 && s.P.fear > .4); assert.equal(t.label, '탕비대 수도 잠그기'); await s.play(8); assert.equal(t.label, '탕비대 수도 틀기');
  const w = console.warn; console.warn = () => {}; try { const x = stage(on, { load: async () => { throw new Error('404'); } }), f = x.of('fridge')[0]; assert.ok(f.fn(f).length > 5); await x.play(1); assert.equal(x.scene.children.length, 0); } finally { console.warn = w; }
  s.S.lang = 'en'; assert.equal(t.label, 'Run the tap');
  for (const a of [...Object.values(LIFE.TXT), ...Object.values(LIFE.MSG).flatMap(v => Array.isArray(v[0]) ? v : [v])]) { assert.equal(a.length, 4); assert.ok(a.every(q => q.length > 1)); }
});

test('여닫는 모델 파일: 재질 1 · 텍스처 1024 이하 · 닫힌 모습의 크기가 원래 모델과 같다', async () => {
  const size = async n => { const { j, kb } = await glb('staff/SM_STF_' + n), lo = [9, 9, 9], hi = [-9, -9, -9]; assert.ok(j.materials.length <= 2 && kb < 1400, `${n} ${kb | 0}KB`); for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } } return [lo, hi]; };
  const [F, B, D] = await Promise.all(['FRIDGE', 'FRB', 'FRD'].map(size)); assert.ok(Math.abs(F[1][1] - B[1][1]) < .01); assert.ok(Math.abs(-.30 + D[1][0] - F[1][0]) < .01); assert.ok(Math.abs(.248 + D[1][2] - F[1][2]) < .01);
  const [C, O, L, R] = await Promise.all(['CABS', 'CABO', 'CABL', 'CABR'].map(size)); assert.ok(Math.abs(C[1][1] - O[1][1]) < .01); assert.ok(-.399 + L[1][0] < .399 + R[0][0] + .001, '두 문짝이 겹치지 않는다'); assert.ok(Math.abs(.207 + R[1][2] - C[1][2]) < .012);
  const W = await size('DRW'); assert.ok(W[1][0] - W[0][0] < .41 && W[1][1] < .18);
});
