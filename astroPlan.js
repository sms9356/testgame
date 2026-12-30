// 과학천문관 재건축 설계 데이터 (v574) — 건축 · 전시 · 관측 장비 · 전기 · 소방을 한 벌로 적고 CAD · 블렌더 · 게임(astroBuild.js)이 함께 쓴다 (형식은 libraryPlan.js 와 같다)
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+) · y 위. 현관은 남쪽 가운데. THREE 를 쓰지 않는다 (node tools/cad/dorm_json.mjs <출력> astro)
//   구조: 20 × 16m (예전 터 그대로) · 2층 · 중복도 2.4m · 북쪽 가운데 경간 = ㄷ자 계단실 · 2층 북동 = 돔실: 반자 없이 슬래브까지 트고 1.6m 높인 관측 마루, 지붕의 지름 6.1m 구멍 위에 반지름 3m 돔
//   망원경 기둥은 건물과 떨어져 1층 전시실을 지나 땅까지 내려간다 (발걸음 떨림이 망원경에 닿지 않게)
const PI = Math.PI, HP = PI / 2;
export const D = Object.freeze({ W: 20, D: 16, T: .24, P: .12, LIN: .015, FH: 3.6, CEIL: 2.7, H: 7.2, CORR: 1.2, ENT: 2.0, ENTH: 2.4, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, ZW = D.CORR + D.P / 2;
export const GX = [-9.76, -6.60, -3.60, -1.60, 1.60, 3.60, 6.60, 9.76], NB = GX.length - 1;
export const cxOf = i => (GX[i] + GX[i + 1]) / 2;
const R = (lvl, id, name, b0, b1, n, fin, o = {}) => { const x1 = b0 ? GX[b0] + D.P / 2 : -IX, x2 = b1 < NB - 1 ? GX[b1 + 1] - D.P / 2 : IX; return { lvl, id, name, b: [b0, b1], n, fin, x1, x2, z1: n ? -IZ : ZW + D.P / 2, z2: n ? -ZW - D.P / 2 : IZ, cx: (x1 + x2) / 2, ...o }; };
export const ROOMS = [
  R(0, 'pln', '천체투영실', 0, 2, true, 'proj', { door: [-2.70] }), R(0, 'st0', '계단실', 3, 3, true, 'gen', { open: true, stair: true }), R(0, 'exh', '우주 전시실', 4, 6, true, 'gen', { open: true, gap: [2.10, 5.60] }),
  R(0, 'eqp', '전기 · 장비 보관실', 0, 1, false, 'ind', { door: [-4.60], leaf: 'S' }), R(0, 'lob', '현관 · 로비', 2, 4, false, 'gen', { open: true, lobby: true }), R(0, 'ctl', '관측 제어실', 5, 6, false, 'off', { door: [4.60] }),
  R(1, 'edu', '천문 교육실', 0, 2, true, 'off', { door: [-2.70] }), R(1, 'st1', '계단홀', 3, 3, true, 'gen', { open: true, stairTop: true }), R(1, 'dome', '관측 돔실', 4, 6, true, 'dome', { door: [2.42], leaf: 'S', ceil: 3.6 }),
  R(1, 'prep', '관측 준비실', 0, 1, false, 'off', { door: [-4.60] }), R(1, 'gal', '전시 복도', 2, 4, false, 'gen', { open: true }), R(1, 'chk', '장비 점검실', 5, 6, false, 'ind', { door: [4.60], leaf: 'S' }),
];
export const room = id => ROOMS.find(r => r.id === id);
export const CORRS = [0, 1].map(lvl => ({ lvl, id: 'corr' + lvl, name: '복도', fin: 'gen', x1: -IX, x2: IX, z1: -D.CORR, z2: D.CORR }));
const win = (l, s, c, w = 1.7, y0 = .90, y1 = 2.45) => ({ l, s, c, w, y0, y1, k: 'std' }), high = (l, s, c, w = 1.5) => ({ l, s, c, w, y0: 1.85, y1: 2.45, k: 'high' });
export const WINS = [   // 투영실 · 돔실에는 창이 없다 (빛막이)
  ...[5, 6].map(i => high(0, 'N', cxOf(i))), ...[0, 1].map(i => win(1, 'N', cxOf(i))), win(1, 'N', cxOf(2), 1.2),
  ...[0, 1].map(i => high(0, 'S', cxOf(i))), ...[5, 6].map(i => win(0, 'S', cxOf(i))), win(0, 'S', cxOf(2), 1.0), win(0, 'S', cxOf(4), 1.0),
  ...[0, 1, 5, 6].map(i => win(1, 'S', cxOf(i))), win(1, 'S', cxOf(2), 1.2), win(1, 'S', 0, 2.2), win(1, 'S', cxOf(4), 1.2),
  { l: 0, s: 'N', c: 0, w: 1.4, y0: 2.75, y1: 5.55, k: 'strip' }, ...['W', 'E'].flatMap(s => [win(0, s, 0, 1.2), win(1, s, 0, 1.2)]),
];
export const EXTDOORS = [{ l: 0, s: 'S', c: 0, w: D.ENT, h: D.ENTH, k: 'main' }];
export const HATCH = null;
export const ST = (() => { const r = room('st0'), N = 10, RISE = D.FH / 20, RUN = .28, W = 1.40, zs = -3.90, zl = zs - (N - 1) * RUN; return Object.freeze({ N, RISE, RUN, W, zs, zl, zn: -IZ, x1: r.x1, x2: r.x2, a: [r.x1, r.x1 + W], b: [r.x2 - W, r.x2], land: N * RISE, hole: { x1: r.x1, x2: r.x2, z1: -IZ, z2: zs } }); })();
const INW = D.LIN, N0 = -IZ + INW, S0 = IZ - INW, NC = -ZW - D.P / 2 - INW, SC = ZW + D.P / 2 + INW, NB_ = -D.CORR + INW;   // 북 · 남 외벽 안쪽, 복도 벽의 방 쪽 면, 복도 북벽
// 돔실: 관측 마루(1.6m) · 오르는 계단 9단 · 지붕 구멍 · 돔 자리
export const DOME = (() => { const r = room('dome'), N = 9, H = 1.6, RUN = .27, x = 3.30, z0 = -4.55, zl = z0 - (N - 1) * RUN; return Object.freeze({ N, H, RUN, RISE: H / N, x, z0, zl, cx: 6.50, cz: -4.54, r: 3.0, hole: 3.05, y: 7.85, x1: r.x1, x2: r.x2, z1: r.z1, z2: r.z2 }); })();
const DK = DOME, dy = D.FH + DK.H;
const stepBox = k => ['in:F07', DK.x1 + INW, DK.x, D.FH + .012, D.FH + (k + 1) * DK.RISE, DK.z0 - (k + 1) * DK.RUN, DK.z0 - k * DK.RUN, 'DWEN'];
export const META = {
  id: 'astro', file: 'SM_FAC_ASTRO', ao: 'astro_ao', name: '과학천문관', title: '서린고등학교 과학천문관 재건축', sign: '서 린 과 학 천 문 관', wains: ['lng'], p1: [900, 700], recv: [2.60, false], col: null, tile: false, fins: true, exst: 'none', hole: { x: DK.cx, z: DK.cz, r: DK.hole }, vents: [[-5.2, 5.4], [-2.5, 5.4]],
  skin: { BAND: 'NAVY' }, aok: /^(PIL|NAVY)$/,
  own: L => { const c = (m, h, r) => { const q = m.clone(); q.color.setHex(h); if (r) q.roughness = r; return q; }; return { W01G: () => c(L.W01[0], 0x8fa9c4, .75), W06: () => c(L.W01[0], 0xc9cda6, .85), W07: () => c(L.W01[0], 0x55628a, .95), F07: () => c(L.F05[0], 0x86bd92, .8), F08: () => { const q = c(L.CARPET[0], 0xc4d0ff, 1); q.color.multiplyScalar(2.4); return q; }, NAVY: () => c(L.BAND[0], 0x23395c, .6) }; },   // 아래 벽 하늘색 · 돔실 연두 페인트와 초록 우레탄 바닥 · 투영실 남색
  boxes: [
    ['in:F07', DK.x, DK.x2 - INW, dy - .10, dy, DK.z1 + INW, DK.z2 - INW, 'DWNSE'], ['in:F07', DK.x1 + INW, DK.x, dy - .10, dy, DK.z1 + INW, DK.zl, 'DWNSE'],   // 관측 마루 · 계단참
    ['in:W06', DK.x - .001, DK.x + .10, D.FH + .012, dy - .10, DK.z0, DK.z2 - INW, 'DUENS'], ['in:CONC', DK.x - .02, DK.x + .10, dy - .10, dy + .012, DK.zl, DK.z2 - INW, 'ENS'],   // 마루 옆벽 · 모서리 콘크리트 턱
    ...Array.from({ length: DK.N - 1 }, (_, k) => stepBox(k)), ['in:F07', DK.x1 + INW, DK.x, D.FH + (DK.N - 1) * DK.RISE, dy - .001, DK.zl - .02, DK.zl, 'DUWEN'],
  ],
};

// ───────── 전시 · 장비 배치 (모델 원점 = 밑면 가운데 · 정면 +z · 벽걸이는 벽 쪽 가운데) ─────────
const F = n => 'fac/SM_FAC_' + n, S = n => 'staff/SM_STF_' + n, RM = n => 'room/SM_RM_' + n;
const K = []; const put = (m, f, x, z, ry = 0, o = {}) => { const e = { m, f, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; K.push(e); return e; };
const solid = (f, x1, x2, z1, z2, h, o = {}) => put('COL', f, (x1 + x2) / 2, (z1 + z2) / 2, 0, { c: [(x2 - x1) / 2, (z2 - z1) / 2, h], ...o });
const chair = (m, f, x, z, ry, k = 0, o = {}) => put(m, f, x, z, ry + ((k * 7) % 5 - 2) * .05, { c: [.2, .2, .46], ...o });
const W_ = r => r.x1 + INW, E_ = r => r.x2 - INW;
// 벽에 거는 액자 (.60 × .80 별자리 그림 · 천체 사진): astroBuild 가 그림을 끼운다 — [층, x, y(가운데), z, ry, 그림 번호]
export const CHARTS = [], hang = (f, x, y, z, ry, n) => { CHARTS.push([f, x, y, z, ry, n]); put(F('CFRM'), f, x, z, ry, { y, t: 'chart' }); };
export const HANG = [];   // 천장에 매단 행성: [층, x, z, 모델, 줄 길이]
{ // 현관 · 로비: 안내대 · 긴 의자 · 별자리 액자 · 관람 안내
  const r = room('lob'), w = W_(r), e = E_(r);
  put(F('INFO'), 0, e - .42, 3.70, -HP, { c: [.36, .92, 1.0], t: 'info' }); put(F('LBCH'), 0, w + .24, 5.00, HP, { c: [.19, .75, .44], t: 'bench' }); put('potted_plant_04', 0, w + .34, 7.10, .4, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put('sf_water_cooler', 0, e - .28, 5.60, -HP, { c: [.22, .26, 1.3], t: 'water0' }); put('sf_bulletin_board', 0, w + .012, 2.80, HP, { y: .93, v: [.9, .85, .4], t: 'notice' });
  put(F('UMBR'), 0, 1.42, S0 - .24, 0, { c: [.16, .16, .6], t: 'umb' }); put('potted_plant_04', 0, e - .34, 7.10, 1.9, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); for (const [x, z, m, L] of [[-1.75, 5.58, 'HPLA', .34], [1.75, 5.58, 'HPLD', .30]]) { HANG.push([0, x, z, m, L]); put(F(m), 0, x, z, 0, { y: D.CEIL, t: 'hpl' }); }
  hang(0, w, 1.62, 4.55, HP, 0); hang(0, w, 1.62, 5.40, HP, 1); put(F('XPNL'), 0, e - .06, 2.05, -HP, { c: [.05, .62, 2.4], t: 'xpnl' });
}
{ // 우주 전시실: 태양계 모형 · 망원경 기둥 · 운석 진열장 · 성도판 · 천구의 · 자료 판 · 매단 행성
  const r = room('exh'), w = W_(r), e = E_(r);
  put(F('PLTB'), 0, 4.10, -4.20, 0, { c: [.50, .50, .8], t: 'orrery' }); solid(0, DK.cx - .26, DK.cx + .26, DK.cz - .26, DK.cz + .26, 2.7); put(F('PCOL'), 0, DK.cx, DK.cz, 0, { t: 'pcol' });
  put(F('VTLA'), 0, 3.62, N0 + .32, 0, { c: [.61, .31, 2.1], t: 'vtla' }); put(F('VTLB'), 0, 6.64, N0 + .32, 0, { c: [.61, .31, 2.1], t: 'vtlb' }); put(F('CELG'), 0, 5.12, -7.20, .4, { c: [.33, .33, 1.1], t: 'celg' });
  for (const [z, n] of [[-2.75, 2], [-6.00, 4], [-6.80, 5]]) hang(0, w, 1.66, z, HP, n);
  put(F('SBRD'), 0, e, -4.55, -HP, { y: 1.55, t: 'sbrd' }); put(F('XPNL'), 0, e - .06, -2.05, -HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 0, 2.31, N0 + .06, 0, { c: [.62, .05, 2.4], t: 'xpnl' }); put(F('XPNL'), 0, e - .06, -6.90, -HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 0, 7.20, NC - .06, PI, { c: [.62, .05, 2.4], t: 'xpnl' }); put(F('LBCH'), 0, 8.75, -2.85, 0, { c: [.75, .19, .44], t: 'bench' });
  for (const [x, z, m, L] of [[2.70, -2.60, 'HPLA', .42], [4.90, -5.75, 'HPLB', .30], [6.10, -2.70, 'HPLC', .36], [8.20, -5.90, 'HPLD', .34], [8.55, -3.90, 'HPLC', .24]]) { HANG.push([0, x, z, m, L]); put(F(m), 0, x, z, 0, { y: D.CEIL, t: 'hpl' }); }
}
{ // 천체투영실: 가운데 투영기 · 둥근 두 줄 좌석 · 조작 책상 · 별자리 액자
  const r = room('pln'), cx = -5.71, cz = -4.54, w = W_(r), e = E_(r);
  put(F('PROJ'), 0, cx, cz, 0, { c: [.34, .44, 1.3], cz: .14, t: 'proj' });
  for (const [rr, n, off] of [[1.50, 7, 0], [2.42, 12, 0]]) for (let k = 0; k < n; k++) { const a = -PI * .5 - off + (k + .5) * 2 * PI / n, x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr; if ([.78, -.875].some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < (rr < 2 ? .67 : .40))) continue;   // 통로 둘: 문 쪽 · 조작 책상 쪽 (투영기 앞은 비운다)
    const s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)); put(F('PSEA'), 0, x, z, PI + a, { c: [.24 * c + .40 * s, .24 * s + .40 * c, .46], cx: +(Math.sin(a) * .14).toFixed(3), cz: +(Math.cos(a) * .14).toFixed(3), ...(rr < 2 ? { t: 'psea' } : {}) }); }   // 등받이가 뒤로(바깥으로) 젖혀져 있다
  put(S('DESK'), 0, -9.05, -1.75, PI, { c: [.60, .35, .74], t: 'pctl' }); put(F('MIXR'), 0, -9.05, -1.74, PI, { y: .74, v: [.62, .7, .7] });
}
{ // 전기 · 장비 보관실: 주분전반 · 화재 수신기 · 망원경 상자 · 접이의자 묶음 · 작은 망원경
  const r = room('eqp'), w = W_(r), e = E_(r);
  put(F('MPNL'), 0, w + .19, 5.60, HP, { c: [.19, .40, 1.9], t: 'mpnl' }); put(F('LPNO'), 0, w, 4.40, HP, { y: 1.05, c: [.10, .27, .85], cx: .08, t: 'lpnl0' }); put(F('LPND'), 0, w + .14, 4.65, HP, { y: 1.05, t: 'lpnd0' }); put(F('FRCV'), 0, w, 2.60, HP, { y: 1.02, c: [.10, .30, .8], cx: .09, t: 'recv' }); put(F('TRAY'), 0, w + .22, 4.45, HP, { y: 2.42 }); put(F('RMAT'), 0, w + .80, 5.00, HP);
  for (const [k, x] of [-8.60, -7.68, -6.76].entries()) put(F('ARC' + (k + 1)), 0, x, S0 - .24, PI, { c: [.45, .23, 1.8], t: 'shelf' }); put(S('CABG'), 0, e - .25, 5.20, -HP, { c: [.23, .45, 1.9], t: 'cabg' }); put(S('CABG'), 0, e - .25, 6.12, -HP, { c: [.23, .45, 1.9], t: 'cabg' });
  put(F('SCBX'), 0, -7.20, SC + .24, 0, { c: [.70, .22, .5], t: 'scbx' }); put(F('FCHS'), 0, -5.60, S0 - .21, PI, { c: [.32, .18, .85], t: 'fchs' }); put(F('TRPS'), 0, e - .55, 3.95, -.8, { c: [.38, .38, 1.4], t: 'trps' });
  put(F('FCHS'), 0, -4.92, S0 - .21, PI, { c: [.32, .18, .85], t: 'fchs' }); put(F('OHPT'), 0, e - .36, 2.98, -HP, { c: [.26, .31, 1.39], t: 'ohp' }); put(S('BOXES'), 0, -8.62, SC + .24, 0, { c: [.37, .2, .27], t: 'boxes' }); put(S('BOXES'), 0, -8.60, SC + .25, .12, { y: .27 });
}
{ // 관측 제어실: 관측 조작대 2 · 장비 랙 · 기록 책상
  const r = room('ctl'), w = W_(r), e = E_(r);
  for (const [k, x] of [6.10, 8.25].entries()) { put(F('OCON'), 0, x, S0 - .50, PI, { c: [.90, .40, 1.1], t: 'ocon' + k }); put(S('CHAIR'), 0, x + .08, S0 - 1.24, k ? .3 : -.2, { c: [.25, .25, .5] }); }
  put(F('SRCK'), 0, 9.41, 6.35, -HP, { c: [.32, .31, 1.9], t: 'srck' }); put(F('SRCK'), 0, 9.41, 5.70, -HP, { c: [.32, .31, 1.9] }); put(S('DESK'), 0, 8.40, SC + .37, 0, { c: [.60, .35, .74], t: 'logd' }); put(S('CHAIR'), 0, 8.42, SC + 1.14, PI + .2, { c: [.25, .25, .5] }); put(S('PC'), 0, 8.55, SC + .30, 0, { y: .74, t: 'pc' }); put(S('PHONE'), 0, 7.95, SC + .40, 0, { y: .74, t: 'phone' });
  put(F('WBRD'), 0, w, 5.60, HP, { y: 1.45, v: [.8, .9, 1], t: 'wbrd' }); put(RM('BKL'), 0, 6.60, SC + .16, 0, { c: [.45, .15, .85], t: 'books' }); put(F('GLOB'), 0, 6.84, SC + .16, .5, { y: .85 });
  put(F('CTAB'), 0, 6.60, 4.15, 0, { c: [.90, .37, .74], t: 'ctab' }); chair(F('PCHR'), 0, 6.20, 3.48, 0, 1); chair(F('PCHR'), 0, 7.02, 4.82, PI, 3); put(S('CABG'), 0, w + .25, 3.70, HP, { c: [.23, .45, 1.9], t: 'cabg' }); put('wall_clock', 0, 6.60, SC, 0, { y: 2.18 }); hang(0, e, 1.62, 3.10, -HP, 6); hang(0, e, 1.62, 2.30, -HP, 0);
}
{ // 천문 교육실: 칠판 · 실습 탁자 4 · 접이식 망원경 2 · 자료 서가
  const r = room('edu'), w = W_(r), e = E_(r);
  put(F('CHBD'), 1, w, -4.54, HP, { y: 1.52, t: 'chbd' }); put('wall_clock', 1, w, -4.54, HP, { y: 2.42 }); put(RM('TDESK'), 1, w + 1.05, -6.05, HP, { c: [.30, .30, .72], t: 'tdesk' }); put(F('CELG'), 1, w + .55, -7.05, 1.2, { c: [.33, .33, 1.1], t: 'celg' });
  for (const [i, x] of [-6.65, -4.45].entries()) for (const [j, z] of [-6.15, -3.35].entries()) { put(F('CTAB'), 1, x, z, HP, { c: [.37, .90, .74], t: 'etab' + (i * 2 + j) }); for (const s of [-1, 1]) for (const d of [-.45, .45]) chair(F('PCHR'), 1, x + s * .68, z + d, -s * HP, i * 3 + j + (d > 0 ? 1 : 0)); }
  put(F('TRPS'), 1, -2.35, -6.95, .5, { c: [.38, .38, 1.4], t: 'trps' }); put(RM('BKL'), 1, e - .16, -4.30, -HP, { c: [.15, .45, .85], t: 'books' }); put(RM('BKL'), 1, e - .16, -5.21, -HP, { c: [.15, .45, .85], t: 'books' }); hang(1, -7.4, 1.62, NC, PI, 2); hang(1, -6.5, 1.62, NC, PI, 3); hang(1, -5.6, 1.62, NC, PI, 4);
}
{ // 관측 돔실: 계단 · 관측 마루 · 난간 · 망원경 · 기록 책상 · 붉은 등 · 접이의자 · 돔 (돔 · 망원경 윗부분은 astroBuild 가 움직이는 묶음으로 세운다)
  const r = room('dome'), w = W_(r), e = E_(r), H = DK.H;
  for (let k = 0; k < DK.N - 1; k++) solid(1, DK.x1, DK.x, DK.z0 - (k + 1) * DK.RUN, DK.z0 - k * DK.RUN, (k + 1) * DK.RISE, { deck: 1 }); solid(1, DK.x1, DK.x, DK.z1, DK.zl, H, { deck: 1 }); solid(1, DK.x, DK.x2, DK.z1, DK.z2, H, { deck: 1 });
  solid(1, DK.x, DK.x + .07, DK.zl, DK.z2, 1.10, { y: H }); put(F('DRAL'), 1, DK.x + .035, (DK.zl + DK.z2) / 2, HP, { y: H, t: 'drail' }); put(F('DHRL'), 1, w, (DK.z0 + DK.zl) / 2, HP, {});   // 마루 난간 · 계단 벽 손잡이
  put(F('TPIR'), 1, DK.cx, DK.cz, 0, { y: H, c: [.37, .31, 1.2], cx: .06, t: 'pier' });
  put(F('ODSK2'), 1, e - .33, -5.55, -HP, { y: H, c: [.30, .70, .74], t: 'odesk' }); put(S('PC'), 1, e - .33, -5.80, -HP, { y: H + .74, t: 'opc', v: [.92, .92, .92] }); put(F('RLMP'), 1, e - .30, -5.05, -HP, { y: H + .74, t: 'rlamp' });
  chair(F('FCHR'), 1, e - .98, -5.80, HP, 1, { y: H }); chair(F('FCHR'), 1, e - 1.02, -5.12, HP, 4, { y: H }); put(F('CABN'), 1, e - .24, -3.95, -HP, { y: H, c: [.23, .31, .9], t: 'cabn' }); put(F('STPL'), 1, DK.cx - .30, DK.cz + 1.25, .5, { y: H, c: [.20, .23, .45], t: 'stpl' });
  put(F('DCBX'), 1, 7.55, NC, PI, { y: H + 1.25, t: 'dcbx' }); put(F('DCHN'), 1, 4.245, -6.379, .885, { y: H + 2.50, t: 'dchn' });   // 슬릿 전동 단추함 · 돔 돌리는 손사슬
}
{ // 관측 준비실
  const r = room('prep'), w = W_(r), e = E_(r);
  put(F('MTBL'), 1, -7.40, 4.80, 0, { c: [1.20, .60, .74], t: 'mtab' }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) chair(F('FCHR'), 1, -8.20 + k * .80, 4.80 + s * .92, s < 0 ? 0 : PI, k + (s > 0 ? 3 : 0)); put(F('WBRD'), 1, w, 4.80, HP, { y: 1.45, t: 'wbrd' }); put(S('CABG'), 1, e - .25, 5.40, -HP, { c: [.23, .45, 1.9], t: 'cabg' }); put(F('COAT'), 1, e - .30, 6.55, -HP, { c: [.2, .2, 1.7], t: 'coat' }); put(F('SCBX'), 1, -7.60, S0 - .26, PI, { c: [.70, .22, .5], t: 'scbx' }); for (const [k, z] of [1.72, 2.13, 2.54, 2.95].entries()) put(F('DLK'), 1, w + .26, z, HP, { c: [.25, .20, 1.8], ...(k === 1 ? { t: 'lock' } : {}) });   // 관측용 점퍼 사물함
  for (const [x, y, a] of [[-7.95, .49, .04], [-7.94, .588, -.05], [-7.30, .49, -.03]]) put(F('BLNK'), 1, x, S0 - .26, PI + a, { y });   // 상자 위 개어 놓은 담요
  hang(1, -7.80, 1.62, SC, 0, 5); hang(1, -6.90, 1.62, SC, 0, 6);
}
{ // 전시 복도: 진열장 · 천문부 자료 판 4 · 긴 의자
  const r = room('gal'), w = W_(r), e = E_(r);
  put(F('XPNL'), 1, w + .06, 2.35, HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 1, w + .06, 3.75, HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 1, e - .06, 2.35, -HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 1, e - .06, 3.75, -HP, { c: [.05, .62, 2.4], t: 'xpnl' });
  put(F('VTLA'), 1, w + .32, 5.70, HP, { c: [.31, .61, 2.1], t: 'vtla' }); put(F('VTLB'), 1, e - .32, 5.70, -HP, { c: [.31, .61, 2.1], t: 'vtlb' }); put(F('LBCH'), 1, 0, S0 - .26, PI, { c: [.75, .19, .44], t: 'bench' }); put(F('SCOP'), 1, .20, 4.20, 0, { c: [.50, .95, 2.0], cx: -.20, cz: -.20, t: 'scop' });   // 한가운데 = 천문부가 처음 쓰던 굴절 망원경
}
{ // 장비 점검실: 작업대 · 공구 선반 · 분해한 망원경
  const r = room('chk'), w = W_(r), e = E_(r);
  put(F('CTAB'), 1, 7.60, S0 - .40, PI, { c: [.90, .37, .74], t: 'ctab' }); put(F('SCPT'), 1, 7.60, S0 - .42, PI, { y: .74, t: 'scpt' }); chair(F('PCHR'), 1, 7.50, S0 - 1.10, 0, 1); put(F('ARC1'), 1, e - .24, 2.60, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC2'), 1, e - .24, 3.52, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(S('CABG'), 1, w + .25, 5.30, HP, { c: [.23, .45, 1.9], t: 'cabg' }); put(S('BOXES'), 1, 6.40, SC + .24, 0, { c: [.37, .2, .27], t: 'boxes' });
  put(F('WBNH'), 1, 7.95, SC + .40, 0, { c: [.90, .38, 1.07], t: 'wkb' }); put(F('TLBD'), 1, 7.95, SC, 0, { y: 1.28, t: 'tlbd' }); put(F('SCBX'), 1, w + .26, 3.55, HP, { c: [.22, .70, .5], t: 'scbx' }); put(F('TRPS'), 1, w + .55, 6.95, .8, { c: [.38, .38, 1.4], t: 'trps' }); put('metal_tool_chest', 1, 9.10, S0 - .24, PI, { c: [.35, .21, .65], cx: .03, t: 'tchest' });
}
for (const w of WINS) { if (w.k !== 'std' || !/[NS]/.test(w.s)) continue; const r = ROOMS.find(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c > r.x1 && w.c < r.x2); if (!r || !/^(ctl|edu|prep)$/.test(r.id)) continue; for (const s of [-1, 1]) put(RM('CURT'), w.l, w.c + s * (w.w / 2 - .03), r.n ? r.z1 + .10 : r.z2 - .10, r.n ? 0 : PI, { y: .84, v: [.8, 1.03, .8] }); }

// ───────── 전기 설계: 저압 3상 4선 380/220V 인입 → MP(보관실) → LP-1 · LP-2 → 분기 회로. 투영기 · 돔 전동기는 전용 회로 P1 ─────────
const LX = { pln: [[-9.2, -7.2], [-9.2, -2.9], [-2.2, -7.2], [-2.2, -4.0]].map(p => [...p, 1]), dome: [[2.45, -2.75, 1], [2.45, -5.3, 1], [3.95, -1.75, 0], [9.05, -1.75, 0], [9.10, -7.35, 0], [4.00, -7.35, 0]] };
const GRD = { exh: [3, 2], eqp: [2, 2], lob: [2, 3], ctl: [2, 3], edu: [3, 3], prep: [2, 3], gal: [2, 3], chk: [2, 2] };
const BR = { pln: 'L2', exh: 'L2', eqp: 'L1', lob: 'L1', ctl: 'L3', edu: 'L2', dome: 'L3', prep: 'L3', gal: 'L1', chk: 'L3' };
export const lampsOf = r => { if (LX[r.id]) return LX[r.id]; const [nx, nz] = GRD[r.id], o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.push([r.x1 + (r.x2 - r.x1) * (i + .5) / nx, r.z1 + (r.z2 - r.z1) * (j + .5) / nz, 0]); return o; };
const SW = { exh: [5.92, NC, PI], lob: [room('lob').x1 + INW, 1.62, HP], gal: [room('gal').x1 + INW, 1.58, HP], dome: [3.02, NC, PI] };
export const LIGHTS = [
  ...ROOMS.filter(r => BR[r.id]).map(r => ({ id: r.id, lvl: r.lvl, name: r.name, br: BR[r.id], lamps: lampsOf(r), ...(r.ceil ? { y: r.ceil } : {}), rect: [r.x1, r.x2, r.z1, r.z2], sw: SW[r.id] || [r.door[0] + .71, r.n ? NC : SC, r.n ? PI : 0] })),
  ...[0, 1].map(l => ({ id: 'corr' + l, lvl: l, name: `${l + 1}층 복도 · 계단`, br: 'L1', lamps: [...[-7.4, -3.7, 0, 3.7, 7.4].map(x => [x, 0, 0]), l ? [0, -5.6, 0] : [0, -2.6, 0]], rect: [-IX, IX, -D.CORR, D.CORR], rect2: [room('st0').x1, room('st0').x2, -IZ, -D.CORR], sw: [l ? 1.62 + .22 : -1.84, NB_, 0] })),
];
const near = (r, list, br) => list.map(([x, z, ry]) => [r.lvl, x, z, ry, br]), wx = (id, s) => s < 0 ? W_(room(id)) : E_(room(id));
// 콘센트 (2구 접지형 · 바닥에서 .30m): [층, x, z, ry, 회로, 바닥 높이]
export const OUTLETS = [
  ...near(room('lob'), [[wx('lob', 1), 5.10, -HP], [wx('lob', -1), 6.30, HP]], 'R1'), ...near(room('eqp'), [[wx('eqp', 1), 4.60, -HP], [-6.10, SC, 0]], 'R1'), ...near(room('exh'), [[wx('exh', -1), -5.0, HP], [wx('exh', 1), -3.20, -HP]], 'R1'), ...near(room('ctl'), [[7.20, S0, PI], [9.0, S0, PI], [7.70, SC, 0], [wx('ctl', 1), 4.9, -HP]], 'R2'), ...near(room('pln'), [[-8.2, NC, PI]], 'R1'),
  ...near(room('edu'), [[wx('edu', -1), -3.0, HP], [wx('edu', 1), -2.6, -HP]], 'R1'), ...near(room('prep'), [[wx('prep', -1), 6.4, HP], [-6.1, SC, 0]], 'R1'), ...near(room('chk'), [[8.8, S0, PI], [5.6, SC, 0]], 'R1'), [1, wx('dome', 1), -6.55, -HP, 'R2', DK.H], [1, wx('dome', 1), -4.50, -HP, 'R2', DK.H],
];
export const PANELS = [
  { id: 'MP', lvl: 0, name: '주분전반 (3φ4W 380/220V)', main: 'MCCB 4P 100AF/75AT', feed: 'CV 25㎟ × 4C, E 16㎟ — 지중 인입 (본관 전기실)', rows: [['LP-1', '1층 분전반', 50, 'MCCB 4P', 16, '간선'], ['LP-2', '2층 분전반', 50, 'MCCB 4P', 16, '간선'], ['FP', '화재 수신기 (전용)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입'], ['SP', '예비', 30, 'MCCB 4P', 10, '']] },
  { id: 'LP-1', lvl: 0, name: '1층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 로비 · 보관실 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '투영실 · 우주 전시실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '관측 제어실 전등', 20, 'MCCB 2P', 2.5, ''], ['P1', '천체 투영기', 20, 'ELB 2P 30mA', 2.5, '전용'], ['R1', '전시실 · 로비 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '관측 조작대 · 장비 랙', 20, 'ELB 2P 30mA', 2.5, ''], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
  { id: 'LP-2', lvl: 1, name: '2층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 계단 · 전시 복도 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '천문 교육실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '돔실 · 준비실 · 점검실 전등', 20, 'MCCB 2P', 2.5, ''], ['P1', '돔 슬릿 전동기 · 적도의', 20, 'ELB 2P 30mA', 2.5, '전용'], ['R1', '교육실 · 준비실 · 점검실 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '돔실 관측 책상 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
];
export const PANEL_AT = { MP: [-IX + INW, 5.60, HP, 0], 'LP-1': [-IX + INW, 4.40, HP, 0], 'LP-2': [8.60, -D.CORR, 0, 1] };

// ───────── 소방 (2008 기준) · 환기 ─────────
export const DETECT = [
  ...ROOMS.filter(r => !r.stair && !r.stairTop && r.id !== 'dome').flatMap(r => { const k = /^(eqp|ctl|pln)$/.test(r.id) ? 'smk' : 'dif'; return r.id === 'pln' ? [[0, -9.2, -5.0, k], [0, -2.2, -5.6, k]] : [[r.lvl, r.cx + (r.id === 'exh' || r.id === 'edu' ? 1.3 : 0), (r.z1 + r.z2) / 2 + (r.n ? .02 : 1.0), k]]; }),
  [1, 2.45, -4.0, 'smk', D.FH], [1, 9.2, -2.6, 'smk', D.FH], ...[0, 1].flatMap(l => [-5.6, 5.6].map(x => [l, x, 0, 'smk'])), [1, .65, -4.8, 'smk'],
].map(([l, x, z, k, y]) => [l, +x.toFixed(3), +z.toFixed(3), k, ...(y ? [y] : [])]);
export const HYDRANT = [[0, 7.40, NB_, 0], [1, 6.40, NB_, 0]];
export const EXTS = [[0, 6.70, -.98, 0], [0, -5.60, -.98, 0], [1, 5.70, -.98, 0], [1, -5.60, -.98, 0]];
export const EXITS = [[0, 0, IZ - .03, PI, 2.48], [1, 0, -D.CORR + .02, 0, 2.46]];
export const GUIDES = [[0, -7.20, -D.CORR, 0], [0, 8.60, -D.CORR, 0], [1, -7.20, -D.CORR, 0], [1, 7.40, -D.CORR, 0]];
export const EMLS = [[0, -4.20, -D.CORR, 0], [0, 8.60, -D.CORR, 0], [1, -4.20, -D.CORR, 0], [1, 4.40, -D.CORR, 0]];
export const FANS = [[0, -9.30, IZ - .03, PI, 2.24], [1, 9.44, IZ - .03, PI, 2.24], [1, 9.35, -IZ + .03, 0, 3.20]];   // 보관실 · 점검실 · 돔실 벽 환풍기 Ø250
for (const [f, x, z, ry] of HYDRANT) { put(F('HYDB'), f, x, z, ry, { c: [.35, .11, 1.5], cz: .10, t: 'hyd' + f }); put(F('HYDD'), f, x - .33, z + .19, ry, { t: 'hydd' + f }); }
for (const [f, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', f, x, z, ry, { t: 'ext' }); put('korean_fire_extinguisher_01', 1, 9.45, -2.45, -HP, { y: DK.H, t: 'ext' });
for (const [f, x, z, ry, y] of EXITS) put(F('EXLD'), f, x, z, ry, { y });
for (const [f, x, z, ry] of GUIDES) put(F('EXLW'), f, x, z, ry, { y: .62, t: 'guide' });
for (const [f, x, z, ry] of EMLS) put(F('EMLT'), f, x, z, ry, { y: 2.12, t: 'emlt' });
for (const [f, x, z, k, y] of DETECT) put(F(k === 'smk' ? 'SMKD' : k === 'fix' ? 'FIXD' : 'HETD'), f, x, z, 0, { y: y || D.CEIL });
for (const [f, x, z, ry, , y] of OUTLETS) put(F('WOUT'), f, x, z, ry, { y: (y || 0) + .30 });
for (const [f, x, z, ry, y] of FANS) put(F('VFAN'), f, x, z, ry, { y, t: 'vfan' });
put(F('LPNO'), 1, PANEL_AT['LP-2'][0], NB_, 0, { y: 1.05, c: [.27, .10, .85], cz: .08, t: 'lpnl1' }); put(F('LPND'), 1, PANEL_AT['LP-2'][0] - .25, NB_ + .14, 0, { y: 1.05, t: 'lpnd1' });
export const KIT = Object.freeze(K);
// 이야기 조사 지점 (기존 증거 id 그대로): [x, z, y, 층]. astro_scope 는 관측 책상 위 관측 일지 (망원경 자체는 astroLife.js 로 돌리고 들여다본다)
export const ANCHORS = { astro_console: [6.10, S0 - 1.55, 1.1, 0], astro_orrery: [4.10, -3.15, 1.1, 0], astro_case: [3.62, -6.55, 1.1, 0], astro_scope: [IX - .98, -5.45, DK.H + 1.0, 1] };
// 관람 동선 (도면): [층, 점들]
export const ROUTE = [[0, [[0, 8.0], [0, 3.6], [-1.2, 3.4], [-1.2, .3], [2.9, .3], [2.9, -5.6], [6.0, -6.5], [7.9, -5.4], [7.9, -3.3], [5.4, -2.9], [5.2, -.3], [-2.7, -.3], [-2.7, -2.4], [-3.4, -3.0]]], [1, [[.8, -3.6], [.8, -.3], [2.4, -.3], [2.4, -6.4], [2.9, -7.2], [5.2, -7.0], [5.2, -3.2], [6.8, -2.6]]]];
