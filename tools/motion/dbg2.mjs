import { person, run, fakeClock } from '../../tests/helpers/npcSim.mjs';
fakeClock(); const p = await person(process.argv[2] || 'mina', { file: process.env.GLB }); const c = p.npc.bodyOf(p.h), K = c.skirt; if (!K) { console.log('치마 없음'); process.exit(); }
const f = a => [...a].map(x => x.toFixed(2)).join(' '); console.log('rw', f(K.rw), '\nrh', f(K.rh), 'len', K.len, 'rr', K.rr, 'S1', K.S1, 'spread', K.spread, 'zc', K.zc);
run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), { T: 1 }); console.log('선 자세', f(K.b));
let n = 0; run(p, t => ({ x: 0, z: 1.3 * t, yaw: 0, clip: 'Walk' }), { T: 2 }, () => { if (++n % 12 === 0) console.log(c.phase.toFixed(2), 'th', (K.th * 57).toFixed(0), f(K.b)); });
