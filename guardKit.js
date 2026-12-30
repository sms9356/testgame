// 경비실 가구 · 장비 배치표 — 자리는 guardPlan.js 의 KIT 한 곳에서 온다. 모델은 assets/models/guard (tools/tex/guard_kit.py · guard_kit2.py) + 교무실 · 교실 세트 재사용
//   y0 = 놓는 높이(바닥 .02 포함) · zone = 바깥 / 근무실 / 뒷방 (보일 때만 그린다) · deco = 낮은 화질에서 빼는 장식
import { KIT, D, LN, SASH, BLINDS, LEAVES, LAMPS, SITE, FIRE, kitOf, colliders } from './guardPlan.js?v=577';
import { placeModels } from './rebuild/models.js?v=577';
const g = n => 'guard/SM_GRD_' + n;
export const isLite = () => { try { return /[?&](igpu|noguard3d)\b/.test(location.search) || JSON.parse(localStorage.getItem('haegyo_set') || '{}').quality === 'igpu'; } catch (e) { return false; } };
export const guard3D = () => true;   // 새 경비실은 화질과 상관없이 한 벌 — 낮은 화질은 장식(deco)만 뺀다
// 모니터 월 화면 자리: 랙 밑면 y · 첫 줄 가운데 +.27 · 간격 .60 × .52 (북쪽 벽에 붙어 화면이 +z 를 본다)
const mw = kitOf('mwall'); export const MWALL = Object.freeze({ x: mw.x, y: mw.y, z: mw.z, w: .456, h: .332, sx: .60, sy: .52, sz: +(mw.z + .195).toFixed(3) });
// 글씨만 있는 칸 · 부품 모형(PIN · PEX)에 함께 구운 것 · 다른 곳이 그리는 것 · 코드로 움직이는 것은 여기서 놓지 않는다
const SKIP = /^(KLOG|CAL|ROSTER|CONTACT|VLOG|LSW|EQBOX|PANEL|NAMEPL|NOTICE|METER|KEYCAB|FIRE_receiver)$/, GLTF = /^(wall_clock|korean_fire_extinguisher_01|exterior_aircon_unit)$/, DECO = /_(BARR|CONE|CUP|CLIP|BICY|BROM|SLPR|LOWT|NEWS|OUTL)$/;
const zoneOf = (x, z, ext) => ext ? 'ext' : x > LN.a + .04 ? 'back' : 'office';
const row = (name, k, o = {}) => ({ name, x: k.x, y: k.y, z: k.z, ry: k.ry || 0, ...(k.v ? { v: k.v } : k.s ? { s: k.s } : {}), ...o });
const own = KIT.filter(k => !SKIP.test(k.m) && !GLTF.test(k.m)).map(k => { const ext = k.on === 'ext' || !!k.ext, onWall = ext || k.on === 'w'; return row(k.m, { ...k, y: +(k.y + (onWall ? 0 : D.FL)).toFixed(3) }, { id: k.id, zone: zoneOf(k.x, k.z, ext), deco: DECO.test(k.m) || k.id === 'cone2' }); });
const mfb = kitOf('fridge'), fan = kitOf('fan');
export const GUARD_KIT = [...own,
  { name: g('MFD'), x: +(mfb.x - .275).toFixed(3), y: .05, z: +(mfb.z + .225).toFixed(3), ry: 0, zone: 'back' },              // 냉장고 문짝 (원점 = 경첩)
  { name: g('WFANB'), x: +(fan.x - .21).toFixed(3), y: fan.y, z: fan.z, ry: fan.ry, zone: 'office' },                        // 선풍기 날개
  row(g('SASH'), SASH, { zone: 'ext' }), ...BLINDS.map(b => ({ name: g('BLND'), x: b.x, y: b.y, z: b.z, ry: b.ry, v: b.s, zone: 'ext' })),
  ...LEAVES.filter(l => l.id !== 'dMain').map(l => row(l.m, l, { zone: 'back' })), row(g('KCAB'), kitOf('keycab'), { zone: 'back' }),
  ...LAMPS.filter(l => l.kind === 'tube').map(l => ({ name: g('FLUO'), x: l.x, y: 2.72, z: l.z, ry: l.ry, zone: zoneOf(l.x, l.z) })),
  { name: 'fac/SM_FAC_EXLD', ...FIRE.exit, y: FIRE.exit.y - .11, z: FIRE.exit.z - .013, id: 'exitLight', zone: 'office' }, { name: 'fac/SM_FAC_EMLT', ...FIRE.emerg, id: 'emergLight', zone: 'office' },   // 출입문 위 피난구유도등 · 비상등 (빛나는 판은 rebuild/exitPanel.js)
  { name: g('PIN'), x: SITE.cx, y: 0, z: SITE.cz, ry: 0, zone: 'office' }, { name: g('PEX'), x: SITE.cx, y: 0, z: SITE.cz, ry: 0, zone: 'ext' }];
// 그리기 횟수 줄이기: small = 멀리서는 안 보이는 책상 위 · 벽 소품, wall = 외벽에 붙어 안에서는 안 보이는 것
const SMALL = /_(PHONE|RDIO|CUP|CLIP|RCHG|CTRL|CPNL|VCRS|ALRM|INTP|PTCK|VSTR|GSWB|HEAT|WFANB?|EMLT|LAMP|PIN)$/, WALL = /_(GLOB|WLMP|MAIL|GRIL|BROM|BICY|PEX)$/;
for (const m of GUARD_KIT) m.sub = m.zone === 'office' && SMALL.test(m.name) ? 'small' : m.zone === 'ext' && WALL.test(m.name) ? 'wall' : m.zone;
// 실사 소품 (world.js model 로 놓아 조사 글 · 중복 정리가 예전처럼 따라온다)
export const GUARD_PROPS = KIT.filter(k => GLTF.test(k.m)).map(k => row(k.m, k, { id: k.id, y: k.ext ? .285 : k.on === 'w' ? k.y : D.FL }));
export const kit = n => GUARD_KIT.find(m => m.name === g(n)), kitId = id => GUARD_KIT.find(m => m.id === id);
// 충돌 상자: 벽 · 온돌(올라선다) · 창구 선반 · 가구
export const GUARD_COLS = Object.freeze(colliders());
export function placeGuardKit(zones, col) {
  for (const [x1, x2, z1, z2, o] of GUARD_COLS) o.wall ? col(x1, x2, z1, z2, true) : col(x1, x2, z1, z2, false, o.h);
  const lite = isLite(), flag = o => { o.userData.dynamic = true; if (o.isInstancedMesh) o.userData.facNew = o.userData.relaid = true; };
  return Promise.all(Object.keys(zones).map(z => placeModels(zones[z], GUARD_KIT.filter(m => m.sub === z && !(lite && m.deco))).then(() => zones[z].traverse(flag))));
}
