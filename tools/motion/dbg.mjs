import { person, run, fakeClock, solePts } from '../../tests/helpers/npcSim.mjs';
fakeClock(); const p = await person(process.argv[2] || 'mina'); const c = p.npc.bodyOf(p.h), v = +process.argv[3] || 5, f = (x, n = 1) => (x * 100).toFixed(n).padStart(6);
run(p, t => ({ x: 0, z: v * t, yaw: 0, clip: v > 3 ? 'Run' : 'Walk' }), { T: 3 });
let n = 0; run(p, t => ({ x: 0, z: v * t, yaw: 0, clip: v > 3 ? 'Run' : 'Walk' }), { t0: 3, T: +process.argv[4] || .7 }, () => { const L = c.foot[0], q = solePts(p, 'l'); console.log('ph', c.phase.toFixed(2), 'hip', f(c.X[1]), 'drop', f(c.drop), '| L', L.sw ? 'sw' + L.s.toFixed(2) : 'st' + L.q.toFixed(2), L.pre ? 'pre' : '', 'a', (L.a * 57.3).toFixed(0), 'ank', f(L.cz), f(L.cy), '| heel', f(q.heel.z - v * 0 - p.h.position.z), f(q.heel.y), 'ball', f(q.ball.y), 'toe', f(q.toe.y), 'wz', f(q.ball.z, 2), '| R', c.foot[1].sw ? 'sw' + c.foot[1].s.toFixed(2) : 'st' + c.foot[1].q.toFixed(2)); });
console.log({ S: c.S, duty: c.duty });
