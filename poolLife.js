// 수영장 재건축(v562) 상호작용 — 공용 엔진 unionLife.js(installMepLife) 위에 물 · 여과 · 훈련 시계 · 온기실을 얹는다
//   소방 · 전기 · 샤워 · 사물함 · 화장실은 공용 종류를 그대로 쓰고, 글은 poolText.js 에 있다. 수조 배수 · 열쇠 · 쪽지 · 녹음기 퍼즐은 game.js 가 가진다
import { installMepLife, TXT as UT, MSG as UM } from './unionLife.js?v=563';
import { spotsOf } from './dormLife.js?v=563';
import { KIT, ROOMS, HYDRANT, roomAt } from './poolPlan.js?v=563';
import { TXT as PT, MSG as PM } from './poolText.js?v=563';
import { TXT as GT, MSG as GM } from './gymText.js?v=563';
const pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]).filter(e => e[1])), SH = ['bench', 'spk', 'umbg', 'filg', 'towg', 'sofa', 'mopg'];
export const TXT = { ...UT, ...pick(GT, SH), ...PT }, MSG = { ...UM, ...pick(GM, SH), ...PM };
// 태그 → [종류, 앞쪽 거리, 높이, 반경, 옆으로]
export const RULES = [[/^block/, 'block', .1, .7, .95], [/^guard/, 'lifeg', .8, 1.1, 1.0], [/^lad[AB]/, 'ladr', .35, .1, 1.15], [/^reel/, 'reel', .5, .8, 1.0], [/^kick/, 'kick', .5, .9, .95], [/^clock$/, 'pclk', .7, -.3, 1.2], [/^(rules|quality)/, 'qual', .45, .35, 1.0], [/^gear/, 'gear', .6, 1.0, .95], [/^heater/, 'warm', .55, .6, .95],
  [/^filter/, 'filt', .75, 1.4, .95], [/^pump/, 'pump', .5, .5, 1.15], [/^dose/, 'dose', .5, .9, .75], [/^heatx/, 'heatx', .5, .9, .8], [/^boilerP/, 'boil', .6, 1.2, .9], [/^shaft/, 'shaft', .4, .6, .95], [/^bench/, 'bench', .45, .5, .9], [/^paP/, 'spk', .55, 1.1, .9], [/^desk/, 'info', .6, 1.0, .95], [/^shoes/, 'shoe', .5, .8, 1.0], [/^boardP/, 'notice', .45, .1, 1.1], [/^umb/, 'umbg', .4, .6, .75], [/^waterP/, 'water', .5, 1.0, .85],
  [/^sdesk/, 'sdesk', .62, .8, .8, .3], [/^phoneP/, 'phone', .65, .1, .65], [/^files/, 'filg', .55, 1.2, .75], [/^lock/, 'lock', .48, 1.2, .55], [/^sofaP/, 'sofa', .6, .5, .95], [/^stall/, 'stall', .35, 1.1, .95, .3], [/^lav/, 'tap', .5, .95, .95, -.4], [/^mir/, 'mirr', .55, .45, .85, .35], [/^tow/, 'towg', .4, 0, .7], [/^shower/, 'shower', .85, 1.2, .8],
  [/^emlt/, 'emlt', .45, -.95, .85], [/^recvP/, 'recv', .45, .5, .85], [/^ext/, 'ext', .35, .55, .75], [/^hyd\d/, 'hyd', .35, .62, 1.0, .50]];
export const spots = () => spotsOf(KIT, RULES);
const at = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const EXTRA = HYDRANT.map(([lvl, x, z, ry], i) => { const [cx, cz] = at(x, z, ry, -.20, 0), [lx, lz] = at(x, z, ry, -.20, .45), r = roomAt(lx, lz); return { kind: 'call', lvl, x: cx, z: cz, lx, lz, h: 1.33 + ((r && r.y) || 0), r: .75, i, ry }; });
const ROW = { lobby: 'LP-1 R1', staff: 'LP-1 R1', hall: 'LP-1 R1', men: 'LP-1 R2', women: 'LP-1 R2', mech: 'LP-2 R3', gear: 'LP-1 L3', warm: 'LP-2 P4' }, BY = { recv: 'LP-1 EM', warm: 'LP-2 P4', dose: 'LP-2 P3', boil: 'LP-2 P5' };
export const circuitOf = (kind, lvl, x, z) => { if (kind === 'pump') return z < 13.4 ? 'LP-2 P1' : 'LP-2 P2'; if (BY[kind]) return BY[kind]; const r = roomAt(x, z); return (r && ROW[r.id]) || ''; };

const more = o => ({ THREE, K, b, T, M, cyc, calm, soft, lit, say1, power, scare }) => {
  const { t4, snd, run, rig, plane, glow, mat } = K, later = (f, ms) => setTimeout(f, ms)?.unref?.();
  const toggle = (key, on, off, make, tick, ms) => s => { s.label = () => s.on ? T[key + 'C'] : T[key]; return () => { snd('click'); if (s.on) { s.on = false; return t4(M[off]); } if (!power(s)) return t4(M.noPow); s.on = true; lit(s, g => make(s, g), t => tick(s, t), ms); return t4(M[on]); }; };
  return {
    // 물에 손 넣기: 동심원 물결 세 줄. 물이 빠졌으면 다른 말
    ladr(s) { s.label = () => T.ladr; return () => { const w = o.water && o.water(); if (!w || w.level < .6) return t4(M.ladrDry); snd('drip'); const c = Math.cos(s.m.ry), n = Math.sin(s.m.ry), g = new THREE.Group(); g.position.set(s.m.x + n * .5, w.y + .006, s.m.z + c * .5); g.userData.dynamic = true; b.root.add(g); const m = glow(0x9fd8d4, .28), R = [0, 1, 2].map(() => { const q = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 40), m.clone()); q.rotation.x = -Math.PI / 2; g.add(q); return q; }); let t = 0; run(dt => { t += dt; R.forEach((q, i) => { const u = t - i * .45; q.visible = u > 0; q.scale.setScalar(Math.max(.01, u * .62)); q.material.opacity = Math.max(0, .28 * (1 - u / 3)); }); if (t > 4) { g.removeFromParent(); R.forEach(q => { q.geometry.dispose(); q.material.dispose(); }); return false; } return true; }); if (((s.n = (s.n || 0) + 1) % 2) === 0) scare(.04); return cyc(s, M.ladr); }; },
    // 훈련 시계: 붉은 초침이 실제로 돈다
    pclk: toggle('pclk', 'pclkOn', 'pclkOff', (s, g) => { s.h = new THREE.Group(); s.h.position.set(0, .32, .070); g.add(s.h); plane(s.h, mat('pcRed', () => new THREE.MeshBasicMaterial({ color: 0xc8261a })), .013, .26, 0, .10, 0); }, (s, t) => { const q = Math.floor(t * 2); s.h.rotation.z = -t * Math.PI / 30; if (q !== s.q) { s.q = q; if (q % 2 === 0) snd('ui'); } }, 60),
    // 순환 펌프: 울림 + 눈금 떨림. 물도 조금 일렁인다
    pump: toggle('pump', 'pumpOn', 'pumpOff', (s, g) => { s.l = plane(g, glow(0x4aff88, .95), .022, .022, .23, .60, .085); plane(g, glow(0x4aff88, .22, { map: soft() }), .16, .16, .23, .60, .086); }, (s, t) => { if (t - (s.at || -9) > 2.4 || t < (s.at || 0)) { s.at = t; snd('tubeBuzz'); } s.l.visible = (t * 1.5 | 0) % 4 !== 3; }, 90),
    warm: toggle('warm', 'warmOn', 'warmOff', (s, g) => { s.g1 = glow(0xff4a12, 0, { map: soft() }); s.g2 = glow(0xff7a30, 0, { map: soft() }); plane(g, s.g1, .95, .50, 0, .70, .02, -1.2); plane(g, s.g2, 2.2, 1.6, 0, .75, .24); }, (s, t) => { const u = Math.min(1, t / 6), f = .85 + .15 * Math.sin(t * 5.1) * Math.sin(t * 2.3); s.g1.opacity = .85 * u * f; s.g2.opacity = .16 * u * f; if (t > 5 && !s.c0) { s.c0 = 1; calm(.10, 90000, 'warm'); } }, 120),
    shaft(s) { s.label = () => T.shaft; return () => { snd('wind'); later(() => snd('drip'), 900); if (!s.n) { s.n = 1; scare(.05); } return cyc(s, M.shaft); }; },
    filt(s) { s.label = () => T.filt; return () => { snd('click'); return cyc(s, M.filt); }; }, bench(s) { s.label = () => T.bench; return () => { snd('breathCalm'); calm(.08, 90000, 'bench'); return t4(M.bench); }; }, sofa(s) { s.label = () => T.sofa; return () => { snd('creak'); calm(.08, 90000, 'sofa'); return t4(M.sofa); }; },
    block: say1('block', 'step'), lifeg: say1('lifeg', 'creak'), reel: say1('reel', 'rattle', 6), kick: say1('kick', 'slide'), qual: say1('qual', 'paper'), dose: say1('dose', 'drip'), heatx: say1('heatx', 'click'), gear: say1('gear', 'slide'), spk: say1('spk', 'breath'), umbg: say1('umbg', 'ui'), filg: say1('filg', 'slide'), towg: say1('towg', 'tissue'),
  };
};
export const installPoolLife = o => installMepLife(o, { root: 'FAC_pool', bld: 'fac:pool', KIT, RULES, ROOMS, ZW: 0, TXT, MSG, HYDRANT, EXTRA, circuitOf, pc: '수영장 관리', more: more(o) });
