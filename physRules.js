// 이미 놓인 모형 가운데 물리 엔진(physWorld.js)이 있을 때만 더 움직이는 것 (v574). 엔진이 없으면 physProps.js 의 RULES 만 쓴다
//   · 이야기에 쓰는 것(꼬리표가 붙은 자리)은 고르지 않는다. rule.tag 가 있는 것만 예외 — 밧줄은 보는 글이 그대로이고 흔들리기만 한다
//   · 의자는 앉는 판 · 등받이 · 다리 넷을 따로 두어서 진짜처럼 넘어진다 (모든 의자 모형은 등이 -z)
import { BOX, CYL } from './rigid.js?v=580'; import { COMP } from './physWorld.js?v=580';
const PP = { fr: .6, re: .04, snd: 'paper' };
// 조각들 → 무게 가운데를 원점으로 (w = 무게 비율)
export function comp(parts) { const sum = parts.reduce((a, p) => a + p.w, 0), g = ['x', 'y', 'z'].map(k => parts.reduce((a, p) => a + (p[k] || 0) * p.w, 0) / sum), P = parts.map(p => ({ ...p, x: (p.x || 0) - g[0], y: (p.y || 0) - g[1], z: (p.z || 0) - g[2] })); let hx = 0, hy = 0, hz = 0; for (const p of P) { hx = Math.max(hx, Math.abs(p.x) + p.hx); hy = Math.max(hy, Math.abs(p.y) + p.hy); hz = Math.max(hz, Math.abs(p.z) + (p.t === BOX ? p.hz : p.hx)); } return { type: COMP, hx, hy, hz, c: g, bot: 0, parts: P }; }
// 크기표 b = [x1, y1, z1, x2, y2, z2] → 의자. seat = 앉는 높이 비율
export function chairShape(v, b, vy = v, seat = .52) { const hx = (b[3] - b[0]) / 2 * v * .92, H = b[4] * vy, z1 = b[2] * v, z2 = b[5] * v, y = H * seat, zb = z1 + .045, d = (z2 - zb) / 2 - .02, cz = (z2 + zb) / 2, P = [{ t: BOX, hx, hy: .018, hz: d, y: y - .018, z: cz, w: 3 }, { t: BOX, hx, hy: (H - y) / 2, hz: .02, y: (H + y) / 2, z: zb - .01, w: 2 }]; for (const x of [-1, 1]) for (const z of [-1, 1]) P.push({ t: BOX, hx: .014, hy: y / 2 - .02, hz: .014, x: x * (hx - .02), y: y / 2 - .02, z: cz + z * (d - .02), w: .7 }); return comp(P); }
const chair = (m, o = {}) => ({ m, lim: 8, seat: 1, up: 0, label: '의자', shape: (v, b, vy) => chairShape(v, b, vy), fr: .45, re: .12, snd: 'metal', ...o });
const box = (m, label, o = {}) => ({ t: BOX, m, lim: 6, label, ...PP, float: 1.6, ...o });
export const RULES3 = {
  'fac/SM_FAC_FCHR': chair(4), 'fac/SM_FAC_PCHR': chair(4), 'fac/SM_FAC_WCHR': chair(4.5, { snd: 'wood' }), 'room/SM_RM_LCHR': chair(4.5, { snd: 'wood' }), 'h133/ART-003': chair(3.6), 'h133/CLS-002': chair(3.6), 'h133/CLS-004': chair(3.6), 'h133/OFF-009': chair(3.6), 'h133/GYM-001': chair(3.6), 'h133/SCI-002': chair(3.6), 'h133/OFF-002': chair(3.6), plastic_monobloc_chair_01: chair(2.6, { snd: 'plastic' }), SchoolChair_01: chair(4, { lim: 30 }),
  cardboard_box_01: box(2, '골판지 상자'), 'h133/STO-008': box(2.4, '골판지 상자'), 'h133/MUS-005': box(3, '상자'), 'h133/ART-005': box(1.6, '상자'), 'h133/CLS-015': box(2.2, '책 더미', { lim: 4 }), 'h133/OFF-008': box(2, '서류철', { lim: 4 }), 'decor/SM_DEC_D01A': box(1.4, '상자'), 'decor/SM_DEC_D01B': box(1.4, '상자'),
  potted_plant_04: { t: CYL, m: 1.1, lim: 6, label: '화분', fr: .5, re: .06, snd: 'clay', brk: 3.8, shard: 'pot' }, 'fac/SM_FAC_STEP': { t: BOX, m: 2.6, lim: 3, label: '디딤대', fr: .55, re: .1, snd: 'plastic' },
  'fac/SM_FAC_FANS': { m: 4.2, lim: 2, label: '선풍기', shape: (v, b) => comp([{ t: CYL, hx: .2 * v, hy: .02, y: .02, w: 5 }, { t: CYL, hx: .018, hy: b[4] * v * .36, y: b[4] * v * .38, w: 1 }, { t: BOX, hx: .19 * v, hy: .19 * v, hz: .07, y: b[4] * v - .2, w: 2.4 }]), fr: .5, re: .1, snd: 'metal' },
  'room/SM_RM_MSTD': { m: 2, lim: 3, label: '보면대', shape: (v, b) => comp([{ t: BOX, hx: .17, hy: .015, hz: .15, y: .015, w: 2 }, { t: CYL, hx: .014, hy: b[4] * v * .4, y: b[4] * v * .41, w: 1 }, { t: BOX, hx: .22, hy: .14, hz: .025, y: b[4] * v - .16, w: 1 }]), fr: .5, re: .1, snd: 'metal' },
  'fac/SM_FAC_KCRT': { t: BOX, m: 22, lim: 2, label: '수레', fr: .14, re: .05, snd: 'metal', drag: 1 },
  'fac/SM_FAC_GRPE': { m: 9, lim: 1, label: '', tag: 1, up: 0, shape: (v, b) => ({ type: CYL, hx: .04, hy: b[4] / 2, hz: .04, c: [0, b[4] / 2, 0], bot: 0 }), hang: [0, 2.6, 0], swing: .22, fr: .5, re: .02, snd: 'soft' } };
