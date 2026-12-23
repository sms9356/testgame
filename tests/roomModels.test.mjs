import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 교실 3D 가구 (assets/models/room · tools/tex/room_kit.py) + 생활 상호작용 (roomLife.js): 실제 buildMainBuilding() 을 켠 채 / 끈 채(?noroom3d) 지어 비교한다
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
const on = build(MAIN), off = build(MAIN, '?noroom3d'), anx = build(ANX);

for (const b of [on,anx]) console.log('W', b.toWorld(0,0), b.toWorld(1,0), b.toWorld(0,1), b.root.position);
const aoff = build(ANX, '?noroom3d');
const THREE = await import('../vendor/three.module.js'), LIFE = await import('../roomLife.js');
const R = b => b.models.filter(m => m.name.startsWith('room/')), NAMES = [...new Set([...R(on), ...R(anx)].map(m => m.name))];
const glb = async n => { const b = await readFile(new URL(`../assets/models/${n}.glb`, import.meta.url)); return { j: JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')), kb: b.length / 1024 }; };
const EXTRA = ['LOCKD', 'BROOMO', 'BROOMD', 'LDRW'].map(n => 'room/SM_RM_' + n);   // 여닫을 때만 불러오는 모델
const desk = s => { const v = s.split(','), h = v[5] - v[4]; if (Math.abs(h - .72) < 1e-6 && Math.abs(v[1] - v[0] - .5) < 1e-6 && Math.abs(v[3] - v[2] - 1.4) < 1e-6) v[5] = (+v[4] + .76).toFixed(3); return v.join(); };   // 음악실 책상 줄: 실제 모델(윗면 .76)과 옛 상자 가구(.72)는 높이만 다르다
const colKey = b => b.col.map(c => ['x1', 'x2', 'z1', 'z2', 'y1', 'y2'].map(q => (c[q] ?? 0).toFixed(3)).join()).sort();
const classes = b => b.props.filter(p => p.kind === 'room' && p.type === 'class' && p.x1 != null);

test('교실 가구: 교실마다 교탁 · 사물함 · TV · 에어컨 · PC · 분리수거함 셋 · 커튼 셋 · 청소함', () => {
  const rooms = classes(on); assert.ok(rooms.length >= 15);
  for (const r of rooms) { const c = {}; for (const m of R(on)) { const fx = m.x + Math.sin(m.ry) * .3, fz = m.z + Math.cos(m.ry) * .3; if (Math.floor((m.y + .3) / 3.6) === r.floor && fx > r.x1 && fx < r.x2 && fz > r.z1 && fz < r.z2) c[m.name.slice(11)] = (c[m.name.slice(11)] || 0) + 1; }
    for (const [k, n] of [['LECT', 1], ['TV', 1], ['AC', 1], ['TDESK', 1], ['LCD', 1], ['BIN', 3], ['BINF', 3], ['CURT', 3], ['BROOM', 1]]) assert.equal(c[k], n, r.label + ' ' + k); assert.ok(c.LOCK + (c.LOCKO || 0) >= 8, r.label + ' 사물함'); assert.equal(c.LOCKO || 0, c.LOCKD || 0); }
});

test('충돌 · 앉을 자리 · 조사 지점은 옛 상자 가구와 똑같다 (?noroom3d 비교)', () => {
  const key = b => b.props.filter(p => p.x != null).map(p => [p.kind, p.id, p.x.toFixed(3), p.z.toFixed(3), (p.y ?? 0).toFixed(2)].join()).sort();
  for (const [a, b] of [[on, off], [anx, aoff]]) { assert.equal(R(b).length, 0); assert.deepEqual(colKey(a), colKey(b).map(desk)); assert.equal(a.seats.length, b.seats.length); assert.deepEqual(key(a), key(b)); }
});

test('모델 파일: 재질 1~2 · 텍스처 있음 · 가벼움 · 출처 기록 · 거리 컬링용 크기', async () => {
  const cr = JSON.parse(await readFile(new URL('../assets/models/room/credits.json', import.meta.url), 'utf8')), bounds = await readFile(new URL('../modelBounds.js', import.meta.url), 'utf8');
  for (const n of new Set([...NAMES, ...EXTRA])) { const { j, kb } = await glb(n); assert.ok(j.materials.length <= 2, n + ' 재질 ' + j.materials.length); assert.ok(j.images && j.images.length, n + ' 텍스처'); assert.ok(kb < 1400, `${n} ${kb | 0}KB`); assert.ok(cr.assets.includes(n.slice(5)), n + ' credits'); assert.ok(bounds.includes('"' + n + '"'), n + ' bounds'); }
});

const { MODEL_BOUNDS } = await import('../modelBounds.js');
const bb = m => { const q = MODEL_BOUNDS[m.name], [sx, sy, sz] = m.v || [m.s || 1, m.s || 1, m.s || 1], c = Math.cos(m.ry), s = Math.sin(m.ry), X = [], Z = []; for (const x of [q[0], q[3]]) for (const z of [q[2], q[5]]) { X.push(m.x + x * sx * c + z * sz * s); Z.push(m.z - x * sx * s + z * sz * c); } return { x1: Math.min(...X), x2: Math.max(...X), z1: Math.min(...Z), z2: Math.max(...Z), y1: m.y + q[1] * sy, y2: m.y + q[4] * sy }; };
const special = [[on, 'MAIN'], [anx, 'ANX']].flatMap(([b, n]) => b.props.filter(p => p.kind === 'room' && p.x1 != null && !['class', 'office', 'toilet'].includes(p.type)).map(r => ({ b, n, r, M: b.models.filter(m => /^(room|staff)\//.test(m.name) && Math.floor((m.y + .3) / 3.6) === r.floor && m.x > r.x1 && m.x < r.x2 && m.z > r.z1 && m.z < r.z2) })));

test('특별실 가구: 방마다 제 가구가 있고 벽 · 바닥 · 천장을 뚫지 않는다', () => {
  const need = { nurse: 'NBED NCUR GLM WDESK', career: 'CTBL WDESK', counsel: 'CTBL', storage: 'RACK', science: 'LABT LABD SKEL GLR SHWR SINKU STOOL', music: 'PIANO MSTT MSTD DRUMS GLI LOWC FCART', art: 'ARTT GLA DRYR SINKU WDESK', computer: 'PCD LCD WDESK BKS1', study: 'CARR BKS1 WDESK', home: 'COOK COOKD HOOD MWV GLD TV', library: 'BKS1 BKS2 BKL LTBL LCHR CIRC', council: 'LTBL TROP', avroom: 'CRTC', archive: 'RACK', teacher: 'LTBL CRTC', club: 'ENLG DTRY', tech: 'WBEN DRLP', prep: 'GLR RACK HOODF LABD', english: 'RTBL TV BKS1', math: 'GTBL LOWC', dance: 'AMP', band: 'DSET AMP GTR MIC', history: 'SHOW TROP', lounge: 'RTBS' }, seen = new Set(), bad = [];
  for (const { r, M, n } of special) { if (need[r.type]) { seen.add(r.type); const have = new Set(M.map(m => m.name.slice(11))); for (const k of need[r.type].split(' ')) assert.ok(have.has(k), `${n} ${r.label} ${k}`); }
    for (const m of M) { const q = bb(m), y0 = r.floor * 3.6; if (q.x1 < r.x1 - .035 || q.x2 > r.x2 + .035 || q.z1 < r.z1 - .035 || q.z2 > r.z2 + .035 || q.y1 < y0 - .02 || q.y2 > y0 + 3.3) bad.push(`${r.label} ${m.name.slice(11)} ${['x1', 'x2', 'z1', 'z2', 'y1', 'y2'].map(k => (q[k] - (k[0] === 'y' ? y0 : r[k])).toFixed(2))}`); } }
  assert.deepEqual(bad, []); assert.deepEqual(Object.keys(need).filter(k => !seen.has(k)), []);
});

// ── 생활 상호작용 ──
function stage(b, { power = true, lang = 'ko', load } = {}) {
  const world = { props: [] }, scene = new THREE.Scene(), S = { power, lang, snd: [] }, q = []; let now = 1000;
  const sfx = new Proxy({}, { get: (t, k) => (...a) => S.snd.push(k) }), P = { fear: .5, x: 0, z: 5 };
  const old = classes(b)[0]; if (old) world.props.push({ plus: true, label: '청소함 열어 보기', rbY: 0, x: old.x1 + .75, z: old.z2 - .62 }, { plus: true, label: '교탁 서랍 열어 보기', rbY: 0, x: old.x1 + 1.9, z: (old.z1 + old.z2) / 2 }, { plus: true, label: '커튼 치기', rbY: 0, x: (old.x1 + old.x2) / 2, z: old.z2 - .55 });
  const n = LIFE.installRoomLife({ THREE, scene, world, RBG: { BLD: [b] }, sfx, P, power: () => S.power, lang: () => S.lang, raf: f => q.push(f), cloneModel: load || (async name => { const g = new THREE.Group(); g.name = name; g.add(new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial())); return g; }) });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { world, scene, S, P, n, play, q, of: k => world.props.filter(p => p.life === k) };
}

test('상호작용 자리: 교실마다 일곱 가지 · 방 안 · 가구 속이 아님 · 서로 떨어져 있음 · 모델이 없으면 0', () => {
  const plan = LIFE.planRooms(on);
  for (const r of classes(on)) { const c = {}; for (const q of plan) if (q.room === r) c[q.kind] = (c[q.kind] || 0) + 1; for (const [k, n] of [['lock', 2], ['broom', 1], ['ldrw', 1], ['tv', 1], ['pc', 1], ['bin', 1], ['curt', 1]]) assert.equal(c[k], n, r.label + ' ' + k); }
  for (const q of plan) { const r = q.room; assert.ok(q.lx > r.x1 && q.lx < r.x2 && q.lz > r.z1 && q.lz < r.z2, q.kind);
    if (!['bin', 'curt'].includes(q.kind)) assert.ok(!on.col.some(k => q.lx > k.x1 && q.lx < k.x2 && q.lz > k.z1 && q.lz < k.z2 && k.y1 < q.y0 + 1.2 && k.y2 > q.y0 + .9), `${q.kind} 가구 속 ${q.lx.toFixed(2)}/${q.lz.toFixed(2)}`); }
  assert.equal(stage(off).n, 0); const s = stage(on); assert.equal(s.n, plan.length); assert.ok(!s.world.props.some(p => p.plus), '예전 글 상호작용은 이어받아 하나만 남는다'); assert.ok(s.world.props.every(p => p._rf && p._eq && p.life));
});

test('사물함 · 청소함 · 교탁 서랍: 열리고 닫힌다 · 라벨이 바뀐다', async () => {
  const s = stage(on), l = s.of('lock')[0]; assert.equal(l.label, '사물함 열기'); assert.ok(l.fn(l).length > 10); assert.equal(l.label, '사물함 닫기'); await s.play(3);
  const d = s.scene.getObjectByName('room/SM_RM_LOCKD'); assert.ok(Math.abs(d.rotation.y + 1.75) < .01); const g = d.parent; s.scene.updateMatrixWorld(true); assert.ok(g.worldToLocal(d.localToWorld(new THREE.Vector3(.35, .2, 0))).z > .45, '문은 교실 쪽으로 열린다'); assert.equal(l.fn(l), ''); await s.play(3); assert.ok(Math.abs(d.rotation.y) < .001);
  const b = s.of('broom')[0]; assert.match(b.fn(b), /빗자루/); await s.play(3); assert.ok(Math.abs(s.scene.getObjectByName('room/SM_RM_BROOMD').rotation.y + 1.9) < .01);
  const r = s.of('ldrw')[0]; assert.ok(r.fn(r).length > 10); await s.play(2); const w = s.scene.getObjectByName('room/SM_RM_LDRW'); assert.ok(Math.abs(w.position.z + .528) < .01); assert.equal(r.fn(r), ''); await s.play(3); assert.equal(w.visible, false);
});

test('닫힌 모델은 거리 컬링 원본까지 감추고, 커튼을 걷으면 원래대로 되살린다', async () => {
  const s = stage(on), c = s.of('curt')[0], y0 = c.rbY, m = on.models.find(q => /CURT$/.test(q.name) && Math.abs(q.y - y0 - .945) < .01 && Math.abs(q.x - c.x) < 5), im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
  im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(m.x, m.y, m.z)); on.root.add(im); const src = im.instanceMatrix.array.slice(), was = [...src]; window.__perfInst = o => o === im ? { src, n: 1 } : null;
  assert.match(c.fn(c), /커튼이 닫혔다/); await s.play(3); assert.equal(c.label, '커튼 걷기'); assert.equal(src[0], 0); assert.equal(im.instanceMatrix.array[0], 0); const pair = s.scene.getObjectByName('LIFE_curt').children; assert.equal(pair.length, 2); assert.ok(pair.every(h => h.scale.x === 1));
  im.instanceMatrix.array.fill(0);   // 컬링이 그리기 배열을 비운 뒤에도
  assert.match(c.fn(c), /걷었다/); await s.play(4); assert.deepEqual([...src], was); on.root.remove(im); delete window.__perfInst;
});

test('전기: 정전이면 TV · PC 가 켜지지 않고, 켜진 것은 정전 때 꺼진다 · 다 멈추면 화면 갱신도 멈춘다', async () => {
  const s = stage(on, { power: false }), tv = s.of('tv')[0], pc = s.of('pc')[0]; assert.match(tv.fn(tv), /대기등/); assert.match(pc.fn(pc), /전기가 들어오지/); assert.equal(tv.label, '교실 TV 켜기');
  s.S.power = true; assert.match(tv.fn(tv), /색띠/); assert.match(pc.fn(pc), /로그인/); await s.play(1); assert.equal(tv.label, '교실 TV 끄기'); assert.equal(pc.label, 'PC 끄기'); s.S.power = false; await s.play(.3); assert.equal(tv.label, '교실 TV 켜기'); assert.equal(pc.label, 'PC 켜기'); assert.equal(s.q.length, 0);
  const b = s.of('bin')[0]; b.fn(b); await s.play(5); assert.equal(s.q.length, 0); assert.ok(Math.abs(s.scene.getObjectByName('room/SM_RM_BINF').rotation.x + .66) < .001);
});

test('특별실: 수도 · 가스레인지 · 골격 모형 · 전자레인지 · 드릴 · 책상 등 · 책 · 침대 커튼 · 악기가 눌린다', async () => {
  const A = stage(anx), M = stage(on), one = (s, k) => { const p = s.of(k)[0]; assert.ok(p, k + ' 자리'); return p; };
  const tap = one(A, 'tap'); assert.match(tap.fn(tap), /찬물/); assert.equal(tap.label, '수도 잠그기'); await A.play(8); assert.equal(tap.label, '수도 틀기'); assert.ok(A.P.fear < .5);
  const st = one(A, 'stove'); assert.match(st.fn(st), /파란 불꽃/); await A.play(3); assert.equal(st.label, '가스레인지 끄기'); st.fn(st); await A.play(.3); assert.equal(st.label, '가스레인지 켜기');
  const sk = one(A, 'skel'), t = [0, 1, 2].map(() => sk.fn(sk)); assert.match(t[0], /달그락/); assert.match(t[2], /돌아온다/); await A.play(6);
  for (const [k, re] of [['mw', /노란 불/], ['drill', /모터/]]) { const p = one(A, k); assert.match(p.fn(p), re); await A.play(9); } assert.equal(one(A, 'drill').label, '드릴 프레스 켜기'); one(A, 'drum').fn(); one(A, 'gtr').fn(); await A.play(5); assert.equal(A.q.length, 0);
  const l = one(M, 'lamp'); assert.match(l.fn(l), /형광등이 켜졌다/); await M.play(2); M.S.power = false; await M.play(.2); assert.equal(l.label, '책상 형광등 켜기'); assert.match(l.fn(l), /켜지지 않는다/);
  const b = one(M, 'book'); assert.ok(b.fn(b).length > 10); assert.equal(b.fn(b), ''); await M.play(5); const c = one(M, 'bed'); assert.match(c.fn(c), /커튼을 걷었다/); await M.play(3); assert.equal(c.label, '침대 커튼 치기'); assert.equal(M.q.length, 0);
});

test('모델을 못 불러와도 오류 없이 글은 나온다 · 4개 언어 문장이 모두 있다', async () => {
  const w = console.warn; console.warn = () => {}; try { const x = stage(on, { load: async () => { throw new Error('404'); } }); for (const k of ['lock', 'broom', 'ldrw', 'bin']) { const p = x.of(k)[0]; assert.ok(p.fn(p).length > 5); } await x.play(1); } finally { console.warn = w; }
  const s = stage(on, { lang: 'en' }); assert.equal(s.of('tv')[0].label, 'Turn on the TV');
  for (const a of [...Object.values(LIFE.TXT), ...Object.values(LIFE.MSG).flatMap(v => Array.isArray(v[0]) ? v : [v])]) { assert.equal(a.length, 4); assert.ok(a.every(q => q.length > 1)); }
});
