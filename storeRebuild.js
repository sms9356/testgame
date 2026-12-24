// 학우매점 리디자인 (게임판): Blender 목업 v2 → 구역 5개 GLB (assets/models/store/store_<zone>.glb)
//   구역: facade(건물 껍데기 · 간판 · 차양 · 셔터 · 문) · sales(판매장) · counter(계산대 · 컵라면 구석) · back(창고 · 직원 공간) · yard(마당)
//   · GLB = 모양 · UV · 정점색(COLOR_0) · 재질 묶음 이름(g_*)만, 이미지 없음 — 재질은 여기서 만든다 (E6: 투명 하나 · 가산 하나)
//   · 노드 이름 = <구역>[_d]__<묶음>. _d = 작은 소품 (10m LOD). 구역마다 묶음별로 이미 합쳐져 있다 (E4 정적 묶음)
//   · 실내 구역은 20m 안(또는 안에 있을 때)만, 작은 소품은 10m 안만, 바깥은 40m 밖이면 상자 대역 하나 (E4)
//   · 2048 아틀라스 2장(라벨 · 인쇄물)은 다가갈 때(45m) 불러온다, iGPU 는 1024 (E5)
//   · 조명: 새 동적 광원 없음. 냉장고 · 깜빡이는 관은 캠퍼스 조명 풀 후보(fac)로 15m 안에서만 슬롯을 빌린다 (그림자 없음 · iGPU 는 발광만) (E1)
//   · 전원: 분전반 모델(powerGrid)에 「학우매점」 분전반 → 냉장고 · 형광등 · 온장고 · POS 부하. 정전이면 꺼진다 (E7)
//     나트륨 보안등은 외등 회로(경비실 차단기 · 광센서)를 따르고 정전에도 켜 둔다 (사용자 결정)
//   좌표: GLB 좌표 + (63.5, 0, 18) = 게임 좌표
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

export const STORE_DIR = 'assets/models/store/';
export const STORE_ZONES = ['facade', 'sales', 'counter', 'back', 'yard'];
export const STORE_ORIGIN = { x: 63.5, y: 0, z: 18 };
export const STORE_BOUNDS = { x1: 58.66, x2: 68.34, z1: 14.56, z2: 21.44 };   // 바깥벽 바깥면
export const YARD_BOUNDS = { x1: 56.1, x2: 69.6, z1: 21.44, z2: 25.6 };
export const LOD = { interior: 20, detail: 10, exterior: 40, atlas: 45, lightSlot: 15, lod1: 12 };   // lod1: 무거운 소품(의자 · 병 상자 · 벤치)은 12m 밖에서 <구역>_l1__ 노드로
export const FL = .15;   // 실내 바닥 높이

// 출입문: 양개 유리문 · 바깥으로 1.45 rad 고정 (0.9 rad 이면 문짝 끝 사이 0.58m — 회의 E2 불합격 → 사용자 승인으로 1.45)
export const DOOR = { angle: 1.45, hingeZ: 21.32, hinges: [62.73, 64.27], leaf: .77, thick: .045 };
export function doorLeafBoxes(angle = DOOR.angle) {
  const c = Math.cos(angle), s = Math.sin(angle), h = DOOR.thick / 2;
  return DOOR.hinges.map((hx, i) => { const dir = i === 0 ? 1 : -1, tx = hx + dir * c * DOOR.leaf, tz = DOOR.hingeZ + s * DOOR.leaf;
    return { x1: Math.min(hx, tx) - h, x2: Math.max(hx, tx) + h, z1: DOOR.hingeZ, z2: tz + h, door: true }; });
}
// 두 문짝 사이 빈 폭 (충돌 상자 기준)
export function doorClearance(angle = DOOR.angle) { const [a, b] = doorLeafBoxes(angle); return b.x1 - a.x2; }

// 충돌 상자 (E2 · 목업 평면도와 같은 값) — h: 그 높이 아래만 막음 (낮은 가구)
const WALLS = [
  { x1: 58.66, x2: 68.34, z1: 14.56, z2: 14.8 }, { x1: 58.66, x2: 58.9, z1: 14.8, z2: 21.44 }, { x1: 68.1, x2: 68.34, z1: 14.8, z2: 21.44 },
  { x1: 58.9, x2: 62.7, z1: 21.2, z2: 21.44 }, { x1: 64.3, x2: 68.1, z1: 21.2, z2: 21.44 },
  { x1: 58.9, x2: 59.8, z1: 16.6, z2: 16.72 }, { x1: 60.7, x2: 62.75, z1: 16.6, z2: 16.72 }, { x1: 63.65, x2: 63.95, z1: 16.6, z2: 16.72 },
  { x1: 60.85, x2: 60.95, z1: 14.8, z2: 16.6 }, { x1: 63.85, x2: 63.95, z1: 14.8, z2: 16.6 },
];
const FURN = [
  { x1: 65.5, x2: 68.1, z1: 19.42, z2: 20.08, h: 1.0, k: 'counter' }, { x1: 60.3, x2: 62.5, z1: 18.05, z2: 18.85, h: 1.45, k: 'gondola' },
  { x1: 62.52, x2: 62.88, z1: 18.2, z2: 18.7, h: .7, k: 'waste' }, { x1: 58.9, x2: 59.34, z1: 18.35, z2: 21.0, k: 'snackWall' },
  { x1: 58.9, x2: 59.67, z1: 16.85, z2: 18.15, k: 'fridge' }, { x1: 59.6, x2: 61.2, z1: 20.45, z2: 21.08, h: .9, k: 'freezer' },
  { x1: 67.5, x2: 68.1, z1: 15.0, z2: 17.6, h: 1.1, k: 'ramenBar' }, { x1: 64.6, x2: 66.9, z1: 14.8, z2: 15.42, h: 1.05, k: 'cabinet' },
  { x1: 63.98, x2: 64.42, z1: 15.0, z2: 16.45, k: 'ramenRack' }, { x1: 59.0, x2: 60.8, z1: 14.85, z2: 15.35, k: 'shelf' },
  { x1: 59.07, x2: 59.53, z1: 15.99, z2: 16.31, h: .9, k: 'crates' }, { x1: 60.19, x2: 60.85, z1: 15.74, z2: 16.1, h: .62, k: 'boxes' },
  { x1: 61.1, x2: 62.3, z1: 14.82, z2: 15.41, h: .95, k: 'sink' }, { x1: 62.5, x2: 63.8, z1: 14.82, z2: 15.41, h: .97, k: 'table' },
];
// 정면 동쪽 (배치 감사 후속): 분리수거함은 동쪽 벽 옆으로 · 동쪽 파라솔 · 의자는 통로 남쪽으로 — 출입문 → 동편 대로가 곧은 2m+ 통로 (STORE_WALKWAY)
const YARD = [
  { x1: 59.05, x2: 60.55, z1: 21.8, z2: 22.15, h: .47, k: 'bench' }, { x1: 57.8, x2: 58.6, z1: 21.8, z2: 22.6, h: .58, k: 'crates' },
  { x1: 56.7, x2: 57.9, z1: 22.4, z2: 23.6, k: 'parasolW' }, { x1: 67.1, x2: 68.3, z1: 23.75, z2: 24.95, k: 'parasolE' },
  { x1: 68.4, x2: 68.92, z1: 19.98, z2: 21.0, h: .8, k: 'bins' }, { x1: 68.4, x2: 68.7, z1: 16.8, z2: 17.6, h: 1.25, k: 'ac' },
  { x1: 65.92, x2: 66.08, z1: 25.37, z2: 25.53, k: 'sodiumPole' },
];
export const STORE_COLLIDERS = [...WALLS, ...FURN, ...YARD, ...doorLeafBoxes()];
export const POOL_FENCE = { x1: 49, x2: 65, z1: 27.94, z2: 28.06 };   // v562: 옛 수영장 담 자리 → 테니스장 북쪽 펜스 (이름은 그대로)
export const ZONE_D = { x1: 60.6, x2: 66.4, z1: 21.9, z2: 24.8 };      // 「매점 앞」 빈터: 충돌 상자 없음
export const STORE_WALKWAY = { x1: 64.3, x2: 69.3, z1: 21.44, z2: 23.6 };  // 문 칸 동쪽 → 동편 대로(x 69.3) · 진입로(z 21.2~23.6) 중 앞벽 바깥: 충돌 상자 · 소품 없음 (폭 2.16m)
export const WEST_PARASOL = { x: 57.3, z: 23.0 };                     // 예전 (56.8, 24.5) — 담장과 겹치던 것

// 게임 기준점 (위치 고정)
export const CANTEEN_COUNTER = { x: 66.7, z: 20.5, y: 1.15, r: 2.3 };
export const CASSETTE_SPOTS = [{ x: 66.4, z: 19.75 }, { x: 67.6, z: 15.6 }];   // 아이디는 시나리오팀 (story.js · game.js) 몫
export const COUNTER_PRIO = -.4;   // E3: 카세트 · 장부 · 온장고 등 다른 조사 지점이 계산대(A)보다 먼저 (findInteract 점수에 더함)
// 조사 지점 (시나리오팀 storeExamine.js 가 읽는다) — y = 바닥(지면 0)에서의 높이, r = 조사 반경
export const STORE_ANCHORS = Object.freeze({
  clock: Object.freeze({ x: 66.55, y: 2.1, z: 15.05, r: 1.6 }),        // 9시 40분에 멈춘 벽시계 (북벽, 수납장 위)
  ledger: Object.freeze({ x: 66.04, y: 1.12, z: 19.85, r: 1.4 }),      // 외상 장부 (계산대 위 받침)
  steamer: Object.freeze({ x: 67.7, y: 1.35, z: 19.8, r: 1.4 }),       // 호빵 온장고
  fridgeDoor: Object.freeze({ x: 59.85, y: 1.2, z: 17.8, r: 1.4 }),    // 덜 닫힌 오른쪽 냉장고 문
  priceDigit: Object.freeze({ x: 67.88, y: .2, z: 19.1, r: 1.3 }),     // 가격판에서 떨어진 '7' (계산대 안쪽 바닥)
  staffRadio: Object.freeze({ x: 63.62, y: 1.05, z: 15.05, r: 1.3 }),  // 직원 공간 라디오
  broth: Object.freeze({ x: 67.78, y: .5, z: 17.35, r: 1.2 }),         // 컵라면 국물통 (주변 소리)
  shutter: Object.freeze({ x: 61.0, y: 1.6, z: 21.6, r: 1.5 }),        // 반쯤 내린 서쪽 창 셔터 (주변 소리)
});
// 물건 윗면 (카세트가 바닥에 놓이지 않게 — 모델이 늦게 와서 광선이 못 맞을 때)
export const STORE_SURFACES = [
  { x1: 65.5, x2: 68.1, z1: 19.42, z2: 20.08, y: FL + .9 }, { x1: 67.5, x2: 68.1, z1: 15.0, z2: 17.6, y: FL + 1.05 }, { x1: 64.6, x2: 66.9, z1: 14.82, z2: 15.42, y: FL + .9 },
];
export function surfaceAt(x, z) { const s = STORE_SURFACES.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2); return s ? s.y : null; }

// 조명 풀 후보 (fac: 캠퍼스 시설 등) — 새 PointLight 를 만들지 않는다
export const STORE_LAMPS = [
  { id: 'fridge', x: 59.95, y: 1.4, z: 17.5, kind: 'on', color: 0xcdeef2, dist: 4.5, gain: .5 },   // 청록 · 7m 이던 빛이 천장까지 닿아 조명맵(냉장고 청록)과 겹쳤다 → 옅게 · 가깝게
  { id: 'tube', x: 66.5, y: 3.15, z: 19.6, kind: 'flick', color: 0xd6e8ff, dist: 9, gain: .7 },
];
export const STORE_LOADS = [['fridge', 'lamp'], ['tube', 'lamp'], ['steamer', 'lamp'], ['pos', 'console']];

// 재질 묶음 → 전원 부하 (발광 · 빛 번짐)
const EMIS_LOAD = { emisF: 'fridge', emisT: 'tube', emisS: 'steamer', glowS: 'steamer', emisP: 'pos', emisN: 'sodium', glowN: 'sodium' };
const EMIS_GAIN = { emisF: 1.1, emisT: 1.3, emisS: 1.4, emisP: 1.1, emisN: 2.4, glowS: 1.4, glowN: 4.5 };
const TX_ROUGH = { brick_map: .9, extconc_map: .92, tfloor_map: .42, ceil_map: .9, plaster_map: .85, shutter_map: .55, greymetal_map: .5, varnish_map: .55, timber_map: .85, d2_tex_paint_map: .7, rust_map: .8, paintmetal_map: .6, d2_th102_wood_edge_BaseColor: .75 };
// PBR (품질 기준: 모든 면에 albedo · normal · roughness · AO): 타일 텍스처의 짝 (assets/tex) · 정점색 소품의 디테일
// 리모델 v543 (Flow 도면 · 구상도): 바닥은 낡은 타일 → 회색 테라조 (같은 UV · 같은 묶음 이름, 그림만 바꿈)
const TX_SRC = { tfloor_map: 'terrazzo_map' };
const TX_PBR = { brick_map: ['brick_normal', 'brick_rough'], extconc_map: ['extconc_normal', 'extconc_rough'], tfloor_map: ['terrazzo_normal', 'terrazzo_rough'], ceil_map: ['ceil_normal', 'ceil_rough'],
  plaster_map: ['plaster_normal', 'plaster_rough'], shutter_map: ['shutter_normal', 'bc_metal_rough'], greymetal_map: ['bc_metal_normal', 'bc_metal_rough'], varnish_map: ['varnish_normal', 'varnish_rough'],
  timber_map: ['timber_normal', 'paint_rough'], d2_tex_paint_map: ['d2_tex_paint_normal', 'd2_tex_paint_rough'], rust_map: ['rust_normal', 'rust_rough'], paintmetal_map: ['paintmetal_normal', 'bc_metal_rough'],
  d2_th102_wood_edge_BaseColor: ['d2_th102_wood_edge_Normal', 'd2_th102_wood_edge_Roughness'] };
const DETAIL = { plain: ['paint_normal', 'paint_rough', .45], plainM: ['bc_metal_normal', 'bc_metal_rough', .35] };   // 상자 투영 UV (1m) · 무채색 때 grime_map
// 굽기 (Blender Cycles · 둘째 UV): AO + 모서리 마모 + 먼지 (모든 구역) · 형광등 조명맵 (실내)
export const BAKE_ZONES = ['sales', 'counter', 'back', 'facade', 'yard'];
export const LM_ZONES = ['sales', 'counter', 'back'];
export const LM_GAIN = 1.1;
export const SLOT_LM = .6;   // 형광등이 조명 풀 슬롯(동적 광원)을 빌린 동안 조명맵 세기 배율 — 굽힌 형광등 빛과 같은 빛이 두 번 더해지지 않게
// 차양 (인쇄물 아틀라스 칸 · glTF UV): 밑에서 볼 때 줄무늬가 보이도록 양면 + 천 투과광 (밤에는 외등 · 보안등 빛이 비쳐 드는 정도)
export const AWNING_UV = { u0: 0, u1: .5, v0: .195, v1: .3205 };
export const AWNING_GLOW = { night: .3, day: .14 };
const TX_METAL = { greymetal_map: .35, shutter_map: .3, paintmetal_map: .3, rust_map: .4 };

// 노드 이름 → { zone, detail, group }
export function parseNode(name) { const m = /^([a-z]+)(_d|_l1)?__(.+)$/.exec(name || ''); return m ? { zone: m[1], detail: m[2] === '_d', lod1: m[2] === '_l1', group: m[3] } : null; }
// 12m LOD: LOD1 짝이 있는 묶음은 가까우면 LOD0, 멀면 LOD1 (dist: 마당 소품은 마당까지, 나머지는 건물까지)
export function lodPick(lod1, hasL1, dist) { return lod1 ? dist >= LOD.lod1 : !hasL1 || dist < LOD.lod1; }
// 점과 직사각형 사이 거리 (바닥 평면)
export function distRect(x, z, r) { const dx = Math.max(r.x1 - x, 0, x - r.x2), dz = Math.max(r.z1 - z, 0, z - r.z2); return Math.hypot(dx, dz); }
// 구역 · 소품 보이기 규칙 (E4) — d: 매점 건물까지 거리, dy: 마당까지 거리
export function zoneVisible(zone, detail, d, dy) {
  if (zone === 'facade') return d < LOD.exterior;
  if (zone === 'yard') return detail ? dy < LOD.detail : dy < LOD.exterior;
  return detail ? d < LOD.detail : d < LOD.interior;
}
// 깜빡이는 관 (죽어 가는 안정기): 대개 켜짐 · 가끔 두세 번 끊김 (결정적 — 시간만으로)
export function flickVal(t) {
  const k = Math.floor(t * 7), r = Math.sin(k * 12.9898) * 43758.5453 % 1, ph = (t * 7) % 1;
  if (Math.abs(r) > .88) return ph < .4 ? .15 : ph < .55 ? .7 : .2;
  if (Math.abs(r) > .8) return .55 + .45 * ph;
  return .96 + .04 * Math.sin(t * 50);
}

export function installStoreRebuild(ctx) {
  const { O, F0, world } = ctx; const eng = ctx.engine ? ctx.engine() : null;
  const igpu = ctx.igpu || (() => false), elec = ctx.elec || (() => null);
  // 1) 충돌 · 조사 지점 · 조명 풀 후보 (동기)
  F0.col.push(...STORE_COLLIDERS.map(c => ({ ...c, store: true })));
  const counter = { kind: 'robj', k: 'canteen_counter', t: 'campus', floor: 0, ...CANTEEN_COUNTER, prio: COUNTER_PRIO, label: '학우매점 계산대 금전등록기 · 호빵 온장고 조사하기' };
  world.props.push(counter);
  const tubeLoad = { userData: { v: 1 } };   // 조명 풀이 lp.mat.userData.v 로 깜빡임을 읽는다
  const lamps = STORE_LAMPS.map(l => ({ x: l.x, y: l.y, z: l.z, kind: l.kind, fac: true, store: l.id, color: l.color, dist: l.dist, gain: l.gain, off: true, mat: l.id === 'tube' ? tubeLoad : undefined, room: 'store' }));
  const extL = world.campusDesign && world.campusDesign.lights; if (extL) extL.push(...lamps);

  // 2) 그룹 · 원거리 대역 (40m 밖: 벽돌 상자 + 지붕 + 차양 띠 — 정점색 한 메시)
  const root = new THREE.Group(); root.name = 'STORE_rebuild'; root.position.set(STORE_ORIGIN.x, STORE_ORIGIN.y, STORE_ORIGIN.z); root.userData.dynamic = true; O.add(root);
  root.userData.p6Box = { x0: STORE_BOUNDS.x1, x1: STORE_BOUNDS.x2, z0: STORE_BOUNDS.z1, z1: STORE_BOUNDS.z2, H: 4.2, doors: [{ x: (DOOR.hinges[0] + DOOR.hinges[1]) / 2, z: STORE_BOUNDS.z2, y: 0 }] };   // 성능 6차 실내 컬링: 매점 안이면 바깥 · 다른 건물을 줄인다
  const proxy = (() => {
    const parts = [[9.68, 3.4, 6.88, 0, 1.7, -.2, 0x7e4a3a], [10.4, .44, 7.6, 0, 3.62, -.1, 0x5c5e5a], [9.8, .5, 1.2, 0, 2.62, 3.85, 0x3f6a55], [4.5, .66, .12, 0, 3.45, 4.0, 0xd8d4c4]];
    const gs = parts.map(([w, h, d, x, y, z, c]) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); const col = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; });
    const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const g of gs) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); C.set(g.attributes.color.array, o); o += g.attributes.position.array.length; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); m.name = 'STORE_proxy'; m.visible = false; m.userData.dynamic = true; root.add(m); return m;
  })();

  // 3) 재질 (묶음마다 하나 · 아틀라스는 자리 표시 텍스처를 먼저 두고 다가가면 이미지만 바꾼다 — 셰이더 재컴파일 없음)
  const placeholder = c => { const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (cv) { cv.width = cv.height = 4; const g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 4, 4); }
    const t = new THREE.Texture(cv || undefined); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; if (cv) t.needsUpdate = true; return t; };
  const ATLAS = { labels: placeholder('#9a9488'), print: placeholder('#8c8a82') }; ATLAS.labels.userData.text = ATLAS.print.userData.text = true; let atlasState = 'none';
  const txCache = new Map();
  const tileTex = (name, data = false, dir = 'assets/tex/') => { const key = dir + name; if (txCache.has(key)) return txCache.get(key); const t = typeof document === 'undefined' ? new THREE.Texture() : new THREE.TextureLoader().load(dir + name + '.webp'); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; txCache.set(key, t); return t; };
  const pbr = (m, nrm, rgh, ns) => { if (nrm) { m.normalMap = tileTex(nrm, true); m.normalScale.set(ns, ns); } if (rgh) { m.roughnessMap = tileTex(rgh, true); m.roughness = Math.min(1, m.roughness / .6); } return m; };
  const MATS = new Map();
  function groupMat(g) {
    if (MATS.has(g)) return MATS.get(g);
    let m;
    if (g === 'labels' || g === 'print') { m = new THREE.MeshStandardMaterial({ map: ATLAS[g], vertexColors: true, roughness: g === 'labels' ? .5 : .7 }); if (g === 'labels') { m.normalMap = tileTex('labels_n', true, STORE_DIR); m.normalMap.wrapS = m.normalMap.wrapT = THREE.ClampToEdgeWrapping; m.normalScale.set(.8, .8); } }   // 과자 봉지 구김
    else if (g.startsWith('tx_')) { const n = g.slice(3), pp = TX_PBR[n] || []; m = pbr(new THREE.MeshStandardMaterial({ map: tileTex(TX_SRC[n] || n), vertexColors: true, roughness: TX_ROUGH[n] ?? .7, metalness: TX_METAL[n] ?? 0 }), pp[0], pp[1], .8); }
    else if (g === 'plainM') m = pbr(new THREE.MeshStandardMaterial({ map: tileTex('grime_map', false, STORE_DIR), vertexColors: true, roughness: .35, metalness: .65 }), ...DETAIL.plainM);
    else if (g === 'trans') m = new THREE.MeshStandardMaterial({ map: ATLAS.print, vertexColors: true, transparent: true, depthWrite: false, roughness: .12, metalness: .1, side: THREE.DoubleSide });   // E6: 유리 · 김 서린 유리 · 과자 데칼 · 얼룩 = 재질 하나
    else if (g.startsWith('glow')) m = new THREE.MeshBasicMaterial({ map: ATLAS.print, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide });
    else if (g.startsWith('emis')) m = new THREE.MeshBasicMaterial({ map: g === 'emisP' ? ATLAS.print : null, vertexColors: true });
    else m = pbr(new THREE.MeshStandardMaterial({ map: tileTex('grime_map', false, STORE_DIR), vertexColors: true, roughness: .62 }), ...DETAIL.plain);
    m.name = 'store-' + g; if (EMIS_GAIN[g]) { m.userData.gain = EMIS_GAIN[g]; m.color.setScalar(EMIS_GAIN[g]); }
    MATS.set(g, m); return m;
  }
  // 구역 굽기 재질: 묶음 재질을 구역마다 복제해 aoMap(+lightMap) 을 둘째 UV 로 · AO 를 직접광에도 일부 · 모서리 마모 · 먼지
  const bakeTex = (z, k) => { const t = tileTex('bake_' + z + '_' + k, k === 'ao', STORE_DIR); t.channel = 1; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t; };
  let lmScale = {}; const ZMATS = [];
  if (typeof fetch !== 'undefined' && typeof document !== 'undefined') fetch(STORE_DIR + 'bake_scale.json').then(r => r.json()).then(j => { lmScale = j; }).catch(() => {});
  const AWN = { value: AWNING_GLOW.night }; let awnN = null;
  function wear(m, ao, awn = false) {
    if (eng && eng.webgpu && eng.W && eng.TSL) {   // WebGPU: 노드 재질 (onBeforeCompile 없음)
      const T = eng.TSL, n = new eng.W.MeshStandardNodeMaterial();
      for (const k of ['map', 'vertexColors', 'roughness', 'metalness', 'normalMap', 'roughnessMap', 'aoMap', 'lightMap', 'lightMapIntensity', 'transparent', 'depthWrite', 'side', 'opacity', 'name']) n[k] = m[k];
      n.color.copy(m.color); n.normalScale.copy(m.normalScale);
      const A = T.texture(ao, T.uv(1)); let c = T.materialColor.rgb.mul(T.mix(T.float(1), A.r, .45)); c = T.mix(c, c.mul(1.45).add(.05), A.g.mul(.5)); c = T.mix(c, T.vec3(.4, .38, .34), A.b.mul(.3));
      n.colorNode = T.vec4(c, T.materialColor.a);
      if (awn) { awnN = awnN || T.uniform(AWN.value); const u = T.uv(), A = AWNING_UV; n.emissiveNode = c.mul(T.step(u.x, A.u1).mul(T.step(A.v0, u.y)).mul(T.step(u.y, A.v1))).mul(awnN); }
      n.userData = m.userData; return n;
    }
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_AOMAP\n{ vec3 wz = texture2D( aoMap, vAoMapUv ).rgb; diffuseColor.rgb *= mix( 1.0, wz.r, 0.45 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.45 + 0.05, wz.g * 0.5 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.40, 0.38, 0.34 ), wz.b * 0.3 ); }\n#endif'); };
    if (awn) {   // 차양: 천 투과광 (아틀라스의 차양 칸만)
      const A = AWNING_UV, f = x => x.toFixed(4), ob = m.onBeforeCompile;
      m.onBeforeCompile = sh => { ob(sh); sh.uniforms.uAwn = AWN; sh.fragmentShader = 'uniform float uAwn;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n#ifdef USE_MAP\nif ( vMapUv.x < ${f(A.u1)} && vMapUv.y > ${f(A.v0)} && vMapUv.y < ${f(A.v1)} ) totalEmissiveRadiance += diffuseColor.rgb * uAwn;\n#endif`); };
    }
    m.customProgramCacheKey = () => awn ? 'storeWearAwn' : 'storeWear'; return m;
  }
  function zoneMat(g, z) {
    const key = g + '@' + z; if (MATS.has(key)) return MATS.get(key);
    const base = groupMat(g); if (!base.isMeshStandardMaterial || !BAKE_ZONES.includes(z)) return base;
    let m = base.clone(); const ao = bakeTex(z, 'ao'); m.aoMap = ao; m.aoMapIntensity = 1;
    if (LM_ZONES.includes(z)) { m.lightMap = bakeTex(z, 'lm'); m.lightMapIntensity = 0; }
    const awn = g === 'print' && z === 'facade'; if (awn) m.side = THREE.DoubleSide;   // 차양은 한쪽 면(아래)만 있었다 → 위 · 아래 모두
    m.name = 'store-' + key; m = wear(m, ao, awn); m.userData = { zone: z, lm: LM_ZONES.includes(z) }; MATS.set(key, m); if (m.userData.lm) ZMATS.push(m); return m;
  }
  const PHM = new Map();
  function phMat(m, g) {   // 병 상자는 노랑으로 (원본 회색 × 색) · 텍스처 이방성
    const key = g + ':' + m.uuid; if (PHM.has(key)) return PHM.get(key);
    const n = /crate/.test(g) ? m.clone() : m; if (n !== m) n.color.setHex(0xf0c040);
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (n[k]) n[k].anisotropy = 8;
    PHM.set(key, n); return n;
  }
  const meshes = [];   // { mesh, zone, detail, lod1, group }
  const hasL1 = new Set();   // LOD1 짝이 있는 <구역>__<묶음>
  function adopt(gltf) {
    const list = []; gltf.scene.traverse(o => { if (o.isMesh) list.push(o); });
    for (const o of list) {
      const info = parseNode(o.name) || parseNode(o.parent && o.parent.name); if (!info) continue;
      if (info.group.startsWith('ph_')) o.material = phMat(o.material, info.group);   // Poly Haven CC0 소품: GLB 의 PBR 재질 (albedo · normal · ARM) 그대로
      else o.material = o.geometry && o.geometry.attributes.uv1 ? zoneMat(info.group, info.zone) : groupMat(info.group); o.castShadow = false; o.receiveShadow = !info.group.startsWith('glow') && !info.group.startsWith('emis'); o.userData.dynamic = true;
      if (info.group === 'trans') o.renderOrder = 2; else if (info.group.startsWith('glow')) o.renderOrder = 3;
      o.updateMatrixWorld(true); const m = o; m.removeFromParent(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
      if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (info.group.startsWith('ph_fanblade')) { const g = m.geometry; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); m.position.copy(c); fans.push(m); }   // 천장 선풍기 날개: 허브 중심으로 돌린다
      m.name = 'STORE_' + o.name; root.add(m); meshes.push({ mesh: m, ...info }); if (info.lod1) hasL1.add(info.zone + '__' + info.group);
    }
  }
  const fans = [];   // 리모델 v543 천장 선풍기 날개 (store_remodel.glb)
  const loaded = new Set(); let loading = 0;
  function loadZone(z) {
    if (loaded.has(z) || typeof document === 'undefined') return; loaded.add(z); loading++;
    new GLTFLoader().load(STORE_DIR + 'store_' + z + '.glb', g => { loading--; adopt(g); applyPower(true); }, undefined, e => { loading--; console.warn('[store glb]', z, e && e.message); });
  }
  function loadAtlases(small) {
    if (typeof document === 'undefined') return; atlasState = small ? 'small' : 'big'; const sz = small ? 1024 : 2048;
    for (const k of ['labels', 'print']) new THREE.ImageLoader().load(`${STORE_DIR}${k}_${k === 'labels' && !small && ctx.fine && ctx.fine() ? 4096 : sz}.webp`, img => { const t = ATLAS[k]; t.dispose(); t.image = img; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; });   // dispose: 자리 표시 4px 로 이미 올라간 GPU 텍스처는 크기를 못 바꾼다 (texStorage) → 지우고 새로 올림
  }
  // 바깥(간판 · 차양 · 마당)은 바로, 실내 구역은 가까워지면 불러온다
  loadZone('facade'); loadZone('yard'); loadZone('props'); loadZone('remodel');   // remodel: 리모델 v543 소품 (Blender · 천장 선풍기)

  // 4) 전원 (E7): 분전반 모델에 매점 분전반 · 회로 · 부하
  let gridDone = false;
  function hookGrid() {
    const E = elec(); if (!E || !E.grid || gridDone) return; gridDone = true;
    try { const G = E.grid; G.panel('store', { label: '학우매점 분전반', bld: 'store' }); G.circuit('store:light', { panel: 'store', kind: 'light', label: '학우매점 전등 · 냉장고 · 온장고 · POS' });
      for (const [id, kind] of STORE_LOADS) G.load('store:' + id, { circuit: 'store:light', kind, ref: id });
      if (G.circuits.has('ext:street')) G.load('store:sodium', { circuit: 'ext:street', kind: 'streetLight', ref: 'sodium' }); } catch (e) { console.warn('[store grid]', e); }
  }
  const power = { fridge: true, tube: true, steamer: true, pos: true, sodium: true };
  function readPower() {
    const E = elec(), G = E && E.grid, bo = ctx.blackout ? ctx.blackout() : false;
    for (const [id] of STORE_LOADS) power[id] = G && G.loads.has('store:' + id) ? G.loadOn('store:' + id) : !bo;
    // 나트륨등: 외등 회로의 차단기 · 광센서만 따른다 (정전에도 켜짐 — 사용자 결정)
    const ext = E && E.byId && E.byId.get('ext:street'); power.sodium = ext ? ext._lv !== false : (ctx.dark ? ctx.dark() : true);
  }
  let lastKey = '';
  function applyPower(force) {
    const key = STORE_LOADS.map(([id]) => +power[id]).join('') + +power.sodium;
    if (!force && key === lastKey) return; lastKey = key;
    for (const [g, m] of MATS) { const ld = EMIS_LOAD[g]; if (!ld) continue; const on = power[ld]; if (g.startsWith('glow')) { for (const e of meshes) if (e.group === g) e.mesh.visible = on && e.mesh.userData.zoneOn !== false; }
      else m.color.setScalar(on ? m.userData.gain : .05); }
  }

  // 5) 매 프레임
  let t = 0, slow = 0;
  const st = { d: 1e9, dy: 1e9, visible: 0, tris: 0 };
  function tick(dt, P) {
    t += dt; if (!P) return;
    const d = P.floor === 0 ? distRect(P.x, P.z, STORE_BOUNDS) : 1e9, dy = P.floor === 0 ? distRect(P.x, P.z, YARD_BOUNDS) : 1e9; st.d = d; st.dy = dy;
    if (d < LOD.interior + 15) for (const z of ['sales', 'counter', 'back']) loadZone(z);
    if (d < LOD.atlas && atlasState === 'none') loadAtlases(igpu());
    if (atlasState === 'small' && !igpu() && d < LOD.atlas) loadAtlases(false);
    proxy.visible = d >= LOD.exterior && P.floor === 0;
    let vis = 0;
    for (const e of meshes) { const on = zoneVisible(e.zone, e.detail, d, dy) && lodPick(e.lod1, hasL1.has(e.zone + '__' + e.group), e.zone === 'yard' ? dy : d); e.mesh.userData.zoneOn = on; const g = e.group, ld = EMIS_LOAD[g];
      e.mesh.visible = on && !(g.startsWith('glow') && ld && !power[ld]); if (e.mesh.visible) vis++; }
    st.visible = vis;
    for (let i = 0; i < fans.length; i++) if (fans[i].visible && power.tube) fans[i].rotation.y -= dt * (4.2 + i * .6);   // 선풍기: 전등 회로 (정전이면 멈춤)
    // 깜빡이는 관 (발광 + 조명 풀 세기)
    const v = power.tube ? (ctx.noFlicker && ctx.noFlicker() ? 1 : flickVal(t)) : 0; tubeLoad.userData.v = v;
    const tm = MATS.get('emisT'); if (tm) tm.color.setScalar(power.tube ? tm.userData.gain * Math.max(.08, v) : .05);
    // 조명 풀 슬롯: 15m 안 · 전원 · iGPU 아님 (E1)
    const ig = igpu();
    for (const l of lamps) { const on = power[l.store] && !ig && P.floor === 0 && Math.hypot(l.x - P.x, l.z - P.z) < LOD.lightSlot; l.off = !on; }
    const lmMax = Math.max(1e-6, ...Object.values(lmScale), 0), slotK = lamps.some(l => l.store === 'tube' && !l.off) ? SLOT_LM : 1;   // 형광등 조명맵: 전원 · 깜빡임 · 슬롯 겹침 (구역 사이 밝기 비율은 굽기 배율)
    for (const m of ZMATS) m.lightMapIntensity = power.tube && lmMax > 1e-5 ? LM_GAIN * slotK * (lmScale[m.userData.zone] || 0) / lmMax * Math.max(.05, v) : 0;
    AWN.value = ctx.dark && !ctx.dark() ? AWNING_GLOW.day : AWNING_GLOW.night; if (awnN) awnN.value = AWN.value;
    if ((slow -= dt) <= 0) { slow = .5; hookGrid(); readPower(); applyPower(false); fixTapes(); }
  }
  // 카세트가 모델보다 먼저 놓여 바닥(0)에 떨어졌으면 물건 윗면으로 올린다
  function fixTapes() {
    for (const q of world.props) { if (q.kind !== 'tape' || q.floor !== 0 || q._storeY) continue; const y = surfaceAt(q.x, q.z); if (y == null) continue;
      q._storeY = true; if (q.visMesh && q.visMesh.position.y < y - .05) { q.visMesh.position.y = y + .002; q.y = y + .1; } }
  }
  return {
    root, meshes, lamps, counter, power, stats: st, tick, loadZone, mats: MATS,
    drawables: () => meshes.filter(e => e.mesh.visible).length + (proxy.visible ? 1 : 0),
    tris: () => meshes.reduce((a, e) => a + (e.mesh.geometry.index ? e.mesh.geometry.index.count : e.mesh.geometry.attributes.position.count) / 3, 0),
  };
}
