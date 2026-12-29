// 경비동(당직실 · 관제실 · 열쇠보관실) 장비 · 가구 배치표 — 모델은 assets/models/guard (tools/tex/guard_kit.py) + 교무실 · 교실 세트 재사용
//   좌표 = 월드(바깥 0층). 저사양(igpu) · ?noguard3d 에서는 guardAnnex.js 의 옛 상자 가구가 그대로 나온다
import { placeModels } from './rebuild/models.js?v=572';
const HP = Math.PI / 2, PI = Math.PI, g = n => 'guard/SM_GRD_' + n, r = n => 'room/SM_RM_' + n, s = n => 'staff/SM_STF_' + n;
export const guard3D = () => { try { return !/[?&](igpu|noguard3d)\b/.test(location.search) && JSON.parse(localStorage.getItem('haegyo_set') || '{}').quality !== 'igpu'; } catch (e) { return false; } };
// 모니터 월 화면 자리 (guardAnnex 의 화면 9개): 랙 밑면 y .79 · 첫 줄 가운데 +.27 · 간격 .60 × .52
export const MWALL = Object.freeze({ x: 6.02, y: .79, z: 64.785, w: .456, h: .332, sx: .60, sy: .52, sz: 64.590 });
const box = (x, y, ry) => ({ name: 'cardboard_box_01', x, y, z: 64.55, ry, s: .85 });
export const GUARD_KIT = [
  // ── 관제실: 콘솔 · 모니터 월 · 녹화기 · 장비 함 ──
  { name: g('CONS'), x: 6.025, y: 0, z: 64.36, ry: PI }, { name: g('MWALL'), x: MWALL.x, y: MWALL.y, z: MWALL.z, ry: PI },
  { name: g('VCRS'), x: 5.55, y: .79, z: 64.34, ry: PI }, { name: g('CTRL'), x: 6.30, y: .79, z: 64.11, ry: PI + .06 }, { name: g('RCHG'), x: 6.78, y: .79, z: 64.44, ry: PI },
  { name: s('CUP'), x: 5.60, y: .79, z: 64.00, ry: 2.6 }, { name: s('CLIP'), x: 6.73, y: .79, z: 64.13, ry: PI + .2 }, { name: s('CHAIR'), x: 6.45, y: .02, z: 63.4, ry: .28 },
  { name: g('RKB'), x: 5.262, y: .02, z: 62.86, ry: HP }, { name: g('RKD'), x: 5.532, y: .07, z: 63.148, ry: HP },
  { name: s('CABS'), x: 5.20, y: .02, z: 60.18, ry: HP }, { name: s('BOXES'), x: 5.18, y: 1.92, z: 60.18, ry: HP }, { name: g('CONE'), x: 5.18, y: .02, z: 60.80, ry: .2 },
  { name: g('FRMP'), x: 6.18, y: 1.60, z: 59.762, ry: 0, v: [.86, 1, 1] }, { name: g('LEDG'), x: 7.928, y: .83, z: 63.45, ry: -HP }, { name: g('UNIF'), x: 7.928, y: 1.74, z: 62.20, ry: -HP }, { name: r('AC'), x: 4.962, y: 2.26, z: 63.56, ry: HP },
  // ── 당직실: 근무 책상 · 전화 · 스탠드 · 라디오 · 난로 · 냉장고 ──
  { name: g('GDSK'), x: 5.715, y: .0, z: 67.075, ry: PI }, { name: r('LCD'), x: 5.74, y: .79, z: 67.26, ry: PI }, { name: s('PHONE'), x: 5.12, y: .79, z: 66.76, ry: PI - .35 }, { name: g('LAMP'), x: 6.27, y: .79, z: 67.44, ry: PI + .5 },
  { name: g('RDIO'), x: 5.26, y: .79, z: 67.42, ry: PI - .30 }, { name: s('CHAIR'), x: 5.74, y: .02, z: 66.10, ry: 0 },
  { name: g('GLKO'), x: 5.232, y: .02, z: 65.222, ry: 0 }, { name: g('GLKD'), x: 4.969, y: .085, z: 65.452, ry: 0 },
  { name: g('MFB'), x: 7.80, y: .02, z: 67.02, ry: -HP }, { name: g('MFD'), x: 7.575, y: .05, z: 66.745, ry: -HP }, { name: g('KETL'), x: 7.82, y: .82, z: 67.02, ry: -HP },
  { name: g('HEAT'), x: 7.955, y: .02, z: 66.30, ry: -HP }, { name: g('GSWB'), x: 8.088, y: 1.35, z: 65.35, ry: -HP }, { name: g('WSHF'), x: 7.76, y: 1.70, z: 67.778, ry: PI }, { name: g('INTP'), x: 7.53, y: 1.34, z: 67.778, ry: PI },
  { name: g('WFAN'), x: 5.72, y: 2.20, z: 67.778, ry: PI }, { name: g('WFANB'), x: 5.72, y: 2.20, z: 67.568, ry: PI },
  { name: g('SWF'), x: 4.875, y: 1.004, z: 66.30, ry: -HP }, { name: g('SWS'), x: 4.895, y: 1.046, z: 66.018, ry: -HP },
  // 고증(2008 학교 경비실): 14형 브라운관 TV · 순찰 시계 · 무인경비 조작기 · 방문증 꽂이 · 근무 수칙 액자 · 콘센트
  { name: g('TVST'), x: 6.55, y: .02, z: 65.215, ry: 0 }, { name: g('PTCK'), x: 8.088, y: 1.62, z: 65.76, ry: -HP }, { name: g('ALRM'), x: 6.13, y: 1.42, z: 67.778, ry: PI }, { name: g('VSTR'), x: 5.015, y: 1.0, z: 66.60, ry: HP },
  { name: g('RULF'), x: 8.088, y: 2.02, z: 66.92, ry: -HP }, { name: g('OUTL'), x: 8.088, y: .34, z: 66.60, ry: -HP }, { name: g('OUTL'), x: 6.88, y: .34, z: 64.985, ry: 0 }, { name: g('FLUO'), x: 6.50, y: 2.785, z: 66.40, ry: 0 },
  { name: g('FLUO'), x: 6.40, y: 2.785, z: 62.30, ry: 0 }, { name: g('FLUO'), x: 9.70, y: 2.785, z: 62.30, ry: 0 }, { name: g('NEWS'), x: 7.74, y: .022, z: 62.20, ry: -HP }, { name: g('BROM'), x: 10.80, y: .02, z: 59.765, ry: 0 }, { name: g('SLPR'), x: 8.96, y: .02, z: 63.36, ry: HP + .15 },
  // ── 열쇠보관실: 야전침대 · 작업 탁자 · 선반 3 · 열쇠 걸이판 ──
  { name: g('COT'), x: 8.42, y: .02, z: 63.33, ry: HP }, { name: r('LTBL'), x: 9.5, y: .02, z: 62.0, ry: 0 }, { name: r('STOOL'), x: 8.78, y: .02, z: 61.62, ry: 0 }, { name: g('LOST'), x: 9.5, y: .74, z: 62.60, ry: .12 },
  { name: s('CLIP'), x: 9.36, y: .74, z: 61.85, ry: .4 }, { name: s('CUP'), x: 9.72, y: .74, z: 61.35, ry: 1.1 },
  ...[8.76, 9.74, 10.72].map(x => ({ name: r('RACK'), x, y: .02, z: 64.565, ry: PI, v: [1, 1, .72] })),
  { name: g('GEARA'), x: 8.77, y: 1.21, z: 64.55, ry: PI }, { name: g('GEARB'), x: 9.74, y: 1.21, z: 64.55, ry: PI }, { name: g('GEARC'), x: 10.72, y: 1.21, z: 64.55, ry: PI },
  box(8.53, .255, HP), box(9.02, .255, PI + .06), box(9.48, .255, HP), box(9.98, .255, PI - .08), box(10.42, .255, HP), box(10.94, .255, PI), box(8.50, .735, PI + .08), box(8.92, .735, HP), box(9.74, .735, HP + .06), box(10.46, .735, PI), box(10.90, .735, HP), box(8.68, 1.695, HP), box(10.56, 1.695, PI + .1), box(10.98, 1.695, PI),
  { name: g('KPNL'), x: 11.238, y: 1.50, z: 61.45, ry: -HP },
  // ── 바깥: 문 차양 · 외벽 등 · 방범창 · 실외기 · 차단대 ──
  { name: g('CNPY'), x: 6.975, y: 2.38, z: 67.9, ry: 0 }, { name: g('WLMP'), x: 7.95, y: 2.30, z: 67.9, ry: 0 }, { name: g('WLMP'), x: 4.80, y: 2.42, z: 63.15, ry: -HP }, { name: g('GRIL'), x: 9.75, y: 1.55, z: 59.6, ry: PI },
  { name: 'exterior_aircon_unit', x: 9.35, y: .30, z: 65.25, ry: 0, s: .9 }, { name: g('CONE'), x: 8.55, y: .0, z: 66.55, ry: .3 }, { name: g('BARR'), x: 8.62, y: .0, z: 67.35, ry: HP },
];
// 새로 생긴 충돌 상자 [x1, x2, z1, z2, 높이] (책상 · 냉장고 · 사물함 · 선반 자리는 옛 상자 그대로)
export const GUARD_COLS = [[4.95, 5.56, 62.55, 63.17, 1.64], [7.80, 8.10, 66.08, 66.52, .58], [8.07, 8.78, 62.38, 64.28, .46], [8.60, 8.95, 61.45, 61.79, .46], [8.50, 10.20, 64.95, 65.45, .85], [8.35, 8.90, 66.35, 67.95, .9], [6.29, 6.81, 64.98, 65.43, .9], [7.58, 7.93, 61.98, 62.42, .26]];
export const kit = n => GUARD_KIT.find(m => m.name === g(n));
export function placeGuardKit(parent, col) {
  for (const [x1, x2, z1, z2, h] of GUARD_COLS) col(x1, x2, z1, z2, false, h);
  return placeModels(parent, GUARD_KIT).then(() => parent.traverse(o => { o.userData.dynamic = true; if (o.isInstancedMesh) o.userData.facNew = o.userData.relaid = true; }));
}
