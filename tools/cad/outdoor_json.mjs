// 야외 시설 자리표 → 도면용 JSON:  node tools/cad/outdoor_json.mjs <out.json>   (좌표를 도면에 다시 적지 않는다)
import fs from 'node:fs';
const O = await import('../../outdoorPlan.js'), Y = await import('../../yardPlan.js'), S = await import('../../streetPlan.js');
const rd = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), fac = rd('facilityRebuild.js'), i = fac.indexOf('export const ZONES = {'), a = fac.indexOf('{', i);
const { SITE: CAFE_SITE } = await import('../../cafePlan.js'), G = await import('../../gymPlan.js'), A = await import('../../audPlan.js'), P = await import('../../poolPlan.js');
const Z = new Function('CAFE_SITE', 'GYM_SITE', 'POOL_SITE', 'AUD_SITE', 'return ' + fac.slice(a, fac.indexOf('\n};', a) + 2))(CAFE_SITE, G.SITE, P.SITE, A.SITE), KO = { dorm: '청운학사', union: '학생회관', aud: '대강당', library: '도서관', astro: '과학천문관', hist: '역사관', cafe: '급식실', pool: '수영장', gym: '체육관' };
const old = JSON.parse(rd('tests/fixtures/outdoorSolids.json'));
fs.writeFileSync(process.argv[2], JSON.stringify({ ...Object.fromEntries(['SEJONG', 'ADMIRAL', 'GIRL', 'BOOTH', 'CLOCK', 'ARBOR', 'ARBORS', 'FILL', 'TREES', 'TREE_TAGS', 'PAVE', 'PROPS', 'LABELS', 'REMOVE', 'STONES', 'DONOR', 'KEEP'].map(k => [k, O[k]])),
  feet: O.footprints(), cols: O.outdoorColliders(), hedge: O.sejongHedge(), flowers: O.FLOWERS(), NET: S.NET, LAMPS: S.LAMPS, YARD: Y.FOOT, solids: old.cols, outline: JSON.parse(rd('tools/cad/outdoor_outline.json')),
  B: [...Object.entries(Z).map(([k, q]) => [KO[k] || k, q.cx - q.W / 2, q.cx + q.W / 2, q.cz - q.D / 2, q.cz + q.D / 2]), ['본관', -50, 50, -3.7, 10], ['별관', -32, 26, -30.5, -16], ['매점', 58.66, 68.34, 14.56, 21.44], ['경비실', 5, 14.3, 62, 67.2], ['야구장', 72, 96, -5, 21], ['농구장', 51, 65, -1.5, 13.5], ['테니스장', 49, 65, 28, 48]] })); process.exit(0);
