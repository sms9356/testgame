// 급식실 재건축 설계 데이터 (v558) — 건축 · 가구 · 전기 · 소방 · 가스를 한 벌로 적고 CAD(tools/cad/cafe_cad.py) · 블렌더(tools/tex/cafe_shell.py) · 게임(cafeBuild.js)이 함께 쓴다
//   좌표 = 건물 중심 로컬 (m): x 동(+) · z 남(+) · y 위. 현관은 동쪽 (본관 앞 광장) · 검수구는 북쪽 (하역 마당). THREE 를 쓰지 않는다
//   구조: 14 × 28m 단층. 남쪽 절반 = 식사공간(96석), 가운데 = 조리실 · 식기세척실 · 영양사실, 북쪽 = 검수 · 전처리실 → 식품창고 · 냉장실 · 냉동실 → 조리원 휴게실
//   동선: 학생 현관 → 손 씻는 곳 → 식판 → 배식대 → 식탁 → 퇴식구 / 식재료 검수구 → 전처리 → 보관 → 조리 → 배식 (서로 만나지 않는다)
const PI = Math.PI, HP = PI / 2;
export const SITE = Object.freeze({ cx: -61.9, cz: 11, W: 14, D: 28 });   // 캠퍼스 좌표 (건물 중심)
export const inCafe = (x, z, m = 0) => Math.abs(x - SITE.cx) < SITE.W / 2 + m && Math.abs(z - SITE.cz) < SITE.D / 2 + m;
export const siteAt = (a, dx = 0, dz = 0) => [SITE.cx + a[0] + dx, SITE.cz + a[1] + dz];
export const D = Object.freeze({ W: 14, D: 28, T: .24, P: .12, LIN: 0, FH: 3.6, CEIL: 3.0, H: 3.5, DADO: 1.2, DOOR: .9, DOORH: 2.1 });
export const IX = D.W / 2 - D.T, IZ = D.D / 2 - D.T, G = D.P / 2;
// 벽 중심선: S 배식대 벽 · K 조리실 북벽 · O 영양사실 북벽 · Q 세척실 북벽 · F 냉장실 | 냉동실
export const LN = Object.freeze({ S: -1.5, K: -8.3, O: -5.0, Q: -6.4, F: -11.0, xw: -3.0, xo: 3.5, n1: -2.8, n2: .5, n3: 3.5 });
const { S, K, O, Q, F, xw, xo, n1, n2, n3 } = LN;
const R = (id, name, x1, x2, z1, z2, fin, o = {}) => ({ id, name, lvl: 0, fin, x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, area: (x2 - x1) * (z2 - z1), ...o });
export const ROOMS = [
  R('hall', '식당 (식사공간)', -IX, IX, S + G, IZ, 'hall'),
  R('cook', '조리실', xw + G, xo - G, K + G, S - G, 'kit'), R('cw', '위생 전실', -IX, xw + G, K + G, Q - G, 'kit', { of: 'cook' }), R('ce', '조리원 현관', xo - G, IX, K + G, O - G, 'kit', { of: 'cook' }),
  R('wash', '식기세척실', -IX, xw - G, Q + G, S - G, 'kit'), R('nut', '영양사실', xo + G, IX, O + G, S - G, 'off'),
  R('prep', '검수 · 전처리실', -IX, n1 - G, -IZ, K - G, 'kit'), R('dry', '식품창고', n1 + G, n2 - G, -IZ, K - G, 'dry'),
  R('cold', '냉장실', n2 + G, n3 - G, F + G, K - G, 'cold'), R('frz', '냉동실', n2 + G, n3 - G, -IZ, F - G, 'cold'), R('rest', '조리원 휴게실', n3 + G, IX, -IZ, K - G, 'rest'),
];
export const room = id => ROOMS.find(r => r.id === id);
export const roomAt = (x, z) => ROOMS.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || null;
// 개구부: { c 가운데, w 폭, y0, y1, k: door(여닫이) · pass(트인 곳) · serve(배식구) · hatch(퇴식구) · iwin(실내 고정창) · walk(단열문) }
const dr = (c, id, o = {}) => ({ c, w: D.DOOR, y0: 0, y1: D.DOORH, k: 'door', id, ...o });
// 칸막이: ax 'z' = z 가 일정한 벽(동서로 뻗는다), 'x' = x 가 일정한 벽
export const WALLS = [
  { ax: 'z', at: S, a: -IX, b: IX, op: [{ c: -5.3, w: 1.9, y0: .92, y1: 1.85, k: 'hatch', id: 'return' }, dr(-3.62, 'washHall', { into: -1, hinge: -1, leaf: 'S' }), { c: .25, w: 6.1, y0: 0, y1: 2.25, k: 'serve', id: 'serve' }, { c: 4.42, w: 1.3, y0: 1.18, y1: 2.05, k: 'iwin', id: 'nutHall' }, dr(5.95, 'nut', { into: -1, hinge: 1, leaf: 'W' })] },
  { ax: 'z', at: K, a: -IX, b: IX, op: [dr(-5.0, 'prep', { w: 1.0, into: -1, hinge: 1, leaf: 'S' }), dr(-1.15, 'dry', { into: -1, hinge: -1, leaf: 'S' }), { c: 2.0, w: .95, y0: 0, y1: 2.05, k: 'walk', id: 'cold', into: 1, hinge: 1 }, dr(5.1, 'rest', { into: -1, hinge: 1, leaf: 'W' })] },
  { ax: 'z', at: Q, a: -IX, b: xw + G, op: [] },
  { ax: 'z', at: O, a: xo - G, b: IX, op: [dr(4.35, 'nutCook', { into: 1, hinge: -1, leaf: 'W' })] },
  { ax: 'z', at: F, a: n2 + G, b: n3 - G, op: [{ c: 2.0, w: .95, y0: 0, y1: 2.05, k: 'walk', id: 'frz', into: 1, hinge: 1 }] },
  { ax: 'x', at: xw, a: Q - G, b: S - G, op: [{ c: -5.55, w: 1.0, y0: 0, y1: 2.1, k: 'pass', id: 'washCook' }] },
  { ax: 'x', at: xo, a: O - G, b: S - G, op: [{ c: -3.2, w: 1.9, y0: 1.05, y1: 2.05, k: 'iwin', id: 'nutCookWin' }] },
  { ax: 'x', at: n1, a: -IZ, b: K - G, op: [] }, { ax: 'x', at: n2, a: -IZ, b: K - G, op: [] }, { ax: 'x', at: n3, a: -IZ, b: K - G, op: [] },
];
// 창 (바깥벽): std = 미닫이 · high = 높은 창
const win = (s, c, w, y0 = .95, y1 = 2.5) => ({ l: 0, s, c, w, y0, y1, k: 'std' }), high = (s, c, w) => ({ l: 0, s, c, w, y0: 1.85, y1: 2.5, k: 'high' });
export const WINS = [win('W', 1.6, 2.2), win('W', 4.9, 2.2), win('W', 8.2, 2.2), win('W', 11.5, 2.2), win('E', 6.0, 2.2), win('E', 9.2, 2.2), win('E', 12.1, 2.0), win('S', -4.6, 2.6), win('S', 4.6, 2.6),
  high('W', -3.9, 2.0), high('W', -11.2, 2.4), high('N', -1.15, 1.4), win('E', -3.35, 1.6, 1.0), win('E', -11.4, 1.6, 1.0), high('N', 5.2, 1.6)];
export const EXTDOORS = [{ l: 0, s: 'E', c: 1.05, w: 2.0, h: 2.4, k: 'main' }, { l: 0, s: 'S', c: 0, w: .95, h: 2.1, k: 'fire' }, { l: 0, s: 'E', c: -6.75, w: .95, h: 2.1, k: 'fire', name: '조리원 출입문' }, { l: 0, s: 'N', c: -4.75, w: 1.72, h: 2.1, k: 'load', name: '검수구 철문' }];
export const COLS = [{ x: 0, z: 3.95, r: .175 }, { x: 0, z: 9.6, r: .175 }];   // 식당 기둥 2 (가운데 통로)
export const META = { id: 'cafe', name: '급식실', title: '서린고등학교 급식실 재건축', sign: '급 식 실', file: 'SM_FAC_CAFE', ao: 'cafe_ao', main: 'E' };

// ── 가구 · 장비 ── 크기 [폭, 깊이, 높이] (정면 +z)
export const SZ = { KTBL: [1.80, .75, .74], KSLN: [1.60, .75, 1.38], KTSK: [1.20, .70, 1.05], KRTN: [1.86, .80, .90], KDWS: [2.40, .80, 1.65], KSNK: [1.50, .70, 1.10], KPRP: [1.80, .75, .85], KTLE: [1.20, .95, 1.15], KRNG: [1.50, .90, .90], KRIC: [.80, .75, 1.55], KFRG: [1.26, .80, 1.90], KPSV: [.60, .62, 1.30], KSTR: [.60, .45, 1.65], KDRY: [1.50, .75, 1.90],
  KSH1: [1.20, .50, 1.80], KSH2: [1.20, .50, 1.80], KSHC: [1.20, .50, 1.75], KSHT: [1.20, .50, 1.80], KRSK: [1.10, .90, .78], KSCL: [.55, .65, 1.10], KHND: [1.60, .45, 1.0], KMLK: [.40, .35, .90], KBIN: [1.40, .50, .80], KCRT: [.90, .55, .98], KBOT: [.90, .35, 1.75], KLPG: [2.10, .90, 1.95], KRFN: [.90, .90, 1.10], KFBT: [.90, .55, .10], KWTR: [.86, .22, 1.20], KBLR: [.62, .62, 1.78], KTNK: [1.70, 1.30, 1.80], KYTP: [.60, .50, .95] };
export const KIT = []; const put = (m, x, z, ry = 0, o = {}) => { const e = { m, f: 0, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; KIT.push(e); return e; };
const Fa = n => 'fac/SM_FAC_' + n, St = n => 'staff/SM_STF_' + n, Gd = n => 'guard/SM_GRD_' + n, Rm = n => 'room/SM_RM_' + n, half = (w, d, h, ry) => Math.abs(Math.sin(ry)) > .5 ? [d / 2, w / 2, h] : [w / 2, d / 2, h];
const at = (n, x, z, ry = 0, t, o = {}) => { const [w, d, h] = SZ[n]; return put(Fa(n), x, z, ry, { c: half(w, d, h, ry), ...(t ? { t } : {}), ...o }); };
// 벽에 붙이기: s = 등진 벽 (N 이면 남쪽을 본다), u = 벽을 따라, r = 방
const RY = { N: 0, S: PI, W: HP, E: -HP }, edge = (r, s) => s === 'N' ? r.z1 : s === 'S' ? r.z2 : s === 'W' ? r.x1 : r.x2;
const wall = (r, s, u, n = 0) => { const e = edge(r, s) + (s === 'N' || s === 'W' ? n : -n); return s === 'N' || s === 'S' ? [u, e] : [e, u]; };
const side = (n, id, s, u, t, o = {}) => { const [x, z] = wall(room(id), s, u, SZ[n][1] / 2 + .02 + (o.gap || 0)); return at(n, x, z, RY[s], t, o); };
const hang = (m, id, s, u, y, t, o = {}) => { const [x, z] = wall(room(id), s, u, .004 + (o.n || 0)); return put(m, x, z, RY[s], { y, ...(t ? { t } : {}), ...o }); };
export const TX = [-4.95, -2.40, 2.40, 4.95], TZ = [4.4, 6.7, 9.0, 11.3], STOOL = { dx: [-.58, 0, .58], dz: .56, y: .47 };
{ // 식당
  TX.forEach((x, i) => TZ.forEach((z, j) => at('KTBL', x, z, 0, (i * 3 + j) % 4 === 1 ? 'ktab' + i + j : '')));
  const cz = S + .16; at('KTSK', 2.66, cz, 0, 'trays'); [1.24, -.38, -2.0].forEach((x, i) => at('KSLN', x, cz, 0, 'serve' + i));   // 배식대 벽 개구부를 꽉 채운다 (학생은 조리실로 못 들어간다)
  at('KRTN', -5.3, S, 0, 'return'); at('KBIN', -6.42, .75, HP, 'leftover'); side('KHND', 'hall', 'N', 4.42, 'hands');
  side('KMLK', 'hall', 'W', -.72, 'milk');
  for (const z of [3.25, 6.55]) put('sf_water_cooler', -IX + .28, z, HP, { c: [.26, .22, 1.32], t: 'waterK' + z });
  for (const x of [-2.55, -1.50]) put('sf_vending', x, IZ - .29, PI, { c: [.49, .27, 1.83], t: 'vend' + x });
  put(Fa('CHBD'), IX - .004, 4.16, -HP, { y: 1.62, t: 'menuB', v: [.57, .92, 1] });
  for (const [s, u] of [['W', 3.25], ['W', 6.55], ['W', 9.85], ['E', 4.55], ['E', 7.6], ['E', 10.65]]) { hang(Gd('WFAN'), 'hall', s, u, 2.42, s === 'W' && u < 4 ? 'wfanA' : s === 'E' && u > 10 ? 'wfanB' : ''); put(Gd('WFANB'), (s === 'W' ? -1 : 1) * (IX - .214), u, RY[s], { y: 2.42 }); }
  hang(Rm('TV'), 'hall', 'N', -5.3, 2.74, 'tvK', { v: [.88, .88, .88] });   // 메뉴판 위 · 천장 밑 틈에 맞춘 크기
  put('potted_plant_04', 6.35, 13.35, 0, { c: [.22, .22, .8], v: [2.6, 2.6, 2.6] }); put(Rm('BIN'), 1.05, IZ - .24, PI, { c: [.21, .19, .71], tint: 0x5c86b8 }); put(Rm('BIN'), 1.52, IZ - .24, PI, { c: [.21, .19, .71], tint: 0x6aa06a });
  hang(Fa('EMLT'), 'hall', 'E', -.55, 2.30, 'emltA'); hang(Fa('EMLT'), 'hall', 'S', .85, 2.30, 'emltB'); hang(Fa('KFLY'), 'hall', 'E', 2.55, 2.45, 'fly'); }
{ // 조리실: 가운데 화구 줄(국솥 2 · 레인지 · 취반기) + 큰 후드
  const h = -4.92; at('KTLE', -1.55, h, 0, 'kettleA'); at('KTLE', -.33, h, 0, 'kettleB'); at('KRNG', 1.04, h, 0, 'range'); at('KRIC', 2.21, h - .02, 0, 'rice'); put(Fa('KHOD'), .28, h, 0, { y: 2.02, t: 'hood' });
  at('KPRP', -.72, -3.02, 0, 'workA'); at('KPRP', 1.50, -3.02, 0, 'workB'); side('KSTR', 'cook', 'W', -3.62, 'steril'); hang(Fa('KGAS'), 'cook', 'W', -2.52, 1.02, 'gas');
  side('KFRG', 'cook', 'N', .02, 'fridgeK'); side('KPSV', 'cook', 'N', .97, 'keep'); side('KDRY', 'ce', 'S', 5.92, 'dryer'); at('KCRT', 2.95, -6.45, HP, 'cart');
  put(Fa('MIRR'), 6.35, K + G + .004, 0, { y: 1.15, v: [.4, .7, 1] }); put(Fa('KFBT'), 6.10, -6.75, HP, { t: 'bath' });
  side('KBOT', 'cw', 'S', -4.55, 'boots'); side('KBOT', 'cw', 'S', -5.60, 'boots2'); side('KHND', 'cook', 'N', -3.45, 'hand2');
  hang(Fa('EMLT'), 'cw', 'W', -7.35, 2.42, 'emltC'); }
{ // 식기세척실
  side('KDWS', 'wash', 'W', -4.92, 'dish'); side('KSHT', 'wash', 'E', -3.62, 'racks'); at('KCRT', -4.72, -5.98, 0, 'cart2'); at('KBIN', -6.42, -2.62, HP, 'waste'); }
{ // 영양사실: 조리실 창 앞 책상 · 보존식 기록 · 수신기
  const r = room('nut'); put(St('DESK'), r.x1 + .37, -3.12, HP, { c: [.35, .60, .74], t: 'ndesk' }); put(St('PC'), r.x1 + .34, -3.26, HP, { y: .744, t: 'pcN', v: [.86, .86, .86] }); put(St('PHONE'), r.x1 + .40, -2.66, HP - .3, { y: .744, t: 'phoneN' }); put(St('CHAIR'), r.x1 + 1.05, -3.10, -HP + .25, { c: [.24, .24, .9] });
  put(St('CABG'), 6.28, r.z1 + .245, 0, { c: [.45, .225, 1.9], t: 'files' }); put(Rm('LOWC'), r.x2 - .24, -3.30, -HP, { c: [.22, .45, .9], t: 'model' }); put(Fa('FRCV'), 5.38, r.z1 + .004, 0, { y: 1.02, c: [.30, .10, .8], cz: .09, t: 'recvN' }); put(Rm('AC'), r.x2 - .004, -3.35, -HP, { y: 2.55 }); put(St('CLIP'), r.x2 - .24, -3.05, -HP + .2, { y: .912, t: 'keepLog' }); }
{ // 검수 · 전처리실
  side('KSNK', 'prep', 'W', -12.22, 'sinkA'); side('KSNK', 'prep', 'W', -10.70, 'sinkB'); side('KSCL', 'prep', 'E', -13.15, 'scale', { gap: .03 }); side('KPRP', 'prep', 'E', -11.35, 'check'); put(Fa('KFBT'), -4.75, -13.05, 0, { t: 'bath2' }); side('KSTR', 'prep', 'W', -9.60, 'steril2'); put(St('CLIP'), -3.22, -11.9, -HP, { y: .855, t: 'inLog' });
  side('KPRP', 'prep', 'E', -9.45, 'peel'); }
{ // 식품창고
  [-12.95, -11.70, -10.45].forEach((z, i) => { side(i % 2 ? 'KSH2' : 'KSH1', 'dry', 'W', z, 'dryW' + i); side(i % 2 ? 'KSH1' : 'KSH2', 'dry', 'E', z, 'dryE' + i); }); side('KRSK', 'dry', 'N', -1.15, 'rice20'); put(Fa('STEP'), -.42, -9.30, .4, { c: [.2, .2, .36] }); }
{ // 냉장실 · 냉동실
  side('KSHC', 'cold', 'W', -9.70, 'coldW'); side('KSHC', 'cold', 'E', -9.70, 'coldE'); hang(Fa('KUNT'), 'cold', 'W', -9.70, 2.37, ''); side('KSHC', 'frz', 'W', -12.42, 'frzW'); side('KSHC', 'frz', 'N', 2.30, 'frzN'); hang(Fa('KUNT'), 'frz', 'N', 2.0, 2.37, ''); }
{ // 조리원 휴게실
  const r = room('rest'); [-12.9, -12.49, -12.08, -11.67].forEach((z, i) => put(Fa('DLK'), r.x1 + .26, z, HP, { c: [.25, .20, 1.8], t: i === 2 ? '' : 'lockK' + i })); put(Fa('BNCH'), r.x1 + .22, -10.55, HP, { c: [.17, .75, .5], t: 'bench' }); put(Fa('RMAT'), 5.8, -11.9, 0, { v: [.95, 1, 2.6] }); put(Rm('RTBS'), 5.85, -11.9, 0, { v: [.8, .55, .8], c: [.36, .36, .42], t: 'tea' });
  put(Fa('WASH'), r.x2 - .36, r.z1 + .34, -HP, { c: [.31, .30, 1.1], t: 'washK' }); put(Gd('HEAT'), 6.45, -10.35, -HP, { c: [.1, .2, .58] }); hang(Gd('UNIF'), 'rest', 'W', -10.10, 1.72, 'unif'); put(Fa('SHOE'), 6.22, K - G - .195, PI, { v: [.40, .6, 1], c: [.48, .175, .72], t: 'shoeK' }); put(Fa('MIRR'), r.x1 + .004, -9.35, HP, { y: 1.05, v: [.45, .9, 1], t: 'mirrK' }); }
// 소화기 (층마다 보행거리 20m 안 · 조리실은 화구 옆에 하나 더)
export const EXTS = [[6.60, 2.42, -HP], [.62, IZ - .16, PI], [-2.78, -4.55, HP], [-6.60, -8.03, HP], [3.32, -5.32, -HP]].map(([x, z, ry]) => [0, x, z, ry]);
for (const [, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', x, z, ry, { t: 'ext' });
// 벽 물건의 부품: 벽 기준 (옆 lx · 앞 lz) → 건물 좌표
const local = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
// 옥내소화전 (발신기 · 경종 · 위치표시등 한 몸): 현관 옆 동쪽 벽 — 건물 어디든 25m 안
export const HYDRANT = [[0, IX - .004, 3.06, -HP]];
for (const [, x, z, ry] of HYDRANT) { put(Fa('HYDB'), x, z, ry, { c: [.11, .35, 1.5], cx: -.10, t: 'hyd0' }); const [a, b] = local(x, z, ry, -.33, .19); put(Fa('HYDD'), a, b, ry, { t: 'hydd0' }); }
// 바깥: LPG 용기 보관실 (북쪽 마당 동편) · 옥상 배기팬
export const YARD = { x1: -7.0, x2: 7.0, z1: -18.2, z2: -14.0 };
at('KLPG', 4.9, -14.60, PI, 'lpg'); at('KBIN', -1.2, -14.32, PI, 'yardBin');

// ── 전기 ── 분전반 2: LP-1 전등 · 전열 / LP-2 주방 동력 (위생 전실 서쪽 벽)
export const PANEL_AT = { 'LP-1': [-IX + .004, -7.02, HP, 0], 'LP-2': [-IX + .004, -7.68, HP, 0] };
export const PANELS = [
  { id: 'LP-1', name: 'LP-1 (전등 · 전열)', lvl: 0, main: 'ELB 4P 100A', rows: [['L1', '식당 전등 (북)', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L2', '식당 전등 (남)', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L3', '조리실 · 세척실 전등', 20, 'ELB', 2.5, '방습형'], ['L4', '영양사실 · 휴게실 전등', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L5', '전처리 · 창고 전등', 20, 'ELB', 2.5, '방습형'], ['R1', '식당 콘센트 · 선풍기', 20, 'ELB', 4, 'HFIX 4sq'], ['R2', '영양사실 · 휴게실 콘센트', 20, 'ELB', 4, 'HFIX 4sq'], ['EM', '유도등 · 비상등', 20, 'MCCB', 2.5, 'HFIX 2.5sq'], ['SP', '예비', 20, 'ELB', 2.5, '-']] },
  { id: 'LP-2', name: 'LP-2 (주방 동력)', lvl: 0, main: 'ELB 4P 100A', rows: [['P1', '식기세척기', 50, 'ELB', 16, '3상 380V'], ['P2', '식판 소독고', 30, 'ELB', 6, '3상 380V'], ['P3', '냉장 · 냉동실 냉동기', 30, 'ELB', 6, '3상 380V'], ['P4', '배기팬 · 급기팬', 20, 'ELB', 4, '3상 380V'], ['P5', '취반기 · 국솥 점화', 20, 'ELB', 4, 'HFIX 4sq'], ['P6', '냉장고 · 보존식 냉동고', 20, 'ELB', 4, 'HFIX 4sq'], ['P7', '배식대 보온', 30, 'ELB', 6, 'HFIX 6sq'], ['SP', '예비', 20, 'ELB', 4, '-']] },
];
export const LOADS = { 'LP-2': { P1: 14000, P2: 6000, P3: 5200, P4: 3000, P5: 900, P6: 1300, P7: 4500 } };   // VA
Object.entries(PANEL_AT).forEach(([id, [x, z, ry]], i) => { put(Fa('LPNO'), x, z, ry, { y: 1.05, c: [.10, .27, .85], cx: .08, t: 'lpnl' + i }); const [a, b] = local(x, z, ry, -.25, .14); put(Fa('LPND'), a, b, ry, { y: 1.05, t: 'lpnd' + i }); });
// 전등: 회로 묶음마다 등기구 [x, z, 돌림] · 스위치 [x, z, ry]
const grid = (xs, zs, r = 1) => xs.flatMap(x => zs.map(z => [x, z, r])), L = (id, name, br, lamps, sw) => ({ id, name, lvl: 0, br, lamps, sw }), E = IX - .008, W = -E, a = G + .008;
export const LIGHTS = [
  L('hallN', '식당 북쪽', 'L1', grid([-4.7, -1.6, 1.6, 4.7], [.35, 3.1, 5.4]), [E, 2.32 - .02, -HP]), L('hallS', '식당 남쪽', 'L2', grid([-4.7, -1.6, 1.6, 4.7], [7.8, 10.2, 12.4]), [E, 2.32 + .16, -HP]),
  L('cook', '조리실', 'L3', [[-1.7, -2.6, 0], [1.6, -2.6, 0], [-1.7, -7.1, 0], [1.6, -7.1, 0], [-1.7, -3.75, 0], [1.9, -3.75, 0]], [xo - a, -5.0 + .32, -HP]), L('ce', '조리원 현관', 'L3', [[5.1, -6.7, 1]], [E, -6.02, -HP]), L('cw', '위생 전실', 'L3', [[-4.9, -7.35, 0]], [-4.36, K + a, 0]), L('wash', '식기세척실', 'L3', [[-4.7, -5.1, 1], [-4.7, -2.9, 1]], [xw - a, -4.86, -HP]),
  L('nut', '영양사실', 'L4', [[5.2, -3.9, 0], [5.2, -2.5, 0]], [5.36, S - a, PI]), L('rest', '조리원 휴게실', 'L4', [[5.2, -12.3, 0], [5.2, -10.0, 0]], [4.48, K - a, PI]),
  L('prep', '전처리실', 'L5', [[-4.8, -12.4, 0], [-4.8, -10.0, 0]], [-4.32, K - a, PI]), L('dry', '식품창고', 'L5', [[-1.15, -12.2, 1], [-1.15, -9.9, 1]], [-.52, K - a, PI]), L('cold', '냉장실', 'L5', [[2.0, -9.65, 0]], [1.30, K + a, 0]), L('frz', '냉동실', 'L5', [[2.0, -12.35, 0]], [1.30, F + a, 0]),
];
export const OUTLETS = [[W, 3.62, HP, 'R1'], [W, 6.92, HP, 'R1'], [-2.0, IZ - .008, PI, 'R1'], [E, 7.6, -HP, 'R1'], [-5.75, S + a, 0, 'R1'], [xo + a, -2.35, HP, 'R2'], [E, -2.72, -HP, 'R2'], [E, -13.0, -HP, 'R2'], [E, -10.35, -HP, 'R2'], [-.35, K + a, 0, 'P6'], [.97, K + a, 0, 'P6'], [xw + a, -3.62, HP, 'P6'], [W, -9.6, HP, 'P6'], [xw - a, -2.6, -HP, 'P1']].map(([x, z, ry, br]) => [0, x, z, ry, br]);
OUTLETS.forEach(([, x, z, ry]) => put(Fa('WOUT'), x - (x === W ? .007 : 0), z, ry, { y: Math.abs(x) < 1.2 && z < -8 ? 1.5 : .35 }));
// ── 소방 ── 감지기 (조리실 · 세척실 = 정온식, 사무 · 식당 = 차동식, 창고 = 연기식) · 유도등 · 비상조명등
export const DETECT = [...[[-3.2, 1.8], [3.2, 1.8], [-3.2, 6.05], [3.2, 6.05], [-3.2, 10.15], [3.2, 10.15]].map(([x, z]) => [0, x, z, 'dif']), [0, -2.2, -2.2, 'fix'], [0, 2.7, -2.2, 'fix'], [0, .3, -7.0, 'fix'], [0, -5.6, -7.3, 'fix'], [0, 5.9, -6.2, 'fix'], [0, -5.5, -4.0, 'fix'], [0, 4.5, -3.2, 'dif'], [0, 5.9, -11.1, 'dif'], [0, -3.9, -11.2, 'fix'], [0, -.4, -11.0, 'smk'], [0, 1.2, -9.0, 'fix'], [0, 1.2, -11.6, 'fix']];
DETECT.forEach(([, x, z, k]) => put(Fa({ dif: 'FIXD', fix: 'HETD', smk: 'SMKD' }[k]), x, z, 0, { y: D.CEIL - .001 }));
export const EXITS = [[0, IX - .02, 1.05, 2.62, -HP], [0, 0, IZ - .02, 2.32, PI], [0, IX - .02, -6.75, 2.32, -HP], [0, -4.75, -IZ + .02, 2.32, 0]];
export const GUIDES = [[0, 1.42, S + G + .29, 2.325, 0, 1], [0, 0, 3.95 - .20, 2.35, PI, -1], [0, xo - G - .02, -4.72, 2.42, -HP, -1]];   // 끝 값 = 화살표 (마주 본 사람의 오른쪽 1 · 왼쪽 -1): 가까운 문을 가리킨다
EXITS.concat(GUIDES).forEach(([, x, z, y, ry, d]) => put(Fa(d ? d > 0 ? 'EXLR' : 'EXLL' : 'EXLD'), x, z, ry, { y }));
export const EMLS = KIT.filter(k => /_EMLT$/.test(k.m)).map(k => [0, k.x, k.z, k.ry]);
export const GAS = { cage: [4.9, -14.6], main: [[4.9, -14.15], [7.10, -14.15], [7.10, -7.9], [xw + .12, -7.9], [xw + .12, -2.52]], valve: [xw + .1, -2.52], pipe: [[[4.9, 1.45, -14.10], [4.9, 2.62, -14.10], [7.10, 2.62, -14.10], [7.10, 2.62, -7.90], [6.70, 2.62, -7.90], [6.70, 2.90, -7.90], [-2.836, 2.90, -7.90], [-2.836, 2.90, -2.43]], [[-2.836, .14, -2.73], [-2.836, .01, -2.73]]], alarm: [[-2.94, -4.80, HP], [6.75, -14.3, 0]] };   // LPG 는 공기보다 무겁다 → 누설 경보기는 바닥 30cm 위
// ── 급수 · 급탕 · 배수 ── 상수도 → 계량기 → 옥상 물탱크 → 급수 관리대(원 밸브) → 갈래 3 + 저탕조(온수)
//   배수: 트렌치 3 → 그리스트랩(세척실) → 서쪽 옥외 오수받이. 배관은 천장 밑 노출 (급수 파랑 · 급탕 빨강 띠)
const PY = 2.80, HY = 2.70, wx0 = -IX + .11;   // 급수 · 급탕 관 높이, 서쪽 벽을 따라가는 관 중심
export const TRENCH = [{ x1: -2.30, x2: 2.70, z: -4.17, ax: 'x' }, { z1: -6.10, z2: -2.10, x: -5.42, ax: 'z' }, { z1: -13.00, z2: -10.00, x: -5.72, ax: 'z' }];
export const FIXTURES = [   // 물을 쓰는 곳: 급수 c · 급탕 h · 배수 d
  { id: 'sinkA', x: -6.62, z: -12.22, y: .98, c: 1, h: 1, d: 1 }, { id: 'sinkB', x: -6.62, z: -10.70, y: .98, c: 1, h: 1, d: 1 }, { id: 'hand2', x: -3.45, z: K + .09, y: .95, c: 1, h: 1, d: 1 }, { id: 'dish', x: -6.62, z: -4.92, y: 1.10, c: 1, h: 1, d: 1 },
  { id: 'kettleA', x: -.94, z: -5.44, y: 1.42, c: 1, h: 0, d: 1 }, { id: 'hands', x: 4.42, z: S + .09, y: .95, c: 1, h: 0, d: 1 }, { id: 'waterK3.25', x: -6.66, z: 3.25, y: .60, c: 1, h: 0, d: 1 }, { id: 'waterK6.55', x: -6.66, z: 6.55, y: .60, c: 1, h: 0, d: 1 }, { id: 'washK', x: 6.66, z: -13.30, y: 1.15, c: 1, h: 0, d: 1 }, { id: 'yardTap', x: -6.2, z: -14.45, y: .74, c: 1, h: 0, d: 1 }];
export const PIPES = [   // 점 [x, y, z] · k: cold / hot · 실내 노출관만 (본체 모델에 들어간다)
  { k: 'cold', id: 'A', pts: [[wx0, 2.57, -8.90], [wx0, PY, -8.90], [wx0, PY, -13.66], [-5.90, PY, -13.66], [-5.90, .74, -13.66]] }, { k: 'cold', id: 'A1', pts: [[wx0, PY, -12.22], [wx0, 1.10, -12.22]] }, { k: 'cold', id: 'A2', pts: [[wx0, PY, -10.70], [wx0, 1.10, -10.70]] }, { k: 'cold', id: 'D', pts: [[wx0, 2.57, -9.07], [wx0, 2.62, -9.07], [-6.54, 2.62, -9.14], [-6.54, 2.62, -13.28], [-6.42, 2.62, -13.28], [-6.42, 1.78, -13.28]] },
  { k: 'cold', id: 'B', pts: [[wx0, 2.57, -8.73], [wx0, PY, -8.73], [wx0, PY, 6.24], [wx0, .60, 6.24], [wx0, .60, 6.38]] }, { k: 'cold', id: 'B1', pts: [[wx0, PY, -4.98], [wx0, 1.60, -4.98]] }, { k: 'cold', id: 'B2', pts: [[wx0, PY, 2.94], [wx0, .60, 2.94], [wx0, .60, 3.08]] },
  { k: 'cold', id: 'C', pts: [[wx0, 2.57, -8.56], [wx0, 2.72, -8.56], [-6.50, PY, -8.10], [3.39, PY, -8.10], [3.39, PY, -1.34], [3.66, PY, -1.34], [3.66, .84, -1.34]] }, { k: 'cold', id: 'C1', pts: [[-3.51, PY, -8.10], [-3.51, 1.02, -8.10]] }, { k: 'cold', id: 'C2', pts: [[-.94, PY, -8.10], [-.94, PY, -5.75], [-.94, 1.42, -5.75], [-.94, 1.42, -5.50]] }, { k: 'cold', id: 'C3', pts: [[3.39, PY, -8.10], [6.64, PY, -8.10], [6.64, PY, -13.30], [6.64, 1.15, -13.30]] },
  { k: 'hot', id: 'H', pts: [[-6.42, 1.78, -13.52], [-6.42, HY, -13.52], [-6.46, HY, -13.40], [-6.46, HY, -4.86], [wx0, HY, -4.86], [wx0, 1.60, -4.86]] }, { k: 'hot', id: 'H1', pts: [[-6.46, HY, -12.10], [wx0, HY, -12.10], [wx0, 1.10, -12.10]] }, { k: 'hot', id: 'H2', pts: [[-6.46, HY, -10.58], [wx0, HY, -10.58], [wx0, 1.10, -10.58]] }, { k: 'hot', id: 'H3', pts: [[-6.46, HY, -8.00], [-3.39, HY, -8.00], [-3.39, HY, -8.10], [-3.39, 1.02, -8.10]] },
];
export const DRAINS = [[-5.9, -13.45], [5.95, -7.55], [-4.0, -7.0], [2.6, -7.35], [-4.2, -5.0 + .4]];   // 바닥 배수구
export const WATER = { main: [-IX + .004, -8.83], tank: [-3.4, -11.0], trap: [-4.30, -4.72], manhole: [-7.72, -4.72], meter: [-7.55, -9.6], riser: [-7.10, -8.83] };
put(Fa('KWTR'), WATER.main[0], WATER.main[1], HP, { y: .62, c: [.11, .43, 1.2], cx: .11, t: 'wmain' }); { const [a, b] = local(WATER.main[0], WATER.main[1], HP, -.36, .245); put(Fa('KWHL'), a, b, HP, { y: .62 + .145, t: 'wheel' }); }
at('KBLR', -6.42, -13.40, HP, 'boiler'); put(Fa('KGTR'), WATER.trap[0], WATER.trap[1], 0, { t: 'trap' }); at('KYTP', -6.2, -14.36, PI, 'yardTap'); for (const [x, z] of DRAINS) put(Fa('KFDR'), x, z);
for (const t of TRENCH) { const a = t.ax === 'x' ? t.x1 : t.z1, n = Math.round((t.ax === 'x' ? t.x2 : t.z2) - a); for (let i = 0; i < n; i++) put(Fa('KTRG'), t.ax === 'x' ? a + .5 + i : t.x, t.ax === 'x' ? t.z : a + .5 + i, t.ax === 'x' ? 0 : HP, i === 1 ? { t: 'trench' + t.ax + a } : {}); }
// 조사 지점 · 장치 자리 (게임이 옛 급식실 7층 좌표 대신 쓴다): [x, z, 높이, ry]
export const ANCHORS = {
  vat: [-1.55, -4.92, .9], stove: [.67, -4.30, .95], stoveFire: [.67, -4.92, .93], ice: [room('frz').x1 + .30, -12.10, 1.02], lever: [room('frz').x2 - .06, -11.75, 1.35], note: [-2.40, 4.40, .74], tape: [1.72, -3.02, .85], medkit: [6.30, -8.56, .70], battery: [4.45, 11.30, .74], locker: [room('rest').x1 + .26, -12.08], lockerIn: [4.55, -12.08], gacha: [2.35, 13.30], photo: [0, 6.7], cam: [-IX + .3, IZ - .3, 2.6], enter: [5.6, 1.05], out: [8.2, 1.05], camK: [xo - .3, -8.0, 2.6],
};
