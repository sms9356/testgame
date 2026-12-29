// 성능 안정화 (perfStabilizer)
// 1) 점조명 고정 풀: 보이는 점조명 수가 1~5개로 바뀔 때마다 Three.js 가 모든 재질(400여 종) 셰이더를 다시 만들어
//    현관 · 계단 근처에서 화면이 몇 초씩 멈췄다. 원래 점조명은 카메라 레이어에서 빼고, 항상 켜진 6개 풀에 가까운 순서로 값을 복사한다.
// 2) 거리 컬링: 안개 너머(실내 ~24m)의 소품 · 가구는 그리지 않는다 (visible 은 건드리지 않고 레이어만 바꾼다 — 게임 로직과 충돌 없음).
//    인스턴스 가구는 가까운 인스턴스만 앞으로 모아 count 를 줄인다.
// 3) 적응형: 프레임이 무거우면 컬링 거리를 줄이고, 여유가 생기면 다시 늘린다.
import { perfMark } from './perfProfiler.js?v=573';
import { whenIdle } from './idleTasks.js?v=573';
import { dropTransmission } from './rebuild/modelRetex.js?v=573';
import { lampSlots, assignSlots, fadeSlots } from './lampSlots.js?v=573';
const POOL = 6, HIDE = 7;
let C = null;

export function installPerf(ctx) {
  const { THREE, scene } = ctx;
  const rig = new THREE.Group(); rig.name = 'perfLightPool'; rig.userData.dynamic = true; scene.add(rig);
  const pool = Array.from({ length: ctx.poolSize || POOL }, () =>   // 성능 4차: 보통 이하는 3개 (픽셀마다 계산하는 점조명 수 — 부팅 때 정해 셰이더 변형이 바뀌지 않게)
 { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.userData.perfPool = true; rig.add(l); return l; });
  C = { ...ctx, pool, slots: lampSlots(pool), lsN: 0, src: [], units: [], ims: [], big: [], seen: new WeakSet(), seenIm: new WeakSet(), seenBig: new WeakSet(), unitMesh: new WeakSet(), adopt: [], R: 18, avg: 33, t: 0, rebuildT: 0, v: new THREE.Vector3(), b: new THREE.Box3(), s: new THREE.Sphere(), indoors: false };
  rebuild();
  // 늦게 불러오는 실사 소품 인스턴스(rebuild/models.js 의 RBM_*): 예전엔 다음 rebuild(3 · 8 · 15 · 30 · 60 · 120 · 240초, 그것도 멈춰 섰을 때)까지
  //   컬링에 안 들어가 책상 · 의자 · 선풍기 · 소화기 수천 개(측정: 정문에서 940만 삼각형 · 3,850 드로콜)를 통째로 그렸다 → 만들어지는 즉시 등록
  if (typeof window !== 'undefined') { window.__perfInfo = perfInfo; window.__perfCullNow = () => { if (!C) return; adoptStep(); C.fullBig = true; try { cullStep(); } finally { C.fullBig = false; } }; }   // 측정 · 점검용: 지금 카메라로 컬링을 한 번에 끝낸다
  if (typeof window !== 'undefined') window.__nearWarmNow = () => { nearWarmJob(); return C && C.nearWarm; };   // 측정 · 점검용
  if (typeof window !== 'undefined') window.__perfAdopt = im => { if (C && im && im.isInstancedMesh) C.adopt.push(im); };
  return C;
}

// 나중에 생긴 점조명(보조 귀신 · 패치 소품 · 이벤트 조명)도 풀로 흡수 — 빠지면 조명 수가 바뀌어 전체 셰이더 재컴파일(수백 ms 멈춤)
function scanLights() {
  const seen = new Set(C.src); C.src = C.src.filter(o => o.parent);
  C.scene.traverse(o => { if (o.isPointLight && !o.userData.perfPool) { if (o.layers.test(C.camera.layers)) { o.layers.disable(0); o.layers.enable(HIDE); } if (!seen.has(o)) C.src.push(o); } });
}
const rebuildJob = () => { if (!C) return; const t1 = performance.now(); rebuild(); C.rebuildMs = Math.round(performance.now() - t1); if (typeof window !== 'undefined') (window.__perfRb ||= []).push(C.rebuildMs); };
const scanJob = () => { if (C) scanLights(); };
function rebuild() {
  const { scene, floors, world } = C;
  // 점조명 (풀 제외) — 카메라 레이어에서 빼 조명 개수 계산에 들어가지 않게
  C.src = [];
  scanLights();
  const roots = [...floors.filter(f => f && f.interior).map(f => [f.interior, 'in']), [world.OUT, 'out'],
    ...scene.children.filter(c => /^(REBUILD|FAC_)/.test(c.name)).map(c => [c, 'in'])];   // 재건축 본관 · 별관 · 신축 시설은 씬에 바로 붙어 거리 컬링에서 빠져 있었다
  for (const [root, kind] of roots) visit(root, kind, 0);
  scanBig();
}
// 안개 컬링: 안개가 97% 넘게 덮는 거리(FogExp2: d = 1.87 / 밀도, 최소 40m)보다 먼 메시 · 스프라이트는 그리지 않는다.
//   측정: 본관 복도에서 드로콜 1,150개 중 620개가 20m 밖(다른 건물 · 야외 덩어리) · 지하에서도 수영장 · 체육관 · 동네를 그렸다.
//   위 units(작은 소품 묶음) · 인스턴스 컬링 · staticDistanceLOD(구운 작은 메시)가 맡는 것은 빼서 서로 레이어를 다투지 않게.
//   안개를 안 받는 재질(하늘 · 발광)은 제외. 움직일 수 있는 것(userData.dynamic 아래)은 매번 현재 행렬로 경계구를 다시 잰다.
function scanBig() {
  const { scene } = C, bb = C.b;
  scene.traverse(o => {
    if (!(o.isMesh || o.isSprite) || C.seenBig.has(o)) return; C.seenBig.add(o);
    if (o.isMesh && [].concat(o.material).some(m => m && m.transmission > 0)) C.transDropped = (C.transDropped || 0) + dropTransmission(o);   // 다른 경로로 들어온 투과 재질도 (장면 두 번 그리기 방지)
    if (o.isSkinnedMesh || C.seenIm.has(o) || C.unitMesh.has(o) || o.layers.mask !== 1 || !o.geometry) return;   // 레이어 0 만 (카메라 단서 · 영적 레이어 등은 건드리지 않는다)
    let dyn = false; for (let a = o; a; a = a.parent) { if (a.userData.noCull || a.userData.perfPool || a.isCamera) return; if (a.userData.dynamic) dyn = true; }
    const ms = Array.isArray(o.material) ? o.material : [o.material]; if (!ms.every(m => m && m.fog === true)) return;
    const g = o.geometry;
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); if (!o.boundingBox) o.computeBoundingBox(); }
    else { if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); }
    if (o.userData.baked && !dyn && !o.isInstancedMesh) { o.updateWorldMatrix(true, false); bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (!bb.isEmpty() && Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) < 12) return; }   // staticDistanceLOD 몫
    const s0 = o.isInstancedMesh ? o.boundingSphere : g.boundingSphere; if (!(s0.radius >= 0)) return;
    const e = { m: o, dyn, s0, c: new C.THREE.Vector3(), r: 0, far: false }; sphereOf(e); C.big.push(e);
  });
}
function sphereOf(e, upd = true) { const m = e.m; if (upd) m.updateWorldMatrix(true, false); e.c.copy(e.s0.center).applyMatrix4(m.matrixWorld); e.r = e.s0.radius * m.matrixWorld.getMaxScaleOnAxis(); }
function bigStep(p, from, to) {
  const fog = C.scene.fog, cut = fog && fog.density > 0 ? Math.max(40, 1.87 / fog.density) : Infinity, B = C.big;
  for (let i = from; i < to && i < B.length; i++) {
    const e = B[i];
    sphereOf(e, false);   // 정적이라 여긴 것도 나중에 다른 패치가 자리를 옮길 수 있다 → 매번 현재 행렬로
    const far = e.c.distanceTo(p) - e.r > cut;
    if (far === e.far) continue; e.far = far;
    if (far) { e.m.layers.disable(0); e.m.layers.enable(HIDE); } else e.m.layers.enable(0);
  }
}
// 평소: 프레임마다 350개씩 돌아가며 (4천 개를 한 번에 돌리면 0.5~수 ms 덩어리 — 이것도 끊김이 된다). 순간이동 뒤 한 바퀴는 11프레임 남짓
const BIG_SLICE = 350;
function bigTick() {
  const n = C.big.length; if (!n) return;
  if (C.bigI >= n) C.bigI = 0;
  const p = C.camera.getWorldPosition(C.v), a = C.bigI | 0; bigStep(p, a, a + BIG_SLICE); C.bigI = a + BIG_SLICE;
}
function adoptStep() {
  if (!C.adopt.length) return;
  const list = C.adopt.splice(0);
  for (const im of list) {
    if (C.seenIm.has(im) || !im.parent || im.count < 1 || im.count > 600) continue;
    let kind = null; for (let a = im; a; a = a.parent) { if (a === C.world.OUT) { kind = 'out'; break; } if (a.parent === C.scene) { kind = /^(REBUILD|FAC_)/.test(a.name) || C.floors.some(f => f && f.interior === a) ? 'in' : null; break; } }
    if (kind !== 'in') continue;
    im.updateWorldMatrix(true, false); addIm(im, kind);
    const bi = C.big.findIndex(e => e.m === im); if (bi >= 0) { const e = C.big[bi]; if (e.far) im.layers.enable(0); C.big.splice(bi, 1); }
  }
}
function visit(o, kind, depth) {
  for (const c of o.children) {
    if (c.isInstancedMesh) { if (c.count >= 1 && c.count <= 600 && kind === 'in' && !C.seenIm.has(c)) addIm(c, kind); continue; }   // 실내 가구만 (풀 · 나무 같은 수천 개 야외 인스턴스는 제외 — 매번 다시 올리는 비용이 더 컸다)
    if (c.isLight || c.isSprite || c.isPoints || c.userData.noCull) continue;
    if (C.seen.has(c)) { if (c.userData.perfSplit) visit(c, kind, depth + 1); continue; }
    C.b.setFromObject(c); if (C.b.isEmpty()) continue; if (kind === 'out' && C.b.max.y <= 0.38 && (C.b.max.y - C.b.min.y) < 0.55) continue; C.b.getBoundingSphere(C.s);
    let hasIm = false; if (C.s.radius < 5) c.traverse(m => { if (m.isInstancedMesh && m.count >= 1) hasIm = true; });
    if (C.s.radius < 5 && !hasIm) { const ms = []; c.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !(m.layers.mask & ~(1 | 1 << HIDE))) ms.push(m); });   /* 카메라로만 보이는 단서(레이어 2)는 빼 둔다: 가까이 오면 맨눈에도 흰 네모로 보였다 */ C.units.push({ c: C.s.center.clone(), r: C.s.radius, ms, kind, far: false }); C.seen.add(c); for (const m of ms) C.unitMesh.add(m); }
    else if (depth < 6) { c.userData.perfSplit = true; C.seen.add(c); visit(c, kind, depth + 1); }
  }
}
function addIm(im, kind) {
  C.seenIm.add(im);
  if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
  const n = im.count;
  // 작지만 삼각형이 많은 실사 소품(소화기 4만 · 천장 선풍기 5만 · 벽시계 · CCTV · 화분): 16m 밖은 몇 픽셀이라 그리지 않는다
  //   모델 하나(같은 이름 · 같은 부모의 부품 InstancedMesh 전부)의 삼각형 합으로 판단 — 부품마다 따로 정하면 일부 부품만 사라진다
  let tri = 0, rr = 0; const gs = new Set(); for (const c of (im.parent ? im.parent.children : [im])) if (c.isInstancedMesh && c.name === im.name && !gs.has(c.geometry)) { gs.add(c.geometry); const cg = c.geometry; if (!cg.boundingSphere) cg.computeBoundingSphere(); tri += (cg.index ? cg.index.count : cg.attributes.position.count) / 3; rr = Math.max(rr, cg.boundingSphere.radius); }
  const heavy = im.name.startsWith('RBM_') && tri > 6000 && rr < 1.2 ? 16 : 0;
  const roof = /^RBM_sf_roof_(tank|mast)/.test(im.name) ? 160 : im.name.startsWith('RBM_sf_roof_') ? 60 : 0;   // 옥상 설비: 바깥 · 다른 옥상에서 보이는 물건이라 실내 가구 거리(24m)를 쓰지 않는다
  C.ims.push({ roof, far: im.userData.far || 0, im, kind, n, src: im.instanceMatrix.array.slice(0, n * 16), col: im.instanceColor ? im.instanceColor.array.slice(0, n * 3) : null, r: im.geometry.boundingSphere.radius, k: n, heavy });
}

function cullStep() {
  const p = C.camera.getWorldPosition(C.v), R = C.R, ind = C.indoors;
  const lim = kind => kind === 'out' ? (ind ? R * .8 : 75) : (ind ? R : R * .8);
  for (const u of C.units) {
    const far = u.c.distanceTo(p) - u.r > lim(u.kind) * (u.r > 2 ? 1.4 : 1);
    if (far === u.far) continue; u.far = far;
    for (const m of u.ms) { if (far) { m.layers.disable(0); m.layers.enable(HIDE); } else m.layers.enable(0); }
  }
  if (C.fullBig) bigStep(p, 0, C.big.length);   // CCTV 등 다른 카메라: 한 번에 전부 (평소엔 perfTick 이 프레임마다 조금씩)
  const hide = C.instGate ? C.instGate(p) : null;   // 성능 6차: 건물 안이면 다른 층 · 다른 건물 가구 인스턴스는 거리와 상관없이 뺀다
  for (const e of C.ims) {
    const { im, src, col, n, r } = e, L = e.roof || (e.heavy ? Math.min(e.heavy, lim(e.kind)) : Math.max(lim(e.kind), ind ? e.far : 0)), arr = im.instanceMatrix.array, w = im.matrixWorld.elements;
    let k = 0, changed = false;
    for (let i = 0; i < n; i++) {
      const o = i * 16, lx = src[o + 12], ly = src[o + 13], lz = src[o + 14];
      if (src[o] === 0 && src[o + 5] === 0 && src[o + 10] === 0 && src[o + 1] === 0 && src[o + 2] === 0) continue;   // 크기 0 으로 걷어 낸 인스턴스(예전 건물 소품)는 아예 그리지 않는다 — 안 보여도 정점은 매 프레임 처리됐다
      const dx = w[0] * lx + w[4] * ly + w[8] * lz + w[12] - p.x, dy = w[1] * lx + w[5] * ly + w[9] * lz + w[13] - p.y, dz = w[2] * lx + w[6] * ly + w[10] * lz + w[14] - p.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - r < L && !(hide && hide(dx + p.x, dy + p.y, dz + p.z))) {
        if (arr[k * 16 + 12] !== lx || arr[k * 16 + 14] !== lz || arr[k * 16 + 13] !== ly) { arr.set(src.subarray(o, o + 16), k * 16); if (col) im.instanceColor.array.set(col.subarray(i * 3, i * 3 + 3), k * 3); changed = true; }
        k++;
      }
    }
    if (k !== e.k || changed) { e.k = k; im.count = k; im.instanceMatrix.needsUpdate = true; if (col) im.instanceColor.needsUpdate = true; }
    if (!k !== !!im.userData.perfEmpty) { im.userData.perfEmpty = !k; if (k) im.layers.enable(0); else { im.layers.disable(0); im.layers.enable(HIDE); } }   // 남은 인스턴스가 없으면 그리기 호출도 빼고
  }
}

// 켜진 점조명을 카메라에서 가까운 순서로. mark: 바로 전에도 켜져 있던 등인지 적어 둔다 (방금 켠 등은 서서히가 아니라 바로 밝힌다)
function lightsNear(mark) {
  const p = C.camera.getWorldPosition(C.v), cand = [], n = mark ? ++C.lsN : 0;
  for (const l of C.src) {
    if (!l.visible || l.intensity <= 0) continue;
    let vis = true; for (let a = l.parent; a; a = a.parent) if (!a.visible) { vis = false; break; }
    if (!vis || !l.parent) continue;
    if (mark) { l._new = l._lit !== n - 1; l._lit = n; }
    if (l.userData.dim >= 1) continue;   // dim: 지하 계단을 내려가는 만큼 바닥 위 본관 등을 줄인다 (rebuildGame.js)
    const wp = (l._wp ||= new C.THREE.Vector3()); if (!l._wpT || C.now - l._wpT > 1500) { l.getWorldPosition(wp); l._wpT = C.now + Math.random() * 500; } const d = wp.distanceTo(p);   // 대부분 고정 조명 → 위치는 1.5초마다만 다시 잰다 (매 프레임 588개 행렬 갱신이 컸다)
    if (l.distance > 0 && d > l.distance + 30) continue;
    cand.push([d + (l.userData.bias || 0), l]);
  }
  return cand.sort((a, b) => a[0] - b[0]).map(c => c[1]);
}
const shine = (q, l, k) => { q.position.copy(l._wp); q.color.copy(l.color); q.intensity = l.intensity * (1 - (l.userData.dim || 0)) * k; q.distance = l.distance; q.decay = l.decay; };
// 눈의 적응(노출)용: 재건축 본관 · 별관처럼 이 풀이 비추는 등의 조도. game.js 의 층 등 식 I/(1+d²) 과 같은 잣대다 (tools/lightLum.mjs 로 잰 값)
//   LUM_K — 실제 셰이더 조도 ÷ 이 식의 비가 층 등(7 · 12m · 1.7)보다 본관 등(1.6 · 9m · 1.6)에서 1.06배. 세기가 7 대 1.6 인 것은 화면에서도 그만큼 어두운 것이라 보태지 않는다
//   점조명은 벽을 뚫고 비추지만 눈이 적응하는 빛은 보이는 등이다: 다른 층 0 · 옆방 0 · 복도에서 본 방의 등 .41 · 방에서 본 복도 등 .35 (닫힌 문 + 상부 창, 건물 메시로 광선을 쏘아 잰 비율)
export const LUM_K = 1.06, LUM_HALL = .41, LUM_ROOM = .35;
const inBox = (r, x, z) => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2;
export function lampSeen(l, x, y, z) {
  const dy = l._wp.y - y, r = l.userData.room, h = dy < 0 ? (dy + 1.6) / .8 : (3.4 - dy) / .8;   // 눈 1.6m · 층고 3.6m: 같은 층 등은 +1.4, 위층 +5, 아래층 -2.2 — 계단에서는 서서히
  const s = Math.max(0, Math.min(1, h)); if (!s || !r || inBox(r, x, z)) return s;
  return r === r.hall ? s * LUM_ROOM : inBox(r.hall, x, z) ? s * (r.open ? 1 : LUM_HALL) : 0;
}
export function poolLum(x, y, z) {
  let L = 0; if (C) for (const { src: l, k } of C.slots) { if (!l || !l._wp || l.userData.noLum || !(l.intensity > 0)) continue;
    const dx = l._wp.x - x, dy = l._wp.y - y, dz = l._wp.z - z, d2 = dx * dx + dy * dy + dz * dz; if (l.distance > 0 && d2 > l.distance * l.distance) continue;
    L += l.intensity * (1 - (l.userData.dim || 0)) * k / (1 + d2) * lampSeen(l, x, y, z); }
  return L * LUM_K;
}
// 다른 카메라(CCTV) 한 장: 그 카메라에서 가까운 등으로 바로 비춘다 — 플레이어 쪽 칸은 건드리지 않는다
function lightNow() { const near = lightsNear(false); C.pool.forEach((q, i) => { if (near[i]) shine(q, near[i], 1); else q.intensity = 0; }); }
function lightStep() {
  const near = lightsNear(true), on = new Set(near); assignSlots(C.slots, near, { live: l => on.has(l), fresh: l => l._new, snap: !!C.lsSnap }); C.lsSnap = false;
  for (const { src: l } of C.slots) if (l) { l.getWorldPosition(l._wp); l._wpT = C.now + Math.random() * 500; }   // 비추는 등은 자리도 늘 새로 잰다 (들고 다니는 빛 · 옮겨 붙는 층 등이 최대 2초 늦게 따라왔다)
}
function lightFade(dt) { if (fadeSlots(C.slots, dt)) C.lsT = 1; for (const s of C.slots) if (s.src) shine(s.q, s.src, s.k); else s.q.intensity = 0; }

export function perfTick(dt, indoors) {
  if (!C) return;
  C.indoors = !!indoors; C.now = performance.now(); if (C.jump > 0) { C.jump--; C.lsT = 1; C.lsSnap = true; C.cullAt = 0; C.fullBig = true; }
  C.lsT = (C.lsT || 0) + dt; if (C.lsT > .08) { C.lsT = 0; perfMark('L.pre'); lightStep(); perfMark('L.lightStep'); }   // 조명 고르기는 초당 12번이면 충분
  lightFade(dt);
  const ms = Math.min(250, dt * 1000); C.avg += (ms - C.avg) * .05;
  C.t += dt; C.rebuildT += dt;
  // 늦게 불러오는 소품 GLB(교실 책상 · 의자 인스턴스 등)도 컬링에 넣는다 — 실제 시간 기준: 예전엔 게임 시간(dt 상한) 기준이라
  //   프레임이 느린 PC 에서는 등록이 한없이 늦어져 책상 · 의자 수천 개(1,600만 삼각형)를 계속 그리며 더 느려지는 악순환이었다
  C.t0 ||= C.now; C.rbN ||= 0; const RB_AT = [3, 8, 15, 30, 60, 120, 240];
  //   씬 전체를 훑는 일(수~수십 ms)이라 걷는 도중이 아니라 멈춰 섰을 때 돌린다 (idleTasks: 계속 움직이면 최대 12초 뒤)
  if (C.rbN < RB_AT.length && C.now - C.t0 > RB_AT[C.rbN] * 1000) { C.rbN++; whenIdle(rebuildJob, 12000); }
  C.lightT = (C.lightT || 0) + dt; if (C.lightT > 6) { C.lightT = 0; whenIdle(scanJob, 5000); }   // 씬 전체 순회 — 새 조명은 드물게만 생긴다
  if (C.now - (C.nwAt || 0) > 1500) { C.nwAt = C.now; whenIdle(nearWarmJob, 4000); }   // 근처 셰이더 미리 만들기 (아래) — 실제 시간 기준 (dt 는 상한이 있어 느린 PC 에서 한없이 늦어진다)
  adoptStep(); bigTick(); perfMark('L.bigCull');
  if (C.adopt.length === 0 && C.adoptN !== C.ims.length) { C.adoptN = C.ims.length; C.cullAt = 0; }   // 새로 등록되면 바로 한 번 컬링
  if (!C.cullAt || C.now - C.cullAt > 250) { C.cullAt = C.now; C.t = 0;
    const t0 = performance.now();
    if (C.avg > 45) C.R = Math.max(14, C.R - 1); else if (C.avg < 24) C.R = Math.min(30, C.R + .5);
    cullStep(); C.fullBig = false; perfMark('L.cullStep'); C.cullMs = Math.round(performance.now() - t0);
  }
}
// 멀리 옮겨 섰을 때(방화문 · 사다리 · 순간이동): 다음 세 프레임 동안 등 고르기 · 거리 컬링을 바로 다시 한다 — 첫 프레임의 카메라는 아직 옛 자리라 한 번으로는 모자란다
export function perfJump() { if (C) C.jump = 3; }
// 다른 모듈(예전 건물 정리)이 인스턴스를 걷어 낼 때: 컬링이 들고 있는 원본 행렬에도 반영해야 다시 살아나지 않는다
// 늦은 배칭(lateBatch)이 새 메시를 만든 뒤: 안개 거리 컬링 목록에 바로 넣는다 (다음 rebuild 를 기다리지 않게)
export function perfRescanBig() { if (C) scanBig(); }
// 성능 3차: 셰이더를 준비할 대상 — 실제로 그리는 곳 하나만(후처리 렌더 타깃 또는 화면). 예전엔 늘 화면 · 렌더 타깃 둘 다 → 프로그램 2배
export function setWarmTargets(fn) { if (C) C.warmTargets = fn; }
// 성능 3차: 새 점조명은 붙는 즉시 풀로 흡수 — 예전엔 다음 조명 훑기(최대 6초)까지 카메라 레이어에 남아, 그 사이 그린 모든 재질이
//   '점조명 7개' 변형으로 한 번 더 컴파일됐다(프로그램 수 증가 · 끊김). 메인 씬 아래에 붙는 것만 (미니게임 씬 조명은 건드리지 않는다)
export function installLightAddHook(THREE) {
  if (!C || C.addHook) return; C.addHook = true;
  const add0 = THREE.Object3D.prototype.add, scene = C.scene;
  const inScene = o => { for (let a = o; a; a = a.parent) if (a === scene) return true; return false; };
  const absorb = o => { if (!o.isPointLight || o.userData.perfPool) return; if (o.layers.test(C.camera.layers)) { o.layers.disable(0); o.layers.enable(HIDE); } if (!C.src.includes(o)) C.src.push(o); };
  THREE.Object3D.prototype.add = function (...objs) {
    const r = add0.apply(this, objs);
    if (C && (this === scene || inScene(this))) for (const o of objs) { if (!o || !o.isObject3D) continue; if (o.isPointLight) absorb(o); else if (o.children.length) o.traverse(absorb); }
    return r;
  };
}
// 성능 6차: 인스턴스 숨김 규칙 (카메라 자리 → (x, y, z) => 숨기나) — interiorCull.instGate
export function setInstanceGate(fn) { if (C) { C.instGate = fn || null; C.cullAt = 0; } }
export function perfInstanceSource(im) { if (!C) return null; const e = C.ims.find(x => x.im === im); return e || null; }
export function perfInfo() { return C ? { R: C.R, avg: Math.round(C.avg), units: C.units.length, ims: C.ims.length, big: C.big.length, transDropped: C.transDropped || 0, bigFar: C.big.filter(e => e.far).length, lights: C.src.length, cullMs: C.cullMs, rebuildMs: C.rebuildMs, nearWarm: C.nearWarm ? { ...C.nearWarm, busy: !!C.nwBusy } : null } : null; }

// 백그라운드 셰이더 준비: 시작 후 늦게 불러오는 모델(문 · 소품 GLB)은 로딩 때 warmUp 에 빠져, 처음 보는 순간
// 셰이더를 만드느라 1~2초 멈췄다. 층마다 잠깐 visible 로 두고 compileAsync (병렬 컴파일 확장이 없으면 건너뜀).
// 셰이더 예열: 처음 보는 구역마다 새 셰이더를 만드느라 0.1~0.5초씩 멈추던 문제 (측정: 구역 이동마다 87 → 271개 생성).
// 예전처럼 층마다 23번 따로 돌리지 않고, 타이틀 화면에서 씬 전체를 한 번에 컴파일한다.
export async function prewarmFloors(force = false, rt = null) {
  if (!C || (C.prewarm && (!force || C.prewarm.pending))) return;
  const { renderer, scene, camera } = C;
  // 소프트웨어 GL(SwiftShader · llvmpipe)에는 병렬 컴파일이 없어 씬 전체 동기 컴파일이 메인 스레드를 1~2분 멈췄다(타이틀 · 시작 직후 먹통, 자동 점검 시간 초과) → 건너뛴다
  if (window.__gpuSoftware && !(renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile'))) { C.prewarm = { ms: 0, progs: 0, skipped: 'software' }; return; }
  C.prewarm = { pending: true }; if (rt) C.warmRT = rt;
  const t0 = performance.now(), p0 = renderer.info.programs.length, shown = [], hid = [];
  scene.traverse(o => { if (!o.visible && !o.isLight) { o.visible = true; shown.push(o); } if (o.isMesh && !o.layers.test(camera.layers)) { o.layers.enable(0); hid.push(o); } });
  const restore = () => { shown.forEach(o => { o.visible = false; }); hid.forEach(o => o.layers.disable(0)); };
  // 실제 화면은 후처리 렌더 타깃에 그린다 → 톤매핑 · 색공간이 달라 셰이더가 따로 생긴다. 화면 직접 · 렌더 타깃 두 경우 모두 예열
  const prevRT = renderer.getRenderTarget(), targets = C.warmTargets ? C.warmTargets() : [null, ...(rt ? [rt] : [])], pend = [];
  try {
    const par = renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile');
    for (const t of targets) { renderer.setRenderTarget(t); if (par) pend.push(renderer.compileAsync(scene, camera)); else renderer.compile(scene, camera); }
    renderer.setRenderTarget(prevRT); restore(); await Promise.all(pend);
  } catch (e) { renderer.setRenderTarget(prevRT); restore(); }
  C.prewarm = { ms: Math.round(performance.now() - t0), progs: renderer.info.programs.length - p0 }; (window.__prewarm ||= []).push(C.prewarm);
}

// 근처 셰이더 미리 만들기: 전체 예열(prewarmFloors · 메뉴 예열)은 시작 후 50초까지만 돌고, 그 뒤에 생긴 · 바뀐 재질(늦은 모델 · 이벤트 소품 · 재질 교체)이나
//   같은 재질의 다른 변형(인스턴싱 · 그림자 받기 등 — 측정: 별관 2층에 처음 들어갈 때 새 셰이더 15개 중 대부분이 '이미 한 번 컴파일된 재질'의 새 변형)은
//   처음 화면에 들어오는 프레임에 셰이더를 만드느라 멈췄다(새 구역 진입 끊김). 한가할 때 1.5초마다 카메라 40m 안(컬링 목록 기준 — 씬 전체 순회 없음)의
//   아직 다루지 않은 메시를 최대 120개씩 compileAsync 로 미리 준비한다. 이미 있는 셰이더면 캐시 키만 계산하고 끝나므로(메시당 수십 µs) 가볍다.
//   병렬 컴파일 확장이 없는 소프트웨어 GL 은 prewarm 과 같은 이유로 건너뛴다(측정용 window.__nearWarmForce). WebGPU 는 경로가 달라 제외.
const NW_R = 40, NW_MAX = 120;
function nearWarmJob() {
  if (!C || C.nwBusy) return;
  const { renderer, scene, camera } = C;
  if (!renderer.compileAsync || renderer.isWebGPURenderer || !renderer.extensions) return;
  if (typeof window !== 'undefined' && window.__gpuSoftware && !renderer.extensions.has('KHR_parallel_shader_compile') && !window.__nearWarmForce) return;
  const p = camera.getWorldPosition(C.v), done = (C.nwDone ||= new WeakMap()), objs = [];
  const take = o => { if (objs.length >= NW_MAX || !o || !o.material || !o.parent || done.get(o) === o.material) return; done.set(o, o.material); objs.push(o); };
  for (const u of C.units) if (u.c.distanceTo(p) < NW_R + u.r) for (const m of u.ms) take(m);
  for (const e of C.big) if (e.c.distanceTo(p) < NW_R + e.r) take(e.m);
  for (const e of C.ims) take(e.im);
  if (!objs.length) return;
  // compile(scene) 대신 목록만 훑는 대리 객체 — 조명은 실제 씬(target)에서 모은다. 화면에 그리는 대상(후처리 렌더 타깃 · 화면)마다 셰이더가 달라 둘 다
  const proxy = { traverse: f => objs.forEach(f), traverseVisible: () => {} }, prev = renderer.getRenderTarget(), t0 = performance.now(), p0 = renderer.info.programs ? renderer.info.programs.length : 0, pend = [];
  try { for (const t of (C.warmTargets ? C.warmTargets() : [null, ...(C.warmRT ? [C.warmRT] : [])])) { renderer.setRenderTarget(t); pend.push(renderer.compileAsync(proxy, camera, scene)); } }
  catch (e) { /* 컴파일 실패는 실제 그리기에서 다시 보고된다 */ }
  finally { renderer.setRenderTarget(prev); }
  C.nwBusy = true; Promise.all(pend).catch(() => {}).finally(() => { C.nwBusy = false; });
  const st = (C.nearWarm ||= { runs: 0, objs: 0, progs: 0, ms: 0, maxMs: 0 }), ms = performance.now() - t0; st.runs++; st.objs += objs.length; st.progs += (renderer.info.programs ? renderer.info.programs.length : 0) - p0; st.ms += Math.round(ms); st.maxMs = Math.max(st.maxMs, Math.round(ms));
}

// CCTV captures need their own culling/light selection, then restore the player budget.
export function withPerfCamera(camera, indoors, render) {
  if (!C) return render();
  const previousCamera=C.camera, previousIndoors=C.indoors;
  C.camera=camera;C.indoors=!!indoors;
  try {C.fullBig=true;lightNow();cullStep();return render();}
  finally {C.camera=previousCamera;C.indoors=previousIndoors;lightFade(0);cullStep();C.fullBig=false;}
}
