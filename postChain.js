// 후처리 뼈대 (v569): 장면(RT1 · MSAA + 깊이) → AO(따로 둔 절반 크기 버퍼) → resolve(RT1 → RT2 · 한 표본) → 블룸(RT2 에 더하기) → final(ACES · sRGB · 디더까지) [→ FXAA]
//   왜: 예전 사슬은 전체 화면 패스 8개 중 5개를 4x MSAA 버퍼에 그려 패스마다 해상(resolve)이 한 번씩 더 붙었다.
//   규칙: RT1 의 깊이를 읽는 패스(AO · resolve)는 RT1 에 쓰지 않는다 — 읽는 버퍼에 쓰면 GPU 피드백 고리 오류로 화면이 까맣게 된다.
//   ?nopass7(또는 ?perfbase) · 소프트웨어 GL 은 예전 사슬 그대로 (fx.js). 셰이더 글자와 순수 계산만 여기 두어 node 에서 시험한다.
import * as THREE from './vendor/three.module.js'; import { LAMPFX } from './lampReflect.js?v=572';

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

// 등 불빛 값을 뷰 공간으로. L = lampReflect.js 의 { people, np, halo, nh }, beam = { cone, k }. 셋 다 쉬면 false → 예전 셰이더를 쓴다
export function setLamps(r, L, beam, camera) {
  const S = setLamps, v = S.v ||= new THREE.Vector3(), e = camera.matrixWorldInverse, n3 = S.n ||= new THREE.Matrix3(); n3.setFromMatrix4(e); r.uCamW.value.copy(camera.matrixWorld); r.uUp.value.set(0, 1, 0).applyMatrix3(n3).normalize();
  r.uBO.value.w = beam.k; if (beam.k > 0) { const m = beam.cone.matrixWorld; v.setFromMatrixPosition(m).applyMatrix4(e); r.uBO.value.set(v.x, v.y, v.z, beam.k); r.uBD.value.setFromMatrixColumn(m, 2).negate().applyMatrix3(n3).normalize(); r.uBT.value = beam.t || 0; }
  const np = L ? L.np : 0, nh = L ? L.nh : 0; r.uFootN.value = np; r.uHaloN.value = nh;
  r.uFogD.value = beam.fog || 0;   // 먼 무리는 안개만큼 옅어진다 (등 자체와 같은 식)
  for (let i = 0; i < np; i++) { const p = L.people[i]; v.set(p.x, p.y, p.z).applyMatrix4(e); r.uFoot.value[i].set(v.x, v.y, v.z, p.w); }
  for (let i = 0; i < nh; i++) { const p = L.halo[i]; v.set(p.x, p.y, p.z).applyMatrix4(e); r.uHalo.value[i].set(v.x, v.y, v.z, p.k * LAMPFX.halo); r.uHaloC.value[i].set(p.c.r, p.c.g, p.c.b); }
  return beam.k > 0 || np > 0 || nh > 0;
}

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// resolve: NaN · 상한 정리(예전 SafeShader) + 화소별 재투영 모션 블러 + 깊이를 보며 AO 확대. 깊이는 여기서만 읽고 RT2 에 쓴다
//   안 쓰는 부분까지 든 셰이더 하나로는 멈춰 있는 화면도 느렸다(내장 그래픽 실측) → 블러 · AO 조합마다 하나씩(4개), uniform 은 같은 객체를 나눠 쓴다. 그 프레임에 맞는 것을 fx.js 가 고른다
//   v570: 등 불빛(USE_LAMP) — 손전등 빛줄기 · 사람 발밑 그늘 · 가로등 무리. 셋 다 쉬는 프레임은 예전 네 개를 그대로 쓴다
export const resolveKey = (mb, ao, lamp) => (mb ? 1 : 0) + (ao ? 2 : 0) + (lamp ? 4 : 0);
export function resolveMaterials(lamp = false) { const u = resolveUniforms(); return (lamp ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]).map(k => new THREE.ShaderMaterial({ name: 'fxResolve', defines: { ...(k & 1 ? { USE_MB: '' } : {}), ...(k & 2 ? { USE_AO: '' } : {}), ...(k & 4 ? { USE_LAMP: '' } : {}) }, depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: VERT, fragmentShader: RESOLVE })); }
const four4 = () => [0, 1, 2, 3].map(() => new THREE.Vector4());
const resolveUniforms = () => ({ tDiffuse: { value: null }, tDepth: { value: null }, tAO: { value: null }, uInvP: { value: new THREE.Matrix4() }, uReproj: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(.05, 320) },
    uMb: { value: new THREE.Vector3(MB.shutter, MB.max, 0) }, uTaps: { value: 8 }, uAo: { value: 0 }, uSelfA: { value: new THREE.Vector4() }, uSelfB: { value: new THREE.Vector4() },
    uBO: { value: new THREE.Vector4() }, uBD: { value: new THREE.Vector3(0, 0, -1) }, uBT: { value: 0 }, uFogD: { value: 0 }, uCamW: { value: new THREE.Matrix4() }, uUp: { value: new THREE.Vector3(0, 1, 0) },
    uFoot: { value: four4() }, uFootN: { value: 0 }, uHalo: { value: four4() }, uHaloC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uHaloN: { value: 0 } });
const RESOLVE = `
    uniform sampler2D tDiffuse, tAO; uniform highp sampler2D tDepth; uniform mat4 uInvP, uReproj; uniform vec2 uNF;
    uniform vec3 uMb;              // x 셔터 비율 · y 최대 길이(uv) · z 켜짐(USE_MB 와 같은 값 — 시험 · 확인용)
    uniform vec4 uSelfA, uSelfB;   // 3인칭 몸 축 양 끝(뷰 공간) · A.w 반지름 · B.w 켜짐
    uniform float uAo;             // 0 끔 · 1 절반 크기(깊이 가중 확대) · 2 같은 크기
    uniform int uTaps; varying vec2 vUv;
    // 아주 가까운 손전등 반사광의 NaN · Inf 가 블룸으로 번지지 않게
    vec3 cln(vec3 v){ if (any(isnan(v)) || any(isinf(v))) v = vec3(0.0); return clamp(v, 0.0, 24.0); }
    #if defined(USE_MB) || defined(USE_LAMP)
    vec3 vpos(vec2 uv, float d){ vec4 p = uInvP * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    #endif
    #ifdef USE_MB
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
    #ifdef USE_LAMP
    uniform vec4 uBO; uniform vec3 uBD, uUp; uniform float uBT, uFogD; uniform mat4 uCamW;   // 손전등 자리(뷰 공간) · w 세기 / 방향
    uniform vec4 uFoot[4], uHalo[4]; uniform vec3 uHaloC[4]; uniform int uFootN, uHaloN;   // 발 자리 · w 세기 / 등 자리 · w 세기
    // 공기 중 먼지에 비친 빛줄기: 시선을 따라 여섯 번. 손전등 가까이에 표본을 몰고(같은 각도 간격) 화소마다 어긋나게 해 층이 지지 않는다. 벽까지만 더하므로 벽에서 부드럽게 끝난다
    //   1인칭에서 원뿔 밖(화면의 절반 이상)은 바로 돌아간다. 각도는 tan 여섯 번 대신 한 칸씩 돌려 구한다
    float beam(vec3 r, float len){
      if (dot(uBO.xyz, uBO.xyz) < .3 && dot(r, uBD) < .86) return 0.0;
      float z = min(len, 11.0), b = dot(uBO.xyz, r), h = max(length(uBO.xyz - r * b), .55), a0 = atan(-b / h), da = (atan((z - b) / h) - a0) / 6.0, s = 0.0; if (da <= 0.0) return 0.0;
      float a = a0 + da * ign(gl_FragCoord.xy); vec2 e = vec2(cos(a), sin(a)); mat2 M = mat2(cos(da), sin(da), -sin(da), cos(da));
      vec3 o = uCamW[3].xyz, w = mat3(uCamW) * r; float p0 = dot(o, vec3(1.3, 2.1, 1.0)) + uBT * .4, p1 = dot(w, vec3(1.3, 2.1, 1.0));
      for (int i = 0; i < 6; i++) { float u = h * e.y / max(e.x, 1e-3); vec3 q = r * (b + u) - uBO.xyz; float L2 = dot(q, q), L = sqrt(L2) + 1e-4;
        s += smoothstep(.88, .985, dot(q, uBD) / L) * smoothstep(.05, .7, L) / (1.0 + 1.1 * L2) * (.8 + .2 * sin(p0 + p1 * (b + u))) * (h * h + u * u) / h; e = M * e; }
      return s * da * smoothstep(.15, .6, len);
    }
    // 등 둘레의 뿌연 무리: 시선이 등 곁을 지나는 거리 h 로 푼 식. 등 앞을 가린 것(벽 · 나무 · 사람)에는 없다
    vec3 halo(vec3 r, float z){ vec3 s = vec3(0.0);
      for (int i = 0; i < 4; i++) { if (i >= uHaloN) break; vec3 l = uHalo[i].xyz; float b = dot(l, r), h = max(length(l - r * b), .22); if (b < 0.0 || h > 3.4) continue;
        s += uHaloC[i] * (uHalo[i].w * (atan((min(z, 400.0) - b) / h) + atan(b / h)) / h * (1.0 - smoothstep(.2, 3.4, h)) * smoothstep(b - 1.6, b - .3, z) * smoothstep(0.0, 1.5, b) * exp(-uFogD * uFogD * b * b)); }
      return s; }
    // 사람 발밑: 바닥에 붙은 점만, 몸 축에 가까울수록 어둡게 (넓고 옅은 것 + 발 바로 밑)
    float foot(vec3 p){ float k = 1.0;
      for (int i = 0; i < 4; i++) { if (i >= uFootN) break; vec3 v = p - uFoot[i].xyz; float y = dot(v, uUp), d = length(v - uUp * y);
        k *= 1.0 - uFoot[i].w * (1.0 - smoothstep(.02, .34, abs(y))) * (.34 * (1.0 - smoothstep(.1, .95, d)) + .30 * (1.0 - smoothstep(.08, .36, d))); }
      return k; }
    #endif
    void main(){
      vec3 col = cln(texture2D(tDiffuse, vUv).rgb); float ao = 1.0;
      #if defined(USE_MB) || defined(USE_AO) || defined(USE_LAMP)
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
      #ifdef USE_LAMP
      vec3 lp = vpos(vUv, d); float lz = max(length(lp), 1e-3); lp /= lz; if (uFootN > 0 && d < 1.0) ao *= foot(lp * lz);
      col *= ao; ao = 1.0; if (uBO.w > 0.0) col += vec3(1.0, .93, .78) * (uBO.w * beam(lp, lz)); if (uHaloN > 0) col += halo(lp, d < 1.0 ? lz : 1e3);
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
