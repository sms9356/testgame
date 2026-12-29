// 학생회관 재건축 설계 데이터 (v555) — 건축 · 가구 · 전기 · 소방을 한 벌로 적고 CAD(tools/cad/dorm_cad.py) · 블렌더(tools/tex/dorm_shell.py) · 게임(unionBuild.js)이 함께 쓴다
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+, 현관 쪽) · y 위. THREE 를 쓰지 않는다 (node tools/cad/dorm_json.mjs <출력> union)
//   구조: 22 × 14m · 2층 · 4.6 | 4.5 | 3.2 | 4.5 | 4.6m 경간(보조선 포함 10줄) · 중복도 2.4m · 가운데 경간 = 현관 + ㄷ자 계단실 · 화장실은 위아래층 같은 자리
const PI = Math.PI, HP = PI / 2;
export const D = Object.freeze({ W: 22, D: 14, T: .24, P: .12, LIN: .015, FH: 3.6, CEIL: 2.7, H: 7.2, CORR: 1.2, ENT: 2.0, ENTH: 2.4, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, ZW = D.CORR + D.P / 2;
export const GX = [-10.76, -8.40, -6.08, -3.84, -1.60, 1.60, 3.84, 6.08, 8.40, 10.76], NB = GX.length - 1;
export const cxOf = i => (GX[i] + GX[i + 1]) / 2;
const R = (lvl, id, name, b0, b1, n, fin, o = {}) => { const x1 = b0 ? GX[b0] + D.P / 2 : -IX, x2 = b1 < NB - 1 ? GX[b1 + 1] - D.P / 2 : IX; return { lvl, id, name, b: [b0, b1], n, fin, x1, x2, z1: n ? -IZ : ZW + D.P / 2, z2: n ? -ZW - D.P / 2 : IZ, cx: (x1 + x2) / 2, ...o }; };
export const ROOMS = [
  R(0, 'elec', '전기 · 소방 관리실', 0, 0, true, 'ind', { door: [-9.10], leaf: 'S' }), R(0, 'stor', '공용 창고', 1, 1, true, 'ind', { door: [-7.00], leaf: 'S' }), R(0, 'wm1', '남자 화장실', 2, 2, true, 'wet', { door: [-4.66], leaf: 'W' }), R(0, 'ww1', '여자 화장실', 3, 3, true, 'wet', { door: [-3.02], leaf: 'W' }),
  R(0, 'st0', '계단실', 4, 4, true, 'gen', { open: true, stair: true }), R(0, 'sc', '학생회실', 5, 6, true, 'off', { door: [2.40] }), R(0, 'ph', '동아리실 1 · 사진부', 7, 8, true, 'read', { door: [6.95] }),
  R(0, 'mag', '교지편집부실', 0, 1, false, 'off', { door: [-8.45] }), R(0, 'lob', '현관 · 로비', 2, 4, false, 'gen', { open: true, lobby: true }), R(0, 'dine', '학생식당', 5, 8, false, 'dine', { door: [2.55, 8.90] }),
  R(1, 'band', '동아리실 2 · 밴드부', 0, 1, true, 'read', { door: [-7.00] }), R(1, 'wm2', '남자 화장실', 2, 2, true, 'wet', { door: [-4.66], leaf: 'W' }), R(1, 'ww2', '여자 화장실', 3, 3, true, 'wet', { door: [-3.02], leaf: 'W' }),
  R(1, 'st1', '계단홀', 4, 4, true, 'gen', { open: true, stairTop: true }), R(1, 'lit', '동아리실 3 · 문예부', 5, 6, true, 'read', { door: [2.40] }), R(1, 'vid', '영상편집실', 7, 8, true, 'off', { door: [6.95] }),
  R(1, 'hall', '다목적실 · 소극장', 0, 3, false, 'read', { door: [-2.60] }), R(1, 'lng', '휴게공간', 4, 5, false, 'gen', { open: true }), R(1, 'conf', '회의실', 6, 8, false, 'off', { door: [4.85] }),
];
export const room = id => ROOMS.find(r => r.id === id);
export const CORRS = [0, 1].map(lvl => ({ lvl, id: 'corr' + lvl, name: '복도', fin: 'gen', x1: -IX, x2: IX, z1: -D.CORR, z2: D.CORR }));
// 창: 정면(남)은 넓은 창, 식당 · 소극장은 더 낮은 턱 / 화장실 · 전기실은 높은 창
const win = (l, s, c, w = 1.7, y0 = .90, y1 = 2.45) => ({ l, s, c, w, y0, y1, k: 'std' }), high = (l, c, w = 1.3) => ({ l, s: 'N', c, w, y0: 1.75, y1: 2.45, k: 'high' });
export const WINS = [
  high(0, cxOf(0)), high(0, cxOf(1)), high(0, cxOf(2)), high(0, cxOf(3)), win(0, 'N', cxOf(5)), win(0, 'N', cxOf(6)), win(0, 'N', cxOf(7)), win(0, 'N', cxOf(8)), win(0, 'S', cxOf(0)), win(0, 'S', cxOf(1)), win(0, 'S', cxOf(2), 1.8, .60), win(0, 'S', cxOf(3), 1.8, .60), ...[5, 6, 7, 8].map(i => win(0, 'S', cxOf(i), 1.8, .60)),
  win(1, 'N', cxOf(0)), win(1, 'N', cxOf(1)), high(1, cxOf(2)), high(1, cxOf(3)), ...[5, 6, 7, 8].map(i => win(1, 'N', cxOf(i))), ...[1, 2, 3].map(i => win(1, 'S', cxOf(i), 1.8)), win(1, 'S', 0, 2.4, .75), ...[5, 6, 7, 8].map(i => win(1, 'S', cxOf(i), 1.8)),
  { l: 0, s: 'N', c: 0, w: 1.4, y0: 2.75, y1: 5.55, k: 'strip' }, win(1, 'E', 4.0, 1.7), win(1, 'E', 0, 1.2), win(0, 'W', 0, 1.2), win(0, 'E', -4.0, 1.5),
];
export const EXTDOORS = [{ l: 0, s: 'S', c: 0, w: D.ENT, h: D.ENTH, k: 'main' }, { l: 0, s: 'E', c: 0, w: 1.0, h: 2.1, k: 'fire' }, { l: 1, s: 'W', c: 0, w: 1.0, h: 2.1, k: 'fire' }];
export const HATCH = { x: GX[5], z1: 3.20, z2: 4.40, y0: 1.0, y1: 1.95 };   // 식권 창구 (로비 ↔ 식당)
export const ST = (() => { const r = room('st0'), N = 10, RISE = D.FH / 20, RUN = .28, W = 1.40, zs = -2.98, zl = zs - (N - 1) * RUN; return Object.freeze({ N, RISE, RUN, W, zs, zl, zn: -IZ, x1: r.x1, x2: r.x2, a: [r.x1, r.x1 + W], b: [r.x2 - W, r.x2], land: N * RISE, hole: { x1: r.x1, x2: r.x2, z1: -IZ, z2: zs } }); })();

const INW = D.LIN, N0 = -IZ + INW, S0 = IZ - INW, NC = -ZW - D.P / 2 - INW, SC = ZW + D.P / 2 + INW;   // 북 · 남 외벽 안쪽, 복도 벽의 방 쪽 면
const STAGE = { x1: -IX + INW, x2: -8.20, z1: SC, z2: S0, h: .40 };
// CAD · 블렌더 도구에 넘기는 건물별 설정: 파일 · 이름 · 재질 바꿈 · 기둥 · 타일 · 추가 상자 [재질, x1, x2, y1, y2, z1, z2]
const PSx = [room('wm1').x1, room('ww1').x2];
export const META = {
  id: 'union', file: 'SM_FAC_UNION', ao: 'union_ao', name: '학생회관', title: '서린고등학교 학생회관 재건축', sign: '학 생 회 관', wains: ['lng'], col: { x: GX[4], z: 3.90 }, tile: { x: IX - INW, z1: 1.96, z2: 6.74, y1: .84, y2: 1.70, s: 'E' }, fins: true,
  skin: { PAINT: 'BRICK', PIL: 'CONC', BRICK: 'GRANITE', BAND: 'CONC' },
  boxes: [
    ...[0, 1].flatMap(f => PSx.map((x, i) => ['in:W05', i ? x - .17 : x, i ? x : x + .17, f * D.FH + .01, f * D.FH + D.CEIL, -IZ, -IZ + 1.49])),   // 화장실 배관 샤프트(PS)
    ['in:F02', STAGE.x1, STAGE.x2, D.FH + .01, D.FH + STAGE.h, STAGE.z1, STAGE.z2], ['in:F02', STAGE.x2, STAGE.x2 + .30, D.FH + .01, D.FH + .20, 3.35, 4.75],   // 소극장 무대 · 디딤단
    ['in:VELVET', STAGE.x1 + .06, STAGE.x1 + .12, D.FH + .42, D.FH + 2.52, STAGE.z1 + .05, STAGE.z2 - .05], ...[0, 1].map(i => ['in:VELVET', STAGE.x2 - .30, STAGE.x2 - .22, D.FH + .42, D.FH + 2.52, i ? STAGE.z2 - .75 : STAGE.z1 + .03, i ? STAGE.z2 - .03 : STAGE.z1 + .75]),
    ['in:VELVET', STAGE.x2 - .30, STAGE.x2 - .22, D.FH + 2.30, D.FH + D.CEIL - .01, STAGE.z1 + .75, STAGE.z2 - .75],
    ...[-5.4, -4.2, -3.0].map(z => ['in:CORK', -IX + INW, -IX + INW + .035, D.FH + .95, D.FH + 2.35, z - .52, z + .52]), ...[-9.9, -8.75].map(x => ['in:CORK', x - .5, x + .5, D.FH + .95, D.FH + 2.35, NC - .035, NC]),   // 밴드부 흡음판
  ],
};

// ───────── 가구 배치 (모델 원점 = 밑면 가운데 · 정면 +z) — 항목 형식은 dormPlan.js 와 같다. m 'COL' = 충돌 상자만 ─────────
const F = n => 'fac/SM_FAC_' + n, S = n => 'staff/SM_STF_' + n, RM = n => 'room/SM_RM_' + n, G = n => 'guard/SM_GRD_' + n;
const K = []; const put = (m, f, x, z, ry = 0, o = {}) => { const e = { m, f, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; K.push(e); return e; };
const solid = (f, x1, x2, z1, z2, h) => put('COL', f, (x1 + x2) / 2, (z1 + z2) / 2, 0, { c: [(x2 - x1) / 2, (z2 - z1) / 2, h] });
const chair = (m, f, x, z, ry, k = 0) => put(m, f, x, z, ry + ((k * 7) % 5 - 2) * .05, { c: [.2, .2, .46] });
{ // 1층 전기 · 소방 관리실: 수전반 · 층 분전반 · 수신기 · 통신 단자함
  const w = -IX + INW, e = room('elec').x2 - INW;
  put(F('MPNL'), 0, w + .19, -5.95, HP, { c: [.19, .40, 1.9], t: 'mpnl' }); put(F('LPNO'), 0, w, -4.85, HP, { y: 1.05, c: [.10, .27, .85], cx: .08, t: 'lpnl0' }); put(F('LPND'), 0, w + .14, -4.60, HP, { y: 1.05, t: 'lpnd0' }); put(F('FRCV'), 0, w, -3.70, HP, { y: 1.02, c: [.10, .30, .8], cx: .09, t: 'recv' });
  put(F('MDFB'), 0, e, -5.60, -HP, { y: 1.15, t: 'mdfb' }); put(F('TRAY'), 0, w + .22, -4.70, HP, { y: 2.42 }); put(F('RMAT'), 0, w + .80, -5.05, HP, {}); put('korean_fire_extinguisher_01', 0, e - .20, -4.30, -HP, { t: 'ext' }); put(S('CLIP'), 0, e - .02, -3.62, -HP, { y: 1.42, skip: 1 }); K.pop();
}
{ // 공용 창고
  const r = room('stor'), w = r.x1 + INW, e = r.x2 - INW;
  put(F('ARC2'), 0, w + .24, -6.20, HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC1'), 0, w + .24, -5.28, HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC3'), 0, w + .24, -4.36, HP, { c: [.23, .45, 1.8] }); put(RM('BROOM'), 0, e - .28, -6.35, -HP, { c: [.27, .28, 1.75] }); put(S('BOXES'), 0, e - .24, -5.35, -HP, { c: [.2, .37, .27] }); put(S('BOXES'), 0, e - .24, -4.50, -HP, { c: [.2, .37, .27] });
}
for (const [f, m, w_] of [[0, 'wm1', 'ww1'], [1, 'wm2', 'ww2']]) { // 화장실: 북쪽 벽 대변기 칸 2 + 소변기 2 · 세면대
  for (const [id, men] of [[m, 1], [w_, 0]]) { const r = room(id), w = r.x1 + INW, e = r.x2 - INW, x0 = men ? r.x1 + .19 : r.x1 + INW + .01;
    for (const k of [0, 1]) { const x = x0 + .475 + k * .95; put(F('TOLT'), f, x, N0, 0, { c: [.19, .36, .45], cz: .36 }); put(F('STLF'), f, x, N0 + 1.45, 0, { c: [.475, .03, 1.95] }); put(F('STLD'), f, x - .369, N0 + 1.45, 0, { t: 'stall' + id + k }); }
    put(F('STSP'), f, x0 + .95, N0 + .72, HP, { c: [.02, .70, 1.95] }); solid(f, men ? r.x1 : r.x2 - .17, men ? r.x1 + .17 : r.x2, -IZ, -IZ + 1.49, 2.6);
    if (men) for (const z of [-4.55, -3.78]) put(F('URIN'), f, w, z, HP, { c: [.17, .2, 1.1], cx: .17, t: 'urin' });
    const s = men ? -1 : 1, X = men ? e : w; put(F('VNTY'), f, X + s * .29, -4.20, s * HP, { c: [.28, .80, .82], t: 'basin' + id }); put(F('MIRR'), f, X, -4.20, s * HP, { y: 1.05, t: 'mirr' + id }); put(RM('BIN'), f, X + s * .25, -2.90, s * HP, { v: [.8, .8, .8], c: [.17, .18, .5], tint: 0x8a9499 }); }
}
{ // 학생회실: 북쪽 창가 책상 2 · 회의 탁자 · 서쪽 벽 보관함 4 · 복사기 · 칠판
  const r = room('sc'), w = r.x1 + INW, e = r.x2 - INW;
  for (let k = 0; k < 4; k++) put(F(k === 2 ? 'DLKO' : 'DLK'), 0, w + .26, -5.90 + k * .405, HP, { c: [.25, .20, 1.8], t: 'lockU' + k });
  for (const [k, x] of [3.15, 4.40].entries()) { put(S('DESK'), 0, x, N0 + .37, 0, { c: [.60, .35, .74], t: 'sdesk' }); put(S('CHAIR'), 0, x + (k ? .06 : -.04), N0 + 1.12, PI + (k ? .3 : -.25), { c: [.25, .25, .5] }); } put(S('PC'), 0, 4.40, N0 + .30, 0, { y: .74, t: 'pc' }); put(S('PHONE'), 0, 3.52, N0 + .40, .2, { y: .74, t: 'phoneU' }); put(S('CUP'), 0, 2.80, N0 + .44, .7, { y: .74 });
  put(S('COPIER'), 0, e - .50, N0 + .42, 0, { c: [.38, .38, 1.0], t: 'copier' }); put(F('MTBL'), 0, 4.30, -3.72, HP, { c: [.60, 1.20, .74], t: 'mtab' }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) chair(F('PCHR'), 0, 4.30 + s * .92, -4.52 + k * .80, s < 0 ? HP : -HP, k + (s > 0 ? 3 : 0));
  put(F('WBRD'), 0, e, -3.72, -HP, { y: 1.45, t: 'wbrd' }); put(RM('BKL'), 0, w + .16, -3.90, HP, { c: [.15, .45, .85], t: 'booksU' });
}
{ // 동아리실 1 · 사진부: 확대기 · 현상 접시 · 건조대 · 렌즈장 · 의자
  const r = room('ph'), w = r.x1 + INW, e = r.x2 - INW;
  put(RM('ENLG'), 0, w + .44, N0 + .47, 0, { c: [.41, .41, 1.8], t: 'enlg' }); put(F('STAB'), 0, 7.95, N0 + .41, 0, { c: [.80, .35, .85] }); put(RM('DTRY'), 0, 7.95, N0 + .39, 0, { y: .852, t: 'dtry' }); put(RM('SINKU'), 0, 9.30, N0 + .32, 0, { c: [.45, .31, 1.0], t: 'psink' }); put(F('PHDR'), 0, 8.70, NC, PI, { y: 1.52, t: 'phdr' });   // 인화지 말리는 줄 (복도 쪽 벽)
  put(S('CABG'), 0, w + .24, -4.70, HP, { c: [.23, .45, 1.9], t: 'cams' }); put(F('ARC3'), 0, e - .24, -2.45, -HP, { c: [.23, .45, 1.8] }); put(RM('CTBL'), 0, 8.70, -3.70, 0, { c: [.60, .60, .74], t: 'ptab' }); for (const [k, [a, b]] of [[-.85, .1], [.85, -.1], [.1, .85], [-.1, -.85]].entries()) put(RM('STOOL'), 0, 8.70 + a, -3.70 + b, k, { c: [.16, .16, .46] });
}
{ // 교지편집부실: 기존 한 벌 모델(tools/tex/mag_room.py, 원점 = 방 북서 모서리) + 충돌
  const X = room('mag').x1, Z = room('mag').z1; put('sf_magazine_room08', 0, X, Z, 0, { t: 'magset' });
  for (const q of [[.16, 1.5, 1.72, 3.06, .74], [.66, 1.04, 1.18, 1.56, .45], [.69, 1.07, 3.27, 3.65, .45], [3.84, 4.4, .53, 1.52, .75], [3.73, 4.4, 1.58, 2.5, 1.32], [4.0, 4.4, 2.62, 4.55, 1.9], [1.96, 3.56, 4.74, 5.42, 1.0], [.1, .98, 4.52, 5.4, .5]]) solid(0, X + q[0], X + q[1], Z + q[2], Z + q[3], q[4]);
}
{ // 현관 · 로비: 안내대 · 우승컵 진열장 · 소파 · 게시판
  const r = room('lob'), w = r.x1 + INW, e = r.x2 - INW;
  put(F('INFO'), 0, -2.75, 5.55, HP, { c: [.35, .90, 1.02], t: 'info' }); put(S('CHAIR'), 0, -3.55, 5.60, HP + .3, { c: [.25, .25, .5] }); put(RM('TROP'), 0, w + .21, 5.30, HP, { c: [.20, 1.10, 2.0], t: 'trop' });
  put('sf_sofa', 0, w + .50, 2.75, HP, { c: [.46, .97, .45], t: 'sofaU0' }); put(F('CFTB'), 0, w + 1.42, 2.75, HP, { c: [.30, .60, .45] }); put('sf_bulletin_board', 0, e - .012, 2.15, -HP, { y: .93, v: [.9, .85, .4], t: 'noticeU' }); put('sf_water_cooler', 0, e - .28, 5.05, -HP, { c: [.26, .22, 1.3], t: 'waterU0' });
  put('potted_plant_04', 0, e - .34, 5.95, .4, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put(G('NEWS'), 0, w + 1.42, 2.62, HP, { y: .45, t: 'news' });
}
{ // 학생식당: 식탁 6 · 배식대 · 가스대 · 설거지대 · 퇴식대
  const r = room('dine'), w = r.x1 + INW, e = r.x2 - INW;
  for (const [i, x] of [3.75, 5.85, 7.95].entries()) for (const [j, z] of [3.40, 5.62].entries()) { put(F('CTAB'), 0, x, z, HP, { c: [.375, .90, .74], t: 'dtabU' + i + j }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) chair(F('WCHR'), 0, x + s * .50, z + (k - 1) * .58, s < 0 ? HP : -HP, i * 3 + j * 5 + k + (s > 0 ? 2 : 0)); }
  put(S('FRIDGE'), 0, e - .33, SC + .34, 0, { c: [.30, .32, 1.6], t: 'fridgeU' }); put(F('STAB'), 0, e - .36, 2.80, -HP, { c: [.35, .80, .85], t: 'serve' }); put(RM('BASEU'), 0, e - .32, 4.10, -HP, { c: [.31, .45, .86] }); put(F('GRNG'), 0, e - .32, 4.10, -HP, { y: .862, t: 'rangeU' }); put(RM('HOOD'), 0, e - .37, 4.10, -HP, { y: 1.72, v: [.85, 1.1, .95] }); put(S('SINK'), 0, e - .30, 5.55, -HP, { c: [.29, .90, .9], t: 'dsinkU' }); put(F('RCKR'), 0, e - .34, 2.35, -HP, { y: .852, t: 'riceU' });
  put(F('TRET'), 0, 5.85, SC + .31, 0, { c: [.90, .30, .9], t: 'tret' }); put(RM('OTBL'), 0, w + .34, 3.80, HP, { c: [.30, .60, .74], t: 'ticket' }); chair(F('PCHR'), 0, w + .90, 3.80, -HP, 2); put(RM('BIN'), 0, 7.25, SC + .22, 0, { c: [.2, .2, .66], tint: 0x5f8f6a });
}
{ // 동아리실 2 · 밴드부
  const r = room('band'), w = r.x1 + INW, e = r.x2 - INW;
  put(RM('DSET'), 1, -8.80, N0 + .95, 0, { c: [.84, .64, .9], cx: -.05, cz: -.24, t: 'drums' }); put(RM('AMP'), 1, w + .30, -5.35, HP, { c: [.24, .29, .64], t: 'amp' }); put(RM('AMP'), 1, w + .30, -3.30, HP, { c: [.24, .29, .64], t: 'amp' }); put(RM('GTR'), 1, w + .30, -4.70, HP, { c: [.16, .16, 1.2], t: 'gtr' }); put(RM('GTR'), 1, w + .30, -4.05, HP, { c: [.16, .16, 1.2], tint: 0xc05040, t: 'gtr' });
  put(RM('MIC'), 1, -8.60, -4.55, .2, { c: [.13, .13, 1.5], t: 'mic' }); put(RM('MSTD'), 1, -7.75, -4.90, PI + .3, { c: [.2, .15, 1.2] }); put(RM('PIANO'), 1, e - .40, -4.40, -HP, { c: [.38, .77, 1.3], t: 'piano' }); put(RM('STOOL'), 1, e - 1.10, -4.40, 0, { c: [.16, .16, .46] }); put(RM('BIN'), 1, w + .24, -1.75, HP, { v: [.7, .7, .7], tint: 0x55606a });
}
{ // 동아리실 3 · 문예부
  const r = room('lit'), w = r.x1 + INW, e = r.x2 - INW;
  put(RM('BKS1'), 1, w + .16, -6.10, HP, { c: [.15, .45, 2.0], t: 'booksL' }); put(RM('BKS2'), 1, w + .16, -5.19, HP, { c: [.15, .45, 2.0], t: 'booksL' }); put(RM('BKS1'), 1, w + .16, -4.28, HP, { c: [.15, .45, 2.0], t: 'booksL' }); put(RM('LTBL'), 1, 4.05, -3.85, 0, { c: [.45, .90, .72], t: 'ltabU' }); for (const s of [-1, 1]) for (const d of [-.42, .42]) chair(RM('LCHR'), 1, 4.05 + s * .58, -3.85 + d, s < 0 ? HP : -HP, d > 0 ? 1 : 3);
  put(S('DESK'), 1, 4.75, N0 + .37, 0, { c: [.60, .35, .74] }); put(S('PC'), 1, 4.75, N0 + .30, 0, { y: .74, t: 'pc' }); put(S('CHAIR'), 1, 4.75, N0 + 1.12, PI - .2, { c: [.25, .25, .5] }); put(F('WBRD'), 1, e, -3.60, -HP, { y: 1.45, v: [.8, .9, 1], t: 'wbrd' });
}
{ // 영상편집실
  const r = room('vid'), w = r.x1 + INW, e = r.x2 - INW;
  put(S('DESK'), 1, 7.20, N0 + .37, 0, { c: [.60, .35, .74] }); put(S('DESK'), 1, 8.45, N0 + .37, 0, { c: [.60, .35, .74] }); put('sf_crt_tv', 1, 6.93, N0 + .34, .05, { y: .74, t: 'edcrt' }); put('sf_crt_tv', 1, 7.49, N0 + .34, -.05, { y: .74, t: 'edcrt' }); put(G('VCRS'), 1, 8.20, N0 + .30, 0, { y: .74, t: 'vcrU' }); put(S('PC'), 1, 8.75, N0 + .30, 0, { y: .935 - .195, v: [.6, 1, 1], skip: 1 }); K.pop(); put(S('CHAIR'), 1, 7.25, N0 + 1.12, PI + .2, { c: [.25, .25, .5] }); put(S('CHAIR'), 1, 8.45, N0 + 1.15, PI - .3, { c: [.25, .25, .5] });
  put(F('ARC2'), 1, 9.80, N0 + .285, 0, { c: [.45, .23, 1.8], t: 'rackU' }); put(RM('CRTC'), 1, e - .26, -4.30, -HP, { c: [.24, .60, .98], t: 'tvcart' }); put(S('CABS'), 1, w + .25, -4.60, HP, { c: [.24, .41, 1.9], t: 'tapes' }); put(S('BOXES'), 1, w + .25, -4.60, HP, { y: 1.9 }); put(RM('CTBL'), 1, 8.30, -3.40, .0, { c: [.60, .60, .74] }); for (const s of [-1, 1]) chair(F('PCHR'), 1, 8.30 + s * .86, -3.40, s < 0 ? HP : -HP, s + 2); put(S('CLIP'), 1, 8.20, -3.30, .4, { y: .74, t: 'clipU' });
}
{ // 다목적실 · 소극장: 서쪽 무대(높이 .4) · 접이식 의자 20 · 동쪽 뒤 음향대
  solid(1, STAGE.x1, STAGE.x2, STAGE.z1, STAGE.z2, STAGE.h); solid(1, STAGE.x2, STAGE.x2 + .30, 3.35, 4.75, .20);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const z = 2.02 + j * .56 + (j > 2 ? 1.16 : 0); put(F('FCHR'), 1, -6.75 + i * .92, z, -HP + ((i * 5 + j * 3) % 5 - 2) * .04, { c: [.2, .2, .45] }); }
  put(F('CTAB'), 1, -2.78, 5.55, HP, { c: [.375, .90, .74], t: 'mixtab' }); put(F('MIXR'), 1, -2.78, 5.65, HP, { y: .742, t: 'mixr' }); put(RM('MSTT'), 1, -2.78, 4.85, -HP, { y: .742 });
  for (const z of [1.80, 6.30]) put(F('PASP'), 1, -7.83, z, HP - (z < 3 ? .2 : -.2), {   /* 무대 앞바닥: 막에 묻히지 않게 */ c: [.25, .30, 1.6], t: 'pasp' }); put(F('PODM'), 1, -9.10, 5.20, HP, { y: .40, c: [.29, .45, 1.2], t: 'podm' }); put(F('WEDG'), 1, -8.50, 3.30, -HP, { y: .40 }); put(RM('MIC'), 1, -9.00, 3.70, HP, { y: .40, c: [.13, .13, 1.5], t: 'mic' });
  for (const z of [2.4, 3.4, 4.7, 5.7]) put(F('PARL'), 1, -7.55, z, -HP, { y: 2.62, t: 'par' });
}
{ // 2층 휴게공간 · 회의실
  const l = room('lng'), c = room('conf'), w = l.x1 + INW, e = l.x2 - INW;
  put('sf_sofa', 1, w + .50, 3.60, HP, { c: [.46, .97, .45], t: 'sofaU1' }); put(F('CFTB'), 1, w + 1.42, 3.60, HP, { c: [.30, .60, .45] }); put(RM('RTBL'), 1, 2.35, 4.60, 0, { c: [.62, .62, .74], t: 'rtab' }); for (const [k, a] of [.4, 2.5, 4.6].entries()) chair(RM('LCHR'), 1, 2.35 + Math.sin(a) * .88, 4.60 + Math.cos(a) * .88, a + PI, k);
  put(RM('BKL'), 1, e - .16, 2.35, -HP, { c: [.15, .45, .85], t: 'booksU' }); put('sf_water_cooler', 1, w + .28, 1.75, HP, { c: [.26, .22, 1.3], t: 'waterU1' }); put('potted_plant_04', 1, w + .34, 6.30, 1, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put('sf_bulletin_board', 1, e - .012, 4.60, -HP, { y: .93, v: [.9, .85, .4], t: 'noticeU' });
  for (const x of [6.35, 8.75]) put(F('MTBL'), 1, x, 4.10, 0, { c: [1.20, .60, .74], t: 'mtab' }); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) chair(F('PCHR'), 1, 5.45 + k * .84, 4.10 + s * .92, s < 0 ? 0 : PI, k + (s > 0 ? 2 : 0));
  put(F('WBRD'), 1, c.x1 + INW, 4.30, HP, { y: 1.45, t: 'wbrd' }); put(S('CABS'), 1, 10.25, SC + .25, 0, { c: [.41, .24, 1.9] }); put(RM('LECT'), 1, 4.75, 6.05, HP + .5, { c: [.40, .45, 1.05], t: 'lect' });
}
{ // 공통 창 커튼 (사무 · 동아리 · 회의실)
  for (const w of WINS) { if (w.k !== 'std' || !/[NS]/.test(w.s)) continue; const r = ROOMS.find(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c > r.x1 && w.c < r.x2); if (!r || !/^(sc|lit|vid|conf|hall)$/.test(r.id)) continue; for (const s of [-1, 1]) put(RM('CURT'), w.l, w.c + s * (w.w / 2 - .03), r.n ? r.z1 + .10 : r.z2 - .10, r.n ? 0 : PI, { y: .84, v: [.8, 1.03, .8] }); }
}

// ───────── 전기 설계: 저압 3상 4선 380/220V 인입 → MP(전기실) → LP-1 · LP-2 → 분기 회로 ─────────
//   lights: 방마다 스위치 하나 = 회로 하나. rect 안의 등기구만 켜고 끈다 · br = 분전반 차단기
const LX = { elec: [1, 2], stor: [1, 2], wm1: [1, 1], ww1: [1, 1], wm2: [1, 1], ww2: [1, 1], sc: [2, 2], ph: [2, 2], mag: [2, 2], lob: [3, 2], dine: [4, 2], band: [2, 2], lit: [2, 2], vid: [2, 2], hall: [3, 2], lng: [2, 2], conf: [3, 2] };
const BR = { elec: 'L1', stor: 'L1', wm1: 'L4', ww1: 'L4', sc: 'L2', ph: 'L2', mag: 'L3', lob: 'L1', dine: 'L3', wm2: 'L4', ww2: 'L4', band: 'L2', lit: 'L2', vid: 'L2', hall: 'L3', lng: 'L1', conf: 'L3' };
export const lampsOf = r => { const [nx, nz] = LX[r.id] || [1, 1], x1 = r.id === 'hall' ? STAGE.x2 + .3 : r.x1, o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.push([x1 + (r.x2 - x1) * (i + .5) / nx, r.fin === 'wet' ? -3.9 : r.z1 + (r.z2 - r.z1) * (j + .5) / nz, r.x2 - x1 < 5 ? 1 : 0]); return o; };
export const LIGHTS = [
  ...ROOMS.filter(r => LX[r.id]).map(r => ({ id: r.id, lvl: r.lvl, name: r.name, br: BR[r.id], lamps: lampsOf(r), rect: [r.x1, r.x2, r.z1, r.z2], sw: r.open ? (r.lvl ? [r.x2 - .01 - INW, 1.62, -HP] : [r.x2 - INW, 6.10, -HP]) : [r.door[0] + .42 + (r.fin === 'wet' ? .22 : .26), r.n ? NC : SC + (r.id === 'mag' ? .061 : 0) /* 편집부실은 벽에 판을 덧댔다 */, r.n ? PI : 0] })),
  ...[0, 1].map(l => ({ id: 'corr' + l, lvl: l, name: `${l + 1}층 복도 · 계단`, br: 'L1', lamps: [...[-8.8, -4.4, 0, 4.4, 8.8].map(x => [x, 0, 0]), ...(l ? [[0, -5.2, 0]] : [[.7, -2.0, 0]])], rect: [-IX, IX, -D.CORR, D.CORR], rect2: [room('st0').x1, room('st0').x2, -IZ, -D.CORR], sw: l ? [room('st1').x2 - INW, -1.75, -HP] : [room('st0').x1 + INW, -1.75, HP] })),
];
// 콘센트 (2구 접지형 · 바닥에서 .30m): [층, x, z, ry, 회로]
const near = (r, list, br) => list.map(([x, z, ry]) => [r.lvl, x, z, ry, br]);
const wx = (id, s) => s < 0 ? room(id).x1 + INW : room(id).x2 - INW;
export const OUTLETS = [
  ...near(room('elec'), [[wx('elec', 1), -2.60, -HP]], 'R1'), ...near(room('stor'), [[wx('stor', 1), -2.60, -HP]], 'R1'), ...near(room('sc'), [[3.72, N0, 0], [5.05, N0, 0], [wx('sc', 1), -2.20, -HP], [wx('sc', -1), -3.40, HP]], 'R1'), ...near(room('ph'), [[7.10, N0, 0], [8.80, N0, 0], [wx('ph', 1), -4.40, -HP], [wx('ph', -1), -3.10, HP]], 'R1'),
  ...near(room('mag'), [[wx('mag', -1), 5.60, HP], [wx('mag', 1), 6.30, -HP], [-7.2, SC, 0]], 'R2'), ...near(room('lob'), [[wx('lob', -1), 4.02, HP], [wx('lob', 1), 5.50, -HP]], 'R2'), ...near(room('dine'), [[wx('dine', 1), 3.48, -HP], [wx('dine', 1), 4.60, -HP], [4.4, SC, 0], [wx('dine', -1), 2.4, HP]], 'R3'),
  ...near(room('band'), [[wx('band', -1), -5.75, HP], [wx('band', -1), -2.70, HP], [wx('band', 1), -5.60, -HP], [-7.4, N0, 0]], 'R1'), ...near(room('lit'), [[5.45, N0, 0], [wx('lit', 1), -2.10, -HP], [wx('lit', -1), -3.40, HP]], 'R1'), ...near(room('vid'), [[7.85, N0, 0], [9.18, N0, 0], [wx('vid', 1), -3.45, -HP], [wx('vid', -1), -3.60, HP]], 'R2'),
  ...near(room('hall'), [[wx('hall', 1), 4.40, -HP], [wx('hall', 1), 6.45, -HP], [-7.6, SC, 0], [-7.6, S0, PI]], 'R3'), ...near(room('lng'), [[wx('lng', -1), 2.35, HP], [wx('lng', 1), 5.60, -HP]], 'R2'), ...near(room('conf'), [[wx('conf', -1), 2.60, HP], [wx('conf', 1), 2.60, -HP], [7.55, SC, 0]], 'R2'),
];
// 분전반 회로표: [회로, 이름, 정격 A, 차단기, 전선 ㎟, 비고]
export const PANELS = [
  { id: 'MP', lvl: 0, name: '주분전반 (3φ4W 380/220V)', main: 'MCCB 4P 100AF/75AT', feed: 'CV 25㎟ × 4C, E 16㎟ — 지중 인입 (본관 전기실)', rows: [['LP-1', '1층 분전반', 50, 'MCCB 4P', 16, '간선'], ['LP-2', '2층 분전반', 50, 'MCCB 4P', 16, '간선'], ['FP', '화재 수신기 (전용)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입'], ['SP', '예비', 30, 'MCCB 4P', 10, '']] },
  { id: 'LP-1', lvl: 0, name: '1층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 로비 · 계단 · 관리실 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '학생회실 · 사진부 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '식당 · 교지편집부실 전등', 20, 'MCCB 2P', 2.5, ''], ['L4', '화장실 전등 · 환풍기', 20, 'ELB 2P 30mA', 2.5, '물 쓰는 곳'], ['R1', '학생회실 · 사진부 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '교지편집부실 · 로비 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R3', '식당 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['P1', '주방 전열 · 배기 팬', 30, 'ELB 2P 30mA', 4, '전용'], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
  { id: 'LP-2', lvl: 1, name: '2층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 휴게공간 · 계단 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '밴드부 · 문예부 · 영상편집실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '소극장 · 회의실 전등', 20, 'MCCB 2P', 2.5, ''], ['L4', '화장실 전등 · 환풍기', 20, 'ELB 2P 30mA', 2.5, '물 쓰는 곳'], ['R1', '밴드부 · 문예부 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '영상편집실 · 회의실 · 휴게 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R3', '소극장 음향 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['P1', '무대 조명', 30, 'ELB 2P 30mA', 4, '전용'], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
];
export const PANEL_AT = { MP: [-IX + INW, -5.95, HP, 0], 'LP-1': [-IX + INW, -4.85, HP, 0], 'LP-2': [8.05, -D.CORR, 0, 1] };   // LP-2 = 2층 복도 북쪽 벽 (전기실 바로 위 간선이 복도 천장으로 지난다)

// ───────── 소방 설계 (2008 기준: 자동화재탐지 · 비상경보 · 옥내소화전 · 소화기 · 유도등 · 비상조명) ─────────
//   감지기: 연기 = 복도 · 계단 · 관리실, 차동식 = 거실, 정온식 = 주방 · 화장실 / 경계 구역 1 = 1층, 2 = 2층, 3 = 계단
const DT = { elec: 'smk', stor: 'dif', wm1: 'fix', ww1: 'fix', wm2: 'fix', ww2: 'fix' };
export const DETECT = [
  ...ROOMS.filter(r => !r.stair && !r.stairTop).flatMap(r => { const k = DT[r.id] || 'dif', w = r.x2 - r.x1; if (r.fin === 'wet') return [[r.lvl, r.cx, -2.6, k]]; if (r.id === 'dine') return [[0, 4.2, 4.04, 'dif'], [0, 9.75, 4.7, 'fix'], [0, 7.0, 4.04, 'dif']]; if (r.id === 'hall') return [[1, -9.4, 4.04, 'dif'], [1, -4.9, 4.04, 'dif']]; const c = (r.z1 + r.z2) / 2; return w > 6 ? [[r.lvl, r.cx - w / 4, c, k], [r.lvl, r.cx + w / 4, c, k]] : [[r.lvl, r.cx, c, k]]; }),
  ...[0, 1].flatMap(l => [-6.6, 6.6].map(x => [l, x, 0, 'smk'])), [1, .65, -4.6, 'smk'],
].map(([l, x, z, k]) => [l, +x.toFixed(3), +z.toFixed(3), k]);
export const HYDRANT = [[0, 4.35, -D.CORR + D.LIN, 0], [1, 4.35, -D.CORR + D.LIN, 0]];   // 옥내소화전함 + 발신기 · 경종 · 위치표시등 (한 줄 입상관)
export const EXTS = [[0, -7.85, -.98, 0], [0, 6.10, .98, PI], [1, -5.90, -.98, 0], [1, 6.10, .98, PI]];
export const EXITS = [[0, IX - .03, 0, -HP, 2.22], [1, -IX + .03, 0, HP, 2.22], [0, 0, IZ - .03, PI, 2.48], [1, 0, -D.CORR + .02, 0, 2.46], [0, 0, D.CORR - .02 + 2.2, PI, 2.52]].slice(0, 4);   // 피난구유도등
export const GUIDES = [[0, -5.75, D.CORR, PI], [0, 7.60, D.CORR, PI], [0, -10.1, -D.CORR, 0], [1, -9.40, D.CORR, PI], [1, 5.80, D.CORR, PI], [1, 9.60, -D.CORR, 0]];   // 복도통로유도등 (바닥 1m 이하)
export const EMLS = [[0, -2.25, -D.CORR, 0], [0, 9.6, -D.CORR, 0], [1, -2.25, -D.CORR, 0], [1, 9.0, D.CORR, PI], [1, -1.62 + .08, -4.2, HP]].slice(0, 4);   // 비상조명등
for (const [f, x, z, ry] of HYDRANT) { put(F('HYDB'), f, x, z, ry, { c: [.35, .11, 1.5], cz: .10, t: 'hyd' + f }); put(F('HYDD'), f, x - .33, z + .19, ry, { t: 'hydd' + f }); }
for (const [f, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', f, x, z + (z < 0 ? .0 : 0), ry, { t: 'ext' });
for (const [f, x, z, ry, y] of EXITS) put(F('EXLD'), f, x, z, ry, { y });
for (const [f, x, z, ry] of GUIDES) put(F('EXLW'), f, x, z, ry, { y: .62, t: 'guide' });
for (const [f, x, z, ry] of EMLS) put(F('EMLT'), f, x, z, ry, { y: 2.12, t: 'emlt' });
for (const [f, x, z, k] of DETECT) put(F(k === 'smk' ? 'SMKD' : k === 'fix' ? 'FIXD' : 'HETD'), f, x, z, 0, { y: D.CEIL });
for (const [f, x, z, ry] of OUTLETS) put(F('WOUT'), f, x, z, ry, { y: .30 });
put(F('ADSX'), 0, 10.30, 4.75, 0, { y: D.CEIL, t: 'adsx' });   // 주방 자동확산소화기
put(F('LPNO'), 1, PANEL_AT['LP-2'][0], -D.CORR + D.LIN, 0, { y: 1.05, c: [.27, .10, .85], cz: .08, t: 'lpnl1' }); put(F('LPND'), 1, PANEL_AT['LP-2'][0] - .25, -D.CORR + D.LIN + .14, 0, { y: 1.05, t: 'lpnd1' });
export const KIT = Object.freeze(K);
// 이야기 조사 지점 (기존 증거 id 그대로): [x, z, y, 층]
export const ANCHORS = { union_locker: [room('sc').x1 + .75, -5.90 + .81, 1.1, 0], union_console: [-2.06, 5.60, 1.0, 1] };
