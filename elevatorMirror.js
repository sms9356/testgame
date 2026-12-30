// 승강기 뒷벽 거울 속 사람: 칸(방)은 거울 셰이더가 식으로 그리고(rebuild/elevator08.js), 사람만 진짜 3D 모델을 거울 쪽 눈에서 한 번 더 그려 그 위에 얹는다
//   · 거울 면을 창틀로 삼는 비스듬한 원근 카메라(three Reflector 와 같은 되비친 눈 자리): 좌우를 뒤집지 않으므로 앞뒷면이 그대로이고, 거울 뒤쪽은 앞 자르기면(= 거울 면)이 잘라 낸다.
//     그림은 거울 전체가 아니라 '사람이 비치는 네모'에만 쓴다 → 작은 그림으로도 얼굴이 또렷하다
//   · 새 조명 없음: 그리는 동안만 장면의 자식 목록을 [지금 켜진 등 전부, 비칠 사람]으로 바꾼다. 등 개수 · 환경맵 · 안개가 본 화면과 같아 셰이더도 같다. 모델마다 shaderWarm 방식으로 미리 준비하고, 준비 전에는 아무도 비추지 않는다
//   · 얼굴 빛: 칸 등은 머리 바로 위라 그대로면 얼굴이 까맣다. 진짜 칸에서는 거울과 스테인리스 벽이 빛을 되쏘므로, 그리는 동안만 가장 약한 점조명 하나를 거울 뒤로 빌려 와 그 되쏜 빛을 흉내 낸다 (정전이면 비상등만큼만)
//   · 벽 뒤(복도)에 선 사람은 열린 문 너비로만 보이게 색 없는 가림판(앞벽 · 바닥)을 함께 그린다
//   · 거울이 화면에 보이고 주인공이 가까울 때만 그린다. 그림 한 장을 두 건물이 같이 쓴다. WebGPU 는 예전 금속판 그대로
import { DIM as D, MIRROR as MR } from './rebuild/elevator08.js?v=579';
import { collectWarm, warmBatches } from './shaderWarm.js?v=579';

export const FAR = 9, FADE = 1.5;   // 이보다 먼 주인공은 비추지 않는다 (마지막 1.5m 는 서서히)
// 등급마다 그림 크기 · 계단 줄이기 · 몇 프레임에 한 번
export const TIERS = Object.freeze({ igpu: { w: 320, h: 320, ms: 2, every: 3 }, low: { w: 416, h: 416, ms: 4, every: 2 }, mid: { w: 640, h: 640, ms: 4, every: 1 }, high: { w: 896, h: 896, ms: 4, every: 1 }, ultra: { w: 1024, h: 1024, ms: 4, every: 1 } });

// ── 순수 식 (시험도 쓴다). 자리는 모두 칸 좌표: x 가운데 0 · y 칸 바닥 0 · u 복도 쪽 + ──
// 비칠 수 있는 자리인가: 칸 안이거나, 문이 열렸을 때 그 앞 복도
export function inView(x, y, u, door) {
  if (Math.abs(y) > 1 || u < MR.z + .05) return false; if (u < D.D1 + .02) return Math.abs(x) < D.W + .15;
  return door > .02 && u < 6 && Math.abs(x) < D.DW + (u - D.D1) * 1.6;
}
// 눈 e 에서 본 '거울 속 몸통 상자'가 거울 면에 닿는 네모 [x1, y1, x2, y2] — 거울 밖이면 null. 몸 반지름 r, 키 h
export function bodyRect(e, p, h, r = .46, out = [0, 0, 0, 0]) {
  const de = e.u - MR.z; if (!(de > .03)) return null; let x1 = 9, y1 = 9, x2 = -9, y2 = -9;
  for (const su of [-r, r]) { const t = de / (de + Math.max(.02, p.u + su - MR.z)); for (const s of [-r, r]) { const x = e.x + (p.x + s - e.x) * t; x1 = Math.min(x1, x); x2 = Math.max(x2, x); } for (const y of [p.y - .05, p.y + h + .12]) { const q = e.y + (y - e.y) * t; y1 = Math.min(y1, q); y2 = Math.max(y2, q); } }
  out[0] = Math.max(MR.x1, x1); out[1] = Math.max(MR.y1, y1); out[2] = Math.min(MR.x2, x2); out[3] = Math.min(MR.y2, y2); return out[2] - out[0] > .01 && out[3] - out[1] > .01 ? out : null;
}
// 여러 사람을 담는 네모. 5cm 눈금에 맞춰 사람이 조금 흔들려도 그림 눈금이 떨리지 않는다
export function unionRect(L) { let a = null; for (const q of L) if (q) a = a ? [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])] : [...q]; if (!a) return null; const S = 20;
  return [Math.max(MR.x1, Math.floor(a[0] * S) / S), Math.max(MR.y1, Math.floor(a[1] * S) / S), Math.min(MR.x2, Math.ceil(a[2] * S) / S), Math.min(MR.y2, Math.ceil(a[3] * S) / S)]; }
// 거울 쪽 눈: 눈을 거울 면에 되비친 자리에서 네모를 창틀로 내다본다 → cam.matrixWorld · projectionMatrix. 그림의 왼쪽이 네모의 오른쪽(x2)이다
export function aimMirror(cam, car, e, q, far = 9) {
  const n = e.u - MR.z; cam.position.set(e.x, e.y, MR.z - n); cam.quaternion.set(0, 1, 0, 0); cam.scale.set(1, 1, 1); cam.updateMatrix(); cam.matrixWorld.multiplyMatrices(car, cam.matrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  cam.near = n; cam.far = n + far; cam.projectionMatrix.makePerspective(e.x - q[2], e.x - q[0], q[3] - e.y, q[1] - e.y, n, n + far, cam.coordinateSystem, cam.reversedDepth); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); return cam;
}

// 거울이 되쏘는 빛의 세기: 칸 등(on 0~1) + 비상등(emg 0~1) + 손전등으로 거울을 비출 때(face 0~1)
export const bounce = (on, emg, face) => .76 * on + .07 * emg + .42 * face;
// 빌려 올 등: 그림자 없는 점조명 가운데 p 에 가장 덜 닿는 것
export function weakest(L, p) { let b = null, bk = 1e9; for (const l of L) { if (!l.isPointLight || l.castShadow) continue; const e = l.matrixWorld.elements, k = l.intensity / (.2 + (e[12] - p.x) ** 2 + (e[13] - p.y) ** 2 + (e[14] - p.z) ** 2); if (k < bk) { bk = k; b = l; } } return b; }
const shownIn = (o, scene) => { for (let a = o; a; a = a.parent) { if (a === scene) return true; if (!a.visible) return false; } return false; };

// people(): [{ holder, self }] — self 는 주인공 몸(1인칭이라 본 화면에서 숨겨져 있어도 비춘다). 나머지는 지금 보이는 사람만
// selfOn(): 주인공이 비칠 때인가 (쓰러짐 · 숨음 · 메뉴가 아니다) · tier(): 'igpu' | 'low' | 'mid' | 'high' | 'ultra' · lens(): 손전등 유리의 월드 자리
export function createLiftMirror({ THREE, renderer, scene, camera, lifts, P, people, selfOn = () => true, tier = () => 'mid', lens = null, prepare, restore, nextFrame = () => new Promise(r => requestAnimationFrame(r)), warm = warmBatches }) {
  const V = new THREE.Vector3(), eye = { x: 0, y: 0, u: 0 }, inv = new THREE.Matrix4(), pv = new THREE.Matrix4(), fr = new THREE.Frustum(), box = new THREE.Box3(), cc = new THREE.Color();
  const cam = new THREE.PerspectiveCamera(); cam.name = 'elev_mirror_cam'; cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
  // 가림판: 앞벽 왼쪽 · 오른쪽 · 문 위 + 바닥. 색은 쓰지 않고 깊이만 쓴다
  const occ = new THREE.Group(), oM = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false }); occ.name = 'elev_mirror_occ'; occ.matrixAutoUpdate = false; oM.name = 'MI_ELEV_mirocc';
  const pl = (w, h, x, y, z, flat) => { const g = new THREE.PlaneGeometry(w, h); if (flat) g.rotateX(-Math.PI / 2); g.translate(x, y, z); const m = new THREE.Mesh(g, oM); m.renderOrder = -10; m.frustumCulled = false; occ.add(m); return m; };
  const oL = pl(4, 5, -2, 2, D.D1), oR = pl(4, 5, 2, 2, D.D1); pl(1.2, 2.4, 0, D.DH + 1.2, D.D1); pl(9, 9, 0, -.012, 2.6, true);
  let rt = null, T = null, key = '', busy = false, dead = false, lights = [], lightN = 0, frame = 0, lastE = null; const warmed = new WeakMap(), rects = [];
  const st = { near: false, draws: 0, shown: [], rect: null, warms: 0, fail: 0, size: null };

  function size() { const k = TIERS[tier()] ? tier() : 'mid'; if (k === key) return; key = k; T = TIERS[k]; if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(T.w, T.h, { type: THREE.HalfFloatType, samples: T.ms, generateMipmaps: false, stencilBuffer: false }); rt.texture.name = 'elev_mirror'; st.size = [T.w, T.h, T.ms]; }   // 크기가 바뀔 때만 새로 (예전 것은 바로 버린다)
  // 본 화면에 켜져 있는 등 전부. 개수가 달라지면 셰이더를 다시 고르느라 멈칫하므로 똑같이 맞춘다 (부모가 꺼지면 바로 · 새로 생긴 등은 15번마다)
  function lampList() { if (--lightN < 0 || !lights.every(l => shownIn(l, scene))) { lightN = 15; lights = []; const go = o => { if (!o.visible) return; if (o.isLight && o.layers.test(camera.layers)) lights.push(o); for (const c of o.children) go(c); }; go(scene); } return lights; }

  // 한 장 그리기: 등 + 가림판 + 사람만
  function draw(E, list) {
    const R = renderer, keep = { ch: scene.children, bg: scene.background, mw: scene.matrixWorldAutoUpdate, rt: R.getRenderTarget(), ac: R.autoClear, sh: R.shadowMap.autoUpdate, xr: R.xr && R.xr.enabled, ca: R.getClearAlpha() }, vis = list.map(h => h.visible), L = lampList(); if (R.shadowMap.enabled && L.some(l => l.castShadow && l.shadow && !l.shadow.map)) return false;   // 그림자 그림이 아직 없으면(첫 프레임) 다음에
    R.getClearColor(cc); let lend = null, own = null;
    try { if (E) { const u = E.v.mirror.u; V.set(0, 1.45, MR.z - .5).applyMatrix4(E.v.car.matrixWorld); lend = weakest(L, V); if (lend) { own = { m: lend.matrixWorld.clone(), c: lend.color.getHex(), i: lend.intensity, d: lend.distance, k: lend.decay }; lend.matrixWorld.setPosition(V); lend.color.setHex(u.uL.value > 0 ? 0xfff4e2 : 0xffd9a0); lend.intensity = bounce(u.uL.value, u.uE.value, u.uFlash.value * Math.max(0, -u.uFd.value.z)); lend.distance = 7; lend.decay = 1.2; } }
      for (const h of list) { h.visible = true; h.updateWorldMatrix(true, true); } scene.children = E ? [...L, occ, ...list] : [...L, ...list]; scene.background = null; scene.matrixWorldAutoUpdate = false; R.shadowMap.autoUpdate = false; if (R.xr) R.xr.enabled = false; R.autoClear = true; R.setClearColor(0, 0); R.setRenderTarget(rt); R.render(scene, cam); }
    finally { if (own) { lend.matrixWorld.copy(own.m); lend.color.setHex(own.c); lend.intensity = own.i; lend.distance = own.d; lend.decay = own.k; } scene.children = keep.ch; scene.background = keep.bg; scene.matrixWorldAutoUpdate = keep.mw; R.shadowMap.autoUpdate = keep.sh; if (R.xr) R.xr.enabled = keep.xr; R.autoClear = keep.ac; R.setClearColor(cc, keep.ca); R.setRenderTarget(keep.rt); list.forEach((h, i) => { h.visible = vis[i]; }); }
    st.draws++; return true;
  }
  // 모델 하나 준비: 셰이더를 작은 묶음으로 만들고 한 번 몰래 그려 정점 · 뼈대까지 올려 둔다 → 문 앞에서 멈칫하지 않는다. 화질이 바뀌면 다시
  function ready(h) { const m = h.userData.characterModel; if (!m) return false; const q = warmed.get(m); if (q && q.key === key) return q.ok; if (busy) return false; const w = { key, ok: false }; warmed.set(m, w); busy = true; job(h, m, w).catch(e => { st.fail++; console.warn('[거울] 준비 실패 — 비추지 않는다', e); }).finally(() => { busy = false; }); return false; }
  async function job(h, m, w) {
    await warm({ renderer, scene, camera, target: rt, objects: [...collectWarm(m), ...collectWarm(occ)], batch: 6, nextFrame, prepare, restore }); await nextFrame(); if (dead || w.key !== key || h.userData.characterModel !== m) { warmed.delete(m); return; }
    h.updateWorldMatrix(true, true); V.setFromMatrixPosition(h.matrixWorld); cam.position.set(V.x, V.y + 1, V.z + 3); cam.quaternion.set(0, 0, 0, 1); cam.scale.set(1, 1, 1); cam.updateMatrix(); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); cam.near = .1; cam.far = 9; cam.projectionMatrix.makePerspective(-.05, .05, .05, -.05, .1, 9, cam.coordinateSystem, cam.reversedDepth); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.layers.mask = camera.layers.mask;
    for (let i = 0; i < 60 && !draw(null, [h]); i++) await nextFrame(); w.ok = true; st.warms++;
  }

  // 한 프레임 (카메라를 놓은 뒤 · 본 화면을 그리기 전)
  function tick() {
    if (dead) return; frame++; size(); st.near = false; st.shown.length = 0; let pick = null, all = null; const on = P.floor === 0;
    for (const E of lifts) { const v = E.v, u = v.mirror.u; if (!u) continue; u.uMK.value = 0; if (!on || !v.car.visible) continue; const d = Math.hypot(P.x - E.center[0], P.z - E.center[1]); if (d > FAR || Math.abs((P.sh || 0) - E.y) > 3) continue; st.near = true; if (!pick || d < pick.d) pick = { E, d }; }
    all = people(); for (const q of all) if (q.self || pick) ready(q.holder);   // 주인공은 모델이 오는 대로, 일행은 승강기에 다가왔을 때
    if (!pick) { lastE = null; return; } const { E, d } = pick, car = E.v.car, u = E.v.mirror.u; camera.updateMatrixWorld(); car.updateWorldMatrix(true, false); inv.copy(car.matrixWorld).invert();
    V.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); eye.x = V.x; eye.y = V.y; eye.u = V.z; u.uCam.value.copy(V); camera.getWorldDirection(V); u.uFd.value.copy(V).transformDirection(inv);
    { const l = lens && lens(V); if (l) u.uLens.value.copy(l).applyMatrix4(inv); else u.uLens.value.set(eye.x + .16, eye.y - .2, eye.u); }
    // 거울이 화면에 보이는가 (앞에 있고 · 시야 안)
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pv, camera.coordinateSystem, camera.reversedDepth); box.min.set(MR.x1, MR.y1, MR.z - .01); box.max.set(MR.x2, MR.y2, MR.z + .01); box.applyMatrix4(car.matrixWorld);
    if (eye.u < MR.z + .05 || !fr.intersectsBox(box)) { lastE = null; return; }
    const list = []; rects.length = 0; const door = E.door;
    for (const q of all) { const h = q.holder; if (q.self ? !selfOn() : !shownIn(h, scene)) continue; if (!h.userData.characterModel || !ready(h)) continue; V.setFromMatrixPosition(h.matrixWorld); if (q.self) V.copy(h.position); V.applyMatrix4(inv); if (!inView(V.x, V.y, V.z, door)) continue;
      const r = bodyRect(eye, { x: V.x, y: V.y, u: V.z }, 1.8); if (r) { list.push(h); rects.push(r); } }
    if (!list.length) { lastE = null; return; } st.shown.push(...list);
    if (lastE !== E || frame % T.every === 0) { const q = unionRect(rects), op = D.DW * Math.max(0, E.v.carR.position.x / D.DW); oL.position.x = -op; oR.position.x = op; occ.matrix.copy(car.matrixWorld); occ.updateMatrixWorld(true); cam.layers.mask = camera.layers.mask; aimMirror(cam, car.matrixWorld, eye, q); if (!draw(E, list)) return; u.uMR.value.fromArray(q); st.rect = q; }
    lastE = E; u.tM.value = rt.texture; u.uMK.value = Math.min(1, (FAR - d) / FADE);
  }
  return { tick, st, get near() { return st.near; }, get target() { return rt; }, dispose() { dead = true; if (rt) rt.dispose(); rt = null; oM.dispose(); occ.children.forEach(m => m.geometry.dispose()); for (const E of lifts) if (E.v.mirror.u) { E.v.mirror.u.uMK.value = 0; E.v.mirror.u.tM.value = null; } } };
}
