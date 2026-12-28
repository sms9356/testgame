// 후처리 뼈대 (v569): 장면(RT1 · MSAA + 깊이) → AO(따로 둔 절반 크기 버퍼) → resolve(RT1 → RT2 · 한 표본) → 블룸(RT2 에 더하기) → final(ACES · sRGB · 디더까지) [→ FXAA]
//   왜: 예전 사슬은 전체 화면 패스 8개 중 5개를 4x MSAA 버퍼에 그려 패스마다 해상(resolve)이 한 번씩 더 붙었다.
//   규칙: RT1 의 깊이를 읽는 패스(AO · resolve)는 RT1 에 쓰지 않는다 — 읽는 버퍼에 쓰면 GPU 피드백 고리 오류로 화면이 까맣게 된다.
//   ?nopass7(또는 ?perfbase) · 소프트웨어 GL 은 예전 사슬 그대로 (fx.js). 셰이더 글자와 순수 계산만 여기 두어 node 에서 시험한다.
import * as THREE from './vendor/three.module.js';

export const wantPass7 = (search, software) => !software && !/[?&](nopass7|perfbase)\b/.test(search || '');
export const BLUR_TAPS = q => q === 'high' ? 8 : 5;

// 모션 블러 기준값: 셔터 180도(한 프레임 이동의 절반) · 화면 폭 3%까지. 아래보다 크게 움직였으면 순간이동 · 컷 · 멈칫이라 그 프레임은 끈다
//   fov 는 1/60초 기준이고 프레임이 길면 그만큼 늘린다 — 30fps 에서 시야 확대(Z)를 놓을 때(프레임당 9%) 블러가 꺼졌다 켜지지 않게
export const MB = { shutter: .5, max: .03, move: 1.2, turn: .6, gap: .1, fov: .06 };

// 지난 프레임 → 이번 프레임 화면 자리 행렬(reproj = 지난 VP · 이번 VP⁻¹)과 '이번 프레임에 흐려도 되는가'. 꺼져 있어도 지난 자리는 늘 기억한다
//   곱셈은 JS(배정밀도)에서 끝낸다 — 셰이더에서 역행렬을 곱하면 먼 곳이 떨린다
export function createMotion() {
  const vp = new THREE.Matrix4(), prev = new THREE.Matrix4(), reproj = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion();
  const L = { has: false, play: false, floor: null, fov: 0, aspect: 0, now: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  const M = { reproj, why: 'first', cut() { L.has = false; },
    step(camera, c, dt, on) {
      pos.setFromMatrixPosition(camera.matrixWorld); quat.setFromRotationMatrix(camera.matrixWorld); vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const play = !!c.play, now = c.now ?? null, gap = Math.max(dt, now != null && L.now != null ? (now - L.now) / 1000 : 0);   // 게임의 dt 는 0.066초에서 잘리므로 실제 간격은 프레임 시각으로 잰다
      const turn = 2 * Math.acos(Math.min(1, Math.abs(quat.dot(L.quat)))), move = pos.distanceTo(L.pos);
      M.why = !L.has ? 'first' : !on ? 'off' : !play || !L.play ? 'state' : !(dt > 0) || gap > MB.gap ? 'gap' : L.floor !== c.floor ? 'floor' : Math.abs(camera.fov / L.fov - 1) > MB.fov * Math.max(1, gap * 60) || Math.abs(camera.aspect / L.aspect - 1) > .001 ? 'fov' : !(move <= MB.move) ? 'move' : !(turn <= MB.turn) ? 'turn'
        : move < 1e-5 && turn < 1e-5 && camera.fov === L.fov ? 'still' : '';
      if (!M.why) reproj.copy(vp).invert().premultiply(prev);
      prev.copy(vp); L.has = true; L.play = play; L.floor = c.floor; L.fov = camera.fov; L.aspect = camera.aspect; L.now = now; L.pos.copy(pos); L.quat.copy(quat);
      return !M.why;
    } };
  return M;
}
// 3인칭 주인공은 카메라와 같이 움직이므로 흐리지 않는다: 몸 축(발 → 머리)을 뷰 공간 캡슐로 넘긴다. A.w = 반지름 · B.w = 켜짐
export function setHero(A, B, self, camera) {
  if (!self) { B.w = 0; return; }
  const v = setHero.v ||= new THREE.Vector3();
  v.set(self.p.x, self.p.y, self.p.z).applyMatrix4(camera.matrixWorldInverse); A.set(v.x, v.y, v.z, self.r);
  v.set(self.p.x, self.p.y + self.h, self.p.z).applyMatrix4(camera.matrixWorldInverse); B.set(v.x, v.y, v.z, 1);
}

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// resolve: NaN · 상한 정리(예전 SafeShader) + 화소별 재투영 모션 블러 + 깊이를 보며 AO 확대. 깊이는 여기서만 읽고 RT2 에 쓴다
//   안 쓰는 부분까지 든 셰이더 하나로는 멈춰 있는 화면도 느렸다(내장 그래픽 실측) → 블러 · AO 조합마다 하나씩(4개), uniform 은 같은 객체를 나눠 쓴다. 그 프레임에 맞는 것을 fx.js 가 고른다
export const resolveKey = (mb, ao) => (mb ? 1 : 0) + (ao ? 2 : 0);
export function resolveMaterials() { const u = resolveUniforms(); return [0, 1, 2, 3].map(k => new THREE.ShaderMaterial({ name: 'fxResolve', defines: { ...(k & 1 ? { USE_MB: '' } : {}), ...(k & 2 ? { USE_AO: '' } : {}) }, depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: VERT, fragmentShader: RESOLVE })); }
const resolveUniforms = () => ({ tDiffuse: { value: null }, tDepth: { value: null }, tAO: { value: null }, uInvP: { value: new THREE.Matrix4() }, uReproj: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(.05, 320) },
    uMb: { value: new THREE.Vector3(MB.shutter, MB.max, 0) }, uTaps: { value: 8 }, uAo: { value: 0 }, uSelfA: { value: new THREE.Vector4() }, uSelfB: { value: new THREE.Vector4() } });
const RESOLVE = `
    uniform sampler2D tDiffuse, tAO; uniform highp sampler2D tDepth; uniform mat4 uInvP, uReproj; uniform vec2 uNF;
    uniform vec3 uMb;              // x 셔터 비율 · y 최대 길이(uv) · z 켜짐(USE_MB 와 같은 값 — 시험 · 확인용)
    uniform vec4 uSelfA, uSelfB;   // 3인칭 몸 축 양 끝(뷰 공간) · A.w 반지름 · B.w 켜짐
    uniform float uAo;             // 0 끔 · 1 절반 크기(깊이 가중 확대) · 2 같은 크기
    uniform int uTaps; varying vec2 vUv;
    // 아주 가까운 손전등 반사광의 NaN · Inf 가 블룸으로 번지지 않게
    vec3 cln(vec3 v){ if (any(isnan(v)) || any(isinf(v))) v = vec3(0.0); return clamp(v, 0.0, 24.0); }
    #ifdef USE_MB
    vec3 vpos(vec2 uv, float d){ vec4 p = uInvP * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    float hero(vec3 p){ vec3 a = uSelfA.xyz, b = uSelfB.xyz - a; float h = clamp(dot(p - a, b) / max(dot(b, b), 1e-4), 0.0, 1.0); return 1.0 - smoothstep(uSelfA.w, uSelfA.w * 1.35, length(p - a - b * h)); }
    #endif
    #ifdef USE_AO
    // 절반 크기 AO 를 가까운 4칸에서 거리 · 깊이로 섞는다 — 앞 물체의 그늘이 뒤 벽 윤곽으로 번지지 않게
    float dist(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }   // 깊이 → 눈에서의 거리
    //   AO 한 칸은 aoSnap 이 고른 깊이 칸(반 화소 옆)의 값이다
    float aoUp(float z){
      vec2 sz = vec2(textureSize(tAO, 0)), ds = vec2(textureSize(tDepth, 0)), p = (vUv - .5 / ds) * sz - .5, f = fract(p); ivec2 b = ivec2(floor(p)), hi = ivec2(sz) - 1; float s = 0.0, w = 0.0;
      for (int i = 0; i < 4; i++) {
        ivec2 o = ivec2(i & 1, i >> 1), q = clamp(b + o, ivec2(0), hi); vec2 g = mix(1.0 - f, f, vec2(o)); float a = texelFetch(tAO, q, 0).r; if (isnan(a)) continue;
        float k = (g.x * g.y + .002) * exp2(-min(30.0, abs(dist(texelFetch(tDepth, ivec2((vec2(q) + .5) / sz * ds + .25), 0).r) - z) * 40.0 / z)); s += a * k; w += k;
      }
      return w > 0.0 ? s / w : 1.0;
    }
    #endif
    void main(){
      vec3 col = cln(texture2D(tDiffuse, vUv).rgb); float ao = 1.0;
      #if defined(USE_MB) || defined(USE_AO)
      float d = texture2D(tDepth, vUv).r;
      #endif
      #ifdef USE_MB
      vec4 q = uReproj * vec4(vec3(vUv, d) * 2.0 - 1.0, 1.0); vec2 v = q.w > 0.0 ? (vUv - (q.xy / q.w * .5 + .5)) * uMb.x : vec2(0.0); float l = length(v);
      if (l > .0012) {
        float me = uSelfB.w > .5 ? hero(vpos(vUv, d)) : 0.0;
        if (me < 1.0) {
          v *= min(1.0, uMb.y / l); float j = (ign(gl_FragCoord.xy) - .5) * .9, n = float(uTaps); vec4 a = vec4(col, 1.0);
          for (int i = 0; i < uTaps; i++) { vec2 u = vUv + v * ((float(i) + .5 + j) / n - .5);
            float w = uSelfB.w > .5 ? 1.0 - hero(vpos(u, texture2D(tDepth, u).r)) : 1.0;   // 주인공 색이 배경으로 새지 않게
            a += vec4(cln(texture2D(tDiffuse, u).rgb), 1.0) * w; }
          col = mix(a.rgb / a.a, col, me);
        }
      }
      #endif
      #ifdef USE_AO
      if (d < 1.0) { ao = uAo > 1.5 ? texture2D(tAO, vUv).r : aoUp(dist(d)); if (isnan(ao)) ao = 1.0; }
      #endif
      gl_FragColor = vec4(col * ao, 1.0);
    }`;

// 절반 크기 AO 의 화소 중심은 깊이 칸 넷이 만나는 모서리라, 옆 칸의 깊이로 자리를 되짚어 구석이 실제보다 어두워졌다 → 깊이 칸 하나의 중심에서 계산한다 (+.25: 모서리에서 반올림이 흔들리지 않게)
//   같은 크기에서는 자기 칸이 그대로 나온다. 노이즈 · AO 텍스처를 읽는 자리(vUv)는 두고 깊이 · 위치 · 법선만 바꾼다
export function aoSnap(fs) {
  const i = fs.lastIndexOf('void main() {'), n = i + 13; if (i < 0) return fs;
  return fs.slice(0, n) + '\n\t\t\tvec2 dSize = vec2(textureSize(tDepth, 0)), dUv = (floor(vUv * dSize + .25) + .5) / dSize;' + fs.slice(n).replace(/getDepth\(vUv\.xy\)|getViewNormal\(vUv\)|getViewPosition\(vUv, depth\)/g, m => m.replace('vUv', 'dUv'));
}

// final + 출력: 같은 색보정 셰이더에 MERGED_OUT 만 켠다 (ACES → sRGB → 디더). Raw 로 만들면 화면에 그리든 RT1(뒤에 FXAA)에 그리든 프로그램이 하나다
export const finalMaterial = shader => new THREE.RawShaderMaterial({
  name: 'fxFinal', defines: { MERGED_OUT: '' }, depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { ...THREE.UniformsUtils.clone(shader.uniforms), toneMappingExposure: { value: 1 } },
  vertexShader: 'precision highp float; uniform mat4 modelViewMatrix, projectionMatrix; attribute vec3 position; attribute vec2 uv;\n' + shader.vertexShader, fragmentShader: shader.fragmentShader,
});
