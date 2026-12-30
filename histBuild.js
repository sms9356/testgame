// 역사관(개교기념관) 재건축 (v574) — 설계 histPlan.js → CAD → 블렌더 본체(SM_FAC_HIST.glb) · 전시물(museum_kit.py) 을 게임에 세운다
//   · 골조 · 문 · 계단 · 충돌 = dormBuild.js buildPlan, 회로 · 스위치 · 문짝 = unionBuild.js 공용 함수. 이 파일: 연표 · 액자 · 전시 패널 · 레일 조명 · 표지
//   · 좌표는 histPlan.js 에만 있다. 상호작용은 histLife.js
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import * as PLAN from './histPlan.js?v=575';
import { buildPlan, planCols, loadShell, signAtlas } from './dormBuild.js?v=575';
import { fitLights, rigDoor } from './unionBuild.js?v=575';
import { ART, artQuads, frontSet } from './facExhibit.js?v=575';
const { D, IX, IZ, ZW, ROOMS, room, KIT, ANCHORS, PANEL_AT, META, PHOTOS, RAILS, RAILSW } = PLAN, PI = Math.PI, HP = PI / 2, FH = D.FH, FL = .012;
export const histCols = () => planCols(PLAN);
export const RIGGED = /SM_FAC_(HYDD|LPND)$/;   // 여닫는 문짝
// 자료 판(SM_FAC_XPNL) 차례 = 배치표에 적힌 차례 (그림 · 설명은 facExhibit.js SHEETS)
export const PANELS_AT = ['관람 안내', '서린동 옛 지도', '1970년대 학교 앞 거리', '지역 신문 스크랩', '기획전 · 잊힌 이름들', '2008.10.12', '방송실 마지막 큐시트', '방송부 30년사', '2008 · 개교 40주년', '역대 교장 · 졸업 앨범', '교가 · 교훈'];
export const YEARS = [['1968', '개교', '3월 2일 · 여섯 학급', 'photo_opening_1968'], ['1971', '제1회 졸업', '첫 졸업 앨범', 'faces'], ['1978', '신관 준공', '방송부 첫 송출', 'school'], ['1988', '체육관 준공', '실내 조회 시작', 'photo_gym_2005'], ['2003', '급식실 개관', '도시락에서 급식으로', ''], ['2008', '개교 40주년', '서린제', 'photo_seorinje_2007']];
const wanted = (g, w, h, t = '사진을 찾습니다', s = '학예실로 알려 주세요') => { g.fillStyle = '#e4dcc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a5a40'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${Math.round(h * .12)}px "Noto Sans KR","Malgun Gothic",sans-serif`; g.fillText(t, w / 2, h * .44, w * .9); g.font = `${Math.round(h * .08)}px "Noto Sans KR","Malgun Gothic",sans-serif`; g.fillText(s, w / 2, h * .62, w * .9); };
// 사진을 떼어 낸 자리: 덜 바랜 네모와 네 모서리 풀 자국
const peeled = (g, w, h) => { g.fillStyle = '#d9d0ba'; g.fillRect(0, 0, w, h); g.fillStyle = '#ece6d4'; g.fillRect(w * .08, h * .09, w * .84, h * .82); g.fillStyle = 'rgba(150,120,60,.55)'; for (const [x, y] of [[.13, .16], [.87, .15], [.12, .85], [.88, .84]]) { g.beginPath(); g.ellipse(w * x, h * y, w * .035, h * .035, .4, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,252,240,.8)'; g.beginPath(); g.moveTo(w * .84, h * .10); g.lineTo(w * .92, h * .09); g.lineTo(w * .92, h * .2); g.fill(); };
export function timeline(g, w, h) {   // 연표판 그림 (사진은 도드라진 테 안에 따로 붙인다)
  const F = '"Noto Sans KR","Malgun Gothic",sans-serif'; g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a2a22'; g.fillRect(0, 0, w, h * .092); g.fillStyle = '#f6eed8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * .056 | 0}px ${F}`; g.fillText('서린고등학교 발자취 · 1968 ~ 2008', w / 2, h * .048);
  g.fillStyle = '#b99a5a'; g.fillRect(w * .02, h * .525, w * .96, h * .010); YEARS.forEach(([y, t, s], i) => { const x = (i + .5) * w / 6 + (2.5 - i) * 0; g.fillStyle = '#5a2a22'; g.beginPath(); g.arc(x, h * .530, h * .017, 0, 7); g.fill(); g.font = `bold ${h * .098 | 0}px ${F}`; g.fillText(y, x, h * .635); g.fillStyle = '#2a2219'; g.font = `bold ${h * .056 | 0}px ${F}`; g.fillText(t, x, h * .755, w / 6 - 16); g.fillStyle = '#6a5a48'; g.font = `500 ${h * .042 | 0}px ${F}`; g.fillText(s, x, h * .845, w / 6 - 16); });
  g.fillStyle = '#efe9da'; g.fillRect(w * 5.5 / 6 - w * .045, h * .880, w * .09, h * .052); g.fillStyle = '#6a5a48'; g.font = `500 ${h * .034 | 0}px ${F}`; g.fillText('일정 다시 정함', w * 5.5 / 6, h * .907);   // 2008 칸 아래 덧붙인 새 종이
}
const chalk = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(244,242,228,.86)'; g.textBaseline = 'middle'; const F = '"Nanum Pen Script","Gaegu","Malgun Gothic",sans-serif'; g.font = `${h * .10 | 0}px ${F}`; g.fillText('1968년 3월 2일 토요일  맑음', w * .03, h * .10); g.fillRect(w * .03, h * .175, w * .60, 2.5); g.font = `${h * .085 | 0}px ${F}`; g.fillText('오늘 배울 것', w * .05, h * .30); g.fillText('하나. 교가 부르기', w * .08, h * .44); g.fillText('둘. 우리 학교 둘레 그리기', w * .08, h * .57); g.fillText('셋. 짝과 인사하기', w * .08, h * .70); g.globalAlpha = .10; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(w * (.55 + .09 * i), h * (.40 + .12 * (i % 3)), w * .10, h * .07, -.35, 0, 7); g.fill(); } g.globalAlpha = 1; };
// 게시판 쪽지: [x, y, 너비, 높이, 기울기, 종이색, [제목, 줄…], 빨간 줄 번호]
const NOTES = [
  [[.03, .08, .36, .84, -.008, '#f1ede0', ['10월 학예실 일정', '6일   특별전 시작', '11일  졸업생 단체 관람', '13일  행사 보류 (교장실)', '17일  유물 대장 점검', '31일  특별전 끝'], 3], [.43, .10, .25, .40, .02, '#f7f0c8', ['퇴근 전에', '레일 조명 끄기', '창문 · 진열장 잠그기'], 0], [.44, .58, .24, .32, -.025, '#e7ecef', ['복사기 고장', '행정실에 신고함'], 0], [.72, .12, .25, .72, .012, '#f1ede0', ['기증품 받을 때', '이름 · 연락처 적기', '흰 장갑 끼기', '사진 두 장 찍기', '대장에 바로 올리기'], 0]],
  [[.03, .10, .30, .62, .010, '#f1ede0', ['열람 시간', '월 ~ 금', '12:30 ~ 16:30', '신청서를 먼저 내세요'], 0], [.37, .07, .32, .50, -.012, '#f7f0c8', ['사진을 찾습니다', '2008년 10월 12일', '대강당 · 방송부'], 1], [.40, .66, .26, .26, .02, '#e7ecef', ['연필 빌려 드립니다'], 0], [.73, .12, .24, .74, -.008, '#f1ede0', ['신문 합본 순서', '1 · 창가 받침', '2 · 서가 아래 칸', '3 · 필름 보관장'], 0]],
];
const pinned = (g, w, h, list) => { const F = '"Noto Sans KR","Malgun Gothic",sans-serif'; g.clearRect(0, 0, w, h); for (const [x, y, a, b, r, bg, t, red] of list) { const W = w * a, H = h * b, n = t.length, z = Math.min(H / (n + .9) * .62, h * .088); g.save(); g.translate(w * x, h * y); g.rotate(r); g.fillStyle = 'rgba(30,20,10,.28)'; g.fillRect(3, 4, W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; t.forEach((s, i) => { g.font = `bold ${(i ? z * .86 : z) | 0}px ${F}`; g.fillStyle = i && i === red ? '#a83226' : i ? '#2c2822' : '#1f1b15'; g.fillText(s, W / 2, H * (i + 1) / (n + .55), W * .9); }); g.fillStyle = '#b03a2c'; g.beginPath(); g.arc(W / 2, h * .026, h * .015, 0, 7); g.fill(); g.restore(); } };
// 레일 조명: 등 렌즈(회로 이름을 달아 스위치 · 차단기를 따른다)에 벽에 번지는 빛을 자식으로 붙인다 — 새 점조명 없음
const soft = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 26, 0, 32, 30, 32); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#8a8a8a'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
export function railLights(B) {
  const map = soft(), lens = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b0, emissiveIntensity: 1.8, roughness: .4 }), pm = new THREE.MeshBasicMaterial({ color: 0xffdca4, map, transparent: true, opacity: .20, blending: THREE.AdditiveBlending, depthWrite: false }), T = .62, M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  for (const [id, lvl, name, list, sw] of RAILSW) { const a = [], p = []; for (const i of list) { const [f, x, z, L, ry, n, dist] = RAILS[i], c = Math.cos(ry), s = Math.sin(ry), y = f * FH + D.CEIL - .001 - .150;
      for (let k = 0; k < n; k++) { const u = -L / 2 + L * (k + .5) / n, at = v => new THREE.Vector3(B.wx(x + u * c + v * s), 0, B.wz(z - u * s + v * c)), e = at(.010 + .079 * Math.sin(T)); e.y = y - .079 * Math.cos(T); a.push(new THREE.CircleGeometry(.036, 18).rotateX(HP + -T + 0).applyMatrix4(M.makeRotationAxis(up, ry)).translate(e.x, e.y, e.z));
        const w = at(dist), d = dist - .06; w.y = Math.max(f * FH + .95, e.y - d / Math.tan(T)); p.push(new THREE.PlaneGeometry(1.15, 1.55).applyMatrix4(M.makeRotationAxis(up, ry)).translate(w.x, w.y, w.z)); } }
    const m = new THREE.Mesh(mergeGeometries(a, false), lens); m.name = 'hist_' + id; m.userData.dynamic = true; m.userData.circ = id; const q = new THREE.Mesh(mergeGeometries(p, false), pm); q.name = 'hist_pool_' + id; q.userData.dynamic = true; q.renderOrder = 3; m.add(q); B.g.add(m);
    B.addSwitch(sw[0], sw[1], sw[2], lvl, name, { circ: id, brk: `LP-${lvl + 1} P1`, gang: 1 }); }
}

export function buildHist2(B, { LITE = false, exitMat } = {}) {
  const items = buildPlan(B, PLAN, { LITE, rigged: RIGGED }), D2 = D.D / 2;
  fitLights(B, PLAN, 'fac:hist'); railLights(B);
  // 간판: 현관 캐노피 · 난간벽 입체 글자 · 기둥 현판 · 특별전 현수막 (서쪽 높은 창 아래 벽돌 벽)
  B.box(4.4, .42, .06, 'ALU', 0, 3.36, D2 + 2.54); B.box(4.44, .03, .08, 'FRAME', 0, 3.585, D2 + 2.54); B.sign('서린 역사관', '개교기념관 · SEORIN HISTORY HALL', 4.1, .36, 0, 3.36, D2 + 2.575, 0, ['#f4efe2', '#5a2a22']);
  frontSet(B, { title: '서린고등학교 역사관', tw: 5.4, th: .52, ty: 7.84, z: D2 + .06, face: '#d9d4c6', plate: ['서린역사관', -1.9, 1.62, D2 + 2.39], banner: { x: -6.08, y: 4.52, z: D2 + .06, w: 2.2, h: 1.02, bg: '#f7f3e6', bar: '#7a2f26', lines: [['개교 40주년 기념 특별전', .20, .17, '#7a2f26'], ['사진으로 보는 서린', .50, .26, '#2a2420'], ['10. 6 (월) ~ 10. 31 (금) · 기획전시실', .905, .115, '#fff6e0']] } });
  // ── 그림: 연표 · 사진 액자 ──
  const T = KIT.find(k => k.t === 'tline'), c = Math.cos(T.ry), s = Math.sin(T.ry), tl = (u, v, n) => ({ x: T.x + u * c + n * s, y: T.f * FH + T.y + FL * 0 + v, z: T.z - u * s + n * c, ry: T.ry });
  const Q = [{ w: 3.54, h: 1.18, px: 578, draw: timeline, ...tl(0, .62, .0225) }, ...YEARS.map(([, , , a], i) => ({ w: .46, h: .35, px: 760, ...(/^photo_/.test(a) ? { art: a } : { draw: ART[a] ? (g, w, h) => { g.save(); g.scale(w / 280, h / 216); ART[a](g, 280, 216); g.restore(); } : wanted }), ...tl(-1.475 + i * .59, .89, .0245) })), ...PHOTOS.map(([f, x, y, z, ry, a]) => ({ w: .42, h: .32, px: 960, ...(a ? { art: a } : { draw: peeled }), x: x + .0145 * Math.sin(ry), y: f * FH + y, z: z + .0145 * Math.cos(ry), ry }))];
  artQuads(B, Q, { name: 'photos' });
  // 게시판에 꽂은 쪽지 (바탕은 비치게): 학예실 · 기록 열람실
  { const m = artQuads(B, KIT.filter(k => /^notice/.test(k.t)).map((k, i) => ({ w: 1.48, h: .80, px: 460, draw: (g, w, h) => pinned(g, w, h, NOTES[i]), x: k.x + .0185 * Math.sin(k.ry), y: k.f * FH + k.y + .47, z: k.z + .0185 * Math.cos(k.ry), ry: k.ry })), { name: 'notes', rough: .9 }).material; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; }
  { const o = KIT.find(k => k.t === 'obrd'), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 480; chalk(cv.getContext('2d'), 1024, 480); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; B.mesh(new THREE.PlaneGeometry(2.2, 1.0), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1 }), o.x + .0235 * Math.sin(o.ry), o.f * FH + o.y + .02, o.z + .0235 * Math.cos(o.ry), { ry: o.ry }).name = 'hist_chalk'; }
  // 자료 판 그림
  B.panels = KIT.filter(k => k.t === 'xpnl').map((k, i) => ({ label: PANELS_AT[i], x: B.wx(k.x), y: k.f * FH + FL, z: B.wz(k.z), ry: k.ry }));
  // ── 표지: 방 이름 · 층별 안내 · 진열장 이름표 · 전기 · 소방 ──
  const S = [], INW = D.LIN + .008, add = (lvl, t, sub, w, h, x, y, z, ry, bg, fg) => S.push({ t, s: sub, w, h, x, y: lvl * FH + y, z, ry, bg, fg }), brown = ['#4a2a1e', '#f4ead2'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], brass = ['#c2a25c', '#2a1c10'], cream = ['#efe6cf', '#3a2a18'], w = r => r.x1 + INW, e = r => r.x2 - INW, NB_ = -ZW + D.P / 2 + D.LIN + .006, NI = -ZW - D.P / 2 - INW, SI = -NI;
  for (const r of ROOMS) for (const x of r.door || []) add(r.lvl, r.name, '', .36, .12, x + .71, 1.62, r.n ? NB_ : -NB_, r.n ? 0 : PI, ...brown);
  const lob = room('lob'), ofc = room('ofc'), psv = room('psv'), arc = room('arc');
  add(0, '학교역사 전시실', '연표 · 우승컵 · 타임캡슐', .46, .18, -4.58, 1.72, NB_, 0, ...brown); add(0, '지역역사 전시실', '학교 모형 · 서린동 자료', .46, .18, 4.58, 1.72, NB_, 0, ...brown); add(1, '기획전시실', '잊힌 이름들', .46, .18, -4.58, 1.72, NB_, 0, ...brown); add(1, '옛 교실', '풍금 · 난로 · 교복', .46, .18, 3.20, 1.72, -NB_, PI, ...brown);
  add(0, '층별 안내', ['2층  기획전시실 · 기록 열람실', '      옛 교실 · 보존실', '1층  학교역사 · 지역역사 전시실', '      학예실 · 자료 보관실'], .78, .46, w(lob), 1.70, 3.66, HP, ...brown);
  add(0, '관람 시간', ['월 ~ 금 12:30 ~ 17:00', '단체 관람은 학예실에 신청', '쉬는 날: 토 · 일 · 공휴일'], .62, .34, e(lob), 1.72, 3.42, -HP, ...cream);
  // 진열장 이름표 (받침 앞면)
  const CASE = { vita: ['기증품 · 졸업생 기증', '1회 졸업 앨범 · 교복 단추 · 학생증 (1971)'], vitd: ['우승컵 · 상장', '운동부와 문예반이 받은 것'], vite: ['기증품 · 서린동 주민 기증', '옛 교문 현판 탁본 · 등사기 (1979)'], vitc: ['방송부 릴 녹음기', '첫 송출 때 쓰던 기계 (1978)'], vitb: ['옛 교복 · 책보', '교복 자율화 이전'] };
  for (const k of KIT) if (CASE[k.t]) add(k.f, ...CASE[k.t], .62, .13, k.x, .44, k.z + .392, 0, ...cream);
  { const k = KIT.find(k => k.t === 'tcpd'); add(0, '타임캡슐', ['졸업생 편지', '개교 40주년 · 2008'], .29, .125, k.x, .38 + FL, k.z + .3065, 0, ...brass); }
  add(1, '1968년 교실', '만져 보아도 됩니다', .62, .20, 6.60, 1.72, SI, 0, ...cream); add(1, '기록 열람', ['연필만 쓸 수 있습니다', '원본은 장갑을 끼고 넘깁니다'], .52, .24, w(arc), 1.62, -2.30, HP, ...cream);
  add(1, '관계자 외 출입 금지', '온도 18 · 습도 50', .40, .16, psv.door[0] - .70, 1.62, -NB_, PI, ...red);
  // 사진 설명
  for (const [f, x, y, z, ry, , cap] of PHOTOS) add(f, cap, '', .24, .045, x + .006 * Math.sin(ry), y - .262, z + .006 * Math.cos(ry), ry, ...cream);
  add(0, '주분전반 MP', '3상 4선 380/220V', .30, .10, w(ofc), 2.02, PANEL_AT.MP[1] - .60, HP, ...yel); add(0, '분전반 LP-1', '1층', .30, .08, w(ofc) + .004, 1.94, PANEL_AT['LP-1'][1], HP); add(0, 'P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, w(ofc) + .004, .80, 2.20, HP, ...red); add(0, '비상 연락', ['경비실 100 · 행정실 105', '소방서 119'], .34, .22, w(ofc), 1.62, 1.50, HP);
  add(1, '분전반 LP-2', '2층', .30, .08, PANEL_AT['LP-2'][0], 2.02, NB_, 0); for (const [f, x] of PLAN.HYDRANT) add(f, '소화전 · 발신기', '화재 때 누르세요', .44, .10, x, 1.62, NB_, 0, ...red);
  add(1, '피난 안내', ['가운데 계단으로 1층 현관까지', '소화전 · 발신기: 복도 북쪽'], .62, .22, 4.30, 1.62, -NB_, PI);
  signAtlas(B, S);
  B.ready = loadShell(B, META);
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  // 액자(artFrames)가 전시물 · 설비 앞에 겹쳐 걸리지 않게
  const no = (x, z, l, r = 1.0) => (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: l * FH + 1.6, r });
  for (const r of ROOMS) if (/^(ofc|sto|psv|tl|reg|sp|cls|arc)$/.test(r.id)) for (let x = r.x1; x <= r.x2 + .01; x += (r.x2 - r.x1) / Math.ceil((r.x2 - r.x1) / 1.4)) for (let z = r.z1; z <= r.z2 + .01; z += (r.z2 - r.z1) / 3) no(x, z, r.lvl, 1.0);
  for (const k of KIT) if ((k.c && k.y + k.c[2] > 1.25) || /XPNL|PFRM|TLIN|OBRD/.test(k.m)) no(k.x, k.z, k.f, .95);
  for (const q of S) no(q.x, q.z, q.y > FH ? 1 : 0, .6);
  B.finish();
  return { B, items, anchors: { ...ANCHORS } };
}
