// 정문 경비실 재건축 설계 데이터 (v574) — 건축 · 가구 · 전기 · 소방 · 상호작용 자리를 한 벌로 적는다. THREE 를 쓰지 않는다
//   도면(tools/cad/guard_json.mjs → guard_cad.py) · 블렌더 · 게임 · 시험(tests/guardPlan.test.mjs)이 함께 읽는다
//   옛 경비실(관제실 6.6 × 5.35 + 당직실 3.45 × 2.95, 지붕 두 장)을 헐고 한 동(8.8 × 4.6m, 40.5㎡)으로 짓는다
//   좌표 = 교정 좌표 그대로 (m): x 동(+) · z 남(+, 정문 쪽) · y 위. 정문 선 z 70, 진입 광장은 x 4.4 까지
const HP = Math.PI / 2, F = Object.freeze, gd = n => 'guard/SM_GRD_' + n, st = n => 'staff/SM_STF_' + n, rm = n => 'room/SM_RM_' + n;
export const RY = F({ N: 0, S: Math.PI, W: HP, E: -HP });   // 등진 벽 → 돌림 (북쪽 벽에 붙으면 남쪽을 본다)
// ── 건물 치수 ──
export const SITE = F({ x1: 5.30, x2: 14.10, z1: 62.30, z2: 66.90, cx: 9.70, cz: 64.60, W: 8.80, D: 4.60 });
export const D = F({ T: .20, P: .12, FL: .02, CEIL: 2.70, SLAB: .18, PAR: .30, EAVE: .50, BRICK: 1.00, BAND: .08, ONDOL: .18, SILL: 1.00, HEAD: 2.20, DADO: 1.10 });
export const TOP = +(D.FL + D.CEIL + D.SLAB + D.PAR).toFixed(3);   // 난간 윗면 3.20
export const ROOF = F({ x1: SITE.x1 - D.EAVE, x2: SITE.x2 + D.EAVE, z1: SITE.z1 - D.EAVE, z2: SITE.z2 + D.EAVE, y: D.FL + D.CEIL });
const IX1 = SITE.x1 + D.T, IX2 = SITE.x2 - D.T, IZ1 = SITE.z1 + D.T, IZ2 = SITE.z2 - D.T, G = D.P / 2;
export const LN = F({ a: 9.76, b: 11.48, c: 64.56, pit: 10.92 });   // 안벽 가운데 선: a 근무실 | 뒷방, b 탕비 | 열쇠, c 북쪽 뒷방 | 숙직실. pit = 온돌 앞 신발 벗는 자리 끝
const room = (id, name, x1, x2, z1, z2, fin, o = {}) => F({ id, name, x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, area: +((x2 - x1) * (z2 - z1)).toFixed(2), y: D.FL, ce: D.CEIL, fin, ...o });
export const ROOMS = F([
  room('office', '관제 · 근무실', IX1, LN.a - G, IZ1, IZ2, 'lino'),
  room('nook', '탕비 · 세면', LN.a + G, LN.b - G, IZ1, LN.c - G, 'tile'),
  room('keys', '열쇠보관실', LN.b + G, IX2, IZ1, LN.c - G, 'lino'),
  room('pit', '숙직실 앞바닥', LN.a + G, LN.pit, LN.c + G, IZ2, 'tile'),
  room('duty', '숙직실 온돌', LN.pit, IX2, LN.c + G, IZ2, 'ondol', { y: D.FL + D.ONDOL }),
]);
export const roomAt = (x, z) => ROOMS.find(r => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) || null;
export const inGuard = (x, z, m = 0) => x > SITE.x1 - m && x < SITE.x2 + m && z > SITE.z1 - m && z < SITE.z2 + m;
// ── 벽 { id, ax: 뻗은 방향, at: 가운데 선, t 두께, a → b, op } · 개구부 { id, k, a, b, y0, y1 } ──
//   k: door(여닫이) · pass(문짝 없음) · win(알루미늄 미닫이, n 짝) · high(높은 창). bar 방범창 · hinge 경첩 자리 · into 여는 쪽(+1 = +축)
const O = (id, k, a, b, y0, y1, o = {}) => F({ id, k, a, b, c: +((a + b) / 2).toFixed(3), w: +(b - a).toFixed(3), y0, y1, ...o });
export const WALLS = F([
  { id: 'W', ax: 'z', at: SITE.x1 + D.T / 2, t: D.T, a: SITE.z1, b: SITE.z2, out: -1, op: [O('wService', 'win', 62.85, 66.25, D.SILL, D.HEAD, { n: 3, serve: 1 })] },
  { id: 'S', ax: 'x', at: SITE.z2 - D.T / 2, t: D.T, a: SITE.x1, b: SITE.x2, out: 1, op: [O('wGate', 'win', 5.95, 7.35, D.SILL, D.HEAD, { n: 2 }), O('dMain', 'door', 7.95, 8.90, 0, 2.10, { hinge: 8.90, into: 1, leaf: 'steel' }), O('wDuty', 'win', 11.90, 13.20, 1.05, 2.10, { n: 2, bar: 1 })] },
  { id: 'N', ax: 'x', at: SITE.z1 + D.T / 2, t: D.T, a: SITE.x1, b: SITE.x2, out: -1, op: [O('wYard', 'win', 5.85, 7.45, D.SILL, D.HEAD, { n: 2 }), O('wNook', 'high', 10.05, 10.85, 1.55, 2.10, { n: 2 }), O('wKeys', 'high', 11.70, 12.30, 1.55, 2.10, { n: 1, bar: 1 })] },
  { id: 'E', ax: 'z', at: SITE.x2 - D.T / 2, t: D.T, a: SITE.z1, b: SITE.z2, out: 1, op: [] },
  { id: 'P1', ax: 'z', at: LN.a, t: D.P, a: IZ1, b: IZ2, op: [O('oNook', 'pass', 63.45, 64.45, 0, 2.10), O('dDuty', 'door', 65.25, 66.15, 0, 2.05, { hinge: 66.15, into: 1, leaf: 'wood', stay: 1 })] },
  { id: 'P2', ax: 'x', at: LN.c, t: D.P, a: LN.a + G, b: IX2, op: [] },
  { id: 'P3', ax: 'z', at: LN.b, t: D.P, a: IZ1, b: LN.c - G, op: [O('dKeys', 'door', 63.45, 64.35, 0, 2.05, { hinge: 64.35, into: -1, leaf: 'steel', stay: 1 })] },
].map(w => F({ ...w, op: F(w.op) })));
export const opening = id => { for (const w of WALLS) { const o = w.op.find(q => q.id === id); if (o) return { ...o, wall: w }; } return null; };
// 바깥문: 경첩은 동쪽 문틀 (열린 문짝이 광장에서 오는 길을 막지 않는다). 밖(+z)으로 연다. 닫힘 = 경첩에서 -x 로, 열림 = +z 로 뻗는다 (y 축으로 +90°)
export const DOOR = F({ id: 'guarddoor', hx: 8.90, hz: 66.82, x: 8.425, z: 66.80, w: .95, h: 2.10, t: .045, openDir: HP, sweepR: .97 });
export const leafRect = open => open ? { x1: DOOR.hx - DOOR.t, x2: DOOR.hx, z1: DOOR.hz, z2: DOOR.hz + DOOR.w } : { x1: DOOR.hx - DOOR.w, x2: DOOR.hx, z1: DOOR.hz - DOOR.t, z2: DOOR.hz };
export const doorSweep = (x, z, r = 0) => x < DOOR.hx + r && z > DOOR.hz - r && Math.hypot(x - DOOR.hx, z - DOOR.hz) < DOOR.sweepR + r;   // 닫히면 안 되는 자리 (guardDoorSweepContains 대신)
// 늘 열려 있는 안쪽 문짝 (stay) 이 서 있는 자리
export const STAY = F([{ id: 'dDuty', x1: 9.82, x2: 10.71, z1: 66.11, z2: 66.15 }, { id: 'dKeys', x1: 10.53, x2: 11.42, z1: 64.31, z2: 64.35 }]);
// 민원 창구: 바깥 돌 선반 · 안쪽 나무 턱
export const COUNTER = F({ out: { x1: 5.08, x2: 5.30, z1: 62.75, z2: 66.35, y: 1.00, t: .05 }, in: { x1: 5.50, x2: 5.64, z1: 62.85, z2: 66.25, y: 1.00, t: .03 } });
// 껍데기 모델(SM_GRD_SHELL)이 함께 쓰는 자리: 문 위 교창 · 홈통 · 미는 가운데 창짝(SM_GRD_SASH: 원점 = 아래 가운데, 바깥이 +z) · 블라인드(SM_GRD_BLND 1.10 × .60: 원점 = 위 가운데, s = 폭 · 길이 배율)
export const TRANSOM = F({ x1: 7.95, x2: 8.90, y0: 2.16, y1: 2.48, z: 66.80 }), DRAINS = F([{ x: 13.98, z: 66.90, out: 1 }, { x: 5.42, z: 62.30, out: -1 }]);
export const WIN = F({ fr: .045, d: .070, dep: .070, lap: .040, out: .089, inn: .119 });   // 창틀 폭 · 바깥 면에서 물러난 깊이 · 틀 두께 · 창짝 겹침 · 바깥 홈 · 안쪽 홈 (바깥 면에서)
export const SASH = F({ x: SITE.x1 + WIN.inn, y: D.SILL + WIN.fr, z: 64.55, ry: -HP, w: 1.13, h: 1.11, slide: F({ z: -.90 }) });
export const BLINDS = F([[5.475, 2.195, 63.44, HP, 1, 1], [5.475, 2.195, 64.55, HP, 1, .72], [5.475, 2.195, 65.66, HP, 1, 1], [6.30, 2.195, 66.725, Math.PI, .60, 1], [7.00, 2.195, 66.725, Math.PI, .60, 1], [6.25, 2.195, 62.475, 0, .70, 1.2], [7.05, 2.195, 62.475, 0, .70, 1.2], [12.22, 2.095, 66.725, Math.PI, .56, 1.3], [12.88, 2.095, 66.725, Math.PI, .56, 1.3]].map(([x, y, z, ry, w, l]) => F({ x, y, z, ry, s: F([w, l, 1]) })));
// 문짝 모델 자리 (원점 = 경첩 밑, 닫힘 = -x 로 뻗고 바깥면이 +z): 안쪽 둘은 열린 채로 선다
export const LEAVES = F([{ id: 'dMain', m: gd('DOOR'), x: DOOR.hx, y: .02, z: DOOR.hz, ry: 0 }, { id: 'dDuty', m: gd('DORW'), x: 9.82, y: .02, z: 66.11, ry: Math.PI }, { id: 'dKeys', m: gd('DORK'), x: 11.42, y: .02, z: 64.35, ry: 0 }]);
// 바깥 바닥: 광장 끝 → 문 앞 포장, 건물 둘레 콘크리트 띠
export const PAVE = F({ x1: 4.40, x2: 9.40, z1: 66.90, z2: 68.60 }), APRON = F({ x1: 5.00, x2: 14.40, z1: 61.80, z2: 67.40, w: .50 });
// ── 놓는 물건 { m 모델, x, z, y(바닥에서), ry, w, d, h, on: 다른 물건 위 · 벽(w) · 바깥(ext), o0 원점이 경첩(왼쪽 끝), nw 새로 만들 것 } — w · d 는 돌리기 전 크기 ──
const K = (m, x, z, ry, w, d, h, o = {}) => F({ m, x, z, y: 0, ry, w, d, h, ...o });
export const DESK = F({ x1: 5.66, x2: 6.71, z1: 63.85, z2: 65.35, y: .79 }), CONSOLE = F({ x1: 7.755, x2: 9.605, z1: 62.55, z2: 63.40, y: .79 });
export const KIT = F([
  // 근무실: 창구 책상
  K(gd('GDSK'), 6.185, 64.60, HP, 1.50, 1.05, .79, { id: 'desk' }), K(st('CHAIR'), 7.05, 64.60, -HP, .60, .62, .94, { id: 'seat', tuck: 1 }),
  K(rm('LCD'), 6.05, 64.24, HP + .2, .65, .44, .42, { id: 'lcd', y: .79, on: 'desk' }), K(st('PHONE'), 6.06, 65.16, HP, .21, .22, .11, { id: 'phone', y: .79, on: 'desk' }), K(gd('LAMP'), 5.82, 65.24, HP + .2, .15, .23, .43, { id: 'lamp', y: .79, on: 'desk' }), K(gd('RDIO'), 5.75, 64.88, HP, .43, .12, .42, { id: 'radio', y: .79, on: 'desk' }),
  K(gd('HEAT'), 6.65, 66.56, Math.PI, .40, .20, .58, { id: 'heat' }),
  // 근무실: 관제 자리 (북동 구석)
  K(gd('CONS'), 8.68, 62.975, 0, 1.85, .85, .79, { id: 'console' }), K(gd('MWALL'), 8.68, 62.50, 0, 1.92, .23, 1.60, { id: 'mwall', y0: 0, y: .95, on: 'w' }), K(gd('VCRS'), 8.22, 62.93, 0, .82, .37, .19, { id: 'vcrs', y: .79, on: 'console' }),
  K(gd('CTRL'), 8.62, 63.24, .04, .36, .22, .12, { id: 'ctrl', y: .79, on: 'console' }), K(gd('CPNL'), 8.92, 62.90, 0, .52, .24, .27, { id: 'cpanel', y: .79, on: 'console', nw: 'model' }), K(gd('RCHG'), 9.38, 62.93, 0, .34, .13, .28, { id: 'chg', y: .79, on: 'console' }), K(st('CUP'), 7.95, 63.24, 2.6, .20, .09, .19, { id: 'cup', y: .79, on: 'console' }), K(st('CLIP'), 8.27, 63.26, HP, .23, .32, .03, { id: 'clip', y: .79, on: 'console' }),
  K('KLOG', 9.22, 63.24, .06, .34, .24, .03, { id: 'keylog', y: .79, on: 'console', nw: 'paper' }),   // 열쇠 대출 장부: 글에 적힌 대로 관제 책상 위
  K(st('CHAIR'), 8.35, 63.72, Math.PI, .60, .62, .94, { id: 'cchair', tuck: 1 }), K(gd('RKB'), 9.42, 64.84, -HP, .58, .56, 1.62, { id: 'rack' }), K(gd('RKD'), 9.15, 64.552, -HP, .58, .03, 1.55, { id: 'rackDoor', y: .05, on: 'rack', o0: 1 }),
  // 근무실: 벽에 다는 것
  K('CAL', 5.50, 62.67, HP, .30, .02, .52, { id: 'calendar', y: 1.50, on: 'w', nw: 'paper' }), K('ROSTER', 5.50, 66.475, HP, .30, .01, .42, { id: 'roster', y: 1.50, on: 'w', nw: 'paper' }), K('CONTACT', 7.585, 62.50, 0, .22, .01, .31, { id: 'contacts', y: 1.45, on: 'w', nw: 'paper' }), K('wall_clock', 7.54, 62.50, 0, .32, .05, .32, { id: 'clock', y: 2.42, on: 'w' }),
  K(gd('GSWB'), 7.53, 66.70, Math.PI, .27, .12, .81, { id: 'gswb', y0: -.21, y: 1.35, on: 'w' }), K(gd('INTP'), 7.80, 66.70, Math.PI, .17, .07, .37, { id: 'intp', y0: -.26, y: 1.40, on: 'w' }), K('LSW', 8.985, 66.70, Math.PI, .07, .03, .12, { id: 'lsw', y: 1.20, on: 'w', nw: 'part' }),
  K('FIRE_receiver', 9.35, 66.70, Math.PI, .60, .16, .75, { id: 'receiver', y: 1.45, on: 'w' }), K('korean_fire_extinguisher_01', 9.48, 66.36, -HP, .28, .37, .66, { id: 'ext1' }), K(gd('ALRM'), 5.72, 66.70, Math.PI, .13, .03, 1.46, { id: 'alrm', y: 1.25, on: 'w', y0: -.10 }),
  K(gd('PTCK'), 9.70, 66.35, -HP, .34, .08, .36, { id: 'ptck', y0: -.33, y: 1.62, on: 'w' }), K('EQBOX', 9.70, 63.18, -HP, .40, .12, .50, { id: 'eqbox', y: 1.45, on: 'w', nw: 'part' }), K(gd('WFAN'), 9.70, 63.12, -HP, .41, .27, .60, { id: 'fan', y0: -.47, y: 2.25, on: 'w' }), K(rm('AC'), 9.70, 64.85, -HP, .90, .22, .30, { id: 'ac', y: 2.28, on: 'w', y0: 0 }),
  K(gd('VSTR'), 5.57, 66.02, HP, .36, .12, .10, { id: 'vstr', y: 1.0, on: 'sill' }), K('VLOG', 5.57, 65.52, HP, .30, .13, .03, { id: 'vlog', y: 1.0, on: 'sill', nw: 'paper' }),
  // 탕비 · 세면
  K(gd('SINK'), 10.31, 62.77, 0, .90, .50, 1.02, { id: 'sink', nw: 'model' }), K(gd('MFB'), 11.12, 62.80, 0, .55, .51, .80, { id: 'fridge' }), K(gd('KETL'), 11.12, 62.78, 0, .46, .30, .29, { id: 'kettle', y: .80, on: 'fridge' }), K(gd('WSHF'), 11.42, 63.10, -HP, .62, .29, .41, { id: 'wshf', y0: -.13, y: 1.70, on: 'w' }),
  K('PANEL', 9.82, 62.98, HP, .40, .12, .50, { id: 'panel', y: 1.60, on: 'w', nw: 'part' }), K(gd('RULF'), 10.17, 64.50, Math.PI, .62, .02, .50, { id: 'rule', y0: -.22, y: 1.65, on: 'w' }),
  // 열쇠보관실
  K(rm('RACK'), 12.89, 62.735, 0, .98, .44, 2.00, { id: 'shelf', v: [1, 1, .72] }), K(gd('GEARA'), 12.89, 62.735, 0, .87, .33, .24, { id: 'mega', y: 1.21, on: 'shelf' }), K(gd('GEARB'), 12.89, 62.735, 0, .75, .20, .42, { id: 'gearB', y: .74, on: 'shelf' }), K(gd('GEARC'), 12.89, 62.735, 0, .77, .25, .20, { id: 'gearC', y: 1.68, on: 'shelf' }),
  K('KEYCAB', 13.90, 63.50, -HP, .80, .16, .62, { id: 'keycab', y: 1.45, on: 'w', nw: 'model' }), K(gd('KPNL'), 12.80, 64.50, Math.PI, .96, .03, .62, { id: 'kpnl', y: 1.55, on: 'w' }),
  K(gd('KTBL'), 12.80, 64.22, Math.PI, .90, .52, .72, { id: 'ktable', nw: 'model' }), K(gd('LOST'), 12.72, 64.20, Math.PI + .08, .60, .50, .33, { id: 'lost', y: .72, on: 'ktable' }),
  // 숙직실
  K(gd('GLKO'), 10.10, 64.875, 0, .53, .48, 1.80, { id: 'locker' }), K(gd('GLKD'), 9.837, 65.105, 0, .53, .05, 1.73, { id: 'lockerDoor', y: .065, on: 'locker', o0: 1 }), K(gd('UNIF'), 10.90, 64.62, 0, .90, .14, .84, { id: 'unif', y: 1.74, on: 'w', y0: -.80 }), K(gd('SLPR'), 10.76, 65.72, HP, .24, .29, .07, { id: 'slpr', soft: 1 }),
  K(gd('TVST'), 11.68, 64.85, 0, .50, .42, 1.27, { id: 'tv', y: D.ONDOL }), K(gd('FRMP'), 12.68, 64.62, 0, 1.36, .02, .80, { id: 'patrol', y: 1.65, on: 'w', v: [.8, .8, 1] }), K(st('CABS'), 13.65, 65.05, -HP, .81, .48, 1.90, { id: 'cab', y: D.ONDOL }),
  K(gd('BEDD'), 12.88, 66.22, 0, 1.90, .88, .32, { id: 'bed', y: D.ONDOL, nw: 'model', soft: 1 }), K(gd('LOWT'), 11.27, 66.42, 0, .60, .42, .28, { id: 'lowt', y: D.ONDOL, nw: 'model' }), K(gd('OUTL'), 13.90, 65.75, -HP, .18, .04, .36, { id: 'outl', y0: -.30, y: .60, on: 'w' }),
  // 바깥
  K(gd('GLOB'), 7.62, 66.90, 0, .20, .30, .34, { id: 'lampS', y0: -.24, y: 2.44, on: 'ext', wallx: 1 }), K(gd('WLMP'), 5.30, 62.62, -HP, .15, .17, .15, { id: 'lampW', y0: -.07, y: 2.40, on: 'ext', wallx: 1 }),
  K(gd('MAIL'), 10.05, 66.90, 0, 1.05, .18, .40, { id: 'mail', y: 1.15, on: 'ext', nw: 'model', wallx: 1 }), K('NAMEPL', 5.30, 66.58, -HP, .16, .03, .60, { id: 'name', y: 1.65, on: 'ext', nw: 'part', wallx: 1 }), K('NOTICE', 8.60, 62.30, Math.PI, 1.20, .08, .80, { id: 'notice', y: 1.55, on: 'ext', nw: 'part', wallx: 1 }),
  K(gd('GRIL'), 12.55, 66.90, 0, 1.50, .05, 1.10, { id: 'grilS', y: 1.575, on: 'ext', wallx: 1 }), K(gd('GRIL'), 12.00, 62.30, Math.PI, .75, .05, .60, { id: 'grilN', y: 1.825, on: 'ext', v: [.5, .55, 1], wallx: 1 }),
  K('exterior_aircon_unit', 12.55, 67.12, 0, 1.62, .33, .84, { id: 'acout', ext: 1, s: .9 }), K(gd('BARR'), 6.55, 67.17, 0, 1.08, .44, .95, { id: 'barr', ext: 1 }), K(gd('CONE'), 5.60, 67.16, .2, .36, .36, .84, { id: 'cone1', ext: 1 }), K(gd('CONE'), 5.02, 62.22, .5, .36, .36, .84, { id: 'cone2', ext: 1 }),
  K(gd('BROM'), 11.20, 62.30, Math.PI, .77, .28, 1.39, { id: 'brom', ext: 1, back: 1 }), K(gd('BICY'), 14.42, 63.50, -HP, 1.70, .50, 1.05, { id: 'bicycle', y: -.018, ext: 1, nw: 'model' }), K('METER', 14.10, 65.60, HP, .30, .16, .42, { id: 'meter', y: 1.50, on: 'ext', nw: 'part', wallx: 1 }),
]);
export const kitOf = id => KIT.find(k => k.id === id);
// 물건이 차지하는 바닥 네모 (벽걸이 · back 은 등이 z 0 에 있다)
export function footprint(k) { const wall = k.on === 'w' || k.wallx || k.back || k.on === 'ext', s = Math.sin(k.ry), c = Math.cos(k.ry), hx = (Math.abs(c) * k.w + Math.abs(s) * k.d) / 2, hz = (Math.abs(s) * k.w + Math.abs(c) * k.d) / 2, off = wall ? k.d / 2 : 0, u = k.o0 ? k.w / 2 : 0, x = k.x + s * off + c * u, z = k.z + c * off - s * u; return { x1: x - hx, x2: x + hx, z1: z - hz, z2: z + hz }; }
// 높이 범위 [아래, 위]: 벽에 다는 것은 원점이 가운데(또는 y0 만큼 아래)
export const yspan = k => { const a = +(k.y + (k.y0 ?? (k.on === 'w' || k.on === 'ext' ? -k.h / 2 : 0))).toFixed(3); return [a, +(a + k.h).toFixed(3)]; };
// ── 불빛 자리 · 전기 · 소방 ──
export const LAMPS = F([
  { id: 'L1', kind: 'tube', x: 7.00, z: 64.60, y: 2.69, ry: HP, room: 'office', sw: 'SW1' }, { id: 'L2', kind: 'tube', x: 8.70, z: 64.40, y: 2.69, ry: 0, room: 'office', sw: 'SW1' }, { id: 'L3', kind: 'tube', x: 10.60, z: 63.55, y: 2.69, ry: 0, room: 'nook', sw: 'SW2' },
  { id: 'L4', kind: 'tube', x: 12.70, z: 63.45, y: 2.69, ry: 0, room: 'keys', sw: 'SW2' }, { id: 'L5', kind: 'ring', x: 12.35, z: 65.65, y: 2.69, ry: 0, room: 'duty', sw: 'SW3' }, { id: 'X1', kind: 'wall', x: 7.62, z: 67.09, y: 2.31, room: 'ext', sw: 'SW1' }, { id: 'X2', kind: 'wall', x: 5.18, z: 62.62, y: 2.40, room: 'ext', sw: 'SW1' },
]);
export const LIGHT_SLOTS = F([{ id: 'office', x: 7.80, y: 2.45, z: 64.50, r: 7 }, { id: 'back', x: 11.60, y: 2.45, z: 64.10, r: 5 }]);   // 진짜 광원은 둘만 (나머지는 구운 빛 · 발광 재질)
export const POWER = F({ panel: { x: 9.82, z: 62.98, y: 1.60 }, circuits: [{ id: 'ext:guard', a: 20, feeds: ['L1', 'L2', 'L3', 'L4', 'L5', 'X1', 'X2', 'outlets', 'heat', 'fan', 'tv', 'kettle', 'fridge', 'lamp'] }, { id: 'ext:cctv', a: 15, feeds: ['mwall', 'vcrs', 'rack', 'lcd', 'console'] }, { id: 'ac', a: 20, feeds: ['ac', 'acout'] }],
  switches: [{ id: 'SW1', x: 8.985, z: 66.70, y: 1.20 }, { id: 'SW2', x: 9.70, z: 64.50, y: 1.20 }, { id: 'SW3', x: 9.70, z: 65.19, y: 1.20 }],
  outlets: [{ x: 5.50, z: 63.60, y: .30 }, { x: 6.90, z: 66.70, y: .30 }, { x: 7.62, z: 62.50, y: .30 }, { x: 11.42, z: 62.70, y: .95 }, { x: 13.90, z: 65.75, y: .60 }, { x: 13.90, z: 63.00, y: .30 }] });
export const FIRE = F({ receiver: { x: 9.35, y: 1.45, z: 66.70, ry: Math.PI }, ext: [{ x: 9.48, z: 66.36 }], heat: ROOMS.filter(r => r.id !== 'pit').map(r => F({ x: r.id === 'office' ? 7.85 : r.cx, z: r.id === 'office' ? 65.30 : r.cz + .35, y: 2.72, room: r.id })), exit: { x: 8.425, y: 2.60, z: 66.70, ry: Math.PI }, emerg: { x: 9.70, y: 2.40, z: 65.70, ry: -HP } });
// ── 자리 ──
export const SEAT = F({ x: 7.05, y: .5005, z: 64.60, yaw: HP, eye: 1.18 }), CCTV_CAM = F({ x: 9.52, y: 2.55, z: 66.50, target: [7.05, 1.1, 64.60], label: '경비실 · 관제 데스크' });
export const SEATS = F([{ id: 'guard', ...SEAT, reserved: 'guard' }, { id: 'console', x: 8.35, y: .5005, z: 63.72, yaw: 0 }]);
export const STAND = F({ x: 7.00, z: 65.70 });   // 경비가 일어서서 서는 자리
// 경비 · 민원인 동선: 창구 책상 → 문 → 정문 안쪽 → 정문
export const ROUTES = F({ guard: [[7.40, 65.30], [8.30, 65.95], [8.425, 66.60], [8.30, 67.90], [6.20, 68.05], [4.05, 68.10], [2.00, 69.10], [0, 69.10]], player: [[0, 72.0], [0, 69.1], [3.20, 68.30], [6.20, 68.05], [8.30, 67.90], [8.425, 66.60], [8.10, 65.60]], window: [[0, 69.1], [3.20, 66.6], [3.40, 64.7], [4.78, 64.60]] });
// 창가 자리에서 내다보여야 하는 곳 [이름, x, y, z, 지나가는 창]
export const VIEWS = F([['정문 가운데', 0, 1.4, 70, 'wService'], ['정문 서쪽 짝', -3, 1.4, 70, 'wService'], ['진입 광장', 0, 1.0, 64, 'wService'], ['중앙 산책로', 0, 1.2, 58, 'wService'], ['운동장', 0, 1.4, 40, 'wYard']]);
// ── 상호작용 자리: 옛 id 그대로, 새 자리만 [x, z, y, r]. o = 옛 자리 · f = 적힌 파일 ──
const A = (x, z, y, r, f, o) => F({ x, z, y, r, f, o });
export const ANCHORS = F({
  // robj (guardRoom.js · game.js)
  guarddoor: A(8.425, 66.80, 1.05, 1.5, 'guardRoom', [6.975, 68.01]), guardlog: A(6.44, 64.76, .81, 2.1, 'guardRoom', [5.60, 67.14]), guard_recorder: A(6.46, 65.18, .84, 2.1, 'guardRoom', [6.45, 67.08]), guardcctv: A(6.08, 64.24, 1.06, 1.8, 'guardRoom', [5.74, 66.848]), guardlight: A(8.985, 66.66, 1.20, 1.3, 'guardRoom', [6.39, 67.70]),
  // ganx (guardAnnex.js)
  live: A(8.70, 62.90, 1.60, 1.7, 'guardAnnex', [6.45, 63.40]), archive: A(8.10, 63.05, .92, 1.5, 'guardAnnex', [5.45, 63.45]), ledger: A(9.22, 63.30, .84, 1.4, 'guardAnnex', [7.35, 63.45]), cabinet: A(13.72, 63.50, 1.45, 1.4, 'guardAnnex', [11.15, 62.80]), lost: A(12.72, 64.14, .88, 1.5, 'guardAnnex', [9.50, 62.75]),
  roster: A(5.62, 66.475, 1.50, 1.6, 'guardAnnex', [7.85, 66.30]), calendar: A(5.62, 62.67, 1.50, 1.6, 'guardAnnex', [6.00, 65.25]), glocker: A(10.10, 65.16, 1.00, 1.4, 'guardAnnex', [5.24, 65.75]), kettle: A(11.12, 62.96, .98, 1.3, 'guardAnnex', [7.76, 67.02]), contacts: A(7.585, 62.62, 1.45, 1.5, 'guardAnnex', [6.62, 65.25]),
  // game.js · fiveZonesPatch.js · campusRelayout.js
  gradio: A(8.93, 63.24, .79, 1.5, 'game', [6.55, 64.45]), glog: A(6.52, 64.36, .79, 1.5, 'game', [6.20, 66.78]), ts_guard: A(6.06, 64.84, .79, 1.4, 'game', [5.68, 66.72]), mtape_2: A(6.55, 64.00, .81, 1.6, 'campusRelayout', [6.75, 67.05]), mailbox: A(10.05, 67.14, 1.15, 1.6, 'campusRelayout', [8.55, 68.25]),
  guard_cctv: A(8.62, 63.28, .95, 1.6, 'fiveZonesPatch', [5.74, 66.85]), guard_gate_switch: A(7.53, 66.56, 1.35, 1.5, 'fiveZonesPatch', [7.75, 65.35]), eqKeyBox: A(9.56, 63.20, 1.45, 1.2, 'game', [5.60, 67.25]), look: A(5.62, 65.52, 1.05, 1.5, 'game', [5.60, 67.65]),
  // guardLife.js SPOTS (+ cab · fire)
  rack: A(9.02, 64.84, 1.15, 1.3, 'guardLife', [5.66, 62.86]), lamp: A(5.92, 65.22, 1.00, 1.5, 'guardLife', [6.26, 67.36]), heat: A(6.65, 66.40, .30, 1.3, 'guardLife', [7.76, 66.34]), fan: A(9.48, 63.12, 2.15, 1.8, 'guardLife', [5.75, 67.30]), fridge: A(11.12, 63.10, .45, 1.4, 'guardLife', [7.50, 67.02]), radio: A(5.84, 64.88, .95, 1.6, 'guardLife', [5.32, 67.22]),
  intp: A(7.80, 66.56, 1.40, 1.1, 'guardLife', [7.53, 67.58]), win: A(5.64, 64.72, 1.50, 1.7, 'guardLife', [5.12, 66.08]), cot: A(12.60, 65.98, .45, 1.4, 'guardLife', [8.74, 63.30]), unif: A(10.95, 64.80, 1.45, 1.2, 'guardLife', [7.70, 62.20]), keys: A(12.80, 64.38, 1.55, 1.3, 'guardLife', [11.0, 61.45]), mega: A(12.89, 63.00, 1.30, 1.3, 'guardLife', [8.55, 64.30]), chg: A(9.38, 63.02, .98, 1.4, 'guardLife', [6.86, 64.28]),
  tv: A(11.68, 65.12, .95, 1.3, 'guardLife', [6.55, 65.50]), ptck: A(9.55, 66.33, 1.42, 1.2, 'guardLife', [7.92, 65.80]), alrm: A(5.72, 66.58, 1.42, 1.3, 'guardLife', [6.13, 67.60]), vstr: A(5.66, 66.02, 1.06, 1.5, 'guardLife', [5.16, 66.58]), rule: A(10.17, 64.44, 1.70, 1.5, 'guardLife', [7.96, 66.36]), cab: A(13.35, 65.05, 1.10, 1.4, 'guardLife', [5.62, 60.18]), fire: A(9.35, 66.50, 1.45, 1.2, 'guardLife', [7.30, 59.98]),
});
export const ART = F([{ id: 'patrol', x: 12.68, y: 1.65, z: 64.62, ry: 0, w: 1.36, h: .80 }, { id: 'rule', x: 10.17, y: 1.65, z: 64.50, ry: Math.PI, w: .62, h: .50 }, { id: 'notice', x: 8.60, y: 1.55, z: 62.22, ry: Math.PI, w: 1.20, h: .80 }]);   // 액자 · 게시판 (겹침 감사 artFrames)
// ── 충돌 상자 [x1, x2, z1, z2, 옵션] — h 없음 = 벽, deck = 올라서는 바닥 ──
export function colliders() {
  const out = [], C = (x1, x2, z1, z2, o = {}) => { if (x2 - x1 > .004 && z2 - z1 > .004) out.push([x1, x2, z1, z2, o]); };
  for (const w of WALLS) { const h = w.t / 2, P = (p, q) => w.ax === 'x' ? C(p, q, w.at - h, w.at + h, { wall: w.id }) : C(w.at - h, w.at + h, p, q, { wall: w.id }); let a = w.a; for (const o of w.op.filter(q => q.y0 === 0)) { P(a, o.a); a = o.b; } P(a, w.b); }
  const d = ROOMS.find(r => r.id === 'duty'); C(d.x1, d.x2, d.z1, d.z2, { h: D.ONDOL, deck: 1 });
  const c = COUNTER.out; C(c.x1, c.x2, c.z1, c.z2, { h: c.y });
  for (const s of STAY) C(s.x1, s.x2, s.z1, s.z2, { h: 2.05, leaf: s.id });
  for (const k of KIT) { if (k.on || k.soft) continue; const f = footprint(k); C(f.x1, f.x2, f.z1, f.z2, { h: +(k.y + k.h).toFixed(2), id: k.id }); }
  { const f = footprint(kitOf('mail')); C(f.x1, f.x2, f.z1, f.z2, { h: 1.35, id: 'mail' }); }
  return out;
}
// 사람(반지름 r)이 설 수 있는 자리인가 — 온돌(deck)은 올라설 수 있다
export const walkable = (x, z, r = .22, cols = colliders()) => cols.every(([x1, x2, z1, z2, o]) => o.deck || x + r <= x1 || x - r >= x2 || z + r <= z1 || z - r >= z2);
// 불러온 자리 바로 세우기: 벽 · 가구 속이면 가장 가까운 빈 바닥(건물 안이었으면 안쪽)에, 온돌 위면 그 높이에 → { x, z, y } | null(손댈 것 없음)
export function guardRest(x, z, r = .3) {
  if (!inGuard(x, z, .8)) return null;
  const cols = colliders(), inn = inGuard(x, z), duty = ROOMS.find(q => q.id === 'duty'), fy = (a, b) => a > duty.x1 && a < duty.x2 && b > duty.z1 && b < duty.z2 ? D.ONDOL : 0;
  const ok = (a, b, m) => walkable(a, b, m, cols) && !(inn && !roomAt(a, b)) && !(!inn && inGuard(a, b));
  if (ok(x, z, .2)) return fy(x, z) ? { x, z, y: fy(x, z) } : null;
  for (let d = .1; d < 3; d += .1) for (let k = 0; k < 24; k++) { const a = x + Math.sin(k * Math.PI / 12) * d, b = z + Math.cos(k * Math.PI / 12) * d; if (ok(a, b, r)) return { x: +a.toFixed(3), z: +b.toFixed(3), y: fy(a, b) }; }
  return { x: STAND.x, z: STAND.z, y: 0 };
}
// 바깥에서 이미 자리 잡은 것 (짓는 곳이 비켜야 한다): [이름, x1, x2, z1, z2, 높이]
export const AROUND = F([['정문 동쪽 담', 4.5, 60, 69.75, 70.25, 2.8], ['정문 동쪽 기둥', 3.7, 5.3, 69.2, 70.8, 3.65], ['정문 짝 (동)', 3.8, 4.2, 70, 74, 2.4], ['진입 광장', -5, 4.4, 57, 69.6, 0], ['산책로', 4.4, 30, 57, 59.1, 0], ['가로등', 4.18, 4.42, 62.43, 62.67, 5], ['정문 CCTV 기둥', 4.33, 4.47, 67.63, 67.77, 3.3], ['향나무', 11.3, 12.3, 67.8, 68.8, 1.6], ['주차장', 15.2, 47, 57, 69.4, 0], ['담 밑 화단', 12.6, 18, 68.8, 69.75, .6]]);
export const META = F({ version: 1, area: +(SITE.W * SITE.D).toFixed(1), height: TOP, rooms: ROOMS.length });
