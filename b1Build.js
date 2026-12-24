// 본관 지하 1층 재설계 (v559) — 설계 b1Plan.js → CAD(tools/cad/b1_cad.py) → 블렌더 본체(SM_FAC_B1.glb) 를 게임에 세운다
//   · 땅 밑 층(4번 층 · 바닥 −30m)이라 건물 묶음을 통째로 내려 놓는다 (facilityRebuild.js Fac: Z.floor · Z.y0) — 안쪽 좌표는 바닥 0 그대로
//   · 진입 계단실 · 비밀 자료실 · 문 목록 · 단서는 world.js buildB1, 방공호는 game.js. 좌표는 b1Plan.js 에만 있다. 상호작용은 b1Life.js
import * as THREE from './vendor/three.module.js';
import * as PLAN from './b1Plan.js?v=563';
import { loadShell, signAtlas, kitItem } from './dormBuild.js?v=563';
import { fitLights, rigDoor } from './unionBuild.js?v=563';
import { cloneModel, placeModels } from './rebuild/models.js?v=563';
const { D, G, ZN, ZS, IX, IZ, SITE, ROOMS, room, WALLS, COLS, BUND, KIT, META, HYDRANT, PANEL_AT, DOORS, WATER, LOCKERS } = PLAN, PI = Math.PI, HP = PI / 2;
export const RIGGED = /SM_FAC_(HYDD|LPND|KWHL)$/;   // 여닫는 문짝 · 원 밸브 손바퀴
const open = q => q.k !== 'iwin' && q.k !== 'stair';   // 바닥까지 트인 개구부 (문짝은 world.js 문 목록이 막는다 · 계단실 방화문은 늘 막힌 벽)

// ── 충돌 (로컬 [x1, x2, z1, z2, 옵션]) — 시험에서도 쓴다. w: 비밀 자료실 벽은 world.js 가 이미 막는다 ──
export function b1Cols(all = false) {
  const out = [], C = (x1, x2, z1, z2, o = {}) => out.push([x1, x2, z1, z2, o]);
  for (const w of WALLS) { if (w.w && !all) continue; const g = w.g ?? G, lo = w.out ? (w.out < 0 ? -D.T : 0) : -g, hi = w.out ? (w.out < 0 ? 0 : D.T) : g;
    const f = (a, b) => { if (b - a > .01) w.ax === 'z' ? C(a, b, w.at + lo, w.at + hi, { wall: 1 }) : C(w.at + lo, w.at + hi, a, b, { wall: 1 }); };
    let a = w.a; for (const q of w.op.filter(open).slice().sort((p, r) => p.c - r.c)) { f(a, q.c - q.w / 2); a = q.c + q.w / 2; } f(a, w.b); }
  { const q = PLAN.STAIR; C(q.x1 - 1, q.x2 + 1, q.z1, IZ, { wall: 1 }); }   // 계단실 칸 · 양옆 샤프트: 지하층 좌표에서는 속이 찬 자리
  for (const c of COLS) C(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r);
  { const b = BUND, t = b.t, h = { h: b.h }; C(b.x1, b.x2, b.z1, b.z1 + t, h); C(b.x1, b.x2, b.z2 - t, b.z2, h); C(b.x1, b.x1 + t, b.z1, b.z2, h); C(b.x2 - t, b.x2, b.z1, b.z2, h); }
  for (const k of KIT) if (k.c) { const x = k.x + (k.cx || 0), z = k.z + (k.cz || 0); C(x - k.c[0], x + k.c[0], z - k.c[1], z + k.c[1], { h: k.c[2] + k.y }); }
  return out;
}

// ── 표지: 방 이름표 · 전기 · 소방 · 위험물 · 급수 · 대피 ──
export function b1Signs() {
  const S = [], e = .008, add = (t, s, w, h, x, y, z, ry, bg, fg) => S.push({ t, s, w, h, x, y, z, ry, bg, fg });
  const navy = ['#24485a', '#f3efe0'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], grn = ['#1f6a44', '#f4f8f0'], blu = ['#1f5f9a', '#f2f6fa'], pap = ['#f6f3e6', '#26323a'];
  const cN = ZN + G + e, cS = ZS - G - e, rN = ZN - G - e, rS = ZS + G + e, nW = -IZ + e, sW = IZ - e, at = id => { const r = room(id); return [r.x1 + e, r.x2 - e]; };
  const door = (id, t, s, c = navy, off = 0) => { const d = DOORS.find(q => q.id === id), n = d.z < 0; add(t, s, Math.max(.44, t.length * .075), s ? .16 : .11, d.x + off, 2.27, n ? cN : cS, n ? 0 : PI, ...c); };
  door('boil', '기계실', '보일러 · 급탕 · 급기'); door('elec', '전기실', '위험 · 관계자 외 출입 금지', yel); door('gen', '발전기실', '운전 중 귀마개 착용'); door('clean', '청소도구실', ''); door('fire', '소방시설실', '유수검지장치 · 소화 약제', red); door('blastA', '방공호 · 특수보존서고', '문을 하나씩 닫고 들어갑니다', grn); door('tank', '저수조실', '먹는 물 · 자물쇠 확인', blu); door('pump', '펌프실', '급수 · 소화 펌프', blu);
  door('oil', '유류탱크실', '화기 엄금', red); door('shop', '유지보수실', ''); door('store', '시설창고', ''); door('mgmt', '시설관리실', ''); door('rec', '문서 보관실', ''); door('rec2', '문서 보관실', '동쪽 문'); door('comm', '통신실', '방송 증폭기 · 교환기');
  // 복도
  add('민방위 대피소', '서린고 지하 1층 · 수용 300명 · 2008 지정', .92, .30, -12.45, 1.90, cS, PI, ...yel); add('대피로 → 계단', '', .74, .15, -6.55, 1.90, cN, 0, ...grn); add('계단 · 대피로 →', '', .74, .15, 12.4, 1.90, cS, PI, ...grn); add('비상 통로', '정문 방향 · 잠겨 있을 때 경비실 100', .56, .20, -IX + e, 1.62, 1.12, HP, ...grn);
  for (const [, x] of HYDRANT) add('소화전 · 발신기', '화재 때 누르세요', .44, .10, x - .05, 1.62, cS, PI, ...red);
  // 기계실 · 전기실 · 발전기실
  add('보일러 운전 수칙', ['켜기 전에 물 높이 · 기름 밸브 확인', '저녁 8시 전에 끕니다', '이상한 소리가 나면 바로 끄고 연락'], .62, .36, at('boil')[1], 1.62, -2.88, -HP, ...pap); add('급기 송풍기', '운전 중 문 열지 말 것', .46, .14, at('boil')[0], 2.02, -4.62, HP, ...red);
  add('특고압 22,900V', '접근 금지', .60, .18, -18.6, 2.74, nW, 0, ...yel); add('주 차단기', '퓨즈 확인 뒤에 올립니다', .52, .15, at('elec')[1], 2.30, -6.30, -HP, ...red); add('LP-B1', '전등 · 전열', .40, .10, PANEL_AT['LP-1'][0], 2.04, rN, PI, ...yel); add('PP-B1', '동력 380V', .40, .10, PANEL_AT['LP-2'][0], 2.04, rN, PI, ...yel);
  add('비상 발전기', '매달 시운전 · 운전 중 접근 금지', .62, .16, at('gen')[0], 2.02, -7.35, HP, ...red);
  // 청소 · 소방 · 방폭 전실 · 저수조 · 펌프
  add('걸레 구분', ['빨강 화장실 · 파랑 복도', '노랑 급식실 (섞지 마세요)'], .46, .24, at('clean')[0], 1.66, -4.6, HP, ...pap); add('유수검지장치', '밸브는 늘 열어 둡니다', .54, .15, 9.65, 2.18, nW, 0, ...red); add('소화 약제', ['사이렌이 울리면 바로 나가세요', '문을 닫고 방출합니다'], .60, .24, 13.95, 2.24, nW, 0, ...yel); add('부수신기', '', .30, .09, at('fire')[1], 1.98, -4.35, -HP, ...red);
  add('방공호 이용 수칙', ['바깥 문을 닫은 뒤 안쪽 문을 엽니다', '방독면은 한 사람 하나', '1조 2시간 · 송풍기를 돌립니다'], .62, .36, at('air')[0], 1.66, -6.75, HP, ...pap);
  add('저수조 27톤', ['반년마다 청소 (다음 2008.12)', '뚜껑 자물쇠 · 넘침관 망 확인'], .62, .26, at('tank')[0], 1.68, -5.75, HP, ...blu); add('급수 주밸브', '오른쪽 잠금 · 왼쪽 열림', .38, .11, at('tank')[1], .46, -4.30, -HP, ...blu); add('소화 펌프', '평소 「자동」 · 손대지 마세요', .56, .15, at('pump')[1], 1.92, -6.35, -HP, ...red);
  // 남쪽 방
  add('경유 저장 탱크', [`용량 ${WATER.oilL.toLocaleString('en-US')}L · 제4류 위험물`, '화기 엄금 · 금연'], .86, .26, -32.6, 2.74, sW, PI, ...red); add('소화용 모래', '', .34, .10, at('oil')[0], 1.40, 3.20, HP, ...red);
  add('공구는 쓰고 나면 제자리에', '', .74, .12, -25.8, 2.52, sW, PI, ...grn); add('보안경 착용', '', .30, .10, -23.30, 1.90, sW, PI, ...yel); add('반출 대장', '가져간 물건 · 이름 · 날짜', .44, .14, -12.75, 1.62, rS, 0, ...pap);
  add('10월 시설 점검', ['보일러 월 · 펌프 수 · 소방 금', '13일부터 펌프실 출입 통제', '저수조 청소 12월'], .54, .34, at('mgmt')[0], 1.66, 6.05, HP, ...pap); add('열쇠 대장', '빌려 간 열쇠는 그날 돌려주기', .40, .13, at('mgmt')[1], 1.96, 5.20, -HP, ...navy);
  add('지하층 안내', ['북쪽  기계실 · 전기실 · 발전기실 | 청소 · 소방 · 저수조 · 펌프실', '남쪽  유류탱크실 · 유지보수실 · 시설창고 · 시설관리실', '         | 문서 보관실 · 통신실', '방공호는 소방시설실 옆 방폭문'], 1.16, .52, at('hall')[0], 1.62, -4.70, HP, ...navy); add('대피 요령', ['벽 쪽으로 앉아 선생님을 기다립니다', '정전이면 비상등이 켜집니다', '물 · 담요 · 방독면은 북쪽 벽'], .80, .40, 0, 1.70, nW, 0, ...grn); add('민방위 대피소', '수용 300명', .80, .22, at('hall')[1], 1.90, -7.60, -HP, ...yel); add('중앙 계단실', '1층으로 올라가는 계단', .62, .18, PLAN.STAIR_DOOR.x - 1.32, 1.98, cS, PI, ...grn);
  add('문서 보존 기간', ['생활기록부 준영구 · 시험지 1년', '상담 기록 5년 · 방송 일지 3년', '폐기는 교무부장 결재 뒤에'], .62, .36, at('rec')[0], 1.68, 3.68, HP, ...pap); add('열람 전 대장에 이름을 적습니다', '', .74, .12, 10.0, 1.62, rS, 0, ...navy);
  add('주배선반 · 내선', ['1xx 교무 · 행정 · 경비', '2xx 방송 · 3xx 교실 · 4xx 시설'], .56, .24, at('comm')[0], 2.22, 4.96, HP, ...pap); add('통신 설비', '전원을 끄지 마세요', .46, .14, 22.4, 2.08, sW, PI, ...red);
  return S;
}

// 얼룩 · 포스터: 네모 조각을 모아 한 번에 그린다 { x, y, z (방 안쪽 좌표), u · v 방향, uv 칸 }
function sheets(B, name, list, mat) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const q of list) { const n = pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const P = [0, 1, 2].map(i => q.c[i] + q.u[i] * a * q.w / 2 + q.v[i] * b * q.h / 2); pos.push(B.wx(P[0]), P[1], B.wz(P[2])); nor.push(...q.n); uv.push(q.uv[0] + q.uv[2] * (a * (q.flip ? -1 : 1) + 1) / 2, q.uv[1] + q.uv[3] * (1 - (b * (q.up ? -1 : 1) + 1) / 2)); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.name = `${B.o.id}_${name}`; m.userData.dynamic = true; m.receiveShadow = true; B.g.add(m); return m;
}
const FACE = { N: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], S: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], W: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], E: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], F: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], C: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] };
export function sheetAt(id, s, u, y, e) {   // 방 · 면 → 조각 가운데 자리 (벽에서 e 만큼 띄운다)
  const r = room(id), [U, V, n] = FACE[s], c = s === 'F' ? [u[0], .012 + e, u[1]] : s === 'C' ? [u[0], D.CEIL - e, u[1]] : s === 'N' ? [u, y, r.z1 + e] : s === 'S' ? [u, y, r.z2 - e] : s === 'W' ? [r.x1 + e, y, u] : [r.x2 - e, y, u]; return { c, u: U, v: V, n };
}
export const stainList = () => PLAN.STAINS.map((q, i) => { const [a, b, w, h] = PLAN.STAIN_UV[q.k]; return { ...sheetAt(q.id, q.s, q.u, q.y, .004 + (i % 3) * .0006), w: q.w, h: q.h, flip: q.flip, up: q.up, uv: [a / 1024, b / 1024, w / 1024, h / 1024] }; });
export const posterList = () => PLAN.POSTERS.map(([k, id, s, u, y, w]) => { const i = ['fire', 'safe', 'civil', 'cal'].indexOf(k); return { ...sheetAt(id, s, u, y, .007), w, h: w * 4 / 3, uv: [(i % 2) / 2, (i >> 1) / 2, .5, .5] }; });
const load = (f, ok) => new THREE.ImageLoader().load(`assets/tex/${f}.webp`, ok, undefined, () => console.warn('[지하]', f));
function posterArt(g, im) {   // 그림 위에 제목 · 달력 숫자 (2008년 10월 1일 = 수요일)
  g.drawImage(im, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Noto Sans KR","Malgun Gothic",sans-serif', T = (s, x, y, px, c, w = 330, b = 'bold') => { g.font = `${b} ${px}px ${F}`; g.fillStyle = c; g.fillText(s, x, y, w); };
  T('꺼진 불도 다시 보자', 192, 34, 34, '#b3261a'); T('서린고등학교 · 가을철 화재 예방 기간', 192, 66, 15, '#3a3228', 330, '500'); T('불을 보면 먼저 소화전 단추를 누르고', 192, 454, 17, '#3a3228', 340, '500'); T('큰 소리로 알립니다  ☎ 119', 192, 482, 20, '#b3261a');
  T('안전모를 씁시다', 576, 42, 36, '#26241c'); T('작업 전 1분 · 모자 장갑 보안경', 576, 74, 15, '#26241c', 330, '500');
  T('민방위 대피 요령', 192, 554, 34, '#f6f2e2'); T('뛰지 말고 · 밀지 말고 · 말없이', 192, 592, 17, '#f6f2e2', 330, '500'); T('선생님 뒤를 따라 지하 대피 홀로 갑니다', 192, 946, 16, '#3a3a30', 340, '500'); T('서린고등학교 민방위대', 192, 976, 14, '#5a5a4c', 340, '500');
  g.fillStyle = '#f7f4ea'; g.fillRect(384, 756, 384, 268); T('2008', 440, 782, 18, '#5a5248', 90); T('10', 576, 784, 40, '#26241c'); T('서린고등학교', 700, 782, 13, '#5a5248', 110, '500');
  '일월화수목금토'.split('').forEach((s, i) => T(s, 415 + i * 53.5, 816, 14, i === 0 ? '#c0281c' : i === 6 ? '#2a5a9a' : '#5a5248', 40)); for (let d = 1; d <= 31; d++) { const k = d + 2, c = k % 7, x = 415 + c * 53.5, y = 846 + Math.floor(k / 7) * 37; T(d, x, y, 20, c === 0 || d === 3 ? '#c0281c' : c === 6 ? '#2a5a9a' : '#2e2a24', 40); }
}
function wallSheets(B, LITE) {
  const load1 = (f, m) => load(f, im => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; m.map = t; m.visible = true; m.needsUpdate = true; });
  if (!LITE) { const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, visible: false }); sheets(B, 'stains', stainList(), m).renderOrder = 1; load1('b1_stain', m); }
  const p = new THREE.MeshStandardMaterial({ roughness: .62, visible: false }); sheets(B, 'posters', posterList(), p); load('b1_poster', im => { const c = document.createElement('canvas'); c.width = 768; c.height = 1024; posterArt(c.getContext('2d'), im); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.hero = true; p.map = t; p.visible = true; p.needsUpdate = true; });
}

export const liteKeep = (k, LITE = true) => !LITE || !!(k.c || k.t || k.y || k.keep);   // 저사양: 걸리는 것 · 만지는 것 · 벽에 걸린 것 · 꼭 보여야 하는 것만
export function buildB1Fac(B, { LITE = false } = {}) {
  const Z = B.Z, world = B.ctx.world, items = B.kit = KIT.map(k => kitItem(Z, k));
  for (const [x1, x2, z1, z2, o] of b1Cols()) B.col(x1, x2, z1, z2, o);
  B.models.push(...items.filter(i => !RIGGED.test(i.name) && liteKeep(i.k, LITE)).map(({ k, ...i }) => i));
  for (const i of items) if (/_CHAIR$|_STOOL$/.test(i.name)) B.seat(i.k.x, i.y + .46, i.k.z, i.ry + PI, 'chair'); else if (/_BNCH$/.test(i.name)) for (const a of [-.4, .4]) B.seat(i.k.x, .47, i.k.z + a, i.ry + PI, 'chair');
  // 방 문 · 방폭문: 여닫기 · 충돌 · 저장은 문 목록이 맡고, 여기서는 철문 모델을 문짝에 단다
  for (const d of world.doorList) if (d.b1) for (const l of d.leaves) cloneModel(l.m).then(o => { l.piv.scale.x = l.sx; l.piv.position.y = .012; l.piv.add(o); }).catch(e => console.warn('[지하 문]', d.b1, e && e.message));
  // 비상 통로 철문 위 · 문 위 유도등은 배치표에 있다. 전기: 회로별 등기구 · 스위치 · 분전반
  fitLights(B, PLAN, 'fac:b1');
  signAtlas(B, b1Signs()); wallSheets(B, LITE);
  B.ready = loadShell(B, META);
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  B.finish();
  window.__facModels = Promise.all([window.__facModels, B.models.length ? placeModels(B.g, B.models, { shadows: false }) : null, B.ready]);
  return { B, items };
}
