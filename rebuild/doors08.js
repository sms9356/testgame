// v571 교실문 · 복도창 (2008-10) — 본관 · 별관 복도 남쪽 벽의 문 자리 · 창 자리를 한곳에서 정하고, 문틀 · 고정 문짝 · 창 · 유리 · 충돌을 놓는다
//   설계: keep/v571/SPEC.md 2 · 3장. 좌표는 건물 안쪽 좌표(m), u = x − 칸 서쪽 경계. 남쪽 복도벽 중심 z = 0, 복도 쪽이 −z
//   한 칸(9m)에 미서기 문 두 자리: 구멍 1.9m 에 두 짝. 여닫는 것은 바깥쪽 1.0m 한 짝(doors[] 기록 그대로), 안쪽 .94m 짝은 붙박이(doors[] 에 넣지 않고 충돌 상자만)
//   모델(assets/models/fac/SM_FAC_*)이 크기 표에 있으면 모델로, 없거나 저사양 · ?noroom3d · 내려받기 실패면 같은 비례의 상자로 짓는다. 구멍 · 충돌 · 문 기록은 언제나 같다
//   이 문들에는 잠금 기능이 없다. 문틀의 걸쇠는 모양일 뿐이다 (나중에 잠금을 넣는다면 doors[] 기록에 필드를 더하고 rebuildGame.js toggleDoor 에서 읽을 것)
//   비교: ?nocorr8 = 옛 복도 전부
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { MODEL_BOUNDS } from '../modelBounds.js?v=576';

export function corr8On(opt = {}) { return opt.corr8 ?? !(typeof location !== 'undefined' && /[?&]nocorr8\b/.test(location.search || '')); }

// ── 치수 (m) ──
const DOOR_Y = 2.53, FRAME_Y = 2.58, RAIL = [2.10, 2.15], TOP_G = [2.15, 2.50];          // 벽 구멍 윗선 · 문틀 윗선 · 가로대 · 고창 유리
const LEAF_Y = [.022, 2.08], T2 = .019, FIX_W = .94, Z_MOVE = -.024, Z_FIX = .024;        // 문짝 아래 · 윗면, 두께 절반, 고정 짝 너비, 두 짝의 z (사이 틈 10mm)
const D_FRONT = { a: .70, b: 2.60, ma: .70, mb: 1.70 }, D_REAR = { a: 6.40, b: 8.30, ma: 7.30, mb: 8.30 };   // 구멍 a~b · 여닫는 짝(=통로) ma~mb
const WIN = [2.70, 6.30], NO_WIN = new Set(['study', 'library', 'history', 'bcast']);      // 복도 쪽 벽에 칠판 · 서가 · 액자를 거는 방은 창 없이 벽으로
const FROST = /^(toilet|nurse|principal|teacher)/;                                          // 문 유리를 젖빛으로 하는 방
const PANE = {   // 문짝 유리 구멍 (문짝 기준 가운데 x · 너비 · 아래 y · 위 y). 여닫이는 경첩에서 잰 x. 모델의 구멍과 같은 값이어야 한다
  m: [0, .81, 1.342, 1.692], a: [-.26, .19, 1.35, 1.80], bc: [0, .15, 1.35, 1.75], t: [.488, .25, 1.45, 1.75], f: [.606, .15, 1.25, 1.75] };
const GLB = { m: 'fac/SM_FAC_MSDL', a: 'fac/SM_FAC_ASDL', bc: 'fac/SM_FAC_SSDL', t: 'fac/SM_FAC_TLTD', f: 'fac/SM_FAC_FDLF' };
const have = name => !!MODEL_BOUNDS[name];

// 칸마다 벽 구멍 (건물 안쪽 x). sk = 문틀이 구멍 밖으로 나온 너비 (걸레받이를 여기서 끊는다). type: 방 종류 · r: 칸 · first: 방송실 두 칸 가운데 첫 칸인가
//   방송실은 옛 구멍 그대로 (문 하나 · 1.0m · 벽 바깥 레일)
export function holes(type, r, first = true) {
  if (type === 'bcast') return { doors: first ? [{ a: r.x1 + .7, b: r.x1 + 1.7, y1: 0, y2: 2.1, sk: .05, thin: 1, k: 0, ma: r.x1 + .7, mb: r.x1 + 1.7 }] : [], wins: [] };
  const X = v => r.x1 + v, doors = [D_FRONT, D_REAR].map((d, k) => ({ a: X(d.a), b: X(d.b), y1: 0, y2: DOOR_Y, sk: .05, k, ma: X(d.ma), mb: X(d.mb) }));
  let wins = [];
  if (/^toilet/.test(type)) wins = [[2.70, 4.33], [4.67, 6.30]].map(([a, b]) => ({ a: X(a), b: X(b), y1: 2.10, y2: DOOR_Y, kind: 'toilet' }));   // 두 화장실 칸막이 자리는 벽으로 남긴다
  else if (!NO_WIN.has(type)) wins = [{ a: X(WIN[0]), b: X(WIN[1]), y1: type === 'class' ? 1.30 : 1.62, y2: DOOR_Y, kind: type === 'class' ? 'class' : 'high' }];
  return { doors, wins };
}
export const isFrost = type => FROST.test(type);

// corridor08.js 가 재질을 아직 안 만들었어도 문 · 창이 서도록 단색으로 채운다
export function ensureMats({ M, mat }) {
  const S = (k, color, roughness, metalness = 0) => { if (!mat[k]) mat[k] = M(k, () => new THREE.MeshStandardMaterial({ color, roughness, metalness })); };
  S('timberM', 0x845739, .55); S('filmA', 0xbf9e6f, .5); S('pvcA', 0xe2e0d4, .45); S('steelP', 0x919991, .5);   // steelP: 구운 철문과 같은 회녹색 도장 (steelG 의 무늬 그림은 녹슨 갈색이다)
}

// ── 상자 모양: [재질 키, x1, x2, y1, y2, z1, z2] ──
// 문틀: 문설주 둘 · 윗틀 · 가로대 · 고창 살 · 문턱 · 레일 두 줄
function doorFrame(key, a, b, y0) { const A = a + .012, B = b - .012, c = (a + b) / 2, q = (k, x1, x2, y1, y2, z1, z2) => [k, x1, x2, y0 + y1, y0 + y2, z1, z2];
  return [q(key, a - .05, A, 0, FRAME_Y, -.12, .12), q(key, B, b + .05, 0, FRAME_Y, -.12, .12), q(key, A, B, 2.50, FRAME_Y, -.12, .12), q(key, A, B, ...RAIL, -.12, .12),
    q(key, A, B, 2.07, RAIL[0], -.12, -.046), q(key, A, B, 2.07, RAIL[0], .046, .12), q(key, c - .02, c + .02, ...TOP_G, -.04, .04),
    q(key, A, B, 0, .02, -.1, .1), ...[Z_MOVE, Z_FIX].map(z => q('alu', A, B, .02, .0215, z - .004, z + .004))]; }
// 창틀: 바깥틀 · 가로대 · 세로 살. class · high = 미서기 4짝(왼쪽부터 z −.02 · +.02 번갈아, 가운데 기둥 45) + 위 고창 4칸, toilet = 고창만. 모델(MWNC · MWNH · AWNH)과 같은 짜임
const sashes = w => { const c = (w.a + w.b) / 2, W = .91125; return [[w.a, w.a + W, -.02], [c - .0225 - W, c - .0225, .02], [c + .0225, c + .0225 + W, -.02], [w.b - W, w.b, .02]]; }, sashY = w => w.kind === 'class' ? 1.34 : 1.62;
function winFrame(key, w, y0, lite) { const A = w.a - .05, B = w.b + .05, i = w.a + .012, j = w.b - .012, c = (w.a + w.b) / 2, yb = w.y1 - .05, L = [];
  const q = (x1, x2, y1, y2, z1, z2) => L.push([key, x1, x2, y0 + y1, y0 + y2, z1, z2]);
  q(A, i, yb, FRAME_Y, -.12, .12); q(j, B, yb, FRAME_Y, -.12, .12); q(i, j, 2.50, FRAME_Y, -.12, .12);
  if (w.kind === 'toilet') { q(i, j, yb, RAIL[1], -.12, .12); q(c - .02, c + .02, ...TOP_G, -.04, .04); return L; }
  const ys = sashY(w); q(i, j, yb, w.y1, -.12, .12); if (ys > w.y1) q(i, j, w.y1, ys, -.062, .062); q(i, j, ...RAIL, -.12, .12); q(c - .0225, c + .0225, ys, RAIL[0], -.1, .1);
  for (let k = 1; k < 4; k++) { const x = w.a + k * (w.b - w.a) / 4; q(x - .02, x + .02, ...TOP_G, -.04, .04); }
  for (const [x1, x2, z] of sashes(w)) { const z1 = z - .014, z2 = z + .014; q(x1, x1 + .045, ys, RAIL[0], z1, z2); q(x2 - .045, x2, ys, RAIL[0], z1, z2); if (!lite) { q(x1 + .045, x2 - .045, ys, ys + .055, z1, z2); q(x1 + .045, x2 - .045, RAIL[0] - .045, RAIL[0], z1, z2); } }
  return L; }
function winGlass(key, w, y0) { const L = [[key, w.a + .009, w.b - .009, y0 + TOP_G[0] - .003, y0 + TOP_G[1] + .003, -.003, .003]];   // 유리 끝은 틀 속으로 3mm (끝면이 겹쳐 깜박이지 않게)
  if (w.kind !== 'toilet') for (const [x1, x2, z] of sashes(w)) L.push([key, x1 + .03, x2 - .03, y0 + sashY(w) + .035, y0 + RAIL[0] - .025, z - .003, z + .003]);
  return L; }

// ── 문짝 (문짝 기준 좌표). 미서기: 폭 가운데가 0 · 손잡이는 −x 끝 / 여닫이: 경첩이 0, +x 로 뻗고 손잡이는 +x 끝 ──
const LEAF = {};
function leafParts(look) {
  if (LEAF[look]) return LEAF[look];
  const [gx, gw, g1, g2] = PANE[look], ga = gx - gw / 2, gb = gx + gw / 2, body = [], hand = [];
  const B = (x1, x2, y1, y2, t = T2) => { if (x2 - x1 > 1e-4 && y2 - y1 > 1e-4) body.push([x1, x2, y1, y2, -t, t]); }, H = (x1, x2, y1, y2, z) => { hand.push([x1, x2, y1, y2, -z, z]); };
  const [y1, y2] = LEAF_Y;
  if (look === 'm') {   // 5판 나무문: 세로대 95 · 띠 · 얇은 판 넷 + 유리 한 칸
    B(-.5, -.405, y1, y2); B(.405, .5, y1, y2); for (const [p, q] of [[.022, .202], [.512, .582], [.892, .962], [1.272, 1.342], [1.692, 1.762], [1.990, 2.080]]) B(-.405, .405, p, q);
    for (const [p, q] of [[.202, .512], [.582, .892], [.962, 1.272], [1.762, 1.990]]) B(-.405, .405, p, q, .007);
  } else {
    const t = look === 'bc' ? .02 : look === 't' ? .02 : look === 'f' ? .025 : T2, w1 = look === 't' || look === 'f' ? 0 : -.5, w2 = look === 't' ? .976 : look === 'f' ? 1.212 : .5, b1 = look === 't' || look === 'f' ? .015 : y1, b2 = look === 't' ? 2.084 : look === 'f' ? 2.196 : y2;
    B(w1, ga, b1, b2, t); B(gb, w2, b1, b2, t); B(ga, gb, b1, g1, t); B(ga, gb, g2, b2, t);   // 민무늬 판에 유리 구멍 하나
  }
  if (look === 'm') H(-.4675, -.4375, .935, 1.065, T2 + .004); else if (look === 'a') H(-.425, -.395, .935, 1.065, T2 + .004);
  else if (look === 'bc') { H(-.43, -.41, .80, 1.25, .062); }
  else if (look === 't') { H(.895, .945, .975, 1.025, .06); H(.86, .95, 1.10, 1.32, .0215); }
  else { H(1.06, 1.16, .99, 1.012, .06); H(1.10, 1.16, .92, 1.08, .0265); }
  const geo = list => { const gs = list.map(([a, b, c, d, e, f]) => { const g = new THREE.BoxGeometry(b - a, d - c, f - e), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; g.translate((a + b) / 2, (c + d) / 2, (e + f) / 2);
      for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, (ax > .5 ? p.getZ(i) : p.getX(i)) / 1.2, (ay > .5 ? p.getZ(i) : p.getY(i)) / 1.2); } return g; }), m = mergeGeometries(gs, false); gs.forEach(g => g.dispose()); return m; };
  return (LEAF[look] = { body: geo(body), hand: geo(hand), glass: geo([[ga - .003, gb + .003, g1 - .003, g2 + .003, -.003, .003]]), bodyBoxes: body, handBoxes: hand });
}
// 여닫는 짝을 doors[] 기록의 자리에 맞추는 회전 · 밀기 (d.group 기준)
//   미서기: 앞문(dir 1)은 그대로, 뒷문(dir −1)은 180° → 손잡이가 늘 닫히는 문설주 쪽 / 여닫이: +x 로 뻗은 짝을 ox · oz 쪽으로 돌린다
function leafPlace(d) {
  if (d.kind === 'slide') return { ry: d.dir < 0 ? Math.PI : 0, x: d.ox || 0, z: d.oz || 0 };
  const o = d.axisZ ? d.oz : d.ox, s = Math.sign(o) || 1, gap = Math.abs(o) - (d.w - .008) / 2;   // gap: 경첩에서 문짝 모서리까지 (여닫이 문짝은 문틀과 옆 4mm 띄운다)
  return d.axisZ ? { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, x: 0, z: s * gap } : { ry: s > 0 ? 0 : Math.PI, x: s * gap, z: 0 };
}
const bodyKey = look => look === 'm' ? 'timberM' : look === 'a' ? 'filmA' : look === 't' ? 'timberM' : 'steelP';

// 상자 문짝: [몸, 유리, 손잡이]. 몸은 d.leafBody 로 기억해 두었다가 모델이 오면 모양 · 재질만 바꾼다 (메시를 갈지 않으므로 층별 가리기 · 묶음 목록이 그대로다)
export function leafBoxes(d, { mat }) {
  const P = leafParts(d.look), q = leafPlace(d), put = (geo, m) => { const o = new THREE.Mesh(geo, m); o.position.set(q.x, 0, q.z); o.rotation.y = q.ry; o.receiveShadow = true; return o; };
  const body = put(P.body, mat[bodyKey(d.look)] || mat[d.mat]), glass = put(P.glass, d.frostG ? mat.frost : mat.glass), pull = put(P.hand, mat.alu); body.name = 'RBL_leaf'; glass.name = 'RB_leafG'; pull.name = 'RBL_pull';
  Object.defineProperty(d, 'leafBody', { value: { body, pull }, enumerable: false, configurable: true });   // 열거되지 않게: 저장 · 참조 모으기에 끼지 않는다
  return [body, glass, pull];
}

// ── 한 칸 놓기 ──
const fbOf = root => (root.userData.corr8Fb ||= new Map());
// 모델이 있으면 모델 + 실패 때 지을 상자 기록, 없으면 상자
function part(C, name, place, boxes) {
  if (C.RM3 && have(name)) { C.mdl(name, ...place); const m = fbOf(C.root); (m.get(name) || m.set(name, []).get(name)).push(...boxes); }
  else for (const [k, ...b] of boxes) C.box(k, ...b);
}
export function dressBay(C, { r, f, y0, type }) {
  C.root.userData.corr8Rm3 = C.RM3;
  const H = holes(type, r), J = C.MAINB ? 'timberM' : 'pvcA', look = C.MAINB ? 'm' : 'a', gk = isFrost(type) ? 'frost' : 'glass', P = leafParts(look), zw = -C.S.wall / 2;
  for (const o of H.doors) { const cx = (o.a + o.b) / 2;
    part(C, C.MAINB ? 'fac/SM_FAC_MFRM' : 'fac/SM_FAC_AFRM', [cx, y0, 0, 0], doorFrame(J, o.a, o.b, y0));
    for (const [a, b] of [[o.a + .012, cx - .02], [cx + .02, o.b - .012]]) C.box(gk, a - .003, b + .003, y0 + TOP_G[0] - .003, y0 + TOP_G[1] + .003, -.003, .003);   // 고창 유리 두 칸
    // 고정 짝: 앞문은 구멍 동쪽 끝 · 180°, 뒷문은 서쪽 끝 · 그대로 → 손잡이가 문설주 쪽
    const s = o.k ? 1 : -1, fx = o.k ? o.a + FIX_W / 2 : o.b - FIX_W / 2, k = FIX_W, mv = (key, L) => L.map(([x1, x2, y1, y2, z1, z2]) => [key, fx + k * Math.min(s * x1, s * x2), fx + k * Math.max(s * x1, s * x2), y0 + y1, y0 + y2, Z_FIX + z1, Z_FIX + z2]);
    part(C, GLB[look], [fx, y0, Z_FIX, o.k ? 0 : Math.PI, { v: [k, 1, 1] }], [...mv(bodyKey(look), P.bodyBoxes), ...mv('alu', P.handBoxes)]);
    const [gx, gw, g1, g2] = PANE[look]; for (const [key, ...b] of mv(gk, [[gx - gw / 2 - .003, gx + gw / 2 + .003, g1 - .003, g2 + .003, -.003, .003]])) C.box(key, ...b);
    const c1 = o.k ? o.a : o.mb, c2 = o.k ? o.ma : o.b; C.col.push({ x1: c1, x2: c2, z1: zw, z2: -zw, y1: y0, y2: y0 + 2.1, noSurf: true });   // 붙박이 짝은 언제나 막는다
    C.artAvoid.push({ x: r.x1 + (o.k ? 6.85 : 2.15), z: zw, y: y0 + 1.5, r: .5 }); }
  for (const w of H.wins) { const n = type.includes('+') && w.kind === 'high', name = w.kind === 'class' ? 'fac/SM_FAC_MWNC' : w.kind === 'high' ? (C.MAINB ? 'fac/SM_FAC_MWNH' : 'fac/SM_FAC_AWNH') : '';
    part(C, name, [(w.a + w.b) / 2, y0 + w.y1 - .05, 0, 0], winFrame(J, w, y0, C.LITE));
    const post = n ? [r.x1 + 4.38, r.x1 + 4.62] : null, wk = w.kind === 'toilet' ? 'frost' : 'glass';
    if (post) { C.box(J, ...post, y0 + w.y1 + .001, y0 + w.y2 - .001, -.119, .119);   // 나눈 방: 칸막이 끝이 유리 너머로 보이지 않게 세로 기둥으로 막는다
      winGlass(wk, w, y0).forEach(([k, x1, x2, ...z]) => { C.box(k, x1, Math.min(x2, post[0] + .003), ...z); C.box(k, Math.max(x1, post[1] - .003), x2, ...z); }); }
    else winGlass(wk, w, y0).forEach(([k, ...b]) => C.box(k, ...b));
    if (w.kind === 'class') { C.box(J, w.a - .05, w.b + .05, y0 + 1.26, y0 + 1.30, -.135, -.118); for (const u of [3.4, 4.5, 5.6]) C.artAvoid.push({ x: r.x1 + u, z: zw, y: y0 + 1.9, r: .6 }); }   // 창턱 앞코 · 유리 위에 액자를 걸지 않게
    C.col.push({ x1: w.a, x2: w.b, z1: zw, z2: -zw, y1: y0 + w.y1, y2: y0 + w.y2, noSurf: true }); }   // 유리: 보이지 않는 충돌 (창 너머 물건이 손에 닿지 않게)
}
// 계단실 방화문 틀: xi = 칸막이벽 중심 x, 개구부 z zN+.10 ~ zN+2.60. 살은 개구부 바깥, 문이 닿는 턱(45mm)만 복도 쪽에서 안으로 (문은 계단 쪽으로 열린다)
export function fireFrame(C, { xi, y0 }) { const cs = xi < 0 ? 1 : -1, sx = [xi + cs * .03, xi + cs * .10].sort((p, r) => p - r), st = (z1, z2, y1, y2) => ['steelP', ...sx, y0 + y1, y0 + y2, z1, z2], a = C.zN + .10, b = C.zN + 2.60, q = (z1, z2, y1, y2) => ['steelP', xi - .12, xi + .12, y0 + y1, y0 + y2, z1, z2];
  part(C, 'fac/SM_FAC_FDFR', [xi, y0, (a + b) / 2, cs * Math.PI / 2], [q(a - .05, a, .006, 2.25), q(b, b + .05, .006, 2.25), q(a, b, 2.20, 2.25), st(a, a + .045, .006, 2.2), st(b - .045, b, .006, 2.2), st(a + .045, b - .045, 2.155, 2.2)]); }
// 방송실 미서기 철문의 위 레일 덮개 (벽 바깥 레일)
export function bcRail(C, o, y0) { C.box('steelP', o.a - .05, Math.min(o.b + 1.0, o.a + 2.0), y0 + 2.086, y0 + 2.19, -.185, -.1205); }

// ── 모델이 오면 갈아 끼우기 (rebuildGame.js 가 건물을 장면에 넣은 뒤 부른다). 건물 짓기 안에서는 부르지 않는다 (Node 시험이 파일을 받으려 든다) ──
export function dressDoors(b, { cloneModel, LITE = false } = {}) {
  if (LITE || !cloneModel || !b || !b.doors || !b.root.userData.corr8Rm3) return Promise.resolve(0);   // 저사양 · ?noroom3d: 상자 그대로
  const by = new Map(), jobs = [], fb = b.root.userData.corr8Fb, X = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let n = 0;
  for (const d of b.doors) if (d.look && d.leafBody && have(GLB[d.look])) (by.get(d.look) || by.set(d.look, []).get(d.look)).push(d);
  for (const [look, L] of by) jobs.push(cloneModel(GLB[look]).then(src => { const ms = src.children.filter(o => o.isMesh); if (!ms.length) return;
    for (const d of L) { const { body, pull } = d.leafBody, p = leafPlace(d); X.compose(new THREE.Vector3(p.x, 0, p.z), q.setFromAxisAngle(up, p.ry), one);
      ms.forEach((s, i) => { const o = i ? new THREE.Mesh(s.geometry, s.material) : body; s.updateMatrix(); o.geometry = s.geometry; o.material = s.material; X.clone().multiply(s.matrix).decompose(o.position, o.quaternion, o.scale); o.receiveShadow = true; if (i) { o.name = 'RBL_leaf'; d.group.add(o); } });
      pull.removeFromParent(); n++; } }).catch(e => console.warn('[복도 문짝]', GLB[look], e && e.message)));   // 실패: 상자 문짝 그대로
  if (fb) for (const [name, boxes] of fb) jobs.push(cloneModel(name).catch(() => {   // 틀 · 붙박이 짝 · 창 모델을 못 받았으면 같은 비례의 상자로 메운다
    const g = new Map(); for (const [k, x1, x2, y1, y2, z1, z2] of boxes) { const m = new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1); m.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); (g.get(k) || g.set(k, []).get(k)).push(m); }
    for (const [k, l] of g) { const o = new THREE.Mesh(mergeGeometries(l, false), b.mats[k]); o.name = 'RB_' + k; o.receiveShadow = true; b.root.add(o); l.forEach(m => m.dispose()); } }));
  return Promise.all(jobs).then(() => n);
}
