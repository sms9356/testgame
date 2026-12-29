// 서린고 : 잊혀진 시간 — 인물의 몸 움직임 (걷기 · 뛰기 · 멈춤 · 돌기 · 계단 · 손)
//   GLB 의 Walk/Run 클립은 팔이 1cm 도 흔들리지 않고 디딤발이 한 걸음에 20~40cm 미끄러진다 → 서기 · 걷기 · 뛰기는 여기서 뼈를 직접 세운다.
//   나머지 클립(자는 자세 · 깨어남 · 일어서기 …)은 그대로 재생하고, 바뀔 때만 부드럽게 섞는다.
//   · 걸음은 시간이 아니라 '간 거리'로 진행한다. 디딘 발은 바닥의 한 점에 못 박히고(뒤꿈치 → 발바닥 → 앞꿈치로 구른다) 다리는 두 마디 IK 로 따라간다 → 속도가 어떻게 바뀌어도 미끄러지지 않는다
//   · 자세는 모두 '똑바로 서서 팔을 내린 자세' 기준의 회전 R 로 셈하고 끝에 한 번만 뼈 로컬 값으로 바꾼다. 뼈 길이 · 신발 · 옷 폭은 불러올 때 GLB 에서 잰다(체형이 바뀌어도 그대로 동작)
//   · 매 프레임 새 객체를 만들지 않는다. 멀면 드물게 갱신한다
// 게임이 넘기는 것 (holder.userData)
//   lookTarget(Vector3) · idlePose('hug' 'phone' 'lean' 'sit' 'touch' 'chair' 'write' 'cover' 'radio' 'none') · seatH · seatK · workPose · showProp(손전등을 손에)
//   torchOn(손전등으로 앞을 비춤) · aimPitch(시선 위아래) · crouch(0~1) · air(0~1 떠 있음) · reachAt(Vector3) + reachK(0~1) + reachHand('l'|'r') · pointAt(Vector3) + pointK
//   railAt(Vector3) + railK(손스침) · scared(0~1) · carry(승강기처럼 바닥째 움직임)
const TAU = Math.PI * 2, DEG = Math.PI / 180, GRAV = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);   // Math.hypot 은 부를 때마다 배열을 만든다
const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const ex = (k, dt) => 1 - Math.exp(-k * dt), frac = x => x - Math.floor(x);

// ───────── 1. 쿼터니언 (배열 + 자리 번호 — 객체를 만들지 않는다) ─────────
function qmul(o, i, a, j, b, k) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = ax * bw + aw * bx + ay * bz - az * by; o[i + 1] = ay * bw + aw * by + az * bx - ax * bz; o[i + 2] = az * bw + aw * bz + ax * by - ay * bx; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function qcmul(o, i, a, j, b, k) { const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];   // a⁻¹ · b
  o[i] = ax * bw + aw * bx + ay * bz - az * by; o[i + 1] = ay * bw + aw * by + az * bx - ax * bz; o[i + 2] = az * bw + aw * bz + ax * by - ay * bx; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
// 돌리기(yaw · 왼쪽 +) → 숙이기(pitch · 앞 +) → 기울이기(roll)
function qeul(o, i, yaw, pitch, roll) { const cy = Math.cos(yaw * .5), sy = Math.sin(yaw * .5), cx = Math.cos(pitch * .5), sx = Math.sin(pitch * .5), cz = Math.cos(roll * .5), sz = Math.sin(roll * .5);
  o[i] = cy * sx * cz + sy * cx * sz; o[i + 1] = sy * cx * cz - cy * sx * sz; o[i + 2] = cy * cx * sz - sy * sx * cz; o[i + 3] = cy * cx * cz + sy * sx * sz; }
const V = new Float64Array(3);
function qrot(a, j, x, y, z) { const qx = a[j], qy = a[j + 1], qz = a[j + 2], qw = a[j + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  V[0] = x + qw * tx + qy * tz - qz * ty; V[1] = y + qw * ty + qz * tx - qx * tz; V[2] = z + qw * tz + qx * ty - qy * tx; }
// 세 축(열 벡터 · 서로 수직)으로 된 회전
function qaxes(o, i, ax, ay, az, bx, by, bz, cx, cy, cz) { const t = ax + by + cz; let s;
  if (t > 0) { s = .5 / Math.sqrt(t + 1); o[i + 3] = .25 / s; o[i] = (bz - cy) * s; o[i + 1] = (cx - az) * s; o[i + 2] = (ay - bx) * s; }
  else if (ax > by && ax > cz) { s = 2 * Math.sqrt(1 + ax - by - cz); o[i + 3] = (bz - cy) / s; o[i] = .25 * s; o[i + 1] = (bx + ay) / s; o[i + 2] = (cx + az) / s; }
  else if (by > cz) { s = 2 * Math.sqrt(1 + by - ax - cz); o[i + 3] = (cx - az) / s; o[i] = (bx + ay) / s; o[i + 1] = .25 * s; o[i + 2] = (cy + bz) / s; }
  else { s = 2 * Math.sqrt(1 + cz - ax - by); o[i + 3] = (ay - bx) / s; o[i] = (cx + az) / s; o[i + 1] = (cy + bz) / s; o[i + 2] = .25 * s; } }
function qmix(o, i, a, j, b, k, t) { const d = a[j] * b[k] + a[j + 1] * b[k + 1] + a[j + 2] * b[k + 2] + a[j + 3] * b[k + 3], u = 1 - t, v = d < 0 ? -t : t;
  const x = a[j] * u + b[k] * v, y = a[j + 1] * u + b[k + 1] * v, z = a[j + 2] * u + b[k + 2] * v, w = a[j + 3] * u + b[k + 3] * v, n = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); o[i] = x * n; o[i + 1] = y * n; o[i + 2] = z * n; o[i + 3] = w * n; }

// ───────── 2. 뼈 · 인물 · 손 모양 표 ─────────
export const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], NB = 22, PEL = 0, CH = 3, NK = 4, HD = 5, ARM = 6, LEG = 14;
const FING = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// 인물마다 다른 걸음: step 보폭 배율 · wide 발 사이 · out 발끝 벌림 · arm 팔 흔들기 · sway 어깨 · hip 골반 · lean 앞숙임 · bounce 위아래 · lag 팔꿈치가 늦는 정도 · limp 저는 정도(오른발목 — 민아는 발목을 삐었다)
export const PERSONA = {
  mina: { step: .94, wide: .92, out: 5, arm: .82, sway: .85, hip: 1.1, lean: 3.4, bounce: .9, lag: .09, limp: .34, bag: 1, tempo: 1 },
  seoyeon: { step: 1, wide: .82, out: 4, arm: 1, sway: .9, hip: 1.15, lean: 2.2, bounce: 1, lag: .08, limp: 0, bag: 1, tempo: 1.06 },
  jihun: { step: 1.04, wide: 1.05, out: 9, arm: 1.12, sway: 1.15, hip: .72, lean: 1.4, bounce: 1.05, lag: .1, limp: 0, bag: 0, tempo: .96 },
  guard: { step: .88, wide: 1.4, out: 13, arm: .7, sway: 1.3, hip: .6, lean: 4.6, bounce: .85, lag: .07, limp: 0, bag: 0, tempo: .9 },
  _: { step: 1, wide: 1, out: 7, arm: 1, sway: 1, hip: .9, lean: 2, bounce: 1, lag: .09, limp: 0, bag: 0, tempo: 1 },
};
// 손 모양: [엄지 오므림(0 편 손 ~ 30 감아쥠), 엄지 모음, 검지, 중지, 약지, 새끼(손허리 마디의 굽힘 · 도), 벌림 0~1]. 힘을 뺀 손은 새끼 쪽으로 갈수록 더 굽는다
export const GRIPS = {
  rest: [12, 6, 14, 20, 25, 28, .45], walk: [13, 8, 18, 24, 29, 32, .35], fist: [27, 14, 50, 58, 62, 62, .1], torch: [27, 20, 50, 60, 64, 64, .1], phone: [13, 14, 24, 28, 32, 36, .3],
  open: [3, 0, 4, 5, 7, 10, .8], point: [26, 16, 1, 62, 70, 70, .1], hold: [18, 16, 34, 38, 40, 42, .2], pen: [24, 24, 36, 44, 58, 62, .1], cover: [4, 12, 6, 7, 8, 11, .1], flat: [5, 4, 5, 6, 8, 11, .3], rail: [15, 6, 30, 34, 37, 40, .3], type: [8, 6, 22, 24, 26, 26, .6],
};
const GK = 7;
// 이 이름의 클립은 여기서 세운다. 나머지(자기 · 깨어남 · 일어서기 · 놀람)는 GLB 그대로
export const ownsClip = n => /idle|walk|run|fright|stance|flashlight|radio|inspect/i.test(n || '');

// ───────── 3. 걸음 (순수 함수 · 시험에서 그대로 부른다) ─────────
// 속도(m/s) → 한 걸음 길이(m) · 디딤 비율 · 뛰기 섞음. L: 다리 길이, run: 뛰는 정도 0~1
export function gaitOf(v, L, run, k = 1, out = { step: 0, duty: 0 }) {
  const u = v / Math.sqrt(GRAV * L), w = Math.max(.16, L * 1.08 * Math.sqrt(Math.max(.012, u)) * k), r = v / ((2.62 + .1 * v) * Math.sqrt(.87 / L)) * (1 + (k - 1) * .5);
  out.step = lerp(w, Math.max(.3, r), run); out.duty = lerp(.655 - .085 * clamp((v - .6) / 1.7, 0, 1), clamp(.335 - .045 * (v - 2.8), .22, .36), run); return out;
}
// 디딤 동안 발의 기울기(라디안 · 앞꿈치가 내려가면 +): 뒤꿈치 닿기 → 발바닥 → 뒤꿈치 떼기 → 앞꿈치 떼기. q: 디딤 진행 0~1
export function stancePitch(q, run, back, k, up) {
  const walk = -19 * k * (1 - ss(0, .15, q)) + 54 * k * Math.pow(ss(.5, 1.02, q), 1.35), rn = -5 * (1 - ss(0, .12, q)) + 64 * Math.pow(ss(.34, 1.02, q), 1.2);
  let a = lerp(walk, rn, run); if (back > 0) a = lerp(a, 20 * k * (1 - ss(0, .3, q)) - 13 * k * ss(.7, 1, q), back); if (up) a = lerp(a, up > 0 ? 5 * (1 - ss(0, .2, q)) + 34 * ss(.55, 1, q) : 16 * (1 - ss(0, .25, q)) + 26 * ss(.6, 1, q), Math.min(1, Math.abs(up))); return a * DEG;
}
const landPitch = (run, back, k, up) => stancePitch(0, run, back, k, up);
// 흔드는 동안 발의 기울기. a0: 뗄 때, a1: 디딜 때
export function swingPitch(s, a0, a1, run) { const kick = run * 34 * DEG * Math.sin(Math.PI * clamp(s / .62, 0, 1)); return a0 * (1 - ss(.02, .66 + .1 * run, s)) + kick + a1 * ss(.56, 1, s); }
// 앞으로 가는 정도 (끝에서 땅의 속도에 가까워져 뒤꿈치가 긁히지 않는다)
const swingGo = (s, a) => { const s2 = s * s, s3 = s2 * s; return a * (s3 - 2 * s2 + s) + 3 * s2 - 2 * s3 + .06 * (s3 - s2); };
// 발목 자리: 바닥에 납작하게 디딘 자리 기준으로 앞뒤(FA[0]) · 높이(FA[1]). 뒤꿈치 · 발볼 · 발끝 가운데 닿아 있는 점은 움직이지 않는다
const FA = new Float64Array(2);
function ankleAt(S, a, bend) { const c = Math.cos(a), s = Math.sin(a); if (a >= 0) { const e = Math.max(0, a - bend), ce = Math.cos(e), se = Math.sin(e), u = S.ah - S.hj; FA[0] = S.bf + S.tl * (1 - ce) + S.hj * se + u * s - S.bf * c; FA[1] = S.tl * se + S.hj * ce + u * c + S.bf * s; } else { FA[0] = -S.hb + S.ah * s + S.hb * c; FA[1] = S.ah * c - S.hb * s; } }

export function createMotion({ THREE }) {
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), GA = { step: 0, duty: 0 };
  let ground = null; const W = { x: 0, y: 0, z: 0 };
  const stats = { ms: 0, n: 0, poses: 0, skipped: 0 };
  const T = new Float64Array(64);   // 잠깐 쓰는 쿼터니언 16개

  // ── 불러올 때 한 번: 뼈 길이 · 기준 자세 · 신발 · 몸통 폭을 잰다 ──
  function create(id, holder, pivot, model, opt = null) {
    const bone = BONES.map(n => model.getObjectByName(n)); if (bone.some(b => !b)) return null;
    shoeWeights(model); pivot.updateWorldMatrix(true, true); const inv = pivot.matrixWorld.clone().invert();
    const P = new Float64Array(NB * 4), off = new Float64Array(NB * 3), X0 = [], Q0 = []; let sc = 1;
    bone.forEach((b, i) => { _m.multiplyMatrices(inv, b.matrixWorld).decompose(_p, _q, _s); X0[i] = _p.clone(); Q0[i] = _q.clone(); if (!i) sc = _s.x; });
    const RQ = new Float64Array(4), RP = new THREE.Vector3(); _m.multiplyMatrices(inv, bone[0].parent.matrixWorld).decompose(RP, _q, _s); _q.toArray(RQ);
    // 기준 자세로 옮기는 회전: 팔은 곧게 내리고(팔꿈치는 앞으로 굽는다), 다리는 곧게, 손은 손바닥이 허벅지를 본다
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), mb = new THREE.Matrix4(), dir = (a, b) => b.clone().sub(a).normalize();
    const toCanon = (i, xAx, yAx) => { v2.copy(yAx).normalize(); v1.copy(xAx).addScaledVector(v2, -xAx.dot(v2)).normalize(); v3.crossVectors(v1, v2); mb.makeBasis(v1, v2, v3); return new THREE.Quaternion().setFromRotationMatrix(mb).invert().multiply(Q0[i]); };
    const canon = Q0.map(q => q.clone()), X = new THREE.Vector3(1, 0, 0), fin = { l: [], r: [] }, fb = new Float64Array(30 * 4);
    for (const s of [0, 1]) { const a = ARM + s * 4, g = LEG + s * 4, sd = s ? '_r' : '_l', u = dir(X0[a + 1], X0[a + 2]), f = dir(X0[a + 2], X0[a + 3]), hx = new THREE.Vector3().crossVectors(u, f); if (hx.length() < .05) hx.set(-1, 0, 0); hx.normalize().negate();
      canon[a + 1] = toCanon(a + 1, hx, u.clone().negate()); canon[a + 2] = toCanon(a + 2, hx, f.clone().negate());
      canon[g] = toCanon(g, X, dir(X0[g + 1], X0[g])); canon[g + 1] = toCanon(g + 1, X, dir(X0[g + 2], X0[g + 1]));
      const at = n => { const b = model.getObjectByName(n + sd); return b ? new THREE.Vector3().setFromMatrixPosition(_m2.multiplyMatrices(inv, b.matrixWorld)) : null; }, mi = at('middle_01'), ix = at('index_01'), pk = at('pinky_01');
      if (mi && ix && pk) { const y = dir(mi, X0[a + 3]), z = ix.sub(pk), x = new THREE.Vector3().crossVectors(y, z); canon[a + 3] = toCanon(a + 3, x, y); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) fin[s ? 'r' : 'l'].push(model.getObjectByName(FING[i] + '_0' + (j + 1) + sd) || null); }
    const sole = [soleOf(model, inv, bone, X0, 0), soleOf(model, inv, bone, X0, 1)]; for (const s of [0, 1]) for (const k of [2, 3]) canon[LEG + s * 4 + k].premultiply(new THREE.Quaternion().setFromAxisAngle(X, -sole[s].flat));   // 묶인 자세는 뒤꿈치가 1~2cm 들려 있다 → 신발 바닥을 편평하게
    canon.forEach((q, i) => { q.toArray(P, i * 4); if (i) { _p.copy(X0[i]).sub(X0[PAR[i]]).applyQuaternion(Q0[PAR[i]].clone().invert()).applyQuaternion(canon[PAR[i]]); _p.toArray(off, i * 3); } });
    // 손가락: 마디마다 기준 손 좌표(손끝 −y · 엄지 +z · 손바닥 ±x)에서의 방향(fd)과 자세(fp)
    const fbones = [...fin.l, ...fin.r], fd = new Float64Array(90); fbones.forEach((b, k) => { if (!b) return; const h = ARM + 3 + (k >= 15 ? 4 : 0); _m.multiplyMatrices(inv, b.matrixWorld).decompose(_p, _q, _s); _q.premultiply(canon[h].clone().multiply(Q0[h].clone().invert())); _q.toArray(fb, k * 4); v1.set(0, 1, 0).applyQuaternion(_q).toArray(fd, k * 3); });
    const len = (a, b) => X0[a].distanceTo(X0[b]), L1 = len(LEG, LEG + 1), L2 = len(LEG + 1, LEG + 2);
    const legL = L1 + L2 + sole[0].ah, hipY = legL, baseH = X0[0].y + legL - X0[LEG].y;
    const c = { id, per: PERSONA[id] || PERSONA._, holder, pivot, model, bone, fbones, P, off, X0, RQ, RP, sc, fb, fd, sole, L1, L2, A1: len(ARM + 1, ARM + 2), A2: len(ARM + 2, ARM + 3), hipX: Math.abs(X0[LEG].x), hipY, baseH, legL, palm: handLen(model, inv, X0),
      R: new Float64Array(NB * 4), Q: new Float64Array(NB * 4), X: new Float64Array(NB * 3), clipQ: new Float64Array((NB + 30) * 4), clipP: new THREE.Vector3(), hasClip: false,
      W: -1, eul: new Float64Array(18), grip: new Float64Array(GK * 2), gripT: new Float64Array(GK * 2), gripLast: new Float64Array(GK * 2).fill(1e9), K: new Float64Array(24),
      foot: [mkFoot(), mkFoot()], init: false, jOff: 0, jR: 0, jT: 9, jk: 0, t: (id.length * 7.3 + (id.charCodeAt(0) || 0)) % 60, seed: (id.charCodeAt(id.length - 1) || 1) * .37, phase: 0, lastPh: 0, loco: false, run: 0, back: 0, backOn: false, amp: 0, vx: 0, vz: 0, v: 0, px: 0, py: 0, pz: 0, face: 0, yawRate: 0, legYaw: 0, mvYaw: 0, baseY: 0, drop: 0, slope: 0, acc: 0, lean: 0, land: 0, landV: 0, airK: 0, look: new Float64Array(8), eye: [0, 0], stepCd: 0, stand: 0, fid: 6, side: 0, contacts: 0, lastContact: -1, torch: null, skip: 0, accDt: 0, ws: 0, far: 0, tg: new Float64Array(9), sd: new Uint8Array([1, 1, 1]) };
    for (let i = 0; i < 2; i++) { GRIPS.rest.forEach((g, k) => { c.grip[i * GK + k] = c.gripT[i * GK + k] = g; }); }
    c.girth = girthOf(model, inv, bone); c.mouth = mouthOf(model, inv, X0); c.front = frontOf(model, inv, bone, X0); c.abd = abdFor(c); c.torch = findTorch(model, inv, bone, X0, canon, Q0); c.grip0 = new Float64Array([...GRIPS.rest, ...GRIPS.rest]); if (!opt || opt.props !== false) props(c, id); torchFrame(c); dirLeg.copy(X0[LEG + 1]).sub(X0[LEG]).normalize(); skirt(c, inv); eyesOf(c); snapClip(c); return c;
  }
  const mkFoot = () => ({ sw: false, x: 0, z: 0, y: 0, yaw: 0, a: 0, bend: 0, s: 0, T: 0, x0: 0, z0: 0, y0: 0, yaw0: 0, a0: 0, b0: 0, x1: 0, z1: 0, y1: 0, yaw1: 0, a1: 0, age: 9, pre: false, q: 0, lift: 0, seen: 0, loco: false, hx: 0, hz: 0, hyaw: 0, cx: 0, cy: 0, cz: 0, cyaw: 0, hxT: 0, hzT: 0, over: 0, dn: 0, near: 0 });
  const handLen = (model, inv, X0) => { const b = model.getObjectByName('middle_01_l'); if (!b) return .09; return new THREE.Vector3().setFromMatrixPosition(_m2.multiplyMatrices(inv, b.matrixWorld)).distanceTo(X0[ARM + 3]); };
  // 묶인 자세의 정점 하나를 피벗 공간으로 (가장 무거운 뼈 기준)
  function eachVert(model, inv, re, fn) { const m = new THREE.Matrix4(), cache = new Map(), v = new THREE.Vector3(); model.traverse(o => { if (!o.isSkinnedMesh || !re.test(o.name)) return; cache.clear(); const g = o.geometry.attributes, P = g.position, SI = g.skinIndex, SW = g.skinWeight, st = P.count > 5000 ? 2 : 1;
    for (let i = 0; i < P.count; i += st) { let b = 0; for (let k = 1; k < 4; k++) if (SW.getComponent(i, k) > SW.getComponent(i, b)) b = k; const j = SI.getComponent(i, b); let M = cache.get(j); if (!M) { M = new THREE.Matrix4().multiplyMatrices(m.multiplyMatrices(inv, o.skeleton.bones[j].matrixWorld), o.skeleton.boneInverses[j]).multiply(o.bindMatrix); cache.set(j, M); } v.fromBufferAttribute(P, i).applyMatrix4(M); fn(v, o.skeleton.bones[j], o); } }); }
  // 신발의 뼈 무게 고치기: GLB 의 구두는 뒤꿈치가 정강이 뼈에 40~65% 매여 있어 발을 굴려도 뒤축이 따라오지 않고 찌그러진다 → 복사뼈 아래는 발 · 앞꿈치 뼈에만 맨다
  function shoeWeights(model) { const F = new THREE.Vector3(), B = new THREE.Vector3(), v = new THREE.Vector3(); model.traverse(o => { if (!o.isSkinnedMesh || !/shoe|loafer|boot/i.test(o.name) || o.geometry.userData.shoeFit) return; const J = o.skeleton.bones, ix = n => J.findIndex(b => b.name === n), { position: P, skinIndex: SI, skinWeight: SW } = o.geometry.attributes, S = ['l', 'r'].map(k => [ix('calf_' + k), ix('foot_' + k), ix('ball_' + k)]); if (S.some(q => q.some(i => i < 0))) return; o.geometry.userData.shoeFit = true;
    const at = (i, out) => out.setFromMatrixPosition(_m.copy(o.skeleton.boneInverses[i]).invert()), fix = S.map(q => { at(q[1], F); at(q[2], B); return [F.x, F.y, F.z, B.z]; }), calf = i => { let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === S[0][0] || SI.getComponent(i, k) === S[1][0]) w += SW.getComponent(i, k); return w; };
    let bad = 0, n = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); if (v.y < fix[0][1] - .03) { n++; if (calf(i) > .2) bad++; } } if (bad < n * .08) return;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); const s = v.x > 0 === fix[0][0] > 0 ? 0 : 1, f = fix[s], c = ss(-.012, .05, v.y - f[1]), b = (1 - c) * ss(f[3] - .022, f[3] + .016, v.z); SI.setXYZW(i, S[s][1], S[s][0], S[s][2], 0); SW.setXYZW(i, 1 - c - b, c, b, 0); } SI.needsUpdate = SW.needsUpdate = true; }); }
  // 신발 바닥: 편평하게 디디는 각(flat) · 발목 → 뒤꿈치(hb) · 발볼(bf) · 발끝까지(tl) · 발목 높이(ah) · 발볼 관절 높이(hj). 뒤꿈치와 발볼 아래의 가장 낮은 두 점으로 잰다
  function soleOf(model, inv, bone, X0, s) {
    const f = LEG + s * 4 + 2, F = bone[f], B = bone[f + 1], a = X0[f], bz = X0[f + 1].z - a.z, by = X0[f + 1].y - a.y, pts = []; let hy = 1e9, hz = -.05, ty = 1e9, tz = bz, z0 = 1e9, z1 = -1e9;
    eachVert(model, inv, /shoe|loafer|boot/i, (v, b) => { if (b !== F && b !== B) return; const z = v.z - a.z, y = v.y - a.y; pts.push(z, y); if (z > -.075 && z < -.02 && y < hy) { hy = y; hz = z; } if (z > bz - .03 && z < bz + .035 && y < ty) { ty = y; tz = z; } });
    if (hy > 1 || ty > 1) return { flat: 0, ah: Math.max(.05, a.y), hb: .05, bf: bz, tl: .055, tip: bz + .075, hj: .015 };
    const flat = clamp(Math.atan2(hy - ty, tz - hz), -.3, .35), c = Math.cos(flat), n = Math.sin(flat), ah = -Math.min(hy * c + hz * n, ty * c + tz * n); let tip = 0; for (let i = 0; i < pts.length; i += 2) { const y = pts[i + 1] * c + pts[i] * n, z = pts[i] * c - pts[i + 1] * n; if (y < -ah + .06) tip = Math.max(tip, z); if (y < -ah + .007) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
    const bf = bz * c - by * n; return { flat, ah, hj: clamp(ah + by * c + bz * n, .005, .04), hb: clamp(-z0 - .006, .03, .09), bf, tl: clamp(z1 - .008 - bf, .03, .1), tip: Math.max(tip, z1) + .012 };   // tip: 들린 신발 코까지 — 닿는 끝(tl)보다 2~3cm 길다
  }
  // 입 자리(머리 뼈 기준): 입을 가리는 손 · 무전기가 갈 곳. 치아 메시로 잰다
  function mouthOf(model, inv, X0) { let y0 = 9, y1 = -9, z = -9; eachVert(model, inv, /teeth/i, v => { y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z = Math.max(z, v.z); }); return y1 < 0 ? { y: -.045, z: .12 } : { y: (y0 + y1) / 2 - X0[HD].y, z: z - X0[HD].z }; }
  // 몸통 · 치마의 반쪽 폭(높이 4cm 마다): 내린 손이 옷을 뚫지 않게 팔을 벌릴 각을 정한다
  function girthOf(model, inv, bone) { const G = new Float64Array(40), arms = new Set(); for (const s of [0, 1]) for (let k = 0; k < 4; k++) arms.add(bone[ARM + s * 4 + k]); eachVert(model, inv, /suit|skirt|body|pants|uniform/i, (v, b) => { if (arms.has(b) || /_0\d_[lr]$/.test(b.name) || Math.abs(v.z - .0) > .13) return; const i = (v.y / .04) | 0; if (i >= 0 && i < 40) G[i] = Math.max(G[i], Math.abs(v.x)); }); return G; }
  // 가슴 뼈에서 옷 앞면까지 — 사람마다 다르다(교복 13cm · 점퍼 20cm 남짓). 손을 가슴 앞에 두는 자세는 그만큼 앞으로 낸다
  function frontOf(model, inv, bone, X0) { let z = 0; eachVert(model, inv, /suit|uniform/i, (v, b) => { if (Math.abs(v.x) < .13 && v.y > X0[CH].y - .16 && v.y < X0[CH].y + .1 && !/arm|hand|clav/.test(b.name)) z = Math.max(z, v.z - X0[CH].z); }); return z ? clamp(z - .13, 0, .12) : 0; }
  function abdFor(c) { const sx = Math.abs(c.X0[ARM + 1].x), sy = c.X0[ARM + 1].y, e = 13 * DEG; for (let a = 3; a < 24; a += .5) { const s = Math.sin(a * DEG), k = Math.cos(a * DEG); let ok = true;
      for (let d = .3; d <= 1.001 && ok; d += .1) { const l = c.A1 + (c.A2 + c.palm * .9) * d * (d < .99 ? .9 : 1), fore = l - c.A1, x = sx + s * c.A1 + s * fore * .55, y = sy - k * c.A1 - Math.cos(e) * fore, g = c.girth[clamp((y / .04) | 0, 0, 39)]; if (x - .042 < g) ok = false; } if (ok) return a * DEG; } return 24 * DEG; }
  // GLB 에 든 손전등(지훈 · 경비원): 손 좌표에서 어느 쪽을 비추나
  function findTorch(model, inv, bone, X0, canon, Q0) { const pts = [], len = []; eachVert(model, inv, /flashlight/i, (v, b, o) => { (/lens/i.test(o.name) ? len : pts).push(v.clone()); }); if (!pts.length || !len.length) return null; const mean = a => a.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(a.length), c = mean(pts), l = mean(len), h = ARM + 7, q = canon[h].clone().multiply(Q0[h].clone().invert());
    return { d: l.clone().sub(c).normalize().applyQuaternion(q), c: c.sub(X0[h]).applyQuaternion(q), l: l.sub(X0[h]).applyQuaternion(q), baked: true }; }

  // 손에 드는 물건: 손전등(민아 · 서연) · 접이식 휴대폰 · 볼펜. 기준 손 좌표(손끝 −y · 엄지 +z · 손바닥 ±x)로 자리를 정해 손 뼈에 붙인다. 빛은 내지 않는다 (재질 공유)
  let PM = null;
  function props(c, id) {
    if (id !== 'mina' && id !== 'seoyeon' && id !== 'jihun') return; const h = ARM + 7, inv = new THREE.Quaternion().fromArray(c.P, h * 4).invert(), k = 1 / c.sc;
    PM ||= { body: new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .38, metalness: .75 }), lens: new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffe7b0, emissiveIntensity: .6, roughness: .1 }), shell: new THREE.MeshStandardMaterial({ color: 0xb9bdc6, roughness: .32, metalness: .35 }), scr: new THREE.MeshBasicMaterial({ color: 0xbfe3ff, toneMapped: false }) };
    const put = (g, y, x, at) => { const Y = y.clone().normalize(), X = x.clone().addScaledVector(Y, -x.dot(Y)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).premultiply(inv); g.position.copy(at).applyQuaternion(inv).multiplyScalar(k); g.scale.setScalar(k); g.visible = false; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); c.bone[h].add(g); return g; }, v3 = (x, y, z) => new THREE.Vector3(x, y, z), mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
    if (!c.torch && id !== 'jihun') { const g = new THREE.Group(), d = v3(0, -.6, .8), at = v3(.027, -c.palm * .82, .012); g.name = 'Mina_Flashlight'; const lens = mesh(new THREE.CircleGeometry(.0165, 14).rotateX(-Math.PI / 2), PM.lens, 0, .1005, 0); g.add(mesh(new THREE.CylinderGeometry(.0125, .0125, .145, 12), PM.body, 0, 0, 0), mesh(new THREE.CylinderGeometry(.019, .0135, .032, 14), PM.body, 0, .084, 0), lens);
      put(g, d, v3(1, 0, 0), at); c.prop = g; c.torch = { d, c: at, l: at.clone().addScaledVector(d, .1), baked: false }; }
    { const g = new THREE.Group(); g.name = 'phone'; const scr = mesh(new THREE.PlaneGeometry(.036, .046), PM.scr, 0, .054, .0105); scr.name = 'minaPhone';   // 2008년 접이식: 아래 자판 · 위 화면(살짝 젖혀진다)
      const lid = new THREE.Group(); lid.position.set(0, .0, 0); lid.rotation.x = -.28; lid.add(mesh(new THREE.BoxGeometry(.047, .088, .009), PM.shell, 0, .047, .0055), scr); const pad = mesh(new THREE.PlaneGeometry(.038, .058), PM.body, 0, -.042, .0062); pad.rotation.x = 0; g.add(mesh(new THREE.BoxGeometry(.047, .088, .012), PM.shell, 0, -.046, 0), pad, lid);
      // 자판이 손바닥 쪽 바깥(+x)을 보게, 화면이 손끝 쪽 위로
      const Y = v3(0, -1, .16).normalize(), Z = v3(1, 0, 0), X = new THREE.Vector3().crossVectors(Y, Z); put(g, Y, X, v3(.026, -c.palm * 1.12, .006)); c.phone = g; c.holder.userData.phoneTip = scr; }
    { const g = mesh(new THREE.CylinderGeometry(.0042, .0042, .14, 8), PM.body, 0, 0, 0); g.name = 'pen'; const w = new THREE.Group(); w.add(g); put(w, v3(.62, -.55, .5), v3(0, 0, 1), v3(.05, -c.palm * 1.25, .045)); c.pen = w; }
  }
  // 전등 축(d) · 손바닥(+x)으로 짠 손 안쪽 틀: 바라는 전등 방향과 손바닥 방향을 주면 손끝 방향이 바로 나온다
  function torchFrame(c) { const t = c.torch; if (!t) return; const a = t.d.clone().normalize(), b = new THREE.Vector3(1, 0, 0); b.addScaledVector(a, -b.dot(a)).normalize(); const e = new THREE.Vector3().crossVectors(a, b); t.f = [-a.y, -b.y, -e.y]; t.n = [a.x, b.x, e.x]; }

  // ── 치마: GLB 는 치마를 왼쪽 · 오른쪽 허벅지 뼈에 나눠 매어 걸으면 뒷자락이 반으로 찢어진다 → 골반에 자락 뼈 10개를 둘러 달고 다시 맨다 ──
  //   자락마다 두 허벅지를 감싸는 가장 바깥 자리(지지 함수)까지 밀려나고, 나머지는 스프링으로 늘어진다 → 다리가 뚫고 나오지 않고 뒷자락이 살짝 늦게 따라온다
  const NP = 10;
  function skirt(c, inv) {
    const { model, bone, X0 } = c; let M = null; model.traverse(o => { if (!M && o.isSkinnedMesh && /suit|skirt/i.test(o.name)) M = o; }); if (!M || !M.geometry.index || !M.skeleton.bones.includes(bone[0])) return;
    const sk = M.skeleton, J = sk.bones, G = M.geometry, { position: Pz, skinIndex: SI, skinWeight: SW } = G.attributes, ix = G.index, n = Pz.count, tl = J.indexOf(bone[LEG]), tr = J.indexOf(bone[LEG + 4]), pe = J.indexOf(bone[0]), v = new THREE.Vector3(), bindOf = i => new THREE.Matrix4().copy(sk.boneInverses[i]).invert(), hipB = new THREE.Vector3().setFromMatrixPosition(bindOf(tl)), kneeB = new THREE.Vector3().setFromMatrixPosition(bindOf(J.indexOf(bone[LEG + 1]))), yH = hipB.y;
    const XYZ = new Float32Array(n * 3), key = new Map(), root = new Int32Array(n), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(Pz, i).applyMatrix4(M.bindMatrix).toArray(XYZ, i * 3); const k = Math.round(v.x * 2e3) + ',' + Math.round(v.y * 2e3) + ',' + Math.round(v.z * 2e3), q = key.get(k); if (q == null) key.set(k, i); root[i] = q ?? i; }
    for (let i = 0; i < ix.count; i += 3) { const a = find(ix.getX(i)), b = find(ix.getX(i + 1)), d = find(ix.getX(i + 2)); root[b] = a; root[find(d)] = a; }
    // 이어진 천 조각 가운데 허벅지를 덮는 높이에서 두 다리 사이를 잇는 것이 치마다 (속바지 · 양말 · 바지는 그대로)
    const part = new Map(); let hem = 9; for (let i = 0; i < n; i++) { const r = find(i), x = XYZ[i * 3], y = XYZ[i * 3 + 1]; let q = part.get(r); if (!q) part.set(r, q = { y0: 9, x0: 9, x1: -9, mid: 9 }); q.y0 = Math.min(q.y0, y); q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); if (Math.abs(x) < .015) q.mid = Math.min(q.mid, y); }
    const has = new Set(); for (const [r, q] of part) if (q.y0 < yH - .12 && q.y0 > yH - c.L1 * 1.15 && q.x0 < -.1 && q.x1 > .1 && q.mid < q.y0 + .09) { has.add(r); hem = Math.min(hem, q.y0); } if (!has.size) return; const on = i => has.has(find(i));
    const yP = yH + .03, zc = hipB.z - .012, rw = new Float64Array(NP), rh = new Float64Array(NP), cw = new Float64Array(NP), ch = new Float64Array(NP), az = (x, z) => frac(Math.atan2(x, z) / TAU) * NP;
    for (let i = 0; i < n; i++) if (on(i)) { const x = XYZ[i * 3], y = XYZ[i * 3 + 1], z = XYZ[i * 3 + 2] - zc, p = Math.round(az(x, z)) % NP, r = hyp(x, z); if (Math.abs(y - yP) < .035) { rw[p] += r; cw[p]++; } if (y < hem + .04) { rh[p] += r; ch[p]++; } }
    for (let p = 0; p < NP; p++) { rw[p] = cw[p] ? rw[p] / cw[p] : .13; rh[p] = ch[p] ? rh[p] / ch[p] : .17; }
    // 자락 뼈: 골반에 붙고, 쉬는 자세의 축은 몸 축과 같다
    const B0 = bindOf(pe), q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), k0 = new THREE.Vector3(); B0.decompose(p0, q0, k0); const qi = q0.clone().invert(), base = J.length, bones = [], P0 = new THREE.Quaternion().fromArray(c.P, 0), pi = P0.clone().invert();
    for (let p = 0; p < NP; p++) { const a = p / NP * TAU, b = new THREE.Bone(); b.name = 'skirt_' + p; const at = new THREE.Vector3(Math.sin(a) * rw[p], yP, zc + Math.cos(a) * rw[p]); b.position.copy(at).sub(p0).applyQuaternion(qi).divide(k0); b.quaternion.copy(qi); bone[0].add(b); bones.push(b); J.push(b); sk.boneInverses.push(new THREE.Matrix4().compose(at, new THREE.Quaternion(), k0).invert()); }
    sk.init(); if (sk.boneTexture) { sk.boneTexture.dispose(); sk.boneTexture = null; }
    const A = SI.array instanceof Uint8Array || SI.array instanceof Uint16Array ? SI : null; if (!A) return; const w = [0, 0, 0, 0], id = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) { if (!on(i)) continue; let leg = 0, pel = 0, rest = 0, rk = 0, rm = 0; for (let k = 0; k < 4; k++) { const j = SI.getComponent(i, k), x = SW.getComponent(i, k); if (j === tl || j === tr) leg += x; else if (j === pe) pel += x; else if (x > 0) { rest += x; if (x > rm) { rm = x; rk = j; } } } if (leg + pel < .05) continue; const x = XYZ[i * 3], y = XYZ[i * 3 + 1], z = XYZ[i * 3 + 2] - zc, f = 1 - ss(yH - .055, yH + .065, y), a = az(x, z), p = Math.floor(a) % NP, t = a - Math.floor(a), sum = (leg + pel) * f, u = f > .98 ? 0 : rest;
      id[0] = base + p; w[0] = sum * (1 - t); id[1] = base + (p + 1) % NP; w[1] = sum * t; id[2] = pe; w[2] = (leg + pel) * (1 - f); id[3] = rk; w[3] = u; const S = w[0] + w[1] + w[2] + w[3] || 1; SI.setXYZW(i, id[0], id[1], id[2], id[3]); SW.setXYZW(i, w[0] / S, w[1] / S, w[2] / S, w[3] / S); }
    SI.needsUpdate = SW.needsUpdate = true;
    // 허벅지 굵기: 몸 메시에서 (없으면 어림값)
    const d = kneeB.clone().sub(hipB).normalize(), rr = [0, 0], S1 = [.16, Math.min(.36, yH - hem)]; eachVert(model, inv, /body/i, (q, b) => { if (b !== bone[LEG]) return; const e = q.clone().sub(X0[LEG]), t = e.dot(dirLeg), r = e.addScaledVector(dirLeg, -t).length(); for (let i = 0; i < 2; i++) if (Math.abs(t - S1[i]) < .05 && r < .13) rr[i] = Math.max(rr[i], r); }); for (let i = 0; i < 2; i++) if (rr[i] < .05) rr[i] = [.088, .074][i];
    c.skirt = { bones, rw, rh, rr, S1, len: yP - hem, yP: yP - yH, zc: zc - hipB.z, hipX: hipB.x, spread: Math.atan2(d.x, -d.y), b: new Float64Array(NP), vb: new Float64Array(NP), P0, pi, off: p0.clone().sub(new THREE.Vector3(0, yH, hipB.z)), k0: k0.x, th: 0, init: false, vy: 0, py: 0, px: 0, pz: 0 };
  }
  // ── 눈: GLB 의 눈알은 머리에 붙어 있다 → 눈마다 뼈를 하나씩 달아 시선이 고개보다 먼저 간다 (눈 정점은 모두 그 눈 뼈만 따른다) ──
  const EY = .36, EP = .2;
  function eyesOf(c) {
    const { model, bone } = c; let M = null; model.traverse(o => { if (!M && o.isSkinnedMesh && /_eyes$/i.test(o.name)) M = o; }); const hd = M ? M.skeleton.bones.indexOf(bone[HD]) : -1; if (hd < 0) return;
    const sk = M.skeleton, J = sk.bones, { position: Pz, skinIndex: SI, skinWeight: SW } = M.geometry.attributes; if (!(SI.array instanceof Uint8Array || SI.array instanceof Uint16Array)) return;
    const v = new THREE.Vector3(), bx = [new THREE.Box3(), new THREE.Box3()], side = new Uint8Array(Pz.count); for (let i = 0; i < Pz.count; i++) { v.fromBufferAttribute(Pz, i).applyMatrix4(M.bindMatrix); bx[side[i] = v.x > 0 ? 0 : 1].expandByPoint(v); } if (bx[0].isEmpty() || bx[1].isEmpty()) return;
    const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), k0 = new THREE.Vector3(); new THREE.Matrix4().copy(sk.boneInverses[hd]).invert().decompose(p0, q0, k0); const qi = q0.invert(), base = J.length, bones = [];
    for (const b of bx) { const r = (b.max.x - b.min.x) / 2, at = new THREE.Vector3((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, b.max.z - r - .001), e = new THREE.Bone(); if (r < .008 || r > .03) return; e.name = 'eye_' + (bones.length ? 'r' : 'l'); e.position.copy(at).sub(p0).applyQuaternion(qi).divide(k0); e.quaternion.copy(qi); bones.push(e); e.userData.at = at; }   // 눈알 가운데 = 각막 앞에서 반지름만큼 뒤
    for (const e of bones) { bone[HD].add(e); J.push(e); sk.boneInverses.push(new THREE.Matrix4().compose(e.userData.at, new THREE.Quaternion(), k0).invert()); }
    sk.init(); if (sk.boneTexture) { sk.boneTexture.dispose(); sk.boneTexture = null; }
    for (let i = 0; i < Pz.count; i++) { SI.setXYZW(i, base + side[i], 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0); } SI.needsUpdate = SW.needsUpdate = true;
    c.eyes = { bones, qi };
  }
  function gaze(c, w) {
    const g = c.eyes; if (!g) return; const L = c.look, tm = c.t, n = Math.floor(tm / 1.7 + c.seed), r = Math.sin(n * 12.9898 + c.seed) * 43758.5453, q = Math.sin(n * 78.233) * 9631.17, still = 1 - Math.min(1, Math.abs(L[0]) * 5);   // 가만히 볼 때도 1~2초마다 시선이 조금씩 옮겨 간다
    const y = clamp(L[0] + (frac(r) - .5) * .16 * still, -EY, EY) * w * .5, p = clamp(L[1] + (frac(q) - .5) * .07 * still, -EP, EP) * w * .5, sy = Math.sin(y), cy = Math.cos(y), sp = Math.sin(p), cp = Math.cos(p);
    T[0] = g.qi.x; T[1] = g.qi.y; T[2] = g.qi.z; T[3] = g.qi.w; T[4] = cy * sp; T[5] = sy * cp; T[6] = -sy * sp; T[7] = cy * cp; qmul(T, 8, T, 0, T, 4); for (let i = 0; i < 2; i++) g.bones[i].quaternion.set(T[8], T[9], T[10], T[11]);
  }
  const dirLeg = new THREE.Vector3(), SD = new Float64Array(6), HC = [15, 32, 49, 66].map(a => Math.cos(a * DEG)), HS = [15, 32, 49, 66].map(a => Math.sin(a * DEG));
  function swing(c, dt) {
    const K = c.skirt; if (!K) return; const { P, bone } = c, H = c.holder.position;
    // 허벅지 방향을 골반 좌표로: 뼈 로컬 회전을 그대로 읽으므로 클립을 재생할 때(앉아 자기 · 일어서기)도 맞는다
    for (let i = 0; i < 2; i++) { const q = bone[LEG + i * 4].quaternion; T[0] = q.x; T[1] = q.y; T[2] = q.z; T[3] = q.w; qmul(T, 4, P, 0, T, 0); qrot(T, 4, 0, 1, 0); SD[i * 3] = V[0]; SD[i * 3 + 1] = V[1]; SD[i * 3 + 2] = V[2]; }
    const fl = Math.atan2(SD[2], -SD[1]), fr = Math.atan2(SD[5], -SD[4]), th = fl > 0 && fr > 0 ? Math.min(fl, fr) : 0, ct = Math.cos(th), st = Math.sin(th); K.th = th;
    for (let i = 0; i < 2; i++) { const y = SD[i * 3 + 1], z = SD[i * 3 + 2]; SD[i * 3 + 1] = y * ct - z * st; SD[i * 3 + 2] = z * ct + y * st; }   // 두 다리가 함께 든 만큼은 치마 전체가 같이 돈다(앉기)
    const vx = (H.x - K.px) / dt, vy = (H.y - K.py) / dt, vz = (H.z - K.pz) / dt; K.px = H.x; K.py = H.y; K.pz = H.z; const ok = K.init && hyp(vx, vz) < 9, sf = Math.sin(c.face), cf = Math.cos(c.face), wz = ok ? vx * sf + vz * cf : 0, wx = ok ? vx * cf - vz * sf : 0, bob = c.amp * Math.sin(2 * c.phase * TAU) * .03 * Math.min(1, c.v / 2), n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; if (!K.init) { K.b.fill(0); K.vb.fill(0); }
    for (let p = 0; p < NP; p++) { const a = p / NP * TAU, nx = Math.sin(a), nz = Math.cos(a), al = Math.atan2(K.rh[p] - K.rw[p], K.len), sit = ss(.55, 1.15, th), r0 = lerp(-K.spread * Math.abs(nx) * 1.1, -.75, sit); let need = lerp(-.2, -.75, sit);
      // 허벅지 바깥 선 위의 세 점을 허리 고리에서 본 각 가운데 가장 큰 것. 천은 다리와 허리 둘레를 팽팽히 잇는다 → 다리가 비껴 있는 쪽 자락은 그만큼만 밀린다 (예전에는 앞으로 든 다리 때문에 옆자락이 풍선처럼 부풀었다)
      for (let i = 0; i < 2; i++) { const dn = nx * SD[i * 3] + nz * SD[i * 3 + 2], dd = -SD[i * 3 + 1], ho = nx * (i ? -1 : 1) * K.hipX - nz * K.zc, up = Math.sqrt(Math.max(0, 1 - dn * dn)); if (ho + dn < -.35) continue; const to = nz * (i ? -1 : 1) * K.hipX + nx * K.zc, td = nz * SD[i * 3] - nx * SD[i * 3 + 2], R0 = K.rw[p] * (1 - sit);
        for (let q = 0; q < 3; q++) { const l = lerp(K.S1[0], K.S1[1], q * .5), r = lerp(K.rr[0], K.rr[1], q * .5) * (1 - .14 * sit) + .02 - .015 * sit, A = ho + l * dn, B = Math.max(0, Math.abs(to + l * td) - .08 * nz * nz); let e = A + r * up; for (let j = 0; j < 4; j++) e = Math.min(e, Math.max(R0, A * HC[j] - B * HS[j] + r) / HC[j]); need = Math.max(need, Math.atan2(e - K.rw[p], Math.max(.04, l * dd - r * dn + K.yP)) - al); } }
      const want = Math.max(r0, need) - (nx * wx + nz * wz) * .035 * (1 - .4 * c.run) + bob - clamp(vy, -2, 2) * .05 * (ok ? 1 : 0);
      for (let i = 0; i < n; i++) { K.vb[p] += (170 * (want - K.b[p]) - 15 * K.vb[p]) * h; K.b[p] += K.vb[p] * h; } if (!K.init) K.b[p] = Math.max(r0, need); if (K.b[p] < need) { K.b[p] = need; if (K.vb[p] < 0) K.vb[p] = 0; } if (K.b[p] > need + .5) K.b[p] = need + .5; }
    K.init = true;
    for (let p = 0; p < NP; p++) { const a = p / NP * TAU, sa = Math.sin(a), ca = Math.cos(a), b = K.b[p], sb = Math.sin(b * .5), bo = K.bones[p], x = sa * K.rw[p], y = K.yP, z = K.zc + ca * K.rw[p];
      // 바깥으로 b 만큼(접선 축) → 함께 든 각 th 만큼(골반 x 축)
      T[0] = -ca * sb; T[1] = 0; T[2] = sa * sb; T[3] = Math.cos(b * .5); T[4] = -Math.sin(th * .5); T[5] = T[6] = 0; T[7] = Math.cos(th * .5); qmul(T, 8, T, 4, T, 0); T[12] = K.pi.x; T[13] = K.pi.y; T[14] = K.pi.z; T[15] = K.pi.w; qmul(T, 16, T, 12, T, 8); bo.quaternion.set(T[16], T[17], T[18], T[19]);
      const y2 = y * ct + z * st, z2 = z * ct - y * st; qrot(T, 12, x - K.off.x, y2 - K.off.y, z2 - K.off.z); bo.position.set(V[0] / K.k0, V[1] / K.k0, V[2] / K.k0); }
  }

  // ── 클립 자세 떠 두기 · 되돌리기 (믹서는 값이 안 바뀐 뼈를 다시 쓰지 않는다) ──
  function snapClip(c) { for (let i = 0; i < NB; i++) c.bone[i].quaternion.toArray(c.clipQ, i * 4); for (let i = 0; i < 30; i++) c.fbones[i]?.quaternion.toArray(c.clipQ, (NB + i) * 4); c.clipP.copy(c.bone[0].position); c.hasClip = true; }
  function putClip(c) { for (let i = 0; i < NB; i++) c.bone[i].quaternion.fromArray(c.clipQ, i * 4); for (let i = 0; i < 30; i++) c.fbones[i]?.quaternion.fromArray(c.clipQ, (NB + i) * 4); c.bone[0].position.copy(c.clipP); c.gripLast.fill(1e9); }
  // 이번 프레임에 믹서가 필요한가 (여기서 다 세우는 동안은 쉰다)
  function before(c, clip) { const own = ownsClip(clip); if (c.W < 0) c.W = own ? 1 : 0; if (own && c.W >= 1) return false; if (c.W > 0 || c.mod) putClip(c); c.mod = false; return true; }

  const gAt = (c, x, z, y) => { if (!ground || c.holder.userData.carry) return c.flatY + (c.slope ? c.slope * ((x - c.wx) * Math.sin(c.mvYaw) + (z - c.wz) * Math.cos(c.mvYaw)) : 0); const g = ground(x, z, y, c.holder); return g == null || !Number.isFinite(g) || Math.abs(g - y) > .75 ? y : g; };
  // 발 디딜 자리: 앞뒤로 조금 옮겨 뒤꿈치가 윗단에 걸리거나 발끝이 다음 단에 박히지 않게
  function place(c, F, i, x, z, yaw, y) {
    const S = c.sole[i], sx = Math.sin(yaw), cz = Math.cos(yaw); let bx = x + sx * S.bf, bz = z + cz * S.bf, g = gAt(c, bx, bz, y), sh = 0;
    if (ground && !c.holder.userData.carry) { for (let k = 0; k < 5; k++) { const h = gAt(c, x + sx * (sh - S.hb - .035), z + cz * (sh - S.hb - .035), y); if (h > g + .03 && h < g + .4) { sh += .035; continue; } const t = gAt(c, x + sx * (sh + S.tip), z + cz * (sh + S.tip), y); if (t > g + .03 && t < g + .4) { if (sh > 0) break; sh -= .035; const g2 = gAt(c, bx + sx * sh, bz + cz * sh, y); if (g2 < g - .03) { sh += .035; break; } continue; } break; } if (sh) g = gAt(c, bx + sx * sh, bz + cz * sh, y); }
    F.x1 = x + sx * sh; F.z1 = z + cz * sh; F.y1 = g; F.yaw1 = yaw;
  }
  // 흔드는 발의 높이: 올라갈 때는 먼저 들고 내려갈 때는 나중에 내린다 · 가운데 볼록한 만큼(shape)은 길 위의 턱(계단 코)을 넘을 만큼 키운다
  const rise = (F, s) => F.y1 > F.y0 + .02 ? ss(-.04, .66, s) : F.y1 < F.y0 - .02 ? ss(.5, 1.02, s) : s, shape = (s, run) => Math.sin(Math.PI * Math.pow(s, lerp(.72, .84, run))) * ss(-.03, .13, s);
  // 앞으로 가는 정도: 계단을 오를 때는 무릎을 먼저 들고 나서 내딛는다(코를 차지 않는다)
  const goOf = (F, s, a) => swingGo(F.y1 > F.y0 + .04 ? s * s * (1.6 - .6 * s) * .85 + s * .15 : F.y1 < F.y0 - .04 ? s * (1.5 - .5 * s) : s, a);
  function overOf(c, F, S) { let A = 0; const n = F.y1 < F.y0 - .02 ? 5 : 6, hb = n > 5 ? S.hb : S.hb * .6; for (let k = 1; k <= n; k++) { const s = k / 7, g = goOf(F, s, .2), x = lerp(F.x0, F.x1, g), z = lerp(F.z0, F.z1, g), sx = Math.sin(F.yaw1), cz = Math.cos(F.yaw1), h = Math.max(gAt(c, x - sx * hb, z - cz * hb, c.flatY), gAt(c, x + sx * S.tip, z + cz * S.tip, c.flatY)); A = Math.max(A, (h + .012 - lerp(F.y0, F.y1, rise(F, s))) / shape(s, 0)); } return Math.min(.3, A); }
  function lift(c, i, T_) { const F = c.foot[i]; F.sw = true; F.s = 0; F.T = T_; F.x0 = F.x; F.z0 = F.z; F.y0 = F.y; F.yaw0 = F.yaw; F.a0 = F.a; F.b0 = F.bend; F.seen = -1; F.pre = false; F.loco = c.loco; F.near = 0; F.dn = c.up < -.3 && ground ? 1 : 0; }
  function plant(c, i) { const F = c.foot[i]; F.sw = false; F.x = F.x1; F.z = F.z1; F.y = F.y1; F.yaw = F.yaw1; F.age = 0; F.s = 0; F.q = 0; c.contacts++; c.lastContact = i; }
  // 서 있을 때 발 자리 (몸 기준) → 세계
  function home(c, i, face, sq = 0) { const sg = i ? -1 : 1, per = c.per, F = c.foot[i], w = c.hipX * lerp(.98, 1.2, c.K[9]) * (per.wide > 1.2 ? 1.25 : 1) + sq, lx = sg * w + F.hx, lz = (i ? -.028 : .02) + F.hz + c.X0[LEG + 2].z, s = Math.sin(face), k = Math.cos(face); W.x = c.wx + lx * k + lz * s; W.z = c.wz - lx * s + lz * k; W.y = face + sg * (per.out + 2) * DEG + F.hyaw; }

  function reset(c) {
    const h = c.holder.position; c.init = true; rootOf(c); c.px = c.wx; c.pz = c.wz; c.py = c.flatY = c.baseY = h.y; c.jOff = c.jR = c.jk = 0; c.jT = 9; c.lastFace = c.face; c.vx = c.vz = c.v = 0; c.loco = false; c.amp = c.run = 0; c.slope = 0; c.drop = 0; c.yawRate = 0;
    for (let i = 0; i < 2; i++) { const F = c.foot[i]; home(c, i, c.face); F.sw = false; F.x = W.x; F.z = W.z; F.yaw = W.y; F.y = gAt(c, F.x, F.z, h.y); F.a = F.bend = 0; F.age = 9; }
  }
  // 몸이 선 자리(세계)와 앞 방향: holder + 피벗의 치우침
  function rootOf(c) { const h = c.holder, p = c.pivot.position, y = h.rotation.y, s = Math.sin(y), k = Math.cos(y); c.wx = h.position.x + p.x * k + p.z * s; c.wz = h.position.z - p.x * s + p.z * k; c.face = y + c.pivot.rotation.y; }

  // ── 매 프레임 ──
  function update(c, dt, clip, far = 0) {
    const t0 = stats.on ? performance.now() : 0, own = ownsClip(clip), H = c.holder, U = H.userData;
    c.W = own ? Math.min(1, c.W + dt / .34) : Math.max(0, c.W - dt / .3); if (c.W <= 0) { c.init = false; c.amp = 0; seated(c); gaze(c, 0); swing(c, dt); return; }
    if (far > 1 && c.W >= 1) { c.accDt += dt; if (++c.skip < far) { stats.skipped++; return; } dt = Math.min(.12, c.accDt); } c.skip = 0; c.accDt = 0;
    c.t += dt; rootOf(c); const dy0 = H.position.y - c.py; if (!c.init || Math.abs(c.wx - c.px) + Math.abs(c.wz - c.pz) > .9 + dt * 8 || Math.abs(dy0) > .9) reset(c);
    locomotion(c, dt, U); pelvis(c, dt, U, clip); torso(c, dt, U, clip); arms(c, dt, U, clip); legs(c); write(c, dt); if (far < 4) gaze(c, c.W); swing(c, dt);
    stats.n++; if (stats.on) stats.ms += performance.now() - t0;
  }

  // 두 발을 잇는 선이 몸 아래를 지나는 높이: 받은 높이가 단마다 툭툭 바뀔 때 몸은 이 선을 따라 오르내린다
  function footLine(c) { const a = c.foot[0], b = c.foot[1], mx = Math.sin(c.mvYaw), mz = Math.cos(c.mvYaw), ax = a.sw ? a.x1 : a.x, az = a.sw ? a.z1 : a.z, bx = b.sw ? b.x1 : b.x, bz = b.sw ? b.z1 : b.z, ay = a.sw ? a.y1 : a.y, by = b.sw ? b.y1 : b.y, l = (bx - ax) * mx + (bz - az) * mz; if (Math.abs(l) < .1) return (ay + by) * .5; return ay + (by - ay) * clamp(((c.wx - ax) * mx + (c.wz - az) * mz) / l, -.4, 1.4); }

  // ── 걸음: 속도 · 위상 · 두 발 ──
  function locomotion(c, dt, U) {
    const H = c.holder, per = c.per, dx = c.wx - c.px, dz = c.wz - c.pz, raw = H.position.y - c.py, d = hyp(dx, dz), K = c.K; c.px = c.wx; c.pz = c.wz; c.py = H.position.y; let dy = raw;
    // 단마다 툭툭 오르내리는 높이(계단 바닥을 그대로 받을 때)는 다음 단까지 고르게 편다 → 몸이 덜컥거리지 않는다
    c.jT += dt; if (Math.abs(raw) > .05 && Math.abs(raw) > d * 1.3 && Math.abs(raw) < .45 && d > .002 && !U.carry && !(U.air > .5)) { c.jOff -= raw; c.jR = Math.abs(c.jOff) / clamp(c.jT, .1, .5); c.jT = 0; } if (c.jOff) { if (U.carry || U.air > .5 || Math.abs(raw) >= .45) c.jOff = 0; else c.jOff -= Math.sign(c.jOff) * Math.min(Math.abs(c.jOff), c.jR * dt); } { const y = c.py + c.jOff; dy = y - c.flatY; c.flatY = y; }
    const k = ex(14, dt), v0 = c.v; c.vx += (dx / dt - c.vx) * k; c.vz += (dz / dt - c.vz) * k; c.v = Math.min(9, hyp(c.vx, c.vz)); c.acc += (clamp((c.v - v0) / dt, -9, 9) - c.acc) * ex(7, dt);
    const yr = clamp(wrap(c.face - c.lastFace) / dt, -8, 8); c.lastFace = c.face; c.yawRate += (yr - c.yawRate) * ex(12, dt);
    // 바닥째 움직임(승강기) · 제자리 높이 바뀜: 디딘 발도 같이 옮긴다
    if (raw && (U.carry || d < .002)) for (const F of c.foot) { F.y += raw; F.y0 += raw; F.y1 += raw; }
    c.slope += ((d > .003 && !U.carry ? clamp(dy / d, -1.2, 1.2) : 0) - c.slope) * ex(d > .003 ? 6 : 4, dt); if (Math.abs(c.slope) < .01 && !dy) c.slope = 0;
    const was = c.loco, air = clamp(U.air || 0, 0, 1); c.airK += (air - c.airK) * ex(16, dt); c.loco = c.v > (was ? .07 : .14) && c.airK < .5;
    if (c.v > .05) { const mv = Math.atan2(c.vx, c.vz), rel = wrap(mv - c.face); c.mvYaw = mv; c.backOn = Math.abs(rel) > (c.backOn ? 1.75 : 1.95); const ly = clamp(c.backOn ? wrap(rel - Math.PI) : rel, -.95, .95); c.legYaw += wrap(ly - c.legYaw) * ex(9, dt); } else { c.legYaw *= 1 - ex(5, dt); if (!c.loco) c.backOn = false; }
    c.back += ((c.backOn ? 1 : 0) - c.back) * ex(10, dt); c.amp += ((c.loco ? clamp(c.v / .55, .25, 1) : 0) - c.amp) * ex(c.loco ? 9 : 6, dt);
    const crouch = K[9], hurt = per.limp * (1 - K[12]), wantRun = c.v > (c.run > .5 ? 2.15 : 2.42) && !c.backOn && crouch < .3 ? 1 : 0; c.run += (wantRun - c.run) * ex(8, dt); if (c.run < .002) c.run = 0; else if (c.run > .998) c.run = 1;
    const G = gaitOf(c.v, c.legL, c.run, per.step * (1 - crouch * .22) * (1 - K[8] * .16) * lerp(1, .72, c.back) * (1 - hurt * .1), GA); let step = G.step; const sl = Math.min(1, Math.abs(c.slope) / .35); if (sl > .2 && ground) step = lerp(step, clamp(c.v / 3.3, .29, .62), ss(.2, .8, sl));   // 계단: 한 번에 한 단, 서두르면 두 단 (걸음 수는 1초에 3.3번까지)
    const S = step * 2, duty = lerp(G.duty, .5, sl > .2 && ground ? ss(.2, .8, sl) * ss(1.7, 3, c.v / step) : 0), kS = clamp(step / .62, .35, 1.12), up = clamp(c.slope / .4, -1, 1), bk = c.back, run = c.run; c.S = S; c.duty = duty; c.kS = kS; c.up = up;
    // 출발: 몸이 가는 쪽에서 더 뒤에 있는 발부터 뗀다
    if (c.loco && !was) { const mx = Math.sin(c.mvYaw), mz = Math.cos(c.mvYaw), a = c.foot[0], b = c.foot[1]; if (!a.sw && !b.sw) { const l = (a.x * mx + a.z * mz) - (b.x * mx + b.z * mz), first = Math.abs(l) < .03 ? (c.lastContact === 0 ? 1 : 0) : l < 0 ? 0 : 1; c.phase = frac(duty - (first ? .5 : 0) - 1e-6); } else c.phase = frac((a.sw ? lerp(duty, 1, a.s) : lerp(duty, 1, b.s) - .5)); }
    c.lastPh = c.phase; if (c.loco) c.phase = frac(c.phase + d / S);
    c.stepCd = Math.max(0, c.stepCd - dt); c.stand = c.loco ? 0 : c.stand + dt;
    if (air > .5) { for (let i = 0; i < 2; i++) { const F = c.foot[i]; home(c, i, c.face); F.sw = F.pre = false; F.x = W.x; F.z = W.z; F.yaw = W.y; F.y = c.flatY; F.a = F.bend = 0; F.age = 0; } return; }   // 떠 있는 동안 발은 몸 아래에 있다가 그 자리에 내려선다
    for (let i = 0; i < 2; i++) { const F = c.foot[i], O = c.foot[1 - i], pf = frac(c.phase + i * .5), pl = frac(c.lastPh + i * .5); F.age += dt; const sg = i ? -1 : 1, limp = i ? hurt : 0, du = clamp(duty - limp * .09, .2, .8);
      if (!F.sw) {
        const far = hyp(F.x - c.wx, F.z - c.wz);
        if (c.loco) { if (F.pre && pf < du) F.pre = false; const crossed = pf >= du && (pl < du || pl > pf); if ((crossed && !F.pre) || (pf >= du && !F.pre && F.age > .3 && pf < 1 - (1 - du) * .45) || far > c.legL * (run > .5 ? 1.05 : .86)) lift(c, i, 0); }
        else if (c.airK < .3 && !O.sw && O.age > .07 && F.age > .1 && c.stepCd <= 0) {   // 서 있다가: 발 자리가 몸에서 어긋나면 한 발씩 옮긴다 (제자리 돌기 · 멈춘 뒤 발 모으기)
          home(c, i, c.face + clamp(c.yawRate * .16, -.5, .5)); const e = hyp(F.x - W.x, F.z - W.z), ey = Math.abs(wrap(F.yaw - W.y)), calm = c.stand > .5, m = e / (calm ? .055 : .1) + ey / (calm ? .3 : .42); home(c, 1 - i, c.face + clamp(c.yawRate * .16, -.5, .5)); const mo = hyp(O.x - W.x, O.z - W.z) / (calm ? .055 : .1) + Math.abs(wrap(O.yaw - W.y)) / (calm ? .3 : .42);
          if (m > 1 && (m >= mo || O.age < F.age)) { lift(c, i, clamp(.44 - Math.abs(c.yawRate) * .055, .24, .44) / per.tempo); } }
      }
      if (F.sw) {
        const ph = pf >= du ? (pf - du) / (1 - du) : 1, s0 = F.s;
        if (c.loco && F.loco) F.s = Math.max(F.s + dt * .55, Math.min(ph, F.s + dt * 6)); else F.s += dt / (F.loco || !F.T ? .34 : F.T);
        const s = Math.min(1, F.s), rem = c.loco ? Math.max(0, 1 - s) * (1 - du) * S : 0, tr = c.loco ? rem / Math.max(.2, c.v) : (F.T || .34) * (1 - s), fy = c.face + clamp(c.yawRate * tr * .9, -.7, .7);
        // 내려서는 발은 몸 가까이에 놓는다 (멀리 뻗으면 앞다리가 닿으려고 골반이 주저앉는다)
        const aim = () => { if (!c.loco) { home(c, i, fy); return; } const front = du * S * lerp(lerp(.405, .375, run), F.dn ? .2 : .5, Math.max(sl, bk * .4, F.dn)), mx = Math.sin(c.mvYaw), mz = Math.cos(c.mvYaw), hd = fy + c.legYaw, wd = sg * lerp(c.hipX * .64 * per.wide, c.hipX * .34, run) * (1 + crouch * .5), ox = c.X0[LEG + 2].z; W.x = c.wx + mx * (rem + front) + Math.cos(hd) * wd + Math.sin(c.face) * ox; W.z = c.wz + mz * (rem + front) - Math.sin(hd) * wd + Math.cos(c.face) * ox; W.y = hd + sg * per.out * DEG * lerp(1, .5, run); }; aim();
        const q = F.seen < 0 ? 0 : F.seen < 1 && s > .42 ? 1 : F.seen < 2 && s > .8 ? 2 : -1, moved = hyp(W.x - F.hxT, W.z - F.hzT);
        if (q >= 0 || !ground || moved > .06) { if (!(s > .93 && s0 > .5 && moved < .1)) { const ox1 = F.x1, oz1 = F.z1, oy1 = F.y1; place(c, F, i, W.x, W.z, W.y, c.flatY + (c.loco ? c.slope * (rem + du * S * .4) : 0)); if (ground && c.loco && !F.dn && s < .5 && F.y1 < F.y0 - .06) { F.dn = 1; aim(); place(c, F, i, W.x, W.z, W.y, c.flatY); }
          // 계단에 막 오를 때 첫 발은 한 단만: 두 발이 같은 바닥에 있는데 두 단 위를 밟으려 하면 뒤로 당긴다
          if (ground && c.loco && s < .5 && c.v < 1.7 && F.y1 > F.y0 + .22 && O.y < F.y0 + .04) { const wx = W.x, wz = W.z, bx = F.x1, bz = F.z1, by = F.y1, mx = Math.sin(c.mvYaw), mz = Math.cos(c.mvYaw); let ok = false; for (let k = 1; k < 9 && !ok; k++) { place(c, F, i, wx - mx * k * .05, wz - mz * k * .05, W.y, c.flatY); if (F.y1 < F.y0 + .22) { ok = F.y1 > F.y0 + .04; break; } } if (!ok) { F.x1 = bx; F.z1 = bz; F.y1 = by; } F.near = ok ? 1 : 0; }
          // 내려갈 때 첫 발도 한 단만: 두 단 아래를 밟으려 하면 몸이 주저앉는다
          else if (ground && c.loco && s < .5 && c.v < 1.7 && F.y1 < F.y0 - .22 && O.y > F.y0 - .04) { const wx = W.x, wz = W.z, bx = F.x1, bz = F.z1, by = F.y1, mx = Math.sin(c.mvYaw), mz = Math.cos(c.mvYaw); let ok = false; for (let k = 1; k < 9 && !ok; k++) { place(c, F, i, wx - mx * k * .05, wz - mz * k * .05, W.y, c.flatY); if (F.y1 > F.y0 - .22) { ok = F.y1 < F.y0 - .04; break; } } if (!ok) { F.x1 = bx; F.z1 = bz; F.y1 = by; } F.near = ok ? 1 : 0; }
          else if (F.near && s >= .4 && F.seen >= 0) { F.x1 = ox1; F.z1 = oz1; F.y1 = oy1; }
          else if (ground && s > .45 && F.seen >= 0 && Math.abs(F.y1 - oy1) > .04) { F.x1 = ox1; F.z1 = oz1; F.y1 = oy1; }   // 이미 정한 단은 도중에 바꾸지 않는다
          F.hxT = W.x; F.hzT = W.z; F.over = ground && (Math.abs(c.slope) > .04 || Math.abs(F.y1 - F.y0) > .02) ? Math.max(F.seen < 0 ? 0 : F.over, overOf(c, F, c.sole[i])) : 0; } if (q >= 0) F.seen = q; }
        F.a1 = c.loco ? landPitch(run, bk, kS * (1 - limp * .5), up * sl) : -3 * DEG;
        if (F.s >= 1) plant(c, i);
      }
      // 발의 기울기
      if (F.sw) { const s = F.s; F.a = swingPitch(s, F.a0, F.a1, run * (F.loco ? 1 : 0)) + (F.loco ? 0 : 13 * DEG * Math.sin(Math.PI * clamp(s / .8, 0, 1))); F.bend = F.b0 * (1 - ss(0, .3, s)); }
      else { let a = 0; if (c.loco && !F.pre) { const q = clamp(pf / du, 0, 1); F.q = pf < du ? q : F.age < .2 ? 0 : 1; a = stancePitch(F.q, run, bk, kS * (1 - limp * .55), up * sl); } const kk = ex(c.loco ? 34 : 9, dt); F.a = c.loco ? lerp(F.a, a, F.age < .02 ? 1 : kk) : F.a * (1 - kk); F.bend = clamp(F.a, 0, .72); if (pf >= du && F.age < .3 && c.loco) F.pre = F.pre || (F.age < .05); }
    }
  }

  // ── 골반: 높이(다리가 닿는 만큼만) · 좌우 옮김 · 돌림 · 처짐 ──
  const E = (c, i, yaw, pitch, roll) => { c.eul[i * 3] = yaw; c.eul[i * 3 + 1] = pitch; c.eul[i * 3 + 2] = roll; };
  function pelvis(c, dt, U, clip) {
    const K = c.K, per = c.per, ph = c.phase * TAU, run = c.run, A = c.amp, du = c.duty || .6, kS = c.kS || 1, X = c.X, R = c.R, tm = c.t, still = 1 - A;
    const to = (i, w, r) => { K[i] += (w - K[i]) * ex(r, dt); if (K[i] < .0015 && w === 0) K[i] = 0; return K[i]; };
    const ip = U.workPose ? '' : U.idlePose || '', free = still * (1 - (U.workPose ? 1 : 0)); c.ip = ip;
    to(0, ip === 'hug' ? free : 0, 5); to(1, ip === 'phone' ? free : 0, 5); to(2, ip === 'lean' ? free : 0, 3.5); to(3, ip === 'sit' ? free : 0, 3.2); to(4, U.reachAt ? clamp(U.reachK ?? 1, 0, 1) * canReach(c, U.reachAt) * aimAt(c, dt, 0, U.reachAt, K[4], U.reachHand === 'l' ? 0 : U.reachHand === 'r' ? 1 : K[7] > .5 ? 0 : 1) : ip === 'touch' ? free * aimAt(c, dt, 0, null, K[4], K[7] > .5 ? 0 : 1) : 0, 7); to(5, ip === 'chair' ? clamp(U.seatK ?? 1, 0, 1) : 0, 9); to(6, U.workPose ? 1 : 0, 3.2);
    to(7, (U.showProp || c.torch?.baked) && !U.workPose ? 1 : 0, 6); to(8, clamp(U.scared || 0, 0, 1) || (/fright|scare/i.test(clip) ? 1 : 0), 4); { const o = U.reachAt ? overReach(c) : 0; c.far += (o - c.far) * ex(8, dt); if (c.far < .001 && !o) c.far = 0; to(9, clamp(Math.max(U.crouch || 0, (c.far - .1) * 3 * K[4]), 0, 1), U.crouch ? 18 : 9); } to(10, U.pointAt ? clamp(U.pointK ?? 1, 0, 1) * (1 - run) * aimAt(c, dt, 1, U.pointAt, K[10], -1) : 0, 6); to(11, U.railAt ? clamp(U.railK ?? 1, 0, 1) * aimAt(c, dt, 2, U.railAt, K[11], -1) : 0, 6); to(12, run > .5 ? 1 : 0, 2); to(13, ip === 'cover' ? 1 : 0, 6); to(14, ip === 'write' ? 1 : 0, 5); to(15, ip === 'radio' || /radio/i.test(clip) ? 1 : 0, 6); to(16, /inspect/i.test(clip) ? 1 : 0, 4); to(17, U.torchOn && K[7] > .5 ? 1 : 0, 6);
    const chair = Math.max(K[5], K[6]), squat = K[3], hurt = per.limp * (1 - K[12]);
    // 디딘 뒤 눌림(착지) 스프링
    if (U.landing) { c.landV -= U.landing; U.landing = 0; } { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { c.landV += (-190 * c.land - 21 * c.landV) * h; c.land += c.landV * h; } c.land = clamp(c.land, -.2, .02); }
    const half = c.S ? c.S / 4 : .2, arc = c.legL * (1 - Math.sqrt(Math.max(.2, 1 - (half / c.legL) ** 2))), aw = Math.min(.021, arc * .29) * per.bounce, ar = .036 * per.bounce;
    const osc = -lerp(aw * Math.cos(2 * (ph - (du - .5) * .5 * TAU)), ar * Math.cos(2 * (ph - du * .5 * TAU)), run), mean = -lerp(aw + .006, .022 + .003 * c.v, run);
    { const a = c.foot[0], b = c.foot[1], on = ground && c.loco && run < .5 && (c.jT < .9 || (Math.abs(c.slope) < .05 && a.sw !== b.sw && Math.abs((a.sw ? a.y1 : a.y) - (b.sw ? b.y1 : b.y)) > .08)); c.jk += ((on ? 1 : 0) - c.jk) * ex(on ? 9 : 5, dt); if (c.jk < .002) c.jk = 0; }
    c.baseY += (lerp(c.flatY, c.jk ? footLine(c) : 0, c.jk) + (c.loco ? c.slope * c.v / 13 + (c.up < 0 && ground ? -.035 * c.up : 0) : 0) - c.baseY) * ex(c.loco ? 13 : 18, dt); if (U.air > .5 || U.carry || Math.abs(c.flatY - c.baseY) > .5) c.baseY = c.flatY;
    // 짝다리: 몇 초마다 체중을 다른 발로 옮긴다
    const wsT = Math.sin(tm * .29 + c.seed) + .3 * Math.sin(tm * .71 + c.seed * 2), rest = still * (1 - chair) * (1 - squat) * (1 - K[9]); c.ws += ((wsT > 0 ? 1 : -1) * Math.min(1, Math.abs(wsT) * 1.8) - c.ws) * ex(1.6, dt); const ws = c.ws * rest * (1 - K[8] * .6), br = Math.sin(tm * (1.55 + K[8] * 1.5) + c.seed);
    let y = -.003 + (mean + osc) * A - K[9] * c.legL * .36 * (1 - run) - K[8] * .035 + c.land - .006 * Math.abs(ws) + br * .0012 * still - hurt * A * .012 * (1 + Math.cos(ph - .5 * TAU - .16 * TAU));
    let x = (lerp(.02, .007, run) * Math.sin(ph - .06 * TAU) * A * (.8 + .2 * per.wide) + ws * .026) , z = -K[9] * .05 - K[2] * .05;
    if (chair > 0) { const sh = (K[5] > K[6] && Number.isFinite(U.seatH) ? U.seatH : .46) + .085; y = lerp(y, sh - c.hipY, chair); z = lerp(z, -.03, chair); } if (squat > 0) { y = lerp(y, .27 - c.hipY, squat); z = lerp(z, -.13, squat); }
    // 멈춘 발 사이로 몸 중심을 (한쪽으로 쏠려 서지 않게)
    c.lean += (clamp(c.acc * .012, -.09, .08) * (1 - .4 * run) - c.lean) * ex(8, dt);
    const yaw = -(lerp(5.4 * kS, 5, run) * per.hip * DEG) * Math.cos(ph) * A * (1 - 2 * c.back) + c.legYaw * .72 * Math.min(1, A * 1.4) + stanceYaw(c) * still * .45 * (1 - chair), roll = lerp(4.3 * kS, 5.2, run) * per.hip * DEG * Math.sin(ph + .1 * TAU) * A + ws * 2.6 * DEG * per.hip + hurt * A * 2 * DEG * Math.sin(ph + .1 * TAU);
    let pit = (lerp(2, 7, run) * A + K[9] * 10 + K[8] * 5 + K[2] * -5 + K[16] * 16) * DEG + c.lean * .6; pit = lerp(pit, K[6] > K[5] ? 4 * DEG : -5 * DEG, chair); pit = lerp(pit, 14 * DEG, squat);
    E(c, 0, yaw, pit, roll); qeul(R, 0, yaw, pit, roll);
    const f = c.face, sf = Math.sin(f), cf = Math.cos(f), rel = c.baseY - c.py; X[0] = x; X[1] = c.baseH + y + rel; X[2] = c.X0[0].z + z;
    // 발목 자리(몸 좌표) → 디딘 다리가 닿는 높이까지만 골반을 올린다
    let need = 0; const Lm = c.L1 + c.L2;
    for (let i = 0; i < 2; i++) { const F = c.foot[i], S = c.sole[i], h = LEG + i * 4; ankleAt(S, F.a, F.bend); let fx = F.x, fz = F.z, fy = F.y, yw = F.yaw;
      if (F.sw) { const s = F.s, g = goOf(F, s, F.loco ? lerp(.2, .7, run) : .05); fx = lerp(F.x0, F.x1, g); fz = lerp(F.z0, F.z1, g); yw = F.yaw0 + wrap(F.yaw1 - F.yaw0) * ss(.1, .9, s); const cl = F.loco ? lerp(.032 + K[9] * .02, .075 + .035 * clamp(c.v - 2.6, 0, 3), run) : .024; fy = lerp(F.y0, F.y1, rise(F, s)) + Math.max(cl, F.over) * shape(s, F.loco ? run : 0); F.x = fx; F.z = fz; F.y = fy; F.yaw = yw; }
      const dx = fx - c.wx, dz = fz - c.wz; let ax = dx * cf - dz * sf, az = dx * sf + dz * cf; const y2 = yw - f; F.cyaw = y2; ax += Math.sin(y2) * FA[0]; az += Math.cos(y2) * FA[0]; let ay = fy - c.py + FA[1];
      if (c.airK > .01) { const tx = (i ? -1 : 1) * c.hipX * .95, tz = (i ? -.1 : .06) + c.X0[LEG + 2].z, k = c.airK; ax = lerp(ax, tx, k); az = lerp(az, tz, k); ay = lerp(ay, S.ah + (i ? .09 : .05), k); F.a = lerp(F.a, 24 * DEG, k * .5); }
      if (chair > .01) { const tx = (i ? -1 : 1) * (c.hipX * .9 + .01), tz = X[2] + c.L1 * .93 + (i ? -.03 : .03), k = ss(0, 1, chair); ax = lerp(ax, tx, k); az = lerp(az, tz, k); ay = lerp(ay, S.ah, k); F.a *= 1 - k; F.cyaw = lerp(F.cyaw, (i ? -1 : 1) * 5 * DEG, k); }
      if (squat > .01) { const k = squat, tz = (i ? -.03 : .05), a = (i ? 34 : 12) * DEG; ax = lerp(ax, (i ? -1 : 1) * (c.hipX + .025), k); az = lerp(az, tz, k); F.a = lerp(F.a, a, k); F.bend = lerp(F.bend, a, k); ankleAt(S, F.a, F.bend); ay = lerp(ay, FA[1], k); }
      F.cx = ax; F.cy = ay; F.cz = az;
      qrot(R, 0, c.off[h * 3], c.off[h * 3 + 1], c.off[h * 3 + 2]); const hx = X[0] + V[0], hy = X[1] + V[1], hz = X[2] + V[2], w = F.sw ? ss(.72, 1, F.s) : 1;
      // 디딜 때는 무릎이 살짝 굽어 있고(걷기 12° · 뛰기 26°) 밀고 나갈 때만 다 펴진다
      const mx = Lm * (F.loco || c.loco ? lerp(lerp(.9945, .981, run), .9985, F.sw ? 0 : ss(.3, .85, F.q)) : .9985);
      if (c.airK < .5 && w > 0) { const dh = Math.min(mx * .97, hyp(ax - hx, az - hz)), n = hy - (ay + Math.sqrt(mx * mx - dh * dh)); if (n > 0) need = Math.max(need, n * w); }
      // 내려디딜 때: 발이 닿을 때의 몸 자리에서 모자랄 만큼을 흔드는 동안 미리 조금씩 내려간다 (닿는 순간 툭 꺼지지 않는다)
      if (F.sw && F.loco && F.y1 < F.y0 - .06 && c.airK < .5) { const rem = (1 - F.s) * (1 - c.duty) * c.S / Math.max(.3, c.v), qx = F.x1 - c.vx * rem - c.wx, qz = F.z1 - c.vz * rem - c.wz, tx = qx * cf - qz * sf + Math.sin(y2) * FA[0], tz = qx * sf + qz * cf + Math.cos(y2) * FA[0], ty = F.y1 - c.py + FA[1], dh = Math.min(mx * .97, hyp(tx - hx, tz - hz)), n = hy + Math.min(0, c.slope) * c.v * rem - (ty + Math.sqrt(mx * mx - dh * dh)); if (n > 0) need = Math.max(need, n * ss(.12, 1.03, F.s)); } }
    c.drop = need > c.drop ? need : c.drop + (need - c.drop) * ex(c.jk > .3 ? 7 : 12, dt); X[1] -= Math.max(need, c.drop);
    // 흔드는 다리는 끝까지 펴지지 않는다: 닿기 직전 무릎이 '딱' 펴졌다 굽는 것을 막는다
    for (let i = 0; i < 2; i++) { const F = c.foot[i]; if (!F.sw) continue; const h = LEG + i * 4, w = ss(-.06, .1, F.s) * (1 - ss(.84, 1, F.s)); if (w <= 0) continue; qrot(R, 0, c.off[h * 3], c.off[h * 3 + 1], c.off[h * 3 + 2]); const hx = X[0] + V[0], hy = X[1] + V[1], hz = X[2] + V[2], dx = F.cx - hx, dy = F.cy - hy, dz = F.cz - hz, l = hyp(dx, dy, dz), b = Lm * lerp(.992, .974, run), a = b - Lm * .05; if (l <= a) continue; const k = 1 + ((a + (b - a) * (1 - Math.exp(-(l - a) / (b - a)))) / l - 1) * w; F.cx = hx + dx * k; F.cy = hy + dy * k; F.cz = hz + dz * k; }
  }
  // 팔만으로 안 닿는 만큼(m): 허리를 숙이고, 바닥에 있는 것은 무릎도 굽힌다
  const overReach = c => { const a = ARM + 1, x = c.tg[0] - (c.sd[0] ? -1 : 1) * Math.abs(c.X0[a].x), y = c.tg[1] - c.X0[a].y + .05, z = c.tg[2] - c.X0[a].z; return clamp(hyp(x, y, z) - (c.A1 + c.A2 + c.palm * .7) * .9, 0, .6); };
  // 손이 갈 곳을 몸 좌표로 기억한다 (i: 0 손 뻗기 · 1 가리키기 · 2 손스침): 넘겨받던 자리가 사라져도 거두는 동안 그 자리에서 풀리고, 자리가 바뀌면 옮겨 가고, 손을 바꿀 때는 먼저 거둔다(그동안 0) → 팔이 한 프레임에 튀지 않는다
  function aimAt(c, dt, i, v, k, side) {
    const g = c.tg, o = i * 3; if (v) toChar(c, v); else { const a = (ARM + side * 4 + 1) * 3; W.x = side ? -.1 : .1; W.y = c.X[a + 1] - .12; W.z = c.X[a + 2] + (c.A1 + c.A2) * .8; }
    if (side < 0) { const e = k > .02 ? (c.sd[i] ? .12 : -.12) : 0; side = i === 1 ? (c.K[7] > .5 || W.x > .15 + e ? 0 : 1) : W.x > e * .5 ? 0 : 1; }
    if (k < .02) { c.sd[i] = side; g[o] = W.x; g[o + 1] = W.y; g[o + 2] = W.z; return 1; } if (c.sd[i] !== side) return 0;
    const w = ex(18, dt); g[o] += (W.x - g[o]) * w; g[o + 1] += (W.y - g[o + 1]) * w; g[o + 2] += (W.z - g[o + 2]) * w; return 1;
  }
  // 등 뒤나 너무 먼 것에는 손을 뻗지 않는다
  const canReach = (c, v) => { const dx = v.x - c.wx, dz = v.z - c.wz, d = hyp(dx, dz), l = c.A1 + c.A2 + c.palm; return (1 - ss(l + .25, l + .55, d)) * (d < .12 ? 1 : ss(-.35, .1, (dx * Math.sin(c.face) + dz * Math.cos(c.face)) / d)); };
  const stanceYaw = c => wrap((wrap(c.foot[0].yaw - c.face) + wrap(c.foot[1].yaw - c.face)) * .5);

  // ── 몸통 · 머리 ──
  function torso(c, dt, U, clip) {
    const K = c.K, per = c.per, R = c.R, X = c.X, e = c.eul, ph = c.phase * TAU, A = c.amp, run = c.run, tm = c.t, still = 1 - A, br = Math.sin(tm * (1.55 + K[8] * 1.5) + c.seed), kS = c.kS || 1, L = c.look, chair = Math.max(K[5], K[6]);
    // 볼 곳: 눈 → 머리 → 가슴 차례로 따라간다. 돌 때는 도는 쪽을 먼저 본다
    let wy = 0, wp = 0; const lt = U.lookTarget; if (lt) { const dx = lt.x - c.wx, dz = lt.z - c.wz, d = hyp(dx, dz); if (d > .22 && d < 14) { const ry = wrap(Math.atan2(dx, dz) - c.face); if (Math.abs(ry) < (L[6] ? 2.1 : 1.8)) { L[6] = 1; const wk = lerp(1, .55, A); wy = clamp(ry, -1.35, 1.35) * wk; const eyeY = c.holder.position.y + c.X0[HD].y + .1 + X[1] - c.baseH; if (lt.y != null) wp = clamp(-Math.atan2(lt.y - eyeY, Math.max(.35, d)), -.6, .8) * wk; } else L[6] = 0; } }
    if (U.aimPitch != null) wp = clamp(-U.aimPitch, -.7, .8) * .75;
    if (U.workPose) { wp = .3 + Math.sin(tm * .6) * .04; wy = Math.sin(tm * .37) * .16; } if (K[8] > .3 && !lt) wy += Math.sin(tm * 1.3) * .5 * K[8]; if (K[1] > .4) { wp = Math.max(wp, .42); wy *= .3; } if (K[14] > .4) wp = .5;
    wy += clamp(c.yawRate * .2, -.62, .62) * (1 - Math.abs(clamp(wy, -1, 1)) * .5); wy += Math.sin(tm * .47 + c.seed * 3) * .05 * still + Math.sin(tm * .19 + c.seed) * .06 * still; wp += Math.sin(tm * .39 + c.seed) * .02 * still + .035 * A;
    // 눈은 튀듯이(사카드) · 머리는 스프링 · 가슴은 천천히
    L[0] += (clamp(wy - L[2], -.42, .42) - L[0]) * ex(26, dt); L[1] += (clamp(wp - L[3], -.3, .3) - L[1]) * ex(26, dt);
    { const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { L[4] += (62 * (wy * .88 - L[2]) - 13.5 * L[4]) * h; L[2] += L[4] * h; L[5] += (62 * (wp * .8 - L[3]) - 14 * L[5]) * h; L[3] += L[5] * h; } } L[7] += (clamp(wy, -1, 1) * .24 * (1 - A * .6) - L[7]) * ex(2.6, dt);
    const lagP = ph - .05 * TAU, tw = lerp(5 * kS, 11, run) * per.sway * DEG * Math.cos(lagP) * A * (1 - 2 * c.back) * (1 - K[7] * .25);
    const cy = tw + L[7] - c.legYaw * .1 + (K[4] > .05 ? (c.sd[0] ? 1 : -1) * (.12 + Math.min(.3, c.far * 1.3)) * K[4] : 0), cp = e[1] * .5 + (per.lean * (1 - run) + lerp(0, 5, run)) * DEG * lerp(.55, 1, A) + c.lean + (br * -.9 * still + K[9] * 15 + K[8] * 8 + K[0] * 3 + K[1] * 5 - K[2] * 3 + K[3] * 20 + K[14] * 14 + K[6] * 6 + K[16] * 18 + (c.up > 0 ? c.up * 7 : 0) * A) * DEG + Math.sin(2 * ph + 1.1) * .8 * DEG * A + Math.min(.55, c.far * 1.7) * K[4];
    const cr = -e[2] * .42 - c.ws * still * 1.6 * DEG * (1 - chair) + clamp(-c.yawRate * c.v * .012, -.09, .09) - clamp(c.legYaw, -1, 1) * .03 * A;
    E(c, 3, cy, cp, cr); qeul(R, 12, cy, cp, cr); E(c, 1, lerp(e[0], cy, .3), lerp(e[1], cp, .38), lerp(e[2], cr, .5)); qeul(R, 4, e[3], e[4], e[5]); E(c, 2, lerp(e[0], cy, .66), lerp(e[1], cp, .72), lerp(e[2], cr, .85)); qeul(R, 8, e[6], e[7], e[8]);
    const hy = L[2], hp = L[3] + (K[8] * 5 + K[3] * 4) * DEG + Math.sin(2 * ph + .4) * .7 * DEG * A * (1 - run * .3), hr = Math.sin(tm * .53 + c.seed) * .014 * still + K[1] * .05 + clamp(-hy, -.6, .6) * .05;
    qeul(R, NK * 4, lerp(cy, hy, .5), lerp(cp * .75, hp, .45), lerp(cr, hr, .5)); qeul(R, HD * 4, hy, hp, hr); E(c, 5, hy, hp, hr);
    for (let i = 1; i < 6; i++) child(c, i);
  }
  function child(c, i) { const p = PAR[i], X = c.X; qrot(c.R, p * 4, c.off[i * 3], c.off[i * 3 + 1], c.off[i * 3 + 2]); X[i * 3] = X[p * 3] + V[0]; X[i * 3 + 1] = X[p * 3 + 1] + V[1]; X[i * 3 + 2] = X[p * 3 + 2] + V[2]; }

  // ── 팔 · 손 ──
  function setGrip(c, s, g, w) { const G = GRIPS[g], o = s * GK, t = c.gripT; for (let k = 0; k < GK; k++) t[o + k] += (G[k] - t[o + k]) * w; }
  // 두 마디 팔 IK: 손바닥 가운데(t) · 손끝 방향(f) · 손바닥 방향(n) · 팔꿈치가 향할 쪽(e). 손목은 손 방향에서 거꾸로 구한다
  function ik(c, s, w, tx, ty, tz, fx, fy, fz, nx, ny, nz, ex_, ey, ez) {
    if (w <= .001) return; const a = ARM + s * 4 + 1, R = c.R, X = c.X, sg = s ? 1 : -1; let n = hyp(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n; let d = nx * fx + ny * fy + nz * fz; nx -= d * fx; ny -= d * fy; nz -= d * fz; n = hyp(nx, ny, nz) || 1; nx *= sg / n; ny *= sg / n; nz *= sg / n;   // 기준 손: 손끝 −y · 손바닥은 왼손 −x / 오른손 +x
    const zx = ny * -fz - nz * -fy, zy = nz * -fx - nx * -fz, zz = nx * -fy - ny * -fx; qaxes(T, 0, nx, ny, nz, -fx, -fy, -fz, zx, zy, zz);
    const px = tx - fx * c.palm * .72, py = ty - fy * c.palm * .72, pz = tz - fz * c.palm * .72, sx = X[a * 3], sy = X[a * 3 + 1], sz = X[a * 3 + 2]; let ux = px - sx, uy = py - sy, uz = pz - sz, l = hyp(ux, uy, uz) || 1e-4; ux /= l; uy /= l; uz /= l; l = clamp(l, .12, (c.A1 + c.A2) * .992);
    d = ex_ * ux + ey * uy + ez * uz; let hx = ex_ - d * ux, hy = ey - d * uy, hz = ez - d * uz; n = hyp(hx, hy, hz) || 1; hx /= n; hy /= n; hz /= n;
    const ca = clamp((c.A1 * c.A1 + l * l - c.A2 * c.A2) / (2 * c.A1 * l), -1, 1), sa = Math.sqrt(1 - ca * ca), qx = ux * ca + hx * sa, qy = uy * ca + hy * sa, qz = uz * ca + hz * sa;   // 위팔 방향
    let bx = ux * l - qx * c.A1, by = uy * l - qy * c.A1, bz = uz * l - qz * c.A1; n = hyp(bx, by, bz) || 1; bx /= n; by /= n; bz /= n;
    const ax = uy * hz - uz * hy, ay = uz * hx - ux * hz, az = ux * hy - uy * hx;   // 굽는 축(기준 +x) = u × 팔꿈치
    qaxes(T, 4, ax, ay, az, -qx, -qy, -qz, ay * -qz - az * -qy, az * -qx - ax * -qz, ax * -qy - ay * -qx); qaxes(T, 8, ax, ay, az, -bx, -by, -bz, ay * -bz - az * -by, az * -bx - ax * -bz, ax * -by - ay * -bx);
    twist(T, 8, T, 0, .5); if (w >= .999) { for (let k = 0; k < 4; k++) { R[a * 4 + k] = T[4 + k]; R[a * 4 + 4 + k] = T[8 + k]; R[a * 4 + 8 + k] = T[k]; } } else { qmix(R, a * 4, R, a * 4, T, 4, w); qmix(R, a * 4 + 4, R, a * 4 + 4, T, 8, w); qmix(R, a * 4 + 8, R, a * 4 + 8, T, 0, w); }
  }
  // 아래팔이 손 비틀림의 k 만큼 같이 돈다 (손목에서만 꼬이면 소매가 사탕 껍질처럼 접힌다)
  function twist(F, i, H, j, k) { qcmul(T, 12, F, i, H, j); let a = 2 * Math.atan2(T[13], T[15]); a = wrap(a) * k; T[12] = 0; T[13] = Math.sin(a * .5); T[14] = 0; T[15] = Math.cos(a * .5); qmul(T, 16, F, i, T, 12); for (let q = 0; q < 4; q++) F[i + q] = T[16 + q]; }
  // 내린 팔: 벌림 · 앞뒤 흔들기 · 팔꿈치 · 손목
  function hang(c, s, yaw, abd, flex, elbow, turn, wrist, dev) { const a = (ARM + s * 4 + 1) * 4, R = c.R, sg = s ? -1 : 1; qeul(T, 0, yaw, 0, sg * abd); qeul(T, 4, 0, -flex, 0); qmul(R, a, T, 0, T, 4); qeul(T, 0, 0, -elbow, -sg * abd * .55); qmul(T, 4, R, a, T, 0); qeul(T, 0, -sg * turn, 0, 0); qmul(R, a + 4, T, 4, T, 0); qeul(T, 0, -sg * turn * .4, -wrist, -sg * dev); qmul(R, a + 8, R, a + 4, T, 0); }
  const toChar = (c, v) => { const dx = v.x - c.wx, dz = v.z - c.wz, s = Math.sin(c.face), k = Math.cos(c.face); W.x = dx * k - dz * s; W.z = dx * s + dz * k; W.y = v.y - c.holder.position.y; };
  function arms(c, dt, U) {
    const K = c.K, per = c.per, R = c.R, X = c.X, e = c.eul, ph = c.phase * TAU, A = c.amp, run = c.run, v = c.v, tm = c.t, still = 1 - A, br = Math.sin(tm * (1.55 + K[8] * 1.5) + c.seed), cy = e[9], cp = e[10], chair = Math.max(K[5], K[6]), bk = 1 - 2 * c.back, cr = K[9];
    const walkA = clamp(3 + 11 * v, 0, 27) * (1 - cr * .6) * per.arm * (1 - K[8] * .5), amp = lerp(walkA, 27 + 2.2 * clamp(v - 2.6, 0, 3), run) * DEG * A;
    c.gripT.set(c.grip0);
    for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1, b = ARM + s * 4, o = s ? 0 : .5, p1 = ph - (o + .02) * TAU, p2 = ph - (o + per.lag) * TAU, fw = Math.cos(p1) * bk, f2 = Math.cos(p2) * bk, wob = 1 + .06 * Math.sin(tm * .43 + s * 2 + c.seed);
      // 쇄골: 숨 · 팔을 따라 조금
      qeul(T, 24, -sg * fw * amp * .16, 0, sg * (br * .7 * still + K[8] * 7 + run * 2 - per.bag * .5) * DEG); qmul(R, b * 4, R, CH * 4, T, 24); child(c, b); child(c, b + 1);
      const hold = s === 1 ? K[7] : 0, sw = amp * wob * (1 - hold * .35), flex = (lerp(1.5, lerp(-1, -15, run), A) + cr * 14 + K[8] * 12 + (s ? 1.4 : 0)) * DEG + sw * fw + cp * -.25, elb = lerp(13 + (s ? 3 : 0) + br * .5 * still, lerp(13 + 7 * clamp(v - .8, 0, 2) + (9 + 3 * v) * (.5 + .5 * f2), 98 + 12 * f2, run), A) * DEG + (cr * 22 + K[8] * 34) * DEG;
      hang(c, s, cy * .55 - sg * lerp(.06, .3, run) * A - sg * .1 * still, c.abd + (run * 5 + cr * 5 - K[8] * 1) * DEG * A - cr * 0, flex, elb, lerp(14, lerp(15, 6, run), A) * DEG, (4 - 6 * f2 * A * (1 - run) - run * 6) * DEG, 0);
      setGrip(c, s, 'walk', A * (1 - run)); if (run > 0) setGrip(c, s, 'fist', run * A * .8); if (K[8] > 0) setGrip(c, s, 'hold', K[8] * .7); if (hold > 0) setGrip(c, s, 'torch', hold);
    }
    const hy = X[CH * 3 + 1], hz = X[CH * 3 + 2], sh = c.X0[ARM + 1].y / 1.29, shY = X[(ARM + 1) * 3 + 1], syn = Math.sin(cy), cyn = Math.cos(cy), at = (x, z) => { if (chair < .5) z += c.front; W.x = x * cyn + z * syn + X[CH * 3]; W.z = z * cyn - x * syn + hz; };   // 가슴 앞 좌표(가슴이 도는 만큼 돈다)
    let k;
    // 손전등: 위팔은 옆구리, 아래팔은 앞으로 — 걸음에 살짝 출렁이고 시선 위아래를 따라간다
    if ((k = K[17] * (1 - K[4]) * (1 - run * .55) * (1 - chair)) > .001) { const bob = Math.sin(2 * ph) * .009 * A, sway = Math.sin(ph) * .014 * A, pit = clamp(U.aimPitch != null ? U.aimPitch : -.16 - .05 * A, -.7, .7), ty = c.torch; at(-.17 + sway, .30 + Math.cos(ph) * .012 * A); const py = shY - .30 * sh + bob + pit * .16; torchHand(c, k, W.x, py, W.z, pit + bob * 1.5, c.look[2] * .35 + sway * 1.2, ty); setGrip(c, 1, 'torch', k); }
    if ((k = K[8] * (1 - run) * (1 - K[4]) * (1 - chair)) > .001) { const tr = Math.sin(tm * 41) * .0025; at(-.02, .19); ik(c, 0, k, W.x, shY - .13 * sh + br * .006 + tr, W.z, -.75, .62, .1, .1, .0, -1, .7, -1, -.25); if (K[17] < .3) { at(.03, .215); ik(c, 1, k, W.x, shY - .19 * sh + br * .006 - tr, W.z, .8, .42, .08, -.1, .1, -1, -.7, -1, -.25); } setGrip(c, 0, 'hold', k); }
    if ((k = K[0]) > .001) { at(-.135, .125); ik(c, 0, k, W.x, shY - .245 * sh + br * .005, W.z, -.95, .1, -.22, -.1, -.15, -1, .75, -1, .15); if (K[17] < .3) { at(.150, .150); ik(c, 1, k, W.x, shY - .165 * sh + br * .005, W.z, .72, .52, -.35, -.2, -.2, -1, -.75, -1, .1); } setGrip(c, 0, 'hold', k); setGrip(c, 1, 'hold', k); }
    if ((k = K[1]) > .001) { const tap = Math.max(0, Math.sin(tm * 5.3)) * .012; at(-.035, .285); ik(c, 1, k, W.x, shY - .16 * sh + br * .004, W.z, .32, .72, .52, .25, .42, -.86, -.55, -1, -.3); at(.045, .272); ik(c, 0, k, W.x, shY - .205 * sh + br * .004 + tap * .3, W.z, -.55, .55, .55, -.2, .6, -.6, .55, -1, -.3); setGrip(c, 1, 'phone', k); setGrip(c, 0, 'phone', k); }
    if ((k = K[2] * (1 - K[0])) > .001) { ik(c, 0, k, .055, X[1] + .02, X[2] - .165, -.9, -.4, .1, 0, 0, 1, .8, -.1, -.7); ik(c, 1, k * (1 - K[17]), -.05, X[1] + .045, X[2] - .175, .9, -.4, .1, 0, 0, 1, -.8, -.1, -.7); setGrip(c, 0, 'hold', k); }
    if (K[3] > .001) for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1; k = K[3] * (s ? 1 - K[17] : 1); kneeAt(c, s); ik(c, s, k, W.x - sg * .105, W.y + .012 + (s ? .02 : 0), W.z + .125, -sg * .75, -.5, .5, 0, -.75, -.65, sg * .75, -.75, .1); setGrip(c, s, 'hold', k * .7); }   // 쪼그려 앉기: 아래팔을 무릎에 걸치고 손은 앞에서 늘어뜨린다
    if ((k = K[5]) > .001) for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1; kneeAt(c, s); const kx = W.x, ky = W.y, kz = W.z; ik(c, s, k * (s ? 1 - K[1] : 1 - K[1]), lerp(HP[0], kx, .62) + sg * .012, lerp(HP[1], ky, .62) + (c.skirt ? c.skirt.len > .33 ? .135 : .1 : .092), lerp(HP[2], kz, .62), -sg * .2, -.08, 1, 0, -1, 0, sg * .8, -.6, -.6); setGrip(c, s, 'flat', k * .5); }
    if ((k = K[6]) > .001) for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1, q = tm * (s ? .53 : .41) + s * 2.1, mv = ss(-.3, .3, Math.sin(q)) - .5, tap = Math.max(0, Math.sin(tm * (s ? 7.1 : 6.3))) * .012; at(sg * (.15 + mv * .09), .37 + Math.sin(q * 1.7) * .035); ik(c, s, k, W.x, .775 + tap, W.z, -sg * .2, -.12, 1, 0, -1, -.05, sg * .7, -.8, -.5); setGrip(c, s, 'type', k); }
    if ((k = K[14]) > .001) { const w1 = Math.sin(tm * 9.1) * .006 + Math.sin(tm * .8) * .05; at(-.06 + w1, .30); ik(c, 1, k, W.x, .80 + Math.sin(tm * 13) * .003, W.z, .45, -.5, .75, .55, -.8, .1, -.8, -.6, -.4); at(.14, .29); ik(c, 0, k, W.x, .785, W.z, -.6, -.05, .8, 0, -1, 0, .8, -.6, -.4); setGrip(c, 1, 'pen', k); setGrip(c, 0, 'flat', k); }
    if ((k = K[13]) > .001) { const H3 = HD * 3; qrot(R, HD * 4, -.004, c.mouth.y - .01, c.mouth.z + .026); ik(c, 0, k, X[H3] + V[0], X[H3 + 1] + V[1] + br * .003, X[H3 + 2] + V[2], -.95, .24, -.08, 0, .05, -1, .55, -1, .1); setGrip(c, 0, 'cover', k); }
    if ((k = K[15]) > .001) { qrot(R, HD * 4, .05, c.mouth.y - .03, c.mouth.z + .04); ik(c, 0, k, X[HD * 3] + V[0], X[HD * 3 + 1] + V[1], X[HD * 3 + 2] + V[2], -.35, .85, .1, -.75, .1, -.6, .6, -1, .1); setGrip(c, 0, 'hold', k); }
    // 손스침 · 가리키기 · 손 뻗기 (세계 좌표 → 몸 좌표)
    if ((k = K[11]) > .001) { const s = c.sd[2]; W.x = c.tg[6]; W.y = c.tg[7]; W.z = c.tg[8]; if (!(s && K[17] > .5)) { const sg = s ? -1 : 1; ik(c, s, k, W.x, W.y + .035, W.z, 0, c.slope * .5 - .1, 1, -sg * .15, -1, 0, sg * .8, -.7, -.7); setGrip(c, s, 'rail', k); } }
    if ((k = K[10] * (1 - K[4])) > .001) { W.x = c.tg[3]; W.y = c.tg[4]; W.z = c.tg[5]; const s = c.sd[1], a = (ARM + s * 4 + 1) * 3, sg = s ? -1 : 1; let dx = W.x - X[a], dy = W.y - X[a + 1], dz = Math.max(.12, W.z - X[a + 2]); const n = hyp(dx, dy, dz) || 1, l = (c.A1 + c.A2) * .93 + c.palm * .7; dx /= n; dy /= n; dz /= n; ik(c, s, k, X[a] + dx * l, X[a + 1] + dy * l, X[a + 2] + dz * l, dx, dy, dz, -sg * .35, -1, 0, sg * .6, -1, -.2); setGrip(c, s, 'point', k); }
    if ((k = K[4]) > .001) { const s = c.sd[0], sg = s ? -1 : 1, a = (ARM + s * 4 + 1) * 3; W.x = c.tg[0]; W.y = c.tg[1]; W.z = c.tg[2]; const dx = W.x - X[a], dy = W.y - X[a + 1], dz = W.z - X[a + 2], n = hyp(dx, dy, dz) || 1, g = U.reachGrip || 'open', ha = g === 'hold' || g === 'rail'; ik(c, s, ss(0, 1, k), W.x, W.y, W.z, dx / n + (ha ? -sg * .5 : 0), dy / n * .6 + (ha ? 0 : .35), dz / n, ha ? 0 : -sg * .25, ha ? -.25 : -.35, ha ? 1 : 1, sg * .7, -1, -.35); setGrip(c, s, g, ss(.3, .9, k)); }
  }
  const kneeAt = (c, s) => { const F = c.foot[s], h = LEG + s * 4; hipOf(c, s); solveLeg(c, s, F); W.x = LS[0]; W.y = LS[1]; W.z = LS[2]; };
  // 손전등을 쥔 손: 전등이 pit · yaw 쪽을 비추고 손바닥은 안쪽 위를 본다
  function torchHand(c, w, x, y, z, pit, yaw, t) { if (!t) return; const cp = Math.cos(pit), ax = Math.sin(yaw) * cp, ay = Math.sin(pit), az = Math.cos(yaw) * cp; let bx = .86, by = .5, bz = 0; const d = bx * ax + by * ay + bz * az; bx -= d * ax; by -= d * ay; bz -= d * az; const n = hyp(bx, by, bz) || 1; bx /= n; by /= n; bz /= n;
    const ex_ = ay * bz - az * by, ey = az * bx - ax * bz, ez = ax * by - ay * bx, f = t.f, m = t.n; ik(c, 1, w, x, y, z, ax * f[0] + bx * f[1] + ex_ * f[2], ay * f[0] + by * f[1] + ey * f[2], az * f[0] + bz * f[1] + ez * f[2], ax * m[0] + bx * m[1] + ex_ * m[2], ay * m[0] + by * m[1] + ey * m[2], az * m[0] + bz * m[1] + ez * m[2], -.45, -1, -.55); }

  // ── 다리 IK ──
  const LS = new Float64Array(12), HP = new Float64Array(3);
  function hipOf(c, i) { const h = LEG + i * 4; qrot(c.R, 0, c.off[h * 3], c.off[h * 3 + 1], c.off[h * 3 + 2]); HP[0] = c.X[0] + V[0]; HP[1] = c.X[1] + V[1]; HP[2] = c.X[2] + V[2]; }
  // LS: 무릎(0~2) · 정강이 끝 방향(3~5) · 굽는 축(6~8) · 허벅지 방향(9~11)
  function solveLeg(c, i, F) {
    let ux = F.cx - HP[0], uy = F.cy - HP[1], uz = F.cz - HP[2], l = hyp(ux, uy, uz) || 1e-4; ux /= l; uy /= l; uz /= l; l = clamp(l, c.L1 * .42, (c.L1 + c.L2) * .9985);
    const sg = i ? -1 : 1, py = c.eul[0] * .4 + F.cyaw * .6 + sg * (.035 + c.K[3] * .3 + c.K[9] * .1 + Math.max(c.K[5], c.K[6]) * -.02), kx = Math.sin(py), kz = Math.cos(py); let ky = .25 * c.K[3]; const d = kx * ux + ky * uy + kz * uz; let hx = kx - d * ux, hy = ky - d * uy, hz = kz - d * uz; const n = hyp(hx, hy, hz) || 1; hx /= n; hy /= n; hz /= n;
    const ca = clamp((c.L1 * c.L1 + l * l - c.L2 * c.L2) / (2 * c.L1 * l), -1, 1), sa = Math.sqrt(1 - ca * ca), qx = ux * ca + hx * sa, qy = uy * ca + hy * sa, qz = uz * ca + hz * sa; let bx = ux * l - qx * c.L1, by = uy * l - qy * c.L1, bz = uz * l - qz * c.L1; const m = hyp(bx, by, bz) || 1;
    LS[0] = HP[0] + qx * c.L1; LS[1] = HP[1] + qy * c.L1; LS[2] = HP[2] + qz * c.L1; LS[3] = bx / m; LS[4] = by / m; LS[5] = bz / m; LS[6] = hy * uz - hz * uy; LS[7] = hz * ux - hx * uz; LS[8] = hx * uy - hy * ux; LS[9] = qx; LS[10] = qy; LS[11] = qz;
  }
  const SEAT = { yaw: .1, reach: .965, gap: .07, y: .085, roll: .12, out: .1, toe: -1.05 };   // 앉아 뻗은 다리: 옆으로 · 펴진 만큼 · 두 발 사이 절반 · 발목 높이 · 무릎 기울기 · 발끝 벌림 · 발끝 세움
  function legs(c) {
    const R = c.R; for (let i = 0; i < 2; i++) { const F = c.foot[i], h = (LEG + i * 4) * 4; hipOf(c, i); solveLeg(c, i, F); const ax = LS[6], ay = LS[7], az = LS[8], tx = -LS[9], ty = -LS[10], tz = -LS[11], bx = -LS[3], by = -LS[4], bz = -LS[5];
      qaxes(R, h, ax, ay, az, tx, ty, tz, ay * tz - az * ty, az * tx - ax * tz, ax * ty - ay * tx); qaxes(R, h + 4, ax, ay, az, bx, by, bz, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); qeul(R, h + 8, F.cyaw, F.a, 0); qeul(R, h + 12, F.cyaw, F.a - F.bend, 0); }
  }

  // 바닥에 앉은 클립(기대어 잠 · 깨어남 · 일어서기): 두 다리를 모아 옆으로 비스듬히 뻗는다. 골반이 올라오는 만큼 클립의 다리로 돌아간다 → 치마가 무릎을 덮는다
  function seated(c) {
    if (!c.skirt) return; const { R, P, Q, bone, X } = c, p = bone[0].position; qrot(c.RQ, 0, p.x * c.sc, p.y * c.sc, p.z * c.sc); X[0] = V[0] + c.RP.x; X[1] = V[1] + c.RP.y; X[2] = V[2] + c.RP.z;
    const hy = X[1] / c.X0[0].y, w = 1 - ss(.34, .62, hy); if (w <= 0) return; c.mod = true;
    const loc = (i, o) => { const q = bone[i].quaternion; T[o] = q.x; T[o + 1] = q.y; T[o + 2] = q.z; T[o + 3] = q.w; }; loc(0, 0); qmul(Q, 0, c.RQ, 0, T, 0); T[4] = -P[0]; T[5] = -P[1]; T[6] = -P[2]; T[7] = P[3]; qmul(R, 0, Q, 0, T, 4);
    for (let i = 0; i < 2; i++) { const b = LEG + i * 4, h = b * 4, sg = i ? -1 : 1; hipOf(c, i);
      const yaw = SEAT.yaw, L = (c.L1 + c.L2) * SEAT.reach, y = SEAT.y - HP[1], f = Math.sqrt(Math.max(.01, L * L - y * y)), tx = Math.sin(yaw) * f - sg * (c.hipX - SEAT.gap), tz = Math.cos(yaw) * f; let l = hyp(tx, y, tz), ux = tx / l, uy = y / l, uz = tz / l; l = Math.min(l, (c.L1 + c.L2) * .998);
      const kx = SEAT.roll, ky = 1, d = kx * ux + ky * uy; let hx = kx - d * ux, hy2 = ky - d * uy, hz = -d * uz; const n = hyp(hx, hy2, hz); hx /= n; hy2 /= n; hz /= n;
      const ca = clamp((c.L1 * c.L1 + l * l - c.L2 * c.L2) / (2 * c.L1 * l), -1, 1), sa = Math.sqrt(1 - ca * ca), qx = ux * ca + hx * sa, qy = uy * ca + hy2 * sa, qz = uz * ca + hz * sa; let bx = ux * l - qx * c.L1, by = uy * l - qy * c.L1, bz = uz * l - qz * c.L1; const m = hyp(bx, by, bz); bx /= m; by /= m; bz /= m; const ax = hy2 * uz - hz * uy, ay = hz * ux - hx * uz, az = hx * uy - hy2 * ux;
      qaxes(R, h, ax, ay, az, -qx, -qy, -qz, ay * -qz + az * qy, az * -qx + ax * qz, ax * -qy + ay * qx); qaxes(R, h + 4, ax, ay, az, -bx, -by, -bz, ay * -bz + az * by, az * -bx + ax * bz, ax * -by + ay * bx); qeul(R, h + 8, yaw * .6 + sg * SEAT.out, SEAT.toe, 0);
      for (let j = 0; j < 3; j++) { const o = h + j * 4; qmul(T, 8, R, o, P, o); qcmul(T, 0, j ? T : Q, j ? 12 : 0, T, 8); T[12] = T[8]; T[13] = T[9]; T[14] = T[10]; T[15] = T[11]; loc(b + j, 4); qmix(T, 0, T, 4, T, 0, w); bone[b + j].quaternion.set(T[0], T[1], T[2], T[3]); } }
  }

  // ── 뼈에 쓰기 ──
  function write(c, dt) {
    const { R, P, Q, bone } = c, w = c.W >= 1 ? 1 : ss(0, 1, c.W), mix = w < 1;
    for (let i = 0; i < NB; i++) { qmul(Q, i * 4, R, i * 4, P, i * 4); if (i) qcmul(T, 0, Q, PAR[i] * 4, Q, i * 4); else qcmul(T, 0, c.RQ, 0, Q, 0); if (mix) qmix(T, 0, c.clipQ, i * 4, T, 0, w); bone[i].quaternion.set(T[0], T[1], T[2], T[3]); }
    { const k = 1 / c.sc; T[0] = -c.RQ[0]; T[1] = -c.RQ[1]; T[2] = -c.RQ[2]; T[3] = c.RQ[3]; qrot(T, 0, (c.X[0] - c.RP.x) * k, (c.X[1] - c.RP.y) * k, (c.X[2] - c.RP.z) * k); const p = bone[0].position; if (mix) p.set(lerp(c.clipP.x, V[0], w), lerp(c.clipP.y, V[1], w), lerp(c.clipP.z, V[2], w)); else p.set(V[0], V[1], V[2]); }
    if (c.prop) c.prop.visible = c.K[7] > .3 && c.K[1] < .5; if (c.phone) c.phone.visible = c.K[1] > .35; if (c.pen) c.pen.visible = c.K[14] > .4;
    // 손가락: 목표 모양으로 천천히 · 거의 안 바뀌면 건너뛴다
    const g = c.grip, gt = c.gripT, gl = c.gripLast, kk = ex(11, dt), tm = c.t; for (let s = 0; s < 2; s++) { const o = s * GK; let diff = mix ? 9 : 0; for (let k = 0; k < GK; k++) { const live = k > 1 && k < 6 ? Math.sin(tm * .7 + k * .9 + s * 2) * 1.6 : 0; g[o + k] += (gt[o + k] + live - g[o + k]) * kk; diff = Math.max(diff, Math.abs(g[o + k] - gl[o + k])); } if (diff < .35) continue; for (let k = 0; k < GK; k++) gl[o + k] = g[o + k]; fingers(c, s, mix ? w : 1); }
  }
  // 손가락 모양: 굽힘 · 벌림을 방향으로 정하고 묶인 방향에서 그쪽으로만 돌린다 (GLB 마다 마디 축이 제각각이라 축으로 돌리면 손가락이 갈퀴처럼 벌어진다)
  const SPR = [0, 6, 0, -5, -11], TH0 = [.38, -.68, .63, .28, -.85, .45, .25, -.9, .35], TH1 = [.72, -.55, .42, .88, -.47, .02, .8, -.3, -.52];
  function fingers(c, s, w) { const g = c.grip, o = s * GK, pm = s ? 1 : -1, h = (ARM + s * 4 + 3) * 4, k = g[o] / 30, D = c.fd;
    for (let j = 0; j < 4; j++) T[40 + j] = c.P[h + j];
    for (let f = 0; f < 5; f++) { for (let j = 0; j < 4; j++) T[32 + j] = T[40 + j]; const a = f ? g[o + 1 + f] * DEG : 0, sp = SPR[f] * g[o + 6] * DEG; let cu = 0;
      for (let j = 0; j < 3; j++) { const n = s * 15 + f * 3 + j, b = c.fbones[n]; if (!b) continue; let x, y, z; if (f) { cu += j ? a * (j === 1 ? 1.22 : .72) + (j === 1 ? .07 : .03) : a; const ce = Math.cos(cu); x = pm * Math.sin(cu); y = -ce * Math.cos(sp); z = ce * Math.sin(sp); } else { const q = j * 3; x = pm * lerp(TH0[q], TH1[q], k); y = lerp(TH0[q + 1], TH1[q + 1], k); z = lerp(TH0[q + 2], TH1[q + 2], k) - g[o + 1] * .004; const l = 1 / hyp(x, y, z); x *= l; y *= l; z *= l; }
        const u = D[n * 3], v = D[n * 3 + 1], t = D[n * 3 + 2]; T[0] = v * z - t * y; T[1] = t * x - u * z; T[2] = u * y - v * x; T[3] = 1 + u * x + v * y + t * z; const l = 1 / (Math.sqrt(T[0] * T[0] + T[1] * T[1] + T[2] * T[2] + T[3] * T[3]) || 1); for (let i = 0; i < 4; i++) T[i] *= l;
        qmul(T, 36, T, 0, c.fb, n * 4); qcmul(T, 4, T, 32, T, 36); for (let i = 0; i < 4; i++) T[32 + i] = T[36 + i]; if (w < 1) qmix(T, 4, c.clipQ, (NB + n) * 4, T, 4, w); b.quaternion.set(T[4], T[5], T[6], T[7]); } } }

  // 손바닥 가운데 · 손전등 렌즈의 세계 자리 (3인칭 손전등 빛 · 시험)
  function handPoint(c, s, out, lens = false) { const h = ARM + s * 4 + 3, t = lens && c.torch; if (t) qrot(c.R, h * 4, t.l.x, t.l.y, t.l.z); else qrot(c.R, h * 4, 0, -c.palm * .72, 0); const X = c.X, x = X[h * 3] + V[0], y = X[h * 3 + 1] + V[1], z = X[h * 3 + 2] + V[2], sf = Math.sin(c.face), cf = Math.cos(c.face); return out.set(c.wx + x * cf + z * sf, c.holder.position.y + y, c.wz - x * sf + z * cf); }
  // arms() 뒤에는 손 뼈 자리가 X 에 없다 → 위팔에서 다시 잇는다
  const armTips = c => { for (let s = 0; s < 2; s++) { child(c, ARM + s * 4 + 2); child(c, ARM + s * 4 + 3); } };
  return { create, before, after: snapClip, update, reset, stats, setGround(f) { ground = f; }, handPoint(c, s, out, lens) { armTips(c); return handPoint(c, s, out, lens); } };
}
