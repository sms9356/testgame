// 수영장 리모델 (2008 · 밤 · 물이 가득 찬 고요한 검은 물) — Blender 로 지은 GLB 1개 (재질 묶음 10 = 드로콜 10) + 수면 · 수중등 빛무리 · 물안개 (3)
//   tools/pool/build_pool.py (짓기 · 둘째 UV · AO/조명맵 굽기 · 반사 파노라마) · mk_pool_tex.py (타일 · 아틀라스 · 코스틱 16프레임 · 물결 법선) · mk_pool_bake.py
//   수조 바닥 코스틱: 구운 16프레임 텍스처 애니메이션 (동적 조명 없음) · 수심 색: 셰이더가 수면 아래 깊이로 청록을 입힌다 — WebGL(onBeforeCompile) · WebGPU(TSL) 둘 다
//   충돌 · 상호작용(배수구 열쇠 조각 · 배수 밸브 · 감시대 열쇠 · 쪽지 · 녹음기 · 젖은 발자국)은 world.js · game.js 가 그대로 가진다 — 여기는 보이는 것만
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

export const POOL_DIR = 'assets/models/pool/';
export const POOL_ORIGIN = { x: -42, z: 40 };                                   // GLB 원점 (Blender 좌표 기준점)
export const BASIN = { x0: -45.6, x1: -37.4, z0: 32.0, z1: 45.5, yS: -1.4, yN: -1.6 };   // 남쪽 얕은 끝 1.2m · 북쪽 깊은 끝 1.4m (가득 찬 수위 −.16 기준)
export const HALL = { x0: -49.7, x1: -34.3, z0: 30.3, z1: 50.0 };
export const POOL_GROUPS = ['deck', 'basin', 'wain', 'steel', 'paint', 'rope', 'sign', 'decal', 'cut', 'lens'];
export const POOL_BUDGET = { tris: 40000, draws: 25 };
export const WATER_STATE = 'full';   // 결정: 물이 가득 찬 채 고요한 검은 물 (배수 밸브 퍼즐로만 빠진다)
// 홀이 보이는 개구부 (옆방에 있을 때 이 상자가 시야에 들면 홀을 그린다)
export const POOL_OPENINGS = [
  { x0: -45.25, x1: -43.75, z0: 29.9, z1: 30.4, y1: 2.4 },   // 남자 탈의실
  { x0: -38.25, x1: -36.75, z0: 29.9, z1: 30.4, y1: 2.4 },   // 여자 탈의실 · 샤워실
  { x0: -41.0, x1: -39.0, z0: 49.9, z1: 50.4, y1: 2.5 },     // 기계실 철문
  { x0: -50.1, x1: -49.6, z0: 34.0, z1: 36.6, y1: 2.5 },     // 수질관리실 · 다이빙 풀 통로
];
export function poolCullVisible(cam, frustum) {   // 카메라가 홀 안이면 그린다 · 옆방이면 개구부가 시야에 들 때만
  const m = .4;
  if (cam.x > HALL.x0 - m && cam.x < HALL.x1 + m && cam.z > HALL.z0 - m && cam.z < HALL.z1 + m) return true;
  if (!frustum) return true;
  return POOL_OPENINGS.some(o => frustum(o));
}

const GLSL = `
uniform sampler2D uCaus; uniform float uT; uniform float uWY; uniform vec3 uDeep;
varying vec3 vPoolW;
float poolCausS( vec2 p, float f ) { vec2 c = vec2( mod( f, 4.0 ), floor( f / 4.0 ) ); return texture2D( uCaus, ( fract( p ) * 0.992 + 0.004 + c ) * 0.25 ).r; }
vec3 poolCaustic( vec2 xz ) {   // 한 겹 · 두 프레임 섞기 = 텍스처 2번 (반복문 없음)
  float t = uT * 10.0, f0 = mod( floor( t ), 16.0 ), f1 = mod( f0 + 1.0, 16.0 );
  vec2 p = xz * 0.62;
  return vec3( 0.5, 0.95, 0.9 ) * mix( poolCausS( p, f0 ), poolCausS( p, f1 ), fract( t ) );
}`;
// 수면 (WebGL): 조명 반복문 없는 셰이더 — 물결 법선 텍스처 하나를 두 오프셋으로 2번 · 반사 파노라마 1번 · 프레넬 · 손전등 윤기 · 안개
const WATER_VS = `
#include <common>
#include <fog_pars_vertex>
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const WATER_FS = `
uniform sampler2D uN; uniform sampler2D uEnv; uniform vec4 uO; uniform vec3 uBody; uniform vec3 uCamF; uniform float uOp; uniform float uEnvI; uniform float uNS; uniform float uFl;
varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec2 d = ( texture2D( uN, vW.xz * 0.27 + uO.xy ).xy + texture2D( uN, vW.zx * 0.43 + uO.zw ).yx - 1.0 ) * uNS;
  vec3 N = normalize( vec3( d.x, 1.0, d.y ) ), V = normalize( cameraPosition - vW ), r = reflect( -V, N );
  vec3 env = textureLod( uEnv, vec2( atan( r.z, r.x ) * RECIPROCAL_PI2 + 0.5, asin( clamp( r.y, -1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5 ), 2.0 ).rgb * uEnvI;
  float nv = clamp( dot( N, V ), 0.0, 1.0 ), f = 0.02 + 0.98 * pow( 1.0 - nv, 5.0 );
  float cone = smoothstep( 0.86, 0.97, dot( -V, uCamF ) ), dist = length( cameraPosition - vW );
  vec3 sheen = vec3( 1.0, 0.95, 0.85 ) * uFl * cone * ( 0.015 + 0.35 * pow( nv, 40.0 ) ) / ( 1.0 + 0.08 * dist * dist );
  gl_FragColor = vec4( mix( uBody, env, f ) + sheen, mix( uOp, 1.0, f ) );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function installPoolRemodel(ctx) {
  const { R, floorY = 0 } = ctx, eng = ctx.engine ? ctx.engine() : null, hasDoc = typeof document !== 'undefined';
  const root = new THREE.Group(); root.name = 'POOL_REMODEL'; root.position.set(POOL_ORIGIN.x, 0, POOL_ORIGIN.z); root.userData.dynamic = true; root.userData.noBatch = true; R.add(root);   // noBatch: 자체 컬링(root.visible)을 쓰므로 lateBatch 가 합치지 않는다
  const api = { root, meshes: {}, mats: {}, ready: false, water: null, rope: null, U: null, stats: { tris: 0, meshes: 0 } };
  const loader = hasDoc ? new THREE.TextureLoader() : null, cache = new Map();
  const tex = (name, { data = false, repeat = true, mips = true, ch = 0 } = {}) => {
    const k = name + ch; if (cache.has(k)) return cache.get(k);
    const t = loader ? loader.load(POOL_DIR + name + '.webp') : new THREE.Texture(); t.flipY = false; t.channel = ch;
    t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8;
    if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    cache.set(k, t); return t;
  };
  // 공용 유니폼 (코스틱 시간 · 수면 높이(월드) · 깊은 물 색)
  const U = { caus: { value: tex('pool_caustic', { data: true, mips: false }) }, t: { value: 0 }, wy: { value: floorY - .16 }, deep: { value: new THREE.Color(.17, .33, .35) } };   // 깊을수록 검푸르게 (탁한 물)
  api.U = U;
  let N = null;   // WebGPU 노드 유니폼
  if (eng && eng.webgpu && eng.TSL) { const T = eng.TSL; N = { t: T.uniform(0), wy: T.uniform(floorY - .16), deep: T.uniform(new THREE.Color(.17, .33, .35)) }; }
  function waterShade(m) {   // 수면 아래: 깊이에 따라 청록으로 가라앉고 · 구운 코스틱이 일렁인다
    if (eng && eng.webgpu && eng.W && eng.TSL) {
      const T = eng.TSL, n = new eng.W.MeshStandardNodeMaterial();
      for (const k of ['map', 'vertexColors', 'roughness', 'metalness', 'normalMap', 'roughnessMap', 'aoMap', 'aoMapIntensity', 'lightMap', 'lightMapIntensity', 'transparent', 'depthWrite', 'side', 'opacity', 'name', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'envMap', 'envMapIntensity']) if (m[k] !== undefined) n[k] = m[k];
      n.color.copy(m.color); if (m.normalScale) n.normalScale.copy(m.normalScale);
      const wp = T.positionWorld, depth = N.wy.sub(wp.y), under = T.smoothstep(0, .04, depth), k = under.mul(T.clamp(depth.mul(.35).add(.35), 0, .85));
      const base = T.materialColor.rgb, tinted = T.mix(base, base.mul(N.deep), k);
      n.colorNode = T.vec4(tinted, T.materialColor.a);
      const t = N.t.mul(10), f0 = T.mod(T.floor(t), 16), f1 = T.mod(f0.add(1), 16), a = T.fract(t);
      const S = (p, f) => T.texture(U.caus.value, T.fract(p).mul(.992).add(.004).add(T.vec2(T.mod(f, 4), T.floor(f.div(4)))).mul(.25)).r;
      const p = wp.xz.mul(.62), c = T.mix(S(p, f0), S(p, f1), a);   // 한 겹 · 텍스처 2번
      n.emissiveNode = T.vec3(.5, .95, .9).mul(c).mul(under).mul(T.exp(depth.negate().mul(.8))).mul(tinted).mul(1.1);
      n.userData = m.userData; return n;
    }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uCaus: U.caus, uT: U.t, uWY: U.wy, uDeep: U.deep });
      sh.vertexShader = 'varying vec3 vPoolW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n\tvPoolW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = GLSL + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n\tfloat pDepth = uWY - vPoolW.y; float pUnder = smoothstep( 0.0, 0.04, pDepth );\n\tdiffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uDeep, pUnder * clamp( 0.35 + pDepth * 0.35, 0.0, 0.85 ) );')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += poolCaustic( vPoolW.xz ) * pUnder * exp( -pDepth * 0.8 ) * diffuseColor.rgb * 1.1;');
    };
    m.customProgramCacheKey = () => 'poolWater2'; return m;
  }
  // 굽기 (둘째 UV): AO · 조명맵 (세기 = π × 굽기 배율 × 이득 — Blender 확산광 굽기 → three 램버트)
  const ao = tex('pool_ao', { data: true, repeat: false, ch: 1 }), lm = tex('pool_lm', { repeat: false, ch: 1 });
  const LM = { scale: 2.0, gain: .85 }; const lmMats = [];
  if (hasDoc && typeof fetch !== 'undefined') fetch(POOL_DIR + 'pool_bake.json').then(r => r.json()).then(j => { LM.scale = j.lmScale || LM.scale; lmMats.forEach(m => { m.lightMapIntensity = Math.PI * LM.scale * LM.gain * (m.userData.lmK ?? 1); }); }).catch(() => {});
  const env = tex('pool_env', { repeat: false }); env.mapping = THREE.EquirectangularReflectionMapping;
  const baked = (m, k = 1) => { m.aoMap = ao; m.aoMapIntensity = 1; m.lightMap = lm; m.userData.lmK = k; m.lightMapIntensity = Math.PI * LM.scale * LM.gain * k; return m; };
  const tiled = (n, rough, ns) => { const m = new THREE.MeshStandardMaterial({ map: tex(n), normalMap: tex(n + '_n', { data: true }), roughnessMap: tex(n + '_r', { data: true }), roughness: rough, metalness: 0 }); m.normalScale.set(ns, ns); return m; };
  const M = api.mats;
  M.deck = baked(tiled('pool_deck', 1, .8)); M.deck.envMap = env; M.deck.envMapIntensity = .2;   // 젖은 타일에 창 · 수면 반사가 살짝
  M.basin = waterShade(baked(tiled('pool_basin', 1, .7), .5));   // 수중등을 어둡게: 수조 조명맵 절반
  M.wain = baked(tiled('pool_wain', 1, .6)); M.wain.envMap = env; M.wain.envMapIntensity = .2;
  M.steel = new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: .92, roughness: .26, envMap: env, envMapIntensity: .8 });
  M.paint = new THREE.MeshStandardMaterial({ map: tex('pool_grime'), normalMap: tex('pool_grime_n', { data: true }), vertexColors: true, roughness: .55 }); M.paint.normalScale.set(.3, .3);
  M.rope = M.paint;
  M.sign = new THREE.MeshStandardMaterial({ map: tex('pool_sign', { repeat: false }), roughness: .45, vertexColors: false });
  M.decal = waterShade(new THREE.MeshStandardMaterial({ map: tex('pool_decal', { repeat: false }), transparent: true, depthWrite: false, roughness: .22, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, envMap: env, envMapIntensity: .5 }));
  M.cut = new THREE.MeshStandardMaterial({ map: tex('pool_cut', { repeat: false }), alphaTest: .5, side: THREE.DoubleSide, roughness: .6 });
  M.lens = new THREE.MeshBasicMaterial({ map: M.sign.map, color: new THREE.Color(.75, .95, .95) });   // 수중등: 꺼질 듯 흐린 불
  lmMats.push(M.deck, M.basin, M.wain);
  for (const [k, m] of Object.entries(M)) m.name = 'pool-' + k;
  // 수면: 거의 검은 탁한 청록 · 조명 계산 없는 셰이더 (물결 법선 1장을 두 오프셋으로 · 반사 파노라마 · 프레넬) · 가득 찬 수위 −.16 (배수 밸브로 −1.31 까지)
  const wn = tex('pool_water_n', { data: true });
  const WU = { uN: { value: wn }, uEnv: { value: env }, uO: { value: new THREE.Vector4() }, uBody: { value: new THREE.Color(0x061a1c) }, uCamF: { value: new THREE.Vector3(0, 0, -1) },
    uOp: { value: .84 }, uEnvI: { value: .55 }, uNS: { value: .22 }, uFl: { value: 0 } };
  api.WU = WU;
  let wm;
  if (eng && eng.webgpu && eng.W && eng.TSL) {
    const T = eng.TSL, u = k => T.uniform(WU[k].value); const NW = { o: u('uO'), body: u('uBody'), camF: u('uCamF'), op: T.uniform(.84), envI: T.uniform(.55), ns: T.uniform(.22), fl: T.uniform(0) }; api.NW = NW;
    wm = new eng.W.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const wp = T.positionWorld, xz = wp.xz, t1 = T.texture(wn, xz.mul(.27).add(NW.o.xy)), t2 = T.texture(wn, T.vec2(xz.y, xz.x).mul(.43).add(NW.o.zw));
    const d = t1.xy.add(t2.yx).sub(1).mul(NW.ns), Nn = T.normalize(T.vec3(d.x, 1, d.y)), V = T.normalize(T.cameraPosition.sub(wp)), r = T.reflect(V.negate(), Nn);
    const envC = T.texture(env, T.equirectUV(r)).level(2).rgb.mul(NW.envI), nv = T.clamp(T.dot(Nn, V), 0, 1), f = T.pow(T.float(1).sub(nv), 5).mul(.98).add(.02);
    const dist = T.length(T.cameraPosition.sub(wp)), cone = T.smoothstep(.86, .97, T.dot(V.negate(), NW.camF));
    const sheen = T.vec3(1, .95, .85).mul(NW.fl).mul(cone).mul(T.pow(nv, 40).mul(.35).add(.015)).div(dist.mul(dist).mul(.08).add(1));
    wm.colorNode = T.mix(NW.body, envC, f).add(sheen); wm.opacityNode = T.mix(NW.op, T.float(1), f);
  } else wm = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, fog: true });
  if (wm.uniforms) Object.assign(wm.uniforms, WU);   // merge 는 텍스처를 복제하므로 같은 객체를 다시 건다
  wm.opacity = .84; wm.name = 'pool-water'; M.water = wm;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(BASIN.x1 - BASIN.x0, BASIN.z1 - BASIN.z0, 1, 1).rotateX(-Math.PI / 2), wm);
  water.position.set((BASIN.x0 + BASIN.x1) / 2 - POOL_ORIGIN.x, -.16, (BASIN.z0 + BASIN.z1) / 2 - POOL_ORIGIN.z); water.renderOrder = 4; water.name = 'POOL_water'; root.add(water); api.water = water;
  // 빛무리 (수중등 8 · 창 달빛 7) · 물안개 (수조 가장자리) — 방사형 그라데이션 하나 · 가산 혼합
  const glowTex = (() => { if (!hasDoc) return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const quads = (list) => {   // [cx, cy, cz, w, h, nx, nz, r, g, b] → 한 메시
    const P = [], C = [], UV = [], I = [];
    list.forEach(([x, y, z, w, h, nx, nz, r, g, b], i) => { const ux = -nz, uz = nx;   // 가로 방향 (법선에 수직 · 수평)
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + ux * u * w / 2 - POOL_ORIGIN.x, y + v * h / 2, z + uz * u * w / 2 - POOL_ORIGIN.z); C.push(r, g, b); UV.push((u + 1) / 2, (v + 1) / 2); }
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); return geo;
  };
  const G = [];
  for (const [x, nx] of [[BASIN.x0 + .03, 1], [BASIN.x1 - .03, -1]]) for (const z of [34, 37.2, 40.4, 43.6]) G.push([x, -.8, z, 1.3, .9, nx, 0, .06, .2, .19]);   // 수중등 빛무리: 흐리게
  for (const z of [33, 37.5, 42, 46.5]) G.push([HALL.x0 + .2, 4.4, z, 3.6, 2.6, 1, 0, .1, .13, .2]);
  const glowM = new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide }); glowM.name = 'pool-glow'; M.glow = glowM;
  const glow = new THREE.Mesh(quads(G), glowM); glow.renderOrder = 5; glow.name = 'POOL_glow'; root.add(glow); api.glow = glow;
  const MI = []; for (let k = 0; k < 10; k++) { const e = k % 2 ? BASIN.x1 + .2 : BASIN.x0 - .2; MI.push([e, .25, BASIN.z0 + 1 + (k >> 1) * 2.9, 3.4, 1.0, k % 2 ? -1 : 1, 0, .3, .34, .34]); }
  for (let k = 0; k < 4; k++) MI.push([(BASIN.x0 + BASIN.x1) / 2 + (k - 1.5) * 2, .18, k % 2 ? BASIN.z0 - .2 : BASIN.z1 + .2, 2.6, .8, 0, k % 2 ? 1 : -1, .3, .34, .34]);
  const mistM = new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide }); mistM.name = 'pool-mist'; M.mist = mistM;
  const mist = new THREE.Mesh(quads(MI), mistM); mist.renderOrder = 5; mist.name = 'POOL_mist'; root.add(mist); api.mist = mist;
  for (const o of [water, glow, mist]) { o.castShadow = false; o.receiveShadow = false; o.userData.dynamic = true; }

  function adopt(gltf) {
    const list = []; gltf.scene.traverse(o => { if (o.isMesh) list.push(o); });
    for (const o of list) {
      const g = POOL_GROUPS.find(k => o.name === k || o.name.startsWith(k + '_') || (o.parent && o.parent.name === k)); if (!g) continue;
      o.material = M[g]; o.castShadow = false; o.receiveShadow = !['lens', 'decal', 'sign'].includes(g); o.userData.dynamic = true;
      if (g === 'decal') o.renderOrder = 2; else if (g === 'cut') o.renderOrder = 1;
      o.removeFromParent(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.name = 'POOL_' + g;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      root.add(o); api.meshes[g] = o; const ix = o.geometry.index; api.stats.tris += (ix ? ix.count : o.geometry.attributes.position.count) / 3; api.stats.meshes++;
      if (g === 'rope') { api.rope = o; ctx.floaters && ctx.floaters.push(o); }   // 레인 줄은 물 빠진 수위에서 모델링 → 게임이 보이는 수면만큼 올린다
    }
    api.ready = true; ctx.onReady && ctx.onReady(api);
  }
  api.adopt = adopt;
  if (hasDoc) new GLTFLoader().load(POOL_DIR + 'pool.glb', adopt, undefined, e => console.warn('[pool glb]', e && e.message));

  const _fr = new THREE.Frustum(), _m = new THREE.Matrix4(), _b = new THREE.Box3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
  api.tick = (dt, o = {}) => {   // o: { waterY(바닥 기준), drained, camera, floor }
    U.t.value += dt; if (N) N.t.value = U.t.value;
    const wy = o.waterY ?? water.position.y; water.position.y = wy; const wyW = floorY + wy; U.wy.value = wyW; if (N) N.wy.value = wyW;
    const deep = Math.max(0, Math.min(1, (wy + 1.31) / 1.15));   // 1 = 가득 · 0 = 물 빠짐
    wm.opacity = .6 + .24 * deep; WU.uOp.value = wm.opacity; glowM.opacity = .35 + .65 * deep;   // 물이 빠질수록 얇고 투명해진다
    const tt = U.t.value; WU.uO.value.set(Math.sin(tt * .05) * .3, tt * .012, tt * -.009, Math.cos(tt * .043) * .25);   // 고요한 물: 두 겹이 아주 느리게 엇갈려 흐른다
    WU.uFl.value = Math.max(0, Math.min(1, (o.flash ?? 0) / 45));
    if (o.camera) o.camera.getWorldDirection(WU.uCamF.value);
    if (api.NW) { const NW = api.NW; NW.op.value = WU.uOp.value; NW.fl.value = WU.uFl.value; }   // 벡터 · 색 유니폼은 WU 와 같은 객체
    mistM.opacity = (.35 + .15 * Math.sin(U.t.value * .4)) * (.4 + .6 * deep); mist.position.z = Math.sin(U.t.value * .15) * .4;
    const cam = o.camera; if (cam) {
      _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_m);
      const cp = cam.getWorldPosition(_v1);
      root.visible = poolCullVisible({ x: cp.x, z: cp.z }, op => { _b.min.set(op.x0, floorY, op.z0); _b.max.set(op.x1, floorY + op.y1, op.z1); return _fr.intersectsBox(_b); });
    }
  };
  return api;
}
