// 신규 엔진(WebGPU) 효과: TSL 노드 후처리(블룸 · 색보정 · 렌즈 왜곡 · 색수차 · 비네팅 · 글리치 · 번개 · 그레인) + 손전등 광선 + 입자
//   fx.js(WebGL · GLSL)와 같은 API 를 돌려준다 — 게임 코드는 엔진을 몰라도 된다.
//   WebGPU 는 점(Points) 크기를 1px 로만 그려서, 먼지 · 꽃잎 · 불꽃 · 연기는 인스턴스 스프라이트(PointsNodeMaterial + Sprite.count)로 그린다.
import { photoAt } from './camFx.js?v=581'; import { legacyKit, wantKit } from './fxKit.js?v=581';
import * as THREE from './vendor/three.module.js';
import { ENGINE } from './engine.js?v=581';
import { areaOf, blendGrade, newGrade } from './colorGrade.js?v=581';

export async function createFXWebGPU(renderer, scene, camera) {
  const W = ENGINE.W, T = ENGINE.TSL;
  const { uniform, pass, vec2, vec3, vec4, float, Fn, uv, sin, cos, fract, floor, dot, length, smoothstep, mix, clamp, max, mod, pow, abs, step, screenCoordinate,
    positionLocal, normalView, positionViewDirection, instancedBufferAttribute, mx_noise_float, luminance, select, uint, floatBitsToUint } = T;
  const { bloom } = await import('./vendor/addons/tsl/display/BloomNode.js');
  const size = new THREE.Vector2(); renderer.getSize(size);
  let mode = 'high';
  const opt = { bloom: true, grain: true, glitch: 1, flash: 1 }, GR = newGrade('out');

  // ── 후처리 파이프라인 ──
  const U = { uTime: uniform(0), uFear: uniform(0), uGlitch: uniform(0), uGrain: uniform(.016), uFlash: uniform(0), uPhoto: uniform(0), uHurt: uniform(0), uRain: uniform(0), uRes: uniform(new THREE.Vector2(1, 1)), uBloom: uniform(1), uTint: uniform(new THREE.Vector3(1, 1, 1)), uSat: uniform(1), uCon: uniform(1) };
  const final = { uniforms: U };
  // 반구광 NaN 방지 (v474): 'low' 모드는 후처리 없이 renderer.render 로 바로 그려 아래 clean() 이 없다. 그래서 NaN 의 출처인 반구광 가중치를
  //   조명 노드에서 직접 고친다 (법선 NaN 이면 다른 조명은 saturate 로 0 이 되지만 반구광 mix 만 NaN 이 남았다). 셰이더 한 줄 — 추가 패스 없음.
  if (W.HemisphereLightNode && !W.HemisphereLightNode.__nanSafe) { W.HemisphereLightNode.__nanSafe = true;
    const { normalWorld } = T;
    W.HemisphereLightNode.prototype.setup = function (builder) { const { colorNode, groundColorNode, lightDirectionNode } = this;
      const w0 = normalWorld.dot(lightDirectionNode).mul(.5).add(.5);
      const w = select(floatBitsToUint(w0).bitAnd(uint(0x7f800000)).equal(uint(0x7f800000)), float(.5), clamp(w0, 0, 1));
      builder.context.irradiance.addAssign(mix(groundColorNode, colorNode, w)); }; }
  const scenePass = pass(scene, camera), sceneTex = scenePass.getTextureNode('output');
  // 반정밀도 버퍼의 NaN · Inf 제거 (WebGL 경로 SafeShader 와 같은 일): clamp 만으로는 NaN 이 그대로 남는다 (WGSL 은 NaN 비교 · clamp 결과가 정해져 있지 않음)
  //   → 손전등 반사 등에서 생긴 NaN 픽셀 하나가 블룸 밉 단계마다 커져 천장 · 벽에 검은 사각 판(큰 것 · 작은 것 · 가는 조각)으로 번졌다
  //   세 채널 합의 지수 비트가 모두 1 이면 NaN/Inf → 검정 (비트 검사는 컴파일러가 지우지 못한다)
  const clean = c => select(floatBitsToUint(c.r.add(c.g).add(c.b)).bitAnd(uint(0x7f800000)).equal(uint(0x7f800000)), vec3(0), clamp(c, 0, 24));
  const safe = vec4(clean(sceneTex.rgb), 1);
  const bloomPass = bloom(safe, .55, .45, .82);
  const h = p => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
  const grade = Fn(() => {
    const st = uv().toVar();
    // 화면 글리치: 가로 띠가 순간적으로 밀린다
    const band = floor(st.y.mul(24).add(floor(U.uTime.mul(18)).mul(7))), r = h(vec2(band, floor(U.uTime.mul(22))));
    st.x.addAssign(step(r, U.uGlitch.mul(.55)).mul(h(vec2(band, U.uTime)).sub(.5)).mul(.08).mul(U.uGlitch));
    const c = st.sub(.5), d = length(c);
    st.addAssign(c.mul(d).mul(d).mul(U.uFear.mul(.045).add(.008)));   // 렌즈 왜곡
    const ca = U.uFear.mul(.004).add(.0003).add(U.uGlitch.mul(.012));   // 색수차
    const col = clean(vec3(sceneTex.sample(st.add(c.mul(ca))).r, sceneTex.sample(st).g, sceneTex.sample(st.sub(c.mul(ca))).b)).add(bloomPass.rgb.mul(U.uBloom)).toVar();
    const l = luminance(col);
    col.assign(mix(col, vec3(l), U.uFear.mul(.25).add(.18)));
    col.mulAssign(mix(vec3(.86, .98, 1.08), vec3(1.07, 1.0, .9), smoothstep(.02, .5, l)));
    col.assign(max(col.sub(.004), 0).mul(1.02));
    col.mulAssign(U.uTint); col.assign(mix(vec3(luminance(col)), col, U.uSat));   // 구역별 색보정 (colorGrade.js)
    col.assign(T.exp2(T.log2(max(col, vec3(1e-5))).sub(Math.log2(.18)).mul(U.uCon).add(Math.log2(.18))));
    const v = smoothstep(.85, U.uFear.mul(-.1).add(.25), d);   // 비네팅 (공포가 오르면 붉게, 좁게)
    col.mulAssign(mix(float(.35), float(1), v));
    col.assign(mix(col, col.mul(vec3(1.35, .45, .4)), v.oneMinus().mul(U.uFear.mul(.8).add(U.uHurt))));
    col.addAssign(vec3(.55, .62, .8).mul(U.uFlash).mul(v.mul(.5).add(.5)));   // 번개 섬광
    { const pf = U.uPhoto.mul(v.mul(.7).add(.3)); col.assign(col.mul(pf.mul(3.2).add(1)).add(vec3(1, .98, .94).mul(pf.mul(.015)))); }   // 사진 플래시
    const fc = screenCoordinate.xy.add(vec2(5.588, 3.27).mul(floor(mod(U.uTime.mul(24), 64))));   // IGN 그레인
    const g = fract(fract(dot(fc, vec2(.06711056, .00583715))).mul(52.9829189)).sub(.5);
    col.addAssign(g.mul(U.uGrain).mul(smoothstep(0, .5, l).oneMinus()).mul(U.uFear.mul(.6).add(1).add(U.uGlitch.mul(3))));
    col.mulAssign(float(1).sub(U.uGlitch.mul(.04).mul(step(.5, fract(screenCoordinate.y.mul(.5))))));
    return vec4(col, 1);
  });
  const pipe = new W.RenderPipeline(renderer); pipe.outputNode = grade();

  // ── 손전등 광선 (볼류메트릭 느낌의 원뿔) ──
  const coneG = new THREE.ConeGeometry(2.4, 9, 40, 1, true); coneG.translate(0, -4.5, 0); coneG.rotateX(Math.PI / 2);
  const coneU = { uI: uniform(0), uTime: uniform(0) };
  const coneM = new W.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); coneM.uniforms = coneU;
  { const vA = clamp(positionLocal.z.negate().div(9), 0, 1), edge = pow(abs(dot(normalView, positionViewDirection)), 2.5), fall = pow(vA.oneMinus().max(0), 1.7).mul(smoothstep(0, .06, vA));
    const swirl = sin(positionLocal.z.mul(1.7).add(coneU.uTime.mul(.8)).add(sin(positionLocal.x.mul(3).add(coneU.uTime.mul(.5))).mul(1.5))).mul(.25).add(.75);
    coneM.colorNode = vec3(1, .93, .78).mul(coneU.uI).mul(edge).mul(fall).mul(swirl); }
  const cone = new THREE.Mesh(coneG, coneM); cone.position.set(.12, -.08, -.15); cone.frustumCulled = false; cone.renderOrder = 5; camera.add(cone);

  // 인스턴스 스프라이트 입자 묶음
  const sprites = (n, mat) => { const s = new THREE.Sprite(mat); s.count = n; s.frustumCulled = false; scene.add(s); return s; };
  const IA = (arr, k) => { const a = new THREE.InstancedBufferAttribute(arr, k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const round = (k = 0) => smoothstep(.5, k, length(uv().sub(.5)));

  // ── 먼지 입자 (손전등 안에서만 반짝임) ──
  const DN = 700, dpos = new Float32Array(DN * 3), dseed = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { dpos[i * 3] = Math.random() * 10; dpos[i * 3 + 1] = Math.random() * 4; dpos[i * 3 + 2] = Math.random() * 10; dseed[i] = Math.random(); }
  const dU = { uCam: uniform(new THREE.Vector3()), uDir: uniform(new THREE.Vector3()), uTime: uniform(0), uI: uniform(0), uFloor: uniform(0) };
  const dustM = new W.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true }); dustM.uniforms = dU;
  { const p0 = instancedBufferAttribute(IA(dpos, 3)), sd = instancedBufferAttribute(IA(dseed, 1));
    const p1 = p0.add(vec3(sin(dU.uTime.mul(.13).add(sd.mul(40))).mul(.6), dU.uTime.mul(sd.mul(.04).add(.03)), cos(dU.uTime.mul(.11).add(sd.mul(30))).mul(.6)));
    const base = vec3(dU.uCam.x.sub(5), dU.uFloor, dU.uCam.z.sub(5)), p = base.add(mod(p1.sub(base), vec3(10, 4, 10)));
    const to = p.sub(dU.uCam), dist = length(to), inBeam = smoothstep(.86, .96, dot(to.div(max(dist, .001)), dU.uDir)).mul(smoothstep(9, 1, dist));
    dustM.positionNode = p; dustM.sizeNode = sd.mul(1.6).add(1).mul(.04);
    dustM.colorNode = vec3(1, .95, .85).mul(inBeam.mul(dU.uI).add(.04).mul(smoothstep(.8, 1.6, dist))).mul(round()); }
  const dust = sprites(DN, dustM);

  // ── 비 (게임에서 꺼 둔 효과 — 같은 API 를 위해 자리만) ──
  const rainG = { setDrawRange() {} }, rainM = { uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uA: { value: 0 } } }, rain = new THREE.Group(); rain.visible = false;

  const leafLight = c => Math.min(.9, .045 + .8 * Math.max(0, Math.min(1, c.day ?? .5)) + .1 * Math.max(0, Math.min(3, (c.lum ?? .6) - .6)));   // 해 + 가까운 등
  // ── 낙엽 (정문 근처 · 10월) — fx.js 와 같은 뜻, 모양은 타원으로 간단히 ──
  const PN = 200, ppos = new Float32Array(PN * 3), pseed = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { ppos[i * 3] = Math.random() * 44 - 22; ppos[i * 3 + 1] = Math.random() * 9; ppos[i * 3 + 2] = Math.random() * 24 + 52; pseed[i] = Math.random(); }
  const pU = { uTime: uniform(0), uA: uniform(0), uL: uniform(.3) };
  const petM = new W.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: true }); petM.uniforms = pU;
  { const p0 = instancedBufferAttribute(IA(ppos, 3)), sd = instancedBufferAttribute(IA(pseed, 1)), t = pU.uTime.mul(sd.mul(.2).add(.25));
    const x = mod(p0.x.add(sin(t.mul(2).add(sd.mul(30))).mul(1.2)).add(t.mul(.4)).add(22), 44).sub(22);
    petM.positionNode = vec3(x, mod(p0.y.sub(t.mul(1.4)), 9), p0.z.add(cos(t.mul(1.3).add(sd.mul(20))).mul(.8))); petM.sizeNode = float(.11);
    petM.colorNode = vec3(.58, .36, .06).mul(sd.mul(.6).add(.4)).mul(pU.uL); petM.opacityNode = smoothstep(.5, .4, length(uv().sub(.5).mul(vec2(1, 1.8)))).mul(pU.uA); }
  const petals = sprites(PN, petM);

  // ── 범용 입자: 먼지 폭발 · 그것의 연기 · 입김 ──
  const QN = 900, qpos = new Float32Array(QN * 3), qcol = new Float32Array(QN * 3), qa = new Float32Array(QN), qs = new Float32Array(QN);
  const qv = new Float32Array(QN * 3), ql = new Float32Array(QN), qm = new Float32Array(QN), qa0 = new Float32Array(QN), qg = new Float32Array(QN), qd = new Float32Array(QN), qgr = new Float32Array(QN);
  const qsd = new Float32Array(QN); for (let i = 0; i < QN; i++) qsd[i] = Math.random();
  const qA = { position: IA(qpos, 3), color: IA(qcol, 3), alpha: IA(qa, 1), size: IA(qs, 1) };
  const qM = new W.PointsNodeMaterial({ transparent: true, depthWrite: false, fog: false, sizeAttenuation: true });
  { const al = instancedBufferAttribute(qA.alpha), sd = instancedBufferAttribute(IA(qsd, 1)), q = uv().sub(.5).mul(4).add(sd.mul(17));
    const w = mx_noise_float(q).mul(.3).add(.5).mul(.6).add(mx_noise_float(q.mul(2.3)).mul(.15).add(.15)).add(mx_noise_float(q.mul(5.1)).mul(.05).add(.05));   // 뭉게뭉게한 가장자리
    qM.positionNode = instancedBufferAttribute(qA.position); qM.sizeNode = instancedBufferAttribute(qA.size).mul(.71).mul(step(.0001, al)); qM.rotationNode = sd.mul(6.283);
    qM.colorNode = instancedBufferAttribute(qA.color).mul(w.mul(.3).add(.85));
    qM.opacityNode = smoothstep(.5, .08, length(uv().sub(.5)).add(w.sub(.5).mul(.28))).mul(w.mul(.65).add(.55)).mul(al); }
  const qP = sprites(QN, qM); qP.renderOrder = 6;
  let qHead = 0;
  function emit(x, y, z, vx, vy, vz, life, col, a, size, grav = 0, drag = 0, grow = 0) {
    const i = qHead++ % QN; qpos.set([x, y, z], i * 3); qv.set([vx, vy, vz], i * 3); qcol.set(col, i * 3);
    ql[i] = qm[i] = life; qa0[i] = a; qs[i] = size; qg[i] = grav; qd[i] = drag; qgr[i] = grow; qa[i] = a;
  }
  const R = () => Math.random() - .5;
  function dustBurst(x, y, z, n = 60) { for (let k = 0; k < n; k++) { const c = .45 + Math.random() * .2; emit(x + R() * .5, y + R() * .3, z + R() * .5, R() * 2.4, Math.random() * 1.2 - .2, R() * 2.4, 1.5 + Math.random() * 2, [c, c * .93, c * .82], .35, .05 + Math.random() * .08, -.6, 1.6, .06); } }
  let smokeAcc = 0, breathAcc = 0;
  function ghostSmoke(p, dt, k = 1) {
    if (!p) return; smokeAcc += dt * 30 * k;
    while (smokeAcc > 1) { smokeAcc--; const c = .03 + Math.random() * .05; emit(p.x + R() * .5, p.y + Math.random() * 1.8, p.z + R() * .5, R() * .2, .25 + Math.random() * .3, R() * .2, 1.6 + Math.random(), [c, c * .8, c * .8], .5, .12 + Math.random() * .1, 0, .5, .12); }
  }
  const _bd = new THREE.Vector3();
  function breath(on, dt) {
    if (!on) return; breathAcc += dt; if (breathAcc < 3.6) return; breathAcc = 0;   // 사람 숨 간격 · 옅은 김이 턱 아래에서 앞으로 흩어진다 (겹쳐도 시야를 가리지 않게)
    camera.getWorldDirection(_bd);
    for (let k = 0; k < 8; k++) emit(camera.position.x + _bd.x * .2 + R() * .06, camera.position.y - .17 + R() * .04, camera.position.z + _bd.z * .2 + R() * .06, _bd.x * .34 + R() * .16, .02 + R() * .08, _bd.z * .34 + R() * .16, 1.1 + Math.random() * .6, [.62, .65, .7], .035, .05, -.03, 1.5, .14);
  }

  // ── 전기 불꽃 ──
  const SN = 90, spos = new Float32Array(SN * 3), svel = new Float32Array(SN * 3), slife = new Float32Array(SN);
  const sA = { position: IA(spos, 3), life: IA(slife, 1) };
  const sparkM = new W.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true });
  { const lf = instancedBufferAttribute(sA.life); sparkM.positionNode = instancedBufferAttribute(sA.position); sparkM.sizeNode = lf.mul(5).add(3).mul(.13).mul(step(.0001, lf)); sparkM.colorNode = vec3(1, .75, .35).mul(3).mul(lf).mul(round()); }
  const sparks = sprites(SN, sparkM);
  let sparkHead = 0;
  function spark(x, y, z, n = 26) { for (let k = 0; k < n; k++) { const i = sparkHead++ % SN; spos.set([x, y, z], i * 3); svel.set([(Math.random() - .5) * 3, Math.random() * 1.5 - .3, (Math.random() - .5) * 3], i * 3); slife[i] = .6 + Math.random() * .6; } }

  // 효과 키트 (v570): 신규 엔진은 GLSL 을 못 쓰므로 같은 프리셋을 위 스프라이트 입자로 흘린다 (물결 · 종이 · 빛얼룩 없음). ?nofxkit · 낮음 = 예전 그대로
  const KIT = wantKit(location.search) ? legacyKit(emit, spark) : null;
  let flashT = 0, glitchT = 0, photoT = 9;
  function setOpts(o) { Object.assign(opt, o); if (KIT) KIT.setOpts({ calm: opt.flash < 1, still: !!opt.still }); U.uBloom.value = mode === 'high' && opt.bloom ? 1 : 0; U.uGrain.value = opt.grain ? .016 : 0; }
  function lightning() { flashT = 1; }
  function photoFlash() { photoT = 0; }
  function glitch(s = .6) { glitchT = Math.max(glitchT, Math.min(.12, s) * opt.glitch); }
  function setQuality(q) { mode = q; if (KIT) KIT.setTier(q); U.uBloom.value = q === 'high' && opt.bloom ? 1 : 0; dust.visible = q !== 'low'; }
  function resize() {}
  const _dir = new THREE.Vector3();
  function render(dt, c) {
    U.uTime.value += dt; U.uFear.value = c.fear; U.uHurt.value = c.hurt || 0;
    glitchT = Math.max(0, glitchT - dt); U.uGlitch.value = Math.min(1, glitchT + (c.fear > .9 ? (c.fear - .9) * 1.5 * opt.glitch : 0));
    flashT = Math.max(0, flashT - dt * 3.2);
    U.uFlash.value = flashT > 0 ? (Math.sin(flashT * 40) > 0 ? flashT : flashT * .3) * (c.outdoors ? .9 : .25) * opt.flash : 0; U.uPhoto.value = photoAt(photoT) * opt.flash; photoT += dt;
    renderer.getSize(size); U.uRes.value.set(size.x, size.y); blendGrade(GR, opt.grade === false ? 'none' : areaOf({ outdoors: c.outdoors, floor: c.floor, x: camera.position.x, z: camera.position.z }), dt); U.uTint.value.set(GR.tint[0], GR.tint[1], GR.tint[2]); U.uSat.value = GR.sat; U.uCon.value = GR.con;
    coneU.uTime.value += dt; coneU.uI.value = c.flash * (c.outdoors ? .05 : .11); cone.visible = c.flash > .01;
    camera.getWorldDirection(_dir);
    dU.uTime.value += dt; dU.uCam.value.copy(camera.position); dU.uDir.value.copy(_dir); dU.uI.value = c.flash * .9; dU.uFloor.value = c.floorY;
    dust.visible = mode !== 'low' && !c.outdoors;
    pU.uTime.value += dt; pU.uA.value += (((c.outdoors && camera.position.z > 35 && camera.position.y < 20) ? 1 : 0) - pU.uA.value) * Math.min(1, dt * 2); pU.uL.value = leafLight(c); petals.visible = pU.uA.value > .01;
    if (KIT) KIT.update(dt, c, camera);
    let any = false;
    for (let i = 0; i < SN; i++) if (slife[i] > 0) {
      any = true; slife[i] = Math.max(0, slife[i] - dt * 1.4); svel[i * 3 + 1] -= 9.8 * dt;
      spos[i * 3] += svel[i * 3] * dt; spos[i * 3 + 1] += svel[i * 3 + 1] * dt; spos[i * 3 + 2] += svel[i * 3 + 2] * dt;
      if (spos[i * 3 + 1] < c.floorY + .02) { spos[i * 3 + 1] = c.floorY + .02; svel[i * 3 + 1] *= -.3; svel[i * 3] *= .5; svel[i * 3 + 2] *= .5; }
    }
    if (any) { sA.position.needsUpdate = true; sA.life.needsUpdate = true; }
    sparks.visible = any;
    let qAny = false;
    for (let i = 0; i < QN; i++) if (ql[i] > 0) {
      qAny = true; ql[i] -= dt; const k = Math.max(0, ql[i] / qm[i]);
      const dr = Math.exp(-qd[i] * dt); qv[i * 3] *= dr; qv[i * 3 + 1] = qv[i * 3 + 1] * dr - qg[i] * dt; qv[i * 3 + 2] *= dr;
      qpos[i * 3] += qv[i * 3] * dt; qpos[i * 3 + 1] += qv[i * 3 + 1] * dt; qpos[i * 3 + 2] += qv[i * 3 + 2] * dt;
      qa[i] = ql[i] > 0 ? qa0[i] * Math.min(1, k * 2.5) * Math.min(1, (1 - k) * 8 + .2) : 0; qs[i] += qgr[i] * dt;
    }
    if (qAny) for (const a of Object.values(qA)) a.needsUpdate = true;
    qP.visible = qAny;
    if (mode === 'low') renderer.render(scene, camera); else pipe.render();
  }
  return { kit: KIT, render, setQuality, setOpts, resize, dust: dustBurst, ghostSmoke, breath, emit, lightning, photoFlash, glitch, spark, composer: null, cone, pipeline: pipe, final, rain, rainG, rainM };
}
