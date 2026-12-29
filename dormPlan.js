// 청운학사(기숙사) 재건축 설계 데이터 (v555) — 한 벌의 평면을 CAD(tools/cad/dorm_cad.py) · 블렌더(tools/tex/dorm_shell.py) · 게임(dormBuild.js)이 함께 쓴다
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+, 현관 쪽) · y 위. THREE 를 쓰지 않는다 (node 로 JSON 을 뽑아 CAD · 블렌더에 넘긴다: node tools/cad/dorm_json.mjs)
//   구조: 22 × 14m · 2층 · 7경간(3.074m) · 가운데 경간 = 현관 + ㄷ자 계단실, 젖은 방(화장실 · 샤워실)은 위아래층 같은 자리
const PI = Math.PI, HP = PI / 2;
export const D = Object.freeze({ W: 22, D: 14, T: .24, P: .12, LIN: .015, FH: 3.6, CEIL: 2.7, H: 7.2, CORR: 1.0, ENT: 2.0, ENTH: 2.4, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, BAY = 2 * IX / 7, ZW = D.CORR + D.P / 2;   // 안벽 선 · 경간 · 복도 벽 중심
export const GX = Array.from({ length: 8 }, (_, i) => -IX + i * BAY);   // 구조 격자 8줄
export const NB = GX.length - 1, META = { id: 'dorm', file: 'SM_FAC_DORM', ao: 'dorm_ao', name: '청운학사', title: '서린고등학교 청운학사 재건축', sign: '청 운 학 사', wains: ['lng'], col: { x: GX[3], z: 3.90 } };
export const cxOf = i => (GX[i] + GX[i + 1]) / 2;
// 방: b = [첫 경간, 끝 경간], n = 북측, open = 복도 쪽 개방, lock = 잠긴 방(안을 만들지 않는다)
const R = (lvl, id, name, b0, b1, n, fin, o = {}) => { const x1 = b0 ? GX[b0] + D.P / 2 : -IX, x2 = b1 < 6 ? GX[b1 + 1] - D.P / 2 : IX; return { lvl, id, name, b: [b0, b1], n, fin, x1, x2, z1: n ? -IZ : ZW + D.P / 2, z2: n ? -ZW - D.P / 2 : IZ, cx: (x1 + x2) / 2, ...o }; };
export const ROOMS = [
  R(0, 'boil', '보일러실 · 창고', 0, 0, true, 'ind', { door: [cxOf(0)], leaf: 'S' }), R(0, 'laun', '세탁 · 건조실', 1, 1, true, 'wet', { door: [cxOf(1)], leaf: 'W' }), R(0, 'wc1', '남자 화장실', 2, 2, true, 'wet', { door: [cxOf(2) + .55], leaf: 'W' }),
  R(0, 'st0', '계단실', 3, 3, true, 'gen', { open: true, stair: true }), R(0, 'sh1', '남자 샤워실', 4, 4, true, 'wet', { door: [cxOf(4) - .55], leaf: 'W' }), R(0, 'r101', '101호', 5, 5, true, 'dorm', { door: [cxOf(5)], lock: true }), R(0, 'r102', '102호', 6, 6, true, 'dorm', { door: [cxOf(6)] }),
  R(0, 'dine', '식당 · 공용 부엌', 0, 1, false, 'dine', { door: [cxOf(1)] }), R(0, 'lob', '현관 · 로비', 2, 3, false, 'gen', { open: true, lobby: true }), R(0, 'ward', '사감실', 4, 4, false, 'off', { door: [cxOf(4) + .75] }), R(0, 'r103', '103호', 5, 5, false, 'dorm', { door: [cxOf(5)], lock: true }), R(0, 'r104', '104호', 6, 6, false, 'dorm', { door: [cxOf(6)] }),
  R(1, 'r201', '201호', 0, 0, true, 'dorm', { door: [cxOf(0)], lock: true }), R(1, 'r202', '202호', 1, 1, true, 'dorm', { door: [cxOf(1)] }), R(1, 'wc2', '여자 화장실', 2, 2, true, 'wet', { door: [cxOf(2) + .55], leaf: 'W' }),
  R(1, 'st1', '계단홀', 3, 3, true, 'gen', { open: true, stairTop: true }), R(1, 'sh2', '세면 · 샤워실', 4, 4, true, 'wet', { door: [cxOf(4) - .55], leaf: 'W' }), R(1, 'r203', '203호', 5, 5, true, 'dorm', { door: [cxOf(5)] }), R(1, 'r204', '204호', 6, 6, true, 'dorm', { door: [cxOf(6)] }),
  R(1, 'r205', '205호', 0, 0, false, 'dorm', { door: [cxOf(0)], lock: true }), R(1, 'r206', '206호', 1, 1, false, 'dorm', { door: [cxOf(1)] }), R(1, 'lng', '휴게실', 2, 3, false, 'dorm', { open: true }), R(1, 'lin', '비품 · 침구실', 4, 4, false, 'ind', { door: [cxOf(4)] }), R(1, 'std', '심야 정독실', 5, 6, false, 'read', { door: [cxOf(5)] }),
];
export const room = id => ROOMS.find(r => r.id === id);
export const CORRS = [0, 1].map(lvl => ({ lvl, id: 'corr' + lvl, name: '복도', fin: 'gen', x1: -IX, x2: IX, z1: -D.CORR, z2: D.CORR }));
// 창: { l 층, s 면(N S E W), c 가운데, w, y0, y1 (층 바닥 기준), k: std | high(높은 창 · 반투명) | strip(계단실 세로창) }
const std = (l, s, c, w = 1.5) => ({ l, s, c, w, y0: .95, y1: 2.45, k: 'std' }), high = (l, c, w = 1.5) => ({ l, s: 'N', c, w, y0: 1.75, y1: 2.45, k: 'high' });
export const WINS = [
  high(0, cxOf(0)), high(0, cxOf(1)), high(0, cxOf(2)), high(0, cxOf(4)), std(0, 'N', cxOf(5)), std(0, 'N', cxOf(6)), std(0, 'S', cxOf(0)), std(0, 'S', cxOf(1)), std(0, 'S', cxOf(2)), std(0, 'S', cxOf(4)), std(0, 'S', cxOf(5)), std(0, 'S', cxOf(6)),
  std(1, 'N', cxOf(0)), std(1, 'N', cxOf(1)), high(1, cxOf(2)), high(1, cxOf(4)), std(1, 'N', cxOf(5)), std(1, 'N', cxOf(6)), ...[0, 1, 2, 3, 4, 5, 6].map(i => std(1, 'S', cxOf(i))),
  { l: 0, s: 'N', c: 0, w: 1.2, y0: 2.75, y1: 5.55, k: 'strip' }, std(1, 'E', 3.9), std(1, 'E', 0, 1.1), std(0, 'W', 0, 1.1),
];
// 바깥 문: 현관(남) · 1층 동쪽 비상구 · 2층 서쪽 비상구(철제 옥외계단)
export const EXTDOORS = [{ l: 0, s: 'S', c: 0, w: D.ENT, h: D.ENTH, k: 'main' }, { l: 0, s: 'E', c: 0, w: 1.0, h: 2.1, k: 'fire' }, { l: 1, s: 'W', c: 0, w: 1.0, h: 2.1, k: 'fire' }];
// 사감실 안내 창 (로비 쪽 벽)
export const HATCH = { x: GX[4], z1: 3.05, z2: 4.45, y0: 1.0, y1: 1.95 };
// ㄷ자 계단: 단높이 .18 × 20 · 디딤 .28 · 폭 1.35 · 참 1.8m
export const ST = (() => { const r = room('st0'), N = 10, RISE = D.FH / 20, RUN = .28, W = 1.35, zs = -2.92, zl = zs - (N - 1) * RUN; return Object.freeze({ N, RISE, RUN, W, zs, zl, zn: -IZ, x1: r.x1, x2: r.x2, a: [r.x1, r.x1 + W], b: [r.x2 - W, r.x2], land: N * RISE, hole: { x1: r.x1, x2: r.x2, z1: -IZ, z2: zs } }); })();

// ───────── 가구 배치 (모델 원점 = 밑면 가운데 · 정면 +z) ─────────
//   m: 모델 · f: 층 · x, z · y(층 바닥 기준) · ry · v: 배율 · c: 충돌 [반폭x, 반폭z, 높이] (월드 축, 없으면 통과) · t: 이름(상호작용 · 시험용)
const F = n => 'fac/SM_FAC_' + n, S = n => 'staff/SM_STF_' + n, RM = n => 'room/SM_RM_' + n, G = n => 'guard/SM_GRD_' + n;
const K = []; const put = (m, f, x, z, ry = 0, o = {}) => { const e = { m, f, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; K.push(e); return e; };
const INW = D.LIN;   // 벽 마감 두께
export const DORM_ROOMS = ['r102', 'r104', 'r202', 'r203', 'r204', 'r206'];
for (const id of DORM_ROOMS) {   // 4인실: 창 쪽 2층 침대 2 → 책상 4 → 관물함 4 (양쪽 벽 대칭 · 가운데 통로)
  const r = room(id), q = r.n ? 1 : -1, zz = d => (r.n ? r.z1 : r.z2) + q * d, w = a => a < 0 ? r.x1 + INW : r.x2 - INW, fl = r.lvl;
  for (const a of [-1, 1]) { const X = d => w(a) - a * d, back = a < 0 ? HP : -HP, t = id + (a < 0 ? 'W' : 'E');
    put(F(fl && a > 0 ? 'BUNG' : 'BUNK'), fl, X(.52), zz(1.175), a < 0 ? (r.n ? 0 : PI) : (r.n ? PI : 0), { c: [.50, 1.04, 1.7], t: 'bunk:' + t });
    if (r.n === (a > 0) || true) for (const k of [0, 1]) { put(F('DDSK'), fl, X(.31), zz(2.735 + k * 1.06), back, { v: [.875, 1, 1], c: [.30, .525, 1.14], t: 'desk:' + t + k }); put(F('PCHR'), fl, X(.83 + (k ? .02 : 0)), zz(2.735 + k * 1.06), -back + (k ? .12 : -.05) * a, { c: [.18, .2, .46], t: 'chair:' + t + k }); }
    for (const k of [0, 1]) { const ev = id === 'r204' && a < 0 && k === 1; put(F(ev ? 'DLKO' : 'DLK'), fl, X(.26), zz(4.555 + k * .405), back, { c: [.25, .20, 1.8], t: 'lock:' + t + k }); } }
  for (const s of [-1, 1]) put(RM('CURT'), fl, r.cx + s * .66, r.n ? r.z1 + .10 : r.z2 - .10, r.n ? 0 : PI, { y: .84, v: [1, 1.03, .8], ...(s === (r.n ? -1 : 1) ? { t: 'curt:' + id } : {}) });
  put(G('WFANB'), fl, 0, 0, 0, { skip: true }); K.pop();
  put(G('SLPR'), fl, r.cx + .52, zz(3.3), .5); put(G('BIN') && RM('BIN'), fl, r.cx + 1.16, zz(5.36), r.n ? PI : 0, { v: [.62, .62, .62], tint: 0x5f7f9a });
}
{ // 현관 · 로비 (1층 가운데): 신발장 2 · 소파 · TV · 공중전화 · 게시판
  const r = room('lob'), w = r.x1 + INW, e = r.x2 - INW;
  put(F('SHOE'), 0, e - .18, 5.66, -HP, { v: [.86, 1, 1], c: [.18, 1.03, 1.2], t: 'shoeE' }); put(F('SHOE'), 0, GX[3] + .10, 5.45, HP, { v: [.72, 1, 1], c: [.18, .865, 1.2], t: 'shoeW' });   /* 현관 전등 스위치를 가리지 않게 짧게 */
  put('sf_sofa', 0, w + .50, 3.55, HP, { c: [.46, .97, .45], t: 'sofa0' }); put(F('CFTB'), 0, w + 1.42, 3.55, HP, { c: [.30, .60, .45] }); put(G('TVST'), 0, w + .30, 5.95, HP + .62, { c: [.26, .27, 1.2], t: 'tv0' });
  put('sf_water_cooler', 0, w + .28, 1.62, HP, { c: [.26, .22, 1.3], t: 'water0' }); put(F('PAYP'), 0, e, 2.35, -HP, { y: 1.22, t: 'payp' }); put('sf_bulletin_board', 0, w + .012, 3.55, HP, { y: .93, v: [1, .85, .4], t: 'notice0' });
  put('potted_plant_04', 0, e - .32, 1.52, .4, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put(F('UMBR'), 0, GX[3] + .55, 6.45, 0, { c: [.16, .16, .6] });
}
{ // 식당 · 공용 부엌: 서쪽 벽 조리대 + 상부장, 식탁 4
  const r = room('dine'), w = r.x1 + INW;
  put(S('FRIDGE'), 0, w + .33, 1.52, HP, { c: [.32, .30, 1.6], t: 'fridge' }); put(S('SINK'), 0, w + .30, 2.80, HP, { c: [.29, .90, .9], t: 'sink' }); put(RM('BASEU'), 0, w + .32, 4.17, HP, { c: [.31, .45, .86] }); put(RM('BASEU'), 0, w + .32, 5.08, HP, { c: [.31, .45, .86] });
  put(F('GRNG'), 0, w + .32, 4.17, HP, { y: .862, t: 'range' }); put(F('RCKR'), 0, w + .30, 4.90, HP - .1, { y: .862, t: 'rice' }); put(RM('MWV'), 0, w + .30, 5.33, HP, { y: .862, v: [.8, .9, .8], t: 'mwv' });
  put(F('KUPC'), 0, w + .002, 2.35, HP, { y: 1.62 }); put(F('KUPC'), 0, w + .002, 5.05, HP, { y: 1.62, v: [.75, 1, 1] }); put(RM('HOOD'), 0, w + .37, 4.17, HP, { y: 1.72, v: [.85, 1.1, .95] });
  for (const [i, x] of [-7.78, -5.72].entries()) for (const [j, z] of [3.25, 5.42].entries()) { put(F('CTAB'), 0, x, z, 0, { c: [.90, .375, .74], t: 'dtab' + i + j }); for (const s of [-1, 1]) for (const dx of [-.42, .42]) { const off = (i * 7 + j * 3 + (dx > 0 ? 1 : 0) + (s > 0 ? 2 : 0)) % 5; put(F('PCHR'), 0, x + dx, z + s * (.50 + off * .035), (s > 0 ? PI : 0) + (off - 2) * .05, { c: [.2, .2, .46] }); } }
  put(RM('BIN'), 0, r.x2 - .30, 1.50, -HP, { c: [.2, .22, .66], tint: 0x5f8f6a });
}
{ // 사감실: 로비 창 앞 관제 책상 · 열쇠판 · 서류장 · 간이침대 · 냉장고
  const r = room('ward'), w = r.x1 + INW, e = r.x2 - INW;
  put(G('GDSK'), 0, w + .54, 3.75, HP, { c: [.52, .75, .79], t: 'wdesk' }); put('sf_crt_tv', 0, w + .30, 3.32, HP - .12, { y: .79, t: 'wcrt' }); put('sf_crt_tv', 0, w + .30, 3.98, HP + .10, { y: .79, t: 'wcrt' }); put(S('PHONE'), 0, w + .80, 4.32, HP + .3, { y: .79, t: 'wphone' }); put(G('LAMP'), 0, w + .34, 4.40, HP - .5, { y: .79 }); put(S('CUP'), 0, w + .86, 3.18, 1.1, { y: .79 }); put(S('CLIP'), 0, w + .84, 3.72, HP + .15, { y: .79, t: 'wclip' });
  put(S('CHAIR'), 0, w + 1.42, 4.30, -HP - .5, { c: [.25, .25, .5] }); put(G('KPNL'), 0, e - .015, 3.55, -HP, { y: 1.55, t: 'wkeys' }); put(S('CABS'), 0, e - .24, 4.95, -HP, { c: [.24, .41, 1.9] }); put(S('BOXES'), 0, e - .24, 4.95, -HP, { y: 1.9 });
  put(G('COT'), 0, r.cx - .42, 6.28, 0, { c: [.94, .34, .46], t: 'wcot' }); put(G('MFB'), 0, w + .30, 1.46, HP, { c: [.26, .28, .8] }); put(G('MFD'), 0, w + .30 + .225, 1.46 + .275, HP, { y: .03 }); put(G('KETL'), 0, w + .25, 1.46, HP, { y: .80, t: 'wketl' }); put(G('HEAT'), 0, e - .30, 6.05, -HP - .4, { c: [.14, .2, .58], t: 'wheat' }); put(G('INTP'), 0, w, 2.72, HP, { y: 1.45, t: 'wpa' });
}
{ // 보일러실 · 세탁실
  const b = room('boil'), l = room('laun'), w = b.x1 + INW, e = b.x2 - INW, lw = l.x1 + INW, le = l.x2 - INW;
  put(F('BOIL'), 0, w + .42, -5.75, HP, { c: [.40, .45, 1.7], t: 'boiler' }); put(F('ARC2'), 0, e - .235, -5.90, -HP, { c: [.23, .45, 1.8] }); put(F('ARC1'), 0, e - .235, -4.95, -HP, { c: [.23, .45, 1.8] }); put(RM('BROOM'), 0, w + .28, -3.70, HP, { c: [.27, .28, 1.75] }); put('metal_tool_chest', 0, w + .32, -2.55, HP, { c: [.21, .35, .65] });
  for (const [k, z] of [-6.25, -5.60, -4.95].entries()) put(F('WASH'), 0, lw + .33, z, HP, { c: [.31, .30, 1.0], t: 'wash' + k }); put(F('DRYK'), 0, le - .62, -5.75, 0, { c: [.32, .66, 1.0], t: 'dry0' }); put(F('IRON'), 0, le - .30, -3.45, HP * 0, { c: [.18, .62, .85], t: 'iron' }); put(F('VNTY'), 0, lw + .29, -3.55, HP, { c: [.28, .80, .82], t: 'lsink' });
}
for (const [f, id] of [[0, 'wc1'], [1, 'wc2']]) { // 화장실: 서쪽 벽 대변기 칸 3 + 동쪽 벽 세면대 (남자: 소변기 2)
  const r = room(id), w = r.x1 + INW, e = r.x2 - INW, z0 = -IZ + INW + .02;
  for (const k of [0, 1, 2]) { const z = z0 + .475 + k * .95; put(F('TOLT'), f, w, z, HP, { c: [.36, .19, .45], cx: .36 }); put(F('STLF'), f, w + 1.45, z, HP, { c: [.03, .475, 1.95] }); put(F('STLD'), f, w + 1.45, z + .369, HP, { t: 'stall' + f + k }); put(F('STSP'), f, w + .72, z0 + (k + 1) * .95, PI, { c: [.70, .02, 1.95] }); }
  if (!f) for (const z of [-6.15, -5.35]) put(F('URIN'), 0, e, z, -HP, { c: [.17, .2, 1.1], cx: -.17, t: 'urin' });
  put(F('VNTY'), f, e - .29, f ? -5.0 : -3.75, -HP, { c: [.28, .80, .82], t: 'basin' + f }); put(F('MIRR'), f, e, f ? -5.0 : -3.75, -HP, { y: 1.05, t: 'mirr' + f }); put(RM('BIN'), f, w + .30, -1.62, HP, { v: [.8, .8, .8], c: [.17, .18, .5], tint: 0x8a9499 });
}
for (const [f, id] of [[0, 'sh1'], [1, 'sh2']]) { // 샤워실: 동쪽 벽 샤워 칸 4(2층 3) + 평상 + 세면대
  const r = room(id), w = r.x1 + INW, e = r.x2 - INW;
  for (let k = 0; k < 4; k++) put(F('SHWB'), f, e, -6.28 + k * .92, -HP, { c: [.43, .02, 1.9], cx: -.43, cz: -.46, t: 'shower' + f + k });
  put(F('VNTY'), f, w + .29, -3.35, HP, { c: [.28, .80, .82], t: 'basin' + f }); put(F('MIRR'), f, w, -3.35, HP, { y: 1.05, t: 'mirr' + f }); put(F('BNCH'), f, w + .22, -5.55, HP, { c: [.18, .75, .45] }); put(F('TOWL'), f, w, -5.55, HP, { y: 1.38 });
}
{ // 2층 휴게실 · 침구실 · 심야 정독실
  const l = room('lng'), n = room('lin'), s = room('std'), w = l.x1 + INW, e = l.x2 - INW;
  put('sf_sofa', 1, GX[3], 3.05, 0, { c: [.97, .46, .45], t: 'sofa1' }); put(F('CFTB'), 1, GX[3], 4.05, 0, { c: [.60, .30, .45] }); put(G('TVST'), 1, GX[3], 6.48, PI, { c: [.26, .22, 1.2], t: 'tv1' }); put(RM('BKL'), 1, w + .16, 5.75, HP, { c: [.15, .45, .85], t: 'books1' });
  put(F('DRYK'), 1, e - .75, 5.55, 0, { c: [.32, .66, 1.0], t: 'dry1' }); put('sf_water_cooler', 1, e - .28, 1.62, -HP, { c: [.26, .22, 1.3], t: 'water1' }); put(F('WKGB'), 1, e - .55, 6.62, PI, { y: 0, c: [.20, .13, .55], t: 'wkg' }); put('sf_bulletin_board', 1, e - .012, 3.55, -HP, { y: .93, v: [1, .85, .4], t: 'notice1' }); put('potted_plant_04', 1, w + .34, 1.55, 1, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] });
  for (const z of [2.95, 3.90, 4.85, 5.80]) put(F(z > 3 && z < 5 ? 'LINS' : z > 5 ? 'ARC3' : 'LINS'), 1, n.x1 + INW + .24, z, HP, { c: [.23, .45, 1.8], t: 'linen' }); put(F('ARC1'), 1, n.x2 - INW - .24, 5.80, -HP, { c: [.23, .45, 1.8] }); put(F('IRON'), 1, n.x2 - INW - .30, 3.95, 0, { c: [.18, .62, .85], t: 'iron' }); put(RM('BROOM'), 1, n.x2 - INW - .28, 1.75, -HP, { c: [.27, .28, 1.75] });
  for (let k = 0; k < 5; k++) { const x = 5.25 + k * 1.05; put(RM('CARR'), 1, x, 6.40, PI, { c: [.5, .30, 1.2], t: 'carrel' + k }); put(RM('LCHR'), 1, x + (k % 2 ? .06 : -.03), 5.86, k % 2 ? .1 : 0, { c: [.18, .18, .46] }); }
  for (let k = 0; k < 3; k++) { const x = 8.00 + k * 1.05; put(RM('CARR'), 1, x, 1.46, 0, { c: [.5, .30, 1.2], t: 'carrel' + (5 + k) }); put(RM('LCHR'), 1, x, 2.0, PI + (k - 1) * .08, { c: [.18, .18, .46] }); }
  for (const x of [6.95, 8.77]) { put(RM('LTBL'), 1, x, 3.88, HP, { c: [.90, .45, .72], t: 'ltab' }); for (const q of [-1, 1]) for (const d of [-.42, .42]) put(RM('LCHR'), 1, x + d, 3.88 + q * .56, q > 0 ? PI : 0, { c: [.18, .18, .46] }); }
  put(RM('BKS1'), 1, s.x1 + INW + .15, 3.35, HP, { c: [.15, .45, 2.0], t: 'books2' }); put(RM('BKS2'), 1, s.x1 + INW + .15, 4.26, HP, { c: [.15, .45, 2.0], t: 'books2' });
}
{ // 복도 · 안전 설비
  for (const f of [0, 1]) { put('korean_fire_extinguisher_01', f, -4.1, -.80, 0, { t: 'ext' }); put('korean_fire_extinguisher_01', f, 7.15, .80, PI, { t: 'ext' }); }
  put(F('EXLD'), 0, IX - .03, 0, -HP, { y: 2.22 }); put(F('EXLD'), 1, -IX + .03, 0, HP, { y: 2.22 }); put(F('EXLD'), 0, 0, IZ - .03, PI, { y: 2.46 });
}
export const DORM_KIT = Object.freeze(K), KIT = DORM_KIT;
// 이야기 조사 지점 (기존 증거 id 그대로): [x, z, y, 층]
export const ANCHORS = { dorm_log: [room('ward').x1 + 1.05, 3.45, .95, 0], dorm_locker: [room('r204').x1 + .75, -IZ + 4.96, 1.1, 1], dorm_study: [7.35, 5.75, 1.0, 1], campus_wc: [room('wc2').x2 - .85, -5.0, .95, 1] };
