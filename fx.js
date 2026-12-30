// 렌더링 효과: 후처리(블룸·색보정·그레인·비네팅·색수차·글리치), 손전등 광선, 먼지, 비, 번개, 전기 불꽃
import { photoAt } from './camFx.js?v=577';
import { createKit, wantKit } from './fxKit.js?v=577';
import * as THREE from './vendor/three.module.js';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from './vendor/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from './vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from './vendor/addons/postprocessing/Pass.js';
import { areaOf, blendGrade, newGrade } from './colorGrade.js?v=577';
import { wantPass7, resolveMaterials, resolveKey, finalMaterial, aoSnap, createMotion, setHero, setLamps, BLUR_TAPS } from './postChain.js?v=577'; import { LAMPFX } from './lampReflect.js?v=577'; import { ROOF as GUARD_ROOF } from './guardPlan.js?v=577';

// 눈의 적응 목표 노출: .8 ~ 1.2 (v569 전 1.35, ?nopass7 이면 그대로 1.35) — 어두운 곳이 떠 보이지 않게. lum 은 game.js envLum
export const expMax = search => /[?&](nopass7|perfbase)\b/.test(search || '') ? 1.35 : 1.2, EXP_MAX = expMax(globalThis.location?.search);
export const expTarget = (lum, max = EXP_MAX) => Math.min(max, Math.max(.8, 1.12 / Math.pow(.25 + lum, .22)));

// 성능 5차: 보통(MSAA 끔)용 값싼 FXAA — 출력(톤매핑 · sRGB) 뒤 화면에 그리는 마지막 패스, 9탭
export const FXAAShader = {
  uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2(1 / 1920, 1 / 1080) } },
  vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform vec2 resolution; varying vec2 vUv;',
    'void main() {',
    '  vec2 px = resolution; vec3 L = vec3(.299, .587, .114);',
    '  vec4 cM = texture2D(tDiffuse, vUv);',
    '  float nw = dot(texture2D(tDiffuse, vUv + vec2(-1., -1.) * px).rgb, L), ne = dot(texture2D(tDiffuse, vUv + vec2(1., -1.) * px).rgb, L);',
    '  float sw = dot(texture2D(tDiffuse, vUv + vec2(-1., 1.) * px).rgb, L), se = dot(texture2D(tDiffuse, vUv + vec2(1., 1.) * px).rgb, L), m = dot(cM.rgb, L);',
    '  float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se)));',
    '  vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));',
    '  float red = max((nw + ne + sw + se) * (.25 / 8.), 1. / 128.), rcp = 1. / (min(abs(dir.x), abs(dir.y)) + red);',
    '  dir = clamp(dir * rcp, vec2(-8.), vec2(8.)) * px;',
    '  vec3 a = .5 * (texture2D(tDiffuse, vUv + dir * (1. / 3. - .5)).rgb + texture2D(tDiffuse, vUv + dir * (2. / 3. - .5)).rgb);',
    '  vec3 b = a * .5 + .25 * (texture2D(tDiffuse, vUv - dir * .5).rgb + texture2D(tDiffuse, vUv + dir * .5).rgb);',
    '  float lb = dot(b, L);',
    '  gl_FragColor = vec4((lb < lo || lb > hi) ? a : b, cM.a);',
    '}'].join('\n'),
};

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uFear: { value: 0 }, uGlitch: { value: 0 },
    uGrain: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFlash: { value: 0 }, uPhoto: { value: 0 }, uHurt: { value: 0 }, uRain: { value: 0 }, uExp: { value: 1 }, uCA: { value: 1 }, uBlur: { value: new THREE.Vector2() }, uDof: { value: 0 }, uSta: { value: 1 },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uCon: { value: 1 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // MERGED_OUT (postChain.js finalMaterial): 예전 OutputPass(ACES · sRGB)와 디더까지 이 셰이더 끝에서 한 번에. 안 켜면 예전과 같은 셰이더
  fragmentShader: `
    #ifdef MERGED_OUT
    precision highp float; precision highp int; precision highp sampler2D;   // Raw 는 표본기 정밀도를 안 붙여 준다 → 모바일 기본값(lowp)이면 HDR 이 깨질 수 있다
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    #endif
    uniform sampler2D tDiffuse; uniform float uTime, uFear, uGlitch, uGrain, uFlash, uPhoto, uHurt, uRain, uExp, uCA, uDof, uSta, uSat, uCon; uniform vec3 uTint; uniform vec2 uRes, uBlur; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      // 화면 글리치: 가로 띠가 순간적으로 밀린다
      if (uGlitch > 0.0) {
        float band = floor(uv.y * 24.0 + floor(uTime * 18.0) * 7.0);
        float r = h(vec2(band, floor(uTime * 22.0)));
        if (r < uGlitch * .55) uv.x += (h(vec2(band, uTime)) - .5) * .08 * uGlitch;
      }
      // 렌즈에 맺힌 빗방울 (야외)
      if (uRain > 0.0) {
        vec2 asp = vec2(uRes.x / uRes.y, 1.0);
        for (int L = 0; L < 1; L++) {
          float sc = L == 0 ? 7.0 : 13.0;
          vec2 g = uv * asp * sc; g.y += uTime * (L == 0 ? .05 : .11);
          vec2 id = floor(g), f = fract(g) - .5;
          float r = h(id + float(L) * 7.3);
          if (r > .62) {
            float life = fract(uTime * (.08 + r * .1) + r * 9.0);
            vec2 o = vec2(h(id + 1.7) - .5, h(id + 3.1) - .5) * .5; o.y += life * .25;
            float dd = length((f - o) * vec2(1.0, .8)), rad = .12 + .1 * h(id + 5.0);
            float m = smoothstep(rad, rad * .55, dd) * (1.0 - life) * uRain;
            uv += (f - o) * m * -.06;
          }
        }
      }
      vec2 c = uv - .5; float d = length(c);
      // 렌즈 왜곡 + 색수차
      uv += c * d * d * (.008 + uFear * .045) * uCA;
      float ca = (.0003 + uFear * .004) * uCA + uGlitch * .012;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + c * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - c * ca).b;
      // 모션 블러(카메라 회전 속도 방향, 옵션) · 피사계 심도(쪽지 · 연출 중 배경을 흐리게) — 둘 다 꺼져 있으면 추가 샘플 없음
      if (uDof > 0.0 || dot(uBlur, uBlur) > 1e-7) {
        vec3 acc = col; float ang = h(gl_FragCoord.xy) * 6.283;
        for (int i = 1; i < 8; i++) {
          float fi = float(i);
          vec2 o = uBlur * (fi / 7.0 - .5) + uDof * .012 * sqrt(fi / 7.0) * vec2(cos(ang + fi * 2.4), sin(ang + fi * 2.4)) * vec2(uRes.y / uRes.x, 1.0);
          acc += texture2D(tDiffuse, uv + o).rgb;
        }
        col = acc / 8.0;
      }
      // 눈의 적응(자동 노출): 어두운 복도에 오래 있으면 조금씩 밝아지고, 형광등 교실에 들어서면 잠깐 눈부셨다가 가라앉는다
      col *= uExp;
      // 색보정: 어두운 곳은 청록, 밝은 곳은 따뜻하게, 채도 약간 낮춤
      float l = dot(col, vec3(.2126, .7152, .0722));
      col = mix(col, vec3(l), .18 + uFear * .25);
      col *= mix(vec3(.86, .98, 1.08), vec3(1.07, 1.0, .9), smoothstep(.02, .5, l));
      col = max(col - .004, 0.0) * 1.02;
      // 구역별 색보정 (colorGrade.js): 색조 · 채도 · 로그 대비(18% 회색 기준) — 톤매핑(ACES) 전 선형 HDR 에서
      col *= uTint; { float l2 = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l2), col, uSat); }
      col = exp2((log2(max(col, vec3(1e-5))) - log2(.18)) * uCon + log2(.18));
      // 비네팅 (공포가 오르면 붉게, 좁게)
      float v = smoothstep(.85, .25 - uFear * .1, d);
      col *= mix(.35, 1.0, v);
      // 숨이 찰 때: 막대 대신 화면 가장자리가 숨 쉬듯 조여 든다 (클래식 막대 설정이면 uSta = 1)
      float tired = clamp(1.0 - uSta * 2.5, 0.0, 1.0); col *= mix(1.0, mix(.55, .85, .5 + .5 * sin(uTime * 4.2)), tired * (1.0 - v) * .9);
      col = mix(col, col * vec3(1.35, .45, .4), (1.0 - v) * (uFear * .8 + uHurt));
      // 번개 섬광
      col += uFlash * vec3(.55, .62, .8) * (.5 + .5 * v);
      // 휴대폰 사진 플래시: 앞을 밝히는 흰빛 (번개와 따로)
      { float pf = uPhoto * (1.0 - .7 * smoothstep(.1, .8, d)); col = col * (1.0 + 3.2 * pf) + vec3(1.0, .98, .94) * .015 * pf; }
      // 필름 그레인 (어두운 곳에 더 강하게) + 약한 주사선
      // 화면 좌표 기반 IGN 노이즈 — sin 해시의 정밀도 문제(모바일 GPU 의 깍두기 · 줄무늬 노이즈)를 피한다
      vec2 fc = gl_FragCoord.xy + vec2(5.588, 3.27) * floor(mod(uTime * 24.0, 64.0));
      float g = fract(52.9829189 * fract(dot(fc, vec2(.06711056, .00583715)))) - .5;
      col += g * uGrain * (1.0 - smoothstep(0.0, .5, l)) * (1.0 + uFear * .6 + uGlitch * 3.0);
      col *= 1.0 - .04 * uGlitch * step(.5, fract(gl_FragCoord.y * .5));
      gl_FragColor = vec4(col, 1.0);
      #ifdef MERGED_OUT
      gl_FragColor = sRGBTransferOETF(vec4(ACESFilmicToneMapping(col), 1.0));
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.0;   // 8비트 띠 제거 디더 (예전 output 과 같은 값)
      #endif
    }`,
};

// HDR 버퍼 정리: 아주 가까운 손전등 반사광이 반정밀도 버퍼에서 Inf/NaN 이 되면
// 블룸이 그것을 화면 전체로 번지게 해 화면이 까맣게 된다 → 블룸 전에 NaN 제거 · 상한 제한
const SafeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 v = texture2D(tDiffuse, vUv).rgb;
      if (any(isnan(v)) || any(isinf(v))) v = vec3(0.0);
      gl_FragColor = vec4(clamp(v, 0.0, 24.0), 1.0); }`,
};

export function createFX(renderer, scene, camera, o7 = {}) {
  const size = new THREE.Vector2(); renderer.getSize(size);
  // 새 후처리 뼈대 (v569 · postChain.js). ?nopass7 · 소프트웨어 GL 은 예전 사슬 그대로, 낮음은 어느 쪽이든 합성기를 거치지 않는다
  const P7 = o7.pass7 ?? wantPass7(typeof location !== 'undefined' ? location.search : '', typeof window !== 'undefined' && !!window.__gpuSoftware);
  const composer = new EffectComposer(renderer), RT1 = composer.renderTarget1, RT2 = composer.renderTarget2;
  if (P7) { RT1.depthTexture = new THREE.DepthTexture(RT1.width, RT1.height); RT2.depthBuffer = false; }   // 깊이는 처음부터 (AO 를 켤 때 버퍼를 다시 만들지 않게) · GPU 메모리는 처음 그릴 때 잡히므로 낮음에서는 0
  const renderPass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), .5, .5, .86);   // 형광등 · 비상구 표지처럼 아주 밝은 곳만 번지게 (문턱 .86)
  const final = new ShaderPass(P7 ? finalMaterial(FinalShader) : FinalShader);
  const output = P7 ? null : new OutputPass();
  // 8비트 띠 제거: 톤매핑 · sRGB 변환이 끝난 최종 값에 ±0.5/255 IGN 디더 — 안개 · 비네팅 · 어두운 하늘의 계단 줄무늬를 없앤다 (그레인을 꺼도 유지, 텍스처 샘플 없음)
  if (output) { const fs = output.material.fragmentShader, e = fs.lastIndexOf('}');
    output.material.fragmentShader = fs.slice(0, e) + '\tgl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.0;\n' + fs.slice(e); }
  const safe = P7 ? null : new ShaderPass(SafeShader), LFX = P7 && (o7.lampfx ?? LAMPFX.want), resolveMs = P7 ? resolveMaterials(LFX) : null, resolve = P7 ? new ShaderPass(resolveMs[0]) : null, motion = P7 ? createMotion() : null;
  const fxaa = new ShaderPass(FXAAShader); fxaa.enabled = false;
  // 블룸 크기는 예전과 같이 창 크기의 1/4 부터 — 합성기가 렌더 배율로 부르는 크기는 무시해서, 동적 해상도 한 단계마다 버퍼를 두 번씩 다시 만들던 일을 없앤다
  let cssW = size.x, cssH = size.y;
  if (P7) { const set0 = bloom.setSize.bind(bloom); bloom.setSize = () => set0(cssW / 2, cssH / 2); composer.addPass(renderPass); composer.addPass(resolve); composer.addPass(bloom); composer.addPass(final); composer.addPass(fxaa); }
  else { composer.addPass(renderPass); composer.addPass(safe); composer.addPass(bloom); composer.addPass(final); composer.addPass(output); composer.addPass(fxaa); }
  let mode = 'high';

  /* ----- 손전등 광선 (볼류메트릭 느낌의 원뿔) ----- */
  const coneG = new THREE.ConeGeometry(2.4, 9, 40, 1, true); coneG.translate(0, -4.5, 0); coneG.rotateX(Math.PI / 2);
  const coneM = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying float vA; varying vec3 vN, vV, vP;
      void main(){ vA = clamp(-position.z / 9.0, 0.0, 1.0); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uI, uTime; varying float vA; varying vec3 vN, vV, vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      void main(){
        float edge = pow(abs(dot(vN, vV)), 2.5);
        float fall = pow(max(0.0, 1.0 - vA), 1.7) * smoothstep(0.0, .06, vA);   // MSAA 는 테두리에서 vA 가 1 을 살짝 넘는다: 음수의 pow = NaN → 빛 가장자리에 검은 점선 동그라미
        float swirl = .75 + .25 * sin(vP.z * 1.7 + uTime * .8 + sin(vP.x * 3.0 + uTime * .5) * 1.5);
        gl_FragColor = vec4(vec3(1.0, .93, .78) * uI * edge * fall * swirl, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const cone = new THREE.Mesh(coneG, coneM); cone.position.set(.12, -.08, -.15); cone.frustumCulled = false; cone.renderOrder = 5;
  camera.add(cone);

  /* ----- 먼지 입자 (손전등 안에서만 반짝임) ----- */
  const DN = 700, dpos = new Float32Array(DN * 3), dseed = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { dpos[i * 3] = Math.random() * 10; dpos[i * 3 + 1] = Math.random() * 4; dpos[i * 3 + 2] = Math.random() * 10; dseed[i] = Math.random(); }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dustG.setAttribute('seed', new THREE.BufferAttribute(dseed, 1));
  const dustM = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uTime: { value: 0 }, uI: { value: 0 }, uFloor: { value: 0 } },
    vertexShader: `attribute float seed; uniform vec3 uCam, uDir; uniform float uTime, uI, uFloor; varying float vB;
      void main(){
        vec3 p = position + vec3(sin(uTime * .13 + seed * 40.0) * .6, uTime * (.03 + seed * .04), cos(uTime * .11 + seed * 30.0) * .6);
        vec3 base = uCam - vec3(5.0, 0.0, 5.0); base.y = uFloor;
        p = base + mod(p - base, vec3(10.0, 4.0, 10.0));
        vec3 to = p - uCam; float dist = length(to);
        float inBeam = smoothstep(.86, .96, dot(to / max(dist, .001), uDir)) * smoothstep(9.0, 1.0, dist);
        vB = (.04 + inBeam * uI) * smoothstep(.8, 1.6, dist);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((1.0 + seed * 1.6) * (18.0 / -mv.z), 1.0, 4.0);
      }`,
    fragmentShader: `varying float vB; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.0, .95, .85) * vB * smoothstep(.5, 0.0, d), 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const dust = new THREE.Points(dustG, dustM); dust.frustumCulled = false; scene.add(dust);

  /* ----- 비 ----- */
  const RN = 2600, rpos = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = Math.random() * 50, y = Math.random() * 22, z = Math.random() * 50; rpos.set([x, y, z, x + .04, y + .55, z + .02], i * 6); }
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
  const rainM = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uA: { value: 0 } },
    vertexShader: `uniform vec3 uCam; uniform float uTime; varying float vA;
      void main(){ vec3 p = position; p.y -= uTime * 14.0; p.x -= uTime * .6;
        vec3 base = uCam - vec3(25.0, 6.0, 25.0); p = base + mod(p - base, vec3(50.0, 22.0, 50.0));
        vA = smoothstep(26.0, 4.0, length(p.xz - uCam.xz));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(vec3(.62, .7, .82) * uA * vA, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const rain = new THREE.LineSegments(rainG, rainM); rain.frustumCulled = false; scene.add(rain);

  const leafLight = c => Math.min(.9, .045 + .8 * Math.max(0, Math.min(1, c.day ?? .5)) + .1 * Math.max(0, Math.min(3, (c.lum ?? .6) - .6)));   // 해 + 가까운 등
  /* ----- 낙엽 (정문 근처 · 10월): 은행잎과 마른 잎이 뒤집히며 떨어진다. 스스로 빛나지 않고 바깥 밝기(uL)를 따른다 ----- */
  const PN = 200, ppos = new Float32Array(PN * 3), pseed = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { ppos[i * 3] = Math.random() * 44 - 22; ppos[i * 3 + 1] = Math.random() * 9; ppos[i * 3 + 2] = Math.random() * 24 + 52; pseed[i] = Math.random(); }
  const petG = new THREE.BufferGeometry(); petG.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); petG.setAttribute('seed', new THREE.BufferAttribute(pseed, 1));
  const petM = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uL: { value: .3 } },
    vertexShader: `attribute float seed; uniform float uTime; varying float vS; varying vec2 vR;
      const vec4 GR = vec4(${[GUARD_ROOF.x1, GUARD_ROOF.x2, GUARD_ROOF.z1, GUARD_ROOF.z2].map(v => v.toFixed(2)).join(', ')});   // 경비실 지붕 밑: 잎이 방 안에 떨어지지 않게 뺀다
      void main(){ vec3 p = position; float t = uTime * (.25 + seed * .2);
        p.y = mod(p.y - t * 1.4, 9.0); vR = vec2(t * 3.1 + seed * 40.0, t * 5.3 + seed * 90.0); p.x += sin(t * 2.0 + seed * 30.0) * 1.2 + t * .4; p.z += cos(t * 1.3 + seed * 20.0) * .8;
        p.x = mod(p.x + 22.0, 44.0) - 22.0; vS = seed;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(95.0 / max(.3, -mv.z), 1.5, 26.0);
        if (p.x > GR.x && p.x < GR.y && p.z > GR.z && p.z < GR.w && p.y < 3.3) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    // 은행잎 = 부채꼴 + 가운데 홈 + 잎자루, 마른 잎 = 뾰족한 타원. 뒤집힐수록(cos) 얇아 보인다
    fragmentShader: `uniform float uA, uL; varying float vS; varying vec2 vR; void main(){ vec2 c = gl_PointCoord - .5; float s = sin(vR.x), k = cos(vR.x), f = cos(vR.y); c = mat2(k, -s, s, k) * c; c.x /= max(.18, abs(f));
      float gk = step(vS, .68), r = length(c + vec2(0.0, .34)), a = abs(atan(c.x, c.y + .34)); float fan = step(r, .72) * step(a, .82) * step(.12, r) * (1.0 - step(a, .06) * step(.52, r)); float stem = step(abs(c.x), .022) * step(c.y, -.2) * step(-.48, c.y);
      float dry = step(abs(c.x), .24 * (1.0 - pow(abs(c.y) * 2.05, 1.7))); float m = mix(dry, max(fan, stem), gk); if (m < .5) discard;
      vec3 col = mix(mix(vec3(.20, .075, .025), vec3(.30, .15, .045), fract(vS * 17.0)), mix(vec3(.62, .40, .05), vec3(.50, .36, .09), fract(vS * 23.0)), gk) * (f < 0.0 ? .72 : 1.0) * (1.0 - .18 * step(.7, fract(a * 9.0)) * gk);
      gl_FragColor = vec4(col * uL, uA);
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const petals = new THREE.Points(petG, petM); petals.frustumCulled = false; scene.add(petals);

  /* ----- 범용 입자: 먼지 폭발 · 그것의 연기 · 입김 ----- */
  const QN = 900, qpos = new Float32Array(QN * 3), qcol = new Float32Array(QN * 3), qa = new Float32Array(QN), qs = new Float32Array(QN);
  const qv = new Float32Array(QN * 3), ql = new Float32Array(QN), qm = new Float32Array(QN), qa0 = new Float32Array(QN), qg = new Float32Array(QN), qd = new Float32Array(QN), qgr = new Float32Array(QN);
  const qG = new THREE.BufferGeometry();
  qG.setAttribute('position', new THREE.BufferAttribute(qpos, 3)); qG.setAttribute('color', new THREE.BufferAttribute(qcol, 3));
  qG.setAttribute('alpha', new THREE.BufferAttribute(qa, 1)); qG.setAttribute('size', new THREE.BufferAttribute(qs, 1));
  { const sd = new Float32Array(QN); for (let i = 0; i < QN; i++) sd[i] = Math.random(); qG.setAttribute('seed', new THREE.BufferAttribute(sd, 1)); }   // 입자마다 다른 무늬 · 회전 (연기 · 증기가 둥근 원판처럼 보이지 않게)
  const qM = new THREE.ShaderMaterial({
    vertexShader: `attribute vec3 color; attribute float alpha, size, seed; varying vec3 vC; varying float vA, vS;
      void main(){ vC = color; vA = alpha; vS = seed; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = alpha > 0.0 ? clamp(size * 320.0 / -mv.z, 1.0, 260.0) : 0.0; }`,
    fragmentShader: `varying vec3 vC; varying float vA, vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main(){ vec2 c = gl_PointCoord - .5; float an = vS * 6.283, cs = cos(an), sn = sin(an); c = mat2(cs, -sn, sn, cs) * c;
        float d = length(c); vec2 q = c * 4.0 + vS * 17.0; float w = n(q) * .6 + n(q * 2.3) * .3 + n(q * 5.1) * .1;   // 뭉게뭉게한 가장자리
        float a = smoothstep(.5, .08, d + (w - .5) * .28) * (.55 + w * .65) * vA; if (a < .004) discard; gl_FragColor = vec4(vC * (.85 + w * .3), a); }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const qP = new THREE.Points(qG, qM); qP.frustumCulled = false; qP.renderOrder = 6; scene.add(qP);
  let qHead = 0;
  // 효과 키트 (v570 · fxKit.js): 보통 이상 + 새 뼈대에서만. 켜져 있으면 예전 emit · dust · breath · spark 호출도 키트로 간다. ?nofxkit · 낮음 = 아래 예전 입자 그대로
  const KIT = P7 && (o7.kit ?? wantKit(typeof location !== 'undefined' ? location.search : '')) ? createKit(THREE, { FullScreenQuad, depth: () => RT1.depthTexture, fog: () => scene.fog }) : null, kitOn = () => !!KIT && KIT.on(), kitFloor = y => KIT.floorY != null && y >= KIT.floorY - .02 ? KIT.floorY : undefined;   // kitFloor: 튀는 알갱이가 멈출 바닥 (그 층 바닥보다 낮은 곳이면 모른다)
  if (KIT) { KIT.pass.camera = camera; composer.insertPass(KIT.pass, composer.passes.indexOf(resolve) + 1); }
  function emit(x, y, z, vx, vy, vz, life, col, a, size, grav = 0, drag = 0, grow = 0, emis) {
    if (kitOn()) { KIT.emit(x, y, z, vx, vy, vz, life, col, a, size, grav, drag, grow, emis); return; }
    const i = qHead++ % QN; qpos.set([x, y, z], i * 3); qv.set([vx, vy, vz], i * 3); qcol.set(col, i * 3);
    ql[i] = qm[i] = life; qa0[i] = a; qs[i] = size; qg[i] = grav; qd[i] = drag; qgr[i] = grow; qa[i] = a;
  }
  const R = () => Math.random() - .5;
  function dustBurst(x, y, z, n = 60) { if (kitOn()) { KIT.dust(x, y, z, n, kitFloor(y)); return; } for (let k = 0; k < n; k++) { const c = .45 + Math.random() * .2; emit(x + R() * .5, y + R() * .3, z + R() * .5, R() * 2.4, Math.random() * 1.2 - .2, R() * 2.4, 1.5 + Math.random() * 2, [c, c * .93, c * .82], .35, .05 + Math.random() * .08, -.6, 1.6, .06); } }
  let smokeAcc = 0, breathAcc = 0;
  function ghostSmoke(p, dt, k = 1) {
    if (!p) return; smokeAcc += dt * 30 * k;
    while (smokeAcc > 1) { smokeAcc--; const c = .03 + Math.random() * .05; emit(p.x + R() * .5, p.y + Math.random() * 1.8, p.z + R() * .5, R() * .2, .25 + Math.random() * .3, R() * .2, 1.6 + Math.random(), [c, c * .8, c * .8], .5, .12 + Math.random() * .1, 0, .5, .12); }
  }
  const _bd = new THREE.Vector3();
  function breath(on, dt, o) {   // o = { k 짙기, every 숨 간격, at 입 자리 } — 키트에서만 본다
    if (kitOn()) { breathKit(on, dt, o || {}); return; }
    if (!on) return; breathAcc += dt; if (breathAcc < 3.6) return; breathAcc = 0;   // 사람 숨 간격 · 옅은 김이 턱 아래에서 앞으로 흩어진다 (겹쳐도 시야를 가리지 않게)
    camera.getWorldDirection(_bd);
    for (let k = 0; k < 8; k++) emit(camera.position.x + _bd.x * .2 + R() * .06, camera.position.y - .17 + R() * .04, camera.position.z + _bd.z * .2 + R() * .06, _bd.x * .34 + R() * .16, .02 + R() * .08, _bd.z * .34 + R() * .16, 1.1 + Math.random() * .6, [.62, .65, .7], .035, .05, -.03, 1.5, .14);
  }

  function breathKit(on, dt, { k = 1, every = 3.6, at }) {
    if (!on || k < .05) return; breathAcc += dt; if (breathAcc < every) return; breathAcc = 0; camera.getWorldDirection(_bd); const p = at || camera.position, d = at ? at.dir : [_bd.x, _bd.y * .4, _bd.z], f = at ? .06 : .17;
    KIT.burst('breath', p.x + d[0] * f, p.y - (at ? 0 : .13), p.z + d[2] * f, { dir: d, a: k * (KIT.lit ? .75 : 1) });   // 손전등을 켜면 빛줄기가 입김을 밝히므로 옅게
  }

  /* ----- 전기 불꽃 ----- */
  const SN = 90, spos = new Float32Array(SN * 3), svel = new Float32Array(SN * 3), slife = new Float32Array(SN);
  const sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.BufferAttribute(spos, 3)); sparkG.setAttribute('life', new THREE.BufferAttribute(slife, 1));
  const sparkM = new THREE.ShaderMaterial({
    vertexShader: 'attribute float life; varying float vL; void main(){ vL = life; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = life > 0.0 ? (3.0 + life * 5.0) * (60.0 / -mv.z) : 0.0; }',
    fragmentShader: 'varying float vL; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.0, .75, .35) * 3.0 * vL * smoothstep(.5, 0.0, d), 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const sparks = new THREE.Points(sparkG, sparkM); sparks.frustumCulled = false; scene.add(sparks);
  let sparkHead = 0;
  function spark(x, y, z, n = 26, floorY) {
    if (kitOn()) { KIT.spark(x, y, z, n, floorY ?? kitFloor(y)); return; }
    for (let k = 0; k < n; k++) {
      const i = sparkHead++ % SN; spos.set([x, y, z], i * 3);
      svel.set([(Math.random() - .5) * 3, Math.random() * 1.5 - .3, (Math.random() - .5) * 3], i * 3); slife[i] = .6 + Math.random() * .6;
    }
  }

  let flashT = 0, glitchT = 0, photoT = 9;
  const GR = newGrade('out');
  const opt = { bloom: true, grain: true, glitch: 1, flash: 1, adapt: true, mblur: false };   // 설정 · 접근성
  function setOpts(o) { Object.assign(opt, o); if (KIT) KIT.setOpts({ calm: opt.flash < 1, still: !!opt.still }); bloom.enabled = mode === 'high' && opt.bloom; final.uniforms.uGrain.value = opt.grain ? (opt.flash < 1 ? .009 : .016) : 0; final.uniforms.uCA.value = opt.flash < 1 ? .35 : 1; }   // 빛 번쩍임 줄이기: 그레인 · 색수차 · 렌즈 왜곡도 약하게
  // 자동 노출: 주변 조도(lum, 대략 lux 비슷한 상대값)에 따라 목표 노출을 정하고, 어두워질 때는 느리게(간상세포 적응) · 밝아질 때는 빠르게 따라간다
  let expCur = 1, prevYaw = null, prevPitch = 0;
  function adapt(dt, lum) {
    if (mode === 'low' || !opt.adapt || lum == null) { expCur = 1; return 1; }
    const t = expTarget(lum);
    const k = t > expCur ? .35 : 1.6; expCur += (t - expCur) * Math.min(1, dt * k); return expCur;
  }
  function lightning() { flashT = 1; }   // 화면 전체 섬광: 여는 장면(바깥)에서만 — 게임 중 번개는 하늘 · 달빛 · 창빛으로 (game.js boltAt)
  function photoFlash() { photoT = 0; }
  function glitch(s = .6) { glitchT = Math.max(glitchT, Math.min(.12,s) * opt.glitch); }
  // 후처리 경로에서도 계단 현상이 없도록 MSAA (높음: 4x, 중간: 2x)
  function setMSAA(n) { (P7 ? [RT1] : [composer.renderTarget1, composer.renderTarget2]).forEach(rt => { if (rt.samples !== n) { rt.samples = n; rt.dispose(); } }); }
  function setQuality(q, o = {}) { mode = q; if (KIT) KIT.setTier(q); rainG.setDrawRange(0, (q === 'high' ? 1800 : q === 'mid' ? 1100 : 600) * 2); bloom.enabled = q === 'high' && opt.bloom; dust.visible = q !== 'low'; const ms = o && o.msaa != null ? o.msaa : q === 'high' ? 4 : q === 'mid' ? 2 : 0; setMSAA(ms); fxaa.enabled = !!(o && o.fxaa) && q !== 'low' && ms === 0; if (P7) resolve.uniforms.uTaps.value = BLUR_TAPS(q); }   // 성능 5차: MSAA 를 끈 보통은 FXAA   // 성능 4차: 보통 프리셋은 MSAA 끔 (o.msaa)
  // 주변광 차폐(GTAO): 그래픽 '최고'에서만 — 벽 모서리 · 책상 밑 · 걸레받이에 부드러운 접촉 그림자 (장면 깊이 · 법선을 한 번 더 그리므로 그래픽카드 전용)
  let ao = null, aoWant = false, aoLoading = false;
  // 새 뼈대의 AO: 절반 크기(최고만 같은 크기) 버퍼에 따로 그리고 resolve 가 읽는다. 표본 수(define)는 크기와 상관없이 같게 두어 품질을 바꿔도 셰이더를 다시 만들지 않는다
  let aoK = .5, aoP = null;
  const loadAO = () => aoP ||= (async () => { const { GTAOPass } = await import('./vendor/addons/postprocessing/GTAOPass.js');
    const a = new GTAOPass(scene, camera, 8, 8), set0 = a.setSize.bind(a); a.output = GTAOPass.OUTPUT.Off; a.needsSwap = false; a.enabled = false;
    a.setSize = (w, h) => set0(Math.max(1, Math.round(w * aoK)), Math.max(1, Math.round(h * aoK)));
    a.updateGtaoMaterial({ radius: .45, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    a.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 3, rings: 2, samples: 12 });
    for (const m of [a.gtaoMaterial, a.pdMaterial]) m.fragmentShader = aoSnap(m.fragmentShader);
    a.setGBuffer(RT1.depthTexture); a.gtaoMaterial.needsUpdate = a.pdMaterial.needsUpdate = true; a.depthReuse = true;   // 깊이에서 법선 복원 — 장면을 다시 그리지 않는다
    composer.insertPass(a, 1); resolve.uniforms.tAO.value = a.pdRenderTarget.texture; return ao = a; })().catch(e => { console.warn('[AO]', e); aoP = null; return null; });
  async function setAO7(on, full) { aoWant = !!on; if (aoWant) aoK = full ? 1 : .5; if (!aoWant && !ao) return; const a = await loadAO(); if (!a) return;
    a.enabled = aoWant; a.pdMaterial.uniforms.radius.value = aoK === 1 ? 6 : 3; a.setSize(composer._width * composer._pixelRatio, composer._height * composer._pixelRatio); }
  async function setAO(on, full = false) { if (P7) return setAO7(on, full); aoWant = !!on; if (ao) { ao.enabled = aoWant; return; } if (!aoWant || aoLoading) return; aoLoading = true;
    try { const { GTAOPass } = await import('./vendor/addons/postprocessing/GTAOPass.js'); renderer.getSize(size); const pr = renderer.getPixelRatio();
      ao = new GTAOPass(scene, camera, size.x * pr, size.y * pr); ao.blendIntensity = 1.0;
      ao.updateGtaoMaterial({ radius: .45, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      // 알파 잘라내기 카드(수관 잎 · 풀 · 철망)는 법선 패스(MeshNormalMaterial 로 덮어 그림)에서 사각형 통째로 찍혀 하늘에 푸른 네모 유령이 떴다 → 법선 · 깊이 패스에서 뺀다 (점 · 선 숨기는 원래 순회에 조건만 추가 · 순회 1회 그대로)
      ao._overrideVisibility = function () { const c = this._visibilityCache; this.scene.traverse(o => { if ((o.isPoints || o.isLine || o.isLine2 || (o.isMesh && o.material && o.material.alphaTest > 0)) && o.visible) { o.visible = false; c.push(o); } }); };
      // 깊이 재사용: 원래 GTAO 는 법선 · 깊이를 얻으려 장면 전체를 한 번 더 그렸다(드로우 · 삼각형 2배 — GTX 1650 실측 바깥 3600 드로우 중 1700).
      //   본 렌더 타깃(합성기 두 버퍼)에 깊이 텍스처를 달고 그 깊이에서 법선을 복원한다 → 장면 재렌더 없음. ?perfbase 면 예전 방식
      if (!(typeof location !== 'undefined' && /[?&]perfbase\b/.test(location.search))) {
        for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (!rt.depthTexture) { rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height); rt.dispose(); }
        ao.setGBuffer(composer.readBuffer.depthTexture); ao.gtaoMaterial.needsUpdate = ao.pdMaterial.needsUpdate = true;   // _renderGBuffer = false · NORMAL_VECTOR_TYPE 0 (깊이에서 법선)
        const r0 = ao.render.bind(ao);
        ao.render = (rd, wb, rb, dt, mask) => { const d = rb.depthTexture; if (d && ao.depthTexture !== d) { ao.depthTexture = d; ao.gtaoMaterial.uniforms.tDepth.value = d; ao.pdMaterial.uniforms.tDepth.value = d; } r0(rd, wb, rb, dt, mask); };   // 합성기가 버퍼를 바꿔 가며 그리므로 그 프레임 장면이 그려진 쪽 깊이
        ao.depthReuse = true;
      }
      composer.insertPass(ao, 1); ao.enabled = aoWant; } catch (e) { console.warn('[AO]', e); } finally { aoLoading = false; } }
  function resize(w, h, pr) { cssW = w; cssH = h; composer.setPixelRatio(pr); composer.setSize(w, h); fxaa.uniforms.resolution.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr)); if (P7) return; bloom.setSize(w / 2, h / 2); if (ao) ao.setSize(w * pr, h * pr); }
  // 후처리 셰이더를 쓰기 전에 만들어 둔다 (로딩 끝 · 품질을 바꾸기 직전). 실제로 그릴 때와 같은 삼각형 · 빈 장면으로 컴파일해야 프로그램 키가 같다. q 는 setQuality 와 같은 이름, o = { ao, fxaa }
  //   낮음 · 예전 사슬 · 병렬 컴파일이 없는 그래픽카드에서는 아무 일도 하지 않는다 (동기 컴파일로 멈추지 않게)
  let warmRT = null; const warmQ = [];
  async function warm(q, o = {}) {
    if (!P7 || q === 'low' || q === 'igpu' || !renderer.compileAsync || !(renderer.extensions && renderer.extensions.has('KHR_parallel_shader_compile'))) return 0;
    if (o.ao) await loadAO();
    const hi = q === 'high' || q === 'ultra', rt = warmRT ||= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }), list = [[resolveMs[0], rt], [resolveMs[1], rt], [final.material, o.fxaa ? rt : null]];
    if (o.fxaa) list.push([fxaa.material, null]); if (hi && opt.bloom) for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) list.push([m, rt]);
    if (KIT) for (const m of KIT.materials) list.push([m, rt]);   // 첫 불꽃 때 멈추지 않게
    if (o.ao && ao) list.push([ao.gtaoMaterial, rt], [ao.pdMaterial, rt], [resolveMs[2], rt], [resolveMs[3], rt]);
    if (LFX) { list.push([resolveMs[4], rt], [resolveMs[5], rt]); if (o.ao && ao) list.push([resolveMs[6], rt], [resolveMs[7], rt]); }
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), empty = new THREE.Scene(), prev = renderer.getRenderTarget(), ps = [];
    try { for (const [m, t] of list) { const quad = warmQ[ps.length] ||= new FullScreenQuad(null); quad.material = m; renderer.setRenderTarget(t); ps.push(renderer.compileAsync(quad._mesh, cam, empty)); } } finally { renderer.setRenderTarget(prev); }
    await Promise.race([Promise.all(ps), new Promise(r => setTimeout(r, 8000))]); return ps.length;
  }


  const _dir = new THREE.Vector3();
  function render(dt, c) {
    const u = final.uniforms;
    u.uTime.value += dt; u.uFear.value = c.fear; u.uHurt.value = c.hurt || 0; u.uExp.value = adapt(Math.min(dt, .1), c.lum); u.uSta.value = c.sta ?? 1;
    // 모션 블러: 프레임 사이 시점 회전량 → 화면 방향 번짐 (높음 이상 · 옵션) / 피사계 심도: 쪽지 읽기 등 (높음 이상)
    { let bx = 0, by = 0; if (!P7 && opt.mblur && mode === 'high' && c.yaw != null && prevYaw != null && dt > 0) { let dy = c.yaw - prevYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); bx = Math.max(-.04, Math.min(.04, dy * .35)); by = Math.max(-.04, Math.min(.04, -(c.pitch - prevPitch) * .35)); if (Math.hypot(bx, by) < .002) bx = by = 0; }
      prevYaw = c.yaw; prevPitch = c.pitch; u.uBlur.value.set(bx, by);
      u.uDof.value += ((c.dof && mode === 'high' ? 1 : 0) - u.uDof.value) * Math.min(1, dt * 4); if (u.uDof.value < .02) u.uDof.value = 0; }
    glitchT = Math.max(0, glitchT - dt); u.uGlitch.value = Math.min(1, glitchT + (c.fear > .9 ? (c.fear - .9) * 1.5 * opt.glitch : 0));
    flashT = Math.max(0, flashT - dt * 3.2);
    u.uFlash.value = flashT > 0 ? (Math.sin(flashT * 40) > 0 ? flashT : flashT * .3) * (c.outdoors ? .9 : .25) * opt.flash : 0;
    u.uPhoto.value = photoAt(photoT) * opt.flash; photoT += dt;
    renderer.getSize(size); u.uRes.value.set(size.x, size.y);
    blendGrade(GR, opt.grade === false ? 'none' : areaOf({ outdoors: c.outdoors, floor: c.floor, x: camera.position.x, z: camera.position.z }), dt); u.uTint.value.set(GR.tint[0], GR.tint[1], GR.tint[2]); u.uSat.value = GR.sat; u.uCon.value = GR.con;
    // 손전등 광선 & 먼지
    coneM.uniforms.uTime.value += dt;
    coneM.uniforms.uI.value = c.flash * (c.outdoors ? .05 : .11);
    const beamOn = LFX && LAMPFX.on && mode !== 'low'; cone.visible = c.flash > .01 && !beamOn;   // 보통 이상은 resolve 가 빛줄기를 그린다 (벽에서 끊기지 않게). 낮음 · ?nopass7 · ?nolampfx 는 예전 원뿔
    camera.getWorldDirection(_dir);
    dustM.uniforms.uTime.value += dt; dustM.uniforms.uCam.value.copy(camera.position); dustM.uniforms.uDir.value.copy(_dir);
    dustM.uniforms.uI.value = c.flash * .9; dustM.uniforms.uFloor.value = c.floorY;
    dust.visible = mode !== 'low' && !c.outdoors;
    // 비
    rainM.uniforms.uTime.value += dt; rainM.uniforms.uCam.value.copy(camera.position);
    const ra = c.rain ?? 1; rainM.uniforms.uA.value += ((c.outdoors ? .32 * ra : 0) - rainM.uniforms.uA.value) * Math.min(1, dt * 3);
    rain.visible = false;   // 비 효과 제거
    petM.uniforms.uTime.value += dt; petM.uniforms.uA.value += (((c.outdoors && camera.position.z > 35 && camera.position.y < 20) ? 1 : 0) - petM.uniforms.uA.value) * Math.min(1, dt * 2); petM.uniforms.uL.value = leafLight(c); petals.visible = petM.uniforms.uA.value > .01;
    // 불꽃
    let any = false;
    for (let i = 0; i < SN; i++) if (slife[i] > 0) {
      any = true; slife[i] -= dt * 1.4; svel[i * 3 + 1] -= 9.8 * dt;
      spos[i * 3] += svel[i * 3] * dt; spos[i * 3 + 1] += svel[i * 3 + 1] * dt; spos[i * 3 + 2] += svel[i * 3 + 2] * dt;
      if (spos[i * 3 + 1] < c.floorY + .02) { spos[i * 3 + 1] = c.floorY + .02; svel[i * 3 + 1] *= -.3; svel[i * 3] *= .5; svel[i * 3 + 2] *= .5; }
    }
    if (any) { sparkG.attributes.position.needsUpdate = true; sparkG.attributes.life.needsUpdate = true; }
    // 범용 입자
    let qAny = false;
    for (let i = 0; i < QN; i++) if (ql[i] > 0) {
      qAny = true; ql[i] -= dt; const k = Math.max(0, ql[i] / qm[i]);
      const dr = Math.exp(-qd[i] * dt); qv[i * 3] *= dr; qv[i * 3 + 1] = qv[i * 3 + 1] * dr - qg[i] * dt; qv[i * 3 + 2] *= dr;
      qpos[i * 3] += qv[i * 3] * dt; qpos[i * 3 + 1] += qv[i * 3 + 1] * dt; qpos[i * 3 + 2] += qv[i * 3 + 2] * dt;
      qa[i] = ql[i] > 0 ? qa0[i] * Math.min(1, k * 2.5) * Math.min(1, (1 - k) * 8 + .2) : 0; qs[i] += qgr[i] * dt;
    }
    if (qAny) { ['position', 'alpha', 'size', 'color'].forEach(n => { qG.attributes[n].needsUpdate = true; }); }
    qP.visible = qAny;
    u.uRain.value += ((c.outdoors && c.rainLens !== false && mode === 'high' ? .9 * ra : 0) - u.uRain.value) * Math.min(1, dt * 1.5); if (u.uRain.value < .01) u.uRain.value = 0;
    sparks.visible = any;
    if (mode === 'low') { if (P7) motion.cut(); renderer.render(scene, camera); return; }
    if (KIT) { KIT.floorY = c.footY ?? c.floorY; KIT.update(dt, c, camera); KIT.pass.enabled = KIT.live; }
    if (P7) {   // 장면은 늘 RT1 에: 패스를 켜고 끄느라 교환 횟수가 홀수가 되어도 어긋나지 않게 매 프레임 자리를 되돌린다
      composer.readBuffer = RT1; composer.writeBuffer = RT2; const r = resolve.uniforms, aoOn = !!(ao && ao.enabled); camera.updateMatrixWorld();
      const mb = motion.step(camera, c, dt, opt.mblur); r.uMb.value.z = mb ? 1 : 0; if (mb) { r.uReproj.value.copy(motion.reproj); setHero(r.uSelfA.value, r.uSelfB.value, c.self, camera); }
      const lp = beamOn && setLamps(r, c.lamps, { cone, k: c.flash > .01 ? coneM.uniforms.uI.value * LAMPFX.beam : 0, t: coneM.uniforms.uTime.value, fog: scene.fog && scene.fog.density || 0 }, camera);
      r.uAo.value = aoOn ? aoK === 1 ? 2 : 1 : 0; r.tDepth.value = RT1.depthTexture; r.uInvP.value.copy(camera.projectionMatrixInverse); r.uNF.value.set(camera.near, camera.far);
      resolve.material = resolveMs[resolveKey(mb, aoOn, lp)]; RT1.resolveDepthBuffer = mb || aoOn || lp;   // MSAA 깊이 해상은 읽는 프레임에만
      u.toneMappingExposure.value = renderer.toneMappingExposure;
    }
    if (KIT && KIT.live) RT1.resolveDepthBuffer = true;   // 키트가 깊이를 읽는 프레임
    composer.render(dt);
  }
  return { kit: KIT, getMode: () => mode, getFXAA: () => fxaa.enabled, render, setQuality, setOpts, resize, setAO, dust: dustBurst, ghostSmoke, breath, emit, lightning, photoFlash, glitch, spark, composer, cone, pass7: P7, warm, post: P7 ? { resolve, final, bloom, fxaa, motion, get ao() { return ao; } } : null };
}
