// 대강당 재건축 설계 데이터 (v563) — 건축 · 객석 · 무대 · 전기 · 소방 · 급배수를 한 벌로 적고 CAD(tools/cad/hall_cad.py) · 블렌더(tools/tex/hall_shell.py + aud_extra.py) · 게임(hallBuild.js · audBuild.js)이 함께 쓴다
//   34 × 24m · 정면은 동쪽(운동장 산책로). 바깥 계단으로 1.2m 올라가 로비 → 방음문 → 객석 맨 뒤로 들어가고, 객석 9단(288석)이 무대 앞 땅 높이까지 내려간다
//   서쪽 = 무대(+0.95) · 출연자 대기실 · 조광실 · 소품실. 음향 · 조명 조정실은 객석 뒤 가운데 (이야기: 10월 12일 19시 기념방송 리허설이 열린 곳)
import { PI, HP, RY, Fa, St, Gd, Rm, site, mkRoom as R, dr, grid, kit, local } from './hallKit.js?v=572';
export const SITE = Object.freeze({ cx: -50.7, cz: 41.7, W: 34, D: 24 });
const S_ = site(SITE); export const inAud = S_.inside, siteAt = S_.at;
export const D = Object.freeze({ W: 34, D: 24, T: .24, P: .12, LIN: 0, FH: 3.6, CEIL: 3.0, H: 4.8, DADO: 1.2, DOOR: .9, DOORH: 2.1, EAVE: 8.4, Y: 1.2, SH: .95, CANOPY: 3.95, PLINTH: 1.12 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, G = D.P / 2, BG = D.T / 2, Y = D.Y, SH = D.SH;
export const LN = Object.freeze({ P: -7.5, R: 11.2, w: 7.1, m: -11.96, l: 4.96, d: 14.0, bx: 8.64, bz: 2.66 });   // P 무대 앞벽 · R 객석 | 로비 · w 무대 옆벽 · m 조광실 | 소품실 · l 로비 옆벽 · d 화장실 가름 · b 조정실
const { P, R: Rr, w: W_, m: M_, l: L_, d: D_, bx, bz } = LN, px = P + BG, rx = Rr - BG, fx = Rr + BG;
export const VOL = [{ id: 'hall', x1: -17, x2: fx, z1: -12, z2: 12, h: D.EAVE, roof: 'flat' }, { id: 'front', x1: fx, x2: 17, z1: -12, z2: 12, h: D.H, roof: 'flat' }];
export const ROOMS = [
  R('hall', '객석', px, rx, -IZ, IZ, 'seat', { ce: 7.2, dado: 3.0 }), R('stg', '무대', -IX, P - BG, -W_ + G, W_ - G, 'stage', { y: SH, ce: 6.9 }),
  R('wait', '출연자 대기실', -IX, P - BG, -IZ, -W_ - G, 'off', { ce: 3.4 }), R('dim', '조광실', M_ + G, P - BG, W_ + G, IZ, 'mach', { ce: 3.4 }), R('prop', '소품실', -IX, M_ - G, W_ + G, IZ, 'store', { ce: 3.4 }),
  R('booth', '음향 · 조명 조정실', bx + G, rx, -bz + G, bz - G, 'off', { y: Y, ce: 3.8 }), R('lobby', '현관 로비', fx, IX, -L_ + G, L_ - G, 'lobby', { y: Y, ce: 4.2 }),
  R('off', '관리실', D_ + G, IX, -IZ, -L_ - G, 'off', { y: Y, ce: 4.0 }), R('sto', '의자 창고', fx, D_ - G, -IZ, -L_ - G, 'store', { y: Y, ce: 4.0 }), R('wcf', '여자 화장실', D_ + G, IX, L_ + G, IZ, 'wet', { y: Y, ce: 4.0 }), R('wcm', '남자 화장실', fx, D_ - G, L_ + G, IZ, 'wet', { y: Y, ce: 4.0 }),
];
ROOMS.sort((a, b) => a.area - b.area);   // 조정실은 객석 안에 지은 방
const D1 = (c, id, o = {}) => dr(c, id, { y0: Y, y1: Y + 2.1, ...o });
export const WALLS = [
  { ax: 'x', at: P, a: -IZ, b: IZ, th: D.T, h: D.EAVE, big: 1, op: [dr(-9.4, 'wait', { into: -1, hinge: -1 }), { c: 0, w: 12.0, y0: SH, y1: 5.6, k: 'stage', id: 'stage' }, dr(9.4, 'dim', { into: -1, hinge: 1, leaf: 'S' })] },
  { ax: 'x', at: Rr, a: -IZ, b: IZ, th: D.T, h: D.EAVE, big: 1, op: [D1(-3.85, 'lobA', { k: 'dbl', w: 1.8, into: 1 }), D1(3.85, 'lobB', { k: 'dbl', w: 1.8, into: 1 })] },
  { ax: 'z', at: -W_, a: -IX, b: P - BG, th: D.P, h: 7.2, op: [{ c: -12.2, w: 1.1, y0: SH, y1: SH + 2.15, k: 'pass', id: 'waitStg' }] }, { ax: 'z', at: W_, a: -IX, b: P - BG, th: D.P, h: 7.2, op: [{ c: -14.6, w: 1.1, y0: SH, y1: SH + 2.15, k: 'pass', id: 'propStg' }] },
  { ax: 'x', at: M_, a: W_ + G, b: IZ, th: D.P, h: 3.4, op: [dr(10.9, 'prop', { into: -1, hinge: 1, leaf: 'S' })] },
  { ax: 'x', at: bx, a: -bz - G, b: bz + G, th: D.P, h: 3.8, op: [{ c: 0, w: 3.6, y0: Y + 1.0, y1: Y + 2.0, k: 'iwin', id: 'booWin' }] }, { ax: 'z', at: -bz, a: bx + G, b: rx, th: D.P, h: 3.8, op: [D1(10.3, 'booth', { into: 1, hinge: 1 })] }, { ax: 'z', at: bz, a: bx + G, b: rx, th: D.P, h: 3.8, op: [] },
  { ax: 'z', at: -L_, a: fx, b: IX, th: D.P, h: 4.2, op: [D1(12.7, 'sto', { into: -1, hinge: -1 }), D1(15.2, 'off', { into: -1, hinge: 1 })] }, { ax: 'z', at: L_, a: fx, b: IX, th: D.P, h: 4.2, op: [D1(12.9, 'wcm', { into: 1, hinge: 1 }), D1(15.0, 'wcf', { into: 1, hinge: -1 })] },
  { ax: 'x', at: D_, a: -IZ, b: -L_ - G, th: D.P, h: 4.0, op: [] }, { ax: 'x', at: D_, a: L_ + G, b: IZ, th: D.P, h: 4.0, op: [] },
];
const win = (s, c, w, y0, y1, k = 'high') => ({ l: 0, s, c, w, y0, y1, k }), HX = [-4.0, -.2, 3.6, 7.4];
export const WINS = [...HX.map(c => win('N', c, 2.4, 4.3, 6.0)), ...HX.map(c => win('S', c, 2.4, 4.3, 6.0)), win('E', -3.3, 1.8, 2.1, 3.9, 'std'), win('E', 3.3, 1.8, 2.1, 3.9, 'std'), win('E', -8.4, 1.8, 2.1, 3.6, 'std'), win('E', 8.4, 1.4, 2.9, 3.6), win('S', 12.6, 1.2, 2.9, 3.6), win('N', 12.6, 1.2, 2.9, 3.6), win('N', -12.2, 1.8, 1.85, 2.6), win('S', -9.8, 1.4, 1.85, 2.6)];
export const EXTDOORS = [{ l: 0, s: 'E', c: 0, w: 2.0, h: 2.4, y: Y, k: 'main' }, { l: 0, s: 'N', c: -4.0, w: 1.72, h: 2.1, k: 'fire2', name: '비상구' }, { l: 0, s: 'S', c: -4.0, w: 1.72, h: 2.1, k: 'fire2', name: '비상구' }, { l: 0, s: 'W', c: 9.6, w: 1.72, h: 2.1, k: 'load', name: '소품실 반입문' }, { l: 0, s: 'W', c: -9.3, w: .95, h: 2.1, k: 'fire', name: '비상구' }];
export const COLS = [];
// 객석: 9단 (한 단 1.0m · 0.133m) + 뒤 통로. 블록 3 (10 · 12 · 10석) · 통로 4
export const SEATS = { x0: -1.6, run: 1.0, n: 9, rise: Y / 9, pitch: .55, blocks: [[-10.0, 10], [-3.3, 12], [4.5, 10]], ais: [[-4.5, -3.3], [3.3, 4.5]] };
export const tierH = i => +(SEATS.rise * (i + 1)).toFixed(3), tierX = i => SEATS.x0 + SEATS.run * i;
export const DECKS = [{ x1: -IX, x2: P + BG, z1: -W_, z2: W_, h: SH, m: 'stage' }, ...Array.from({ length: SEATS.n }, (_, i) => ({ x1: tierX(i), x2: i === SEATS.n - 1 ? Rr : tierX(i + 1), z1: -IZ, z2: IZ, h: tierH(i), m: 'CARPET', tier: 1 })), { x1: Rr, x2: IX, z1: -IZ, z2: IZ, h: Y, m: 'TERR' }];
const up = (n, f) => Array.from({ length: n }, (_, i) => f(i)), OUT = D.W / 2;
export const STEPS = [
  ...[-5.2, 5.2].flatMap(c => up(4, i => ({ x1: px + .27 * i, x2: px + .27 * (i + 1), z1: c - .6, z2: c + .6, h: SH * (4 - i) / 5, m: 'stage' }))),   // 객석 앞 → 무대
  ...up(4, i => ({ x1: -12.75, x2: -11.65, z1: -W_ - G - .27 * (i + 1), z2: -W_ - G - .27 * i, h: SH * (4 - i) / 5, m: 'stage' })), ...up(4, i => ({ x1: -15.15, x2: -14.05, z1: W_ + G + .27 * i, z2: W_ + G + .27 * (i + 1), h: SH * (4 - i) / 5, m: 'stage' })),   // 대기실 · 소품실 → 무대
  { x1: OUT, x2: OUT + 2.4, z1: -2.6, z2: 2.6, h: Y, m: 'GRANITE', y0: 0, out: 1 }, ...up(6, i => ({ x1: OUT + 2.4 + .30 * i, x2: OUT + 2.4 + .30 * (i + 1), z1: -2.6, z2: 2.6, h: Y * (6 - i) / 7, m: 'GRANITE', y0: 0, out: 1 })),   // 현관 계단
];
// 휠체어 경사로 (현관 남쪽, 1/8)
export const RAMP = { x1: OUT + .9, x2: OUT + 2.3, z1: 2.6, z2: 12.2, h: Y };
for (let i = 0; i < 12; i++) STEPS.push({ x1: RAMP.x1, x2: RAMP.x2, z1: RAMP.z1 + .8 * i, z2: RAMP.z1 + .8 * (i + 1), h: +(Y * (11.5 - i) / 12).toFixed(3), m: 'CONC', y0: 0, out: 1, ghost: 1 });
// 바깥 난간의 충돌 [x1, x2, z1, z2, 윗면] · 무대 뒷막 — 그림은 tools/tex/aud_extra.py 의 rail() · C02 천
const BARS = [[OUT + .12, OUT + 2.3, -2.57, -2.51, 2.15], [OUT + 2.31, OUT + 2.37, -2.57, -1.87, 2.15], [OUT + .12, OUT + .84, 2.51, 2.57, 2.15], ...[-2.46, 0, 2.46].map(z => [OUT + 2.55, OUT + 4.1, z - .03, z + .03, 1.98]), ...[RAMP.x1 + .05, RAMP.x2 - .05].map(x => [x - .03, x + .03, RAMP.z1 + .05, RAMP.z2 - .1, 2.05])];
export const VOIDS = [{ x1: -IX, x2: -IX + .38, z1: -6.9, z2: 6.9 }, ...BARS.map(([x1, x2, z1, z2, h]) => ({ x1, x2, z1, z2, o: { h } }))], LINES = [];
export const META = { id: 'aud', name: '대강당', title: '서린고등학교 대강당 재건축', sign: '대 강 당', signSub: 'AUDITORIUM · 서린고등학교', signH: .56, file: 'SM_FAC_AUD', ao: 'aud_ao', main: 'E', lineA: 0, fin: { floor: { mach: 'F05' } }, pil: { N: [-15.2, -7.5, -2.1, 1.7, 5.5, 9.6], S: [-15.2, -7.5, -2.1, 1.7, 5.5, 9.6], W: [-6.6, 0, 6.6], E: [-6.4, -4.96 + .1, 4.86, 6.4] }, down: [['N', -16.4, 8.1], ['N', 10.6, 8.1], ['S', -16.4, 8.1], ['S', 10.6, 8.1]],
  cams: [[[34, 7, 14], [6, 3, 0], 26], [[-30, 9, -26], [0, 3, 0], 26], [[8.1, 2.85, 7.6], [-9, 2.4, -1.5], 15], [[-6.6, 1.65, -10.6], [7, 1.6, 4], 15], [[-15.8, 2.6, 0], [6, 1.8, 0], 15], [[16.2, 2.85, -4.2], [11.6, 2.2, 3.6], 14], [[10.8, 2.85, 2.2], [8.7, 2.0, -.6], 13], [[-7.9, 1.65, -7.6], [-15, 1.3, -11], 14], [[-7.9, 1.65, 7.6], [-11.6, 1.3, 11], 14], [[-12.3, 1.65, 11.4], [-16.4, 1.2, 7.6], 14], [[14.4, 2.85, -5.4], [16, 2.0, -11], 14]],
  cutX: -2.0, cutZ: 0, scale: '1/200', note: '객석 288석 (10 · 12 · 10 × 9줄) · 단 높이 133 × 9 = 로비와 객석 앞의 1,200 차이 · 무대 +950 · 무대 앞 너비 12m',
  noteK: '객석 의자는 바닥 고정식 접이 의자 · 조정실은 객석 뒤 가운데에서 무대를 곧게 본다 · 큰 물건은 서쪽 반입문 → 소품실 → 무대', noteP: '파랑 = 급수 (화장실) · 갈색 점선 = 배수', noteF: '차 = 차동식 · 정 = 정온식 (화장실) · 연 = 연기식 (무대 · 조광실 · 소품실) · ▲ 소화기 · ■ 옥내소화전 + 발신기 (반경 25m) · ◆ 비상조명등 · 수신기는 관리실' };
export const NAMES = { ASEA: '객석 의자', ASED: '객석 의자', PODM: '연단', GPNO: '그랜드 피아노', GCUR: '무대 막', PASP: '스피커', WEDG: '모니터 스피커', SRCK: '음향 랙', CTAB: '접이책상', FCHR: '접의자', INFO: '안내대', BNCH: '긴 의자', TROP: '트로피장', KSH1: '선반', RKS1: '중량 선반', DLK: '사물함', VNTY: '세면대', DESK: '책상', CABG: '서류함', sf_sofa: '소파', HYDB: '소화전', FRCV: '화재 수신기', BROOM: '청소도구함', MOPB: '걸레통' };

// ── 기구 · 가구 ── 크기 [폭, 깊이, 높이] (정면 +z)
export const SZ = { ASEA: [.55, .42, 1.06], ASED: [.06, .40, .64], PODM: [.90, .55, 1.2], GPNO: [1.54, 2.08, .95], GCUR: [3.4, .32, 4.3], GVAL: [12.6, .30, .9], PASP: [.66, .60, 1.6], WEDG: [.61, .40, .34], SRCK: [.60, .65, 1.9], CTAB: [1.80, .75, .74], FCHR: [.44, .47, .81], INFO: [1.84, .70, 1.23], BNCH: [1.5, .33, .55], KSH1: [1.20, .50, 1.85], RKS1: [1.80, .61, 2.0], DLK: [.40, .50, 1.8], VNTY: [1.61, .55, .96], UMBR: [.31, .31, .83], MOPB: [.63, .43, 1.4] };
const K = kit(ROOMS, SZ), { put, at, side, hang, room, stalls } = K; export const KIT = K.KIT; export const roomAt = K.roomAt; export { room };
{ // 객석: 줄마다 의자 + 통로 쪽 끝 옆판. 충돌은 등받이 두께만 (줄 사이로 걸어 들어가 앉는다)
  for (let i = 0; i < SEATS.n; i++) SEATS.blocks.forEach(([z0, n], b) => { const x = tierX(i) + .70, y = tierH(i); for (let k = 0; k < n; k++) put(Fa('ASEA'), x, z0 + SEATS.pitch * (k + .5), -HP, { r: null, y, ...(k % 3 === 1 ? { sit: 1 } : {}), ...(i === 4 && b === 1 && k === 4 ? { t: 'seat' } : i === 0 && b === 1 && k === 7 ? { t: 'seatF' } : i === 8 && b === 0 && k === 4 ? { t: 'seatR' } : {}), ...(k ? {} : { cs: [[-.10, .20, -SEATS.pitch / 2, SEATS.pitch * (n - .5), .85]] }) }); put(Fa('ASED'), x, z0 + SEATS.pitch * (n + .5), -HP, { r: null, y }); });
  for (const s of [-1, 1]) put(Fa('PASP'), px + .42, s * 6.92, HP + s * .28, { r: 'hall', c: [.33, .34, 1.6], t: s < 0 ? 'pasp' : 'paspB' }); at('CTAB', -4.2, 0, HP, 'judge', { r: 'hall' }); at('FCHR', -3.55, -.45, -HP + .1, '', { r: 'hall' }); at('FCHR', -3.50, .5, -HP - .2, '', { r: 'hall' });
  for (const [s, x] of [['N', 1.7], ['N', 9.0 + .2], ['S', 1.7], ['S', 9.2]]) { const z = s === 'N' ? -IZ : IZ; hang(Gd('WFAN'), 'hall', s, x, x > 5 ? 3.9 : 3.3, 'afan' + s + (x > 5 ? 2 : 1), { n: .05 }); put(Gd('WFANB'), x, z + (s === 'N' ? .264 : -.264), RY[s], { r: null, y: x > 5 ? 3.9 : 3.3 }); }
  hang(Fa('EMLT'), 'hall', 'N', -2.4, 2.4, 'emltA'); hang(Fa('EMLT'), 'hall', 'S', -2.4, 2.4, 'emltB'); hang(Fa('EMLT'), 'hall', 'E', -5.4, Y + 2.4, 'emltC'); hang(Fa('EMLT'), 'hall', 'E', 5.4, Y + 2.4, 'emltD'); }
{ // 무대: 막 · 연단 · 피아노 · 마이크 · 모니터 스피커 · 조명 바
  put(Fa('GCUR'), P - BG - .36, -4.35, HP, { r: 'stg', t: 'curtL' }); put(Fa('GCUR'), P - BG - .36, 4.35, HP, { r: 'stg', t: 'curtR' }); put(Fa('GVAL'), P - BG - .12, 0, HP, { r: 'stg', y: 3.75 });
  at('PODM', -9.3, 1.6, HP, 'podm'); at('GPNO', -12.6, -4.4, HP, 'gpno'); at('FCHR', -11.1, 3.4, HP + .3, 'chairS'); at('FCHR', -11.5, 4.1, HP - .1, ''); at('FCHR', -11.9, 4.8, HP + .2, ''); for (const [z, r] of [[-1.7, .2], [-.8, -.1], [3.0, -.3]]) put(Rm('MSTD'), -10.6, z, HP + r, { r: 'stg', ...(z === -.8 ? { t: 'mstd' } : {}) }); for (const z of [-1.2, .2]) put(Rm('MIC'), -9.2, z, HP, { r: 'stg', ...(z > 0 ? { t: 'micS' } : {}) }); for (const z of [-2.6, 3.6]) put(Fa('WEDG'), -8.42, z, -HP, { r: 'stg', ...(z > 0 ? { t: 'wedg' } : {}) });
  for (const x of [-8.6, -11.4, -14.0]) for (const z of [-4.8, -2.4, 0, 2.4, 4.8]) put(Fa('PARL'), x, z, x < -13 ? -HP : HP, { r: 'stg', y: 4.90, ...(x === -11.4 && z === 0 ? { t: 'parl' } : {}) }); }
{ // 조정실 (객석 뒤): 믹서 · 조명 조작대 · 음향 랙 · 녹음 테이프 선반
  side('CTAB', 'booth', 'W', -.98, ''); side('CTAB', 'booth', 'W', .98, ''); put(Fa('MIXR'), bx + G + .42, -.98, HP, { r: 'booth', y: .742, t: 'mixr' }); put(Fa('MIXR'), bx + G + .40, .86, HP, { r: 'booth', y: .742, v: [.62, .9, .85], t: 'dimd' }); at('FCHR', 9.64, -.9, -HP + .15, ''); at('FCHR', 9.68, .85, -HP - .1, ''); side('SRCK', 'booth', 'S', 10.72, 'srck'); side('KSH1', 'booth', 'S', 9.78, 'tapesA'); }
{ // 출연자 대기실: 분장 거울 · 접의자 · 사물함 · 소파
  for (const x of [-15.3, -13.4]) { side('CTAB', 'wait', 'N', x, x < -14 ? 'makeup' : ''); hang(Fa('MIRR'), 'wait', 'N', x, 1.0, x < -14 ? 'mirA' : 'mirB', { v: [1.6, 1.1, 1] }); at('FCHR', x + .2, -IZ + 1.12, PI, ''); } put('sf_sofa', -9.6, -IZ + .49, 0, { r: 'wait', c: [.95, .42, .8], t: 'sofaA' }); for (let i = 0; i < 4; i++) side('DLK', 'wait', 'S', -10.75 + i * .41, i === 1 ? 'lockA' : ''); hang('sf_bulletin_board', 'wait', 'S', -15.3, 1.5, 'cue', { n: .045 }); hang(Fa('EMLT'), 'wait', 'S', -13.6, 2.6, 'emltE'); put(Rm('BIN'), -16.4, -7.5, HP, { r: 'wait', c: [.21, .19, .71] }); }
{ // 조광실 (분전반 · 조광기) · 소품실
  side('SRCK', 'dim', 'S', -10.9, 'dimr'); side('SRCK', 'dim', 'S', -10.2, ''); side('KSH1', 'dim', 'N', -9.4 - .1, 'gel'); hang(Fa('EMLT'), 'dim', 'E', 8.3, 2.5, 'emltF');
  side('RKS1', 'prop', 'S', -15.8, 'propA'); side('RKS1', 'prop', 'S', -13.95, 'propB'); put(Rm('BROOM'), -12.32, 7.9, -HP, { r: 'prop', c: [.27, .28, 1.75], t: 'broom' }); for (let i = 0; i < 4; i++) at('FCHR', -12.45, 8.75 + i * .10, PI, '', { v: [1, 1, .18], c: i ? undefined : [.24, .22, .81], cz: .15 })   /* 접어서 세워 둔 의자 */; }
{ // 로비
  put(Rm('TROP'), fx + .23, 0, HP, { r: 'lobby', c: [.21, 1.1, 2.06], t: 'trop' }); at('INFO', 16.2, -2.0 - .4, -HP, 'desk'); at('BNCH', 16.45, 3.2, -HP, 'benchA'); hang('sf_bulletin_board', 'lobby', 'N', 14.0 - .05, 1.55, 'boardA', { n: .045 }); at('UMBR', 16.45, 1.55, 0, 'umbA'); put('sf_water_cooler', 14.0, L_ - G - .26, PI, { r: 'lobby', c: [.22, .26, 1.32], t: 'waterA' }); put('potted_plant_04', 16.4, 4.55, 0, { r: 'lobby', c: [.22, .22, .8], v: [2.6, 2.6, 2.6] }); hang(Fa('EMLT'), 'lobby', 'E', 1.45, 2.35, 'emltG'); }
{ // 관리실 · 의자 창고 · 화장실
  const r = room('off'); put(St('DESK'), IX - .39, -8.4, -HP, { r: 'off', c: [.35, .60, .74], t: 'adesk' }); put(St('CHAIR'), IX - 1.25, -8.35, HP, { r: 'off', c: [.24, .24, .9] }); put(St('PC'), IX - .38, -8.1, -HP, { r: 'off', y: .744, t: 'pcA', v: [.86, .86, .86] }); put(St('PHONE'), IX - .36, -8.85, -HP, { r: 'off', y: .744, t: 'phoneA' }); put(St('CABG'), 14.55, -IZ + .235, 0, { r: 'off', c: [.45, .225, 1.9], t: 'filesA' }); side('DLK', 'off', 'N', 15.35, 'lockM'); hang(Fa('WBRD'), 'off', 'W', -7.6, 1.6, 'planA', { v: [.62, .75, 1] });
  side('RKS1', 'sto', 'N', 12.4, 'rackA'); for (const [x, z0] of [[11.62, -10.4], [13.62, -10.4]]) for (let i = 0; i < 12; i++) at('FCHR', x, z0 + i * .11, 0, i === 5 && x < 12 ? 'chairs' : '', { v: [1, 1, .18], c: i ? undefined : [.24, .72, .81], cz: .60 }); at('MOPB', 13.55, -7.3, -HP, 'mopA', { r: 'sto' });
  for (const [id, men] of [['wcm', 1], ['wcf', 0]]) { const s = men ? 'W' : 'E', o = men ? 'E' : 'W', q = room(id); stalls(id, s, IZ - .50, 3, -1); if (men) for (const z of [9.5, 8.75]) hang(Fa('URIN'), id, o, z, 0, 'urin' + z, { c: [.17, .2, 1.1], cx: -.17 }); side('VNTY', id, men ? 'E' : 'W', 6.95, 'lav' + id); hang(Fa('MIRR'), id, men ? 'E' : 'W', 6.95, 1.15, 'mir' + id, { v: [1.1, .9, 1] }); hang(Fa('TOWL'), id, men ? 'E' : 'W', 8.07, 1.4, 'tow' + id); } }
// 소화기 (보행거리 20m 안)
export const EXTS = [[-6.2, -IZ + .16, 0], [-6.2, IZ - .16, PI], [rx - .16, -7.2, -HP], [rx - .16, 7.2, -HP], [P - BG - .18, 7.35 + .0, -HP], [-10.4, -W_ + G + .16, 0], [fx + .16, -4.75 + 3.0, HP], [IX - .16, -5.9, -HP], [-8.05, -IZ + .16, 0]].map(([x, z, ry]) => [0, x, z, ry]);
for (const [, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', x, z, ry, { t: 'ext', ...(x > 10 && x < 11.1 ? { r: null, y: Y } : {}) });
// 옥내소화전 2 (어디서나 25m 안): 객석 앞 남쪽 벽 · 로비 북쪽 끝
export const HYDRANT = [[0, px + .004, 7.95, HP], [0, fx + .004, 1.9 - .15, HP]];
HYDRANT.forEach(([, x, z, ry], i) => { const ns = Math.abs(Math.cos(ry)) > .5, s = Math.sign(ns ? Math.cos(ry) : Math.sin(ry)), r = i ? 'lobby' : 'hall'; put(Fa('HYDB'), x, z, ry, { r, c: ns ? [.35, .11, 1.5] : [.11, .35, 1.5], ...(ns ? { cz: s * .10 } : { cx: s * .10 }), t: 'hyd' + i }); const [a, b] = local(x, z, ry, -.33, .19); put(Fa('HYDD'), a, b, ry, { r, t: 'hydd' + i }); });
export const YARD = null;

// ── 전기 ── 분전반 2 (조광실 동쪽 벽): LP-1 전등 · 전열 / LP-2 객석 조광 · 무대 조명 · 음향
export const PANEL_AT = { 'LP-1': [P - BG - .004, 10.5, -HP, 0], 'LP-2': [P - BG - .004, 11.25, -HP, 0] };
export const PANELS = [
  { id: 'LP-1', name: 'LP-1 (전등 · 전열)', lvl: 0, main: 'ELB 4P 75A', rows: [['L1', '로비 · 관리실 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L2', '화장실 전등', 20, 'ELB', 2.5, '방습형'], ['L3', '대기실 · 소품실 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['R1', '로비 · 관리실 콘센트', 20, 'ELB', 2.5, '접지'], ['R2', '객석 · 무대 콘센트', 20, 'ELB', 2.5, '접지'], ['R3', '대기실 · 소품실 콘센트', 20, 'ELB', 2.5, '접지'], ['EM', '유도등 · 비상조명 · 수신기', 20, 'ELB', 2.5, '내열전선 HFIX'], ['SP', '예비', 20, 'ELB', 2.5, '']] },
  { id: 'LP-2', name: 'LP-2 (객석 · 무대)', lvl: 0, main: 'MCCB 4P 100A', rows: [['H1', '객석등 (앞)', 20, 'ELB', 4, '조광기 경유'], ['H2', '객석등 (가운데)', 20, 'ELB', 4, '조광기 경유'], ['H3', '객석등 (뒤)', 20, 'ELB', 4, '조광기 경유'], ['S1', '무대 작업등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['S2', '무대 조명 (조광기)', 50, 'ELB', 10, '3상 · 파라이트 15'], ['A1', '음향 · 조정실', 20, 'ELB', 2.5, '접지 전용'], ['F1', '벽 선풍기', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['SP', '예비', 30, 'ELB', 4, '']] }];
export const LOADS = { 'LP-2': { S2: 7500, A1: 1800, F1: 400 } };   // VA
Object.entries(PANEL_AT).forEach(([id, [x, z, ry]], i) => { put(Fa('LPNO'), x, z, ry, { r: 'dim', y: 1.05, c: [.10, .27, .85], cx: -.08, t: 'lpnl' + i }); const [a, b] = local(x, z, ry, -.25, .14); put(Fa('LPND'), a, b, ry, { r: 'dim', y: 1.05, t: 'lpnd' + i }); });
const L = (id, name, br, lamps, sw, o = {}) => ({ id, name, lvl: 0, br, lamps, sw, ...o }), LZ = [-8.4, -4.2, 0, 4.2, 8.4];
export const LIGHTS = [
  L('seatA', '객석등 (앞)', 'H1', grid([-5.6, -2.4], LZ), [rx - .008, -5.05, -HP], { y: 7.15 }), L('seatB', '객석등 (가운데)', 'H2', grid([.9, 4.1], LZ), [rx - .008, -5.25 + .02, -HP], { y: 7.15 }), L('seatC', '객석등 (뒤)', 'H3', grid([7.2], LZ), [rx - .008, 5.05, -HP], { y: 7.15 }),
  L('stage', '무대 작업등', 'S1', grid([-9.8, -13.6], [-3.6, 0, 3.6]), [P - BG - .008, -6.75, -HP], { y: 6.85 }), L('booth', '조정실', 'A1', [[10.0, 0, 0]], [bx + G + .008, -2.3, HP], { y: 3.75 }), L('wait', '대기실', 'L3', [[-14.4, -9.4, 0], [-10.2, -9.4, 0]], [P - BG - .008, -10.05, -HP], { y: 3.35 }), L('dim', '조광실', 'L3', [[-9.7, 9.4, 0]], [P - BG - .008, 8.75, -HP], { y: 3.35 }), L('prop', '소품실', 'L3', [[-14.4, 9.8, 0]], [M_ - G - .008, 10.25, -HP], { y: 3.35 }),
  L('lobby', '현관 로비', 'L1', [[14.0, -2.6, 0], [14.0, 2.6, 0]], [IX - .008, 1.95, -HP], { y: 4.15 }), L('off', '관리실', 'L1', [[15.4, -8.4, 1]], [15.88, -L_ - G - .008, PI], { y: 3.95 }), L('sto', '의자 창고', 'L1', [[12.6, -8.4, 1]], [13.38, -L_ - G - .008, PI], { y: 3.95 }), L('wcm', '남자 화장실', 'L2', [[12.6, 8.4, 1]], [13.58, L_ + G + .008, 0], { y: 3.95 }), L('wcf', '여자 화장실', 'L2', [[15.4, 8.4, 1]], [15.72, L_ + G + .008, 0], { y: 3.95 }),
];
export const OUTLETS = [[IX - .008, -9.4, -HP, 'R1'], [fx + .008, -1.35, HP, 'R1'], [-1.0 + .2, -IZ + .008, 0, 'R2'], [px + .008, 6.2, HP, 'R2'], [-IX + .008, -2.0, HP, 'R2'], [-IX + .008, 3.0, HP, 'R2'], [-14.35, -IZ + .008, 0, 'R3'], [-11.3, -IZ + .008, 0, 'R3'], [-IX + .008, 8.2, HP, 'R3'], [rx - .008, -1.6, -HP, 'A1']].map(([x, z, ry, br]) => [0, x, z, ry, br]);
OUTLETS.forEach(([, x, z, ry]) => put(Fa('WOUT'), x, z, ry, { y: .35 }));
// ── 소방 ──
export const DETECT = [...grid([-4.4, 1.8, 8.0], [-6.3, 0, 6.3]).map(([x, z]) => [0, x, z, 'dif', 7.199]), ...[[-11.7, -2.2, 'smk', 6.899], [-11.7, 2.2, 'smk', 6.899], [-12.2, -9.6, 'dif', 3.399], [-8.6, 9.4, 'smk', 3.399], [-13.2, 9.6, 'smk', 3.399], [9.4, 1.6, 'smk', 3.799], [12.8, 0, 'dif', 4.199], [15.4, -6.6, 'dif', 3.999], [12.6, -6.4, 'smk', 3.999], [12.9, 6.6, 'fix', 3.999], [15.2, 6.6, 'fix', 3.999]].map(([x, z, k, y]) => [0, x, z, k, y])];
DETECT.forEach(([, x, z, k, y]) => put(Fa({ dif: 'FIXD', fix: 'HETD', smk: 'SMKD' }[k]), x, z, 0, { r: null, y }));
export const EXITS = [[0, IX - .02, 0, Y + 2.62, -HP], [0, -4.0, -IZ + .02, 2.36, 0], [0, -4.0, IZ - .02, 2.36, PI], [0, rx - .02, -3.85, Y + 2.36, -HP], [0, rx - .02, 3.85, Y + 2.36, -HP], [0, -IX + .02, 9.6, 2.36, HP], [0, -IX + .02, -9.3, 2.36, HP]];
export const GUIDES = [[0, 4.6 + .9, -IZ + .02, 2.6, 0, -1], [0, 5.5, IZ - .02, 2.6, PI, 1]];
EXITS.concat(GUIDES).forEach(([, x, z, y, ry, d]) => put(Fa(d ? d > 0 ? 'EXLR' : 'EXLL' : 'EXLD'), x, z, ry, { r: null, y }));
export const EMLS = KIT.filter(k => /_EMLT$/.test(k.m)).map(k => [0, k.x, k.z, k.ry]);
put(Fa('FRCV'), D_ + G + .004, -9.4, HP, { r: 'off', y: 1.02, c: [.10, .30, .8], cx: .09, t: 'recvA' });
// ── 급수 · 배수 ── 남쪽 인입 → 화장실 두 곳
export const FIXTURES = [{ id: 'wcm', x: D_ - G - .1, z: 6.95, c: 1, h: 0 }, { id: 'wcf', x: D_ + G + .1, z: 6.95, c: 1, h: 0 }];
export const PIPES = [{ k: 'cold', id: 'A', pts: [[13.80, .9, IZ - .10], [13.80, 3.86, IZ - .10], [13.80, 3.86, 7.80], [13.84, Y + .75, 7.80], [13.84, Y + .75, 6.95]] }, { k: 'cold', id: 'A1', pts: [[D_ + G + .11, Y + .9, IZ - .10], [D_ + G + .11, 3.86, IZ - .10], [D_ + G + .11, 3.86, 7.80], [D_ + G + .10, Y + .75, 7.80], [D_ + G + .10, Y + .75, 6.95]] }];
export const DRAINS = [[13.0, 8.9], [15.3, 8.9]]; for (const [x, z] of DRAINS) put(Fa('KFDR'), x, z);
export const WATER = { manhole: [14.4, 12.9], meter: [12.9, 12.6] };
// 조사 지점 · 장치 자리 (옛 대강당 좌표 대신): [x, z, 높이]
export const ANCHORS = {
  enter: [15.4, .0], out: [22.2, 0], lectern: [-8.35, 1.6, SH + 1.10], lecternAt: [-9.3, 1.6], tag: [2.75, -.2, tierH(4) + .02], tape04: [9.18, 1.66, Y + .76], curtain: [-8.15, -5.2, SH], mixer: [9.75, -.98, Y], auditor: [bx + G + .42, -.10, Y + .76], cam: [rx - .35, IZ - .35, 6.2], stage: [-11.0, 0, SH], guard: [-5.6, 0], search: [[-13.0, -10.3], [12.6, -9.6], [-14.6, 10.7]],
};
// 그 자리 바닥 높이 (객석은 단마다 다르다)
export const floorY = (x, z) => { const r = roomAt(x, z) || roomAt(x, z, .25); return !r ? (x > LN.R ? Y : 0) : r.id !== 'hall' ? r.y || 0 : x < SEATS.x0 ? 0 : x > LN.R ? Y : tierH(Math.min(SEATS.n - 1, Math.floor((x - SEATS.x0) / SEATS.run))); };
