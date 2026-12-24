// 큰 홀 건물 설계(gymPlan.js · poolPlan.js · audPlan.js) → JSON (CAD · 블렌더 입력). node tools/cad/hall_json.mjs <gym|pool|aud> <출력.json>
import fs from 'node:fs'; import { MODEL_BOUNDS as MB } from '../../modelBounds.js'; import { hallCols, innerDoors } from '../../hallKit.js';
const [name, file] = process.argv.slice(2), P = await import(`../../${name}Plan.js`), out = {}; for (const [k, v] of Object.entries(P)) if (typeof v !== 'function') out[k] = v;
out.KIT = P.KIT.map(k => ({ ...k, b: MB[k.m] || null })); out.CLS = hallCols(P); out.IDOORS = innerDoors(P.WALLS); fs.writeFileSync(file, JSON.stringify(out));
console.log('rooms', P.ROOMS.length, 'kit', P.KIT.length, 'no bounds:', [...new Set(out.KIT.filter(k => !k.b).map(k => k.m))].join(' '));
