// 역사관(개교기념관) 재건축 설계 데이터 (v574) — 건축 · 전시 · 전기 · 소방을 한 벌로 적고 CAD · 블렌더 · 게임(histBuild.js)이 함께 쓴다 (형식은 libraryPlan.js 와 같다)
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+) · y 위. 현관은 남쪽 가운데. THREE 를 쓰지 않는다 (node tools/cad/dorm_json.mjs <출력> hist)
//   구조: 15.6 × 10.6m (예전 터 그대로) · 2층 · 중복도 2.0m · 북쪽 가운데 경간 = ㄷ자 계단실. 학교 예산으로 꾸민 작은 기념관이라 진열장 · 액자 · 가구를 고쳐 쓴다
//   관람 순서: 현관 로비(방명록) → 학교역사(연표 → 우승컵) → 지역역사(학교 모형) → 계단 → 기획전 → 옛 교실
const PI = Math.PI, HP = PI / 2;
export const D = Object.freeze({ W: 15.6, D: 10.6, T: .24, P: .12, LIN: .015, FH: 3.6, CEIL: 2.7, H: 7.2, CORR: 1.0, ENT: 2.0, ENTH: 2.4, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, ZW = D.CORR + D.P / 2;
export const GX = [-7.56, -4.60, -1.60, 1.60, 4.60, 7.56], NB = GX.length - 1;
export const cxOf = i => (GX[i] + GX[i + 1]) / 2;
const R = (lvl, id, name, b0, b1, n, fin, o = {}) => { const x1 = b0 ? GX[b0] + D.P / 2 : -IX, x2 = b1 < NB - 1 ? GX[b1 + 1] - D.P / 2 : IX; return { lvl, id, name, b: [b0, b1], n, fin, x1, x2, z1: n ? -IZ : ZW + D.P / 2, z2: n ? -ZW - D.P / 2 : IZ, cx: (x1 + x2) / 2, ...o }; };
export const ROOMS = [   // gap: 복도로 트인 폭 (나머지는 벽 — 전시 벽이 모자라지 않게)
  R(0, 'tl', '학교역사 전시실', 0, 1, true, 'off', { open: true, gap: [-4.30, -2.10] }), R(0, 'st0', '계단실', 2, 2, true, 'gen', { open: true, stair: true }), R(0, 'reg', '지역역사 전시실', 3, 4, true, 'off', { open: true, gap: [2.10, 4.30] }),
  R(0, 'ofc', '학예실', 0, 1, false, 'off', { door: [-5.30] }), R(0, 'lob', '현관 · 로비', 2, 3, false, 'gen', { open: true, lobby: true }), R(0, 'sto', '자료 보관실', 4, 4, false, 'ind', { door: [5.45], leaf: 'S' }),
  R(1, 'sp', '기획전시실', 0, 1, true, 'off', { open: true, gap: [-4.30, -2.10] }), R(1, 'st1', '계단홀', 2, 2, true, 'gen', { open: true, stairTop: true }), R(1, 'arc', '기록 열람실', 3, 4, true, 'read', { door: [2.60] }),
  R(1, 'psv', '보존실', 0, 1, false, 'ind', { door: [-2.60], leaf: 'S' }), R(1, 'cls', '옛 교실', 2, 4, false, 'read', { open: true, gap: [-1.30, 2.90] }),
];
export const room = id => ROOMS.find(r => r.id === id);
export const CORRS = [0, 1].map(lvl => ({ lvl, id: 'corr' + lvl, name: '복도', fin: 'gen', x1: -IX, x2: IX, z1: -D.CORR, z2: D.CORR }));
const win = (l, s, c, w = 1.7, y0 = .90, y1 = 2.45) => ({ l, s, c, w, y0, y1, k: 'std' }), high = (l, s, c, w = 1.5) => ({ l, s, c, w, y0: 1.85, y1: 2.45, k: 'high' });
export const WINS = [
  ...[0, 1, 3, 4].map(i => high(0, 'N', cxOf(i))), ...[0, 1].map(i => high(1, 'N', cxOf(i))), ...[3, 4].map(i => win(1, 'N', cxOf(i))),   // 전시실 · 보존실은 햇빛이 유물에 닿지 않게 높은 창
  ...[0, 1, 3].map(i => win(0, 'S', cxOf(i))), high(0, 'S', cxOf(4)), high(1, 'S', cxOf(0)), high(1, 'S', cxOf(1)), win(1, 'S', 0, 2.2), win(1, 'S', cxOf(3)), win(1, 'S', cxOf(4)),
  { l: 0, s: 'N', c: 0, w: 1.4, y0: 2.75, y1: 5.55, k: 'strip' }, ...['W', 'E'].flatMap(s => [win(0, s, 0, 1.2), win(1, s, 0, 1.2)]),
];
export const EXTDOORS = [{ l: 0, s: 'S', c: 0, w: D.ENT, h: D.ENTH, k: 'main' }];
export const HATCH = null;
export const ST = (() => { const r = room('st0'), N = 10, RISE = D.FH / 20, RUN = .28, W = 1.40, zs = -1.33, zl = zs - (N - 1) * RUN; return Object.freeze({ N, RISE, RUN, W, zs, zl, zn: -IZ, x1: r.x1, x2: r.x2, a: [r.x1, r.x1 + W], b: [r.x2 - W, r.x2], land: N * RISE, hole: { x1: r.x1, x2: r.x2, z1: -IZ, z2: zs } }); })();
const INW = D.LIN, N0 = -IZ + INW, S0 = IZ - INW, NC = -ZW - D.P / 2 - INW, SC = ZW + D.P / 2 + INW, NB_ = -D.CORR + INW;   // 북 · 남 외벽 안쪽, 복도 벽의 방 쪽 면, 복도 북벽
export const META = {
  id: 'hist', file: 'SM_FAC_HIST', ao: 'hist_ao', name: '역사관', title: '서린고등학교 역사관(개교기념관) 재건축', sign: '서 린 역 사 관', wains: ['lng'], p1: [650, 500], recv: [2.20, false], col: null, tile: false, fins: true, exst: 'none', acx: [-6.35, 6.35], vents: [[5.8, 2.6], [-2.5, 2.6]],
  skin: { PAINT: 'BRICK', PIL: 'PIL', BRICK: 'GRANITE', BAND: 'PAINT' }, aok: /^PIL$/,
  own: L => ({ W01G: () => { const m = L.W01[0].clone(); m.color.setHex(0xcdb596); m.roughness = .72; return m; }, PIL: () => { const m = L.BRICK[0].clone(); m.color.setHex(0xd8c8bc); return m; } }),   // 아래 벽 = 황토색 유성 페인트 · 기둥 = 조금 밝은 벽돌
};

// ───────── 전시 · 가구 배치 (모델 원점 = 밑면 가운데 · 정면 +z · 벽걸이는 벽 쪽 가운데) ─────────
const F = n => 'fac/SM_FAC_' + n, S = n => 'staff/SM_STF_' + n, RM = n => 'room/SM_RM_' + n;
const K = []; const put = (m, f, x, z, ry = 0, o = {}) => { const e = { m, f, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; K.push(e); return e; };
const chair = (m, f, x, z, ry, k = 0) => put(m, f, x, z, ry + ((k * 7) % 5 - 2) * .05, { c: [.2, .2, .46] });
const W_ = r => r.x1 + INW, E_ = r => r.x2 - INW;
// 벽에 거는 사진 액자 (.55 × .45): histBuild 가 사진을 끼운다 — [층, x, y(가운데), z, ry, 사진, 설명]
export const PHOTOS = [], hang = (f, x, y, z, ry, art, cap, t) => { PHOTOS.push([f, x, y, z, ry, art, cap]); put(F('PFRM'), f, x, z, ry, { y, ...(t ? { t } : {}) }); };   // t: 줄마다 한 장에만 (조사 지점 하나)
{ // 현관 · 로비: 안내대 · 방명록 · 긴 의자 · 화분 · 전시 안내
  const r = room('lob'), w = W_(r), e = E_(r);
  put(F('INFO'), 0, e - .42, 3.42, -HP, { c: [.36, .92, 1.0], t: 'info' }); 
  put(F('GBKS'), 0, w + .34, 2.75, HP, { c: [.24, .34, 1.05], t: 'gbook' }); put('potted_plant_04', 0, w + .30, 4.60, .4, { v: [3.2, 3.2, 3.2], c: [.2, .2, .8] }); put(F('LBCH'), 0, 2.75, S0 - .24, PI, { c: [.75, .19, .44], t: 'bench' }); put(F('XPNL'), 0, e - .06, 1.84, -HP, { c: [.05, .62, 2.4], t: 'xpnl' });
  put('sf_water_cooler', 0, e - .30, 4.62, -HP, { c: [.22, .26, 1.3], t: 'water0' });
}
{ // 학교역사: 서쪽 벽 연표 · 북쪽 창 아래 진열장 3 · 동쪽 벽 우승컵 진열장 · 가운데 타임캡슐
  const r = room('tl'), w = W_(r), e = E_(r);
  put(F('TLIN'), 0, w, -3.09, HP, { y: 1.10, t: 'tline' });
  put(F('VITA'), 0, -6.35, N0 + .40, 0, { c: [.71, .38, .95], t: 'vita' }); put(F('HCSA'), 0, -4.35, N0 + .26, 0, { c: [.90, .23, 1.0], t: 'hcsa' });
  put(F('TROF'), 0, e - .235, -3.20, -HP, { c: [.23, 1.50, 2.0], t: 'trophy' });
  put(F('TCPD'), 0, -4.75, -2.72, 0, { c: [.48, .32, .72], t: 'tcpd' }); put(F('TCAP'), 0, -4.75, -2.72, 0, { y: .72, t: 'tcap' });
  for (const [i, a] of ['photo_grad_1989', 'photo_grad_1997', 'photo_bcast_1998', ''].entries()) hang(0, -7.16 + i * .66, 1.62, NC, PI, a, ['1989년 졸업', '1997년 졸업', '방송부 스무 돌', '방송부 2008. 10. 12'][i]);   // 끝자리는 빈 액자 (조사 east_museum: 리허설 사진만 없다)
}
{ // 지역역사: 학교 모형 · 등사기와 탁본 진열장 · 옛 동네 자료 판 3
  const r = room('reg'), w = W_(r), e = E_(r);
  put(F('MODL'), 0, 4.35, -2.95, 0, { c: [.72, .52, 1.05], t: 'modl' });
  for (const [k, z] of [-4.36, -3.09, -1.82].entries()) put(F('XPNL'), 0, e - .06, z, -HP, { c: [.05, .62, 2.4], t: 'xpnl' });
  put(F('VITE'), 0, 2.45, N0 + .40, 0, { c: [.71, .38, .95], t: 'vite' }); put(F('VITD'), 0, 5.10, N0 + .40, 0, { c: [.71, .38, .95], t: 'vitd' });
  put(F('LBCH'), 0, 6.05, NC - .20, PI, { c: [.75, .19, .44], t: 'bench' });
  for (const [i, a] of ['photo_aerial_campus', 'photo_gate_1994', 'photo_spring_1999'].entries()) hang(0, w, 1.62, -3.95 + i * .70, HP, a, ['2007년 학교 전경', '1994년 봄 교문', '1999년 봄 교정'][i], i === 1 && 'photo4');   // 서쪽 벽: 계단에서 나오면 정면으로 보이는 벽
  for (const [i, a] of ['photo_grad_1993', 'photo_grad_2001'].entries()) hang(0, 5.72 + i * .66, 1.62, NC, PI, a, ['1993년 졸업', '2001년 졸업'][i]);   // 긴 의자 위
}
{ // 학예실: 주분전반 · 화재 수신기 · 학예사 책상 2 · 유물 대장 · 복사기
  const r = room('ofc'), w = W_(r), e = E_(r);
  put(F('MPNL'), 0, w + .19, 4.40, HP, { c: [.19, .40, 1.9], t: 'mpnl' }); put(F('LPNO'), 0, w, 3.35, HP, { y: 1.05, c: [.10, .27, .85], cx: .08, t: 'lpnl0' }); put(F('LPND'), 0, w + .14, 3.60, HP, { y: 1.05, t: 'lpnd0' }); put(F('FRCV'), 0, w, 2.20, HP, { y: 1.02, c: [.10, .30, .8], cx: .09, t: 'recv' }); put(F('TRAY'), 0, w + .22, 3.36, HP, { y: 2.42 }); put(F('RMAT'), 0, w + .80, 3.85, HP);
  put(S('DESK'), 0, -4.35, S0 - .37, PI, { c: [.60, .35, .74], t: 'sdesk' }); put(S('CHAIR'), 0, -4.42, S0 - 1.14, -.2, { c: [.25, .25, .5] }); put(S('PC'), 0, -4.50, S0 - .30, PI, { y: .74, t: 'pc' }); put(S('DESK'), 0, -3.05, S0 - .37, PI, { c: [.60, .35, .74], t: 'curdesk' }); put(S('CHAIR'), 0, -3.00, S0 - 1.14, .25, { c: [.25, .25, .5] }); put(F('LEDG'), 0, -2.98, S0 - .42, PI, { y: .743, t: 'ledger' }); put(S('PHONE'), 0, -3.52, S0 - .40, PI, { y: .74, t: 'phone' });
  put(F('ARC2'), 0, e - .24, 1.75, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(S('CABG'), 0, e - .25, 2.68, -HP, { c: [.23, .45, 1.9], t: 'cabg' }); put(S('COPIER'), 0, e - .42, 3.72, -HP, { c: [.42, .42, 1.0], t: 'copier' });
  put('sf_bulletin_board', 0, -3.45, SC + .012, 0, { y: .93, v: [.9, .85, .4], t: 'notice0' }); put('wall_clock', 0, -3.45, SC, 0, { y: 2.18 });
}
{ // 자료 보관실: 철제 서가 3 · 상자 · 접어 둔 의자
  const r = room('sto'), w = W_(r), e = E_(r);
  put(F('ARC1'), 0, e - .24, 2.30, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC3'), 0, e - .24, 3.22, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('ARC2'), 0, e - .24, 4.14, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(S('BOXES'), 0, w + .24, 3.00, HP, { c: [.2, .37, .27], t: 'boxes' }); put(S('BOXES'), 0, w + .26, 3.02, HP + .12, { y: .27 }); put(F('FCHS'), 0, w + .20, 4.35, HP, { c: [.18, .32, .85], t: 'fchs' });
}
{ // 기획전시실 「잊힌 이름들」: 서쪽 벽 자료 판 3 · 방송 장비 진열장 · 옛 교복 진열장 · 긴 의자
  const r = room('sp'), w = W_(r), e = E_(r);
  for (const z of [-4.36, -3.09, -1.82]) put(F('XPNL'), 1, w + .06, z, HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 1, e - .06, -4.10, -HP, { c: [.05, .62, 2.4], t: 'xpnl' }); put(F('XPNL'), 1, e - .06, -2.60, -HP, { c: [.05, .62, 2.4], t: 'xpnl' });
  put(F('VITC'), 1, -5.60, N0 + .40, 0, { c: [.71, .38, .95], t: 'vitc' }); put(F('VITB'), 1, -3.40, N0 + .40, 0, { c: [.71, .38, .95], t: 'vitb' }); put(F('LBCH'), 1, -4.55, -2.75, 0, { c: [.75, .19, .44], t: 'bench' });
  for (const [i, a] of ['photo_seorinje_2007', 'photo_gym_2005', 'photo_classroom_2006'].entries()) hang(1, -6.90 + i * .66, 1.62, NC, PI, a, ['서린제 2007', '체육관 2005', '교실 2006'][i], i === 1 && 'photo1');
}
{ // 기록 열람실: 열람 탁자 · 합본 받침 · 기록 서가 · 필름 보관장
  const r = room('arc'), w = W_(r), e = E_(r);
  put(F('MTBL'), 1, 4.20, -3.05, 0, { c: [1.20, .60, .74], t: 'rtab' }); put(F('LEDG'), 1, 3.82, -3.30, 0, { y: .745 }); put(F('LEDG'), 1, 4.78, -2.82, PI + .08, { y: .745 }); for (const s of [-1, 1]) for (const k of [0, 1]) chair(F('PCHR'), 1, 3.75 + k * .90, -3.05 + s * .92, s < 0 ? 0 : PI, k + (s > 0 ? 2 : 0));
  for (let k = 0; k < 3; k++) put(F('ARC' + (k + 1)), 1, e - .24, -4.50 + k * .92, -HP, { c: [.23, .45, 1.8], t: 'shelf' }); put(F('MFLC'), 1, e - .31, -1.55, -HP, { c: [.30, .25, 1.32], t: 'reel' }); put(F('BNDV'), 1, w + .30, -4.30, HP, { c: [.29, .61, .95], t: 'bound' });
  put('sf_bulletin_board', 1, 4.95, NC - .012, PI, { y: .93, v: [.9, .85, .4], t: 'notice1' }); put('wall_clock', 1, 4.95, NC, PI, { y: 2.18 });
}
{ // 보존실: 보존함 · 중성지 상자 · 손질 탁자 · 제습기
  const r = room('psv'), w = W_(r), e = E_(r);
  for (let k = 0; k < 4; k++) put(F(k % 2 ? 'STK2' : 'STK1'), 1, w + .27, 1.72 + k * .905, HP, { c: [.26, .45, 2.1], ...(k === 1 ? { t: 'stack' } : {}) }); put(S('CABG'), 1, -5.75, S0 - .29, PI, { c: [.45, .23, 1.9], t: 'cabg' }); put(S('CABG'), 1, -4.84, S0 - .29, PI, { c: [.45, .23, 1.9], t: 'cabg' });
  put(F('CTAB'), 1, -4.35, 2.70, 0, { c: [.90, .37, .74], t: 'ctab' }); put(S('BOXES'), 1, -4.86, 2.62, .08, { y: .74 }); chair(F('PCHR'), 1, -4.25, 3.36, PI, 2); put(F('DHUM'), 1, e - .24, 4.55, -HP, { c: [.18, .20, .62], t: 'dehu' }); put(S('BOXES'), 1, -3.45, S0 - .24, PI, { c: [.37, .2, .27], t: 'boxes' });
}
{ // 옛 교실: 칠판(동쪽 벽) · 풍금 · 둘이 앉는 책상 6 · 조개탄 난로와 도시락 · 옛 교복 · 등사물 진열장
  const r = room('cls'), w = W_(r), e = E_(r);
  put(F('OBRD'), 1, e, 3.05, -HP, { y: 1.48, t: 'obrd' }); put(F('ORGN'), 1, 6.80, S0 - .32, PI, { c: [.52, .26, 1.05], t: 'organ' }); put(F('STOL'), 1, 6.80, S0 - .95, 0, { c: [.2, .18, .45], t: 'stool' });
  for (const [i, x] of [3.05, 4.25, 5.45].entries()) for (const [j, z] of [2.05, 3.85].entries()) { if (!i && !j) continue; put(F('ODSK'), 1, x, z, HP, { c: [.42, .56, .72], t: 'odsk' + (i * 2 + j) }); }
  put(F('STOV'), 1, 3.30, 2.05, 0, { c: [.30, .30, 1.0], t: 'stove' });
  put(F('UNIF'), 1, w + .72, 4.33, HP + .35, { y: .18, t: 'unif' }); put(F('UPLT'), 1, w + .72, 4.33, 0, { c: [.70, .66, 1.0], t: 'uplt' });   // 앞가슴이 창이 아니라 들어오는 사람 쪽을 본다
  put(F('HCSA'), 1, w + .26, 2.35, HP, { c: [.23, .90, 1.0], t: 'hcsb' });
  for (const [i, a] of ['photo_opening_1968', 'photo_gate_autumn_1996', 'photo_sports_1997'].entries()) hang(1, 4.10 + i * .66, 1.62, SC, 0, a, ['1968년 개교식', '1996년 가을 교문', '1997년 운동회'][i], i === 1 && 'photo2');
}
for (const [i, a] of ['photo_grad_2004', 'photo_grad_2007', 'photo_library_2008', 'photo_autumn_2006'].entries()) hang(1, -6.55 + i * .66, 1.62, D.CORR - INW, PI, a, ['2004년 졸업', '2007년 졸업', '도서관 2008', '교정 2006'][i], i === 1 && 'photo3');   // 2층 복도 남벽
for (const x of [-3.75, -2.45]) put(F('XPNL'), 0, x, D.CORR - INW - .055, PI, { c: [.62, .05, 2.4], t: 'xpnl' });   // 1층 복도 남벽: 역대 교장 · 교가
for (const w of WINS) { if (w.k !== 'std' || !/[NS]/.test(w.s)) continue; const r = ROOMS.find(r => r.lvl === w.l && r.n === (w.s === 'N') && w.c > r.x1 && w.c < r.x2); if (!r || !/^(ofc|arc)$/.test(r.id)) continue; for (const s of [-1, 1]) put(RM('CURT'), w.l, w.c + s * (w.w / 2 - .03), r.n ? r.z1 + .10 : r.z2 - .10, r.n ? 0 : PI, { y: .84, v: [.8, 1.03, .8] }); }

// ───────── 전기 설계: 저압 3상 4선 380/220V 인입 → MP(학예실) → LP-1 · LP-2 → 분기 회로. 레일 조명은 전용 회로 P1 ─────────
const LX = { tl: [2, 2], reg: [2, 2], ofc: [2, 2], lob: [2, 2], sto: [1, 2], sp: [2, 2], arc: [2, 2], psv: [2, 2], cls: [3, 2] };
const BR = { tl: 'L2', reg: 'L2', ofc: 'L1', lob: 'L1', sto: 'L1', sp: 'L2', arc: 'L3', psv: 'L3', cls: 'L2' };
export const lampsOf = r => { const [nx, nz] = LX[r.id], o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.push([r.x1 + (r.x2 - r.x1) * (i + .5) / nx, r.z1 + (r.z2 - r.z1) * (j + .5) / nz, r.x2 - r.x1 < 4 || /^(tl|reg|sp|cls)$/.test(r.id) ? 1 : 0]); return o; };
const SW = { tl: [-4.62, NC, PI], reg: [4.62, NC, PI], lob: [room('lob').x1 + INW, 1.45, HP], sp: [-4.62, NC, PI], cls: [3.22, SC, 0] };
export const LIGHTS = [
  ...ROOMS.filter(r => LX[r.id]).map(r => ({ id: r.id, lvl: r.lvl, name: r.name, br: BR[r.id], lamps: lampsOf(r), rect: [r.x1, r.x2, r.z1, r.z2], sw: SW[r.id] || [r.door[0] + .71, r.n ? NC : SC, r.n ? PI : 0] })),
  ...[0, 1].map(l => ({ id: 'corr' + l, lvl: l, name: `${l + 1}층 복도 · 계단`, br: 'L1', lamps: [...[-5.6, 0, 5.6].map(x => [x, 0, 0]), l ? [0, -3.6, 0] : [0, -1.95, 0]].slice(0, l ? 4 : 3), rect: [-IX, IX, -D.CORR, D.CORR], rect2: [room('st0').x1, room('st0').x2, -IZ, -D.CORR], sw: [l ? 1.82 : -1.82, NB_, 0] })),
];
// 레일 조명 (전시 벽 위 천장 · 갓 Ø11cm · 백열 PAR 60W · 전시실 형광등은 레일과 나란히 놓아 겹치지 않는다): [층, x, z, 길이, 방향(벽 쪽 ry), 등 수, 비추는 면까지 거리] — 회로 P1
export const RAILS = [[0, -6.55, -3.09, 3.2, -HP, 3, .969], [0, -2.75, -3.20, 3.2, HP, 3, .60], [0, 6.55, -3.09, 3.2, HP, 3, .892], [1, -6.55, -3.09, 3.2, -HP, 3, .892], [1, -2.70, -3.35, 2.4, HP, 2, .922], [1, -.60, 3.60, 2.4, -HP, 2, .915]];
// 레일 스위치: [회로 이름, 층, 이름, RAILS 번호들, [x, z, ry]] — 그 방 형광등 스위치 옆
export const RAILSW = [['rail0', 0, '학교역사 전시실 레일 조명', [0, 1], [-4.80, NC, PI]], ['rail1', 0, '지역역사 전시실 레일 조명', [2], [4.80, NC, PI]], ['rail2', 1, '기획전시실 레일 조명', [3, 4], [-4.80, NC, PI]], ['rail3', 1, '옛 교실 레일 조명', [5], [3.40, SC, 0]]];
for (const [f, x, z, L, ry, n] of RAILS) put(F(L > 3 ? 'TRKA' : 'TRKB'), f, x, z, ry, { y: D.CEIL - .001 });
const near = (r, list, br) => list.map(([x, z, ry]) => [r.lvl, x, z, ry, br]), wx = (id, s) => s < 0 ? W_(room(id)) : E_(room(id));
// 콘센트 (2구 접지형 · 바닥에서 .30m): [층, x, z, ry, 회로]
export const OUTLETS = [
  ...near(room('ofc'), [[-3.75, S0, PI], [wx('ofc', 1), 4.35, -HP], [-2.40, SC, 0]], 'R1'), ...near(room('lob'), [[wx('lob', 1), 4.20, -HP], [wx('lob', -1), 3.55, HP]], 'R1'), ...near(room('tl'), [[wx('tl', -1), -4.75, HP], [-5.0, NC, PI]], 'R2'), ...near(room('reg'), [[wx('reg', -1), -2.2, HP], [6.9, NC, PI]], 'R2'),
  ...near(room('sp'), [[wx('sp', -1), -4.98, HP], [-7.2, NC, PI]], 'R1'), ...near(room('arc'), [[wx('arc', -1), -2.6, HP], [6.6, NC, PI]], 'R1'), ...near(room('psv'), [[wx('psv', 1), 4.10, -HP], [-4.4, SC, 0]], 'R2'), ...near(room('cls'), [[4.6, S0, PI], [wx('cls', -1), 1.32, HP]], 'R2'),
];
export const PANELS = [
  { id: 'MP', lvl: 0, name: '주분전반 (3φ4W 380/220V)', main: 'MCCB 4P 100AF/60AT', feed: 'CV 16㎟ × 4C, E 10㎟ — 지중 인입 (본관 전기실)', rows: [['LP-1', '1층 분전반', 40, 'MCCB 4P', 10, '간선'], ['LP-2', '2층 분전반', 40, 'MCCB 4P', 10, '간선'], ['FP', '화재 수신기 (전용)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입'], ['SP', '예비', 30, 'MCCB 4P', 10, '']] },
  { id: 'LP-1', lvl: 0, name: '1층 분전반', main: 'MCCB 4P 50AF/40AT', feed: 'CV 10㎟ × 4C', rows: [['L1', '복도 · 로비 · 학예실 · 보관실 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '학교역사 · 지역역사 전시실 전등', 20, 'MCCB 2P', 2.5, ''], ['P1', '1층 전시 레일 조명', 20, 'MCCB 2P', 2.5, '전용'], ['R1', '학예실 · 로비 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '전시실 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
  { id: 'LP-2', lvl: 1, name: '2층 분전반', main: 'MCCB 4P 50AF/40AT', feed: 'CV 10㎟ × 4C', rows: [['L1', '복도 · 계단 전등', 20, 'MCCB 2P', 2.5, ''], ['L2', '기획전시실 · 옛 교실 전등', 20, 'MCCB 2P', 2.5, ''], ['L3', '기록 열람실 · 보존실 전등', 20, 'MCCB 2P', 2.5, ''], ['P1', '2층 전시 레일 조명', 20, 'MCCB 2P', 2.5, '전용'], ['R1', '기획전시실 · 열람실 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['R2', '보존실 제습기 · 옛 교실 콘센트', 20, 'ELB 2P 30mA', 2.5, ''], ['EM', '유도등 · 비상조명 (축전지)', 20, 'MCCB 2P 적색', 2.5, 'HIV · 상시 투입']] },
];
export const PANEL_AT = { MP: [-IX + INW, 4.40, HP, 0], 'LP-1': [-IX + INW, 3.35, HP, 0], 'LP-2': [6.90, -D.CORR, 0, 1] };

// ───────── 소방 (2008 기준) · 환기 ─────────
export const DETECT = [
  ...ROOMS.filter(r => !r.stair && !r.stairTop).map(r => [r.lvl, r.cx, (r.z1 + r.z2) / 2, /^(sto|psv|ofc|arc)$/.test(r.id) ? 'smk' : 'dif']), ...[0, 1].flatMap(l => [-2.8, 2.8].map(x => [l, x, 0, 'smk'])), [1, .65, -2.6, 'smk'],
].map(([l, x, z, k]) => [l, +x.toFixed(3), +z.toFixed(3), k]);
export const HYDRANT = [[0, 5.45, NB_, 0], [1, 5.45, NB_, 0]];
export const EXTS = [[0, 4.88, -.80, 0], [0, -5.00, -.80, 0], [1, 4.88, -.80, 0], [1, -5.00, -.80, 0]];
export const EXITS = [[0, 0, IZ - .03, PI, 2.48], [1, 0, -D.CORR + .02, 0, 2.46]];
export const GUIDES = [[0, -6.10, -D.CORR, 0], [0, 6.35, -D.CORR, 0], [1, -6.10, -D.CORR, 0], [1, 6.30, -D.CORR, 0]];
export const EMLS = [[0, -6.70, -D.CORR, 0], [0, 6.20, -D.CORR, 0], [1, -6.70, -D.CORR, 0], [1, 6.20, -D.CORR, 0]];
export const FANS = [[0, 7.30, IZ - .03, PI, 2.24], [1, -7.30, IZ - .03, PI, 2.24]];   // 보관실 · 보존실 벽 환풍기 Ø250 (회로 R2)
for (const [f, x, z, ry] of HYDRANT) { put(F('HYDB'), f, x, z, ry, { c: [.35, .11, 1.5], cz: .10, t: 'hyd' + f }); put(F('HYDD'), f, x - .33, z + .19, ry, { t: 'hydd' + f }); }
for (const [f, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', f, x, z, ry, { t: 'ext' });
for (const [f, x, z, ry, y] of EXITS) put(F('EXLD'), f, x, z, ry, { y });
for (const [f, x, z, ry] of GUIDES) put(F('EXLW'), f, x, z, ry, { y: .62, t: 'guide' });
for (const [f, x, z, ry] of EMLS) put(F('EMLT'), f, x, z, ry, { y: 2.12, t: 'emlt' });
for (const [f, x, z, k] of DETECT) put(F(k === 'smk' ? 'SMKD' : k === 'fix' ? 'FIXD' : 'HETD'), f, x, z, 0, { y: D.CEIL });
for (const [f, x, z, ry] of OUTLETS) put(F('WOUT'), f, x, z, ry, { y: .30 });
for (const [f, x, z, ry, y] of FANS) put(F('VFAN'), f, x, z, ry, { y, t: 'vfan' });
put(F('LPNO'), 1, PANEL_AT['LP-2'][0], NB_, 0, { y: 1.05, c: [.27, .10, .85], cz: .08, t: 'lpnl1' }); put(F('LPND'), 1, PANEL_AT['LP-2'][0] - .25, NB_ + .14, 0, { y: 1.05, t: 'lpnd1' });
export const KIT = Object.freeze(K);
// 이야기 조사 지점 (기존 증거 id 그대로): [x, z, y, 층] — 방송부 사진(빈 액자)과 타임캡슐 받침대 사이
export const ANCHORS = { east_museum: [-5.10, -1.80, 1.2, 0] };
// 관람 동선 (도면): [층, 점들]
export const ROUTE = [[0, [[0, 5.3], [0, 2.4], [-1.0, 2.3], [-1.0, .3], [-3.2, .1], [-3.2, -2.0], [-5.8, -2.1], [-5.8, -3.8], [-3.6, -3.8], [-3.1, -1.6], [-3.0, -.3], [3.1, -.3], [3.1, -2.0], [2.9, -3.8], [5.8, -3.8], [6.2, -2.3], [3.4, -1.7], [3.2, .3], [-.8, .3], [-.8, -1.2]]], [1, [[.8, -1.2], [.6, 0], [-3.1, 0], [-3.2, -2.0], [-6.2, -2.4], [-6.2, -3.8], [-3.0, -3.6], [-3.0, .2], [.6, .4], [.6, 3.0], [2.2, 4.7], [6.0, 2.9]]]];
