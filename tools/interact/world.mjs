// 게임 없이 Node 로 학교를 짓고(tools/audit/school.mjs) 상호작용 모듈까지 game.js 와 같은 순서로 붙인다 — 자리 조사(list.mjs) · 구르는 물건 재기(physBench.mjs) · 시험이 함께 쓴다
import fs from 'node:fs'; import { buildSchool, runGame } from '../audit/school.mjs'; import { THREE, imp, PROJ, LATE, pause } from '../audit/env.mjs';
export { THREE, imp, PROJ, LATE, pause };
const GAME = fs.readFileSync(PROJ + 'game.js', 'utf8').replace(/\r/g, '');
// game.js 의 import 줄을 읽어 필요한 모듈의 이름을 그대로 채운다 (안에서 켜지는 옛 패치 모듈은 부르지 않는다)
const WANT = /(Life|Plan|roomSet|rooms\/index|interactionsPlus|smartObjects|storeExamine|physHook|colliders|moreLife|gymPlan|b1Stair\w*)$/;
// game.js 의 facFloor 와 같은 답: 수영장 바닥 1.2m · 대강당 단 · 체육관 0
const [HALL, GYM, POOL] = await Promise.all(['aud', 'gym', 'pool'].map(f => imp(f + 'Plan.js')));
export function facFloor(x, z, f = 0) { if (f !== 0) return 0; if (HALL.inAud(x, z)) return HALL.floorY(x - HALL.SITE.cx, z - HALL.SITE.cz); const g = GYM.inGym(x, z), M = g ? GYM : POOL; if (!g && !POOL.inPool(x, z)) return 0; const r = M.roomAt(x - M.SITE.cx, z - M.SITE.cz) || M.roomAt(x - M.SITE.cx, z - M.SITE.cz, .25); return r ? r.y : g ? 0 : POOL.Y; }
export async function gameImports() { const env = {}; for (const m of GAME.matchAll(/import\s+(?:\*\s+as\s+(\w+)|\{([^}]*)\})\s+from\s+'\.\/([\w/]+)\.js/g)) { if (!WANT.test(m[3])) continue; const M = await imp(m[3] + '.js'); if (m[1]) env[m[1]] = M; else for (const q of m[2].split(',')) { const [a, b] = q.trim().split(/\s+as\s+/); if (a) env[b || a] = M[a]; } } return env; }
export async function liveSchool({ log = () => {}, lang = () => 'ko', power = true, late = true } = {}) {
  const S = await buildSchool({ log, late }), calls = new Map(), sfx = new Proxy({}, { get: (t, k) => (k === 'at' ? undefined : (...a) => { calls.set(k, (calls.get(k) || 0) + 1); return a; }) });
  const st = { power, hour: 21 }, P = { x: 0, z: 60, floor: 0, sh: 0, yaw: 0, pitch: 0, fear: 0, stamina: 50, walkY: 0, jy: 0 }, FL = {}, notes = [], says = [];
  const env = { ...(await gameImports()), THREE, scene: S.scene, world: S.world, floors: S.floors, RBG: S.RBG, FAC_ZONES: S.M.facilityRebuild.ZONES, sfx, at: () => sfx, P, FL, power: st.power, blackout: 0, ELEC: null, curLang: lang, window: globalThis, console, performance, Math, JSON, Object, Array, Map, Set, Promise, setTimeout, document, location, URL,
    showNote: n => notes.push(n), say: t => says.push(t), giveItem: () => {}, SET: { quality: 'high' }, params: new URLSearchParams(''), clockText: () => '21:00', bcPower: () => true, cctvPowered: () => true, bcLive: () => true, lateTimer: f => { f(); return { p: null }; } };
  const run = src => { try { runGame(src.replaceAll('import.meta.url', "'http://127.0.0.1/'"), env); } catch (e) { S.warn.push('상호작용 ' + (e.stack || e).split('\n').slice(0, 3).join(' ')); } };
  const L = GAME.split('\n').filter(l => /^\s*(if \(RBG\) )?lateTimer\(\(\) => \{ try \{ (const n|const L|GUARDLIFE) = (install|SMART)/.test(l)); const w0 = console.warn; console.warn = (...a) => S.warn.push(a.map(x => (x && x.stack ? x.stack.split('\n').slice(0, 3).join(' ') : String(x))).join(' '));
  env.SMART = env.createSmart ? env.createSmart() : null; const seen = []; for (const l of L) { const nm = /(install\w+|SMART\.install)/.exec(l)[1], n0 = S.world.props.length; run(l); seen.push([nm, S.world.props.length - n0]); } console.warn = w0;
  return { ...S, env, P, FL, st, sfx, calls, notes, says, installs: seen };
}
