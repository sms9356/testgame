// 게임과 구르는 물건을 잇는 곳 (v573 · physProps.js · colliders.js). game.js 에는 부르는 줄만 둔다
//   · 모형이 다 놓인 뒤(늦은 설치) 한 번: 돌아간 가구의 충돌 모양을 맞추고 → 물건을 고르고 → 그림(InstancedMesh)과 잇는다
//   · ?nophys(off)면 아무것도 하지 않고 세이브의 phys 칸만 그대로 들고 있다가 돌려준다
import { createPhysProps, CAN } from './physProps.js?v=573'; import { loadEngine } from './physWorld.js?v=573'; import { KIT_RULES, kitRooms, kitSteps } from './physKit.js?v=573';
import { SITE as PS, BASIN as PB } from './poolPlan.js?v=573'; import { WY, LAKE, DEPTH, shoreDist, onStruct } from './pondPlan.js?v=573';
import { fitAll, refineBlocked } from './colliders.js?v=573';
import { MODEL_BOUNDS } from './modelBounds.js?v=573';

// modelBounds.js 에 없는 두 모형 (GLB 정점으로 잰 값)
export const BOUNDS = { ...MODEL_BOUNDS, sf_soccer_ball: [-.12, 0, -.12, .12, .24, .12], sf_traffic_cone: [-.17, 0, -.17, .17, .48, .17] };
const KEYS = ['main', 'annex', 'bridge'];

// 돌아간 가구의 충돌 모양 (건물 안 + 시설). 돌려주는 값 = 맞춘 개수
export function fitWorld(RBG, floors, kits) {
  let n = 0; if (RBG) { for (const b of RBG.BLD) if (b.col && b.models) n += fitAll(b.models, b.col, BOUNDS, { bot: c => c.y1 ?? -99, top: c => c.y2 ?? 99 }).n; refineBlocked(RBG); }
  for (const f of [0, 4]) { const F = floors[f], Y = F && (F.y0 || 0), L = kits.filter(k => k.f === f).flatMap(k => k.list.map(m => ({ ...m, x: k.T.ox + m.x * k.T.s, z: k.T.oz + m.z * k.T.s, y: (m.y || 0) + k.dy, ry: (m.ry || 0) + (k.T.s < 0 ? Math.PI : 0) }))); if (F && L.length) n += fitAll(L, F.col, BOUNDS, { bot: c => Y + (c.y0 ?? -1), top: c => Y + (c.h ?? c.maxY ?? 3.4 + (c.y0 || 0)) }).n; }
  return n; }
// 시설 묶음(FAC_*): 건물 좌표 → 월드
export function kitLists(world) { const out = []; for (const B of world.facKits || []) { if (!B.g || !B.models.length) continue; B.g.updateWorldMatrix(true, false); const e = B.g.matrixWorld.elements; if (Math.abs(Math.abs(e[0]) - 1) > 1e-3) continue; out.push({ key: 'fac:' + (B.id || B.g.name), f: /b1/i.test(B.id || B.g.name) ? 4 : 0, list: B.models, T: { ox: e[12], oz: e[14], s: e[0] < 0 ? -1 : 1 }, dy: e[13] }); } return out; }
export function propLists(RBG, world, kits) { const L = []; if (RBG) RBG.BLD.forEach((b, i) => { if (!b.models) return; const [ox, oz] = b.toWorld(0, 0), [ax] = b.toWorld(1, 0); L.push({ key: KEYS[i] || 'b' + i, f: 0, list: b.models, T: { ox, oz, s: ax < ox ? -1 : 1 } }); });
  L.push(...kits, { key: 'out', f: 0, list: (world.MODELS || []).filter(m => m.f === 'out').map(m => ({ name: m.model, x: m.x, y: m.y, z: m.z, ry: m.ry, s: m.s })) }); return L; }

// 물: 연못 · 수영장. { y 수면, bot 바닥 } 또는 null (물이 다 빠지면 y = -9)
export function waterMap(poolLevel = () => PB.full) { const o = { y: 0, bot: 0 }; return (x, z, f) => { if (f !== 0) return null; const a = x - PS.cx, b = z - PS.cz; if (a > PB.x1 && a < PB.x2 && b > PB.z1 && b < PB.z2) { const l = poolLevel(); o.bot = PB.yN + (PB.yS - PB.yN) * (b - PB.z1) / (PB.z2 - PB.z1); o.y = l > o.bot + .04 ? l : -9; return o; }
  if (x > LAKE.x1 - .5 && x < LAKE.x2 + .5 && z > LAKE.z1 - .5 && z < LAKE.z2 + .5 && !onStruct(x, z)) { const d = shoreDist(x, z); if (d > 0) { o.y = WY; o.bot = WY - Math.min(DEPTH, .06 + d * .3); return o; } } return null; }; }

// g: { off, noEngine, THREE, merge, P, rbg(), world, scene, floors, index, floorAt, comp(), mina(), ghost(), sfx, at, lure(f, x, z), dust(x, y, z, n), shake(v), pool(), low(), cap(), calm(), key() }
//   엔진(Rapier)은 모형이 다 놓인 뒤에 받는다: 못 받거나 25초가 넘거나 낮은 화질이면 예전 작은 풀이기(rigid.js)가 그대로 일한다. 놀이 중에 멎어도 마찬가지
export function createPhysHook(g) {
  const { P, world, floors, at, sfx } = g; let X = null, raw = null, busy = false, kit = null, parts = null; const H = { fit: 0, engine: 'none' }, water = waterMap(g.pool);
  const SND = { throw: () => sfx.throwIt(), take: () => sfx.slide(), drag: () => sfx.slide(), splash: () => sfx.splash(), glassbreak: a => a.glassCrack(), claybreak: (a, v) => { a.bang(0, .3 * v); a.clank(.5 * v); a.glassCrack(); }, shard: (a, v) => a.clank(.3 * v), metal: (a, v) => a.clank(.9 * v), glass: (a, v) => a.clank(.38 * v), clay: (a, v) => a.bang(0, .2 * v), paper: (a, v) => a.bang(0, .14 * v), wood: (a, v) => a.bang(0, .4 * v), ball: (a, v) => a.bang(0, .24 * v), soft: (a, v) => a.bang(0, .16 * v) };
  const snd = (k, x, y, z, v) => { const f = SND[k]; if (f) f(k === 'throw' || k === 'take' ? null : at(x, y, z), v); else at(x, y, z).bang(0, .3 * v); };
  const people = add => { const C = g.comp && g.comp(), m = g.mina && g.mina(), f = P.floor; if (C && C.vis && C.f === f) add(C.x, (floors[f].y0 || 0) + (C.y || 0), C.z); if (m) add(m.x, m.y, m.z); };
  function build(engine) { const { RBG, kits } = parts; return createPhysProps({ P, RBG, floors, world, scene: g.scene, index: g.index, bounds: BOUNDS, floorAt: g.floorAt, people, snd, noise: (v, x, z, f) => { P.noiseT = Math.max(P.noiseT || 0, .15 + v * .5); if (v > .35) g.lure(f, x, z); }, low: g.low, calm: g.calm, inst: im => (window.__perfInst ? window.__perfInst(im) : null), seats: () => window.__seats, seatsChanged: () => { window.__seatsVersion = (window.__seatsVersion || 0) + 1; window.dispatchEvent(new Event('seats-changed')); },
    ...(engine ? { engine, kitRules: KIT_RULES, THREE: g.THREE, waterAt: water, ghost: g.ghost, dust: g.dust, shake: g.shake, cap: g.cap, max: 640 } : { max: 112 }) }); }
  async function install() { if (g.off || X || busy) return X && X.stats; busy = true; const rest = ms => new Promise(r => setTimeout(r, ms)), ms = H.ms = { cuts: 0, longest: 0 };
    // 한 번에 4ms 씩만: 고르고 놓는 일이 모두 1~2초어치라 나누어 한다
    const sliced = async (g, name) => { let sum = 0; for (;;) { const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < 4); const d = performance.now() - t; sum += d; ms.cuts++; ms.longest = Math.max(ms.longest, d); if (r.done) { ms[name] = sum; return r.value; } await rest(0); } };
    try { await Promise.race([Promise.resolve(window.__facModels).catch(() => {}), rest(60000)]); for (let i = 0; i < 120 && window.__furn > 0; i++) await rest(500);
      const RBG = g.rbg(), kits = kitLists(world); parts = { RBG, kits }; H.fit = fitWorld(RBG, floors, kits); if (g.idle) await g.idle();
      let E = null; if (!g.noEngine && !g.low()) E = await Promise.race([loadEngine(g.bytes ? { bytes: g.bytes } : {}).catch(e => { console.warn('[phys] 엔진 없이:', e.message || e); return null; }), rest(25000).then(() => null)]); if (E && g.idle) await g.idle();
      const L = propLists(RBG, world, kits); let N = null;
      if (E) try { const t = performance.now(); N = build(E); ms.build = performance.now() - t; await sliced(N.steps(L, true), 'pick'); const rooms = await kitRooms(RBG, floors, kits, g.store); kit = await sliced(kitSteps({ THREE: g.THREE, merge: g.merge, X: N, rooms, lists: L, bounds: BOUNDS, scene: g.scene }), 'kit'); N.stats.kit = kit.n; H.engine = 'rapier ' + E.version; } catch (e) { console.warn('[phys] 작은 풀이기로:', e); if (N) N.abandon(); if (kit) kit.remove(); N = kit = null; }
      if (!N) { N = build(null); N.install(L, true); H.engine = 'rigid'; }
      N.restore(raw); raw = null; N.finish(); X = N; for (const ms of [8000, 30000, 90000]) setTimeout(() => { try { X.rebind(); } catch (e) { console.warn('[phys]', e); } }, ms); return { ...N.stats, fit: H.fit }; }
    finally { busy = false; } }
  // 엔진이 멎었다: 옮겨진 자리를 지닌 채 작은 풀이기로 바꾼다
  function swap(e) { console.warn('[phys] 엔진이 멎어 작은 풀이기로 바꿉니다:', e); const d = X.abandon(); if (kit) kit.remove(); kit = null; X = null; try { const N = build(null); N.restore(d); N.install(propLists(parts.RBG, world, parts.kits)); X = N; H.engine = 'rigid'; } catch (err) { console.warn('[phys]', err); raw = d; } }
  return { install, get props() { return X; }, get kit() { return kit; }, info: H,
    // 다른 조사 대상이 없을 때만 부른다. 글자는 조각마다 따로 번역된다(lang/*.json)
    pick() { const t = X && X.pick(); if (!t) return null; const k = `<kbd>${g.key()}</kbd>`; return { type: 'loose', t, label: t.held ? (t.drag ? `놓기 ${k}밀기` : `내려놓기 ${k}던지기`) : `${t.label} ${t.drag ? '끌기' : '들기'} ${k}차기` }; },
    use: t => !!X && X.use(t.t), act: t => !!X && X.act(t && t.type === 'loose' ? t.t : null), up: () => !!X && X.up(), tick: dt => { if (!X) return; try { X.tick(dt); if (kit) kit.tick(dt, P); } catch (e) { if (!kit && H.engine === 'rigid') throw e; swap(e); } },
    // 던진 캔이 떨어진 자리: 그 자리에서 튀고 구른다. v = 앞으로 나가던 속도
    //   깡통 메시는 눕힌 원기둥(축 = x, 가운데 높이 .033) → 몸의 축(y)에 맞춰 돌린다
    land(m, f, x, y, z, vx, vz) { if (!X || (g.low && g.low())) return false; const a = Math.random() * 3.1416, s = Math.sin(a) * Math.SQRT1_2, c = Math.cos(a) * Math.SQRT1_2; return X.adopt(m, CAN, { x, y: y + .07, z, q: [s, s, c, c], v: [vx, 1.1, vz], f, base: y, fixQ: m.quaternion.clone().set(0, 0, Math.SQRT1_2, Math.SQRT1_2), lift: .033, off: m.position.clone() }) >= 0; },
    save: () => (X ? X.serialize() : raw || undefined), load(d) { if (X) X.restore(d); else raw = d && typeof d === 'object' && !Array.isArray(d) ? d : null; }, reset() { raw = null; if (X) X.reset(); } };
}
