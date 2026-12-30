// 경비실 설계 데이터(guardPlan.js) → 도면용 JSON:  node tools/cad/guard_json.mjs <out.json>   (치수를 도면에 다시 적지 않는다)
import fs from 'node:fs';
const G = await import('../../guardPlan.js'), { SITE, D, TOP, ROOF, LN, ROOMS, WALLS, DOOR, STAY, COUNTER, PAVE, APRON, DESK, CONSOLE, LAMPS, LIGHT_SLOTS, POWER, FIRE, SEAT, SEATS, CCTV_CAM, ROUTES, VIEWS, ANCHORS, AROUND, META, TRANSOM, DRAINS, WIN, SASH, BLINDS, LEAVES } = G;
const KIT = G.KIT.map(k => ({ ...k, fp: G.footprint(k), ys: G.yspan(k) }));
fs.writeFileSync(process.argv[2], JSON.stringify({ SITE, D, TOP, ROOF, LN, ROOMS, WALLS, DOOR, STAY, COUNTER, PAVE, APRON, DESK, CONSOLE, LAMPS, LIGHT_SLOTS, POWER, FIRE, SEAT, SEATS, CCTV_CAM, ROUTES, VIEWS, ANCHORS, AROUND, META, TRANSOM, DRAINS, WIN, SASH, BLINDS, LEAVES, KIT, leaf: G.leafRect(true) }));
