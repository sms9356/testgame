// 설계 데이터(dormPlan.js · unionPlan.js) → JSON (CAD · 블렌더 입력). node tools/cad/dorm_json.mjs <출력.json> [dorm|union]
import fs from 'node:fs'; import { MODEL_BOUNDS as MB } from '../../modelBounds.js';
const P = await import(`../../${process.argv[3] || 'dorm'}Plan.js`), kit = (P.KIT || P.DORM_KIT).map(k => ({ ...k, b: MB[k.m] || null })), x = {}; for (const k of ['META', 'LIGHTS', 'OUTLETS', 'PANELS', 'PANEL_AT', 'DETECT', 'HYDRANT', 'EXTS', 'EXITS', 'GUIDES', 'EMLS', 'CAMS', 'ROUTE', 'RAILS', 'RAILSW', 'FANS', 'DOME']) if (P[k]) x[k] = P[k];
fs.writeFileSync(process.argv[2], JSON.stringify({ D: P.D, IX: P.IX, IZ: P.IZ, ZW: P.ZW, GX: P.GX, ROOMS: P.ROOMS, CORRS: P.CORRS, WINS: P.WINS, EXTDOORS: P.EXTDOORS, HATCH: P.HATCH, ST: P.ST, KIT: kit, ANCHORS: P.ANCHORS, ...x }));
console.log('rooms', P.ROOMS.length, 'wins', P.WINS.length, 'kit', kit.length, 'no bounds:', [...new Set(kit.filter(k => !k.b && k.m !== 'COL').map(k => k.m))].join(' '));
