// 앞마당(조회대 · 관중석 · 깃대) · 화단 · 연못 자리표 → 도면용 JSON:  node tools/cad/yard_json.mjs <out.json>   (좌표를 도면에 다시 적지 않는다)
import fs from 'node:fs';
const Y = await import('../../yardPlan.js'), Q = await import('../../pondPlan.js'), S = await import('../../streetPlan.js');
globalThis.document ||= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => null }) };
const L = await import('../../plantPlan.js');
fs.writeFileSync(process.argv[2], JSON.stringify({ PODIUM: Y.PODIUM, RISE: Y.RISE, stairRun: Y.stairRun, FLAGS: Y.FLAGS, STAND: Y.STAND, standBack: Y.standBack, tiers: [...Array(Y.STAND.tiers)].map((_, k) => [Y.tierTop(k), ...Y.tierZ(k)]), bays: Y.bays(), MIC: Y.MIC, LECTERN: Y.LECTERN, BINS: Y.BINS,
  NET: S.NET, BEDS: L.BEDS, HEDGES: L.HEDGES, MOUNDS: L.MOUNDS, CLUMPS: L.CLUMPS,
  POND: { shore: Q.shoreline(.3), LAKE: Q.LAKE, SITE: Q.SITE, DECK: Q.DECK, PAV: Q.PAVILION, BR: Q.BRIDGE, ISLET: Q.ISLET, LAMPS: Q.LAMPS, rocks: Q.rocks(), plants: Q.planting(), depth: Q.DEPTH, half: Q.ROCK.half,
    sec: [...Array(161)].map((_, i) => { const z = -92.4 + i * .08, s = Q.shoreDist(-13, z); return [z, s > 0 ? -Q.DEPTH * (1 - Math.exp(-.85 * s)) : Q.bankY(-13, z), s]; }) } })); process.exit(0);
