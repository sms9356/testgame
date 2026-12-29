// 급식실 생활 상호작용 (v558): 손 씻는 곳 · 배식대 · 국솥 · 레인지 · 후드 · 식기세척기 · 소독고 · 저울 · 급수 주밸브 · 가스 중간 밸브 …
//   · 전기 · 소방(발신기 · 수신기 · 소화전함 · 분전반 문)은 unionLife.js installMepLife, 수도 · 사물함 · 세탁기는 dormLife.js 것을 그대로 쓴다. 자리는 cafePlan.js 이름표(t), 글은 cafeText.js
//   · 물 = 급수 주밸브가 잠기면 이 건물의 모든 수도에서 나오지 않는다, 불 = 가스 중간 밸브가 잠기면 켜지지 않는다
//   · 단서 · 퍼즐 · 세이브는 건드리지 않는다 (냉동실 레버 · 얼음 열쇠 · 화구 조사 지점은 game.js) · 새 조명 0
import { installMepLife, TXT as UT, MSG as UM } from './unionLife.js?v=573';
import { spotsOf } from './dormLife.js?v=573';
import { kitItem } from './dormBuild.js?v=573';
import { KIT, ROOMS, HYDRANT, roomAt } from './cafePlan.js?v=573';
import { TXT as CT, MSG as CM } from './cafeText.js?v=573';
const HP = Math.PI / 2;
export const TXT = { ...UT, ...CT }, MSG = { ...UM, ...CM };
// 이름표 → [종류, 모델 앞 거리(지역 z), 높이, 반경, 지역 x]
export const RULES = [[/^ktab/, 'dtab', 0, .8, 1.6], [/^trays/, 'trays', .60, 1.0, 1.0], [/^serve/, 'serve', .62, .95, .9], [/^return/, 'tret', .62, 1.0, 1.1], [/^(leftover|waste|yardBin)/, 'bin', .5, .8, 1.1], [/^hands/, 'hand', .45, .95, 1.15], [/^hand2/, 'hand', .45, .95, 1.05], [/^milk/, 'milk', .4, .8, 1.0], [/^waterK/, 'water', .5, 1.0, 1.0], [/^vend/, 'vend', .5, 1.1, .85], [/^menuB/, 'menu', .5, 0, 1.1], [/^wfan[AB]/, 'wfan', .55, -.9, 1.2], [/^tvK/, 'tv', .85, -1.0, 1.0], [/^fly/, 'fly', .5, -.9, .9],
  [/^kettleB/, 'kett', .85, .9, .95], [/^range/, 'rng', .75, .9, .9, .35], [/^rice$/, 'rice', .65, 1.0, .85], [/^hood/, 'hood', .95, -.6, .9, -1.6], [/^(workA|workB)/, 'work', .6, .9, .9, -.4], [/^steril/, 'uv', .5, 1.0, .9], [/^gas/, 'gas', .45, .3, .9], [/^fridgeK/, 'frgB', .65, 1.0, .85], [/^keep$/, 'keep', .55, .8, .75], [/^dryer/, 'dryr', .6, 1.0, 1.0], [/^cart/, 'cart', .5, .8, 1.0], [/^bath/, 'bath', 0, .2, .8], [/^boots/, 'boot', .45, .9, .8],
  [/^dish/, 'dish', .65, 1.0, 1.1], [/^racks/, 'racks', .5, 1.1, 1.0], [/^ndesk/, 'ndesk', .62, .8, .9, .40], [/^pcN/, 'pc', .75, .25, .8], [/^phoneN/, 'phone', .75, .1, .75], [/^files/, 'files', .5, 1.2, .9], [/^model/, 'model', .5, .8, .85, -.25], [/^recvN/, 'recv', .45, .5, .95], [/^keepLog/, 'klog', .45, .05, .7],
  [/^sink[AB]/, 'sink2', .6, 1.0, 1.05], [/^scale/, 'scale', .15, .8, .95], [/^(check|peel)/, 'chk', .6, .9, 1.0, .3], [/^inLog/, 'ilog', .4, .05, .75], [/^dry[WE]/, 'dry', .45, 1.1, .75], [/^rice20/, 'sack', .7, .6, 1.0], [/^cold[WE]/, 'cold', .5, 1.1, .9], [/^frz[WN]/, 'froz', .5, 1.1, .8],
  [/^lockK/, 'lock', .48, 1.2, .75], [/^bench/, 'bench', .1, .5, .9, .45], [/^tea/, 'tea', 0, .4, .9], [/^washK/, 'wash', .5, .9, .95], [/^unif/, 'unif', .4, -.3, .95], [/^shoeK/, 'shoe', .4, .7, .9], [/^mirrK/, 'mirr', .45, .4, .9], [/^emlt/, 'emlt', .45, -.75, .9], [/^ext/, 'ext', .35, .55, .8], [/^hydd/, 'hyd', .35, .62, 1.0, .50],
  [/^wheel/, 'wval', .35, .1, .75], [/^wmain/, 'wmain', .5, .6, .75, .30], [/^boiler/, 'blr', .55, 1.0, .9], [/^trap/, 'trap', .5, .1, .8], [/^trench/, 'trch', .4, .1, .8], [/^yardTap/, 'yard', .5, .7, 1.0], [/^lpg/, 'lpg', .75, 1.1, 1.2]];
export const spots = () => spotsOf(KIT, RULES);
const at = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const EXTRA = HYDRANT.map(([lvl, x, z, ry], i) => { const [cx, cz] = at(x, z, ry, -.20, 0), [lx, lz] = at(x, z, ry, -.20, .45); return { kind: 'call', lvl, x: cx, z: cz, lx, lz, h: 1.33, r: .75, i, ry }; });
// 자리 → 자기 분기 회로 (불을 쓰는 기구는 가스 점화라 전기가 필요 없다)
const BY = { recv: 'LP-1 EM', dish: 'LP-2 P1', dryr: 'LP-2 P2', cold: 'LP-2 P3', froz: 'LP-2 P3', hood: 'LP-2 P4', blr: 'LP-2 P5', uv: 'LP-2 P6', frgB: 'LP-2 P6', keep: 'LP-2 P6', scale: 'LP-2 P6', kett: '', rng: '' }, ROW = { hall: 'LP-1 R1', nut: 'LP-1 R2', rest: 'LP-1 R2' };
export const circuitOf = (kind, lvl, x, z) => { if (BY[kind] != null) return BY[kind]; const r = roomAt(x, z); return (r && ROW[r.id]) || ''; };

const more = o => ({ THREE, K, b, T, M, cyc, calm, soft, lit, say1, power, rigs, scare, red, halo, stream }) => {
  const { t4, snd, run, rig, plane, glow, mat, canvas } = K, W = { on: true, taps: [] }, G = { on: true, fires: [] };
  // 물: 주밸브가 잠겨 있으면 공기만 나온다
  const wet = (x, z, y0, y1, on) => s => { W.taps.push(s); const f = stream(s, x, z, y0, y1), l = s.label; s.label = () => s.on ? l() : T[s.kind]; return () => { if (!s.on && !W.on) { snd('drip'); setTimeout(() => snd('pipeKnock'), 250)?.unref?.(); return t4(M.noWater); } const r = f(); return s.on && on ? cyc(s, M[on]) : r; }; };
  // 불: 점화 → 파란 불꽃 고리 (자리 목록 [x, y, z, 반지름, 개수])
  const fire = (on, off, rings, sec, boil) => s => { G.fires.push(s); s.label = () => s.on ? T[s.kind + 'C'] : T[s.kind]; return () => { snd('click'); if (s.on) { s.on = false; return t4(M[off]); } snd('spark'); if (!G.on) return t4(M.noGas); s.on = true; calm(.03, 60000, 'fire');
    if (!s.l) { const g = rig(b, s.m, s.kind), ge = new THREE.ConeGeometry(.0075, .036, 5); s.l = new THREE.Group(); s.f = glow(0x3a78ff, .85); for (const [x, y, z, r, n] of rings) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = new THREE.Mesh(ge, s.f); c.position.set(x + Math.cos(a) * r, y + .018, z + Math.sin(a) * r); s.l.add(c); } plane(s.l, glow(0x3060ff, .24, { map: soft() }), r * 5, r * 5, x, y + .004, z, -HP); } g.add(s.l); }
    s.l.visible = true; const fog = boil && K.flow(b, s.m, boil, 'bath', { rate: 15, sec, a: 1.35, box: [.24, .02, .2], k: q => Math.max(0, Math.min(1, (q - 6) / 10)) }); let t = 0; run(dt => { t += dt; s.f.opacity = .75 + Math.sin(t * 31) * .1; if (!s.on || t > sec) { if (fog) fog.stop(); s.on = false; s.l.visible = false; return false; } return true; }); return t4(M[on]); }; };   // boil: 6초쯤부터 솥에서 김이 오른다
  // 전기로 도는 것: 켜면 빛 · 소리, 정전이면 멈춘다
  const machine = (on, off, make, tick, sec = 45, start = () => {}) => s => { s.label = () => s.on ? T[s.kind + 'C'] : T[s.kind]; return () => { snd('click'); if (s.on) { s.on = false; return t4(M[off]); } if (!power(s)) return t4(M.noPow); const no = start(s); if (no) return no; s.on = true; lit(s, g => make(s, g), tick && ((t, dt) => tick(s, t, dt)), sec); return t4(M[on]); }; };
  const steam = (s, g, x, z, y) => { s.st = [0, 1, 2, 3].map(i => { const m = plane(g, glow(0xc8d4d8, .0, { map: soft() }), .5, .5, x, y, z); m.userData.o = i / 4; return m; }); s.puff = t => { if (t < .1 && !(s.fog && !s.fog.dead)) { s.fog = K.flow(b, s.m, [x, y, z], 'bath', { rate: 14, sec: 17.5, a: 1.2, box: [.35, .05, .08], k: () => s.on ? 1 : 0 }); s.st.forEach(m => { m.visible = !s.fog; }); } if (!s.fog) s.st.forEach(m => { const u = (t * .35 + m.userData.o) % 1; m.position.y = y + u * .55; m.scale.setScalar(.5 + u); m.material.opacity = .13 * Math.sin(u * Math.PI); }); }; };
  const noise = (w, h) => { const tx = canvas(w, h, (q, a, c) => { for (let y = 0; y < c; y++) for (let x = 0; x < a; x += 2) { const v = Math.random() ** 1.6 * 200 | 0; q.fillStyle = `rgb(${v},${v + 4},${v + 12})`; q.fillRect(x, y, 2, 1); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx; };
  return {
    // ── 수도 ──
    hand: wet(0, -.08, .625, .860, 'handOn'), sink2: wet(-.37, .02, .56, 1.07), yard: wet(0, 0, .06, .70),
    water(s) { s.label = () => T.water; return () => { if (!W.on) { snd('gurgle', 1); return t4(M.noWater); } snd('sip'); if (o.P) { o.P.stamina = 100; o.P.tired = false; } calm(.08, 40000, 'water'); setTimeout(() => snd('gurgle', 1), 700)?.unref?.(); return t4(M.water); }; },
    wval(s) { const g = rigs.wheel; s.a = 0; s.label = () => W.on ? T.wval : T.wvalC; return () => { if (s.busy) return ''; s.busy = true; W.on = !W.on; snd('creak'); if (!W.on) W.taps.forEach(q => { q.on = false; }); setTimeout(() => snd(W.on ? 'faucet' : 'pipeKnock', 2), 900)?.unref?.(); const to = W.on ? 0 : -Math.PI * 4; run(dt => { const d = to - s.a, v = Math.min(Math.abs(d), dt * 8); s.a += Math.sign(d) * v; if (g) g.rotation.z = s.a; if (s.a === to) { s.busy = false; return false; } return true; }); return t4(W.on ? M.wvalOn : M.wvalOff); }; },
    wmain(s) { s.label = () => T.wmain; return () => { snd('ui'); return W.on ? cyc(s, M.wmain) : t4(M.wmainNo); }; },
    blr(s) { s.label = () => T.blr; return () => { snd('pipeKnock'); return power(s) ? cyc(s, M.blr) : t4(M.blrNo); }; },
    // ── 가스 ──
    gas(s) { s.label = () => G.on ? T.gas : T.gasC; return () => { G.on = !G.on; snd('clank', .3); if (!G.on) G.fires.forEach(q => { q.on = false; }); return t4(G.on ? M.gasOn : M.gasOff); }; },
    kett: fire('kettOn', 'kettOff', [[0, .22, 0, .17, 26]], 60, [0, .84, .06]), rng: fire('rngOn', 'rngOff', [[-.37, .905, -.21, .052, 14], [.37, .905, .19, .052, 14]], 40),
    // ── 주방 전기 기구 ──
    hood: machine('hoodOn', 'hoodOff', s => { s.n = 0; }, (s, t) => { if (t > s.n * 5) { s.n++; snd('wind'); } if (t < .1) s.n = Math.min(s.n, 1); }, 40),
    uv: machine('uvOn', 'uvOff', (s, g) => { for (const y of [1.46, .70]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, .44, 10), mat('uvT', () => new THREE.MeshBasicMaterial({ color: 0xa890ff }))); c.rotation.z = HP; c.position.set(0, y, -.17); g.add(c); plane(g, glow(0x6a4cff, .34, { map: soft() }), .62, .62, 0, y - .22, -.10); } plane(g, glow(0x5a40ff, .16, { map: soft() }), 1.2, 1.5, 0, .80, .26); }, null, 45),
    dryr: machine('dryrOn', 'dryrOff', (s, g) => { plane(g, red(), .016, .016, .20, 1.78, .349); plane(g, halo(), .08, .08, .20, 1.78, .352); plane(g, glow(0xff9a50, .10, { map: soft() }), 1.3, 1.2, 0, .95, .345); }, (s, t) => { if (t < .1) s.n = 0; if (t > (s.n || 0) * 8 + 2) { s.n = (s.n || 0) + 1; snd('tubeBuzz'); } }, 45),
    dish: machine('dishOn', 'dishOff', (s, g) => { steam(s, g, 0, .42, .95); }, (s, t) => { s.puff(t); }, 18, s => { if (!W.on) { snd('pipeKnock'); return t4(M.noWater); } snd('clank', .4); snd('faucet', 14); return ''; }),
    fly: machine('flyOn', 'flyOff', (s, g) => { for (const y of [-.06, .06]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, .44, 10), mat('flT', () => new THREE.MeshBasicMaterial({ color: 0x8fb4ff }))); c.rotation.z = HP; c.position.set(0, y, .065); g.add(c); } plane(g, glow(0x4468ff, .30, { map: soft() }), 1.1, .8, 0, 0, .15); }, null, 600, () => { snd('buzz'); return ''; }),
    wfan(s) { s.label = () => s.on ? T.wfanC : T.wfan; const k = KIT.filter(q => /WFANB$/.test(q.m) && Math.sign(q.x) === Math.sign(s.m.k.x)).sort((p, q) => Math.abs(p.z - s.m.k.z) - Math.abs(q.z - s.m.k.z))[0], m = kitItem(o.Z, k); s.v = 0;
      const go = () => { if (s.run || !s.d) return; s.run = true; run(dt => { if (s.on && !power(s)) s.on = false; s.v += ((s.on ? 1 : 0) - s.v) * Math.min(1, dt * (s.on ? 1.4 : .7)); if (!s.on && s.v < .01) s.v = 0; s.d.rotation.z -= dt * 26 * s.v; if (!s.on && !s.v) { s.run = false; return false; } return true; }); };
      return () => { snd('click'); if (s.on) { s.on = false; return t4(M.wfanOff); } if (!power(s)) return t4(M.noPow); s.on = true; snd('tubeBuzz'); if (!s.d && !s.w) { s.w = true; K.get(m.name).then(d => { s.d = new THREE.Group(); s.d.add(d); rig(b, m, 'wfan').add(s.d); K.hide(b, m); go(); }).catch(e => K.fail('wfan', e)); } go(); return t4(M.wfanOn); }; },
    tv(s) { s.label = () => s.on ? T.tvC : T.tv; return () => { snd('click'); if (s.on) { s.on = false; return ''; } if (!power(s)) return t4(M.noPow); s.on = true; snd('staticNoise', .7); let n = 0; lit(s, g => { const h = new THREE.Group(); h.position.set(0, 0, .17); h.rotation.x = .10; g.add(h); s.tx = noise(160, 96); plane(h, new THREE.MeshBasicMaterial({ map: s.tx }), .866, .486, 0, .030, .0774); }, t => { s.tx.offset.set(Math.random(), Math.random()); if (t > n * 7) { n++; snd('staticNoise', .3); } }, 40); return t4(M.tv); }; },
    frgB(s) { s.label = () => T.frgB; return () => { snd('slide'); setTimeout(() => snd('clank', .2), 900)?.unref?.(); return power(s) ? cyc(s, M.frgB) : t4(M.frgN); }; },
    scale(s) { s.label = () => T.scale; return () => { snd('clank', .15); if (!power(s)) return t4(M.scaleNo); snd('beep'); return cyc(s, M.scale); }; },
    cart(s) { s.label = () => T.cart; return () => { snd('rattle', 10); const r = cyc(s, M.cart); if (s.k % 2) scare(.03); return r; }; },
    vend(s) { s.label = () => T.vend; return () => { snd('click'); if (!power(s)) return t4(M.noPow); const r = cyc(s, M.vend); snd('clank', .5); return r; }; },
    bench(s) { s.label = () => T.bench; return () => { snd('breathCalm'); calm(.08, 90000, 'bench'); return t4(M.bench); }; },
    trays: say1('trays', 'clank', .3), serve: say1('serve', 'clank', .2), tret: say1('tret', 'clank', .15), bin: say1('bin', 'thump', 1), milk: say1('milk', 'rattle', 5), menu: say1('menu', 'ui'), work: say1('work', 'clank', .1), keep: say1('keep', 'slide'), boot: say1('boot', 'tissue'), bath: say1('bath', 'splash'), racks: say1('racks', 'clank', .2),
    ndesk: say1('ndesk', 'paper'), files: say1('files', 'slide'), model: say1('model', 'ui'), klog: say1('klog', 'paper'), chk: say1('chk', 'paper'), ilog: say1('ilog', 'paper'), dry: say1('dry', 'slide'), sack: say1('sack', 'thump', 1), cold: say1('cold', 'slide'), froz: say1('froz', 'slide'), tea: say1('tea', 'clank', .1), unif: say1('unif', 'tissue'), lpg: say1('lpg', 'lockerRattle', 4), trap: say1('trap', 'clank', .3), trch: say1('trch', 'drip'),
  };
};
export const installCafeLife = o => installMepLife(o, { root: 'FAC_cafe', bld: 'fac:cafe', KIT, RULES, ROOMS, ZW: 0, TXT, MSG, HYDRANT, EXTRA, circuitOf, pc: '급식 관리 프로그램', more: more(o) });
