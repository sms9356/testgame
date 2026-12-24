// 방송실 설계(bcastPlan.js) → JSON (CAD · 블렌더 입력). node tools/cad/bcast_json.mjs <출력.json>  — 벽 · 회로 · 스피커 · 흡음 자료는 도면에만 쓰므로 여기 둔다
import fs from 'node:fs'; import { MODEL_BOUNDS as MB } from '../../modelBounds.js'; import * as P from '../../bcastPlan.js';
const out = {}; for (const [k, v] of Object.entries(P)) if (typeof v !== 'function') out[k] = v;
const { W, Z1, Z2, XP } = P.SITE, op = (id, k, d, o = {}) => ({ id, k, c: (d.a + d.b) / 2, w: d.b - d.a, y0: 0, y1: d.h, ...o });
out.WALLS = [   // ax 'z' = 동서로 가는 벽(z = at) · 'x' = 남북으로 가는 벽(x = at) · g = 두께 반
  { id: 'N', ax: 'z', at: 0, g: .1, a: -.2, b: W + .2, op: [op('corr', 'slide', P.DOOR.corr)] },
  { id: 'S', ax: 'z', at: Z2 + .1, g: .1, a: -.2, b: W + .2, op: P.WIN.map((w, i) => ({ id: 'win' + i, k: 'win', c: (w.a + w.b) / 2, w: w.b - w.a, y0: w.y0, y1: w.y1 })) },
  { id: 'W', ax: 'x', at: -.1, g: .1, a: 0, b: Z2 + .1, op: [] }, { id: 'E', ax: 'x', at: W + .1, g: .1, a: 0, b: Z2 + .1, op: [] },
  { id: 'P', ax: 'x', at: XP, g: P.SITE.T, a: Z1, b: Z2, op: [op('stud', 'door', P.DOOR.stud, { hinge: 1, into: 1 }), { id: 'glass', k: 'glass', c: (P.GLASS.a + P.GLASS.b) / 2, w: P.GLASS.b - P.GLASS.a, y0: P.GLASS.y0, y1: P.GLASS.y1 }] },
  { id: 'EW', ax: 'x', at: P.EQ.x1, g: P.EQ.t, a: P.EQ.z1 - P.EQ.t, b: Z2, op: [] }, { id: 'EN', ax: 'z', at: P.EQ.z1, g: P.EQ.t, a: P.EQ.x1, b: XP - P.SITE.T, op: [op('eq', 'door', P.DOOR.eq, { hinge: -1, into: -1 })] },
];
// 전기: 방송 전용 분전함 LP-4B (단상 220V) [회로, 부하, 차단기, 전선, VA]
out.CIRC = [['1', '전관방송 랙 (앰프 240W 3대 · 전원 분배기 · 충전기)', 'ELB 20A 전용', 'HIV 4.0㎟', 1580], ['2', '영상 랙 (무정전 전원 1kVA 경유)', 'ELB 20A 전용', 'HIV 4.0㎟', 830], ['3', '콘솔 · 운영 PC · 창 위 모니터 4대', 'ELB 20A', 'HIV 2.5㎟', 690], ['4', '편집 책상 2석 · CCTV 녹화기', 'ELB 20A', 'HIV 2.5㎟', 620], ['5', '스튜디오 무대등 300W 5대 (조광기)', 'MCCB 20A', 'HIV 4.0㎟', 1500], ['6', '스튜디오 벽 콘센트 · 카메라 전원', 'ELB 20A', 'HIV 2.5㎟', 260], ['7', '형광등 32W 2등용 12기구', 'MCCB 20A', 'HIV 2.5㎟', 864], ['8', '장비실 콘센트 · 비상 축전지', 'ELB 20A', 'HIV 2.5㎟', 150]];
// 전관방송 100V 하이 임피던스 스피커 부하 [구역, 스피커 수, W]
out.SPK = [['본관 1학년', 10, 3], ['본관 2학년', 10, 3], ['본관 3학년', 10, 3], ['특별실', 14, 3], ['교무실 · 행정', 8, 3], ['복도 · 계단', 26, 3], ['지하', 6, 3], ['별관 1~3층', 24, 3], ['운동장 혼', 4, 30], ['강당', 4, 15], ['급식실', 8, 3], ['청운학사', 18, 3]]; out.AMPW = 720;
out.ABS = { studio: [['연회색 카펫', 86, .25], ['흡음 천 벽 (유리솜 50mm)', 96, .65], ['주름 커튼', 11.7, .45], ['광물섬유 천장', 86, .55]], ctrl: [['인조석 바닥', 80, .015], ['도장 벽 · 징두리', 92, .03], ['주름 커튼', 8, .4], ['광물섬유 천장', 80, .55], ['사람 · 가구', 1, 6]] };
out.PA = P.stackY(P.PA_STACK); out.AV = P.stackY(P.AV_STACK); out.KIT = P.KIT.map(k => ({ ...k, b: MB[k.m] || null })); fs.writeFileSync(process.argv[2], JSON.stringify(out));
console.log('kit', P.KIT.length, 'units', Object.keys(P.UNITS).length, 'no bounds:', [...new Set(out.KIT.filter(k => !k.b).map(k => k.m))].join(' '));
