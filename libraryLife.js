// 중앙학술정보관 생활 상호작용 (v556): 목록 카드 서랍 · 도난 감지문 · 필름 판독기 · 반납함 · 서가 …
//   · 전기 · 소방(발신기 · 수신기 · 소화전함 · 분전반 문 · 컴퓨터 · 복사기)은 unionLife.js installMepLife, 수도 · 화장실 · 책상등은 dormLife.js 것을 그대로 쓴다. 자리는 libraryPlan.js 이름표(t), 글은 libraryText.js
//   · 단서 · 퍼즐 · 세이브는 건드리지 않는다 · 새 조명 0
import { installMepLife, TXT as UT, MSG as UM } from './unionLife.js?v=557';
import { spotsOf } from './dormLife.js?v=557';
import { KIT, ROOMS, ZW, HYDRANT } from './libraryPlan.js?v=557';
import { TXT as LT, MSG as LM } from './libraryText.js?v=557';
export const TXT = { ...UT, ...LT }, MSG = { ...UM, ...LM };
// 이름표 → [종류, 모델 앞 거리(지역 z), 높이, 반경, 지역 x]
export const RULES = [[/^stall/, 'stall', .35, 1.1, 1.15, .3], [/^basin/, 'tap', .5, .95, 1.15, -.4], [/^mirr/, 'mirr', .55, .45, 1.1, .35], [/^urin/, 'urin', .5, 1.0, .95],
  [/^hydd/, 'hyd', .35, .62, 1.1, .50], [/^recv/, 'recv', .45, .5, 1.1], [/^emlt/, 'emlt', .45, -.55, 1.0], [/^ext/, 'ext', .35, .55, 1.0], [/^ccad/, 'cdr', .50, .12, .9], [/^gate/, 'gate', 0, 1.1, .9], [/^rtnb/, 'rtnb', .5, .95, 1.0], [/^dict/, 'dict', .5, 1.1, 1.0], [/^fresh/, 'books', .4, .7, .9], [/^notice/, 'notice', .4, .6, 1.4], [/^water/, 'water', .4, .95, 1.1], [/^vit/, 'vit', .6, 1.0, 1.2],
  [/^sdesk/, 'sdesk', -.62, .8, 1.0, -.40], [/^pcd/, 'pc', .75, .25, 1.05], [/^pc/, 'pc', .75, .25, .95], [/^phone/, 'phone', .45, .1, 1.1], [/^mend/, 'mend', .7, .8, 1.05], [/^truck/, 'truck', .45, .8, 1.0], [/^shelf/, 'shelf', .5, 1.1, 1.0], [/^cabg/, 'cabg', .5, 1.2, 1.0], [/^copier/, 'copier', .65, .95, 1.05],
  [/^news/, 'news', .5, .95, 1.05], [/^mags/, 'mags', .5, 1.1, .95], [/^bound/, 'bound', .55, .95, 1.05], [/^film\d/, 'film', .62, .45, 1.0], [/^reel/, 'reel', .6, 1.0, .9], [/^ltab/, 'ltab', 0, .8, 1.35], [/^books/, 'books', .4, 1.1, .95], [/^circ/, 'circ', .75, .85, 1.1], [/^row/, 'row', .55, 1.2, .95], [/^low/, 'books', .4, .7, .9], [/^step/, 'step', 0, .4, 1.0],
  [/^mtab/, 'mtab', 0, .75, 1.5], [/^wbrd/, 'wbrd', .5, .1, 1.3], [/^tv/, 'tv', .6, .8, 1.2], [/^tapes/, 'tapes', .5, 1.2, 1.0], [/^seat/, 'carr', .5, .95, .8], [/^stack4/, 'stack', -.62, 1.2, .95], [/^stack/, 'stack', .62, 1.2, .95], [/^ledger/, 'ledger', -.62, .8, 1.0]];
export const spots = () => spotsOf(KIT, RULES);
export const EXTRA = HYDRANT.map(([lvl, x, z, ry], i) => ({ kind: 'call', lvl, x: x - .20, z, lz: z + .45, h: 1.33, r: .75, i, ry }));
// 자리 → 자기 분기 회로
const ROW = { ofc: 'R1', lob: 'R1', ref: 'R2', mf: 'R3', grp: 'R1', free: 'R1', mm: 'R2', stk: 'R3' };
export const circuitOf = (kind, lvl, x, z) => { if (kind === 'recv') return 'MP FP'; if (kind === 'gate') return 'LP-1 P1'; const r = ROOMS.find(r => r.lvl === lvl && x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2), c = r && ROW[r.id]; return c ? `LP-${lvl + 1} ${c}` : ''; };

const more = ({ THREE, K, b, T, M, cyc, soft, lit, say1, power, rigs, scare, red, halo }) => {
  const { t4, snd, run, rig, plane, glow, canvas } = K; let film = null;
  // 지난 신문 필름 (세로로 이어지는 지면): 제호 · 제목 · 단 · 사진 자리
  const reel = () => film ||= (() => { const t = canvas(256, 512, (q, w, h) => { q.fillStyle = '#c9d2c2'; q.fillRect(0, 0, w, h); q.fillStyle = '#1c241e'; q.textAlign = 'left'; for (const [y, d, a, c] of [[0, '10. 6 (월)', '가을 운동회 청군 우승', '은행나무 길 새 단장'], [256, '10. 9 (목)', '도서관 밤 열 시까지 연다', '버스 노선 하나 늘어']]) {
    q.font = 'bold 26px "Noto Serif KR","Batang",serif'; q.fillText('서 린 일 보', 14, y + 32); q.font = '11px sans-serif'; q.fillText('2008. ' + d, 176, y + 30); q.fillRect(12, y + 40, 232, 2); q.font = 'bold 18px "Noto Sans KR","Malgun Gothic",sans-serif'; q.fillText(a, 14, y + 64, 228); q.font = 'bold 13px "Noto Sans KR","Malgun Gothic",sans-serif'; q.fillText(c, 14, y + 160, 140);
    q.fillStyle = '#6c766c'; q.fillRect(150, y + 76, 92, 66); q.fillStyle = '#39423a'; for (let i = 0; i < 7; i++) q.fillRect(154 + i * 12.5, y + 112 + (i % 3) * 5, 9, 28 - (i % 3) * 5); q.fillStyle = '#1c241e'; for (let r = 0; r < 9; r++) { q.globalAlpha = .6; q.fillRect(14, y + 78 + r * 8, 126 - (r === 8 ? 50 : 0), 3); if (r < 8) for (const x of [14, 92, 170]) q.fillRect(x, y + 172 + r * 9, 70 - ((r * 5 + x) % 4) * 6, 3); q.globalAlpha = 1; } q.fillRect(0, y + 252, w, 4); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, .5); return t; })();
  return {
    // 목록 카드 서랍: 앞으로 30cm 빠진다
    cdr(s) { const p = rigs[s.m.k && s.m.k.t]; s.a = 0; s.label = () => s.open ? T.cdrC : T.cdr; return () => { s.open = !s.open; snd('slide'); run(dt => { const to = s.open ? .30 : 0; s.a += (to - s.a) * Math.min(1, dt * 7); if (Math.abs(s.a - to) < .002) { s.a = to; if (!s.open) snd('clank', .08); } if (p) p.position.z = s.a; return s.a !== to; }); return s.open ? cyc(s, M.cdr) : ''; }; },
    gate(s) { s.label = () => T.gate; return () => { snd('click'); if (!power(s)) return t4(M.gateNo); const r = cyc(s, M.gate); if (!s.l) { const g = rig(b, s.m, 'gate'); s.l = new THREE.Group(); const c = new THREE.Mesh(new THREE.SphereGeometry(.017, 10, 8), red()); c.position.set(0, 1.612, 0); s.l.add(c); for (const x of [-.03, .03]) plane(s.l, halo(), .34, .34, x, 1.60, 0); g.add(s.l); } let t = 0, n = 0; snd('beep'); run(dt => { t += dt; if (t > (n + 1) * .42 && n < 2) { n++; snd('beep'); } s.l.visible = Math.sin(t * 15) > -.2 && t < 1.5; return t < 1.5; }); return r; }; },
    rtnb(s) { s.label = () => T.rtnb; return () => { snd('clank', .3); const r = cyc(s, M.rtnb); if (s.k % 2) { setTimeout(() => snd('thump', 1), 1300)?.unref?.(); scare(.05); } return r; }; },
    film(s) { s.label = () => s.on ? T.filmC : T.film; return () => { snd('click'); if (s.on) { s.on = false; return t4(M.filmOff); } if (!power(s)) return t4(M.noPow); s.on = true; snd('tubeBuzz'); let v = 0, n = 0;
      lit(s, g => { s.fm = new THREE.MeshBasicMaterial({ map: reel(), color: 0x000000 }); plane(g, s.fm, .522, .476, 0, .505, .0975, -.10); plane(g, glow(0xcfe0cc, .12, { map: soft() }), 1.1, .9, 0, .50, .20); plane(g, glow(0xcfe0cc, .16, { map: soft() }), 1.0, .5, 0, .088, .30, -Math.PI / 2).renderOrder = 2; }, (t, dt) => { const k = Math.min(1, t / 1.2); s.fm.color.setRGB(.80 * k, .86 * k, .78 * k); v = (t % 7) < 1.6 ? .55 : 0; if (v && t > n * 7) { n++; snd('rattle', 4); } s.fm.map.offset.y -= v * dt; }, 60); return t4(M.filmOn); }; },
    dict: say1('dict', 'paper'), mend: say1('mend', 'paper'), truck: say1('truck', 'creak'), cabg: say1('cabg', 'slide'), mags: say1('mags', 'paper'), bound: say1('bound', 'paper'), reel: say1('reel', 'slide'), circ: say1('circ', 'thump', 1), stack: say1('stack', 'slide'), step: say1('step', 'rattle', 6), ledger: say1('ledger', 'paper'), vit: say1('vit', 'ui'),
    row(s) { s.label = () => T.row; return () => { snd('paper'); const r = cyc(s, M.row); if ((s.i + s.k) % 3 === 1) { setTimeout(() => snd('step'), 500)?.unref?.(); scare(.05); } return r; }; },
  };
};
export const installLibraryLife = o => installMepLife(o, { root: 'FAC_library', bld: 'fac:library', KIT, RULES, ROOMS, ZW, TXT, MSG, HYDRANT, EXTRA, circuitOf, pc: '중앙학술정보관 PC 로그온', more });
