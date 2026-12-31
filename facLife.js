// 역사관 · 과학천문관 생활 상호작용을 한 번에 붙인다 (v574 재건축): 자리 · 글 · 동작은 건물마다 histLife.js / histText.js · astroLife.js / astroText.js 에 있다
import { installHistLife } from './histLife.js?v=581';
import { installAstroLife } from './astroLife.js?v=581';
// o.zones { hist, astro } · o.circuit(건물 id, 회로 이름) → 전기가 살아 있는가
export function installFacLife({ zones, circuit = () => true, ...o }) { let n = 0; for (const [id, install] of [['hist', installHistLife], ['astro', installAstroLife]]) n += install({ ...o, Z: zones[id], elec: z => circuit(id, z) }); return n; }
