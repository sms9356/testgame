// 생활 소품 확장 1차 (시범 10종 · 본관 1층) — 목록(CATALOG) · 자리(placeFloor1) · 검사(validateCandidate) · 글씨(TEXT)를 나눠 둔 데이터 주도 배치
//   · 순수 장식: [E] 조사 · 소지품 · 저장 · 임무와 무관하고 충돌 상자를 만들지 않는다. 새 조명 0.
//   · 자리는 모두 mainBuilding 의 방 치수(실측)에서 나온다. 모르는 자리는 SCAN_REQUIRED, 다른 물건 · 조사 지점과 겹치면 건너뛰고 이유를 남긴다 (기존 물건을 밀어내지 않는다).
//   · 모델은 rebuild/models.js placeModels 가 종류마다 InstancedMesh 하나로, 글씨 · 사진은 캔버스 세 장(드로콜 3)으로 그린다 — 모델 텍스처에 글씨를 굽지 않아 문구를 언제든 고칠 수 있다.
//   · 저사양(igpu) 프리셋이거나 주소에 ?nodecor60 이 있으면 통째로 빠지고 예전 모습(상자 서류철 · 층별 안내도)으로 돌아간다.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { classInfo, weekDuty } from './rebuild/classData.js?v=579';

const item = (assetId, name, sizeMeters, type, verdict, minimumDistance, o = {}) => ({ assetId, name, modelPath: `decor/SM_DEC_${assetId}`, sizeMeters, type, rotation: 'yaw', variants: 1, collisionMode: 'none', interactMode: 'none', enabledQuality: ['low', 'mid', 'high', 'ultra'], sourceLicense: 'original', verdict, minimumDistance, ...o });
export const CATALOG = Object.fromEntries([   // sizeMeters: 너비 · 깊이 · 높이
  item('C05', '학급 활동 사진 코너', [.55, .03, .42], 'wall', 'NEW', 2),
  item('C03', '학생 가방', [.32, .18, .43], 'surface', 'VARIANT', .4, { variants: 3 }),
  item('B01', '학급 당번표 프레임', [.32, .03, .45], 'wall', 'VARIANT', 2),
  item('B02', '월별 행사 게시 띠', [1.0, .02, .30], 'wall', 'VARIANT', 8),
  item('B04', '층별 사진 안내판', [.70, .04, .50], 'wall', 'VARIANT', 20),
  item('A04', '학교 신문 유리함', [.80, .12, 1.0], 'wall', 'NEW', 20),
  item('D02', '결재함 3단', [.34, .25, .24], 'surface', 'NEW', 3),
  item('D01', '교무부 문서철', [.24, .28, .34], 'surface', 'VARIANT', .5, { variants: 2, modelPath: 'decor/SM_DEC_D01A', variantPaths: ['decor/SM_DEC_D01A', 'decor/SM_DEC_D01B'] }),
  item('D05', '학교 연혁 책자 · 봉투', [.28, .21, .03], 'surface', 'NEW', 3),
  item('I01', '보건 기록함', [.30, .22, .24], 'surface', 'NEW', 5),
].map(c => [c.assetId, c]));
export const BAG_TINT = [0x2a3654, 0x2b2c30, 0x5a2226];   // 남색 · 검정 · 자주 (천 텍스처에 곱한다)

// 한 줄 검사: 'CANDIDATE' 만 놓는다. anchor = { x, y, z (실측 원점), box: { x1,x2,y1,y2,z1,z2 } (물건 중심이 있을 수 있는 범위) }
export function validateCandidate(row, catalog, roomAnchors, occupiedIds) {
  if (occupiedIds.has(row.instanceId)) return 'DUPLICATE_ID';
  if (!catalog[row.assetId]) return 'ASSET_NOT_FOUND';
  const a = (roomAnchors[row.roomId] || {})[row.anchorId]; if (!a || ![a.x, a.y, a.z].every(Number.isFinite)) return 'SCAN_REQUIRED';
  const o = row.localOffset; if (!Array.isArray(o) || o.length !== 3 || !o.every(Number.isFinite) || !Number.isFinite(row.yawRadians)) return 'INVALID_OFFSET';
  const b = a.box; if (b) { const p = [a.x + o[0], a.y + o[1], a.z + o[2]], e = 1e-6; if (p[0] < b.x1 - e || p[0] > b.x2 + e || p[1] < b.y1 - e || p[1] > b.y2 + e || p[2] < b.z1 - e || p[2] > b.z2 + e) return 'INVALID_OFFSET'; }
  return 'CANDIDATE';
}
const footprint = (assetId, x, y, z, yaw) => { const [w, d, h] = CATALOG[assetId].sizeMeters, wall = CATALOG[assetId].type === 'wall', c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2, cx = wall ? x + Math.sin(yaw) * d / 2 : x, cz = wall ? z + Math.cos(yaw) * d / 2 : z;
  return { x1: cx - hx, x2: cx + hx, z1: cz - hz, z2: cz + hz, y1: wall ? y - h / 2 : y, y2: wall ? y + h / 2 : y + h }; };
const hit = (a, b, m = 0) => a.x1 < b.x2 + m && a.x2 > b.x1 - m && a.y1 < b.y2 + m && a.y2 > b.y1 - m && a.z1 < b.z2 + m && a.z2 > b.z1 - m;

// 배치 모음: 자리(anchor)를 등록하고 행(row)을 검사해 통과한 것만 모델 · 글씨로 내보낸다
export function createDecorSet({ building = 'main', floor = 0 } = {}) {
  const anchors = {}, occupied = new Set(), rows = [], skipped = [], models = [], quads = [], boxes = [];
  const S = { anchors, rows, skipped, models, quads, boxes, building, floor,
    anchor(roomId, anchorId, a) { (anchors[roomId] = anchors[roomId] || {})[anchorId] = a; return S; },
    place(assetId, roomId, anchorId, { offset = [0, 0, 0], yaw = 0, variant = 0, tint = null, text = [], keep = [] } = {}) {
      const row = { instanceId: `${building}/${floor + 1}F/${roomId}/${anchorId}/${assetId}`, buildingKey: building, floorKey: floor + 1, roomId, anchorId, assetId, localOffset: offset, yawRadians: yaw, variantSeed: variant };
      const v = validateCandidate(row, CATALOG, anchors, occupied); if (v !== 'CANDIDATE') { skipped.push({ ...row, reason: v }); return null; }
      const a = anchors[roomId][anchorId], x = a.x + offset[0], y = a.y + offset[1], z = a.z + offset[2], fp = footprint(assetId, x, y, z, yaw);
      const block = keep.find(k => hit(fp, k, k.m || 0)) || boxes.find(k => hit(fp, k)); if (block) { skipped.push({ ...row, reason: 'OCCUPIED:' + (block.id || '?') }); return null; }
      const c = CATALOG[assetId], path = c.variantPaths ? c.variantPaths[variant % c.variantPaths.length] : c.modelPath;
      occupied.add(row.instanceId); rows.push(row); boxes.push({ ...fp, id: row.instanceId }); models.push({ name: path, x, y, z, ry: yaw, ...(tint != null ? { tint } : {}) });
      for (const t of text) quads.push({ ...t, px: x, py: y, pz: z, yaw });   // t: { cell, x, y, z, w, h, up?, tilt? } — 물건 기준 좌표
      return row; } };
  return S;
}

// ── 본관 1층 자리 (rooms = mainBuilding layout, 모두 건물 로컬 m) ──
//   ctx: { rooms: [{ name, x1, x2, z1, z2, kind }], zN(복도 북벽 면), y0, wallS(복도 남벽 면 z), points: 조사 지점 [{x,y,z}], corr8: v571 새 교실문 · 복도 창이 켜져 있으면 true (없으면 옛 자리) }
export function placeFloor1(S, ctx) {
  const { rooms, zN, y0, wallS, corr8 } = ctx, PI = Math.PI, by = n => rooms.find(r => r.name === n);
  const near = (ctx.points || []).map(p => ({ id: 'point', x1: p.x, x2: p.x, z1: p.z, z2: p.z, y1: p.y, y2: p.y, m: .55 }));   // 조사 지점 둘레는 비운다
  const cls = rooms.filter(r => r.kind === 'class');
  cls.forEach((r, i) => { const id = r.name;
    // C05: 뒷벽 게시판(z2 − 1 까지)과 창 쪽 모서리 사이 빈 벽 .87m
    S.anchor(id, 'rear_wall_end', { x: r.x2 - .0125, /* 벽 마감(12mm) 앞 — 예전엔 액자가 반쯤 묻혔다 */ y: y0 + 1.9, z: r.z2 - .5, box: { x1: r.x2 - .02, x2: r.x2 + .01, y1: y0 + 1.6, y2: y0 + 2.1, z1: r.z2 - .56, z2: r.z2 - .44 } });
    S.place('C05', id, 'rear_wall_end', { yaw: -PI / 2, variant: i % 2, text: [{ cell: 'photo' + i % 2, x: 0, y: 0, z: .0135, w: .494, h: .364 }], keep: near });
    // B01: (v571 새 문) 뒷문 틀(x1 + 8.25)과 뒤 모서리 사이 빈 벽 / (?nocorr8) 앞문과 복도 쪽 고창(x1 + 2.4) 사이 빈 벽 — 스위치는 문 반대쪽(x1 + .42)이라 가리지 않는다 · z1 + .012 = 미장 면 (벽 속에 묻히면 종이가 안 보인다)
    S.anchor(id, 'front_door_side', { x: r.x1 + (corr8 ? 8.45 : 2.03), y: y0 + 1.5, z: r.z1 + .012, box: { x1: r.x1 + (corr8 ? 8.30 : 1.88), x2: r.x1 + (corr8 ? 8.60 : 2.2), y1: y0 + 1.3, y2: y0 + 1.6, z1: r.z1 + .01, z2: r.z1 + .02 } });
    S.place('B01', id, 'front_door_side', { variant: i, text: [{ cell: 'duty' + i, x: 0, y: 0, z: .0072, w: .28, h: .41 }], keep: near });
  });
  // B02: (v571 새 창) 창틀(2.58m) 위 벽 / (?nocorr8) 복도 사물함(1.22m) 위 · 고창(1.6m) 아래 띠 벽 — 서쪽 날개 1-2 · 동쪽 날개 1-4 앞
  for (const n of ['1-2', '1-4']) { const r = by(n); if (r) S.anchor(n, 'corridor_strip', { x: (r.x1 + r.x2) / 2, y: y0 + (corr8 ? 2.80 : 1.405), z: wallS, box: { x1: r.x1 + 3.3, x2: r.x2 - 3.3, y1: y0 + (corr8 ? 2.775 : 1.38), y2: y0 + (corr8 ? 2.825 : 1.43), z1: wallS - .02, z2: wallS + .01 } });
    S.place('B02', n, 'corridor_strip', { yaw: PI, text: [{ cell: 'months', x: 0, y: 0, z: .0092, w: .97, h: .262 }], keep: near }); }
  // B04: 예전 층별 안내도(교무실 뒷문 맞은편 북벽)가 있던 바로 그 자리에 사진판으로 바꿔 건다
  { const o = by('office'); if (o) S.anchor('office', 'floor_guide', { x: o.x2 - 3.15, y: y0 + 1.5, z: zN, box: { x1: o.x2 - 3.25, x2: o.x2 - 3.05, y1: y0 + 1.45, y2: y0 + 1.6, z1: zN - .01, z2: zN + .02 } });
    S.place('B04', 'office', 'floor_guide', { text: [{ cell: 'guide', x: 0, y: 0, z: .0305, w: .668, h: .468 }], keep: near }); }
  // A04: 중앙 현관 북벽 (복도로 나가는 큰 개구부 동쪽 옆 빈 벽 · 정문으로 들어오면 마주 보인다) — 서벽은 교가 액자 자리라 비워 둔다
  { const h = by('hall'); if (h) S.anchor('hall', 'north_wall', { x: h.x2 - 1.07, y: y0 + 1.45, z: h.zn, box: { x1: h.x2 - 1.2, x2: h.x2 - .9, y1: y0 + 1.4, y2: y0 + 1.5, z1: h.zn - .01, z2: h.zn + .02 } });
    S.place('A04', 'hall', 'north_wall', { text: [{ cell: 'news', x: 0, y: 0, z: .0135, w: .70, h: .90 }], keep: near }); }
  const o = by('office'); if (o) {
    // D02: 행정실 ㄱ자 책상 옆 날개 (n21 교무수첩이 있는 앞 책상은 비워 둔다)
    S.anchor('office', 'admin_side_desk', { x: o.x1 + .42, y: y0 + .76, z: o.z2 - 2.15, box: { x1: o.x1 + .35, x2: o.x1 + .7, y1: y0 + .75, y2: y0 + .77, z1: o.z2 - 2.3, z2: o.z2 - 1.4 } });
    S.place('D02', 'office', 'admin_side_desk', { yaw: PI / 2, text: [0, 1, 2].map(k => ({ cell: 'tray' + (2 - k), x: 0, y: .006 + k * .078 + .011, z: .1246, w: .13, h: .022 })), keep: near });
    // D05: 가운데 긴 탁자의 남쪽(복도 쪽) 끝 — 테이프 증거가 놓인 가운데에서 1.7m
    const mx = (o.x1 + 2.2 + o.x2 - 2.6) / 2; S.anchor('office', 'meeting_table', { x: mx + .2, y: y0 + .77, z: o.z1 + 3.25, box: { x1: mx - .35, x2: mx + .35, y1: y0 + .76, y2: y0 + .78, z1: o.z1 + 2.2, z2: o.z1 + 3.6 } });
    S.place('D05', 'office', 'meeting_table', { yaw: PI / 2 + .25, text: [{ cell: 'history', x: .043, y: .0297, z: -.006, w: .148, h: .198, up: true, spin: -.10 }], keep: near });
    // D01: 직원 책상 16자리 (상자 서류철이 있던 자리 그대로)
    [[o.x1 + 2.2, 'W'], [o.x2 - 2.6, 'E']].forEach(([px, a]) => [[o.z1 + 2.6, 'S'], [o.z1 + 6.4, 'N']].forEach(([pz, b]) => { for (const dz of [-1, 1]) for (const dx of [-1, 1]) {
      const x = px + dx * .62, z = pz + dz * .37, sx = dz > 0 ? 1 : -1, k = (dx > 0 ? 1 : 0) + (dz > 0 ? 2 : 0), v = (k + (a === 'E' ? 1 : 0) + (b === 'N' ? 1 : 0)) % 2, key = `desk_${a}${b}${k}`, ax = x + sx * .47, az = z - dz * .2;
      S.anchor('office', key, { x: ax, y: y0 + .74, z: az, box: { x1: x - .6 + .12, x2: x + .6 - .12, y1: y0 + .73, y2: y0 + .75, z1: Math.min(az, z), z2: Math.max(az, z) } });
      S.place('D01', 'office', key, { yaw: dz > 0 ? 0 : PI, variant: v, text: [-.082, -.002, .078].map((q, i) => ({ cell: 'spine' + (v * 3 + i), x: q, y: .34 * .64, z: .1418, w: .048, h: .1 })) }); } }));
  }
  // I01: 보건실 유리 약품장 위 (증거인 보건 일지가 놓인 책상과 떨어뜨려 헷갈리지 않게 · 빈 양식만)
  { const n = by('nurse'); if (n) { S.anchor('nurse', 'cabinet_top', { x: n.x1 + .29, y: y0 + 1.9, z: n.z1 + .85, box: { x1: n.x1 + .2, x2: n.x1 + .35, y1: y0 + 1.88, y2: y0 + 1.93, z1: n.z1 + .7, z2: n.z1 + 2.3 } });
    S.place('I01', 'nurse', 'cabinet_top', { yaw: PI / 2, text: [{ cell: 'health', x: 0, y: .104, z: .1142, w: .098, h: .032 }], keep: near }); } }
  return S;
}
// C03: 책상 옆 고리 (교실 책상 배치가 정하는 자리 — mainBuilding deskClutter 가 부른다)
export function placeBag(S, roomId, key, { x, y, z, side, h1, tilt = 0 }) {
  S.anchor(roomId, key, { x, y, z }); const v = Math.min(2, (h1 * 3) | 0);
  const r = S.place('C03', roomId, key, { yaw: side > 0 ? 0 : Math.PI, variant: v, tint: BAG_TINT[v] }); if (r) S.models[S.models.length - 1].rz = tilt; return r;
}

// ── 글씨 · 사진 세 장 (한 변 1024 이하 — 텍스처 예산 vramBudget.js 이 큰 장부터 반씩 줄여 글씨가 뭉개지던 것): 0 교실 · 1 복도 · 2 현관 · 교무실 · 보건실 ──
export const PAGES = [[1024, 678], [1024, 790], [1024, 830]];
export const CELLS = {   // [쪽, x, y, w, h]
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['duty' + i, [0, i * 205, 0, 204, 299]])), photo0: [0, 0, 301, 511, 376], photo1: [0, 513, 301, 511, 376],
  guide: [1, 0, 0, 728, 510], months: [1, 0, 512, 1024, 277],
  news: [2, 0, 0, 600, 771], history: [2, 604, 0, 252, 337], tray0: [2, 860, 0, 160, 27], tray1: [2, 860, 30, 160, 27], tray2: [2, 860, 60, 160, 27], health: [2, 860, 92, 160, 52], ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['spine' + i, [2, 604 + (i % 3) * 118, 340 + (i / 3 | 0) * 245, 116, 242]])) };
const DESIGN = { duty: [256, 375], months: [1444, 390], guide: [768, 538] };   // 그림을 그린 기준 크기 (칸 크기에 맞춰 줄여 그린다)
export const TEXT = {
  duty: { title: '학급 당번표', rows: ['주번', '우유 급식', '칠판 · 분필', '분리수거', '화분 물 주기', '출석부 · 통신문'], foot: '매주 월요일 조회 때 바뀝니다' },
  months: { title: '2008학년도 2학기 월별 행사', list: [['9월', ['학급 임원 선출', '동아리 발표 준비']], ['10월', ['서린제 15~17일', '체육대회 24일', '수학여행 28~30일 (2학년)']], ['11월', ['수능 13일 (3학년)', '교내 독서 감상문 시상']], ['12월', ['2학기 기말고사', '겨울방학식']]] },
  photo: [['우리 반 이야기', ['가을 소풍', '체육 시간', '도서실 봉사']], ['함께한 하루', ['서린제 준비', '점심시간', '교정 청소']]],
  news: { name: '서린고 신문', sub: '학교 신문반 · 2008년 10월호', head: '서린제 10월 15일 막 오른다', deck: '사흘 동안 강당과 본관 4층 복도에서', body: ['올해 서린제가 15일부터 17일까지 열린다.', '사진부와 미술부는 본관 4층 복도에', '작품을 걸고, 밴드부는 강당 무대에 선다.', '학급마다 부스를 하나씩 맡아 준비 중이다.'], side: ['체육대회 24일 운동장에서', '학우매점 가을 새 메뉴', '도서실 새 책 60권 들어와', '아침 등굣길 자전거 조심'] },
  spine: ['교무 일지', '공문철', '수업 계획', '학사 일정', '회의록', '비품 대장'], tray: ['기 안', '검 토', '완 결'], history: ['학교 연혁', '1968 – 2008', '서린고등학교'], health: ['보건 기록', '빈 양식'],
};
const PHOTOS = [['photo_autumn_2006', 'photo_gym_2005', 'photo_library_2008'], ['photo_seorinje_2007', 'photo_classroom_2006', 'photo_spring_1999']];
const GUIDE_PHOTOS = [['본관', 'photo_aerial_campus'], ['도서실', 'photo_library_2008'], ['체육관', 'photo_gym_2005']];
const F = 'sans-serif', PEN = '"Nanum Pen Script",cursive,sans-serif';

function drawPage(page, g, img, names) {
  const at = (k, fn) => { const [pg, x, y, cw, ch] = CELLS[k]; if (pg !== page) return; const [w, h] = DESIGN[k.replace(/\d$/, '')] || [cw, ch]; g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.translate(x, y); g.scale(cw / w, ch / h); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; fn(w, h); g.restore(); };
  const ph = (n, x, y, w, h) => { const im = img[n]; if (im) { const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); } else { g.fillStyle = '#8d8a80'; g.fillRect(x, y, w, h); } };
  const grain = (w, h, n, a) => { for (let i = 0; i < n; i++) { const r = Math.abs(Math.sin(i * 91.7 + w) * 43758.5453) % 1, q = Math.abs(Math.sin(i * 37.3 + h) * 24634.6345) % 1; g.fillStyle = `rgba(${i % 2 ? '60,45,20' : '255,250,235'},${a})`; g.fillRect(r * w, q * h, 2, 2); } };
  // 학급 당번표 (반마다 명렬이 다르다 · 주번은 칠판에 적힌 두 명과 같다)
  for (let i = 0; i < 5; i++) at('duty' + i, (w, h) => { const T = TEXT.duty, ci = classInfo(1, i + 1), st = ci.students, d = weekDuty(ci); g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#23507e'; g.fillRect(0, 0, w, 46); g.fillStyle = '#fff'; g.font = `bold 24px ${F}`; g.fillText(`${ci.key} ${T.title}`, w / 2, 32);
    T.rows.forEach((t, k) => { const y = 54 + k * 47; g.fillStyle = k % 2 ? '#efe9d6' : '#fbf8ee'; g.fillRect(8, y, w - 16, 44); g.strokeStyle = '#b8ad90'; g.strokeRect(8, y, w - 16, 44); g.fillStyle = '#2a3a4a'; g.font = `bold 16px ${F}`; g.textAlign = 'left'; g.fillText(t, 14, y + 19);
      const nm = k === 0 ? d : [st[(ci.cls * 5 + k * 6) % st.length].name].concat(k % 2 ? [st[(ci.cls * 5 + k * 6 + 3) % st.length].name] : []); g.fillStyle = '#1a2a6a'; g.font = `23px ${PEN}`; g.textAlign = 'right'; g.fillText(nm.join('  '), w - 14, y + 38); g.textAlign = 'center'; });
    g.fillStyle = '#6a5a40'; g.font = `13px ${F}`; g.fillText(T.foot, w / 2, h - 14); });
  // 학급 활동 사진 코너: 색지 + 사진 세 장 + 손글씨
  for (const v of [0, 1]) at('photo' + v, (w, h) => { const [t, cap] = TEXT.photo[v]; g.fillStyle = v ? '#c9a873' : '#b98f5c'; g.fillRect(0, 0, w, h); grain(w, h, 1400, .16);
    g.save(); g.translate(w / 2, 34); g.rotate(-.012); g.fillStyle = v ? '#f4d9d2' : '#dbe8d2'; g.fillRect(-120, -24, 240, 46); g.fillStyle = '#3a2a22'; g.font = `bold 34px ${PEN}`; g.fillText(t, 0, 10); g.restore();
    [[128, 142, -.045], [372, 136, .035], [252, 284, -.02]].forEach(([x, y, a], k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-101, -64, 208, 146); g.fillStyle = '#f6f3ea'; g.fillRect(-105, -69, 208, 146); ph(PHOTOS[v][k], -97, -61, 192, 108); g.fillStyle = '#3b3b46'; g.font = `24px ${PEN}`; g.fillText(cap[k], 0, 69); g.fillStyle = ['#c43030', '#2f62b0', '#3a8a48'][k]; g.beginPath(); g.arc(0, -66, 6, 0, 7); g.fill(); g.restore(); }); });
  // 층별 사진 안내판
  at('guide', (w, h) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, w, 74); g.fillStyle = '#fff'; g.font = `bold 40px ${F}`; g.fillText('본관 1층 안내도', w / 2, 51);
    const n = names.length, q = (w - 40) / n; names.forEach((t, j) => { const x = 20 + j * q; g.fillStyle = /교무실/.test(t) ? '#f3d9a0' : '#dfe6ee'; g.fillRect(x + 2, 92, q - 4, 118); g.strokeStyle = '#557'; g.lineWidth = 1.5; g.strokeRect(x + 2, 92, q - 4, 118); g.fillStyle = '#222'; const L = t.split(/ · | /); g.font = `bold ${q > 90 ? 21 : 18}px ${F}`; L.forEach((u, k) => g.fillText(u, x + q / 2, 158 + (k - (L.length - 1) / 2) * 26, q - 8)); });
    g.fillStyle = '#c8c4b8'; g.fillRect(20, 212, w - 40, 40); g.fillStyle = '#333'; g.font = `bold 22px ${F}`; g.fillText('복     도', w / 2, 240); const me = names.findIndex(t => /교무실/.test(t)); g.fillStyle = '#c82020'; g.beginPath(); g.arc(20 + (me + .85) * q, 232, 10, 0, 7); g.fill(); g.textAlign = 'left'; g.font = `bold 20px ${F}`; g.fillText('● 현재 위치', 24, 280); g.textAlign = 'right'; g.fillStyle = '#1a7a34'; g.font = `18px ${F}`; g.fillText('비상시 녹색 유도등을 따라 대피', w - 24, 280); g.textAlign = 'center';
    GUIDE_PHOTOS.forEach(([t, k], j) => { const pw = 230, x = 20 + j * (w - 40 - pw) / 2; g.fillStyle = '#fff'; g.fillRect(x - 3, 295, pw + 6, 176); ph(k, x, 298, pw, 136); g.fillStyle = '#1f2f4a'; g.font = `bold 21px ${F}`; g.fillText(t, x + pw / 2, 460); });
    g.fillStyle = '#666'; g.font = `17px ${F}`; g.fillText('서린고등학교 행정실 · 2008. 3.', w / 2, h - 22); });
  // 월별 행사 띠
  at('months', (w, h) => { const T = TEXT.months; g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5a3a'; g.fillRect(0, 0, w, 72); g.fillStyle = '#fff'; g.font = `bold 42px ${F}`; g.fillText(T.title, w / 2, 51); const q = (w - 40) / 4, C = ['#e8c35a', '#d8763a', '#a34a3a', '#4a6a9a'];
    T.list.forEach(([m, L], j) => { const x = 20 + j * q; g.fillStyle = '#fffdf6'; g.fillRect(x + 6, 88, q - 12, 284); g.strokeStyle = C[j]; g.lineWidth = 4; g.strokeRect(x + 6, 88, q - 12, 284); g.fillStyle = C[j]; g.fillRect(x + 6, 88, q - 12, 74); g.fillStyle = '#fff'; g.font = `bold 48px ${F}`; g.fillText(m, x + q / 2, 142); g.fillStyle = '#222'; g.font = `bold 27px ${F}`; L.forEach((t, k) => g.fillText(t, x + q / 2, 214 + k * 54, q - 30)); }); });
  // 학교 신문 (유리함 안): 앞면 한 장 + 옆 단신
  at('news', (w, h) => { const T = TEXT.news; g.fillStyle = '#a87c4c'; g.fillRect(0, 0, w, h); grain(w, h, 2600, .16); g.save(); g.translate(20, 16); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(6, 7, w - 40, h - 36); g.fillStyle = '#efeadb'; g.fillRect(0, 0, w - 40, h - 36); const pw = w - 40;
    g.fillStyle = '#17202c'; g.font = 'bold 74px serif'; g.fillText(T.name, pw / 2, 78); g.font = `18px ${F}`; g.fillText(T.sub, pw / 2, 108); g.fillRect(18, 120, pw - 36, 4); g.font = `bold 43px ${F}`; g.fillText(T.head, pw / 2, 176, pw - 36); g.font = `24px ${F}`; g.fillStyle = '#444'; g.fillText(T.deck, pw / 2, 212, pw - 36);
    g.save(); g.filter = 'grayscale(1)'; ph('photo_seorinje_2007', 18, 230, pw - 36, 232); g.restore(); g.fillStyle = '#555'; g.font = `15px ${F}`; g.fillText('지난해 서린제 모습 (사진부)', pw / 2, 484);
    g.textAlign = 'left'; g.fillStyle = '#222'; g.font = `17px ${F}`; T.body.forEach((t, k) => g.fillText(t, 22, 520 + k * 28)); g.fillStyle = '#999'; g.fillRect(pw - 206, 500, 1.5, 206); T.side.forEach((t, k) => { g.fillStyle = '#17202c'; g.font = `bold 16px ${F}`; g.fillText(t, pw - 196, 522 + k * 48, 180); g.fillStyle = '#b9b3a2'; g.fillRect(pw - 196, 531 + k * 48, 172, 5); g.fillRect(pw - 196, 541 + k * 48, 140, 5); });
    g.fillStyle = '#b9b3a2'; for (let k = 0; k < 7; k++) g.fillRect(22, 632 + k * 12, 316 - (k % 3) * 34, 5); g.restore(); for (const [x, y] of [[30, 26], [w - 30, 26], [30, h - 30], [w - 30, h - 30]]) { g.fillStyle = '#c43030'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } });
  TEXT.spine.forEach((t, i) => at('spine' + i, (w, h) => { g.fillStyle = '#f3efe2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a2a2a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#1c1c1c'; g.font = `bold 21px ${F}`; g.fillText('2008', w / 2, 36); const c = [...t.replace(/ /g, '')]; g.font = `bold ${c.length > 3 ? 36 : 42}px ${F}`; c.forEach((q, k) => g.fillText(q, w / 2, 84 + k * (c.length > 3 ? 41 : 50))); }));
  TEXT.tray.forEach((t, i) => at('tray' + i, (w, h) => { g.fillStyle = '#f5f2e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = `bold 20px ${F}`; g.fillText(t, w / 2, 21); }));
  at('history', (w, h) => { const T = TEXT.history; g.fillStyle = '#5a1a20'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#d9b45c'; g.font = 'bold 44px serif'; g.fillText(T[0], w / 2, 118); g.font = '25px serif'; g.fillText(T[1], w / 2, 164); g.font = 'bold 22px serif'; g.fillText(T[2], w / 2, h - 42); g.beginPath(); g.arc(w / 2, 222, 24, 0, 7); g.stroke(); });
  at('health', (w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a5a48'; g.font = `bold 25px ${F}`; g.fillText(TEXT.health[0], w / 2, 26); g.fillStyle = '#555'; g.font = `15px ${F}`; g.fillText(TEXT.health[1], w / 2, 45); });
}
// 글씨 판들을 쪽마다 지오메트리 하나로 (UV = 칸)
export function textGeometry(quads) {
  return PAGES.map(([W, H], page) => { const gs = quads.filter(q => CELLS[q.cell][0] === page).map(q => { const c = CELLS[q.cell], g = new THREE.PlaneGeometry(q.w, q.h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (c[1] + uv.getX(i) * c[3]) / W, 1 - (c[2] + (1 - uv.getY(i)) * c[4]) / H);
    if (q.up) { g.rotateX(-Math.PI / 2); if (q.spin) g.rotateY(q.spin); } g.translate(q.x, q.y, q.z); g.rotateY(q.yaw); g.translate(q.px, q.py, q.pz); return g; });
    return gs.length ? mergeGeometries(gs, false) : null; });
}
export function textMaterials(names, onIdle = f => setTimeout(f, 0)) {
  const img = {}, pages = PAGES.map(([W, H], page) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.hero = true; g.fillStyle = '#d8d2c0'; g.fillRect(0, 0, W, H);   // hero: 글씨라 예산이 모자라도 마지막에 줄인다
    return { t, paint() { g.fillStyle = '#d8d2c0'; g.fillRect(0, 0, W, H); drawPage(page, g, img, names); t.needsUpdate = true; } }; });
  const paintAll = () => pages.forEach(p => p.paint());
  onIdle(() => { paintAll(); if (typeof Image === 'undefined') return; const list = [...new Set([...PHOTOS.flat(), ...GUIDE_PHOTOS.map(p => p[1])])]; let left = list.length;   // 시작을 막지 않는다: 한가할 때 글씨부터, 사진은 다 받은 뒤 한 번에
    list.forEach(n => { const im = new Image(), end = () => { if (!--left) onIdle(paintAll); }; im.onload = () => { img[n] = im; end(); }; im.onerror = end; im.src = new URL(`./assets/art/${n}.webp`, import.meta.url).href; }); });
  return pages.map(p => new THREE.MeshStandardMaterial({ map: p.t, roughness: .82, polygonOffset: true, polygonOffsetFactor: -2 }));
}
export const decorEnabled = () => { try { return !/[?&]nodecor60\b/.test(location.search); } catch (e) { return true; } };
