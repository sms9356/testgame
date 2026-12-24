// 본관 지하 계단실 설계(b1Stair.js) → JSON (CAD · 블렌더 입력). node tools/cad/b1stair_json.mjs <출력.json>
import fs from 'node:fs'; import { MODEL_BOUNDS as MB } from '../../modelBounds.js'; import * as P from '../../b1Stair.js';
const out = {}; for (const [k, v] of Object.entries(P)) if (typeof v !== 'function') out[k] = v;
const leaf = s => ({ m: P.DOOR.m, x: P.DOOR.x + s * P.DOOR.lw, y: P.S.BOT, z: P.DOOR.z, ry: 0, f: 0, v: [-s, 1, 1], t: 'leaf' });   // 닫힌 방화문 두 짝 (그늘 굽기 · 도면용)
out.KIT = [...P.KIT.map(k => ({ f: 0, ...k, y: k.y - .012 })), leaf(-1), leaf(1)].map(k => ({ ...k, b: MB[k.m] || null }));   // y: 본체 스크립트가 마감 두께 12mm 를 더하므로 미리 뺀다
out.WALKS = P.walks().map(({ h, ...w }) => ({ ...w, y1: h(0, w.z1 + 1e-4), y2: h(0, w.z2 - 1e-4) })); out.COLS = P.cols(); out.EXTRA = { CEIL: 3.35, FH: 3.6 };
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log('kit', out.KIT.length, 'cols', out.COLS.length, 'no bounds:', [...new Set(out.KIT.filter(k => !k.b).map(k => k.m))].join(' '));
