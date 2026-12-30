// 늦은 정적 배칭 · 건물 실내 컬링 · 글로우 스프라이트 인스턴싱 (성능 2차)
//   GTX 1650 + 4코어 노트북 CPU(최소 사양)에서 병목은 GPU 가 아니라 드로우콜마다 드는 메인 스레드 비용(90~140µs)이었다.
//   정문 1,800 · 광장 1,500 · 매점 1,200 드로우의 대부분이 로딩 뒤에 붙은 이름 없는 소품 메시(bakeStatic 이 끝난 뒤 OUT 에 붙은 것),
//   색만 다른 재질의 구운 조각, 청크 소품, 글로우 스프라이트였다.
//
//   1) 늦은 정적 배칭: 장면이 다 붙은 뒤, 움직이지 않는 단일 재질 메시를 (묶음 · 24m 칸 · 높이 띠 · 건물/층 · 재질 서명) 별로 한 메시로 합친다.
//      색만 다른 일반 재질(MeshStandard/Lambert/Phong/Basic)은 색을 정점 색으로, 거칠기 · 금속성은 정점 속성으로 구워 한 재질로 묶는다.
//      원본은 장면에 그대로 둔다 — 충돌 · 레이캐스트 · 조사 지점 · 다른 코드가 쥔 참조는 전부 그대로이고, '그릴 때만' 레이어 검사에서 빠진다.
//      원본이 움직이거나 · 숨겨지거나 · 떨어지거나 · 재질/색이 바뀌면 그 칸을 바로 풀고(원본이 다시 그려진다) 다음 배칭에서 그 물체는 뺀다.
//   2) 건물 실내 컬링: 재건축 본관 · 별관 · 신축 시설 안(외벽 안쪽에 완전히 들어가는 물체)은 카메라가 그 건물 안이나 근처가 아니면 그리지 않는다.
//      건물 안에서는 다른 층(계단실에 있을 때는 바로 위아래 층은 남김)을 그리지 않는다. 발광 재질(형광등 덮개)과 스프라이트는 창밖에서 보이도록 남긴다.
//   3) 그림자: 바깥 소품은 큰 물체(반경 1.5m 이상, 납작하지 않은 것)만 그림자를 드리운다. 실내 규칙(0.18~2.2m)은 그대로.
//   4) 가산 혼합 글로우 스프라이트(등 · 표지 · 경광등 수백 개)는 텍스처 · 안개 설정별로 인스턴스 한 번에 그린다. 투명도 · 위치 · 보임은 매 프레임 따라간다.
//   ?perfbase 면 아무것도 하지 않는다 (같은 세션에서 전후 비교).
const CELL = 24, CELL_OUT = 64, BAND = 4, MAX_V = 196608, NEAR_RB = 12, NEAR_FAC = 14, CHECK_SLICE = 6000;
const RENDER = { depth: 0 };
const NAME_SKIP = /door|item|btn|button|switch|key|clue|elev|lift|hand|needle|fan|blade|flag|spin|rotor|ghost|npc|mina|anim|swing|wave|flicker|blink/i;
const UD_SKIP = /anim|spin|rot|sway|flick|blink|bob|door|item|pick|grab|clue|interact|npc|ghost|move|follow/i;
const SIMPLE = new Set(['MeshStandardMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial', 'MeshBasicMaterial']);
const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'displacementMap', 'envMap', 'specularMap', 'gradientMap'];

export function isPerfBase() { return typeof location !== 'undefined' && /[?&]perfbase\b/.test(location.search); }

// 바깥 그림자 규칙: 큰 물체(반경 1.5m+ · 높이 0.4m+)만. 인스턴스(풀 · 나무 등)는 기존대로 끔
export function outdoorCasts(r, h, instanced = false) { return !instanced && r >= 1.5 && h >= .4; }
// 실내 규칙 (trimShadowCasters 와 같음): 아주 작은 것 · 큰 판은 받기만
export function indoorCasts(r, instanced = false) { return !instanced && r >= .18 && r <= 2.2; }

// 그릴 때만 빠지는 레이어: 레이캐스트 · 컬링 코드(layers.enable/disable/mask)는 평소처럼 동작한다
//   p6: 성능 6차 실내 · 층 컬링 게이트 (interiorCull) — 같은 레이어 객체를 함께 쓴다 (THREE 마다 클래스 하나: instanceof 가 두 모듈에서 같게)
const GL_CLASS = new WeakMap();
export function makeGatedLayersClass(THREE) {
  let C = GL_CLASS.get(THREE.Layers); if (C) return C;
  C = class GatedLayers extends THREE.Layers {
    constructor(mask = 1) { super(); this.mask = mask; this.lbOff = false; this.ig = null; this.p6 = null; }
    test(l) { if (RENDER.depth > 0 && (this.lbOff || (this.ig !== null && this.ig.off) || (this.p6 !== null && this.p6.off))) return false; return (this.mask & l.mask) !== 0; }
  };
  GL_CLASS.set(THREE.Layers, C); return C;
}
export const renderDepth = RENDER;

// 정점 병합: 목록의 (지오메트리 · 묶음 기준 행렬 · 색)을 하나의 BufferGeometry 로. 색(rgb)이 주어지면 color 속성을 굽는다
export function mergeInto(THREE, items, { color = false, rm = false } = {}) {
  let nv = 0, ni = 0; const names = new Set();
  for (const it of items) { const g = it.g; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const g0 = items[0].g, keep = Object.keys(g0.attributes).filter(k => k !== 'color' || !color);
  for (const k of keep) names.add(k);
  const out = {}; for (const k of names) out[k] = new Float32Array(nv * g0.attributes[k].itemSize);
  const col = color ? new Float32Array(nv * 3) : null, rmA = rm ? new Float32Array(nv * 2) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let vo = 0, io = 0;
  for (const it of items) {
    const g = it.g, m = it.m, n = g.attributes.position.count, flip = m.determinant() < 0; nm.getNormalMatrix(m);
    for (const k of names) {
      const a = g.attributes[k], s = a.itemSize, o = out[k];
      if (k === 'position') for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); o[(vo + i) * 3] = v.x; o[(vo + i) * 3 + 1] = v.y; o[(vo + i) * 3 + 2] = v.z; }
      else if (k === 'normal') for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); o[(vo + i) * 3] = v.x; o[(vo + i) * 3 + 1] = v.y; o[(vo + i) * 3 + 2] = v.z; }
      else if (k === 'tangent') for (let i = 0; i < n; i++) { v.set(a.getX(i), a.getY(i), a.getZ(i)).transformDirection(m); o[(vo + i) * 4] = v.x; o[(vo + i) * 4 + 1] = v.y; o[(vo + i) * 4 + 2] = v.z; o[(vo + i) * 4 + 3] = a.getW(i) * (flip ? -1 : 1); }
      else for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) o[(vo + i) * s + c] = a.getComponent(i, c);
    }
    if (col) { const ca = it.vc ? g.attributes.color : null, r = it.c[0], gg = it.c[1], b = it.c[2];
      for (let i = 0; i < n; i++) { const j = (vo + i) * 3; col[j] = r * (ca ? ca.getX(i) : 1); col[j + 1] = gg * (ca ? ca.getY(i) : 1); col[j + 2] = b * (ca ? ca.getZ(i) : 1); } }
    if (rmA) for (let i = 0; i < n; i++) { rmA[(vo + i) * 2] = it.rm[0]; rmA[(vo + i) * 2 + 1] = it.rm[1]; }
    if (g.index) { const a = g.index; for (let i = 0; i < a.count; i += 3) { const x = a.getX(i) + vo, y = a.getX(i + 1) + vo, z = a.getX(i + 2) + vo; idx[io++] = x; idx[io++] = flip ? z : y; idx[io++] = flip ? y : z; } }
    else for (let i = 0; i < n; i += 3) { idx[io++] = vo + i; idx[io++] = vo + (flip ? i + 2 : i + 1); idx[io++] = vo + (flip ? i + 1 : i + 2); }
    vo += n;
  }
  const geo = new THREE.BufferGeometry();
  for (const k of names) geo.setAttribute(k, new THREE.BufferAttribute(out[k], g0.attributes[k].itemSize));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (rmA) geo.setAttribute('lbRM', new THREE.BufferAttribute(rmA, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}

const texSig = t => t ? (t.isTexture ? t.uuid : '?') : 0;
// 재질 서명: recolor 가능하면 색(과 rm 이면 거칠기 · 금속성)을 뺀 서명, 아니면 재질 자체(uuid)
export function materialKey(m, { recolor = true, rm = false } = {}) {
  const own = k => Object.prototype.hasOwnProperty.call(m, k);
  const simple = recolor && SIMPLE.has(m.type) && !own('onBeforeCompile') && !own('customProgramCacheKey') && !m.clippingPlanes &&
    !m.transparent && m.opacity >= 1 && !(m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b) && m.emissiveIntensity > 0) && !m.emissiveMap && !m.aoMap && !m.lightMap && !m.wireframe;
  if (!simple) { const sig = paramSig(m); return { key: sig ? 'p' + sigId(sig) : 'u:' + m.uuid, simple: false, rm: false }; }
  const useRM = rm && m.type === 'MeshStandardMaterial';
  const o = [m.type, m.side, m.flatShading, m.fog, m.alphaTest, m.depthTest, m.depthWrite, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.toneMapped, m.dithering, m.blending, m.colorWrite, m.vertexColors ? 1 : 0, m.shadowSide, m.forceSinglePass, JSON.stringify(m.defines || {})];
  if (!useRM && m.roughness !== undefined) o.push(m.roughness, m.metalness);
  if (m.envMapIntensity !== undefined) o.push(m.envMapIntensity);
  if (m.normalScale) o.push(m.normalScale.x, m.normalScale.y, m.normalMapType);
  if (m.bumpScale !== undefined) o.push(m.bumpScale);
  if (m.shininess !== undefined) o.push(m.shininess, m.specular && m.specular.getHex(), m.reflectivity);
  if (m.combine !== undefined) o.push(m.combine);
  for (const k of TEX_KEYS) o.push(texSig(m[k]));
  return { key: 's:' + o.join('|'), simple: true, rm: useRM };
}

// 성능 3차: 일반 재질이 아닌 것(발광 · aoMap · 거시 변이 패치 등)도 '설정이 모두 같은 다른 재질 객체'끼리는 한 칸으로 (예전엔 재질 uuid 가 달라 못 합쳤다 —
//   GLB 마다 · 설치 함수마다 같은 설정으로 새로 만든 재질). 알 수 없는 값(함수 · 잘라내기 평면 · 직접 만든 셰이더 패치)이 있으면 null → 재질 자체로
const SIG_IDS = new Map(), sigId = sig => { let i = SIG_IDS.get(sig); if (i === undefined) SIG_IDS.set(sig, i = SIG_IDS.size); return i; };   // 긴 서명 → 짧은 번호 (칸 키 문자열이 커지지 않게)
const SIG_SKIP = new Set(['uuid', 'id', 'name', 'version', 'userData', '_listeners', 'onBeforeCompile', 'customProgramCacheKey', 'onBuild', 'onBeforeRender', 'onAfterRender']);
export function paramSig(m) {
  const own = k => Object.prototype.hasOwnProperty.call(m, k), ud = m.userData || {};
  const macro = !!(ud.macroU && ud.macroU.isVector3 && ud.macroPrev === false && own('onBeforeCompile'));   // surfaceMacro 패치(앞선 패치 없음)만 허용 — 차이는 uniform(macroU)과 바닥 광택(macroGloss)뿐
  if ((own('onBeforeCompile') || own('customProgramCacheKey')) && !macro) return null;
  if (m.isShaderMaterial || m.isRawShaderMaterial || m.clippingPlanes) return null;
  const o = [m.type];
  for (const k of Object.keys(m).sort()) {
    if (SIG_SKIP.has(k)) continue; const v = m[k];
    if (v === null || v === undefined || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') o.push(k + '=' + v);
    else if (v.isColor) o.push(k + '=' + v.getHexString());
    else if (v.isTexture) o.push(k + '=' + v.uuid);
    else if (v.isVector2 || v.isVector3 || v.isVector4 || v.isEuler || v.isMatrix3 || v.isQuaternion) o.push(k + '=' + v.toArray().join(','));
    else if (Array.isArray(v) && v.every(x => typeof x === 'number')) o.push(k + '=' + v.join(','));
    else if (k === 'defines' && typeof v === 'object') o.push(k + '=' + JSON.stringify(v));
    else return null;
  }
  if (macro) o.push('mc=' + ud.macroU.toArray().join(','), 'gl=' + (ud.macroGloss || 0));   // 바닥 광택(형광등 반사)이 다르면 셰이더도 다르다
  return o.join('|');
}

// 거칠기 · 금속성을 정점 속성(lbRM)에서 읽는 재질 패치 (WebGL 전용)
function patchRM(THREE, mat) {
  mat.roughness = 1; mat.metalness = 1;
  mat.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 lbRM;\nvarying vec2 vLbRM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLbRM = lbRM;');
    s.fragmentShader = 'varying vec2 vLbRM;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace('= roughness;', '= roughness * vLbRM.x;'))
      .replace('#include <metalnessmap_fragment>', THREE.ShaderChunk.metalnessmap_fragment.replace('= metalness;', '= metalness * vLbRM.y;'));
  };
  mat.customProgramCacheKey = () => 'lbRM1';
}

export function createLateBatch(ctx) {
  const { THREE, renderer, scene, camera, world = null, floors = [], getRBG = () => null, getRT = () => null, onBatched = () => {} } = ctx;
  const BIG_OUT = !!ctx.pass4, REFS_LEAN = !!ctx.pass4;   // 성능 4차 규칙 (game.js 가 ?nopass4 가 아니면 켠다)
  // 성능 5차: 문 · 조명 · 스위치 기록은 참조로 빼지 않는다(닫힌 문 · 문틀은 합치고, 움직이거나 바뀐 것만 감시가 풀어 따로 그린다) · 풀린 칸은 바뀐 것만 빼고 바로 다시 묶는다 · 혼자 남은 메시는 더 큰 칸에서 재질끼리 ·
  //   바깥 작은 소품(반경 1.5m 미만)은 32m 칸 · lbSmall 표시(staticDistanceLOD 가 40/60m 밖을 생략) · 재질 버전만 바뀐 것(맵 · 패치 그대로)은 풀지 않는다 · 감시는 프레임당 2천 노드
  const P5 = !!ctx.pass5, SLICE = P5 ? 2000 : CHECK_SLICE, SMALL_R = 1.5, CELL_SMALL = 32, SUPER_OUT = 128;
  const getTargets = ctx.getTargets || (() => { const rt = getRT(); return [null, ...(rt ? [rt] : [])]; });   // 성능 3차: 실제로 그리는 대상만
  const GatedLayers = makeGatedLayersClass(THREE);
  const WEBGL = !!renderer && !renderer.isWebGPURenderer && !(typeof ctx.webgpu === 'boolean' && ctx.webgpu);
  const RM = WEBGL && ctx.rm !== false;
  const S = { cells: [], nodes: [], nodeCells: new Map(), batched: new WeakSet(), vol: new WeakMap(), matVol: new WeakMap(), matCache: new Map(), checkI: 0,
    volAt: new WeakMap(), singles: new WeakSet(), frozen: new WeakSet(),
    stats: { runs: 0, cells: 0, merged: 0, dissolved: 0, verts: 0, ms: 0, pending: 0, gated: 0, glows: 0, glowGroups: 0, last: null } };
  // 성능 3차: 한 번 움직인 물체를 영원히 빼던 규칙 → 마지막 움직임 뒤 45초 조용하면 다시 후보 (4번 이상 움직이면 계속 뺀다). 정착 · 재배치로 한 번 옮겨진 소품이 끝내 안 합쳐지던 문제
  const VOL_QUIET = 45000, volBad = o => { const v = S.vol.get(o) || 0; if (!v) return false; if (v >= 4) return true; return performance.now() - (S.volAt.get(o) || 0) < VOL_QUIET; };
  const B = [];   // 건물: { x0,x1,z0,z1 (실내 판정 상자) · fx0.. (근처 판정 상자) · y0,y1 · fh · n · near · stairs · gAll · gs[] }
  const gate = o => { if (!(o.layers instanceof GatedLayers)) { const g = new GatedLayers(o.layers.mask); o.layers = g; } return o.layers; };
  const containers = () => { const s = new Set(scene.children); for (const F of floors) if (F) { if (F.interior) s.add(F.interior); if (F.shell) s.add(F.shell); } if (world && world.OUT) s.add(world.OUT); return s; };

  // ── 건물 목록 (재건축 본관 · 별관 + 신축 시설 FAC_*)
  function buildings() {
    if (B.length) return B;
    const R = getRBG();
    if (R) for (const b of [R.MAIN, R.ANX]) {
      if (!b || !b.layout || !b.toWorld || !b.spec) continue;
      const L = b.layout, c = [[-L.L / 2, L.zN], [L.L / 2, L.zS]].map(([a, d]) => b.toWorld(a, d)), FH = b.spec.FH || 3.6, n = b.spec.floors || 1;
      const x0 = Math.min(c[0][0], c[1][0]), x1 = Math.max(c[0][0], c[1][0]), z0 = Math.min(c[0][1], c[1][1]), z1 = Math.max(c[0][1], c[1][1]);
      const stairs = (b.stairwells || []).map(s => { const p = [b.toWorld(s.x1, s.z1), b.toWorld(s.x2, s.z2)]; return { x0: Math.min(p[0][0], p[1][0]) - 1.5, x1: Math.max(p[0][0], p[1][0]) + 1.5, z0: Math.min(p[0][1], p[1][1]) - 1.5, z1: Math.max(p[0][1], p[1][1]) + 1.5 }; });
      // 외벽 바깥면 = 레이아웃 경계 → 0.45m 안쪽까지는 외벽 · 창 · 창틀(남긴다), 그 안쪽에 완전히 들어가는 것만 실내
      B.push({ root: b.root, x0: x0 + .45, x1: x1 - .45, z0: z0 + .45, z1: z1 - .45, y0: b === R.MAIN ? -4.5 : -.5, y1: n * FH - .2, base: 0, fh: FH, n, near: NEAR_RB, stairs, gAll: { off: false }, gs: Array.from({ length: n }, () => ({ off: false })), name: b.root && b.root.name });
    }
    for (const g of scene.children) {
      const fb = g.userData && g.userData.facBox; if (!fb || !/^FAC_/.test(g.name)) continue;
      B.push({ root: g, x0: fb.x0 + .45, x1: fb.x1 - .45, z0: fb.z0 + .45, z1: fb.z1 - .45, y0: -.5, y1: fb.H - .2, base: 0, fh: fb.fh || 3.6, n: 0, near: NEAR_FAC, stairs: [], gAll: { off: false }, gs: [], name: g.name });
    }
    return B;
  }
  const insideOf = bb => { for (let i = 0; i < B.length; i++) { const b = B[i]; if (bb.min.x >= b.x0 && bb.max.x <= b.x1 && bb.min.z >= b.z0 && bb.max.z <= b.z1 && bb.min.y >= b.y0 && bb.max.y <= b.y1) return i; } return -1; };
  const storeyOf = (b, bb) => { if (!b.n) return -1; const k = Math.floor((bb.min.y + .05 - b.base) / b.fh); return k >= 0 && k < b.n && bb.max.y <= b.base + (k + 1) * b.fh + .05 ? k : -1; };
  const gateFor = (bi, st) => { const b = B[bi]; return st >= 0 && b.gs[st] ? b.gs[st] : b.gAll; };

  // 카메라 위치별 실내 게이트 (그리기마다 — CCTV · 거울 같은 다른 카메라도 그 위치 기준)
  const _p = new THREE.Vector3();
  function applyGates(cam) {
    if (!B.length) return null;
    const prev = []; for (const b of B) { prev.push(b.gAll.off); for (const g of b.gs) prev.push(g.off); }
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
    for (const b of B) {
      const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1), d = Math.hypot(dx, dz), far = d > b.near || y > b.y1 + 40;
      b.gAll.off = far;
      const inside = dx === 0 && dz === 0 && y >= b.y0 && y <= b.y1 + 1.5;
      if (!b.n) continue;
      if (far) { for (const g of b.gs) g.off = true; continue; }
      if (!inside) { for (const g of b.gs) g.off = false; continue; }
      const s = Math.min(b.n - 1, Math.max(0, Math.floor((y - b.base) / b.fh))), stair = b.stairs.some(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
      for (let k = 0; k < b.gs.length; k++) b.gs[k].off = stair ? Math.abs(k - s) > 1 : k !== s;
    }
    return prev;
  }
  function restoreGates(prev) { if (!prev) return; let i = 0; for (const b of B) { b.gAll.off = prev[i++]; for (const g of b.gs) g.off = prev[i++]; } }

  // renderer.render 감싸기: 그리는 동안만 게이트가 켜진다 (레이캐스트 · 컬링 코드에는 보통 레이어)
  if (renderer && !renderer.__lbWrapped) {
    const r0 = renderer.render;
    renderer.render = function (sc, cam) {
      const prev = cam && cam.matrixWorld && sc === scene ? applyGates(cam) : null;
      RENDER.depth++;
      try { return r0.call(this, sc, cam); } finally { RENDER.depth--; restoreGates(prev); }
    };
    renderer.__lbWrapped = true;
  }

  // ── 후보 수집
  const bb = new THREE.Box3(), _b2 = new THREE.Box3(), sz = new THREE.Vector3(), ctr = new THREE.Vector3(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  function refsOf() {
    const objs = new Set(), mats = new Set(), seen = new Set();
    const walk = (val, d) => { if (!val || typeof val !== 'object' || seen.has(val) || d > 5) return; seen.add(val);
      if (val.isObject3D) { objs.add(val); return; } if (val.isMaterial) { mats.add(val); return; }
      if (val.isTexture || val.isBufferGeometry || val.isBufferAttribute || ArrayBuffer.isView(val)) return;
      if (Array.isArray(val)) { for (const x of val) walk(x, d + 1); return; }
      for (const k of Object.keys(val)) { if (k === 'OUT' || k === 'interior' || k === 'shell' || k === 'root') continue; walk(val[k], d + 1); } };
    // 성능 4차: 조사 지점(props) 기록이 쥔 물체는 대부분 움직이지 않는 가구 · 벽 장식이라 빼지 않는다 — 움직이거나 숨기면 감시가 그 칸을 바로 푼다 (?nopass4 면 예전처럼 뺀다)
    if (world) { walk(world.items, 0); if (!P5) walk(world.doors, 0); if (!REFS_LEAN) walk(world.props, 0); walk(world.ghosts, 0); walk(world.notes, 0); }
    for (const F of floors) if (F) { if (!P5) { walk(F.lamps, 0); walk(F.doors, 0); } walk(F.items, 0); if (!REFS_LEAN) walk(F.props, 0); }
    const R = getRBG(); if (R) { if (!P5) { walk(R.MAIN && R.MAIN.doors, 0); walk(R.ANX && R.ANX.doors, 0); walk(R.switches, 0); walk(R.lamps, 0); } walk(R.gate, 0); }
    return { objs, mats };
  }
  function collect() {
    const C = containers(), refs = refsOf(), anim = new Set(), list = [];
    scene.updateMatrixWorld();
    // 인물 · 뼈대 · LOD: 그 물체를 품은 작은 묶음(반경 6m 미만 — NPC 루트 등)까지 통째로 뺀다
    const small = new Map(), isSmall = g => { let v = small.get(g); if (v === undefined) { bb.makeEmpty(); g.traverse(x => { if (x.isMesh && !x.isSkinnedMesh && x.geometry) { if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); _b2.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld); bb.union(_b2); } }); v = bb.isEmpty() || bb.getSize(sz).length() <= 12; small.set(g, v); } return v; };
    scene.traverse(o => { if (o.isSkinnedMesh || o.isLOD) { let a = o; while (a.parent && a.parent !== scene && !C.has(a.parent) && isSmall(a.parent)) a = a.parent; anim.add(a); } });
    const visit = (o, cont, ok) => {
      for (const c of o.children) {
        if (!c.visible || c.isCamera || c.isLight) continue;
        const nextCont = C.has(c) ? c : cont;
        if (c.userData && c.userData.noBatch) continue;
        let ok2 = ok && !anim.has(c) && !refs.objs.has(c) && !NAME_SKIP.test(c.name || '') && !(c.userData && Object.keys(c.userData).some(k => UD_SKIP.test(k))) && !volBad(c);
        if (c.isMesh && ok2 && nextCont === cont && cont) { const why = reject(c, refs); if (!why) list.push({ o: c, cont }); }
        if (c.children.length) visit(c, nextCont, C.has(c) ? true : ok2);
      }
    };
    for (const top of scene.children) { if (top.isCamera || top.isLight || !top.visible) continue; if (top.userData && (top.userData.perfPool || top.userData.noBatch)) continue; visit(top, top, !anim.has(top)); }
    S.refMats = refs.mats;
    return list;
  }
  function reject(o, refs) {
    if (S.batched.has(o) || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.isLine || o.isPoints || o.isSprite) return 'type';
    if (volBad(o) || (S.matVol.get(o) || 0) >= 3) return 'vol';
    const g = o.geometry, m = o.material;
    if (!g || !m || Array.isArray(m) || g.isInstancedBufferGeometry || !g.attributes.position || g.morphAttributes && Object.keys(g.morphAttributes).length) return 'geo';
    if (g.drawRange && (g.drawRange.start !== 0 || g.drawRange.count !== Infinity)) return 'range';
    if (m.isShaderMaterial || m.isRawShaderMaterial || m.transparent || m.opacity < 1 || m.visible === false) return 'mat';
    if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || o.onAfterRender !== THREE.Object3D.prototype.onAfterRender) return 'cb';
    if ((o.layers.mask & ~(1 | 128)) !== 0 || !(o.layers.mask & (1 | 128))) return 'layers';
    return null;
  }

  // ── 칸 만들기
  function plan(list) {
    buildings(); S.singles = new WeakSet(); const mkc = new Map();
    const refsM = S.refMats || new Set(), buckets = new Map();
    for (const { o, cont } of list) {
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
      bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (bb.isEmpty()) continue; bb.getSize(sz); bb.getCenter(ctr);
      const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      const bi = insideOf(bb), st = bi >= 0 ? storeyOf(B[bi], bb) : -1;
      const m = o.material, emissive = m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b) && m.emissiveIntensity > 0;
      const gi = bi >= 0 && !emissive ? gateFor(bi, st) : null;
      const out = bi < 0 && !!world && cont === world.OUT;   // 바깥 = OUT 아래 · 건물 밖 (경비실 · 방송실 소품 등 다른 묶음은 실내 규칙)
      let cast = o.castShadow; if (cast) cast = out ? outdoorCasts(r, sz.y) : indoorCasts(r);
      if (o.userData.keepShadow) cast = o.castShadow;
      let mk = mkc.get(m); if (!mk) mkc.set(m, mk = materialKey(m, { recolor: !refsM.has(m), rm: RM }));   // 재질별 한 번 (같은 재질 메시 수천 개)
      const gsig = (g.index ? 'i' : 'n') + Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize).join(',');   // 속성 구성이 같은 것끼리만 (color 유무 포함)
      inv.copy(cont.matrixWorld).invert(); ctr.applyMatrix4(inv);
      const small = P5 && out && BIG_OUT && r < SMALL_R;
      const cs = small ? CELL_SMALL : bi < 0 && BIG_OUT ? CELL_OUT : CELL, band = bi < 0 && BIG_OUT ? BAND * 4 : BAND;   // 성능 4차: 건물 밖은 64m 칸 · 16m 띠 (드로콜이 병목 — 칸마다 재질 수만큼 드로가 생겼다)
      const rest = '|' + (gi ? bi + ':' + st : '-') + '|' + mk.key + '|' + cast + o.receiveShadow + o.frustumCulled + '|' + o.renderOrder + '|' + gsig + '|' + texSig(o.customDepthMaterial) + texSig(o.customDistanceMaterial) + (small ? '|s' : '');
      const key = cont.uuid + '|' + Math.floor(ctr.x / cs) + ',' + Math.floor(ctr.z / cs) + ',' + Math.floor(ctr.y / band) + rest;
      const k2 = P5 ? cont.uuid + '|' + (bi < 0 ? Math.floor(ctr.x / SUPER_OUT) + ',' + Math.floor(ctr.z / SUPER_OUT) : 'b' + bi) + rest : null;   // 혼자 남으면 이 키로 다시 모은다 (바깥 128m · 건물은 층 게이트별 전체)
      let e = buckets.get(key); if (!e) buckets.set(key, e = { cont, gi, mk, cast, recv: o.receiveShadow, fc: o.frustumCulled, ro: o.renderOrder, cdm: o.customDepthMaterial, cdd: o.customDistanceMaterial, small, k2, items: [], v: 0 });
      e.items.push(o); e.v += g.attributes.position.count;
    }
    if (P5) {   // 혼자 남은 메시: 더 큰 칸에서 같은 재질 · 같은 설정끼리
      const sup = new Map();
      for (const [k, e] of buckets) if (e.items.length === 1) { let g = sup.get(e.k2); if (!g) sup.set(e.k2, g = []); g.push([k, e]); }
      for (const g of sup.values()) if (g.length > 1) { const [k0, e0] = g[0]; for (let i = 1; i < g.length; i++) { const e = g[i][1]; e0.items.push(...e.items); e0.v += e.v; buckets.delete(g[i][0]); } e0.super = true; }
    }
    const cells = [];
    for (const e of buckets.values()) {
      if (e.items.length < 2) { for (const o of e.items) S.singles.add(o); if (e.gi && e.items.length === 1) { const L = gate(e.items[0]); if (L.ig !== e.gi) { L.ig = e.gi; S.stats.gated++; } } continue; }   // 하나뿐이면 합치지 않고 실내 게이트만
      // 정점 상한으로 나눈다
      let cur = null;
      for (const o of e.items) { const n = o.geometry.attributes.position.count; if (!cur || cur.v + n > MAX_V) { cur = { ...e, items: [], v: 0 }; cells.push(cur); } cur.items.push(o); cur.v += n; }
    }
    return cells.filter(c => c.items.length >= 2);
  }
  function isIndoorCont(cont) { if (/^(REBUILD|FAC_)/.test(cont.name || '')) return true; for (const F of floors) if (F && (F.interior === cont || F.shell === cont)) return true; return false; }

  function matFor(cell) {
    const m0 = cell.items[0].material;
    if (!cell.mk.simple) return m0;
    if (cell.items.every(o => o.material === m0)) return m0;   // 한 재질뿐이면 그대로 (색 굽기 불필요)
    let m = S.matCache.get(cell.mk.key);
    if (!m) { m = m0.clone(); m.color && m.color.setRGB(1, 1, 1); m.vertexColors = true; if (cell.mk.rm) patchRM(THREE, m); m.name = (m0.name || '') + '_lb'; m.userData = { lateBatch: true }; S.matCache.set(cell.mk.key, m); }
    return m;
  }
  function build(cell) {
    const cont = cell.cont; cont.updateWorldMatrix(true, false); inv.copy(cont.matrixWorld).invert();
    const mat = matFor(cell), recolor = mat !== cell.items[0].material || !!(mat.userData && mat.userData.lateBatch);
    const items = cell.items.map(o => { o.updateWorldMatrix(true, false); const m = o.material, c = m.color || { r: 1, g: 1, b: 1 };
      return { g: o.geometry, m: rel.multiplyMatrices(inv, o.matrixWorld).clone(), c: [c.r, c.g, c.b], vc: !!m.vertexColors && !!o.geometry.attributes.color, rm: [m.roughness ?? 1, m.metalness ?? 0] }; });
    const geo = mergeInto(THREE, items, { color: recolor, rm: recolor && cell.mk.rm });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'LB_' + (cont.name || 'g'); mesh.matrixAutoUpdate = false; mesh.castShadow = cell.cast; mesh.receiveShadow = cell.recv; mesh.frustumCulled = cell.fc; mesh.renderOrder = cell.ro;
    if (cell.cdm) mesh.customDepthMaterial = cell.cdm; if (cell.cdd) mesh.customDistanceMaterial = cell.cdd;
    mesh.userData.baked = true; mesh.userData.lateBatch = true; mesh.userData.keepShadow = true; mesh.raycast = () => {};
    // 옛 건물 · 옛 소품 청소(campusPaths · campusRelayout · facilityRebuild)는 부모의 '남길 것' 표시를 보는데, 묶음은 그 부모 밖(OUT 바로 아래)에 붙어 표시를 잃는다 → 새 자전거 두 대가 놀다 보면 바퀴만 남고 사라졌다. 청소는 원본을 보고 한다 (원본이 숨으면 감시가 묶음을 푼다)
    for (const k of ['rbKeep', 'facKeep', 'facNew', 'relaid']) mesh.userData[k] = true;
    if (cell.gi) gate(mesh).ig = cell.gi;
    if (cell.small) mesh.userData.lbSmall = true;
    // 정점 배열은 남겨 둔다: 다른 코드(surfaceDetail 의 UV 길이 계산 등)가 장면 메시의 속성을 읽는다 (측정 중 [cleanup] getX(null) 오류로 확인)
    const at = cell.items.map(o => { const e = o.matrixWorld.elements; return [e[0], e[1], e[5], e[10], e[12], e[13], e[14], o.material, o.material.version, o.material.color ? o.material.color.getHex() : 0]; });   // 만든 순간의 상태 — 붙이기 전에 바뀌었으면 버린다
    const sig = !recolor && cell.items.some(o => o.material !== mat);
    return { mesh, items: cell.items, cont, snaps: null, recolor, sig, alive: false, v: geo.attributes.position.count, at, cell };
  }
  // 원본 상태 기록 (감시용): 원본과 묶음 사이 모든 조상 노드
  function snapshot(c) {
    const nodes = new Set();
    for (const o of c.items) for (let a = o; a && a !== c.cont; a = a.parent) nodes.add(a);
    c.snaps = [...nodes].map(n => { const e = n.matrixWorld.elements, s = { n, p: n.parent, cell: c, e0: e[0], e1: e[1], e5: e[5], e10: e[10], e12: e[12], e13: e[13], e14: e[14], lm: n.layers.mask & ~(1 | 128), o: null };
      if (P5 && n.isMesh) s.lp = [n.position.x, n.position.y, n.position.z, n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w, n.scale.x, n.scale.y, n.scale.z];   // 행렬 자동 갱신을 끈 원본도 움직임을 잡는다
      if (n.isMesh && c.items.includes(n)) { const m = n.material; s.o = { m, g: n.geometry, ver: m.version, r: m.color ? m.color.r : 0, gg: m.color ? m.color.g : 0, b: m.color ? m.color.b : 0, ro: m.roughness, me: m.metalness, op: m.opacity, tr: m.transparent, vis: m.visible, em: m.emissive ? m.emissive.getHex() : 0, ei: m.emissiveIntensity, mp: m.map, ob: m.onBeforeCompile }; }
      return s; });
    const ce = c.cont.matrixWorld.elements; c.ce = [ce[0], ce[5], ce[10], ce[12], ce[13], ce[14]];
  }
  function activate(c) {
    snapshot(c); c.cont.add(c.mesh); c.mesh.updateMatrixWorld(true); c.alive = true;
    for (const o of c.items) { gate(o).lbOff = true; S.batched.add(o); if (P5 && o.matrixAutoUpdate) { o.matrixAutoUpdate = false; S.frozen.add(o); } }   // 성능 5차: 그리지 않는 원본은 매 프레임 행렬 계산을 건너뛴다 (움직이면 감시가 풀고 되돌린다)
    for (const s of c.snaps) { S.nodes.push(s); let l = S.nodeCells.get(s.n); if (!l) S.nodeCells.set(s.n, l = []); l.push(c); }
    S.cells.push(c); S.stats.cells++; S.stats.merged += c.items.length; S.stats.verts += c.v;
  }
  function dissolve(c, why) {
    if (!c.alive) return; c.alive = false; S.stats.dissolved++; S.stats.last = why;
    for (const o of c.items) { if (o.layers.lbOff) o.layers.lbOff = false; S.batched.delete(o); if (S.frozen.has(o)) { S.frozen.delete(o); o.matrixAutoUpdate = true; o.updateMatrix(); } }
    if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.mesh.geometry.dispose();
    const i = S.cells.indexOf(c); if (i >= 0) S.cells.splice(i, 1);
    for (const s of c.snaps) { const l = S.nodeCells.get(s.n); if (l) { const k = l.indexOf(c); if (k >= 0) l.splice(k, 1); if (!l.length) S.nodeCells.delete(s.n); } }
    S.nodes = S.nodes.filter(s => s.cell !== c);
    S.dirty = true;
  }
  const lpMoved = (o, l) => { const p = o.position, q = o.quaternion, z = o.scale; return p.x !== l[0] || p.y !== l[1] || p.z !== l[2] || q.x !== l[3] || q.y !== l[4] || q.z !== l[5] || q.w !== l[6] || z.x !== l[7] || z.y !== l[8] || z.z !== l[9]; };
  // 감시: 매 프레임 최대 CHECK_SLICE 노드 (위치 · 회전 · 크기 · 보임 · 부모 · 레이어 · 재질/색 · 지오메트리)
  function check() {
    const N = S.nodes.length; if (!N) return;
    const n = Math.min(N, SLICE); const bad = [];
    for (let k = 0; k < n; k++) {
      if (S.checkI >= S.nodes.length) S.checkI = 0;
      const s = S.nodes[S.checkI++], o = s.n, e = o.matrixWorld.elements;
      let why = null;
      if (o.parent !== s.p) why = 'parent'; else if (!o.visible) why = 'visible';
      else if (e[12] !== s.e12 || e[13] !== s.e13 || e[14] !== s.e14 || e[0] !== s.e0 || e[1] !== s.e1 || e[5] !== s.e5 || e[10] !== s.e10) why = 'move';
      else if (s.lp && lpMoved(o, s.lp)) why = 'move';
      else if ((o.layers.mask & ~(1 | 128)) !== s.lm) why = 'layers';
      else if (s.o) { const q = s.o, m = o.material, ver = P5 ? m.map !== q.mp || m.onBeforeCompile !== q.ob : m.version !== q.ver;   // 성능 5차: needsUpdate 만(맵 · 패치 그대로)으로는 풀지 않는다
        if (m !== q.m || o.geometry !== q.g) why = 'mat';
        else if (s.cell.recolor && (ver || (m.color && (m.color.r !== q.r || m.color.g !== q.gg || m.color.b !== q.b)) || m.roughness !== q.ro || m.metalness !== q.me || m.opacity !== q.op || m.transparent !== q.tr || m.visible !== q.vis || (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b) && m.emissiveIntensity > 0))) why = 'matv';
        else if (s.cell.sig && (ver || (m.color && (m.color.r !== q.r || m.color.g !== q.gg || m.color.b !== q.b)) || m.roughness !== q.ro || m.metalness !== q.me || m.visible !== q.vis || (m.emissive ? m.emissive.getHex() : 0) !== q.em || m.emissiveIntensity !== q.ei)) why = 'matv';   // 설정이 같던 다른 재질 — 하나만 바뀌어도 푼다
        else if (!s.cell.recolor && (m.transparent !== q.tr || m.opacity !== q.op)) why = 'matv'; }
      if (why) bad.push([s, why]);
    }
    for (const [s, why] of bad) { if (!s.cell.alive) continue;
      if (why === 'mat' || why === 'matv') S.matVol.set(s.n, (S.matVol.get(s.n) || 0) + 1); else { S.vol.set(s.n, (S.vol.get(s.n) || 0) + 1); S.volAt.set(s.n, performance.now()); }
      for (const c of [...(S.nodeCells.get(s.n) || [])]) { dissolve(c, why); if (P5 && c.cell) (S.redo ||= []).push(c.cell); } }
    // 묶음이 움직이면(드묾) 그 묶음 칸을 모두 푼다
    if ((S.ccI = ((S.ccI || 0) + 1) % 30) === 0) for (const c of [...S.cells]) { const ce = c.cont.matrixWorld.elements, q = c.ce; if (!c.cont.parent || ce[0] !== q[0] || ce[5] !== q[1] || ce[10] !== q[2] || ce[12] !== q[3] || ce[13] !== q[4] || ce[14] !== q[5]) dissolve(c, 'container'); }
  }

  // 성능 5차: 풀린 칸을 바로 다시 묶는다 — 바뀐 물체(움직임 · 재질 변경 · 숨김)만 빼고 나머지로 (같은 재질이라 셰이더는 이미 있다). 150ms 에 한 칸
  let redoAt = -Infinity;   // 첫 다시 묶기는 기다리지 않는다 (performance.now() 가 150 미만인 빠른 시작 · CI 에서도)
  function redoStep() {
    if (!S.redo || !S.redo.length || S.busy) return;
    const now = performance.now(); if (now - redoAt < 150) return; redoAt = now;
    const cell = S.redo.shift(), refsM = S.refMats || new Set();
    const ok = o => { if (!o.parent || reject(o)) return false;
      let a = o; for (; a && a !== cell.cont; a = a.parent) if (!a.visible || volBad(a) || (S.matVol.get(a) || 0) >= 1) return false;
      return a === cell.cont && materialKey(o.material, { recolor: !refsM.has(o.material), rm: RM }).key === cell.mk.key; };
    const items = cell.items.filter(ok);
    if (items.length >= 2) { const c = build({ ...cell, items, v: items.reduce((n, o) => n + o.geometry.attributes.position.count, 0) }); activate(c); S.stats.redone = (S.stats.redone || 0) + 1; S.redoNew = true; }
    if (!S.redo.length && S.redoNew) { S.redoNew = false; try { onBatched(S.stats); } catch (e) { /* 후속 등록 실패는 무시 */ } }
  }

  // 셰이더를 먼저 비동기로 준비한 뒤 붙인다 (처음 보이는 프레임에 컴파일로 멈추지 않게)
  async function warm(meshes) {
    if (!WEBGL || !renderer.compileAsync || !meshes.length) return;
    const hasPar = renderer.extensions && renderer.extensions.has && renderer.extensions.has('KHR_parallel_shader_compile'); if (!hasPar) return;
    const proxy = { traverse: f => meshes.forEach(f), traverseVisible: () => {} }, prev = renderer.getRenderTarget(), pend = [];
    try { for (const t of getTargets()) { renderer.setRenderTarget(t); pend.push(renderer.compileAsync(proxy, camera, scene)); } } catch (e) { /* 실제 그리기에서 다시 */ } finally { renderer.setRenderTarget(prev); }
    await Promise.race([Promise.all(pend).catch(() => {}), new Promise(r => setTimeout(r, 20000))]);
  }
  const yieldNow = () => new Promise(r => { if (typeof MessageChannel !== 'undefined') { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); } else setTimeout(r, 0); });
  async function run(budget = 24) {
    if (S.busy) return S.stats; S.busy = true; const t0 = performance.now(); S.stats.runs++;
    try {
      const list = collect(); const cells = plan(list); S.stats.pending = cells.length; let ts = performance.now();
      // 전부 만들고(프레임 예산으로 나눠) → 셰이더를 한 번에 비동기 준비 → 붙인다. 예전엔 조각마다 컴파일 완료를 기다려 1 FPS 에서 첫 배칭이 4분 넘게 걸렸다
      const made = [];
      for (let i = 0; i < cells.length;) {
        while (i < cells.length && (performance.now() - ts < budget)) { const c = cells[i++]; if (c.items.some(o => S.batched.has(o) || !o.parent)) continue; made.push(build(c)); S.stats.pending = cells.length - i; }
        await yieldNow(); ts = performance.now();
      }
      await warm(made.map(c => c.mesh));
      for (let i = 0; i < made.length; i++) { const c = made[i]; if (c.items.some((o, k) => { const e = o.matrixWorld.elements, a = c.at[k]; return !o.parent || !o.visible || S.batched.has(o) || e[0] !== a[0] || e[1] !== a[1] || e[5] !== a[2] || e[10] !== a[3] || e[12] !== a[4] || e[13] !== a[5] || e[14] !== a[6] || o.material !== a[7] || o.material.version !== a[8] || (o.material.color ? o.material.color.getHex() : 0) !== a[9]; })) { c.mesh.geometry.dispose(); S.dirty = true; continue; } activate(c); if (performance.now() - ts > budget) { await yieldNow(); ts = performance.now(); } }
      S.stats.pending = 0; S.dirty = false;
    } finally { S.busy = false; S.stats.ms += Math.round(performance.now() - t0); }
    try { onBatched(S.stats); } catch (e) { /* 후속 등록 실패는 무시 */ }
    return S.stats;
  }

  // ── 글로우 스프라이트 인스턴싱
  const G = { groups: new Map(), list: [], white: null, scanAt: 0 };
  const isGlow = sp => { const m = sp.material; return m && m.isSpriteMaterial && m.blending === THREE.AdditiveBlending && m.map && m.map.isTexture && !m.alphaMap && !m.depthWrite && m.rotation === 0 && m.sizeAttenuation !== false && sp.center.x === .5 && sp.center.y === .5 && !m.alphaTest; };
  function whiteGlow(src) {
    if (G.white) return G.white;
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'), W = src && src.image && src.image.width || 128; c.width = c.height = W; const g = c.getContext('2d'), h = W / 2;
    const gr = g.createRadialGradient(h, h, 0, h, h, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    const t = new THREE.CanvasTexture(c); t.colorSpace = src ? src.colorSpace : THREE.SRGBColorSpace; t.anisotropy = src ? src.anisotropy : 1; t.wrapS = src ? src.wrapS : t.wrapS; t.wrapT = src ? src.wrapT : t.wrapT; return (G.white = t);
  }
  function glowMaterial(map, fog, depthTest, toneMapped) {
    const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]), fog, transparent: true, depthWrite: false, depthTest, toneMapped, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 iPos;\nattribute vec2 iScale;\nattribute vec4 iCol;\nvarying vec2 vUv;\nvarying vec4 vCol;\n#include <fog_pars_vertex>\nvoid main() {\n\tvUv = uv; vCol = iCol;\n\tvec4 mvPosition = viewMatrix * vec4( iPos, 1.0 );\n\tmvPosition.xy += position.xy * iScale;\n\tgl_Position = projectionMatrix * mvPosition;\n\t#include <fog_vertex>\n}',
      fragmentShader: 'uniform sampler2D map;\nvarying vec2 vUv;\nvarying vec4 vCol;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() {\n\tvec4 t = texture2D( map, vUv );\n\tgl_FragColor = vec4( vCol.rgb * t.rgb, vCol.a * t.a );\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n\t#include <fog_fragment>\n}' });
    m.uniforms.map.value = map; return m;
  }
  const _c = new THREE.Color();
  function glowScan() {
    if (!WEBGL) return;
    const found = [];
    scene.traverse(o => { if (o.isSprite && !o.userData.noGlowBatch && isGlow(o)) found.push(o); });
    for (const sp of found) {
      if (G.list.includes(sp)) continue;
      const m = sp.material, tag = m.map.userData && m.map.userData.glowRGB;
      const key = (tag ? 'glow' : m.map.uuid) + '|' + m.fog + '|' + m.depthTest + '|' + m.toneMapped;
      let gr = G.groups.get(key);
      if (!gr) {
        const map = tag ? whiteGlow(m.map) : m.map; if (!map) continue;
        const geo = new THREE.InstancedBufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
        const mesh = new THREE.Mesh(geo, glowMaterial(map, m.fog, m.depthTest, m.toneMapped)); mesh.frustumCulled = false; mesh.name = 'LB_glow'; mesh.userData.noCull = true; mesh.userData.lateBatch = true; mesh.raycast = () => {};
        gr = { key, tag: !!tag, mesh, geo, cap: 0, sp: [] }; G.groups.set(key, gr); scene.add(mesh); S.stats.glowGroups++;
      }
      gr.sp.push(sp); G.list.push(sp); gate(sp).lbOff = true; S.stats.glows++;
    }
    for (const gr of G.groups.values()) if (gr.cap < gr.sp.length) {
      gr.cap = Math.ceil(gr.sp.length * 1.25) + 4;
      gr.geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(gr.cap * 3), 3).setUsage(THREE.DynamicDrawUsage));
      gr.geo.setAttribute('iScale', new THREE.InstancedBufferAttribute(new Float32Array(gr.cap * 2), 2).setUsage(THREE.DynamicDrawUsage));
      gr.geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(gr.cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
    }
  }
  const tagRGB = new Map();
  function glowTick() {
    if (!G.groups.size) return;
    const camMask = camera.layers.mask;
    for (const gr of G.groups.values()) {
      const P = gr.geo.attributes.iPos, Sc = gr.geo.attributes.iScale, Co = gr.geo.attributes.iCol; if (!P) continue;
      const pa = P.array, sa = Sc.array, ca = Co.array; let k = 0;
      for (let i = 0; i < gr.sp.length; i++) {
        const sp = gr.sp[i], m = sp.material;
        if (!m || !isGlow(sp) || (gr.tag ? !(m.map.userData && m.map.userData.glowRGB) : 'x' + m.map.uuid !== 'x' + gr.key.split('|')[0]) || m.fog !== gr.mesh.material.fog || m.depthTest !== gr.mesh.material.depthTest) {   // 조건이 바뀐 스프라이트는 원래대로 그린다
          if (sp.layers.lbOff) sp.layers.lbOff = false; gr.sp.splice(i, 1); G.list.splice(G.list.indexOf(sp), 1); i--; S.stats.glows--; continue; }
        if (!m.visible || m.opacity <= 0 || !(sp.layers.mask & camMask)) continue;
        let vis = sp.visible, top = sp; for (let a = sp.parent; vis && a; a = a.parent) { if (!a.visible) vis = false; top = a; }
        if (!vis || top !== scene) { if (!sp.parent || top !== scene) { /* 떨어진 스프라이트: 목록에서 뺀다 */ if (!sp.parent) { if (sp.layers.lbOff) sp.layers.lbOff = false; gr.sp.splice(i, 1); G.list.splice(G.list.indexOf(sp), 1); i--; S.stats.glows--; } } continue; }
        const e = sp.matrixWorld.elements;
        pa[k * 3] = e[12]; pa[k * 3 + 1] = e[13]; pa[k * 3 + 2] = e[14];
        sa[k * 2] = Math.hypot(e[0], e[1], e[2]); sa[k * 2 + 1] = Math.hypot(e[4], e[5], e[6]);
        let r = m.color.r, g = m.color.g, b = m.color.b;
        if (gr.tag) { const t = m.map.userData.glowRGB; let c = tagRGB.get(t); if (!c) { const p = String(t).split(',').map(Number); _c.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, m.map.colorSpace === THREE.SRGBColorSpace ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace); c = [_c.r, _c.g, _c.b]; tagRGB.set(t, c); } r *= c[0]; g *= c[1]; b *= c[2]; }
        ca[k * 4] = r; ca[k * 4 + 1] = g; ca[k * 4 + 2] = b; ca[k * 4 + 3] = m.opacity; k++;
      }
      gr.geo.instanceCount = k; gr.mesh.visible = k > 0;
      if (k) { P.needsUpdate = Sc.needsUpdate = Co.needsUpdate = true; P.clearUpdateRanges(); Sc.clearUpdateRanges(); Co.clearUpdateRanges(); P.addUpdateRange(0, k * 3); Sc.addUpdateRange(0, k * 2); Co.addUpdateRange(0, k * 4); }
    }
  }

  const api = {
    run, check, glowScan, glowTick, redoStep,
    tick() { check(); if (P5) redoStep(); glowTick(); const now = performance.now(); if (now - G.scanAt > (G.scanN < 6 ? 2000 : 8000)) { G.scanAt = now; G.scanN = (G.scanN || 0) + 1; glowScan(); } },
    info: () => ({ ...S.stats, live: S.cells.length, nodes: S.nodes.length, buildings: B.map(b => ({ name: b.name, off: b.gAll.off, gs: b.gs.map(g => g.off ? 0 : 1).join('') })), busy: !!S.busy, dirty: !!S.dirty }),
    dissolveAll() { for (const c of [...S.cells]) dissolve(c, 'manual'); },
    // 측정용: 지금 그려지는(보이는 · 합쳐지지 않은) 메시가 왜 안 합쳐졌는지, 씬 최상위 묶음별로
    explain(max = 14) {
      const C = containers(), refs = refsOf(), anim = new Set(), out = {};
      scene.traverse(o => { if (o.isSkinnedMesh || o.isLOD) anim.add(o); });
      scene.traverse(o => {
        if (!o.isMesh || !o.material) return; for (let a = o; a; a = a.parent) if (!a.visible) return;
        if (o.layers.lbOff || o.userData.lateBatch) return;
        let top = o; while (top.parent && top.parent !== scene) top = top.parent;
        let why = C.has(o) ? 'container' : null;
        for (let a = o; a && !why && !C.has(a); a = a.parent) {
          if (a.userData && a.userData.noBatch) why = 'noBatch'; else if (anim.has(a)) why = 'anim'; else if (refs.objs.has(a)) why = 'ref';
          else if (NAME_SKIP.test(a.name || '')) why = 'name:' + a.name.match(NAME_SKIP)[0].toLowerCase();
          else if (a.userData && Object.keys(a.userData).some(k => UD_SKIP.test(k))) why = 'ud:' + Object.keys(a.userData).find(k => UD_SKIP.test(k));
          else if (volBad(a)) why = 'vol'; }
        if (!why) why = reject(o, refs) || (S.singles.has(o) ? 'single' : 'unplanned');
        const k = top.name || top.type, e = (out[k] ||= { n: 0 }); e.n++; e[why] = (e[why] || 0) + 1;
      });
      return Object.fromEntries(Object.entries(out).sort((a, b) => b[1].n - a[1].n).slice(0, max));
    },
    get dirty() { return !!S.dirty; },
    buildings, isOutdoorObject(o) { buildings(); const C = containers(); let cont = null; for (let a = o.parent; a; a = a.parent) if (C.has(a)) { cont = a; break; } if (!cont || !world || cont !== world.OUT) return false; bb.setFromObject(o); return insideOf(bb) < 0; },
  };
  return api;
}
