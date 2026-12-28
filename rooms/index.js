// 본관 · 별관 방 배치표 모음 (v564). 방 하나 = { plan(k, R), decor(C, R, L), plus } — 뼈대는 roomSet.js, 짓는 곳은 rebuild/mainBuilding.js 의 setOf()
//   키: '종류' 또는 'main:종류' · 'annex:종류' (두 건물을 달리 꾸밀 때). SZ = 가구 충돌 크기 [폭, 깊이, 높이]
import office from './office.js?v=566'; import rest from './rest.js?v=566'; import hall from './hall.js?v=566'; import av from './av.js?v=566'; import part1 from './part1.js?v=566'; import part2 from './part2.js?v=566'; import part3 from './part3.js?v=566'; import part4 from './part4.js?v=566'; import lib1 from './lib1.js?v=566'; import lib2 from './lib2.js?v=566'; import srch from './srch.js?v=566'; import living, { KEYS as LIV_KEYS, addLiving } from './living.js?v=566';
export const PACKS = [office, rest, hall, av, part1, part2, part3, part4, lib1, lib2, srch, living];
const all = k => Object.assign({}, ...PACKS.map(p => p[k] || {}));
export const ROOMSETS = all('ROOMS'), ROOM_SZ = all('SZ');
// 생활 소품(living.js)은 이미 짜 둔 방 배치 위에 얹는다: 그 방의 plan 을 감싼다
for (const k of LIV_KEYS) { const s = ROOMSETS[k] || ROOMSETS[k.split(':')[1]]; if (s && s.plan) ROOMSETS[k] = { ...s, plan: addLiving(k, s.plan) }; }
export const ROOM_DATA = { RULES: PACKS.flatMap(p => p.RULES || []), TXT: all('TXT'), MSG: all('MSG'), SEARCH: all('SEARCH'), SEARCH_L: all('SEARCH_L'), more: o => Object.assign({}, ...PACKS.map(p => (p.more ? p.more(o) : {}))) };
