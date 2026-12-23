// 중앙학술정보관(도서관) 재건축 설계 데이터 (v556) — 건축 · 가구 · 전기 · 소방을 한 벌로 적고 CAD · 블렌더 · 게임(libraryBuild.js)이 함께 쓴다 (형식은 unionPlan.js 와 같다)
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+) · y 위. 현관은 서쪽 (큰길) → 가운데 복도가 그대로 이어진다. THREE 를 쓰지 않는다 (node tools/cad/dorm_json.mjs <출력> library)
//   구조: 22 × 18m · 2층 · 중복도 2.4m · 북쪽 가운데 경간 = ㄷ자 계단실(앞은 트인 계단홀) · 화장실은 위아래층 같은 자리 · 2층 동쪽 = 옥외 비상계단
const PI = Math.PI, HP = PI / 2;
export const D = Object.freeze({ W: 22, D: 18, T: .24, P: .12, LIN: .015, FH: 3.6, CEIL: 2.7, H: 7.2, CORR: 1.2, ENT: 2.0, ENTH: 2.4, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, ZW = D.CORR + D.P / 2;
export const GX = [-10.76, -8.40, -6.08, -3.84, -1.60, 1.60, 3.84, 6.08, 8.40, 10.76], NB = GX.length - 1;
export const cxOf = i => (GX[i] + GX[i + 1]) / 2;
const R = (lvl, id, name, b0, b1, n, fin, o = {}) => { const x1 = b0 ? GX[b0] + D.P / 2 : -IX, x2 = b1 < NB - 1 ? GX[b1 + 1] - D.P / 2 : IX; return { lvl, id, name, b: [b0, b1], n, fin, x1, x2, z1: n ? -IZ : ZW + D.P / 2, z2: n ? -ZW - D.P / 2 : IZ, cx: (x1 + x2) / 2, ...o }; };
export const ROOMS = [
  R(0, 'ofc', '사서실 · 정리실', 0, 1, true, 'off', { door: [-7.00] }), R(0, 'wm1', '남자 화장실', 2, 2, true, 'wet', { door: [-4.66], leaf: 'W' }), R(0, 'ww1', '여자 화장실', 3, 3, true, 'wet', { door: [-3.02], leaf: 'W' }),
  R(0, 'st0', '계단실', 4, 4, true, 'gen', { open: true, stair: true }), R(0, 'mf', '신문 · 정기간행물실', 5, 8, true, 'read', { door: [2.55] }),
  R(0, 'lob', '현관 · 로비', 0, 2, false, 'gen', { open: true, lobby: true }), R(0, 'ref', '종합자료실', 3, 8, false, 'read', { door: [-2.90, 9.70] }),
  R(1, 'grp', '그룹학습실', 0, 1, true, 'off', { door: [-7.00] }), R(1, 'wm2', '남자 화장실', 2, 2, true, 'wet', { door: [-4.66], leaf: 'W' }), R(1, 'ww2', '여자 화장실', 3, 3, true, 'wet', { door: [-3.02], leaf: 'W' }),
  R(1, 'st1', '계단홀', 4, 4, true, 'gen', { open: true, stairTop: true }), R(1, 'mm', '멀티미디어실', 5, 8, true, 'off', { door: [2.55] }),
  R(1, 'free', '자유열람실', 0, 4, false, 'read', { door: [-5.50, .60] }), R(1, 'stk', '보존서고', 5, 8, false, 'ind', { door: [2.60], leaf: 'S' }),
];
export const room = id => ROOMS.find(r => r.id === id);
export const CORRS = [0, 1].map(lvl => ({ lvl, id: 'corr' + lvl, name: '복도', fin: 'gen', x1: -IX, x2: IX, z1: -D.CORR, z2: D.CORR }));
const win = (l, s, c, w = 1.7, y0 = .90, y1 = 2.45) => ({ l, s, c, w, y0, y1, k: 'std' }), high = (l, s, c, w = 1.5) => ({ l, s, c, w, y0: 1.85, y1: 2.45, k: 'high' });
export const WINS = [
  ...[0, 1, 5, 6, 7, 8].flatMap(i => [win(0, 'N', cxOf(i)), win(1, 'N', cxOf(i))]), ...[0, 1, 2, 3, 5, 6, 7, 8].map(i => win(0, 'S', cxOf(i))), win(0, 'S', 0, 2.4), ...[0, 1, 2, 3].map(i => win(1, 'S', cxOf(i))), win(1, 'S', 0, 2.4), ...[5, 6, 7, 8].map(i => high(1, 'S', cxOf(i))),   // 서고는 햇빛이 책에 닿지 않게 높은 창
  { l: 0, s: 'N', c: 0, w: 1.4, y0: 2.75, y1: 5.55, k: 'strip' }, win(1, 'W', 0, 1.7), win(1, 'W', 5.0, 1.7), win(0, 'E', 0, 1.2),
];
export const EXTDOORS = [{ l: 0, s: 'W', c: 0, w: D.ENT, h: D.ENTH, k: 'main' }, { l: 1, s: 'E', c: 0, w: 1.0, h: 2.1, k: 'fire' }];
export const HATCH = { x: GX[3], z1: 3.30, z2: 4.50, y0: 1.0, y1: 1.95 };   // 반납 창구 (로비 ↔ 종합자료실 사서 데스크)
export const ST = (() => { const r = room('st0'), N = 10, RISE = D.FH / 20, RUN = .28, W = 1.40, zs = -5.00, zl = zs - (N - 1) * RUN; return Object.freeze({ N, RISE, RUN, W, zs, zl, zn: -IZ, x1: r.x1, x2: r.x2, a: [r.x1, r.x1 + W], b: [r.x2 - W, r.x2], land: N * RISE, hole: { x1: r.x1, x2: r.x2, z1: -IZ, z2: zs } }); })();
const INW = D.LIN, N0 = -IZ + INW, S0 = IZ - INW, NC = -ZW - D.P / 2 - INW, SC = ZW + D.P / 2 + INW, PSZ = -7.34;   // 북 · 남 외벽 안쪽, 복도 벽의 방 쪽 면, 화장실 배관실 앞벽
export const META = {
  id: 'library', file: 'SM_FAC_LIBRARY', ao: 'library_ao', name: '중앙학술정보관', title: '서린고등학교 중앙학술정보관 재건축', sign: '중 앙 학 술 정 보 관', wains: ['lng'], main: 'W', exst: 'E', p1: [300, 0], recv: [-5.90, false], col: { x: GX[2], z: 5.0 }, tile: false, fins: true,
  skin: { PAINT: 'BRICK', PIL: 'PAINT', BRICK: 'GRANITE', BAND: 'PAINT' },
  boxes: [0, 1].flatMap(f => ['wm1', 'ww1'].map(id => { const r = room(id); return ['in:W05', r.x1 + INW, r.x2 - INW, f * D.FH + .01, f * D.FH + D.CEIL, -IZ + .02, PSZ]; })),   // 화장실 뒤 배관실
};

// ───────── 가구 배치 (모델 원점 = 밑면 가운데 · 정면 +z) ─────────
const F = n => 'fac/SM_FAC_' + n, S = n => 'staff/SM_STF_' + n, RM = n => 'room/SM_RM_' + n;
const K = []; const put = (m, f, x, z, ry = 0, o = {}) => { const e = { m, f, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; K.push(e); return e; };
const solid = (f, x1, x2, z1, z2, h) => put('COL', f, (x1 + x2) / 2, (z1 + z2) / 2, 0, { c: [(x2 - x1) / 2, (z2 - z1) / 2, h] });
const chair = (m, f, x, z, ry, k = 0) => put(m, f, x, z, ry + ((k * 7) % 5 - 2) * .05, { c: [.2, .2, .46] });
const W_ = r => r.x1 + INW, E_ = r => r.x2 - INW, alt = (i, a, b) => RM(i % 3 === 1 ? b : a);
{ // 현관 · 로비: 감지문 · 검색대 2 · 카드 목록함 2 · 신착 서가 · 소파 · 무인 반납함 · 게시판
  const r = room('lob'), w = W_(r), e = E_(r);
  for (const s of [-1, 1]) put(F('GATE'), 0, -10.05, s * .80, 0, { c: [.05, .29, 1.6], t: 'gate' });
  for (const z of [1.95, 3.05]) { put(F('OPAC'), 0, w + .30, z, HP, { c: [.29, .50, .98], v: [1.42, 1, 1] }); put(S('PC'), 0, w + .24, z - .03, HP, { y: .98, t: 'pcO', v: [.95, .95, .95] }); }   // 검색대: 본체와 마우스 판까지 받침 위에 다 올라간다
  put(F('CCAT'), 0, w + .24, 4.25, HP, { c: [.23, .49, 1.3], t: 'ccat0' }); put(F('CCAD'), 0, w + .24 + .211, 4.25 - .0767, HP, { y: .798 + .005, t: 'ccad0' }); put(F('CCAT'), 0, w + .24, 5.25, HP, { c: [.23, .49, 1.3], t: 'ccat1' }); put(F('CCAD'), 0, w + .24 + .211, 5.25 - .0767, HP, { y: .798 + .005, t: 'ccad1' });
  put('potted_plant_04', 0, w + .36, 8.30, .4, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put('sf_sofa', 0, -8.90, S0 - .50, PI, { c: [.97, .46, .45], t: 'sofa' }); put(F('CFTB'), 0, -8.90, S0 - 1.42, 0, { c: [.60, .30, .45] });
  put(RM('BKL'), 0, -6.95, S0 - .16, PI, { c: [.45, .15, .85], t: 'fresh' }); put(RM('BKL'), 0, -6.05, S0 - .16, PI, { c: [.45, .15, .85], t: 'fresh' }); put(F('DCTS'), 0, -4.60, S0 - .26, PI, { c: [.33, .24, 1.1], t: 'dict' });
  put(F('RTNB'), 0, e - .29, 5.35, -HP, { c: [.28, .30, 1.1], t: 'rtnb' }); put('sf_bulletin_board', 0, e - .012, 2.30, -HP, { y: .93, v: [.9, .85, .4], t: 'notice' }); put('sf_water_cooler', 0, e - .28, 6.45, -HP, { c: [.26, .22, 1.3], t: 'water0' });
}
{ // 사서실 · 정리실: 수배전 · 화재 수신기 · 책상 2 · 책 고치는 탁자 · 선반 · 복사기
  const r = room('ofc'), w = W_(r), e = E_(r);
  put(F('MPNL'), 0, w + .19, -8.15, HP, { c: [.19, .40, 1.9], t: 'mpnl' }); put(F('LPNO'), 0, w, -7.10, HP, { y: 1.05, c: [.10, .27, .85], cx: .08, t: 'lpnl0' }); put(F('LPND'), 0, w + .14, -6.85, HP, { y: 1.05, t: 'lpnd0' }); put(F('FRCV'), 0, w, -5.90, HP, { y: 1.02, c: [.10, .30, .8], cx: .09, t: 'recv' }); put(F('TRAY'), 0, w + .22, -7.05, HP, { y: 2.42 }); put(F('RMAT'), 0, w + .80, -7.40, HP);
  for (const [k, x] of [-8.40, -7.10].entries()) { put(S('DESK'), 0, x, N0 + .37, 0, { c: [.60, .35, .74], t: 'sdesk' }); put(S('CHAIR'), 0, x + (k ? .06 : -.05), N0 + 1.14, PI + (k ? .3 : -.2), { c: [.25, .25, .5] }); put(S('PC'), 0, x + (k ? .12 : .06), N0 + .30, 0, { y: .74, t: 'pc' }); } put(S('PHONE'), 0, -7.605, N0 + .42, 0, { y: .74, t: 'phone' }); put(S('CUP'), 0, -8.93, N0 + .46, 1.6, { y: .74 });
  put(RM('CTBL'), 0, -8.35, -4.85, 0, { c: [.60, .60, .74], t: 'mend' }); for (const [k, [a, b, q]] of [[-.86, 0, HP], [.05, .86, PI]].entries()) chair(F('PCHR'), 0, -8.35 + a, -4.85 + b, q, k + 1); put(F('BTRK'), 0, -9.95, -2.35, .12, { c: [.42, .24, 1.05], t: 'truck' });
  put(F('ARC2'), 0, e - .24, -6.60, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC1'), 0, e - .24, -5.68, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(S('CABG'), 0, e - .25, -4.74, -HP, { c: [.23, .45, 1.9], t: 'cabg' }); put(S('COPIER'), 0, e - .42, -3.60, -HP, { c: [.42, .42, 1.0], t: 'copier' }); put(S('BOXES'), 0, -8.90, NC - .24, PI, { c: [.37, .2, .27] });
}
for (const [f, m, w_] of [[0, 'wm1', 'ww1'], [1, 'wm2', 'ww2']]) { // 화장실: 배관실 앞벽에 대변기 칸 2 + 소변기 3 · 세면대
  for (const [id, men] of [[m, 1], [w_, 0]]) { const r = room(id), w = W_(r), e = E_(r), x0 = men ? r.x1 + .19 : w + .01, n = PSZ + .005; solid(f, r.x1, r.x2, -IZ, PSZ, 2.7);
    for (const k of [0, 1]) { const x = x0 + .475 + k * .95; put(F('TOLT'), f, x, n, 0, { c: [.19, .36, .45], cz: .36 }); put(F('STLF'), f, x, n + 1.45, 0, { c: [.475, .03, 1.95] }); put(F('STLD'), f, x - .369, n + 1.45, 0, { t: 'stall' + id + k }); }
    put(F('STSP'), f, x0 + .95, n + .72, HP, { c: [.02, .70, 1.95] }); if (men) for (const z of [-5.25, -4.45, -3.65]) put(F('URIN'), f, w, z, HP, { c: [.17, .2, 1.1], cx: .17, t: 'urin' });
    const s = men ? -1 : 1, X = men ? e : w; put(F('VNTY'), f, X + s * .29, -4.50, s * HP, { c: [.28, .80, .82], t: 'basin' + id }); put(F('MIRR'), f, X, -4.50, s * HP, { y: 1.05, t: 'mirr' + id }); put(RM('BIN'), f, X + s * .25, -3.00, s * HP, { v: [.8, .8, .8], c: [.17, .18, .5], tint: 0x8a9499 }); if (men) put(RM('BROOM'), f, e - .28, -5.52, -HP, { c: [.27, .10, 1.75] }) && K.pop(); }
}
{ // 계단홀 1층: 층별 안내 옆 진열장 (개관 자료)
  put(F('VITA'), 0, 0, -4.32, 0, { c: [.70, .38, 1.0], t: 'vit' });
}
{ // 신문 · 정기간행물실: 신문철 · 잡지 서가 · 합본 받침 · 마이크로필름 판독기 2 · 필름 보관장
  const r = room('mf'), w = W_(r), e = E_(r);
  put(F('NWSP'), 0, 3.05, N0 + 1.35, HP, { c: [.28, .57, 1.15], t: 'news' }); put(F('NWSP'), 0, 3.05, N0 + 2.75, HP, { c: [.28, .57, 1.15], t: 'news' });
  for (let k = 0; k < 4; k++) put(F('MGZR'), 0, w + .22, -7.95 + k * .97, HP, { c: [.21, .48, 1.8], t: 'mags' }); for (const x of [5.05, 7.35]) put(F('BNDV'), 0, x, N0 + .30, 0, { c: [.61, .29, .95], t: 'bound' });
  for (const [k, x] of [4.95, 7.35].entries()) { put(RM('RTBL'), 0, x, -5.35, 0, { c: [.62, .62, .74], t: 'ltab' }); for (const [i, a] of [.5, 2.1, 3.7, 5.3].entries()) chair(RM('LCHR'), 0, x + Math.sin(a + k) * .90, -5.35 + Math.cos(a + k) * .90, a + k + PI, i); }
  for (const [k, x] of [6.55, 8.05].entries()) { put(RM('OTBL'), 0, x, NC - .32, PI, { c: [.60, .30, .74], t: 'filmdesk' }); put(F('MFLM'), 0, x + .10, NC - .33, PI, { y: .74, ...(k ? {} : { t: 'film0' }) }); chair(F('PCHR'), 0, x + .10, NC - 1.02, .12 - k * .3, k); }
  for (const z of [-2.35, -2.90, -3.45]) put(F('MFLC'), 0, e - .31, z, -HP, { c: [.30, .25, 1.32], t: 'reel' }); put(RM('BKS2'), 0, e - .16, -4.60, -HP, { c: [.15, .45, 2.0], t: 'books' }); put(RM('BKS1'), 0, e - .16, -5.51, -HP, { c: [.15, .45, 2.0], t: 'books' }); put(S('COPIER'), 0, e - .46, -7.00, -HP, { c: [.42, .42, 1.0], t: 'copier' });
}
{ // 종합자료실: 사서 데스크(반납 창구 옆) · 양면 서가 5열 · 창가 열람 탁자 4 · 벽 서가
  const r = room('ref'), w = W_(r), e = E_(r);
  put(RM('CIRC'), 0, -2.10, 5.45, HP, { c: [.46, 1.22, .98], t: 'circ' }); solid(0, -3.22, -2.55, 6.23, 6.67, .76); put(S('CHAIR'), 0, -3.02, 5.20, HP - .3, { c: [.25, .25, .5] }); put(S('PC'), 0, -2.22, 5.05, -HP, { y: .76, t: 'pcd' }); put(S('PHONE'), 0, -2.30, 5.85, -HP, { y: .76, t: 'phone' });
  put(F('BTRK'), 0, -2.65, S0 - .27, 0, { c: [.42, .24, 1.05], t: 'truck' }); put(RM('BKS1'), 0, w + .16, 7.35, HP, { c: [.15, .45, 2.0], t: 'books' });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (const s of [-1, 1]) put(alt(i * 3 + j + (s > 0 ? 2 : 0), 'BKS1', 'BKS2'), 0, .60 + i * 1.72 + s * .152, 3.00 + j * .905, s * HP, { c: [.15, .45, 2.0], ...(j === 1 ? { t: 'row' + i } : {}) });
  for (const [i, x] of [.55, 3.15, 5.75, 8.35].entries()) { put(RM('LTBL'), 0, x, 7.35, HP, { c: [.90, .45, .72], t: 'ltab' }); for (const s of [-1, 1]) for (const d of [-.42, .42]) chair(RM('LCHR'), 0, x + d, 7.35 + s * .60, s < 0 ? 0 : PI, i * 2 + (d > 0 ? 1 : 0) + (s > 0 ? 3 : 0)); }
  for (let k = 0; k < 5; k++) put(alt(k, 'BKS2', 'BKS1'), 0, e - .16, 3.05 + k * .905, -HP, { c: [.15, .45, 2.0], t: 'books' }); put(F('STEP'), 0, 1.45, 5.75, 0, { c: [.18, .18, .36], t: 'step' }); put(F('STEP'), 0, 6.62, 2.72, 0, { c: [.18, .18, .36], t: 'step' });
  for (let k = 0; k < 5; k++) put(RM('BKL'), 0, 1.10 + k * .905, SC + .16, 0, { c: [.45, .15, .85], t: 'low' });
}
{ // 그룹학습실
  const r = room('grp'), w = W_(r), e = E_(r);
  for (const z of [-6.90, -4.10]) { put(F('MTBL'), 1, -8.55, z, 0, { c: [1.20, .60, .74], t: 'mtab' }); for (const s of [-1, 1]) for (const k of [0, 1, 2]) chair(F('PCHR'), 1, -8.55 + (k - 1) * .80, z + s * .92, s < 0 ? 0 : PI, k + (s > 0 ? 3 : 0) + (z < -5 ? 1 : 0)); }
  put(F('WBRD'), 1, w, -5.50, HP, { y: 1.45, t: 'wbrd' }); put(RM('BKL'), 1, e - .16, -6.60, -HP, { c: [.15, .45, .85], t: 'books' }); put(RM('BKL'), 1, e - .16, -5.69, -HP, { c: [.15, .45, .85], t: 'books' }); put(RM('BIN'), 1, e - .22, -4.60, -HP, { v: [.8, .8, .8], c: [.17, .18, .5], tint: 0x55606a });
}
{ // 멀티미디어실: 컴퓨터 9 · 비디오 감상 · 자료장
  const r = room('mm'), w = W_(r), e = E_(r);
  for (const [j, z] of [N0 + .42, N0 + 2.44, N0 + 4.46].entries()) for (const [i, x] of [4.70, 6.10, 7.50].entries()) { put(RM('OTBL'), 1, x, z, 0, { c: [.60, .30, .74] }); put(S('PC'), 1, x, z - .02, 0, { y: .74, t: 'pc' + (j * 3 + i) }); put(S('CHAIR'), 1, x + ((i * 3 + j) % 3 - 1) * .06, z + .80, PI + ((i * 5 + j * 2) % 5 - 2) * .16, { c: [.25, .25, .5] }); }
  put(RM('CRTC'), 1, e - .26, -5.40, -HP, { c: [.24, .60, .98], t: 'tv' }); put('sf_sofa', 1, 8.95, -5.40, HP, { c: [.46, .97, .45], t: 'sofa' }); put(S('CABG'), 1, e - .25, -7.75, -HP, { c: [.23, .45, 1.9], t: 'tapes' }); put(S('CABG'), 1, e - .25, -3.35, -HP, { c: [.23, .45, 1.9], t: 'tapes' });
  put(S('DESK'), 1, w + .37, -5.30, HP, { c: [.35, .60, .74], t: 'sdesk' }); put(S('CHAIR'), 1, w + 1.12, -5.30, -HP, { c: [.25, .25, .5] }); put(F('WBRD'), 1, w, -7.35, HP, { y: 1.45, v: [.8, .9, 1], t: 'wbrd' });
}
{ // 자유열람실: 칸막이 책상 32 (등을 맞댄 4줄) · 복도 쪽 좌석표 · 참고 서가
  const r = room('free'), w = W_(r), e = E_(r); let n = 0;
  for (const z of [3.80, 6.80]) for (const s of [-1, 1]) for (const x of [-9.40, -8.39, -7.38, -6.37, -4.40, -3.39, -2.38, -1.37]) { put(RM('CARR'), 1, x, z + s * .305, s > 0 ? 0 : PI, { c: [.50, .30, 1.2], ...(n % 2 ? {} : { t: 'seat' + n }) }); chair(RM('LCHR'), 1, x, z + s * .98, s > 0 ? PI : 0, n++); }
  for (let k = 0; k < 4; k++) put(alt(k, 'BKS1', 'BKS2'), 1, e - .16, 4.30 + k * .905, -HP, { c: [.15, .45, 2.0], t: 'books' }); put('sf_water_cooler', 1, e - .28, 3.40, -HP, { c: [.26, .22, 1.3], t: 'water1' }); put('potted_plant_04', 1, .30, S0 - .34, 1, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put('sf_bulletin_board', 1, -2.60, SC + .012, 0, { y: .93, v: [.9, .85, .4], t: 'notice' });
}
{ // 보존서고: 양면 철제 서가 5열 × 6 · 열람 책상 · 보존 상자
  const r = room('stk'), w = W_(r), e = E_(r);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) put(F((i * 2 + j) % 3 ? 'STK1' : 'STK2'), 1, 4.45 + i * 1.38, 3.05 + j * .905, HP, { c: [.26, .45, 2.1], ...(j === 2 ? { t: 'stack' + i } : {}) });
  put(S('DESK'), 1, w + .37, 6.60, HP, { c: [.35, .60, .74], t: 'ledger' }); put(S('CHAIR'), 1, w + 1.12, 6.55, -HP + .3, { c: [.25, .25, .5] }); put(F('ARC1'), 1, w + .24, 4.70, HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC3'), 1, w + .24, 3.78, HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('BTRK'), 1, 2.55, S0 - .30, .1, { c: [.42, .26, 1.05], t: 'truck' }); put(F('STEP'), 1, 5.14, 7.75, 0, { c: [.18, .18, .36], t: 'step' }); put(S('BOXES'), 1, 9.90, S0 - .24, PI, { c: [.37, .2, .27] });
}
for (const w of WINS) { if (w.k !== 'std' || !/[NS]/.test(w.s)) continue; const r = ROOMS.find(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c > r.x1 && w.c < r.x2); if (!r || !/^(ofc|grp|mm|ref|mf|free)$/.test(r.id)) continue; for (const s of [-1, 1]) put(RM('CURT'), w.l, w.c + s * (w.w / 2 - .03), r.n ? r.z1 + .10 : r.z2 - .10, r.n ? 0 : PI, { y: .84, v: [.8, 1.03, .8] }); }

// ───────── 전기 설계: 저압 3상 4선 380/220V 인입 → MP(사서실) → LP-1 · LP-2 → 분기 회로 ─────────
const LX = { ofc: [2, 3], wm1: [1, 1], ww1: [1, 1], wm2: [1, 1], ww2: [1, 1], mf: [3, 3], lob: [3, 3], ref: [5, 3], grp: [2, 3], mm: [3, 3], free: [4, 3] };
const BR = { ofc: 'L1', lob: 'L1', ref: 'L2', mf: 'L3', wm1: 'L4', ww1: 'L4', grp: 'L1', free: 'L2', mm: 'L3', stk: 'L5', wm2: 'L4', ww2: 'L4' };
export const lampsOf = r => { if (r.id === 'stk') return [2.65, ...[0, 1, 2, 3].map(i => 5.14 + i * 1.38)].flatMap(x => [3.6, 6.4].map(z => [x, z, 1])); const [nx, nz] = LX[r.id] || [1, 1], o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.push([r.x1 + (r.x2 - r.x1) * (i + .5) / nx, r.fin === 'wet' ? -4.4 : r.z1 + (r.z2 - r.z1) * (j + .5) / nz, r.x2 - r.x1 < 5 ? 1 : 0]); return o; };
export const LIGHTS = [
  ...ROOMS.filter(r => LX[r.id] || r.id === 'stk').map(r => ({ id: r.id, lvl: r.lvl, name: r.name, br: BR[r.id], lamps: lampsOf(r), rect: [r.x1, r.x2, r.z1, r.z2], sw: r.open ? [r.x2 - INW, 1.62, -HP] : [r.door[0] + .42 + (r.fin === 'wet' ? .22 : .26), r.n ? NC : SC, r.n ? PI : 0] })),
  ...[0, 1].map(l => ({ id: 'corr' + l, lvl: l, name: `${l + 1}층 복도 · 계단`, br: 'L1', lamps: [...[-8.8, -4.4, 0, 4.4, 8.8].map(x => [x, 0, 0]), ...(l ? [[0, -3.4, 0], [0, -7.0, 0]] : [[0, -3.0, 0]])], rect: [-IX, IX, -D.CORR, D.CORR], rect2: [room('st0').x1, room('st0').x2, -IZ, -D.CORR], sw: l ? [room('st1').x2 - INW, -1.75, -HP] : [room('st0').x1 + INW, -1.75, HP] })),
];
// 콘센트 (2구 접지형 · 바닥에서 .30m): [층, x, z, ry, 회로]
const near = (r, list, br) => list.map(([x, z, ry]) => [r.lvl, x, z, ry, br]), wx = (id, s) => s < 0 ? W_(room(id)) : E_(room(id));
export const OUTLETS = [
  ...near(room('ofc'), [[-7.72, N0, 0], [-9.15, N0, 0], [wx('ofc', 1), -2.95, -HP], [wx('ofc', -1), -4.40, HP]], 'R1'), ...near(room('lob'), [[wx('lob', -1), 3.50, HP], [wx('lob', 1), 6.90, -HP]], 'R1'), ...near(room('ref'), [[wx('ref', -1), 5.00, HP], [wx('ref', 1), 7.75, -HP], [6.4, SC, 0], [4.45, S0, PI]], 'R2'), ...near(room('mf'), [[7.30, NC, PI], [5.80, NC, PI], [wx('mf', 1), -6.35, -HP], [6.2, N0, 0]], 'R3'),
  ...near(room('grp'), [[wx('grp', -1), -3.30, HP], [wx('grp', 1), -3.40, -HP]], 'R1'), ...near(room('free'), [[wx('free', -1), 2.60, HP], [wx('free', 1), 2.90, -HP], [-7.9, SC, 0]], 'R1'), ...near(room('mm'), [[5.40, N0, 0], [6.80, N0, 0], [wx('mm', 1), -4.55, -HP], [wx('mm', -1), -4.40, HP], [6.8, NC, PI]], 'R2'), ...near(room('stk'), [[wx('stk', -1), 7.45, HP]], 'R3'),
];
export const PANELS = [
  { id: 'MP', lvl: 0, name: '주분전반 (3φ4W 380/220V)', main: 'MCCB 4P 100AF/75AT', feed: 'CV 25㎟ × 4C, E 16㎟ — 지중 인입 (본관 전기실)', rows: [['LP-1', '1층 분전반', 50, 'MCCB 4P', 16, '간선'], ['LP-2', '2층 분전반', 50, 'MCCB 4P', 16, '간선'], ['FP', '화재 수신기 (전용)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입'], ['SP', '예비', 30, 'MCCB 4P', 10, '']] },
  { id: 'LP-1', lvl: 0, name: '1층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 로비 · 사서실 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '종합자료실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '신문 · 정기간행물실 전등', 20, 'MCCB 2P', 2.5, ''], ['L4', '화장실 전등 · 환풍기', 20, 'ELB 2P 30mA', 2.5, '물 쓰는 곳'], ['R1', '사서실 · 로비 검색대 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '종합자료실 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R3', '마이크로필름 판독기', 20, 'ELB 2P 30mA', 2.5, ''], ['P1', '도난 감지문', 20, 'ELB 2P 30mA', 2.5, '전용'], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
  { id: 'LP-2', lvl: 1, name: '2층 분전반', main: 'MCCB 4P 50AF/50AT', feed: 'CV 16㎟ × 4C', rows: [['L1', '복도 · 계단 · 그룹학습실 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '자유열람실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '멀티미디어실 전등', 20, 'MCCB 2P', 2.5, ''], ['L4', '화장실 전등 · 환풍기', 20, 'ELB 2P 30mA', 2.5, '물 쓰는 곳'], ['L5', '보존서고 전등', 20, 'MCCB 2P', 2.5, ''], ['R1', '자유열람실 책상등 · 그룹학습실', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '멀티미디어실 콘센트', 30, 'ELB 2P 30mA', 4, '컴퓨터 9대'], ['R3', '보존서고 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
];
export const PANEL_AT = { MP: [-IX + INW, -8.15, HP, 0], 'LP-1': [-IX + INW, -7.10, HP, 0], 'LP-2': [8.05, -D.CORR, 0, 1] };

// ───────── 소방 설계 (2008 기준: 자동화재탐지 · 비상경보 · 옥내소화전 · 소화기 · 유도등 · 비상조명) ─────────
export const DETECT = [
  ...ROOMS.filter(r => !r.stair && !r.stairTop).flatMap(r => { if (r.fin === 'wet') return [[r.lvl, r.cx, -2.6, 'fix']]; const k = /^(stk|ofc)$/.test(r.id) ? 'smk' : 'dif', w = r.x2 - r.x1, n = w > 12 ? 3 : w > 6 ? 2 : 1, c = (r.z1 + r.z2) / 2 + (r.n ? 1.25 : -1.25); return Array.from({ length: n }, (_, i) => [r.lvl, r.x1 + w * (i + .5) / n + (n === 3 ? .75 : 0), c, k]); }),
  ...[0, 1].flatMap(l => [-6.6, 6.6].map(x => [l, x, 0, 'smk'])), [1, .65, -6.2, 'smk'],
].map(([l, x, z, k]) => [l, +x.toFixed(3), +z.toFixed(3), k]);
export const HYDRANT = [[0, 4.35, -D.CORR + D.LIN, 0], [1, 4.35, -D.CORR + D.LIN, 0]];
export const EXTS = [[0, -8.60, -.98, 0], [0, 6.10, .98, PI], [1, -5.90, -.98, 0], [1, 6.10, .98, PI]];
export const EXITS = [[0, -IX + .03, 0, HP, 2.48], [1, IX - .03, 0, -HP, 2.22], [1, 0, -D.CORR + .02, 0, 2.52]];
export const GUIDES = [[0, -5.70, -D.CORR, 0], [0, 7.60, -D.CORR, 0], [0, 3.60, D.CORR, PI], [1, -8.60, D.CORR, PI], [1, 5.00, D.CORR, PI], [1, 9.60, -D.CORR, 0]];
export const EMLS = [[0, -2.25, -D.CORR, 0], [0, 9.6, -D.CORR, 0], [1, -2.25, -D.CORR, 0], [1, 9.0, D.CORR, PI]];
for (const [f, x, z, ry] of HYDRANT) { put(F('HYDB'), f, x, z, ry, { c: [.35, .11, 1.5], cz: .10, t: 'hyd' + f }); put(F('HYDD'), f, x - .33, z + .19, ry, { t: 'hydd' + f }); }
for (const [f, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', f, x, z, ry, { t: 'ext' });
for (const [f, x, z, ry, y] of EXITS) put('sf_exit_sign', f, x, z, ry, { y });
for (const [f, x, z, ry] of GUIDES) put(F('EXLW'), f, x, z, ry, { y: .62, t: 'guide' });
for (const [f, x, z, ry] of EMLS) put(F('EMLT'), f, x, z, ry, { y: 2.12, t: 'emlt' });
for (const [f, x, z, k] of DETECT) put(F(k === 'smk' ? 'SMKD' : k === 'fix' ? 'FIXD' : 'HETD'), f, x, z, 0, { y: D.CEIL });
for (const [f, x, z, ry] of OUTLETS) put(F('WOUT'), f, x, z, ry, { y: .30 });
put(F('LPNO'), 1, PANEL_AT['LP-2'][0], -D.CORR + D.LIN, 0, { y: 1.05, c: [.27, .10, .85], cz: .08, t: 'lpnl1' }); put(F('LPND'), 1, PANEL_AT['LP-2'][0] - .25, -D.CORR + D.LIN + .14, 0, { y: 1.05, t: 'lpnd1' });
export const KIT = Object.freeze(K);
// 이야기 조사 지점 (기존 증거 id 그대로): [x, z, y, 층]
export const ANCHORS = { lib_desk: [-2.65, 7.65, .95, 0], lib_microfilm: [8.15, NC - .80, 1.15, 0] };
