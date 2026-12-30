// 역사관 생활 상호작용 (v574): 방명록 쓰기 · 학교 모형 불 · 풍금 · 옛 칠판 · 난로 · 제습기 · 환풍기 …
//   · 전기 · 소방(발신기 · 수신기 · 소화전함 · 분전반 문 · 컴퓨터 · 복사기 · 전화)은 unionLife.js installMepLife 것을 그대로 쓴다. 자리는 histPlan.js 이름표(t), 글은 histText.js
//   · 단서 · 퍼즐 · 세이브는 건드리지 않는다 · 새 조명 0
import { installMepLife, TXT as UT, MSG as UM } from './unionLife.js?v=577';
import { spotsOf } from './dormLife.js?v=577';
import { KIT, ROOMS, ZW, HYDRANT } from './histPlan.js?v=577';
import { TXT as LT, MSG as LM } from './histText.js?v=577';
const HP = Math.PI / 2;
export const TXT = { ...UT, ...LT }, MSG = { ...UM, ...LM };
// 이름표 → [종류, 모델 앞 거리(지역 z), 높이, 반경, 지역 x]
export const RULES = [[/^hydd/, 'hyd', .35, .62, 1.1, .50], [/^recv/, 'recv', .45, .5, 1.1], [/^emlt/, 'emlt', .45, -.55, 1.0], [/^ext/, 'ext', .35, .55, 1.0], [/^water/, 'water', .4, .95, 1.1], [/^info/, 'info', .5, 1.0, 1.1, .3], [/^vfan/, 'vfan', .40, -.60, 1.0, .10],
  [/^gbook/, 'gbook', .45, 1.0, 1.0], [/^xpnl/, 'xpnl', .45, 1.5, .85], [/^tline/, 'tline', .55, .45, 1.6], [/^vit/, 'vit', .55, .95, 1.1], [/^hcs/, 'hcs', .50, .85, 1.05], [/^trophy/, 'trop', .55, 1.15, 1.3], [/^modl/, 'modl', .75, .85, 1.15], [/^photo/, 'photo', .50, -.10, 1.1], [/^notice/, 'notice', .45, .6, 1.1],
  [/^sdesk/, 'sdesk', .62, .8, .8, -.45], [/^ledger/, 'ledger', .45, .1, .9], [/^pc/, 'pc', .75, .25, .95], [/^phone/, 'phone', .45, .1, .9], [/^copier/, 'copier', .65, .95, 1.05], [/^cabg/, 'cabg', .5, 1.2, .9], [/^shelf/, 'shelf', .5, 1.1, .9], [/^boxes/, 'boxes', .45, .4, .85], [/^fchs/, 'fchs', .45, .7, .85],
  [/^rtab/, 'rtab', 0, .8, 1.4], [/^reel/, 'reel', .6, 1.0, .9], [/^bound/, 'bound', .55, .95, 1.05], [/^stack/, 'stack', .55, 1.2, .95], [/^ctab/, 'ctab', 0, .8, 1.2], [/^dehu/, 'dehu', .5, .6, .9],
  [/^obrd/, 'obrd', .55, -.10, 1.3], [/^organ/, 'organ', .62, .8, 1.15, .45], [/^odsk[14]/, 'odsk', .1, .8, 1.0], [/^stove/, 'stove', .40, .5, .95], [/^unif/, 'unif', .80, 1.2, 1.2]];
export const spots = () => spotsOf(KIT, RULES);
export const EXTRA = HYDRANT.map(([lvl, x, z, ry], i) => ({ kind: 'call', lvl, x: x - .20, z, lz: z + .45, h: 1.33, r: .75, i, ry }));
// 자리 → 자기 분기 회로
const ROW = { ofc: 'R1', lob: 'R1', tl: 'R2', reg: 'R2', sto: 'R2', sp: 'R1', arc: 'R1', psv: 'R2', cls: 'R2' };
export const circuitOf = (kind, lvl, x, z) => { if (kind === 'recv') return 'MP FP'; const r = ROOMS.find(r => r.lvl === lvl && x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2), c = r && ROW[r.id]; return c ? `LP-${lvl + 1} ${c}` : ''; };
// 풍금 가락 (건반 번호 = 흰 건반 0 ~ 34, 14 = 가온 다)
export const TUNES = [[14, 16, 18, 16, 19, 18], [18, 16, 17, 15, 14], [11, 14, 16, 18, 18]];
export const keyHz = k => 65.406 * 2 ** (((k / 7 | 0) * 12 + [0, 2, 4, 5, 7, 9, 11][k % 7]) / 12);
// 학교 모형 창문 (museum_kit.py MODL 과 같은 배치): [x1, x2, z1, z2, 높이 m, 켜지는 차례]
const BLD = [[-28, 28, -36, -25, 10.5, 0], [76, 104, -50, -10, 8, 0], [73, 95, 30, 48, 8.2, 0], [-67.7, -33.7, 29.7, 53.7, 8.4, 1], [-97, -75, -49, -35, 8, 1], [-99, -77, 35, 49, 8, 1], [-98, -78, 6, 22, 8, 1], [-95.8, -80.2, -21.3, -10.7, 8, 1], [41, 65, -56, -39, 6, 1], [-36, 36, -9.9, 9.9, 13.5, 2]];

const more = ({ THREE, K, b, T, M, cyc, soft, lit, say1, power, scare, calm }) => {
  const { t4, snd, run, rig, box, plane, glow, mat, canvas } = K, later = (f, ms) => setTimeout(f, ms)?.unref?.();
  const paper = (w, h, draw) => new THREE.MeshBasicMaterial({ map: canvas(w, h, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const windows = n => { const pos = [], k = 1 / 155, z0 = 6, Y = .712; for (const [x1, x2, z1, z2, h, o] of BLD) { if (o !== n) continue; const fl = Math.max(1, Math.round(h / 3.6)), H = h * k * 1.25; for (const [z, q] of [[z1, -1], [z2, 1]]) for (let r = 0; r < fl; r++) for (let x = x1 + 2.5; x < x2 - 1.5; x += 3.4) { const X = x * k, y = Y + (r + .58) * H / fl, Z = (z - z0) * k + q * .0014, w = .0052, v = .0042; const A = [X - w * q, y - v, Z], B = [X + w * q, y - v, Z], C = [X + w * q, y + v, Z], D = [X - w * q, y + v, Z]; pos.push(...A, ...B, ...C, ...A, ...C, ...D); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere(); return g; };
  return {
    gbook(s) { s.label = () => s.w ? T.gbookC : T.gbook; return () => { snd('paper'); if (s.w) return cyc(s, M.gbook); s.w = true; const g = rig(b, s.m, 'gbook'), t = new THREE.Group(); t.position.y = .925; t.rotation.x = .30; g.add(t);   // 비스듬한 상판 위 오른쪽 장
      const m = paper(256, 336, (q, w, h) => { q.clearRect(0, 0, w, h); q.strokeStyle = 'rgba(60,90,130,.35)'; for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(14, 40 + i * 32); q.lineTo(w - 14, 40 + i * 32); q.stroke(); } q.strokeStyle = '#1c2a4a'; q.lineWidth = 2.4; q.lineCap = 'round'; q.font = 'italic 19px serif'; q.fillStyle = '#1c2a4a'; q.fillText('2008. 10. 19.', 20, 34); q.beginPath(); for (let i = 0; i < 40; i++) q.lineTo(146 + i * 2, 26 + Math.sin(i * 1.3) * 7 * (i % 13 < 9 ? 1 : .2)); q.stroke(); }); m.opacity = 0; plane(t, m, .215, .285, .125, .0615, 0, -HP);
      let k = 0; run(dt => { k = Math.min(1, k + dt / 1.6); m.opacity = k; return k < 1; }); later(() => snd('paper'), 500); return t4(M.gbookW); }; },
    vit(s) { s.label = () => T.vit; return () => { snd('ui'); return cyc(s, M[s.m.k.t]); }; }, hcs(s) { s.label = () => T.hcs; return () => { snd('ui'); return cyc(s, M[s.m.k.t]); }; }, photo(s) { s.label = () => T.photo; return () => { snd('ui'); return cyc(s, M[s.m.k.t]); }; }, notice(s) { s.label = () => T.notice; return () => { snd('paper'); return cyc(s, M[s.m.k.t]); }; },
    tline: say1('tline', 'ui'), xpnl: say1('xpnl', 'ui'), ledger: say1('ledger', 'paper'), cabg: say1('cabg', 'lockerShut', .3), boxes: say1('boxes', 'paper'), fchs: say1('fchs', 'clank', .12), rtab: say1('rtab', 'paper'), reel: say1('reel', 'slide'), bound: say1('bound', 'paper'), stack: say1('stack', 'slide'), ctab: say1('ctab', 'paper'), unif: say1('unif', 'tissue'),
    odsk: say1('odsk', 'creak'),
    // 학교 모형: 받침 앞 단추 → 별관 · 시설 · 본관 차례로 창이 켜진다
    modl(s) { s.label = () => s.on ? T.modlC : T.modl; return () => { snd('click'); if (s.on) { s.on = false; return t4(M.modlOff); } if (!power(s)) return t4(M.noPow); s.on = true; const f = s.busy; s.busy = true; if (!s.w) { const g = rig(b, s.m, 'modl'); s.w = [0, 1, 2].map(n => { const m = new THREE.Mesh(windows(n), new THREE.MeshBasicMaterial({ color: 0xffd27a })); m.visible = false; g.add(m); return m; }); }
      let t = 0; if (!f) run(dt => { if (s.on && !power(s)) s.on = false; t = s.on ? t + dt : Math.min(t, 1.1) - dt * 1.6; s.w.forEach((m, i) => { const on = t > .15 + i * .32; if (on !== m.visible && s.on) snd('click'); m.visible = on; }); if (!s.on && t <= 0) { s.w.forEach(m => { m.visible = false; }); s.busy = false; return false; } return true; }); return cyc(s, M.modlOn); }; },
    // 풍금: 눌린 건반 위에 그늘 한 장 · 마지막 가락은 손을 뗀 뒤에도 한 번 더 난다
    organ(s) { s.label = () => T.organ; return () => { if (s.busy) return ''; s.busy = true; snd('breath'); const r = cyc(s, M.organ), n = (s.i + s.k) % TUNES.length, tune = TUNES[n], W = .0252; if (!s.p) { s.p = box(rig(b, s.m, 'organ'), mat('orgKey', () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .34, depthWrite: false })), -W * .46, W * .46, .6904, .6916, .052, .1955); s.p.visible = false; }
      let t = 0, i = -1; run(dt => { t += dt; const j = Math.floor((t - .35) / .42); if (j !== i && j >= 0 && j < tune.length) { i = j; const mute = n === 1 && j === 2, ghost = n === 2 && j === tune.length - 1; snd(mute ? 'breath' : 'note', mute ? undefined : keyHz(tune[j])); s.p.position.x = (tune[j] - 17) * W; s.p.visible = !ghost; if (ghost) scare(.04); } if (j >= tune.length) { s.p.visible = false; s.busy = false; return false; } return true; }); if (!n) calm(.06, 60000, 'organ'); return r; }; },
    // 옛 칠판: 분필 글씨를 썼다 지운다 (오른쪽 빈자리)
    obrd(s) { s.label = () => s.on ? T.obrdC : T.obrd; return () => { snd('slide'); if (!s.w) { const m = paper(256, 200, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(244,242,230,.88)'; q.font = '34px "Nanum Pen Script","Gaegu","Malgun Gothic",sans-serif'; q.fillText('떠든 사람', 26, 60); q.fillRect(30, 104, 110, 3); q.fillRect(30, 148, 96, 3); q.globalAlpha = .12; q.beginPath(); q.ellipse(170, 130, 60, 36, -.3, 0, 7); q.fill(); }); m.opacity = 0; s.w = m; plane(rig(b, s.m, 'obrd'), m, .62, .48, .72, .02, .0245); }
      s.on = !s.on; if (!s.busy) { s.busy = true; run(dt => { const to = s.on ? 1 : 0; s.w.opacity += Math.sign(to - s.w.opacity) * Math.min(Math.abs(to - s.w.opacity), dt / 1.1); if (s.w.opacity === to) { s.busy = false; return false; } return true; }); } if (!s.on) K.puff(b, s.m, [.72, 0, .06], 'doorDust', { n: .5, a: .7, scale: .7, box: [.2, .15, .02] }); return s.on ? cyc(s, M.obrdOn) : t4(M.obrdOff); }; },
    // 조개탄 난로: 속에 든 꼬마전구 (전시용) — 아궁이 틈이 붉게 어른거린다
    stove(s) { s.label = () => T.stove; return () => { snd('clank', .2); const r = cyc(s, M.stove); if (power(s)) { s.on = true; lit(s, g => { s.gl = glow(0xff4a14, 0, { map: soft() }); plane(g, s.gl, .13, .06, 0, .168, .1625); plane(g, s.gl, .16, .16, 0, .29, .1645); plane(g, s.gl, .8, .6, 0, .016, .40, -HP).renderOrder = 2; }, t => { s.gl.opacity = Math.min(1, t) * Math.min(1, Math.max(0, 9 - t)) * (.42 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .04); }, 9); } return r; }; },
    dehu(s) { s.label = () => s.on ? T.dehuC : T.dehu; return () => { snd('click'); if (s.on) { s.on = false; return t4(M.dehuOff); } if (!power(s)) return t4(M.noPow); s.on = true; snd('tubeBuzz'); let n = 0; lit(s, g => { plane(g, glow(0x40ff80, .9), .016, .016, -.08, .6555, .09, -HP); plane(g, glow(0x40ff80, .35, { map: soft() }), .10, .10, -.08, .657, .09, -HP); }, t => { if (t > n * 3.2 + 1.5) { n++; snd('drip'); } }, 120); return t4(M.dehuOn); }; },
    // 벽 환풍기: 도는 날개는 흐린 원판 한 장
    vfan(s) { s.label = () => s.on ? T.vfanC : T.vfan; return () => { snd('click'); if (s.on) { s.on = false; return t4(M.vfanOff); } if (!power(s)) return t4(M.noPow); s.on = true; snd('tubeBuzz'); if (!s.d) { const m = paper(128, 128, (q, w) => { q.clearRect(0, 0, w, w); q.translate(64, 64); for (let i = 0; i < 48; i++) { q.rotate(Math.PI / 24); q.fillStyle = `rgba(70,74,78,${.10 + .42 * Math.max(0, Math.sin(i / 48 * Math.PI * 8))})`; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 62, 0, Math.PI / 20); q.fill(); } }); s.d = plane(rig(b, s.m, 'vfan'), m, .235, .235, 0, 0, .004); }
      s.d.visible = true; if (!s.busy) { s.busy = true; let v = 0; run(dt => { if (s.on && !power(s)) s.on = false; v += ((s.on ? 26 : 0) - v) * Math.min(1, dt * (s.on ? 1.4 : .9)); s.d.rotation.z -= v * dt; s.d.material.opacity = Math.min(1, v / 8); if (!s.on && v < .3) { s.d.visible = s.busy = false; return false; } return true; }); } return t4(M.vfanOn); }; },
  };
};
export const installHistLife = o => installMepLife(o, { root: 'FAC_hist', bld: 'fac:hist', KIT, RULES, ROOMS, ZW, TXT, MSG, HYDRANT, EXTRA, circuitOf, pc: '서린 역사관 PC 로그온', more });
