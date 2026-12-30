// 과학천문관 재건축 (v574) — 설계 astroPlan.js → CAD → 블렌더 본체(SM_FAC_ASTRO.glb) · 관측 장비(museum_kit.py) 를 게임에 세운다
//   · 골조 · 문 · 계단 · 충돌 = dormBuild.js buildPlan, 회로 · 스위치 · 문짝 = unionBuild.js 공용 함수. 이 파일: 도는 돔 · 적도의 망원경 · 투영실 돔 · 태양계 모형 · 그림 · 표지
//   · 좌표는 astroPlan.js 에만 있다. 상호작용은 astroLife.js, 하늘 그림은 astroSky.js
import * as THREE from './vendor/three.module.js';
import * as PLAN from './astroPlan.js?v=579';
import { buildPlan, planCols, loadShell, signAtlas } from './dormBuild.js?v=579';
import { fitLights, rigDoor } from './unionBuild.js?v=579';
import { cloneModel } from './rebuild/models.js?v=579';
import { artQuads, frontSet } from './facExhibit.js?v=579';
import { poster, board, whiteNote, chalkNote, planNote, domeSky, mountOf, TARGETS } from './astroSky.js?v=579';
const { D, IX, IZ, ZW, ROOMS, room, KIT, ANCHORS, PANEL_AT, META, CHARTS, DOME } = PLAN, PI = Math.PI, HP = PI / 2, FH = D.FH, FL = .012;
export const astroCols = () => planCols(PLAN);
export const RIGGED = /SM_FAC_(HYDD|LPND)$/;   // 여닫는 문짝
// 자료 판(SM_FAC_XPNL) 차례 = 배치표에 적힌 차례 (그림 · 설명은 facExhibit.js SHEETS)
export const PANELS_AT = ['천문관 안내', '태양계', '은하수와 성운', '별자리 지도', '혜성 · 운석', '2008 관측 일지', '천문부 연혁', '페가수스자리', '망원경의 구조'];
export const PLN = { x: -5.71, z: -4.54, r: 2.8, k: .20, y: D.CEIL - 2.8 * .20 - .004 };   // 투영실 납작 돔
// 태양계 모형: 황동 기둥 칼라마다 팔 하나 (수성 → 해왕성). [반지름, 행성 크기, 색, 첫 각도]
export const ORBITS = [[.13, .013, 0x9a8f84, .4], [.18, .019, 0xd9b678, 2.1], [.235, .021, 0x3a74bc, 3.9], [.285, .016, 0xb8502c, 5.2], [.345, .042, 0xc79a6a, 1.2], [.405, .035, 0xdcc48c, 2.9], [.450, .026, 0x9fd0d2, 4.4], [.485, .025, 0x3f62b8, .2]];

function orrery(B) {   // 기둥 둘레로 도는 팔 여덟 + 가운데 해. 게임의 astro_orrery 조사(game.js)가 자식을 하나씩 돌린다
  const k = KIT.find(q => q.t === 'orrery'), piv = new THREE.Group(); piv.name = 'ASTRO_orrery'; piv.userData.dynamic = true; piv.position.set(B.wx(k.x), k.f * FH + FL, B.wz(k.z)); B.g.add(piv);
  const br = B.L.BRASS[0], mk = (g, m, o) => { const q = new THREE.Mesh(g, m); q.castShadow = false; q.receiveShadow = true; o.add(q); return q; }, order = [2, 4, 0, 1, 3, 5, 6, 7];   // 앞의 둘은 저마다 다른 빠르기로, 나머지는 같이 돈다
  const arms = ORBITS.map(([r, s, c, a], i) => { const g = new THREE.Group(); g.userData.dynamic = true; g.rotation.y = a; const y = .957 + (7 - i) * .036, rise = 1.285 - y; mk(new THREE.CylinderGeometry(.0245, .0245, .008, 20), br, g).position.y = y; const arm = mk(new THREE.CylinderGeometry(.0032, .0032, r, 8).rotateZ(HP), br, g); arm.position.set(r / 2, y, 0); mk(new THREE.CylinderGeometry(.0026, .0026, rise - s, 8), br, g).position.set(r, y + (rise - s) / 2, 0); mk(new THREE.SphereGeometry(s, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: .45 }), g).position.set(r, 1.285, 0);
    if (i === 5) mk(new THREE.RingGeometry(s * 1.35, s * 2.1, 32).rotateX(-HP + .4), new THREE.MeshStandardMaterial({ color: 0xcdb88a, roughness: .6, side: THREE.DoubleSide }), g).position.set(r, 1.285, 0); if (i === 2) mk(new THREE.SphereGeometry(.0062, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc8c6be, roughness: .8 }), g).position.set(r + .036, 1.293, 0); return g; });
  for (const i of order) piv.add(arms[i]); const sun = mk(new THREE.SphereGeometry(.052, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffc048, emissive: 0xff8a18, emissiveIntensity: .45, roughness: .4 }), piv); sun.position.y = 1.300; return piv;
}
function planetarium(B) {   // 천체투영실: 천장 아래 납작한 돔 스크린(가을 밤하늘) + 테두리 간접조명
  const { x, z, r, k, y } = PLN, c = document.createElement('canvas'); c.width = 2048; c.height = 512; domeSky(c.getContext('2d'), 2048, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const g = new THREE.SphereGeometry(r, 64, 16, 0, PI * 2, 0, HP); g.scale(1, k, 1); const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }); m.color.setScalar(.10); const q = B.mesh(g, m, x, y, z); q.name = 'ASTRO_dome'; q.receiveShadow = false;
  const nv = B.L.WHITE[0].clone(); nv.color.setHex(0x46557a); nv.roughness = .95; B.L.PLNV = [nv, 2.2];   // 어두운 방에서 테두리만 하얗게 뜨지 않게 남색 무광
  const lo = y - .13; B.cyl(r + .012, r + .012, y - lo + .01, 'PLNV', x, (y + lo) / 2 + .005, z, { seg: 72, open: true }); B.cyl(r + .34, r + .34, D.CEIL - lo, 'PLNV', x, (D.CEIL + lo) / 2, z, { seg: 72, open: true });   // 테두리 · 천장까지 막은 원통
  B.geo(new THREE.RingGeometry(r + .002, r + .34, 72, 1).rotateX(HP), 'PLNV', x, lo, z); const tg = new THREE.RingGeometry(r + .12, r + .22, 72, 1).rotateX(HP); tg.translate(B.wx(x), lo - .004, B.wz(z)); (B.lamps['0|pln'] ||= []).push(tg);   // 아래를 보는 고리 등
}
function telescope(B) {   // 도는 돔과 적도의 망원경: 움직이는 것마다 묶음 하나 (B.g.userData.rigs: dome · shut · ra · dec)
  const F = n => 'fac/SM_FAC_' + n, at = (m, x, y, z) => ({ m: F(m), f: 0, x, z, y, ry: 0 }), R = () => B.g.userData.rigs, pier = FH + DOME.H + 1.10;
  B.models.push({ name: F('DOMB'), x: B.wx(DOME.cx), y: DOME.y, z: B.wz(DOME.cz), ry: 0, s: 1 }, { name: F('SCPM'), x: B.wx(DOME.cx), y: pier, z: B.wz(DOME.cz), ry: 0, s: 1 });
  // 지붕 구멍 안쪽 테: 각진 면의 얼룩이 보이지 않게 매끈한 고리를 한 겹 두른다 (안을 보게 뒤집은 원통)
  { const rim = B.L.WHITE[0].clone(); rim.color.setHex(0xaeb596); rim.roughness = .9; B.L.RIM = [rim, 2.2]; const g = new THREE.CylinderGeometry(3.034, 3.034, .262, 72, 1, true), n = g.attributes.normal, ix = g.index; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), 0, -n.getZ(i)); for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } B.geo(g, 'RIM', DOME.cx, D.H + .129, DOME.cz); }
  const dome = rigDoor(B, 'dome', at('DOMR', DOME.cx, DOME.y, DOME.cz)); dome.name = 'ASTRO_domeR'; const kid = (key, par, model) => { const g = new THREE.Group(); g.userData.dynamic = true; par.add(g); R()[key] = g; cloneModel(model).then(o => g.add(o)).catch(e => console.warn('[천문관]', e && e.message)); return g; };
  kid('shut', dome, F('DOMS')); const polar = new THREE.Group(); polar.userData.dynamic = true; polar.position.set(B.wx(DOME.cx), pier + .42, B.wz(DOME.cz)); polar.rotation.x = -52.5 * PI / 180; B.g.add(polar);
  const ra = kid('ra', polar, F('SCPR')), dec = kid('dec', ra, F('SCTB')); dec.position.set(.30, .215, 0); const m = mountOf(TARGETS[0].ra, TARGETS[0].dec); ra.rotation.y = m.ra; dec.rotation.x = m.dec;
}

export function buildAstro2(B, { LITE = false, exitMat } = {}) {
  const items = buildPlan(B, PLAN, { LITE, rigged: RIGGED }), D2 = D.D / 2;
  fitLights(B, PLAN, 'fac:astro'); for (const k of KIT) if (/PSEA$/.test(k.m)) B.seat(k.x, .5, k.z, k.ry + PI, 'chair');
  B.box(4.4, .42, .06, 'ALU', 0, 3.36, D2 + 2.54); B.box(4.44, .03, .08, 'FRAME', 0, 3.585, D2 + 2.54); B.sign('서린 과학천문관', 'SEORIN SCIENCE & ASTRONOMY HALL', 4.1, .36, 0, 3.36, D2 + 2.575, 0, ['#eef2f8', '#1b2c4c']);
  frontSet(B, { title: '서린고등학교 과학천문관', tw: 6.6, th: .52, ty: 7.84, z: D2 + .06, face: '#e2e6ea', plate: ['과학천문관', -1.9, 1.62, D2 + 2.39], banner: { x: 8.18, y: 3.06, z: D2 + .06, w: 2.5, h: .84, bg: '#1d2f57', bar: '#e2b23c', lines: [['별밤 관측회', .30, .30, '#fdf3cf'], ['누구나 오세요 · 천문부', .64, .15, '#cfdcf2'], ['매주 금요일 저녁 7시', .905, .13, '#1d2436']] } });
  planetarium(B); telescope(B); const orreryPiv = orrery(B);
  // ── 그림: 별자리 액자 일곱 · 큰 별자리판 ──
  const Q = CHARTS.map(([f, x, y, z, ry, n]) => ({ w: .55, h: .75, px: 720, draw: (g, w, h) => poster(g, w, h, n), x: x + .0145 * Math.sin(ry), y: f * FH + y, z: z + .0145 * Math.cos(ry), ry })); { const k = KIT.find(q => q.t === 'sbrd'); Q.push({ w: 1.74, h: 1.14, px: 720, draw: board, x: k.x + .0235 * Math.sin(k.ry), y: k.f * FH + k.y, z: k.z + .0235 * Math.cos(k.ry), ry: k.ry }); }
  artQuads(B, Q, { name: 'charts' });
  // 백판 · 칠판 · 게시판의 글씨 (바탕은 비치게)
  const N = [], note = (k, w, h, z, dy, draw, o = {}) => (N.push({ w, h, px: 460, draw, x: k.x + z * Math.sin(k.ry), y: k.f * FH + k.y + dy, z: k.z + z * Math.cos(k.ry), ry: k.ry, ...o }), N[N.length - 1]), wb = KIT.filter(q => q.t === 'wbrd'), first = note(wb.find(q => !q.v), 2.16, 1.0, .0175, .02, whiteNote); note(wb.find(q => q.v), 1.76, .90, .0175, .02, 0, { same: first }); note(KIT.find(q => q.t === 'chbd'), 1.86, .86, .0175, .015, chalkNote); note(KIT.find(q => q.t === 'notice'), 1.48, .80, .0185, .47, planNote);
  { const m = artQuads(B, N, { name: 'notes', rough: .9 }).material; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; }
  B.panels = KIT.filter(k => k.t === 'xpnl').map((k, i) => ({ label: PANELS_AT[i], x: B.wx(k.x), y: k.f * FH + FL, z: B.wz(k.z), ry: k.ry }));
  // ── 표지: 방 이름 · 층별 안내 · 안전 수칙 · 전기 · 소방 ──
  const S = [], INW = D.LIN + .008, add = (lvl, t, s, w, h, x, y, z, ry, bg, fg) => S.push({ t, s, w, h, x, y: lvl * FH + y, z, ry, bg, fg }), navy = ['#1b2c4c', '#eef2f8'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], w = r => r.x1 + INW, e = r => r.x2 - INW, NB_ = -ZW + D.P / 2 + D.LIN + .006, NI = -ZW - D.P / 2 - INW, SI = -NI, N0 = -IZ + INW;
  for (const r of ROOMS) for (const x of r.door || []) add(r.lvl, r.name, r.id === 'dome' ? '조용히 · 불빛 조심' : '', r.name.length > 7 ? .44 : .36, r.id === 'dome' ? .17 : .12, x + (r.id === 'dome' ? .76 : .71), 1.62, r.n ? NB_ : -NB_, r.n ? 0 : PI, ...navy);
  const lob = room('lob'), eqp = room('eqp'), exh = room('exh'), pln = room('pln'), edu = room('edu'), dome = room('dome'), ctl = room('ctl'), prep = room('prep');
  add(0, '우주 전시실', '태양계 모형 · 운석 · 별자리판', .52, .18, 6.02, 1.72, NB_, 0, ...navy); add(0, '층별 안내', ['2층  천문 교육실 · 관측 돔실', '      관측 준비실 · 장비 점검실', '1층  우주 전시실 · 천체투영실', '      관측 제어실'], .78, .46, w(lob), 1.70, 6.42, HP, ...navy);
  add(0, '관람 시간', ['월 ~ 금 12:30 ~ 17:00', '별밤 관측회 매주 금 19:00', '흐린 날은 투영실에서'], .62, .34, e(lob), 1.80, 4.62, -HP);
  add(0, '천체투영실', '상영 중 출입 자제 · 가을 별자리 (10월)', .70, .18, -3.62, 1.62, NB_, 0, ...navy); add(0, '운석을 만질 때는', '두 손으로 · 자석은 제자리에', .56, .15, 5.13, 1.69, N0, 0); add(0, '이 기둥은 땅까지 이어집니다', '위층 망원경이 흔들리지 않게', .255, .195, DOME.cx - .2535, 1.42 + FL, DOME.cz, -HP, '#c2a25c', '#2a1c10');
  add(0, '주분전반 MP', '3상 4선 380/220V', .30, .10, w(eqp), 2.02, PANEL_AT.MP[1] - .60, HP, ...yel); add(0, '분전반 LP-1', '1층', .30, .08, w(eqp) + .004, 1.94, PANEL_AT['LP-1'][1], HP); add(0, 'P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, w(eqp) + .004, .80, 2.60, HP, ...red); add(0, '비상 연락', ['경비실 100 · 행정실 105', '소방서 119'], .34, .22, w(eqp), 1.62, 1.90, HP);
  add(0, '관측 제어실', ['조작대 전원은 끄지 않습니다', '기록은 매 시간 정각에'], .56, .24, e(ctl), 1.62, 4.10, -HP);
  add(1, '분전반 LP-2', '2층', .30, .08, PANEL_AT['LP-2'][0], 2.02, NB_, 0); for (const [f, x] of PLAN.HYDRANT) add(f, '소화전 · 발신기', '화재 때 누르세요', .44, .10, x, 1.62, NB_, 0, ...red);
  add(1, '돔실에서는', ['손전등은 붉은 것만', '망원경은 두 사람이 함께', '틈새 앞에 서지 않습니다', '마지막 사람이 틈새를 닫습니다'], .66, .42, 6.62, DOME.H + 1.62, NI, PI, ...navy); add(1, '돔 틈새', '위 열기 · 가운데 멈춤 · 아래 닫기', .30, .085, 7.84, DOME.H + 1.30, NI, PI, ...yel); add(1, '난간에 기대지 마세요', '바닥에서 1.6m', .50, .13, 2.95, DOME.H + 1.55, N0, 0, ...yel);
  add(1, '실습 순서', ['① 별자리판 맞추기', '② 북극성 찾기', '③ 망원경 조립 · 겨누기'], .56, .34, e(edu), 1.68, -6.55, -HP); add(1, '피난 안내', ['가운데 계단으로 1층 현관까지', '소화전 · 발신기: 복도 북쪽'], .62, .22, -2.30, 1.62, NB_, 0); add(1, '외투와 담요', '돔실은 난방이 없습니다', .46, .15, e(prep), 1.98, 6.30, -HP);
  signAtlas(B, S);
  B.ready = loadShell(B, META);
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  // 액자(artFrames)가 전시물 · 설비 앞과 돔실 · 투영실 벽에 걸리지 않게
  const no = (x, z, l, r = 1.0) => (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: l * FH + 1.6, r });
  for (const id of ['pln', 'exh', 'eqp', 'ctl', 'dome', 'chk']) { const r = room(id); for (let x = r.x1; x <= r.x2 + .01; x += (r.x2 - r.x1) / Math.ceil((r.x2 - r.x1) / 1.4)) for (let z = r.z1; z <= r.z2 + .01; z += (r.z2 - r.z1) / 4) no(x, z, r.lvl, 1.0); }
  for (const k of KIT) if ((k.c && k.y + k.c[2] > 1.25) || /XPNL|CFRM|CHBD|WBRD/.test(k.m)) no(k.x, k.z, k.f, .95);
  for (const q of S) no(q.x, q.z, q.y > FH ? 1 : 0, .6);
  B.finish();
  return { B, items, anchors: { ...ANCHORS, astro_orrery: [...ANCHORS.astro_orrery, { anim: { type: 'orrery', orreryPiv, t: 0, active: false } }] } };
}
