// 실내 수영장 재건축 설계 데이터 (v562) — 건축 · 수조 · 여과 · 전기 · 소방 · 급배수를 한 벌로 적고 CAD(tools/cad/hall_cad.py) · 블렌더(tools/tex/hall_shell.py + pool_extra.py) · 게임(hallBuild.js · poolBuild.js)이 함께 쓴다
//   24 × 38m · 25m 5레인 수조(10 × 25, 깊이 0.98 ~ 1.16m)를 땅을 파지 않고 바닥을 1.2m 높여 지었다. 앞(남쪽)은 로비 · 탈의실 · 안전요원실, 서남쪽 기계실만 땅 높이다
//   기계실 바닥 사다리 → 공동구 → 본관 지하 펌프실 (이야기: 펌프실로 가는 문은 두 개였다). 물을 빼면 수조 바닥까지 걸어 내려갈 수 있다
import { PI, HP, RY, Fa, St, Gd, Rm, site, mkRoom as R, dr, grid, kit, local } from './hallKit.js?v=573';
export const SITE = Object.freeze({ cx: 53, cz: -58, W: 24, D: 38 });
const S_ = site(SITE); export const inPool = S_.inside, siteAt = S_.at;
export const D = Object.freeze({ W: 24, D: 38, T: .24, P: .12, LIN: 0, FH: 3.6, CEIL: 2.8, H: 4.6, DADO: 1.5, DOOR: .9, DOORH: 2.1, EAVE: 6.2, RIDGE: 7.8, Y: 1.2, CANOPY: 3.95, PLINTH: 1.12 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, G = D.P / 2, BG = D.T / 2, Y = D.Y;
export const LN = Object.freeze({ S: 11.4, a: -6.0, b: -.6, c: 4.2, d: 8.9, w: -8.4, g: -14.6, h: -11.2 });   // S 홀 | 앞쪽 방 · a 기계실|남탈의 · b 남|로비 · c 로비|여탈의 · d 여|요원실 · w 비품 · 온기실 앞벽
// 수조: 북쪽이 깊다. bot = 바닥 토막 [z1, z2, 높이] (보이는 바닥은 비탈, 걷는 바닥은 토막)
export const BASIN = Object.freeze({ x1: -3.2, x2: 6.8, z1: -15.9, z2: 9.1, yN: .04, yS: .22, full: Y - .10, empty: .03, lanes: 5 });
export const VOL = [{ id: 'hall', x1: -12, x2: 12, z1: -19, z2: LN.S + BG, h: D.EAVE, rise: D.RIDGE - D.EAVE, roof: 'arch', chord: 6.08, corbel: 5.4, truss: [-15.4, -10.6, -5.8, -1.0, 3.8, 8.6] }, { id: 'front', x1: -12, x2: 12, z1: LN.S + BG, z2: 19, h: D.H, roof: 'flat' }];
export const ROOMS = [
  R('hall', '수영장', -IX, IX, -IZ, LN.S - BG, 'pool', { y: Y, ce: D.EAVE, arch: 1, nofloor: 1 }),
  R('gear', '비품실', -IX, LN.w - G, -IZ, LN.g - G, 'wet', { y: Y, ce: 3.8 }), R('warm', '온기실', -IX, LN.w - G, LN.g + G, LN.h - G, 'warm', { y: Y, ce: 3.6 }),
  R('mech', '기계실', -IX, LN.a - G, LN.S + BG, IZ, 'mach', { y: 0, ce: 4.2 }), R('men', '남자 탈의실 · 샤워실', LN.a + G, LN.b - G, LN.S + BG, IZ, 'wet', { y: Y, ce: 4.0 }),
  R('lobby', '현관 로비', LN.b + G, LN.c - G, LN.S + BG, IZ, 'lobby', { y: Y, ce: 4.0 }), R('women', '여자 탈의실 · 샤워실', LN.c + G, LN.d - G, LN.S + BG, IZ, 'wet', { y: Y, ce: 4.0 }), R('staff', '안전요원실', LN.d + G, IX, LN.S + BG, IZ, 'off', { y: Y, ce: 4.0 }),
];
ROOMS.sort((a, b) => a.area - b.area);   // 겹쳐 잡히는 홀은 맨 뒤 (비품실 · 온기실은 홀 안에 지은 방)
export const HALLBOX = [-IX, IX, -IZ, LN.S - BG];
const D0 = (c, id, o = {}) => dr(c, id, { y0: Y, y1: Y + 2.1, ...o });
export const WALLS = [
  { ax: 'z', at: LN.S, a: -IX, b: IX, th: D.T, h: D.EAVE, big: 1, op: [D0(-10.7, 'mech', { w: 1.0, into: 1, hinge: -1, leaf: 'S' }), { c: -3.4, w: 1.2, y0: Y, y1: Y + 2.1, k: 'pass', id: 'menHall' }, { c: 1.8, w: 3.0, y0: Y + .9, y1: Y + 2.1, k: 'iwin', id: 'lobWin' }, { c: 6.6, w: 1.2, y0: Y, y1: Y + 2.1, k: 'pass', id: 'womHall' }, D0(11.0, 'staffHall', { into: -1, hinge: 1 }), { c: 9.75, w: 1.2, y0: Y + .9, y1: Y + 1.9, k: 'iwin', id: 'stWin' }] },
  { ax: 'x', at: LN.a, a: LN.S + BG, b: IZ, th: D.P, h: D.H, op: [] }, { ax: 'x', at: LN.b, a: LN.S + BG, b: IZ, th: D.P, h: 4.0, op: [D0(16.4, 'men', { into: -1, hinge: 1 })] }, { ax: 'x', at: LN.c, a: LN.S + BG, b: IZ, th: D.P, h: 4.0, op: [D0(16.4, 'women', { into: 1, hinge: 1 })] }, { ax: 'x', at: LN.d, a: LN.S + BG, b: IZ, th: D.P, h: 4.0, op: [] },
  { ax: 'x', at: LN.w, a: -IZ, b: LN.h + G, th: D.P, h: 3.8, op: [D0(-16.4, 'gear', { w: 1.0, into: 1, hinge: -1, leaf: 'S' }), D0(-12.4, 'warm', { into: 1, hinge: 1 }), { c: -13.7, w: .8, y0: Y + 1.0, y1: Y + 1.9, k: 'iwin', id: 'warmWin' }] }, { ax: 'z', at: LN.g, a: -IX, b: LN.w - G, th: D.P, h: 3.8, op: [] }, { ax: 'z', at: LN.h, a: -IX, b: LN.w + G, th: D.P, h: 3.8, op: [] },
];
const high = (s, c, w, y0, y1) => ({ l: 0, s, c, w, y0, y1, k: 'high' });
export const WINS = [...[-13.0, -8.2, -3.4, 1.4, 6.2].map(c => high('E', c, 3.8, 3.3, 5.1)), ...[-8.2, -3.4, 1.4, 6.2].map(c => high('W', c, 3.8, 3.3, 5.1)), high('N', -5.0, 3.4, 3.5, 5.1), high('N', 1.8, 3.4, 3.5, 5.1), high('N', 8.6, 3.4, 3.5, 5.1), high('S', -3.3, 2.2, 2.9, 3.6), high('S', 6.6, 2.2, 2.9, 3.6), { l: 0, s: 'S', c: 10.4, w: 1.5, y0: 2.1, y1: 3.6, k: 'std' }, high('W', 13.0, 1.6, 2.6, 3.6), high('E', 14.9, 1.5, 2.1, 3.6)];
export const EXTDOORS = [{ l: 0, s: 'S', c: 1.8, w: 2.0, h: 2.4, y: Y, k: 'main' }, { l: 0, s: 'E', c: 9.9, w: 1.72, h: 2.1, y: Y, k: 'fire2', name: '비상구' }, { l: 0, s: 'N', c: -6.9, w: 1.72, h: 2.1, y: Y, k: 'fire2', name: '비상구' }, { l: 0, s: 'S', c: -9.0, w: 1.72, h: 2.1, k: 'load', name: '기계실 반입문' }];
export const COLS = [];
const B = BASIN, gm = 'F04';
// 높인 바닥 = 홀 데크(수조 둘레) + 앞쪽 방들. 수조 바닥은 네 토막 (북쪽이 낮다)
export const DECKS = [{ x1: -IX, x2: B.x1, z1: -IZ, z2: LN.S, h: Y, m: gm }, { x1: B.x2, x2: IX, z1: -IZ, z2: LN.S, h: Y, m: gm }, { x1: B.x1, x2: B.x2, z1: -IZ, z2: B.z1, h: Y, m: gm }, { x1: B.x1, x2: B.x2, z1: B.z2, z2: LN.S, h: Y, m: gm },
  { x1: LN.a - G, x2: IX, z1: LN.S, z2: IZ, h: Y, m: gm }, { x1: -IX, x2: -9.9, z1: LN.S, z2: 12.7, h: Y, m: 'CONC' }, ...[0, 1, 2, 3].map(i => ({ x1: B.x1, x2: B.x2, z1: B.z1 + 6.25 * i, z2: B.z1 + 6.25 * (i + 1), h: +(B.yN + (B.yS - B.yN) * (i + .5) / 4).toFixed(3), m: 'MOSA', bot: 1 }))];
const up = (n, f) => Array.from({ length: n }, (_, i) => f(i)), OUT = D.D / 2;
export const STEPS = [
  ...up(6, i => ({ x1: -11.4, x2: -10.2, z1: 12.7 + .28 * i, z2: 12.7 + .28 * (i + 1), h: Y * (6 - i) / 7, m: 'CONC', y0: 0 })),   // 홀 → 기계실 (땅 높이)
  ...up(3, i => ({ x1: B.x1, x2: B.x1 + 1.1, z1: B.z2 - .30 * (i + 1), z2: B.z2 - .30 * i, h: +(B.yS + (Y - B.yS) * (3 - i) / 4).toFixed(3), m: 'MOSA', y0: B.yS, basin: 1 })),   // 수조 안 계단 (남서 모서리)
  { x1: -.7, x2: 4.3, z1: OUT, z2: OUT + 2.4, h: Y, m: 'GRANITE', y0: 0, out: 1 }, ...up(6, i => ({ x1: .1, x2: 3.5, z1: OUT + 2.4 + .30 * i, z2: OUT + 2.4 + .30 * (i + 1), h: Y * (6 - i) / 7, m: 'GRANITE', y0: 0, out: 1 })),   // 현관 계단
  ...[[12, 1, 9.0, 10.8], ].flatMap(([x, s, a, b]) => [{ x1: x, x2: x + 1.2, z1: a, z2: b, h: Y, m: 'CONC', y0: 0, out: 1 }, ...up(6, i => ({ x1: x, x2: x + 1.2, z1: a - .28 * (i + 1), z2: a - .28 * i, h: Y * (6 - i) / 7, m: 'CONC', y0: 0, out: 1 }))]),   // 동쪽 비상구
  { x1: -7.9, x2: -5.9, z1: -OUT - 1.2, z2: -OUT, h: Y, m: 'CONC', y0: 0, out: 1 }, ...up(6, i => ({ x1: -5.9 + .28 * i, x2: -5.9 + .28 * (i + 1), z1: -OUT - 1.2, z2: -OUT, h: Y * (6 - i) / 7, m: 'CONC', y0: 0, out: 1 })),   // 북쪽 비상구
];
// 휠체어 경사로 (현관 동쪽, 1/8): 보이는 것은 비탈면 하나, 충돌은 얇은 단
export const RAMP = { x1: 4.3, x2: 13.9, z1: OUT + .9, z2: OUT + 2.3, h: Y };
for (let i = 0; i < 12; i++) STEPS.push({ x1: RAMP.x1 + .8 * i, x2: RAMP.x1 + .8 * (i + 1), z1: RAMP.z1, z2: RAMP.z2, h: +(Y * (11.5 - i) / 12).toFixed(3), m: 'CONC', y0: 0, out: 1, ghost: 1 });
// 난간과 눈높이 관의 충돌 [x1, x2, z1, z2, 윗면]: 그림은 tools/tex/pool_extra.py 의 rail() · 아래 PIPES. 없으면 난간을 뚫고 1.2m 아래로 떨어진다 (체육관은 gymPlan.js VOIDS 가 같은 일을 한다)
const BARS = [[-9.97, -9.91, 11.58, 12.71, 2.15], [-10.16, -9.91, 12.65, 12.71, 2.15], [-10.20, -10.14, 12.84, 14.38, 1.98],   // 기계실 단 · 계단
  [B.x1 + 1.10, B.x1 + 1.16, B.z2 - .95, B.z2 - .02, 1.84], [-.67, -.61, OUT + .12, OUT + 2.37, 2.15], [-.67, .02, OUT + 2.31, OUT + 2.37, 2.15], [3.58, 4.27, OUT + 2.31, OUT + 2.37, 2.15], [4.21, 4.27, OUT + .12, OUT + .84, 2.15],   // 수조 계단 · 현관
  ...[.14, 3.46].map(x => [x - .03, x + .03, OUT + 2.55, OUT + 4.1, 1.98]), ...[RAMP.z1 + .05, RAMP.z2 - .05].map(z => [RAMP.x1 + .05, RAMP.x2 - .1, z - .03, z + .03, 2.05]),   // 현관 계단 · 경사로
  [13.11, 13.17, 7.4, 10.77, 2.15], [12.06, 13.17, 10.71, 10.77, 2.15], [-7.87, -4.3, -OUT - 1.17, -OUT - 1.11, 2.15], [-7.87, -7.81, -OUT - 1.17, -OUT - .08, 2.15],   // 동쪽 · 북쪽 비상구
  [-7.65, -6.99, 13.79, 13.91, 2.55], [-10.35, -9.49, 16.39, 16.51, 2.75]];   // 펌프 2 와 여과기 1 에서 천장으로 오르는 관
export const VOIDS = [{ x1: B.x1 - .02, x2: B.x2 + .02, z1: B.z1 - .02, z2: B.z2 + .02, o: { water: 1 } }, ...BARS.map(([x1, x2, z1, z2, h]) => ({ x1, x2, z1, z2, o: { h } }))];   // 물이 차 있는 동안 들어가지 못한다 (게임이 물 높이로 끄고 켠다)
export const LINES = [];
export const META = { id: 'pool', name: '수영장', title: '서린고등학교 실내 수영장 재건축', sign: '실 내 수 영 장', signSub: 'INDOOR POOL · 서린고등학교', file: 'SM_FAC_POOL', ao: 'pool2_ao', main: 'S', lineA: 0, gable: [[LN.S - BG, -1], [-19 + D.T, 1]], fin: { floor: { warm: 'STAGE' }, low: { warm: 'SLAT' }, high: { warm: 'SLAT', pool: 'W01' }, ceil: { warm: 'C04' } }, pil: { E: [-15.4, -10.6, -5.8, -1.0, 3.8, 8.0], W: [-15.4, -10.6, -5.8, -1.0, 3.8, 8.6], N: [-1.6, 5.2], S: [-6.0, -.9, 4.5, 8.9] }, down: [['E', -17.9, 6.0], ['E', 11.8, 4.4], ['W', -17.9, 6.0], ['W', 11.0, 4.4]],
  cams: [[[24, 7, 32], [0, 3, 6], 26], [[-26, 8, -30], [0, 3, 0], 26], [[9.6, 2.85, 10.4], [0, 1.6, -8], 15], [[-7.4, 2.85, -8], [6, 1.6, 6], 15], [[1.8, 2.0, 6], [1.8, .8, -12], 15], [[1.8, 2.85, 12.2], [1.8, 2.3, 18], 16], [[-1.2, 2.85, 18.3], [-5, 2.2, 12.6], 15], [[8.4, 2.85, 18.3], [5, 2.2, 12.6], 15], [[-6.5, 1.65, 18.3], [-11, 1.4, 12.5], 15], [[9.3, 2.85, 18.3], [11, 2.2, 12], 15], [[-8.8, 2.85, -14.4 + 2.8], [-11.4, 2.0, -13.8], 14]],
  cutX: 1.8, cutZ: -3.4, scale: '1/200', note: '25m 5레인 (레인 폭 2.0m) · 깊이 0.98 ~ 1.16m · 바닥 +1,200 (기계실만 ±0) · 물을 뺀 뒤 남서 모서리 계단으로 내려간다',
  noteK: '감시대는 동쪽 데크 가운데 · 출발대는 북쪽 깊은 끝 · 온기실 = 물 밖에서 몸을 데우는 방 · 탈의실 → 샤워 → 홀 순서로만 들어간다', noteP: '파랑 = 급수 · 빨강 = 급탕 · 굵은 파랑 = 여과수(펌프 → 여과기 → 수조) · 굵은 초록 = 환수(배수구 · 넘침 홈 → 펌프) · 갈색 점선 = 배수', noteF: '차 = 차동식 (홀은 트러스 밑) · 정 = 정온식 (물 쓰는 방 · 온기실) · 연 = 연기식 (기계실) · ▲ 소화기 · ■ 옥내소화전 + 발신기 (반경 25m) · ◆ 비상조명등 · 수신기는 안전요원실' };
export const NAMES = { PLGD: '감시대', PSBK: '출발대', PLRL: '레인줄 감개', PKBR: '킥판 거치대', PFLT: '모래 여과기', PCLK: '훈련 시계', PLAD: '수조 사다리', PPMP: '순환 펌프', PDOS: '약품 탱크', PHTX: '열교환기', DLK: '사물함', SHWB: '샤워', VNTY: '세면대', BNCH: '긴 의자', SHOE: '신발장', INFO: '안내대', HYDB: '소화전', FRCV: '화재 수신기', BOIL: '온수 보일러', EXPN: '팽창 탱크', KSH1: '선반', RKS1: '중량 선반', DESK: '책상', CABG: '서류함', PLBH: '온기 난로', PLWB: '수질 기록판' };

// ── 기구 · 가구 ── 크기 [폭, 깊이, 높이] (정면 +z)
export const SZ = { PLGD: [.80, 1.10, 2.05], PSBK: [.55, .72, .66], PLRL: [1.35, .80, 1.15], PKBR: [1.20, .46, 1.35], PFLT: [1.10, 1.15, 1.85], PCLK: [.64, .10, .64], PLAD: [.56, .74, 1.90], PPMP: [1.30, .48, .78], PDOS: [.62, .62, 1.20], PHTX: [.50, .60, 1.70], PLBH: [1.10, .42, .92], PLWB: [1.20, .05, .85], PMAN: [1.10, 1.10, 1.15],
  DLK: [.40, .50, 1.8], BNCH: [1.5, .33, .55], SHOE: [2.4, .35, 1.2], INFO: [1.84, .70, 1.23], VNTY: [1.61, .55, .96], KSH1: [1.20, .50, 1.85], RKS1: [1.80, .61, 2.0], BOIL: [.90, .74, 2.59], EXPN: [.90, .90, 1.87], UMBR: [.31, .31, .83], CTAB: [1.80, .75, .74], FCHR: [.44, .47, .81], MOPB: [.63, .43, 1.4] };
const K = kit(ROOMS, SZ), { put, at, side, hang, room, stalls } = K; export const KIT = K.KIT; export const roomAt = K.roomAt; export { room };
const LX = i => B.x1 + 2 * i + 1;   // 레인 가운데
{ // 홀: 출발대 · 감시대 · 사다리 · 레인줄 감개 · 킥판 · 훈련 시계 · 긴 의자
  for (let i = 0; i < 5; i++) at('PSBK', LX(i), B.z1 - .50, 0, i === 2 ? 'block' : '', { r: 'hall' });
  at('PLGD', 7.85, -2.6, -HP, 'guard', { r: 'hall' }); for (const [x, ry, t] of [[B.x1, HP, 'ladA'], [B.x2, -HP, 'ladB']]) for (const z of [-13.6, x > 0 ? 6.9 : 3.6]) put(Fa('PLAD'), x, z, ry, { r: null, y: Y, t: z < 0 ? t : '', c: [.30, .20, .85], cx: x < 0 ? -.30 : .30 });
  at('PLRL', -6.6, 9.6, 0, 'reel', { r: 'hall' }); side('PKBR', 'hall', 'E', 1.2, 'kick'); side('PKBR', 'hall', 'E', 2.6, ''); hang(Fa('PCLK'), 'hall', 'N', 1.8 - 3.4, 1.75, 'clock'); for (const z of [-9.6, -7.6, -5.6, 3.9 + .4]) at('BNCH', IX - .30, z, -HP, z === -7.6 ? 'benchP' : '', { r: 'hall' }); for (const z of [-8.6, -6.4]) at('BNCH', -IX + .30, z, HP, '', { r: 'hall' });
  hang(Fa('PLWB'), 'hall', 'S', -7.6, 1.15, 'rules'); hang(Fa('EMLT'), 'hall', 'E', 7.6, 2.3, 'emltA'); hang(Fa('EMLT'), 'hall', 'W', -9.9, 2.3, 'emltB'); hang(Fa('EMLT'), 'hall', 'N', -4.6, 2.3, 'emltC'); put(Fa('PASP'), 11.3, 8.2, -2.0, { r: 'hall', c: [.30, .30, 1.6], t: 'paP' }); put('buoy_a', 0, 0, 0, { r: null }).skip = 1; }
KIT.splice(KIT.findIndex(k => k.skip), 1);
{ // 비품실 · 온기실
  side('RKS1', 'gear', 'W', -17.4 + .1, 'gearA'); side('KSH1', 'gear', 'N', -9.8 + .1, 'gearB'); side('CTAB', 'gear', 'S', -10.4 - .3, 'gearC');
  side('PLBH', 'warm', 'W', -12.9, 'heater'); side('BNCH', 'warm', 'N', -10.0, 'benchH'); side('BNCH', 'warm', 'S', -10.4, ''); hang('sf_wall_clock', 'warm', 'N', -9.2 - .1, 1.9, ''); KIT.pop(); }
{ // 로비
  at('INFO', 3.12, 13.0, 0, 'desk'); at('FCHR', 3.12, 12.2, 0, ''); side('SHOE', 'lobby', 'W', 13.6, 'shoesP'); side('BNCH', 'lobby', 'E', 18.0 - .1, 'benchL'); hang('sf_bulletin_board', 'lobby', 'E', 14.7, 1.55, 'boardP', { n: .03 }); at('UMBR', -.32, 18.5, 0, 'umbP'); put('sf_water_cooler', -.30, 15.25 - .05, HP, { r: 'lobby', c: [.26, .22, 1.32], t: 'waterP' }); hang(Fa('EMLT'), 'lobby', 'S', 3.4, 2.3, 'emltD'); }
for (const [id, wS, o, n] of [['men', 'W', 1, 'M'], ['women', 'E', -1, 'W']]) { // 탈의실 → 샤워 → 홀
  const r = room(id), X = q => o > 0 ? r.x1 + q : r.x2 - q, m = o > 0 ? 5 : 4;
  for (let i = 0; i < 6; i++) side('DLK', id, wS, 18.40 - .41 * i, i === 1 ? 'lock' + n + 'a' : i === 4 ? 'lock' + n + 'b' : ''); for (let i = 0; i < m; i++) side('DLK', id, 'S', X(1.00 + .41 * i), i === 2 ? 'lock' + n + 'c' : '', { gap: .04 }); at('BNCH', X(1.75), 16.7, HP, 'bench' + n, { r: id });
  for (let i = 0; i < 3; i++) hang(Fa('SHWB'), id, wS, 12.25 + 1.02 * i, 0, 'shower' + n + i, { c: [.44, .44, 2.1], cx: o * .44 }); stalls(id, o > 0 ? 'E' : 'W', 12.03, 2); side('VNTY', id, o > 0 ? 'E' : 'W', 14.55, 'lav' + n); hang(Fa('MIRR'), id, o > 0 ? 'E' : 'W', 14.55, 1.15, 'mir' + n, { v: [1.1, .9, 1] }); hang(Fa('TOWL'), id, o > 0 ? 'E' : 'W', 15.62, 1.4, 'tow' + n); }
{ // 안전요원실: 책상 · 감시 모니터 · 구급 · 수신기 · 수질 기록
  put(St('DESK'), 9.9, LN.S + BG + .37, 0, { r: 'staff', c: [.60, .35, .74], t: 'sdeskP' }); put(St('CHAIR'), 9.9, 12.75, PI, { r: 'staff', c: [.24, .24, .9] }); put(St('PHONE'), 10.3, LN.S + BG + .33, 0, { r: 'staff', y: .744, t: 'phoneP' }); put(St('CABG'), 9.42 + .02, 18.47, PI, { r: 'staff', c: [.45, .225, 1.9], t: 'filesP' }); put('sf_sofa', 11.27, 17.0, -HP, { r: 'staff', c: [.42, .95, .8], t: 'sofaP' }); side('DLK', 'staff', 'W', 14.4, 'lockSa'); side('DLK', 'staff', 'W', 14.81, ''); hang(Fa('WBRD'), 'staff', 'W', 16.3, 1.6, 'quality', { v: [.62, .75, 1] }); }
{ // 기계실 (땅 높이): 여과기 2 · 순환 펌프 2 · 약품 2 · 열교환기 · 보일러 · 배수 밸브 · 공동구 사다리
  at('PFLT', -11.05, 16.35 + .1, HP, 'filterA'); at('PFLT', -11.05, 17.85, HP, 'filterB'); at('PPMP', -8.3, 13.0 - .2, 0, 'pumpA'); at('PPMP', -8.3, 13.95 - .1, 0, 'pumpB'); at('PDOS', -6.45, 12.1, -HP, 'doseA'); at('PDOS', -6.45, 12.85, -HP, 'doseB'); at('PHTX', -6.42, 14.9, -HP, 'heatx'); side('BOIL', 'mech', 'E', 16.0, 'boilerP'); side('EXPN', 'mech', 'E', 17.3 - .1, '');
  put(Fa('PMAN'), -9.0, 16.3, 0, { r: 'mech', t: 'shaft', c: [.55, .55, .98] }); hang(Fa('EMLT'), 'mech', 'S', -7.95, 2.6, 'emltE'); at('MOPB', -6.6, 18.42, PI, 'mopP', { r: 'mech' }); }
export const EXTS = [[8.1, LN.S - BG - .16, PI], [-5.4, -IZ + .16, 0], [IX - .16, -11.2, -HP], [-IX + .16, 8.6, HP], [.0 - .38, 12.05, HP], [-7.6 + .1, LN.S + BG + .38, 0], [11.5, 14.5 - .2, -HP]].map(([x, z, ry]) => [0, x, z, ry]);
for (const [, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', x, z, ry, { t: 'ext' });
export const HYDRANT = [[0, -5.6, LN.S - BG - .004, PI], [0, IX - .004, -14.6, -HP]];
HYDRANT.forEach(([, x, z, ry], i) => { const ns = Math.abs(Math.cos(ry)) > .5, s = Math.sign(ns ? Math.cos(ry) : Math.sin(ry)); put(Fa('HYDB'), x, z, ry, { r: 'hall', c: ns ? [.35, .11, 1.5] : [.11, .35, 1.5], ...(ns ? { cz: s * .10 } : { cx: s * .10 }), t: 'hyd' + i }); const [a, b] = local(x, z, ry, -.33, .19); put(Fa('HYDD'), a, b, ry, { r: 'hall', t: 'hydd' + i }); });
export const YARD = null;

// ── 전기 ── 분전반 2 (기계실 남쪽 벽): LP-1 전등 · 전열 / PP-1 동력 (여과 펌프 · 약품 · 전부 누전차단)
export const PANEL_AT = { 'LP-1': [-7.55, IZ - .004, PI, 0], 'LP-2': [-6.75 + .1, IZ - .004, PI, 0] };
export const PANELS = [
  { id: 'LP-1', name: 'LP-1 (전등 · 전열)', lvl: 0, main: 'ELB 4P 75A', rows: [['L1', '로비 · 요원실 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L2', '탈의실 · 샤워 전등', 20, 'ELB', 2.5, '방습형'], ['L3', '기계실 · 비품실 전등', 20, 'ELB', 2.5, '방습형'], ['H1', '홀 고천장등 (동)', 20, 'ELB', 4, '방습형 메탈할라이드'], ['H2', '홀 고천장등 (서)', 20, 'ELB', 4, '방습형 메탈할라이드'], ['R1', '로비 · 요원실 콘센트', 20, 'ELB', 2.5, '접지'], ['R2', '탈의실 콘센트', 20, 'ELB', 2.5, '방수형 · 30mA'], ['EM', '유도등 · 비상조명 · 수신기', 20, 'ELB', 2.5, '내열전선 HFIX']] },
  { id: 'LP-2', name: 'PP-1 (여과 · 동력)', lvl: 0, main: 'ELB 4P 100A', rows: [['P1', '순환 펌프 1 (3상)', 30, 'ELB', 6, '3상 5.5kW'], ['P2', '순환 펌프 2 (3상)', 30, 'ELB', 6, '3상 5.5kW'], ['P3', '약품 펌프 · 제어반', 20, 'ELB', 2.5, '접지 전용'], ['P4', '온기실 난로', 20, 'ELB', 4, '전용 · 온도 과승 차단'], ['P5', '보일러 · 온수 순환', 20, 'ELB', 2.5, '접지'], ['R3', '기계실 콘센트', 20, 'ELB', 2.5, '방수형 · 30mA'], ['U1', '수중등 (12V 변압)', 20, 'ELB', 2.5, '절연 변압기'], ['SP', '예비', 30, 'ELB', 6, '']] }];
export const LOADS = { 'LP-2': { P1: 6900, P2: 6900, P3: 800, P4: 3000, P5: 1200, U1: 800 } };   // VA
KIT.splice(KIT.findIndex(k => k.t === 'mopP'), 1);
Object.entries(PANEL_AT).forEach(([id, [x, z, ry]], i) => { put(Fa('LPNO'), x, z, ry, { r: 'mech', y: 1.05, c: [.27, .10, .85], cz: -.08, t: 'lpnl' + i }); const [a, b] = local(x, z, ry, -.25, .14); put(Fa('LPND'), a, b, ry, { r: 'mech', y: 1.05, t: 'lpnd' + i }); });
const L = (id, name, br, lamps, sw, o = {}) => ({ id, name, lvl: 0, br, lamps, sw, ...o }), sS = LN.S - BG - .008;
export const HI_Y = 5.75; const HZ = [-13.0, -8.2, -3.4, 1.4, 6.2];
export const LIGHTS = [
  L('hiE', '홀 고천장등 (동)', 'H1', grid([8.6], HZ), [.02, sS, PI], { hi: 1, va: 280 }), L('hiW', '홀 고천장등 (서)', 'H2', grid([-5.4], HZ), [-.14, sS, PI], { hi: 1, va: 280 }), L('gear', '비품실', 'L3', [[-10.1, -16.6, 0]], [LN.w - G - .008, -15.65, -HP]), L('warm', '온기실', 'L3', [[-9.9, -12.9, 0]], [LN.w + G + .008, -11.65, HP]),
  L('mech', '기계실', 'L3', [[-9.4, 13.4, 0], [-9.4, 16.6, 0]], [-7.93, IZ - .008, PI]), L('men', '남자 탈의실', 'L2', [[-3.3, 13.0, 0], [-3.3, 16.8, 0]], [LN.b - G - .008, 17.15, -HP]), L('lobby', '현관 로비', 'L1', [[1.8, 13.6, 0], [1.8, 17.0, 0]], [LN.b + G + .008, 17.15, HP]), L('women', '여자 탈의실', 'L2', [[6.6, 13.0, 0], [6.6, 16.8, 0]], [LN.c + G + .008, 17.15, HP]), L('staff', '안전요원실', 'L1', [[10.4, 14.8, 1]], [10.42, LN.S + BG + .008, 0]),
];
export const OUTLETS = [[LN.c - G - .008, 13.6, -HP, 'R1'], [LN.b + G + .008, 18.1, HP, 'R1'], [IX - .008, 13.0, -HP, 'R1'], [LN.b - G - .008, 15.55 + .35, -HP, 'R2'], [LN.c + G + .008, 15.55 + .35, HP, 'R2'], [LN.a - G - .008, 13.7, -HP, 'R3']].map(([x, z, ry, br]) => [0, x, z, ry, br]);
OUTLETS.forEach(([, x, z, ry]) => put(Fa('WOUT'), x, z, ry, { y: .5 }));
// ── 소방 ──
export const DETECT = [...grid([-5.4, 8.6], [-14.2, -7.0, .4, 7.4]).map(([x, z]) => [0, x, z, 'dif', D.EAVE - .12]), [0, -10.4, -16.6, 'dif', 3.799], [0, -10.6, -13.6, 'fix', 3.599], [0, -8.2, 15.0, 'smk', 4.199], ...[[-3.3, 15.0, 'fix'], [1.8, 15.3, 'dif'], [6.6, 15.0, 'fix'], [10.4, 16.4, 'dif']].map(([x, z, k]) => [0, x, z, k, 3.999])];
DETECT.forEach(([, x, z, k, y]) => put(Fa({ dif: 'FIXD', fix: 'HETD', smk: 'SMKD' }[k]), x, z, 0, { r: null, y }));
export const EXITS = [[0, 1.8, IZ - .02, Y + 2.55, PI], [0, IX - .02, 9.9, Y + 2.36, -HP], [0, -6.9, -IZ + .02, Y + 2.36, 0], [0, -9.0, IZ - .02, 2.36, PI], [0, -3.4, sS, Y + 2.34, PI], [0, 6.6, sS, Y + 2.34, PI]];
export const GUIDES = [[0, IX - .02, 6.3, Y + 1.75, -HP, 1], [0, -IX + .02, -10.6, Y + 1.75, HP, 1]];
EXITS.concat(GUIDES).forEach(([, x, z, y, ry, d]) => put(Fa(d ? d > 0 ? 'EXLR' : 'EXLL' : 'EXLD'), x, z, ry, { r: null, y }));
export const EMLS = KIT.filter(k => /_EMLT$/.test(k.m)).map(k => [0, k.x, k.z, k.ry]);
put(Fa('FRCV'), IX - .004, 13.55 + .1, -HP, { r: 'staff', y: 1.02, c: [.10, .30, .8], cx: -.09, t: 'recvP' });
// ── 급수 · 여과 · 배수 ── 굵은 관 = 여과 (r .055)
export const FIXTURES = [{ id: 'men', x: -.95, z: 14.55, c: 1, h: 0 }, { id: 'women', x: 4.55, z: 14.55, c: 1, h: 0 }, { id: 'showerM', x: -5.8, z: 14.25, c: 1, h: 1 }, { id: 'showerW', x: 8.7, z: 14.25, c: 1, h: 1 }];
const TY = 3.86, PZ = LN.S + BG + .10;
export const PIPES = [
  { k: 'pool', id: 'F1', r: .055, pts: [[-10.35, 1.5, 16.45], [-9.55, 1.5, 16.45], [-9.55, 2.75, 16.45], [-9.55, 2.75, PZ + .1], [-9.55, .55, PZ + .1], [-7.7, .55, PZ + .1]] }, { k: 'ret', id: 'F2', r: .055, pts: [[-8.95, .42, 12.8], [-9.35, .42, 12.8], [-9.35, .42, 11.78], [-6.5, .42, 11.78]] }, { k: 'pool', id: 'F3', r: .055, pts: [[-7.65, .62, 13.85], [-7.05, .62, 13.85], [-7.05, 2.55, 13.85], [-7.05, 2.55, 17.85], [-10.35, 2.55, 17.85]] },
  { k: 'cold', id: 'A', pts: [[-6.2, .9, 15.0], [-6.2, TY, 15.0], [-6.2, TY, 11.70], [8.72, TY, 11.70]] }, { k: 'cold', id: 'A1', pts: [[-.78, TY, 11.70], [-.78, TY, 14.55], [-.78, Y + .75, 14.55]] }, { k: 'cold', id: 'A2', pts: [[4.38, TY, 11.70], [4.38, TY, 14.55], [4.38, Y + .75, 14.55]] }, { k: 'cold', id: 'A3', pts: [[-5.84, TY, 11.70], [-5.84, TY, 14.29], [-5.84, Y + 2.15, 14.29]] }, { k: 'cold', id: 'A4', pts: [[8.72, TY, 11.70], [8.72, TY, 14.29], [8.72, Y + 2.15, 14.29]] },
  { k: 'hot', id: 'H', pts: [[-6.2, 1.9, 15.6], [-6.2, TY - .12, 15.6], [-6.2, TY - .12, 11.80], [8.62, TY - .12, 11.80]] }, { k: 'hot', id: 'H1', pts: [[-5.74, TY - .12, 11.80], [-5.74, TY - .12, 14.2], [-5.84, Y + 2.15, 14.2]] }, { k: 'hot', id: 'H2', pts: [[8.62, TY - .12, 11.80], [8.62, TY - .12, 14.2], [8.72, Y + 2.15, 14.2]] }];
export const DRAINS = [[-4.4, 13.2], [7.3, 13.2], [-8.9, 14.75], [-10.1, -15.4]]; for (const [x, z] of DRAINS) put(Fa('KFDR'), x, z);
export const WATER = { manhole: [-13.0, 13.5], meter: [-12.7, 15.8] };
// 조사 지점 · 장치 자리 (옛 수영장 6층 좌표 대신): [x, z, 높이]
export const ANCHORS = {
  enter: [1.8, 17.4], out: [1.8, 22.6], key: [1.8, -13.2, .10], drain: [1.8, -13.2, .05], drainDeck: [1.8, -16.0], note10: [2.75, 13.05, Y + 1.10], note20: [7.9, -1.4, Y + .9], foot: [-7.0, 10.2, Y], tape4: [-5.5, 17.6, Y], tapePool: [4.0, 10.2, Y + .02], medkit: [9.45, 11.9, Y + .75], battery: [-9.7, -17.9, Y + .92], lockers: [[-5.6, 17.99], [8.5, 17.99]],
  search: [[-5.65, 17.2], [8.55, 17.2], [-10.9, -17.3], [9.2, 14.6]], valve: [-8.9, 11.95, 1.05], fuse: [-9.35, -11.95, Y + 1.3], q3: [5.4, 10.2], photo: [1.8, -12.0], cam: [-IX + .3, 10.9, 5.0], shaft: [-9.0, 16.3, 0], doorMech: [-10.7, LN.S], guard: [7.85, -2.6],
};
