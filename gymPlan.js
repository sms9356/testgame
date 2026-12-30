// 체육관 재건축 설계 데이터 (v562) — 건축 · 기구 · 전기 · 소방 · 급배수를 한 벌로 적고 CAD(tools/cad/hall_cad.py) · 블렌더(tools/tex/hall_shell.py) · 게임(hallBuild.js)이 함께 쓴다
//   28 × 40m · 큰 홀(농구 28 × 15 한 면, 처마 7.0 · 용마루 8.9m 아치 지붕) + 서쪽 낮은 날개(현관 로비 · 체육교사실 · 화장실 · 탈의실 · 기구실). 북쪽 = 무대 · 조정실
//   현관은 서쪽 (동편 대로). 기구실 바닥 점검구 아래로 수영장 기계실 ↔ 본관 지하 펌프실을 잇는 공동구가 지나간다 (이야기: 강태식이 여기서 두드리는 소리를 들었다)
import { PI, HP, RY, Fa, St, Gd, Rm, site, mkRoom as R, dr, grid, kit, local } from './hallKit.js?v=575';
export const SITE = Object.freeze({ cx: 90, cz: -30, W: 28, D: 40 });
const S_ = site(SITE); export const inGym = S_.inside, siteAt = S_.at;
export const D = Object.freeze({ W: 28, D: 40, T: .24, P: .12, LIN: 0, FH: 3.6, CEIL: 3.0, H: 3.5, DADO: 1.2, DOOR: .9, DOORH: 2.1, EAVE: 7.0, RIDGE: 8.9 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, G = D.P / 2, BG = D.T / 2;
export const LN = Object.freeze({ B: -7.8, T: -14.2, z1: 11.4, z2: 6.0, z3: 2.5, z4: -1.0, z5: -5.6, a: -4.05, b: 9.85, SH: 1.0 });   // B 홀 | 날개 · T 무대 앞벽 · SH 무대 높이
const { B, T, z1, z2, z3, z4, z5, a: xa, b: xb, SH } = LN, hx1 = B + BG, wx2 = B - BG;
const TR = [-10.4, -4.6, 1.2, 7.0, 12.8, 18.4];   // 지붕 트러스 자리 (z) · 높은 창은 그 사이
export const VOL = [{ id: 'hall', x1: B - BG, x2: 14, z1: -20, z2: 20, h: D.EAVE, rise: D.RIDGE - D.EAVE, roof: 'arch', chord: 6.88, corbel: 6.2, truss: TR }, { id: 'wing', x1: -14, x2: B - BG, z1: -20, z2: 20, h: D.H, roof: 'flat' }];
export const ROOMS = [
  R('hall', '체육관', hx1, IX, T + BG, IZ, 'court', { ce: D.EAVE, arch: 1 }),
  R('stg', '무대', xa + G, xb - G, -IZ, T - BG, 'stage', { y: SH, ce: 5.9 }), R('swg', '무대 옆방', hx1, xa - G, -IZ, T - BG, 'store'), R('ctl', '방송 · 조명 조정실', xb + G, IX, -IZ, T - BG, 'off', { y: SH, ce: 3.8 }),
  R('lobby', '현관 로비', -IX, wx2, z1 + G, IZ, 'lobby'), R('pe', '체육교사실', -IX, wx2, z2 + G, z1 - G, 'off'), R('wcm', '남자 화장실', -IX, wx2, z3 + G, z2 - G, 'wet'), R('wcf', '여자 화장실', -IX, wx2, z4 + G, z3 - G, 'wet'),
  R('chg', '탈의실', -IX, wx2, z5 + G, z4 - G, 'wet'), R('sto', '기구실', -IX, wx2, -IZ, z5 - G, 'store'),
];
// 홀 농구장 (라인: 블렌더가 바닥에 칠한다)
export const COURT = { cx: 1.4, cz: 3.0, W: 15 - 1, L: 28 - 1, board: 1.2, three: 6.25 };
export const LINES = [];   // 바닥 선: [[x, z], …] — 앞 9개 농구(흰색), 뒤 3개 배구(파랑)
const TOP = D.EAVE;
export const WALLS = [
  { ax: 'x', at: B, a: -IZ, b: IZ, th: D.T, h: TOP, big: 1, op: [dr(15.3, 'lobHall', { k: 'dbl', w: 1.8, y1: 2.2, into: 1, leaf: 'S' }), dr(10.55, 'peHall', { into: -1, hinge: -1 }), { c: 8.1, w: 2.0, y0: 1.05, y1: 2.0, k: 'iwin', id: 'peWin' }, dr(5.25, 'wcm', { into: -1, hinge: 1 }), dr(1.75, 'wcf', { into: -1, hinge: 1 }), dr(-1.75, 'chg', { into: -1, hinge: 1 }), { c: -9.4, w: 2.6, y0: 0, y1: 2.5, k: 'shut', id: 'stoSh' },
    ...[-7.5, -1.7, 4.1, 9.9, 15.6].map(c => ({ c, w: 3.6, y0: 4.55, y1: 5.95, k: 'clere', id: 'cl' + c }))] },
  { ax: 'z', at: T, a: hx1, b: IX, th: D.T, h: TOP, big: 1, op: [dr(-5.95, 'swg', { into: -1, hinge: -1 }), { c: 2.9, w: 12.4, y0: SH, y1: 5.3, k: 'stage', id: 'stage' }, { c: 11.8, w: 2.4, y0: 2.0, y1: 3.1, k: 'iwin', id: 'ctlWin' }] },
  { ax: 'x', at: xa, a: -IZ, b: T - BG, th: D.P, h: TOP, op: [{ c: -17.7, w: 1.1, y0: SH, y1: SH + 2.15, k: 'pass', id: 'swgStg' }] }, { ax: 'x', at: xb, a: -IZ, b: T - BG, th: D.P, h: TOP, op: [dr(-15.6, 'ctl', { y0: SH, y1: SH + 2.1, into: 1, hinge: 1 })] },
  { ax: 'z', at: z1, a: -IX, b: wx2, th: D.P, h: D.CEIL, op: [dr(-9.2, 'pe', { into: -1, hinge: 1 }), { c: -11.7, w: 1.5, y0: 1.1, y1: 2.0, k: 'iwin', id: 'peLob' }] }, { ax: 'z', at: z2, a: -IX, b: wx2, th: D.P, h: D.CEIL, op: [] }, { ax: 'z', at: z3, a: -IX, b: wx2, th: D.P, h: D.CEIL, op: [] },
  { ax: 'z', at: z4, a: -IX, b: wx2, th: D.P, h: D.CEIL, op: [] }, { ax: 'z', at: z5, a: -IX, b: wx2, th: D.P, h: D.CEIL, op: [] },
];
const win = (s, c, w, y0 = .95, y1 = 2.5) => ({ l: 0, s, c, w, y0, y1, k: 'std' }), high = (s, c, w, y0 = 1.85, y1 = 2.5) => ({ l: 0, s, c, w, y0, y1, k: 'high' });
export const WINS = [win('W', 18.25, 1.8), win('W', 8.7, 2.4), high('W', 4.25, 1.6), high('W', .75, 1.6), high('W', -3.3, 2.0), high('W', -8.2, 2.2), high('W', -12.4, 2.2), ...[-7.5, -1.7, 4.1, 9.9, 15.6].map(c => high('E', c, 3.8, 3.7, 5.7)), high('S', -3.6, 3.4, 3.7, 5.7), high('S', 9.4, 3.4, 3.7, 5.7)];
export const EXTDOORS = [{ l: 0, s: 'W', c: 15.3, w: 2.0, h: 2.4, k: 'main' }, { l: 0, s: 'S', c: 2.9, w: 1.72, h: 2.1, k: 'fire2', name: '비상구' }, { l: 0, s: 'E', c: 17.6, w: 1.72, h: 2.1, k: 'fire2', name: '비상구' }, { l: 0, s: 'W', c: -16.6, w: 1.72, h: 2.1, k: 'load', name: '기구실 반입문' }, { l: 0, s: 'N', c: -5.9, w: .95, h: 2.1, k: 'fire', name: '비상구' }];
export const COLS = [];
// 관중석: 동쪽 벽을 따라 콘크리트 4단 · 통로 2 (반 단 디딤) · 접이 좌석 13 × 3 × 4 = 156석. 코트 옆줄에서 1.96m 띄운다
export const STAND = { x0: IX - 3.4, z1: -10.9, z2: 11.3, rise: .40, first: 1.0, run: .80, tiers: 4, ais: [[-4.15, -3.05], [3.45, 4.55]], blocks: [-10.65, -3.05, 4.55], seats: 13, pitch: .50 };
const tx = i => i === 0 ? STAND.x0 : STAND.x0 + STAND.first + STAND.run * (i - 1), HS = .35;   // 단 앞선 · 반 단 디딤 폭
export const tierX = tx;
const standDeck = () => { const S = STAND, out = [], seg = []; let a = S.z1; for (const [p, q] of S.ais) { seg.push([a, p, 0], [p, q, 1]); a = q; } seg.push([a, S.z2, 0]);
  for (const [z1, z2, ais] of seg) for (let i = 0; i < S.tiers; i++) { const x1 = tx(i), x2 = i === S.tiers - 1 ? IX : tx(i + 1), h = S.rise * (i + 1), o = { z1, z2, m: 'CONC', stand: 1 }; if (!ais) out.push({ x1, x2, h: +h.toFixed(2), ...o }); else out.push({ x1, x2: x1 + HS, h: +(h - S.rise / 2).toFixed(2), half: 1, ...o }, { x1: x1 + HS, x2, h: +h.toFixed(2), ...o }); }
  return out; };
export const DECKS = [{ x1: xa, x2: xb, z1: -IZ, z2: T + BG, h: SH, m: 'stage' }, { x1: xb, x2: IX, z1: -IZ, z2: T - BG, h: SH, m: 'off' }, ...standDeck()];
// 난간 충돌: 앞 난간(통로에서 끊긴다) · 양끝 난간
export const VOIDS = [...[[STAND.z1, -4.15], [-3.05, 3.45], [4.55, STAND.z2]].map(([z1, z2]) => ({ x1: STAND.x0, x2: STAND.x0 + .08, z1, z2, o: { h: 1.30 } })), ...[STAND.z1, STAND.z2 - .06].map(z => ({ x1: STAND.x0, x2: IX, z1: z, z2: z + .06, o: { h: 2.6 } }))];
const flight = (cx, w, z0, dir, n, h, tr = .27) => Array.from({ length: n }, (_, i) => ({ x1: cx - w / 2, x2: cx + w / 2, z1: Math.min(z0 + dir * tr * i, z0 + dir * tr * (i + 1)), z2: Math.max(z0 + dir * tr * i, z0 + dir * tr * (i + 1)), h: h * (n - i) / (n + 1), m: 'stage' }));
const flightX = (cz, w, x0, dir, n, h, tr = .27) => Array.from({ length: n }, (_, i) => ({ z1: cz - w / 2, z2: cz + w / 2, x1: Math.min(x0 + dir * tr * i, x0 + dir * tr * (i + 1)), x2: Math.max(x0 + dir * tr * i, x0 + dir * tr * (i + 1)), h: h * (n - i) / (n + 1), m: 'stage' }));
export const STEPS = [...flight(-2.35, 1.2, T + BG, 1, 5, SH), ...flight(8.15, 1.2, T + BG, 1, 5, SH), ...flightX(-17.7, 1.2, xa - G, -1, 5, SH)];
export const META = { id: 'gym', name: '체육관', title: '서린고등학교 체육관 재건축', sign: '체 육 관', signSub: 'GYMNASIUM · 서린고등학교', file: 'SM_FAC_GYM', ao: 'gym_ao', main: 'W', guard: 1, lineA: 9, gable: [[20 - D.T, -1], [T + BG, 1]], pil: { E: TR, S: [-7.6, .6, 5.4, 13.6], N: [-7.6, -1.5, 5.0, 13.6], W: [-19.8, -10.2, -5.6, 2.5, 6.0, 11.4] }, down: [['E', -17.0, 6.9], ['E', 4.1 + 2.5, 6.9], ['E', 19.6, 6.9], ['W', -19.3, 3.4], ['W', 11.9, 3.4]],
  cams: [[[-32, 7, 26], [-4, 3, 0], 26], [[32, 8, 24], [0, 3, 0], 26], [[-6.6, 1.65, 18.6], [6, 2.6, -10], 16], [[12.6, 1.65, -12.6], [-3, 2.4, 12], 16], [[2.9, 2.65, -18.6], [2.9, 2.2, 10], 16], [[-8.4, 1.65, 19.2], [-13, 1.2, 12], 16], [[-8.5, 1.65, 6.6], [-12.6, 1.0, 10], 15], [[-8.4, 1.65, -6.4], [-12.6, .9, -16], 15], [[-8.4, 1.65, 3.2], [-13, 1.0, 5.4], 14], [[-8.4, 1.65, -1.6], [-13, 1.0, -5], 14], [[13.4, 2.65, -19.3], [10.6, 1.8, -14.4], 14]],
  cutX: 2.4, cutZ: 3.0, scale: '1/200', note: '농구 한 면(28 × 15m 안쪽 27 × 14) · 고정 관중석 4단 156석 · 무대 +1,000 · 기구 반입: 서쪽 반입문 → 기구실 → 셔터 → 홀',
  noteK: '농구대는 천장 매달림식 (백보드 아래 2.9m) · 늑목과 벽 패드는 벽에 고정 · 기구실 바닥 점검구 아래 = 공동구 환기', noteP: '파랑 = 급수 (서쪽 인입 → 천장 → 갈래) · 빨강 = 샤워 급탕 (순간온수기) · 갈색 점선 = 배수 (바닥 배수구 → 오수받이)', noteF: '차 = 차동식 (홀은 트러스 밑) · 정 = 정온식 (물 쓰는 방) · 연 = 연기식 (무대 · 기구실) · ▲ 소화기 · ■ 옥내소화전 + 발신기 (반경 25m) · ◆ 비상조명등 · 수신기는 체육교사실' };
export const NAMES = { GSEA: '관중석 의자', GSEY: '관중석 의자', GSED: '내려온 의자', GBAR: '늑목', GPAD: '벽 패드', GVBX: '뜀틀', GMAT: '매트', GBCG: '공 수레', GVPL: '배구 지주 · 네트', GTTB: '탁구대', GSCB: '점수판', GHRD: '허들', GSPR: '구름판', GCUR: '무대 막', BNCH: '긴 의자', SHOE: '신발장', VNTY: '세면대', KSH1: '선반', RKS1: '중량 선반', BROOM: '청소도구함', DLK: '사물함', CTAB: '접이책상', SRCK: '음향 랙', PODM: '연단', MOPB: '걸레통', FCHR: '접의자', PIANO: '피아노', TROP: '트로피장', DESK: '책상', CABG: '서류함', sf_sofa: '소파', PASP: '스피커', SHWB: '샤워', HYDB: '소화전', FRCV: '화재 수신기' };
{ const c = COURT, h = [c.W / 2, c.L / 2], arc = (cx, cz, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + Math.cos(t) * r, cz + Math.sin(t) * r]; });
  LINES.push([[c.cx - h[0], c.cz - h[1]], [c.cx + h[0], c.cz - h[1]], [c.cx + h[0], c.cz + h[1]], [c.cx - h[0], c.cz + h[1]], [c.cx - h[0], c.cz - h[1]]], [[c.cx - h[0], c.cz], [c.cx + h[0], c.cz]], arc(c.cx, c.cz, 1.8, 0, PI * 2, 36));
  for (const s of [-1, 1]) { const e = c.cz + s * h[1], f = e - s * 5.8, b = e - s * 1.575; LINES.push([[c.cx - 3, e], [c.cx - 1.8, f], [c.cx + 1.8, f], [c.cx + 3, e]], arc(c.cx, f, 1.8, 0, PI * 2, 28), [[c.cx - c.three, e], ...arc(c.cx, b, c.three, PI, s > 0 ? PI * 2 : 0, 32), [c.cx + c.three, e]]); }
  const v = 4.5; LINES.push([[c.cx - v, c.cz - 9], [c.cx + v, c.cz - 9], [c.cx + v, c.cz + 9], [c.cx - v, c.cz + 9], [c.cx - v, c.cz - 9]]); for (const s of [-1, 1]) LINES.push([[c.cx - v, c.cz + s * 3], [c.cx + v, c.cz + s * 3]]); }

// ── 기구 · 가구 ── 크기 [폭, 깊이, 높이] (정면 +z)
export const SZ = { GSEA: [.48, .24, .84], GSEY: [.48, .24, .84], GSED: [.48, .48, .84], GHOP: [1.83, 1.50, 4.1], GBAR: [1.0, .20, 2.6], GPAD: [1.2, .08, 1.8], GVBX: [1.50, .90, 1.15], GMAT: [2.0, 1.05, .95], GBCG: [1.10, .70, 1.05], GVPL: [1.10, .60, 2.5], GTTB: [1.60, .62, 1.65], GSCB: [.90, .40, .70], GHRD: [1.25, .75, .95], GHOL: [1.10, .16, 1.0], GCUR: [3.4, .32, 4.3], GVAL: [12.6, .30, .9], GMLP: [.46, .46, 1.0], GESB: [2.6, .20, 1.3], GGRT: [.90, .90, .04], GRPE: [.30, .30, 5.2], GSPR: [1.20, .75, .30],
  FCHR: [.44, .47, .81], BNCH: [1.5, .33, .55], SHOE: [2.4, .35, 1.2], INFO: [1.84, .70, 1.23], VNTY: [1.61, .55, .96], KSH1: [1.20, .50, 1.85], RKS1: [1.80, .61, 2.0], DLK: [.40, .50, 1.8], CTAB: [1.80, .75, .74], SRCK: [.60, .65, 1.9], PODM: [.90, .55, 1.2], MOPB: [.63, .43, 1.4], UMBR: [.31, .31, .83], KFBT: [.90, .55, .10] };
const K = kit(ROOMS, SZ), { put, at, wall, side, hang, room, stalls } = K; export const KIT = K.KIT; export const roomAt = K.roomAt; export { room };
{ // 홀: 농구대(천장 매달림) · 관람석 · 늑목 · 벽 패드 · 점수판
  put(Fa('GHOP'), COURT.cx, COURT.cz - COURT.L / 2 + COURT.board, 0, { y: 2.9, t: 'hoopN' }); put(Fa('GHOP'), COURT.cx, COURT.cz + COURT.L / 2 - COURT.board, PI, { y: 2.9, t: 'hoopS' });
  /* 앞줄 등받이의 충돌은 뒷단 바닥 높이까지만: 줄 사이로 지나갈 수 있어야 한다 */ for (let i = 0; i < STAND.tiers; i++) STAND.blocks.forEach((z0, b) => { for (let k = 0; k < STAND.seats; k++) { const down = i === 2 && b === 1 && k === 9, x2 = i === STAND.tiers - 1 ? IX : tx(i + 1), t = down ? 'seatdown' : i === 3 && b === 1 && k === 1 ? 'bleach' : '';
    put(Fa(down ? 'GSED' : b === 1 ? 'GSEY' : 'GSEA'), x2 - .015, z0 + STAND.pitch * (k + .5), -HP, { r: null, y: STAND.rise * (i + 1), ...(t ? { t } : {}), ...(k % 3 === 1 ? { sit: 1 } : {}), ...(k ? {} : { cs: [[-.24, 0, -.25, STAND.pitch * (STAND.seats - .5), i < 3 ? STAND.rise : .84]] }) }); } });
  for (const z of [3.05, 4.05, -.55, .45]) hang(Fa('GBAR'), 'hall', 'W', z, 0, z > 4 ? 'bars' : '', { c: [.10, .50, 2.6], cx: .10 });
  for (const x of [-6.6, -5.4, -4.2, -3.0, -1.8, -.6, .6].filter(x => x < 1.4)) hang(Fa('GPAD'), 'hall', 'S', x, .12, x === -3 ? 'pad' : ''); for (const x of [4.6, 5.8, 7.0, 8.2, 9.4, 10.6, 11.8]) hang(Fa('GPAD'), 'hall', 'S', x, .12); for (const z of [-3.6, -4.8, -6.0, -7.2]) hang(Fa('GPAD'), 'hall', 'W', z, .12); for (const z of [13.0, 14.2]) hang(Fa('GPAD'), 'hall', 'E', z, .12);
  hang(Fa('GESB'), 'hall', 'S', 2.9, 4.0, 'board'); at('CTAB', -6.4, 8.15, HP, '', { v: [.8, 1, .8], c: [.30, .72, .74] }); at('GSCB', -6.4, 8.15, HP, 'flip', { y: .745, c: undefined }); at('FCHR', -7.15, 7.7, HP + .2, ''); at('FCHR', -7.15, 8.6, HP - .15, '');
  at('GBCG', -6.75, -11.9, .35, 'balls'); at('GMAT', -6.45, 18.4, 0, 'mats'); at('BNCH', -7.25, 12.6, HP, 'benchW'); put(Fa('GRPE'), -6.9, -3.0 + 4.6, 0, { r: 'hall', t: 'rope', y: 1.5 });
  for (const [s, u] of [['E', -12.4], ['E', 16.0]]) { hang(Gd('WFAN'), 'hall', s, u, 3.0, 'gfan' + u); put(Gd('WFANB'), IX - .214, u, RY[s], { r: null, y: 3.0 }); }
  hang(Fa('EMLT'), 'hall', 'W', 13.4, 2.6, 'emltA'); hang(Fa('EMLT'), 'hall', 'E', 15.6, 2.6, 'emltB'); hang(Fa('EMLT'), 'hall', 'S', -.05 + 1.2, 2.6, 'emltC'); hang(Fa('EMLT'), 'hall', 'W', -12.2, 2.7, 'emltD'); }
{ // 무대 · 조정실 · 옆방
  put(Fa('GCUR'), -1.75, T - BG - .36, 0, { r: 'stg', t: 'curtL' }); put(Fa('GCUR'), 7.55, T - BG - .36, 0, { r: 'stg', t: 'curtR' }); put(Fa('GVAL'), 2.9, T - BG - .12, 0, { r: 'stg', y: 3.65 });
  at('PODM', 5.6, -15.5, 0, 'podium'); put(Rm('PIANO'), -2.4, -18.75, .12, { r: 'stg', c: [.78, .34, 1.25], t: 'pianoG' }); for (const [x, z, r] of [[1.2, -18.9, .1], [1.75, -18.9, -.1], [2.3, -18.85, .05]]) at('FCHR', x, z, r, ''); for (const s of [-3.35, 9.2]) put(Fa('PASP'), s, T + .75, s < 0 ? .3 : -.3, { r: 'hall', c: [.31, .30, 1.6], t: 'paG' });
  const c = room('ctl'); at('CTAB', 11.8, T - BG - .42, PI, '', {}); put(Fa('MIXR'), 11.55, T - BG - .42, PI, { r: 'ctl', y: .742, t: 'mixG' }); at('FCHR', 11.6, T - BG - 1.15, 0, ''); side('SRCK', 'ctl', 'E', -17.2, 'rackG'); side('KSH1', 'ctl', 'N', 11.1, 'tapes'); put(Rm('AMP'), 13.3, -18.95, -HP, { r: 'ctl', c: [.25, .30, .64] });
  put(Rm('BROOM'), hx1 + .29, -18.6, HP, { r: 'swg', c: [.27, .28, 1.75], t: 'broom' }); side('RKS1', 'swg', 'W', -17.2, 'rackW'); for (let i = 0; i < 4; i++) at('FCHR', -6.9 + i * .10, -15.25 - i * .02, HP, i ? '' : 'chairs', { v: [1, 1, .18], c: i ? undefined : [.155, .24, .81], cx: .13 }); }
{ // 현관 로비
  side('SHOE', 'lobby', 'S', -10.4, 'shoesA'); side('SHOE', 'lobby', 'N', -12.45 + .05, 'shoesB', { v: [.95, 1, .80], c: [1.14, .175, .96] }); put(Rm('TROP'), wx2 - .23, 18.25, -HP, { r: 'lobby', c: [.21, 1.1, 2.06], t: 'trophyG' }); at('BNCH', wx2 - .30, 12.55, -HP, 'benchL'); hang('sf_bulletin_board', 'lobby', 'W', 12.6, 1.55, 'boardL', { n: .03 }); at('UMBR', -13.45, 17.0 - .1, 0, 'umb');
  put('sf_water_cooler', -13.42, 13.65, HP, { r: 'lobby', c: [.26, .22, 1.32], t: 'waterG' }); put('potted_plant_04', -13.3, 19.35, 0, { r: 'lobby', c: [.22, .22, .8], v: [2.6, 2.6, 2.6] }); hang(Fa('EMLT'), 'lobby', 'S', -8.6, 2.35, 'emltE'); }
{ // 체육교사실: 책상 2 · 열쇠 · 기록장
  const r = room('pe'); put(St('DESK'), -11.6, 8.05, HP, { c: [.35, .60, .74], t: 'pdesk' }); put(St('DESK'), -10.88, 8.05, -HP, { c: [.35, .60, .74], t: 'pdesk2' }); put(St('CHAIR'), -12.45, 8.05, HP, { c: [.24, .24, .9] }); put(St('CHAIR'), -10.05, 8.15, -HP + .3, { c: [.24, .24, .9] }); put(St('PC'), -11.62, 8.35, -HP, { y: .744, t: 'pcP', v: [.86, .86, .86] }); put(St('PHONE'), -11.62, 7.55, -HP, { y: .744, t: 'phoneP' });
  [6.32, 6.32].forEach((z, i) => put(St('CABG'), -13.25 + i * .92, z, 0, { c: [.45, .225, 1.9], t: 'files' + i })); side('DLK', 'pe', 'W', 10.95, 'lockP'); side('DLK', 'pe', 'W', 10.54, ''); put('sf_sofa', -9.0, 6.54, 0, { c: [.95, .42, .8], t: 'sofaP' }); hang(Fa('WBRD'), 'pe', 'S', -10.95 + .1, 1.62, 'plan', { v: [.62, .75, 1] }); }
{ // 화장실 · 탈의실
  for (const [id, men] of [['wcm', 1], ['wcf', 0]]) { const r = room(id); stalls(id, 'W', r.z1 + .495, men ? 2 : 3); if (men) for (const x of [-11.3, -10.5]) hang(Fa('URIN'), id, 'N', x, 0, 'urin' + x, { c: [.2, .17, 1.1], cz: .17 });
    const x0 = men ? -9.42 : -10.1; side('VNTY', id, 'N', x0 + .48, 'lav' + id); hang(Fa('MIRR'), id, 'N', x0 + .48, 1.15, 'mir' + id, { v: [1.1, .9, 1] }); hang(Fa('TOWL'), id, 'S', men ? -9.6 : -9.6, 1.45, 'tow' + id); if (men) put(Fa('MOPB'), -11.6, r.z2 - .32 - .02, PI, { r: id, c: [.3, .22, 1.4], t: 'mop' }); }
  for (let i = 0; i < 9; i++) side('DLK', 'chg', 'N', -12.62 + i * .41, i === 2 ? 'lockA' : i === 6 ? 'lockB' : ''); for (let i = 0; i < 7; i++) side('DLK', 'chg', 'S', -11.4 + i * .41, i === 3 ? 'lockC' : ''); at('BNCH', -11.0, -3.3, 0, 'benchC'); at('BNCH', -9.4 + .02, -3.3, 0, ''); [-4.9 - .02, -3.9 + .06].forEach((z, i) => hang(Fa('SHWB'), 'chg', 'W', z, 0, 'shower' + i, { c: [.44, .44, 2.1], cx: .44 })); hang(Fa('MIRR'), 'chg', 'E', -3.6, 1.05, 'mirC', { v: [.8, 1, 1] }); }
{ // 기구실: 매트 · 뜀틀 · 공 수레 · 배구 지주 · 탁구대 · 허들 · 훌라후프 · 바닥 점검구
  at('GMAT', -12.55, -7.0, 0, 'mat1'); at('GMAT', -12.55, -8.35, 0, ''); side('GVBX', 'sto', 'W', -10.3, 'vault'); at('GSPR', -12.0 + .1, -11.75, HP, 'spring'); side('GBCG', 'sto', 'W', -13.0, 'cage'); side('GVPL', 'sto', 'N', -12.9, 'net'); for (let i = 0; i < 3; i++) at('GTTB', -9.0, -18.95 + i * .68, 0, i === 2 ? 'pingpong' : ''); at('GHRD', -11.0, -18.9, 0, 'hurdle'); at('GHRD', -11.0, -18.35, 0); hang(Fa('GHOL'), 'sto', 'E', -13.0, 1.0, 'hoops'); side('RKS1', 'sto', 'E', -14.9, 'rackS'); side('KSH1', 'sto', 'E', -16.6, 'rackS2');
  put(Fa('GGRT'), -10.9, -14.6, 0, { r: 'sto', t: 'vent' }); hang(Fa('EMLT'), 'sto', 'N', -11.0, 2.4, 'emltF'); put(Rm('BIN'), -8.2, -7.3, -HP, { r: 'sto', c: [.19, .21, .71] }); }
// 소화기 (보행거리 20m 안)
export const EXTS = [[-7.52, 13.05, HP], [IX - .16, 12.15, -HP], [4.05 - .02, IZ - .16, PI], [-7.52, -11.0, HP], [-8.1, 16.95, -HP], [-13.6, -14.75, HP], [10.05, -18.6, HP]].map(([x, z, ry]) => [0, x, z, ry]);
for (const [, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', x, z, ry, { t: 'ext' });
// 옥내소화전 2 (어디서나 25m 안): 홀 서쪽 벽 로비 문 옆 · 무대 앞벽 동쪽
export const HYDRANT = [[0, hx1 + .004, 11.62, HP], [0, 10.35, T + BG + .004, 0]];
HYDRANT.forEach(([, x, z, ry], i) => { put(Fa('HYDB'), x, z, ry, { r: 'hall', c: ry ? [.11, .35, 1.5] : [.35, .11, 1.5], ...(ry ? { cx: .10 } : { cz: .10 }), t: 'hyd' + i }); const [a, b] = local(x, z, ry, -.33, .19); put(Fa('HYDD'), a, b, ry, { r: 'hall', t: 'hydd' + i }); });
export const YARD = null;

// ── 전기 ── 분전반 2 (기구실 남쪽 벽 · 조정실 북쪽 벽): LP-1 전등 · 전열 / LP-2 고천장등 · 무대 · 전광판
export const PANEL_AT = { 'LP-1': [-13.0 + .4, z5 - G - .004, PI, 0], 'LP-2': [-11.7 + .2, z5 - G - .004, PI, 0] };
export const PANELS = [
  { id: 'LP-1', name: 'LP-1 (전등 · 전열)', lvl: 0, main: 'ELB 4P 75A', rows: [['L1', '로비 · 교사실 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L2', '화장실 · 탈의실 전등', 20, 'ELB', 2.5, '방습형'], ['L3', '기구실 · 옆방 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['R1', '로비 · 교사실 콘센트', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['R2', '홀 · 탈의실 콘센트', 20, 'ELB', 2.5, '방수형 · 접지'], ['R3', '기구실 콘센트', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['EM', '유도등 · 비상조명 · 수신기', 20, 'ELB', 2.5, '내열전선 HFIX'], ['SP', '예비', 20, 'ELB', 2.5, '']] },
  { id: 'LP-2', name: 'LP-2 (홀 조명 · 무대)', lvl: 0, main: 'MCCB 4P 100A', rows: [['H1', '홀 고천장등 (동)', 30, 'ELB', 4, '메탈할라이드 400W'], ['H2', '홀 고천장등 (가운데)', 30, 'ELB', 4, '메탈할라이드 400W'], ['H3', '홀 고천장등 (서)', 30, 'ELB', 4, '메탈할라이드 400W'], ['S1', '무대 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['S2', '조정실 · 음향', 20, 'ELB', 2.5, '접지 전용'], ['F1', '전광판 · 선풍기', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['SP', '예비', 30, 'ELB', 4, '']] }];
export const LOADS = { 'LP-2': { S2: 1500, F1: 900 } };   // VA
Object.entries(PANEL_AT).forEach(([id, [x, z, ry]], i) => { put(Fa('LPNO'), x, z, ry, { r: 'sto', y: 1.05, c: [.27, .10, .85], cz: -.08, t: 'lpnl' + i }); const [a, b] = local(x, z, ry, -.25, .14); put(Fa('LPND'), a, b, ry, { r: 'sto', y: 1.05, t: 'lpnd' + i }); });
// 전등: hi = 고천장등(모델 GMLP), 나머지 = 형광등. 스위치 [x, z, ry]
const L = (id, name, br, lamps, sw, o = {}) => ({ id, name, lvl: 0, br, lamps, sw, ...o }), W = -IX + .008, sg = hx1 + .008;
const HZ = [-10.4, -4.6, 1.2, 7.0, 12.8]; export const HI_Y = 6.30;   // 갓 걸이가 트러스 아랫줄(6.81) 밑에 닿는 높이
export const LIGHTS = [
  L('hiE', '홀 고천장등 (동)', 'H1', grid([9.4], HZ), [sg, 13.72, HP], { hi: 1 }), L('hiC', '홀 고천장등 (가운데)', 'H2', grid([2.9], HZ), [sg, 13.88, HP], { hi: 1 }), L('hiW', '홀 고천장등 (서)', 'H3', grid([-3.6], HZ), [sg, 14.04, HP], { hi: 1 }),
  L('stage', '무대', 'S1', [[-.6, -16.0, 0], [2.9, -16.0, 0], [6.4, -16.0, 0], [.9, -18.2, 0], [4.9, -18.2, 0]], [xa + G + .008, -15.6, HP], { y: 5.2 }), L('ctl', '조정실', 'S2', [[11.8, -17.0, 0]], [xb + G + .008, -16.35, HP], { y: 3.75 }), L('swg', '무대 옆방', 'L3', [[-5.8, -17.0, 1]], [-5.35, T - BG - .008, PI]),
  L('lobby', '현관 로비', 'L1', [[-10.8, 13.4, 0], [-10.8, 17.4, 0]], [W, 13.98, HP]), L('pe', '체육교사실', 'L1', [[-10.9, 7.4, 0], [-10.9, 9.7, 0]], [-8.45, z1 - G - .008, PI]), L('wcm', '남자 화장실', 'L2', [[-10.6, 4.3, 1]], [wx2 - .008, 4.55, -HP]), L('wcf', '여자 화장실', 'L2', [[-10.6, .8, 1]], [wx2 - .008, 1.05, -HP]), L('chg', '탈의실', 'L2', [[-10.6, -3.3, 1]], [wx2 - .008, -2.45, -HP]),
  L('sto', '기구실', 'L3', [[-10.8, -8.0, 0], [-10.8, -12.4, 0], [-10.8, -17.0, 0]], [wx2 - .008, -7.75, -HP]),
];
export const OUTLETS = [[W, 11.95, HP, 'R1'], [wx2 - .008, 16.6, -HP, 'R1'], [W, 7.1, HP, 'R1'], [-12.2, z1 - G - .008, PI, 'R1'], [sg, 9.55, HP, 'R2'], [sg, -11.35, HP, 'R2'], [IX - .008, 11.8, -HP, 'R2'], [5.0 - .9, IZ - .008, PI, 'R2'], [wx2 - .008, -4.9, -HP, 'R2'], [wx2 - .008, -12.1, -HP, 'R3'], [W, -14.1, HP, 'R3'], [IX - .008, -16.2, -HP, 'S2'], [12.6, -IZ + .008, 0, 'S2']].map(([x, z, ry, br]) => [0, x, z, ry, br]);
OUTLETS.forEach(([, x, z, ry]) => put(Fa('WOUT'), x, z, ry, { y: .35 }));
// ── 소방 ── 홀은 광전식 분리형 대신 차동식 스포트(트러스 밑) 6 · 무대 연기식 · 방마다 1
export const DETECT = [...grid([-3.6, 9.4], [-9.4, .4, 10.2, 16.6]).map(([x, z]) => [0, x, z, 'dif', D.EAVE - .12]), [0, .2, -17.2, 'smk', 5.899], [0, 5.8, -17.2, 'smk', 5.899], [0, 11.8, -15.6, 'smk', 3.799], ...[[-5.8, -15.4, 'smk'], [-10.8, 15.4, 'dif'], [-9.6, 8.6, 'dif'], [-9.6, 4.3, 'fix'], [-9.6, .8, 'fix'], [-9.6, -3.3, 'fix'], [-10.8, -10.2, 'smk'], [-10.8, -15.0, 'smk']].map(([x, z, k]) => [0, x, z, k, D.CEIL - .001])];
DETECT.forEach(([, x, z, k, y]) => put(Fa({ dif: 'FIXD', fix: 'HETD', smk: 'SMKD' }[k]), x, z, 0, { r: null, y }));
export const EXITS = [[0, -IX + .02, 15.3, 2.62, HP], [0, 2.9, IZ - .02, 2.36, PI], [0, IX - .02, 17.6, 2.36, -HP], [0, -5.9, -IZ + .02, 2.32, 0], [0, -IX + .02, -16.6, 2.36, HP], [0, hx1 + .02, 15.3, 2.46, HP]];
export const GUIDES = [[0, hx1 + .02, -6.6, 2.75, HP, -1], [0, IX - .02, 12.9, 2.35, -HP, 1]];   // 화살표 (마주 본 사람의 오른쪽 1 · 왼쪽 -1)
EXITS.concat(GUIDES).forEach(([, x, z, y, ry, d]) => put(Fa(d ? d > 0 ? 'EXLR' : 'EXLL' : 'EXLD'), x, z, ry, { r: null, y }));
export const EMLS = KIT.filter(k => /_EMLT$/.test(k.m)).map(k => [0, k.x, k.z, k.ry]);
put(Fa('FRCV'), -8.35, z2 + G + .004, 0, { r: 'pe', y: 1.02, c: [.30, .10, .8], cz: .09, t: 'recvG' });
// ── 급수 · 배수 ── 서쪽 인입 → 화장실 · 탈의실 샤워 (급수 파랑 · 급탕 빨강)
export const FIXTURES = [{ id: 'wcm', x: -8.62, z: z3 + .1, c: 1, h: 0 }, { id: 'wcf', x: -9.62, z: z4 + .1, c: 1, h: 0 }, { id: 'shower', x: -13.7, z: -4.4, c: 1, h: 1 }, { id: 'waterG', x: -13.7, z: 13.65, c: 1, h: 0 }];
const PX = -IX + .11;
// 세면대 급수관은 거울 옆으로 내려와 세면대 옆판으로 들어간다 (마지막 점은 세면대 속)
export const PIPES = [{ k: 'cold', id: 'A', pts: [[PX, .9, -5.25], [PX, 2.80, -5.25], [PX, 2.80, 13.65], [PX, .60, 13.65]] }, { k: 'cold', id: 'A1', pts: [[PX, 2.80, 2.67], [-8.11, 2.80, 2.67], [-8.11, .75, 2.67], [-8.62, .75, 2.67]] }, { k: 'cold', id: 'A2', pts: [[PX, 2.80, -.83], [-8.79, 2.80, -.83], [-8.79, .75, -.83], [-9.62, .75, -.83]] }, { k: 'cold', id: 'A3', pts: [[PX, 2.80, -4.4], [PX, 2.15, -4.4]] }, { k: 'hot', id: 'H', pts: [[PX + .10, .9, -5.25], [PX + .10, 2.68, -5.25], [PX + .10, 2.68, -4.32], [PX, 2.15, -4.32]] }];
export const DRAINS = [[-11.2, 4.1], [-11.4, .4], [-12.6, -3.4], [-10.2, -10.6]]; for (const [x, z] of DRAINS) put(Fa('KFDR'), x, z);
export const WATER = { manhole: [-14.7, 2.6], meter: [-14.62, -5.2] };
// 조사 지점 · 장치 자리 (옛 체육관 5층 좌표 대신): [x, z, 높이, ry]
export const ANCHORS = {
  enter: [-12.4, 15.3], out: [-15.2, 15.3], key: [-11.55, 7.80, .80], dial: [-13.0, 10.75, 1.0], note: [-10.95, 7.72, .76], tapePe: [-10.9, 8.42, .76], tapePe2: [-10.95, 8.62, .76], photo: [2.0, -18.6, 2.1], medkit: [-8.35, 9.9, .8], battery: [-6.55, 7.85, .76], locker: [-13.5, -1.33], lockerIn: [-12.7, -1.9],
  search: [[-8.4, -14.6], [1.6, -18.6], [-6.9, -18.9]], hoop: [COURT.cx, 1.4], under: [12.9, STAND.z2, .75], booth: [11.55, -14.75, SH], guardBox: [-9.4, 6.45, 1.35], cam: [hx1 + .3, IZ - .3, 5.4], vent: [-10.9, -14.6], stage: [2.9, -17.0, SH],
};
