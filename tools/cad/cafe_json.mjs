// 급식실 설계(cafePlan.js) → JSON (CAD · 블렌더 입력). node tools/cad/cafe_json.mjs <출력.json>
import fs from 'node:fs'; import { MODEL_BOUNDS as MB } from '../../modelBounds.js'; import * as P from '../../cafePlan.js';
const out = {}; for (const [k, v] of Object.entries(P)) if (typeof v !== 'function') out[k] = v;
out.KIT = P.KIT.map(k => ({ ...k, b: MB[k.m] || null })); fs.writeFileSync(process.argv[2], JSON.stringify(out));
console.log('rooms', P.ROOMS.length, 'kit', P.KIT.length, 'no bounds:', [...new Set(out.KIT.filter(k => !k.b).map(k => k.m))].join(' '));
