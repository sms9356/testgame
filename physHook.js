// 게임과 구르는 물건을 잇는 곳 (v573 · physProps.js · colliders.js). game.js 에는 부르는 줄만 둔다
//   · 모형이 다 놓인 뒤(늦은 설치) 한 번: 돌아간 가구의 충돌 모양을 맞추고 → 물건을 고르고 → 그림(InstancedMesh)과 잇는다
//   · ?nophys(off)면 아무것도 하지 않고 세이브의 phys 칸만 그대로 들고 있다가 돌려준다
import { createPhysProps, CAN } from './physProps.js?v=578';
import { fitAll, refineBlocked } from './colliders.js?v=578';
import { MODEL_BOUNDS } from './modelBounds.js?v=578';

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

// g: { off, P, rbg(), world, scene, floors, index, floorAt, comp(), mina(), sfx, at, lure(f, x, z), low(), calm(), key() }
export function createPhysHook(g) {
  const { P, world, floors, at, sfx } = g; let X = null, raw = null, busy = false; const H = { fit: 0 };
  const snd = (k, x, y, z, v) => { if (k === 'throw') sfx.throwIt(); else if (k === 'take') sfx.slide(); else if (k === 'metal') at(x, y, z).clank(.9 * v); else at(x, y, z).bang(0, (k === 'wood' ? .4 : k === 'ball' ? .24 : k === 'soft' ? .16 : .3) * v); };
  const people = add => { const C = g.comp && g.comp(), m = g.mina && g.mina(), f = P.floor; if (C && C.vis && C.f === f) add(C.x, (floors[f].y0 || 0) + (C.y || 0), C.z); if (m) add(m.x, m.y, m.z); };
  async function install() { if (g.off || X || busy) return X && X.stats; busy = true; const rest = ms => new Promise(r => setTimeout(r, ms));
    try { await Promise.race([Promise.resolve(window.__facModels).catch(() => {}), rest(60000)]); for (let i = 0; i < 120 && window.__furn > 0; i++) await rest(500);
      const RBG = g.rbg(), kits = kitLists(world); H.fit = fitWorld(RBG, floors, kits); if (g.idle) await g.idle();
      const N = createPhysProps({ P, RBG, floors, world, scene: g.scene, index: g.index, bounds: BOUNDS, floorAt: g.floorAt, people, snd, noise: (v, x, z, f) => { P.noiseT = Math.max(P.noiseT || 0, .15 + v * .5); if (v > .35) g.lure(f, x, z); }, low: g.low, calm: g.calm, inst: im => (window.__perfInst ? window.__perfInst(im) : null), seats: () => window.__seats, seatsChanged: () => { window.__seatsVersion = (window.__seatsVersion || 0) + 1; window.dispatchEvent(new Event('seats-changed')); }, max: 112 });
      N.restore(raw); raw = null; N.install(propLists(RBG, world, kits)); X = N; for (const ms of [8000, 30000, 90000]) setTimeout(() => { try { X.rebind(); } catch (e) { console.warn('[phys]', e); } }, ms); return { ...N.stats, fit: H.fit }; }
    finally { busy = false; } }
  return { install, get props() { return X; }, info: H,
    // 다른 조사 대상이 없을 때만 부른다. 글자는 조각마다 따로 번역된다(lang/*.json)
    pick() { const t = X && X.pick(); if (!t) return null; const k = `<kbd>${g.key()}</kbd>`; return { type: 'loose', t, label: t.held ? `내려놓기 ${k}던지기` : `${t.label} 들기 ${k}차기` }; },
    use: t => !!X && X.use(t.t), act: t => !!X && X.act(t && t.type === 'loose' ? t.t : null), tick: dt => { if (X) X.tick(dt); },
    // 던진 캔이 떨어진 자리: 그 자리에서 튀고 구른다. v = 앞으로 나가던 속도
    //   깡통 메시는 눕힌 원기둥(축 = x, 가운데 높이 .033) → 몸의 축(y)에 맞춰 돌린다
    land(m, f, x, y, z, vx, vz) { if (!X || (g.low && g.low())) return false; const a = Math.random() * 3.1416, s = Math.sin(a) * Math.SQRT1_2, c = Math.cos(a) * Math.SQRT1_2; return X.adopt(m, CAN, { x, y: y + .07, z, q: [s, s, c, c], v: [vx, 1.1, vz], f, base: y, fixQ: m.quaternion.clone().set(0, 0, Math.SQRT1_2, Math.SQRT1_2), lift: .033, off: m.position.clone() }) >= 0; },
    save: () => (X ? X.serialize() : raw || undefined), load(d) { if (X) X.restore(d); else raw = d && typeof d === 'object' && !Array.isArray(d) ? d : null; }, reset() { raw = null; if (X) X.reset(); } };
}
