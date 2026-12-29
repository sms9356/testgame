// 학교 바깥 손대 보기 (moreLife.js 가 부른다): 깃대 줄 · 조회대 앰프와 마이크 · 연못 등 스위치 · 분수 밸브 · 자전거 · 마당 수도 · 자판기 · 과녁 화살 · 네트 손잡이 · 온실 문
//   · 새로 놓는 작은 물건은 정점 색 재질 하나(vcol)로 합쳐 자리마다 드로콜 하나. 새 조명은 없다
//   · 좌표는 세계 좌표 그대로 (앞쪽 = 사람이 서는 쪽을 +z 로 만들고 ry 로 돌린다)
import { MMSG } from './moreText.js?v=573';
import { mergeColored } from './moreLife.js?v=573';
import { ISLET } from './pondPlan.js?v=573';
const HP = Math.PI / 2;
export const YARD_AT = {   // 자리 [x, z, ry] — 시험(tests/moreLife.test.mjs)이 길 · 벽 · 다른 물건과 겹치지 않는지 본다
  flag: [0, 16.1, Math.PI], amp: [-2.7, 18.21, 0], psw: [6.2, -77.8, 0], fnt: [-9.35, -79.25, 0], bikes: [[55.6, -4.28, 0], [57.4, -4.28, 0]], gtap: [-12.36, -42.75, HP], arrow: [50.37, 33.24, HP], crank: [56.5, 40.31, Math.PI], ghd: [-12.72, -41.0, 0],
  vend: [[57.76, 20.8, 0], [-74.53, -36.5, HP], [-76.53, 36.5, HP]],
};

export function yardKinds({ THREE, scene, world, K, add, clear, loop, move, ensure, far, std, soft, water, P, power, street, snd, run, t4, X4 }) {
  const { box, plane, glow, mat } = K, Y = { root: scene, toWorld: (x, z) => [x, z] }, col = world.floors ? world.floors[0].col : null, root = new THREE.Group(); root.name = 'MORE_YARD'; root.userData.rbKeep = root.userData.facKeep = root.userData.dynamic = true; scene.add(root);
  const vm = () => mat('vcol', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })), vmm = () => mat('vcolM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55 }));
  const B = (x1, x2, y1, y2, z1, z2) => { const g = new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); return g; };
  // 두 점을 잇는 관 (자전거 뼈대 · 수도관)
  const T = (a, b, r, n = 8) => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...b), d = C.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + C.x) / 2, (A.y + C.y) / 2, (A.z + C.z) / 2); return g; };
  const ring = (R, r, n = 26, m = 7) => { const g = new THREE.TorusGeometry(R, r, m, n); g.rotateY(HP); return g; };   // x 축을 도는 고리 (바퀴)
  const mk = (L, m, par, shadow = true) => { const o = new THREE.Mesh(mergeColored(THREE, L), m); o.castShadow = shadow; o.receiveShadow = true; par.add(o); return o; };
  const at3 = (g, x, y, z) => { g.translate(x, y, z); return g; }, spot = ([x, z, ry], par = root, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; par.add(g); return g; };
  const front = ([x, z, ry], d, s = 0) => [x + Math.sin(ry) * d + Math.cos(ry) * s, z + Math.cos(ry) * d - Math.sin(ry) * s];
  const solid = (x1, x2, z1, z2, h) => { const c = { x1, x2, z1, z2, h }; if (col) col.push(c); return c; }, free = (at, d = .5) => clear(at[0], at[1], null, d);

  // 1) 깃대 줄: 빈 고리 두 개가 깃대를 치며 올라간다. 줄은 원래 있던 줄에 겹쳐 떤다
  { const A = YARD_AT.flag, at = [...front(A, .1), 1.25, 1.45]; if (free(at)) { const g = spot(A), R = .062;   // 앞(북쪽)에서 당긴다
      mk([[B(-.045, .045, 1.16, 1.19, R - .012, R + .012), 0x8a8e92], [B(-.012, .012, 1.13, 1.22, R - .02, R + .004), 0x8a8e92], [at3(new THREE.TorusGeometry(.030, .006, 6, 16).scale(1, 1.5, 1), 0, 1.175, R + .012), 0xd8d4c6], [at3(new THREE.TorusGeometry(.034, .006, 6, 16).scale(1, 1.6, 1), .004, 1.170, R + .020), 0xcac6b8]], vm(), g);
      const clip = new THREE.Group(), rope = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, 5.6, 5), std('rope', 0xd8d4c6, .9)); g.add(clip); rope.position.set(-.064, 4.05, -.012); g.add(rope);
      mk([[at3(new THREE.TorusGeometry(.020, .004, 6, 14), 0, 0, 0), 0xc4c8cc], [B(-.007, .007, -.055, -.018, -.006, .006), 0xb08a3a], [at3(new THREE.TorusGeometry(.020, .004, 6, 14), 0, -.42, 0), 0xc4c8cc], [B(-.007, .007, -.475, -.438, -.006, .006), 0xb08a3a]], vmm(), clip, false); clip.position.set(-.064, 2.0, .006);
      add('flag', Y, { m: null, y0: null, at: [at], sec: 3.4, snd: [['clank', .5], ['rattle', 6]], make: s => { s.g = g; }, draw: (e, s) => { const w = s.u > 0 && s.u < 1 ? 1 : 0; clip.position.y = 2.0 + e * 4.4; clip.position.x = -.064 + Math.sin(e * 90) * .010 * w; clip.rotation.y = e * 9; rope.position.x = -.064 + Math.sin(e * 120) * .006 * w; },
        live: s => { let t = 0; run(dt => { t += dt; if (t > .42) { t = 0; if (s.u > 0 && s.u < 1) snd('clank', .28); } return s.u !== (s.on ? 1 : 0); }); } }); } }

  // 2) 조회대 앰프 스위치 → 3) 마이크: 앰프에 전기가 살아 있을 때만 소리가 난다
  { const A = YARD_AT.amp, at = [...front(A, .1), 1.32, 1.2], live = s => !!s && s.on && power(); let amp = null; if (free(at, .45)) { const g = spot(A, root, 1.2); let kb = null, led = null;
      mk([[B(-.20, -.05, .055, .105, 0, .004), 0x1a1a1c], [B(.04, .20, .05, .11, 0, .003), 0x1a1a1c], [at3(new THREE.CylinderGeometry(.017, .019, .016, 18).rotateX(HP), .08, .08, .010), 0xb8bcc0], [at3(new THREE.CylinderGeometry(.017, .019, .016, 18).rotateX(HP), .155, .08, .010), 0xb8bcc0]], vm(), g, false);
      kb = mk([[B(-.018, .018, -.013, .013, -.004, .007), 0x8c2420], [B(-.018, .018, .002, .004, .007, .0075), 0xf0f0ea]], vm(), g, false); kb.position.set(-.155, .080, .006); led = new THREE.Mesh(new THREE.SphereGeometry(.0065, 10, 8), glow(0xff3a20, .95)); led.position.set(-.085, .080, .006); led.visible = false; g.add(led);
      amp = add('amp', Y, { m: null, y0: null, at: [at], sec: .12, snd: [['click'], ['click']], gate: () => power(), make: s => { s.g = g; }, draw: (e, s) => { kb.rotation.x = .16 - e * .32; led.visible = live(s); }, live: s => { snd('tubeBuzz', 1.2); let t = 0; loop(s, dt => { t += dt; led.visible = live(s); if (t > 6) { t = 0; if (live(s) && !far(s)) snd('tubeBuzz', .5); } return s.on; }); } }); }
    const mic = world.props.find(p => p.fz && p.fz.id === 'yard_mic'), F = mic && mic.fz; if (amp && F && F.onInteract) { const old = F.onInteract.bind(F); F.onInteract = (ctx, ...a) => { if (!live(amp)) { snd('click'); ctx && ctx.notify && ctx.notify(t4(MMSG.micNo)); return; } snd('beep'); snd('staticNoise', .5); return old(ctx, ...a); }; amp.mic = mic; } }

  // 4) 연못 등 스위치 (가로등 기둥에 달린 함)
  { const A = YARD_AT.psw, at = [...front(A, .15), 1.25, 1.3], W = world.POND, CD = world.campusDesign; if (W && CD && free(at)) { const g = spot(A), L = CD.lights.filter(l => l.pond);
      mk([[B(-.055, .055, 1.16, 1.36, .040, .105), 0x6c7074], [B(-.062, .062, 1.355, 1.372, .036, .118), 0x5a5e62], [B(-.030, .030, 1.215, 1.305, .105, .109), 0x2a2c30], [B(-.052, .052, 1.10, 1.112, -.044, .044), 0x4a4e52], [B(-.052, .052, 1.40, 1.412, -.044, .044), 0x4a4e52], [T([0, .05, .058], [0, 1.16, .062], .010), 0x5a5e62]], vm(), g);
      const lv = mk([[B(-.010, .010, -.006, .034, 0, .030), 0xd8d4c8]], vm(), g, false); lv.position.set(0, 1.26, .106);
      add('psw', Y, { m: null, y0: null, at: [at], sec: .12, snd: [['breaker'], ['breaker']], gate: () => street(), msg: [MMSG.psw, MMSG.pswC, MMSG.pswNo], make: s => { s.g = g; }, draw: (e, s) => { lv.rotation.x = -.5 + e * 1.9; W.sw = !s.on; L.forEach(l => { l.off = s.on || !street(); }); } }); } }

  // 5) 분수: 호숫가 밸브 → 돌섬에서 물줄기
  { const A = YARD_AT.fnt, at = [...front(A, .1), .75, 1.25]; if (world.POND && free(at)) { const g = spot(A);
      mk([[T([0, 0, -.02], [0, .62, -.02], .030, 12), 0x3f5a52], [B(-.10, .10, 0, .02, -.12, .08), 0x7a7a74], [T([0, .62, -.02], [0, .62, -.30], .024, 10), 0x3f5a52], [T([0, .62, -.30], [0, .0, -.30], .024, 10), 0x3f5a52], [at3(new THREE.SphereGeometry(.052, 14, 10), 0, .62, -.02), 0x3f5a52], [T([0, .62, .02], [0, .62, .085], .012, 8), 0xa8a49a]], vm(), g);
      const spk = [0, 1, 2, 3].map(i => { const q = new THREE.CylinderGeometry(.006, .006, .16, 6); q.rotateZ(i * Math.PI / 4); return [q, 0xa83a2c]; }), wh = mk([[new THREE.TorusGeometry(.082, .010, 8, 22), 0xa83a2c], ...spk, [new THREE.CylinderGeometry(.018, .018, .022, 10).rotateX(HP), 0x8a8e92]], vm(), g, false); wh.position.set(0, .62, .092); solid(A[0] - .11, A[0] + .11, A[1] - .34, A[1] + .10, .75);
      const N = 126, J = 9; let im = null, sp = null; const y0 = .52, Q = Array.from({ length: N }, (_, i) => ({ j: i % J, o: ((i / J) | 0) / (N / J) + (i % J) * .031, k: 1 + Math.sin(i * 7.3) * .05 }));
      add('fnt', Y, { m: null, y0: null, at: [at], sec: 1.8, snd: [['faucet', 6], ['waterDrain']], gate: () => street(), make: s => { s.g = g; im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.007, .012, .24, 5, 1, true), water(), N); im.frustumCulled = false; im.visible = false; im.name = 'MORE_fountain'; root.add(im); }, draw: (e, s) => { wh.rotation.z = -e * 9.4; },
        live: s => { if (!im || s.looping) return; let t = 0, w = 0; const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
          loop(s, dt => { t += dt; const on = s.on && street(), near = Math.hypot(P.x - ISLET.x, P.z - ISLET.z) < 48; w = Math.max(0, Math.min(1, w + dt * (on ? .7 : -.9))); im.visible = w > 0 && near; if (on && near && !sp) sp = K.flow(Y, { x: ISLET.x, y: .02, z: ISLET.z, ry: 0 }, [0, 0, 0], 'tapSplash', { rate: 26, sec: 9e3, box: [.95, .01, .95] }); if (sp && (!on || !near)) { sp.stop(); sp = null; }
            if (im.visible) { for (let i = 0; i < N; i++) { const { j, o, k } = Q[i], c = j === J - 1, vy = (c ? 5.6 : 4.3) * Math.sqrt(w) * k, vh = c ? .10 : .92, a = j * Math.PI * 2 / (J - 1), T1 = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (y0 - .02))) / 9.8, u = ((t / 1.02 + o) % 1) * T1; p.set(ISLET.x + Math.cos(a) * vh * u, y0 + vy * u - 4.9 * u * u, ISLET.z + Math.sin(a) * vh * u); v.set(Math.cos(a) * vh, vy - 9.8 * u, Math.sin(a) * vh).normalize(); q.setFromUnitVectors(up, v); im.setMatrixAt(i, X4.compose(p, q, sc)); } im.instanceMatrix.needsUpdate = true; }
            return s.on || w > 0; }); } }); } }

  // 6 · 7) 자전거 보관소: 통학용 자전거 두 대 — 벨과 페달
  { const L = YARD_AT.bikes; let n = 0; const G = bike();
    L.forEach((A, i) => { const g = spot(A); const paint = [0x2f5a86, 0x8a2f34][i]; mk(G.frame(paint), vmm(), g); mk(G.soft(), vm(), g); const fw = mk(G.wheel(), vmm(), g), rw = mk(G.wheel(), vmm(), g), cr = mk(G.crank(), vmm(), g), bl = mk(G.lever(), vmm(), g, false); fw.position.set(0, .325, -.52); rw.position.set(0, .345, .53); cr.position.set(0, .30, .12); bl.position.set(-.155, .985, -.335); solid(A[0] - .22, A[0] + .22, A[1] - .85, A[1] + .85, 1.0);
      const a = [...front(A, -.32), 1.0, 1.15], c = [...front(A, .45), .4, 1.15]; if (!free(a, .4)) return; n++;
      add('bbell', Y, { m: null, y0: null, at: [a], snd: [['ding']], make: s => { s.g = g; }, once: s => { if (s.busy) return; s.busy = true; let t = 0, k = 0; run(dt => { t += dt; bl.rotation.y = Math.max(0, Math.sin(t * 16)) * .5; if (t > .38 && !k) { k = 1; snd('ding'); } if (t < .78) return true; bl.rotation.y = 0; s.busy = false; return false; }); } });
      add('pedal', Y, { m: null, y0: null, at: [c], snd: [['rattle', 10]], make: s => { s.g = g; }, once: s => { s.w = Math.min(16, (s.w || 0) + 11); let k = 0; if (s.looping) return; loop(s, dt => { s.w *= Math.exp(-dt * .55); if (s.w < .25) s.w = 0; rw.rotation.x += s.w * dt; cr.rotation.x += Math.max(0, s.w - 6) * dt * .5; k += s.w * dt; if (k > 2.2) { k = 0; if (!far(s)) snd('pick'); } return s.w > 0; }); } }); }); }

  // 8) 온실 옆 마당 수도: 양동이에 물이 찬다
  { const A = YARD_AT.gtap, at = [...front(A, .30), .8, 1.2]; if (free(at)) { const g = spot(A), bk = [];
      mk([[B(-.07, .07, 0, .86, -.07, .07), 0x9a968c], [B(-.085, .085, .86, .885, -.085, .085), 0x8a867c], [T([0, .72, .07], [0, .72, .17], .012), 0xb0aca0], [T([0, .72, .165], [0, .655, .18], .012), 0xb0aca0], [T([0, .72, .12], [0, .775, .12], .008), 0xb0aca0], [B(-.20, .20, 0, .025, .06, .40), 0x7e7a72]], vm(), g);
      const h = mk([[B(-.040, .040, -.004, .006, -.007, .007), 0x2f5aa0], [at3(new THREE.CylinderGeometry(.010, .010, .014, 10), 0, 0, 0), 0x2f5aa0]], vm(), g, false); h.position.set(0, .779, .12);
      const bg = new THREE.CylinderGeometry(.145, .112, .25, 22, 1, true); bk.push([at3(bg, 0, .15, .215), 0x3c6ea8], [at3(new THREE.CylinderGeometry(.112, .112, .006, 22), 0, .030, .215), 0x3c6ea8], [at3(new THREE.TorusGeometry(.146, .006, 6, 26).rotateX(HP), 0, .275, .215), 0x3c6ea8], [at3(new THREE.TorusGeometry(.150, .0028, 5, 22, Math.PI).rotateX(-2.5), 0, .272, .215), 0xb8bcc0]); const bkm = mat('bucket', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })); mk(bk, bkm, g);
      const top = new THREE.Mesh(new THREE.CircleGeometry(.13, 22).rotateX(-HP), water()); top.position.set(0, .06, .215); top.visible = false; g.add(top); const st = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .005, 1, 7, 1, true), water()); st.visible = false; g.add(st); solid(A[0] - .10, A[0] + .42, A[1] - .2, A[1] + .2, .5); let lv = 0, sp = null;
      add('gtap', Y, { m: null, y0: null, at: [at], sec: .5, snd: [['faucet', 4], ['drip']], make: s => { s.g = g; }, draw: (e, s) => { h.rotation.y = e * 1.57; if (s.on && e === 1 && !s.looping) lv = Math.max(lv, .9); },
        live: s => { if (s.looping) return; let t = 0; loop(s, dt => { t += dt; lv = Math.min(1, lv + (s.on ? dt / 7 : 0)); const y = .045 + lv * .215; top.visible = lv > 0; top.scale.setScalar(.85 + lv * .17); top.position.y = y + (s.on ? Math.sin(t * 13) * .0012 : 0); st.visible = s.on; st.scale.set(1 + Math.sin(t * 31) * .10, .65 - y, 1); st.position.set(0, (.65 + y) / 2, .184); if (s.on && !sp && !far(s)) sp = K.flow(Y, { x: A[0], y: 0, z: A[1], ry: A[2] }, [0, y, .19], 'tapSplash', { rate: 14, sec: 9e3, box: [.05, .004, .05] }); if (sp && (!s.on || far(s))) { sp.stop(); sp = null; } if (s.on && t > 5) { t = 0; if (!far(s)) snd('faucet', 4); } return s.on; }); } }); } }

  // 9) 바깥 자판기: 단추를 누르면 불이 깜빡인다
  YARD_AT.vend.forEach(A => { const at = [...front(A, .45), 1.15, 1.25]; if (!free(at)) return; const g = spot(A); g.visible = false; const gl = glow(0x9fe08a, 0), pl = glow(0xffe8b8, 0, { map: soft() }); box(g, gl, .255, .335, 1.02, 1.05, .384, .3855); plane(g, pl, .5, .4, .295, 1.05, .388);
    add('vend', Y, { m: null, y0: null, at: [at], snd: [['click']], gate: null, make: s => { s.g = g; }, once: s => { if (s.busy) return; s.busy = true; let t = 0; g.visible = true; snd(s.k % 3 === 2 ? 'clank' : 'elevatorButton', .4); run(dt => { t += dt; const f = t < 1.5 && Math.sin(t * 15) > -.2 ? 1 : 0; gl.opacity = f * .95; pl.opacity = f * .22; if (t < 1.6) return true; g.visible = false; s.busy = false; return false; }); }, dead0: () => !street() }); });

  // 10) 양궁 과녁: 박힌 화살
  { const A = YARD_AT.arrow, at = [...front(A, .55), .95, 1.3]; if (free(at)) { const g = spot(A), a = new THREE.Group(); g.add(a); const V = [0, 1, 2].map(i => { const q = new THREE.PlaneGeometry(.018, .075); q.rotateX(HP); q.translate(.0115, 0, .62); q.rotateZ(i * 2.094 + HP); return [q, i ? 0xe8e4d8 : 0xd8762c]; });
      const vm2 = mat('fletch', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })); mk([[T([0, 0, -.06], [0, 0, .69], .0032, 6), 0x23262a], [new THREE.CylinderGeometry(.0005, .0040, .030, 6).rotateX(-HP).translate(0, 0, -.074), 0xb8bcc0], [T([0, 0, .69], [0, 0, .705], .0042, 6), 0xe0c040], ...V], vm2, a);
      add('arrow', Y, { m: null, y0: null, at: [at], sec: 1.3, snd: [['slide'], ['thump', 1]], make: s => { s.g = g; }, draw: e => { const p = Math.min(1, e / .45), f = Math.max(0, (e - .45) / .55); a.position.set(.075 + f * .20, 1.07 + Math.sin(p * 40) * .003 * (p < 1 ? 1 : 0) - f * f * 1.048, p * .16 + f * .10); a.rotation.set(.045 * (1 - f), f * 1.15, p * 1.4); } }); a.position.set(.075, 1.07, 0); a.rotation.x = .045; } }

  // 11) 테니스장 네트 손잡이
  { const A = YARD_AT.crank, at = [...front(A, .15), .85, 1.25]; if (free(at)) { const g = spot(A); mk([[B(-.035, .035, .74, .86, -.03, .035), 0x3a4a40], [new THREE.CylinderGeometry(.030, .030, .018, 14).rotateX(HP).translate(0, .80, .044), 0x8a8e92]], vmm(), g); const h = mk([[T([0, 0, 0], [0, 0, .035], .008), 0xa8acb0], [B(-.009, .009, -.010, .145, .030, .040), 0xa8acb0], [T([0, .135, .040], [0, .135, .115], .012, 10), 0x26282c]], vmm(), g); h.position.set(0, .80, .052);
      add('crank', Y, { m: null, y0: null, at: [at], sec: 1.7, snd: [['rattle', 12], ['rattle', 7]], make: s => { s.g = g; }, draw: e => { h.rotation.z = -.6 - e * 12.566; } }); h.rotation.z = -.6; } }

  // 12) 생물정원 온실 문: 비스듬히 열려 있던 문짝을 닫는다 (닫히면 지나갈 수 없다)
  { let leaf = null; const G = scene.getObjectByName('BIO_GARDEN'), v = new THREE.Vector3(); if (G) { G.updateMatrixWorld(true); G.traverse(o => { if (!leaf && o.isGroup && Math.abs(o.rotation.y + 1.2) < .02 && o.getWorldPosition(v).z < -41 && Math.abs(v.x + 12.75) < .3) leaf = o; }); }
    const A = YARD_AT.ghd, at = [A[0], A[1], 1.1, 1.35]; if (leaf && free(at, .45)) { const r0 = leaf.rotation.y, c = solid(-12.80, -12.63, -41.60, -40.40, 2.2); c.off = true; c.door = true; leaf.userData.dynamic = true;
      add('ghd', Y, { m: null, y0: null, at: [at], sec: 1.1, snd: [['doorHinge', .7], ['doorHinge', .7]], gate: () => !(Math.abs(P.x + 12.72) < .48 && P.z > -42 && P.z < -40), msg: [MMSG.ghd, MMSG.ghdC, MMSG.ghdNo], make: s => { s.g = leaf; }, draw: (e, s) => { leaf.rotation.y = r0 * (1 - e); c.off = !(s.on && s.u > .6); }, done: s => { if (s.on) snd('clank', .3); } }); } }

  // ── 통학용 자전거 (앞 = −z, 바퀴 26인치 · 짐받이 · 장바구니 · 두 발 받침) ──
  function bike() { const F = [0, .325, -.52], R = [0, .345, .53], BB = [0, .30, .12], ST = [0, .72, .235], HT = [0, .80, -.335], HB = [0, .60, -.385];
    return {
      frame: c => { const L = [], p = (a, b, r, k = c, n) => L.push([T(a, b, r, n), k]); p(HB, BB, .017); p([0, .70, -.36], [0, .43, .16], .014); p(BB, ST, .015); p(HB, HT, .021); for (const s of [-1, 1]) { p([.045 * s, .60, -.392], [.052 * s, F[1], F[2]], .010); p([.030 * s, .305, .16], [.060 * s, R[1], R[2]], .009); p([.022 * s, .66, .222], [.060 * s, R[1], R[2]], .007); p([.060 * s, R[1], R[2]], [.055 * s, .725, .62], .004, 0xb8bcc0); p([.075 * s, .34, .50], [.115 * s, .012, .56], .007, 0xb8bcc0); p([.050 * s, .725, .30], [.050 * s, .725, .74], .005, 0xb8bcc0); }
        p([-.115, .012, .56], [.115, .012, .56], .007, 0xb8bcc0); for (const z of [.34, .44, .54, .64, .74]) p([-.055, .725, z], [.055, .725, z], .0042, 0xb8bcc0); p([0, .66, .222], [0, .80, .25], .012, 0xb8bcc0); p(HT, [0, .955, -.31], .012, 0xb8bcc0); p([0, .955, -.31], [0, .975, -.345], .013, 0xb8bcc0);
        for (const s of [-1, 1]) { p([0, .975, -.345], [.17 * s, .995, -.335], .010, 0xb8bcc0); p([.17 * s, .995, -.335], [.265 * s, .985, -.155], .010, 0xb8bcc0); p([.19 * s, .985, -.345], [.255 * s, .965, -.215], .004, 0xb8bcc0); }
        // 흙받이: 바퀴를 감싸는 얇은 띠
        for (const [C, a0, a1] of [[F, .15, 2.5], [R, .2, 2.75]]) { const g = new THREE.TorusGeometry(.352, .020, 5, 20, a1 - a0); g.scale(1, 1, 1.25); g.rotateZ(a0); g.rotateY(HP); g.translate(...C); L.push([g, 0xa8acb0]); }
        L.push([B(.030, .042, .245, .355, .06, .56), 0x2a2c30]);   // 체인 덮개
        const bell = new THREE.SphereGeometry(.026, 14, 8, 0, 7, 0, HP); bell.translate(-.128, 1.006, -.338); L.push([bell, 0xd8dade]); const hl = new THREE.CylinderGeometry(.034, .022, .05, 14); hl.rotateX(-HP); hl.translate(0, .66, -.455); L.push([hl, 0xc8ccd0]);
        for (const y of [.62, .71, .80]) for (const [a, b] of [[[-.15, y, -.80], [.15, y, -.80]], [[-.15, y, -.52], [.15, y, -.52]], [[-.15, y, -.80], [-.15, y, -.52]], [[.15, y, -.80], [.15, y, -.52]]]) p(a, b, .0032, 0xc4c8cc, 5);   // 장바구니
        for (let i = 0; i <= 6; i++) { const x = -.15 + i * .05; p([x, .62, -.80], [x, .80, -.80], .0022, 0xc4c8cc, 4); p([x, .62, -.52], [x, .80, -.52], .0022, 0xc4c8cc, 4); p([x, .62, -.80], [x, .62, -.52], .0022, 0xc4c8cc, 4); } for (let i = 1; i < 5; i++) { const z = -.80 + i * .056; for (const x of [-.15, .15]) p([x, .62, z], [x, .80, z], .0022, 0xc4c8cc, 4); } p([0, .64, -.52], [0, .70, -.37], .008, 0x8a8e92); return L; },
      soft: () => { const L = [], sd = new THREE.SphereGeometry(1, 16, 10); sd.scale(.085, .035, .125); sd.translate(0, .825, .285); const ns = new THREE.SphereGeometry(1, 12, 8); ns.scale(.035, .026, .085); ns.translate(0, .826, .16); L.push([sd, 0x1c1c1e], [ns, 0x1c1c1e]); for (const s of [-1, 1]) L.push([T([.245 * s, .988, -.195], [.272 * s, .982, -.085], .0155, 10), 0x232326]); const rl = new THREE.CylinderGeometry(.022, .022, .012, 12); rl.rotateX(HP); rl.translate(0, .60, .905); L.push([rl, 0xa82420]); return L; },
      wheel: () => { const L = [[ring(.305, .0165, 34, 8), 0x1a1a1c], [ring(.283, .008, 34, 5), 0xb4b8bc]]; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, s = i % 2 ? 1 : -1; L.push([T([.024 * s, Math.cos(a + .35 * s) * .016, Math.sin(a + .35 * s) * .016], [0, Math.cos(a) * .278, Math.sin(a) * .278], .0012, 3), 0xc8ccd0]); } L.push([T([-.045, 0, 0], [.045, 0, 0], .014, 10), 0x9a9ea2], [T([.018, .10, .262], [.018, .125, .254], .003, 4), 0xe0a020]); return L; },
      crank: () => [[T([-.06, 0, 0], [.06, 0, 0], .014, 10), 0x9a9ea2], [B(.050, .060, -.010, .165, -.010, .010), 0xb8bcc0], [B(-.060, -.050, -.165, .010, -.010, .010), 0xb8bcc0], [B(.062, .145, .145, .170, -.035, .035), 0x232326], [B(-.145, -.062, -.170, -.145, -.035, .035), 0x232326]],
      lever: () => [[B(-.008, .052, .010, .016, -.004, .004), 0xa8acb0], [at3(new THREE.CylinderGeometry(.007, .007, .010, 8), -.010, .013, 0), 0x2a2c30]],
    }; }
}
