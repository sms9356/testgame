// 새 수영장(v562)의 물: 수면 · 수심 색 · 바닥에 일렁이는 빛 · 레인 줄 · 수중등 빛무리 · 물안개 — 실시간 조명을 하나도 더하지 않는다
//   · 셰이더 · 텍스처는 옛 수영장에서 쓰던 것(assets/models/pool). 치수는 poolPlan.js BASIN 에서만 읽는다
//   · level = 바닥 기준 수면 높이. full(가득 = 데크 −.10) ↔ empty(바닥 +.03) — 배수 밸브가 움직인다
import * as THREE from './vendor/three.module.js';
import { BASIN, SITE } from './poolPlan.js?v=560';
export const POOL_DIR = 'assets/models/pool/';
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


export function installPoolWater({ root, floorY = 0, engine = null }) {   // root = 건물 원점(로컬 좌표) 묶음
  const eng = engine ? engine() : null, hasDoc = typeof document !== 'undefined', B = BASIN, W = B.x2 - B.x1, L = B.z2 - B.z1, cx = (B.x1 + B.x2) / 2, cz = (B.z1 + B.z2) / 2;
  const loader = hasDoc ? new THREE.TextureLoader() : null;
  const tex = (name, { data = false, repeat = true, mips = true } = {}) => { const t = loader ? loader.load(POOL_DIR + name + '.webp') : new THREE.Texture(); t.flipY = false; t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8; if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
  const U = { caus: { value: tex('pool_caustic', { data: true, mips: false }) }, t: { value: 0 }, wy: { value: floorY + B.full }, deep: { value: new THREE.Color(.17, .33, .35) } };
  let N = null, NWx = null; if (eng && eng.webgpu && eng.TSL) { const T = eng.TSL; N = { t: T.uniform(0), wy: T.uniform(floorY + B.full), deep: T.uniform(new THREE.Color(.17, .33, .35)) }; }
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
  const env = tex('pool_env', { repeat: false }); env.mapping = THREE.EquirectangularReflectionMapping;
  const wn = tex('pool_water_n', { data: true });
  const WU = { uN: { value: wn }, uEnv: { value: env }, uO: { value: new THREE.Vector4() }, uBody: { value: new THREE.Color(0x061a1c) }, uCamF: { value: new THREE.Vector3(0, 0, -1) },
    uOp: { value: .84 }, uEnvI: { value: .55 }, uNS: { value: .22 }, uFl: { value: 0 } };
  let wm;
  if (eng && eng.webgpu && eng.W && eng.TSL) {
    const T = eng.TSL, u = k => T.uniform(WU[k].value); const NW = { o: u('uO'), body: u('uBody'), camF: u('uCamF'), op: T.uniform(.84), envI: T.uniform(.55), ns: T.uniform(.22), fl: T.uniform(0) }; NWx = NW;
    wm = new eng.W.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const wp = T.positionWorld, xz = wp.xz, t1 = T.texture(wn, xz.mul(.27).add(NW.o.xy)), t2 = T.texture(wn, T.vec2(xz.y, xz.x).mul(.43).add(NW.o.zw));
    const d = t1.xy.add(t2.yx).sub(1).mul(NW.ns), Nn = T.normalize(T.vec3(d.x, 1, d.y)), V = T.normalize(T.cameraPosition.sub(wp)), r = T.reflect(V.negate(), Nn);
    const envC = T.texture(env, T.equirectUV(r)).level(2).rgb.mul(NW.envI), nv = T.clamp(T.dot(Nn, V), 0, 1), f = T.pow(T.float(1).sub(nv), 5).mul(.98).add(.02);
    const dist = T.length(T.cameraPosition.sub(wp)), cone = T.smoothstep(.86, .97, T.dot(V.negate(), NW.camF));
    const sheen = T.vec3(1, .95, .85).mul(NW.fl).mul(cone).mul(T.pow(nv, 40).mul(.35).add(.015)).div(dist.mul(dist).mul(.08).add(1));
    wm.colorNode = T.mix(NW.body, envC, f).add(sheen); wm.opacityNode = T.mix(NW.op, T.float(1), f);
  } else wm = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, fog: true });
  if (wm.uniforms) Object.assign(wm.uniforms, WU);   // merge 는 텍스처를 복제하므로 같은 객체를 다시 건다
  wm.opacity = .84; wm.name = 'pool-water';
  const g = new THREE.Group(); g.name = 'POOL_WATER'; g.userData.dynamic = true; g.userData.noBatch = true; root.add(g);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), wm); water.position.set(cx, B.full, cz); water.renderOrder = 4; water.name = 'POOL_water';
  const glowTex = (() => { if (!hasDoc) return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const quads = list => {   // [cx, cy, cz, w, h, nx, nz, r, g, b] → 한 메시
    const P = [], C = [], UV = [], I = [];
    list.forEach(([x, y, z, w, h, nx, nz, r, gg, b], i) => { const ux = -nz, uz = nx; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + ux * u * w / 2, y + v * h / 2, z + uz * u * w / 2); C.push(r, gg, b); UV.push((u + 1) / 2, (v + 1) / 2); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); q.setIndex(I); return q; };
  const add = o => new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide, ...o });
  const G = [], MI = []; for (const [x, n] of [[B.x1 + .03, 1], [B.x2 - .03, -1]]) for (const z of [-13, -7, -1, 5]) G.push([x, .72, z, 1.3, .8, n, 0, .06, .2, .19]);   // 수중등 자리 = pool_extra.py lamp
  for (let k = 0; k < 14; k++) MI.push([k % 2 ? B.x2 + .2 : B.x1 - .2, .30, B.z1 + 1.6 + (k >> 1) * 3.6, 3.8, 1.0, k % 2 ? -1 : 1, 0, .3, .34, .34]); for (let k = 0; k < 4; k++) MI.push([cx + (k - 1.5) * 2.4, .26, k % 2 ? B.z1 - .2 : B.z2 + .2, 2.8, .8, 0, k % 2 ? 1 : -1, .3, .34, .34]);
  const glowM = add({}), mistM = add({ opacity: .5 }); glowM.name = 'pool-glow'; mistM.name = 'pool-mist';
  const glow = new THREE.Mesh(quads(G), glowM), mist = new THREE.Mesh(quads(MI), mistM); glow.renderOrder = mist.renderOrder = 5; glow.name = 'POOL_glow'; mist.name = 'POOL_mist'; mist.position.y = B.full;
  // 레인 줄 4: 파랑 · 흰색 뜨개가 번갈아. 물이 빠지면 바닥에 내려앉는다 (정점마다 바닥 높이를 넘지 않게)
  const ropeGeo = () => { const P = [], C = [], Q = [], I = [], K = 8, seg = .5, r = .052; for (let l = 1; l < B.lanes; l++) { const x = B.x1 + 2 * l, n = Math.floor((L - .1) / seg); for (let s = 0; s < n; s++) { const z0 = B.z1 + .05 + s * seg, end = s < 9 || s >= n - 9, col = end ? [.55, .07, .05] : s % 4 < 2 ? [.07, .19, .46] : [.72, .72, .66]; for (const [z, rr] of [[z0 + .02, r], [z0 + seg - .02, r]]) for (let k = 0; k < K; k++) { const a = k * Math.PI * 2 / K; P.push(x + Math.cos(a) * rr, Math.sin(a) * rr, z); Q.push(Math.cos(a), Math.sin(a), 0); C.push(...col); } const o = P.length / 3 - K * 2; for (let k = 0; k < K; k++) { const e = (k + 1) % K; I.push(o + k, o + K + k, o + e, o + e, o + K + k, o + K + e); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); return q; };
  const rope = new THREE.Mesh(ropeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 })); rope.name = 'POOL_rope'; const base = rope.geometry.attributes.position.array.slice(); let ropeAt = null;
  const botAt = z => B.yN + (B.yS - B.yN) * (z - B.z1) / L;
  const layRope = y => { if (ropeAt !== null && Math.abs(y - ropeAt) < .004) return; ropeAt = y; const p = rope.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, base[i * 3 + 1] + Math.max(y - .01, botAt(base[i * 3 + 2]) + .055)); p.needsUpdate = true; rope.geometry.computeBoundingSphere(); };
  for (const o of [water, glow, mist, rope]) { o.castShadow = false; o.receiveShadow = false; o.userData.dynamic = true; o.userData.noBatch = true; g.add(o); }
  const api = { root: g, water, glow, mist, rope, U, WU, botAt, waterShade, level: B.full, shown: true };
  // o: { level(바닥 기준 수면), camera, flash, near(홀이 보이는가) }
  api.tick = (dt, o = {}) => {
    const wy = api.level = o.level ?? api.level; layRope(wy); if (o.near !== undefined) g.visible = api.shown = !!o.near; if (!api.shown) return; U.t.value += dt; if (N) N.t.value = U.t.value;
    water.position.y = wy; water.visible = wy > B.yN + .005; const wyW = floorY + wy; U.wy.value = wyW; if (N) N.wy.value = wyW; const deep = Math.max(0, Math.min(1, (wy - B.empty) / (B.full - B.empty)));
    wm.opacity = .6 + .24 * deep; WU.uOp.value = wm.opacity; glowM.opacity = .35 + .65 * deep; mist.position.y = Math.max(wy, .2) - .05;
    const tt = U.t.value; WU.uO.value.set(Math.sin(tt * .05) * .3, tt * .012, tt * -.009, Math.cos(tt * .043) * .25);   // 고요한 물: 두 겹이 아주 느리게 엇갈려 흐른다
    WU.uFl.value = Math.max(0, Math.min(1, (o.flash ?? 0) / 45));
    if (o.camera) o.camera.getWorldDirection(WU.uCamF.value);
    if (NWx) { NWx.op.value = WU.uOp.value; NWx.fl.value = WU.uFl.value; }   // 벡터 · 색 유니폼은 WU 와 같은 객체
    mistM.opacity = (.35 + .15 * Math.sin(U.t.value * .4)) * (.4 + .6 * deep); mist.position.z = Math.sin(U.t.value * .15) * .4;
  };
  layRope(B.full); return api;
}
export const poolNear = (x, z, m = 26) => Math.abs(x - SITE.cx) < SITE.W / 2 + m && Math.abs(z - SITE.cz) < SITE.D / 2 + m;
