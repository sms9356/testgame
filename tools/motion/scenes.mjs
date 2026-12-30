// 동작 장면 (그림 · 시험 공용): path(t, 기억, holder) → { x, y, z, yaw, clip, data }
const TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const go = (v, clip, extra) => t => ({ x: 0, y: 0, z: v * t - 8, yaw: 0, clip, ...extra });
// 바닥 모양: 계단(16cm × 28cm · z 0~2.8 에서 10단) · 비탈(8.5°)
const stairs = (x, z) => z < 0 ? 0 : Math.min(10, Math.floor(z / .28) + 1) * .16, slope = (x, z) => Math.max(0, Math.min(1.5, z * .15)), ramp = z => Math.max(0, Math.min(1.6, (z + .14) / 2.8 * 1.6));
// 학교 본관 계단과 같은 치수 (15cm × 30cm · 10단)
const school = (x, z) => z < 0 ? 0 : Math.min(10, Math.floor(z / .3) + 1) * .15, schoolRamp = z => Math.max(0, Math.min(1.5, (z + .15) / 3 * 1.5));
export const GROUND = { stairs, slope, school };
const still = data => () => ({ x: 0, z: 0, yaw: 0, clip: data.clip || 'Idle', data }), stairStage = (T, g) => { const m = new T.MeshStandardMaterial({ color: 0x9a9690, roughness: .9 }); for (let i = 0; i < 10; i++) { const h = (i + 1) * .16, b = new T.Mesh(new T.BoxGeometry(2, h, i === 9 ? 4 : .28), m); b.position.set(0, h / 2, i * .28 + (i === 9 ? 2 : .14)); b.receiveShadow = b.castShadow = true; g.add(b); } };
export const SC = {
  walk: { path: go(1.35, 'Walk'), ts: 1.06 / 12 },
  slow: { path: go(.6, 'Walk'), ts: 1.7 / 12 },
  hurry: { path: go(2.2, 'Walk'), ts: .84 / 12 },
  jog: { path: go(2.8, 'Walk'), ts: .74 / 12 },
  run: { path: go(3.8, 'Run'), ts: .7 / 12 },
  sprint: { path: go(5, 'Run'), ts: .64 / 12 },
  idle: { path: () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), ts: .5 },
  hands: { path: t => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { showProp: t > 99 } }), ts: .05 },
  torch: { path: go(1.35, 'Walk', { data: { showProp: true, torchOn: true } }), ts: 1.06 / 12 },
  up: { path: t => { const z = -1.2 + .95 * t; return { x: 0, y: ramp(z), z, yaw: 0, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1.6, ts: 1.1 / 12 },
  down: { path: t => { const z = 4 - .95 * t; return { x: 0, y: ramp(z - .1), z, yaw: Math.PI, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1.9, ts: 1.1 / 12 },
  upSchool: { path: t => { const z = -1.2 + 1.3 * t; return { x: 0, y: schoolRamp(z), z, yaw: 0, clip: 'Walk' }; }, ground: 'school', t0: 1.6, ts: 1.1 / 12 },
  downSchool: { path: t => { const z = 4.2 - 1.3 * t; return { x: 0, y: schoolRamp(z - .1), z, yaw: Math.PI, clip: 'Walk' }; }, ground: 'school', t0: 1.9, ts: 1.1 / 12 },
  upFast: { path: t => { const z = -1.2 + 1.5 * t; return { x: 0, y: ramp(z), z, yaw: 0, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1, ts: 1 / 12 },
  downFast: { path: t => { const z = 5 - 1.5 * t; return { x: 0, y: ramp(z - .1), z, yaw: Math.PI, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1.6, ts: 1 / 12 },
  // 선 높이가 한 단씩 뚝뚝 바뀌는 길 (게임이 높이를 부드럽게 넘기지 않는 경우)
  upStep: { path: t => { const z = -1.2 + .95 * t; return { x: 0, y: stairs(0, z), z, yaw: 0, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1.6, ts: 1.1 / 12 },
  downStep: { path: t => { const z = 4 - .95 * t; return { x: 0, y: stairs(0, z), z, yaw: Math.PI, clip: 'Walk' }; }, ground: 'stairs', stage: stairStage, t0: 1.9, ts: 1.1 / 12 },
  slope: { path: t => { const z = -1.5 + 1.4 * t; return { x: 0, y: slope(0, z), z, yaw: 0, clip: 'Walk' }; }, ground: 'slope', ts: 1 / 12 },
  strafe: { path: t => ({ x: 1.6 * t, z: 0, yaw: 0, clip: 'Walk' }), ts: 1 / 12 },
  diag: { path: t => ({ x: 1.2 * t, z: 1.2 * t, yaw: 0, clip: 'Walk' }), ts: 1 / 12 },
  back: { path: t => ({ x: 0, z: -1.3 * t, yaw: 0, clip: 'Walk' }), ts: 1 / 12 },
  crouch: { path: go(1.2, 'Walk', { data: { crouch: 1 } }), ts: 1 / 12 },
  turn: { path: t => ({ x: 0, z: 0, yaw: ss(2.95, 4.15, t) * Math.PI, clip: 'Idle' }), t0: 2.95, ts: .13, view: { follow: false } },
  start: { path: (t, s) => { const v = t < 3 ? 0 : t < 4.2 ? 1.4 : 0; s.v = (s.v || 0) + ((v - (s.v || 0)) * .12); s.z = (s.z || 0) + s.v / 60; return { x: 0, z: s.z, yaw: 0, clip: v ? 'Walk' : 'Idle' }; }, t0: 2.95, ts: .17 },
  chair: { path: still({ idlePose: 'chair', seatH: .45, seatK: 1 }), stage: (T, g) => { const b = new T.Mesh(new T.BoxGeometry(.4, .45, .4), new T.MeshStandardMaterial({ color: 0x8a6a48 })); b.position.set(0, .225, -.08); g.add(b); }, ts: .3 },
  hug: { path: still({ idlePose: 'hug' }), ts: .3 }, phone: { path: still({ idlePose: 'phone' }), ts: .3 }, lean: { path: still({ idlePose: 'lean' }), ts: .3 }, sit: { path: still({ idlePose: 'sit' }), ts: .3 }, touch: { path: still({ idlePose: 'touch' }), ts: .3 }, cover: { path: still({ idlePose: 'cover', scared: 1 }), ts: .3 }, write: { path: still({ idlePose: 'write' }), ts: .3 }, work: { path: still({ workPose: true }), ts: .3 }, radio: { path: still({ idlePose: 'radio' }), ts: .3 }, scared: { path: still({ clip: 'ScaredIdle' }), ts: .3 }, torchIdle: { path: still({ showProp: true, torchOn: true }), ts: .3 }, torchLow: { path: still({ showProp: true }), ts: .3 },
};
// 자세 모음: 0.8초씩 두고 12가지를 한 장에
const POSES = [{}, { idlePose: 'hug' }, { idlePose: 'phone' }, { idlePose: 'lean' }, { idlePose: 'sit' }, { idlePose: 'chair', seatH: .45, seatK: 1 }, { idlePose: 'cover', scared: 1 }, { idlePose: 'write' }, { workPose: true }, { idlePose: 'radio' }, { showProp: true, torchOn: true }, { pointAt: { x: .5, y: 1.2, z: 3 }, pointK: 1 }];
SC.poses = { path: t => { const k = Math.min(11, Math.floor(t / 1.6)); return { x: 0, z: 0, yaw: 0, clip: 'Idle', data: { idlePose: 'none', scared: 0, workPose: false, showProp: false, torchOn: false, pointAt: null, ...POSES[k] } }; }, t0: 1.5, ts: 1.6 };
// 눈: 앞 · 왼쪽 · 오른쪽 · 위 · 아래 — 보기 시작한 바로 뒤(눈이 고개보다 먼저 가 있을 때)와 고개가 따라온 뒤
const GAZE = [[0, 1.52, 3], [1.4, 1.5, 1.4], [0, 1.52, 3], [-1.4, 1.5, 1.4], [0, 2.4, 1.6], [0, .4, 1.4]];
SC.gaze = { path: t => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', look: GAZE[Math.floor(t / 1.2) % 6] }), t0: 7.32, ts: .6, view: { y: 1.49, span: .15, w: 300, h: 180, d: 3, el: 0 } };
const REACH = [[.15, 1.35, .5], [-.2, 1.2, .5], [.1, .95, .55], [-.3, 1.5, .45], [0, .75, .45], [-.45, 1.1, .3]];
SC.seats = { ...SC.poses, path: t => { const k = Math.min(5, Math.floor(t / 1.6)); return { x: 0, z: 0, yaw: 0, clip: 'Idle', data: { idlePose: ['sit', 'chair', 'none', 'cover', 'radio', 'phone'][k], seatH: .45, seatK: 1, scared: k === 3 ? 1 : 0, workPose: k === 2 } }; }, ts: .8 };
SC.reach = { path: t => { const k = Math.floor(t / 1.6) % 12, r = REACH[k % 6]; return { x: 0, z: 0, yaw: 0, clip: 'Idle', data: { reachAt: { x: r[0], y: r[1], z: r[2] }, reachK: 1, reachHand: k > 5 ? 'l' : 'r', reachGrip: k % 2 ? 'hold' : 'open' } }; }, stage: (T, g) => { for (const r of REACH) { const b = new T.Mesh(new T.SphereGeometry(.018), new T.MeshStandardMaterial({ color: 0xff5030 })); b.position.set(...r); g.add(b); } }, t0: 1.5, ts: 1.6 };
// GLB 클립 그대로 재생하는 구간(기대어 잠 → 깨어남 → 일어서기 → 걷기): 치마 · 이음새 확인
SC.wake = { path: t => { const n = t < 2 ? 'SittingAgainstWall' : t < 4.4 ? 'Recovery' : t < 7.4 ? 'StandUp' : t < 8.4 ? 'Idle' : 'Walk'; return { x: 0, z: Math.max(0, t - 8.4) * 1.2, yaw: 0, clip: n }; }, t0: 1.2, ts: .75, view: { y: .7 } };
SC.end = { path: t => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { pointAt: t < 3 ? { x: .8, y: 1, z: 3 } : null } }), t0: 2.8, ts: .06 };
