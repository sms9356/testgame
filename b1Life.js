// 본관 지하 1층 생활 상호작용 (v559): 보일러 · 펌프 · 배전반 · 발전기 · 저수조 주밸브 · 유류 · 공구 · 이동 서가 · 교환기 · 대피 물자 …
//   · 전기 · 소방(발신기 · 부수신기 · 소화전함 · 분전반 문)은 unionLife.js installMepLife, 수도 · 사물함은 dormLife.js 것을 그대로 쓴다. 자리는 b1Plan.js 이름표(t), 글은 b1Text.js
//   · 동력(PP-B1 = LP-2)은 주 차단기가 올라간 뒤에만 산다 — 그 전에는 비상 발전기가 전등 · 콘센트(LP-1)만 버틴다 (game.js 가 elec 으로 넘긴다)
//   · 단서 · 퍼즐 · 세이브는 건드리지 않는다 (송풍기 · 집수정 · 시설창고 선반 · 주 차단기 · 방공호 조사 지점은 game.js) · 새 조명 0
import { installMepLife, TXT as UT, MSG as UM } from './unionLife.js?v=563';
import { spotsOf } from './dormLife.js?v=563';
import { KIT, ROOMS, HYDRANT, planRoom } from './b1Plan.js?v=563';
import { TXT as BT, MSG as BM } from './b1Text.js?v=563';
import { SPOTS as TUNS, TXT as TT, MSG as TM } from './tunnelPlan.js?v=563';
const HP = Math.PI / 2;
export const TXT = { ...UT, ...BT, ...TT }, MSG = { ...UM, ...BM, ...TM };
// 이름표 → [종류, 모델 앞 거리(지역 z), 높이, 반경, 지역 x]
export const RULES = [[/^boil[AB]/, 'blrM', 1.95, 1.0, .95], [/^htank/, 'htk', .95, 1.0, .9, -.6], [/^expan/, 'expn', .75, 1.0, .8], [/^header/, 'hdr', .65, 1.0, .9], [/^cpump/, 'cpmp', .8, .6, .85], [/^mcc/, 'mcc', .6, 1.2, .75], [/^logB/, 'blog', .65, .8, .85],
  [/^hv[AB]/, 'hv', 1.0, 1.3, .8], [/^trans/, 'trns', 1.0, 1.0, .9], [/^lv[01]/, 'lvb', .6, 1.4, .6], [/^(batt|gbatt|cbatt)$/, 'btt', .6, .8, .8], [/^genset/, 'gen', 1.0, 1.0, 1.1, .5], [/^gctl/, 'gctl', .6, 1.2, .7], [/^daytank/, 'dayt', .65, 1.0, .75], [/^glow/, 'glov', .5, .7, .75],
  [/^mopsink/, 'msnk', .65, .8, .85], [/^supply/, 'supp', .6, 1.1, .9], [/^ccart/, 'ccrt', .6, .8, .8], [/^broom/, 'brm', .55, 1.1, .7],
  [/^alarm/, 'alrv', .6, 1.1, .65], [/^gascyl/, 'cyl', .65, 1.1, 1.1], [/^extrack/, 'exrk', .5, .6, .8], [/^recvB/, 'recv', .45, .5, .9], [/^gasmask/, 'gmsk', .55, 1.2, .65], [/^crate/, 'crt', .8, .8, .85], [/^bench[AH]/, 'bnch', .35, .5, .8], [/^emlt/, 'emlt', .45, -.75, .9],
  [/^wtank/, 'wtk', 1.85, 1.2, 1.3, -.8], [/^wmainB/, 'wmnB', .5, .6, .7, -.45], [/^wheelB/, 'wvB', .35, .1, .65], [/^booster/, 'bst', .85, .9, 1.0], [/^fpump/, 'fpm', .8, .8, .95], [/^ptank/, 'ptk', .8, 1.1, .75],
  [/^oiltank/, 'oilt', 1.35, 1.0, 1.3], [/^opump/, 'opm', .6, .6, .8], [/^sandbox/, 'snd', .6, .7, .8], [/^bench[WV]/, 'wbn', .7, .9, .85], [/^toolbd/, 'tlb', .95, .2, .7], [/^drill/, 'drl', .65, 1.1, .7], [/^piperack/, 'prk', .65, 1.0, 1.0], [/^weld/, 'wld', .65, .9, .8],
  [/^(partsW|rackW|rackS0)/, 'shB', .6, 1.1, .95], [/^lockB/, 'lock', .48, 1.2, .55], [/^stack/, 'stk', .7, 1.0, .8], [/^mdesk/, 'mdsk', .65, .8, .8, .3], [/^pcM/, 'pc', .85, .25, .75], [/^phone[MC]/, 'phone', .75, .1, .65], [/^bms/, 'bms', .65, 1.1, 1.0], [/^files[MR]/, 'cab', .55, 1.1, .75], [/^keysM/, 'keyB', .45, .1, .75], [/^cotM/, 'cot', .7, .5, .9, -.40], [/^jackets/, 'jack', .95, .60, .75, .55],
  [/^waterH/, 'water', .55, 1.0, .75], [/^wchair/, 'wch', .75, .7, .65], [/^row[WEA]/, 'arc', .5, 1.1, .7], [/^read[AC]/, 'rdt', .65, .8, .75, .35], [/^mobile/, 'mob', 1.15, 1.1, 1.0], [/^dehum/, 'dhm', .5, .5, .7],
  [/^mdf$/, 'mdfr', .55, 1.2, .9], [/^pbx/, 'pbx', .6, 1.1, .85], [/^amprack/, 'ampr', .6, 1.1, .75], [/^cdesk/, 'cdsk', .65, .8, .75, -.35], [/^bunkS/, 'bnk', 1.3, .9, .9], [/^ext$/, 'ext', .35, .55, .75], [/^hydd/, 'hyd', .35, .62, 1.0, .50]];
export const spots = () => spotsOf(KIT, RULES);
const at = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const EXTRA = HYDRANT.map(([lvl, x, z, ry], i) => { const [cx, cz] = at(x, z, ry, -.20, 0), [lx, lz] = at(x, z, ry, -.20, .45); return { kind: 'call', lvl, x: cx, z: cz, lx, lz, h: 1.33, r: .75, i, ry }; })
  .concat(TUNS.map(([kind, x, z, h, r]) => ({ kind, lvl: 0, x, z, h, r })));   // 공동구: 쇠창살문 · 배관 · 물 자국 · 전선 선반
// 자리 → 자기 분기 회로
const BY = { recv: 'LP-1 EM', blrM: 'LP-2 P1', cpmp: 'LP-2 P1', bst: 'LP-2 P3', fpm: 'LP-2 P4', opm: 'LP-2 P1', mcc: 'LP-2 P1', drl: 'LP-2 P7', wld: 'LP-2 P7', lvb: 'LP-2', trns: 'LP-2', bms: 'LP-2 P6', pbx: 'LP-1 R2', ampr: 'LP-2 P6', phone: 'LP-1 R2', gen: 'LP-2' }   /* 'LP-2' 만 적은 것 = 동력반 전원(주 차단기)만 본다 */, ROW = { shop: 'LP-1 R1', mgmt: 'LP-1 R1', store: 'LP-1 R1', rec: 'LP-1 R2', comm: 'LP-1 R2' };
export const circuitOf = (kind, lvl, x, z) => { if (BY[kind] != null) return BY[kind]; const r = planRoom(x, z); return (r && ROW[r.id]) || ''; };

const more = o => ({ THREE, K, b, T, M, cyc, calm, soft, lit, say1, power, rigs, scare, red, halo, stream }) => {
  const { t4, snd, run, plane, glow } = K, W = { on: true, taps: [] }, later = (f, ms) => setTimeout(f, ms)?.unref?.();
  // 전기로 도는 것: 켜면 표시등 · 소리, 정전이면 멈춘다. hum = [소리, 간격(초), 인자]
  const machine = (on, off, make, hum, sec = 40, start = () => '') => s => { s.label = () => s.on ? T[s.kind + 'C'] : T[s.kind]; return () => { snd('click'); if (s.on) { s.on = false; return t4(M[off]); } if (!power(s)) return t4(M.noPow); const no = start(s); if (no) return no; s.on = true; let n = 0; lit(s, g => make(g, s), t => { if (s.tick) s.tick(t); if (hum && t > n * hum[1]) { n++; snd(hum[0], ...hum.slice(2)); } }, sec); return t4(M[on]); }; };
  // 표시등은 모델에 그려진 램프 자리 바로 앞에 켠다 (tools/tex/b1_kit.py 좌표)
  const lamp = (g, x, y, z, m = red(), h = halo()) => { plane(g, m, .020, .020, x, y, z); plane(g, h, .10, .10, x, y, z + .002); };
  const live = (key, no, sound, ...a) => s => { s.label = () => T[s.kind]; return () => { const p = power(s); snd(p ? sound : 'click', ...(p ? a : [])); const m = M[p ? key : no]; return Array.isArray(m[0]) ? cyc(s, m) : t4(m); }; };   // 전기가 있을 때 · 없을 때 글이 다른 것
  const wet = (x, z, y0, y1) => s => { W.taps.push(s); const f = stream(s, x, z, y0, y1), l = s.label; s.label = () => s.on ? l() : T[s.kind]; return () => { if (!s.on && !W.on) { snd('drip'); later(() => snd('pipeKnock'), 250); return t4(M.noWater); } return f(); }; };
  return {
    // ── 기계실 ──
    blrM: machine('blrMOn', 'blrMOff', (g, s) => { s.fl = plane(g, glow(0xffa040, .95), .056, .056, 0, 1.56, 1.200); s.fg = plane(g, glow(0xff7a1c, .6, { map: soft() }), .46, .46, 0, 1.56, 1.215); s.fh = plane(g, glow(0xff6a10, .12, { map: soft() }), 2.0, 1.8, 0, .95, 1.70);   /* 불꽃 보는 창 · 새어 나온 빛 · 은은한 열기 */ s.tick = t => { const k = .8 + Math.sin(t * 17) * .12 + Math.sin(t * 41) * .08; s.fl.material.opacity = k; s.fg.material.opacity = .6 * k; s.fh.material.opacity = .12 * k; }; }, ['wind', 5], 75, () => { snd('thump', 1); return ''; }),
    cpmp: machine('cpmpOn', 'cpmpOff', g => { lamp(g, .556, .49, .002); lamp(g, -.244, .49, .002); }, ['tubeBuzz', 4], 45), htk: say1('htk', 'drip'), expn: say1('expn', 'tick'), hdr: say1('hdr', 'pipeKnock'), mcc: live('mcc', 'mccNo', 'locker', .2), blog: say1('blog', 'paper'),
    // ── 전기실 · 발전기실 ──
    hv(s) { s.label = () => T.hv; return () => { snd('buzz'); if ((s.k ?? -1) % 2) scare(.03); return cyc(s, M.hv); }; }, trns: say1('trns', 'tubeBuzz'), lvb: live('lvb', 'lvbNo', 'tick'), btt: say1('btt', 'tick'),
    gen(s) { s.label = () => T.gen; return () => { if (power(s)) { snd('tick'); return t4(M.genOff); } snd('genChug'); return cyc(s, M.gen); }; }, gctl: say1('gctl', 'click'), dayt: say1('dayt', 'tick'), glov: say1('glov', 'locker', .3),
    // ── 청소 · 소방 · 방폭 전실 ──
    msnk: wet(0, -.06, .42, .86), supp: say1('supp', 'slide'), ccrt: say1('ccrt', 'rattle', 7), brm: say1('brm', 'locker', .3),
    alrv: say1('alrv', 'pipeKnock'), cyl: say1('cyl', 'clank', .2), exrk: say1('exrk', 'clank', .2), crt: say1('crt', 'thump', 1), bnk: say1('bnk', 'creak'),
    gmsk(s) { s.label = () => T.gmsk; return () => { snd('breath'); const r = cyc(s, M.gmsk); if (!(s.k % 2)) scare(.05); return r; }; },
    emlt: say1('emlt', 'click'),
    bnch(s) { s.label = () => T.bnch; return () => { snd('breathCalm'); calm(.08, 90000, 'bench'); return t4(M.bnch); }; },
    // ── 물 ──
    wtk: say1('wtk', 'thump', 1), wmnB: say1('wmnB', 'tick'), ptk: say1('ptk', 'tick'),
    wvB(s) { const g = rigs.wheelB; s.a = 0; s.label = () => W.on ? T.wvB : T.wvBC; return () => { if (s.busy) return ''; s.busy = true; W.on = !W.on; snd('creak'); if (!W.on) W.taps.forEach(q => { q.on = false; }); later(() => snd(W.on ? 'faucet' : 'pipeKnock', 2), 900); const to = W.on ? 0 : -Math.PI * 4; run(dt => { const d = to - s.a, v = Math.min(Math.abs(d), dt * 8); s.a += Math.sign(d) * v; if (g) g.rotation.z = s.a; if (s.a === to) { s.busy = false; return false; } return true; }); return t4(W.on ? M.wvBOn : M.wvBOff); }; },
    water(s) { s.label = () => T.water; return () => { snd('sip'); if (o.P) { o.P.stamina = 100; o.P.tired = false; } calm(.08, 40000, 'water'); later(() => snd('gurgle', 1), 700); return t4(M.water); }; },
    bst: machine('bstOn', 'bstOff', g => { lamp(g, .792, 1.193, .208); }, ['tubeBuzz', 3], 45, () => { if (W.on) { later(() => snd('faucet', 3), 700); return ''; } snd('pipeKnock'); return t4(M.noWater); }),
    fpm: machine('fpmOn', 'fpmOff', g => lamp(g, .494, .785, .086), ['wind', 3], 20, () => { snd('thump', 1); later(() => snd('pipeKnock'), 500); scare(.04); return ''; }),
    // ── 유류 · 작업실 · 창고 ──
    oilt: say1('oilt', 'tick'), snd: say1('snd', 'slide'), opm: machine('opmOn', 'opmOff', g => lamp(g, .147, .417, .043), ['rattle', 3, 5], 30), wbn: say1('wbn', 'clank', .15), tlb: say1('tlb', 'clank', .2), prk: say1('prk', 'clank', .5), wld: live('wld', 'noPow', 'spark'), shB: say1('shB', 'slide'), stk: say1('stk', 'creak'),
    drl: machine('drlOn', 'drlOff', g => lamp(g, .06, 1.44, .232), ['tubeBuzz', 2.5], 25),
    // ── 관리실 · 홀 ──
    mdsk: say1('mdsk', 'paper'), cab: say1('cab', 'slide'), keyB: say1('keyB', 'rattle', 4), wch: say1('wch', 'creak'), jack: say1('jack', 'slide'),
    bms: machine('bmsOn', 'bmsOff', (g, s) => { const gr = glow(0x50ff80, .9), gh = glow(0x40ff70, .35, { map: soft() }), y = glow(0xffc030, .95), yh = glow(0xffb020, .5, { map: soft() }); for (const [x, h, k] of [[-.361, 1.505], [-.146, 1.505], [.200, 1.478], [.200, 1.290], [.200, 1.184], [-.174, 1.156], [-.174, 1.318, 1]]) lamp(g, x, h, -.063, k ? y : gr, k ? yh : gh); s.tick = t => { const v = Math.sin(t * 5) > 0; y.opacity = v ? .95 : .1; yh.opacity = v ? .5 : .05; }; }, ['beep', 14], 60),
    // ── 문서 보관실 · 통신실 ──
    arc: say1('arc', 'slide'), rdt: say1('rdt', 'paper'), mdfr: say1('mdfr', 'click'), cdsk: say1('cdsk', 'paper'), pbx: live('pbx', 'pbxNo', 'ringback', 1), ampr: live('ampr', 'noPow', 'staticNoise', .5),
    mob(s) { s.label = () => T.mob; return () => { snd('creak'); later(() => snd('clank', .4), 700); return t4(M.mob); }; },
    // ── 공동구 ──
    tgate: say1('tgate', 'creak'), tmark: say1('tmark', 'drip'), tcab: say1('tcab', 'click'),
    tpipe(s) { s.label = () => T.tpipe; return () => { snd('gurgle', 1); const r = cyc(s, M.tpipe); if (s.k % 2 === 0) { later(() => snd('pipeKnock'), 700); later(() => snd('pipeKnock'), 1300); scare(.04); } return r; }; },   // 첫 글(두드리는 소리 두 번)일 때만 소리
    dhm: machine('dhmOn', 'dhmOff', g => lamp(g, -.08, .662, .10, glow(0x50ff80, .9), glow(0x40ff70, .35, { map: soft() })), ['drip', 4], 60),
  };
};
export const installB1Life = o => installMepLife(o, { root: 'FAC_b1', bld: 'fac:b1', KIT, RULES, ROOMS, ZW: 0, TXT, MSG, HYDRANT, EXTRA, circuitOf, pc: '시설 관리 대장', more: more(o) });
