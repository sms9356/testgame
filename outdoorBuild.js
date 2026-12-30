// 야외 시설 짓기 (v578): 동상 셋 · 공중전화 · 시계탑 · 등나무 쉼터 · 돌 · 화분 · 거치대 … 자리와 치수는 outdoorPlan.js 한 곳, 모형은 assets/models/outdoor
//   · 가까운 것끼리 묶음(Site)으로 나눠 멀면 통째로 감춘다. 동상 · 시계탑은 먼 모형으로 바꾼다. 같은 재질의 소품은 묶음마다 메시 하나로 합친다 (그리기 호출 1)
//   · 새 조명 0: 부스 천장 등은 셰이더가 등관까지의 거리로 셈하고(부스 · 전화기 · 유리 재질만), 바닥 빛은 기둥 그림자까지 미리 그린 그림 한 장
//   · 글씨는 캔버스 한 장(네 나라 말)에 그려 얇은 판에 붙인다. 언어가 바뀌면 다시 그린다. 난수는 쓰지 않는다 (hsh = 자리로 정한 값)
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { SEJONG, ADMIRAL, GIRL, BOOTH, CLOCK, ARBOR, ARBORS, FILL, TREES, TREE_TAGS, STONES, DONOR, PROPS, TEXT, POT_GAP, RACK_GAP, BIKES, outdoorColliders } from './outdoorPlan.js?v=580';
import { out08Instances, placeMatrix } from './outdoorModels.js?v=580';
import { vegCarrier } from './vegModels.js?v=580';
import { hsh, LITE } from './decorKit.js?v=580';
import { outTex } from './outdoorTex.js?v=580';

const PI = Math.PI, HP = PI / 2, FLAG = { rbKeep: true, facKeep: true, facNew: true, relaid: true, noBatch: true, dynamic: true, noCull: true };
export const PIECE = { MOTTO: ['GARDA', 0], BENCH: ['GARDA', 1], POT0: ['GARDA', 2], POT1: ['GARDA', 3], POT2: ['GARDA', 4], POT3: ['GARDA', 5], POT4: ['GARDA', 6], KERB: ['GARDA', 7], BOARD: ['GARDB', 0], TAP: ['GARDB', 1], RACK: ['GARDB', 2], HOSE: ['GARDB', 3], TAG: ['GARDB', 4] };   // 소품 모음 GLB 안의 칸 (x = 4 m × 번호)
// 명판 [글 열쇠, 묶음 안 자리 · 크기] — 모형 앞면에서 1 mm 앞
const PLATE = { sejong: [SEJONG, .59, .27, .89, .6892, 0, 0], admiral: [ADMIRAL, .55, .31, 1.15, .4812, 0, 0], girl: [GIRL, .186, .076, .565, .3345, 0, 1], clock: [CLOCK, .76, .37, .6753, .8003, -.2247, 0] };

const slab = (x, z) => (x > -53.6 && x < -49.4 && z < -27 && z > -30 ? .08 : 0);   // 서북 보관소 콘크리트 바닥

// ── 배치 목록 (시험도 읽는다): [칸, x, z, ry, 배율(수 또는 [x, y, z]), y] ──
export function pieces() {
  const L = [], put = (p, x, z, ry = 0, s = 1, y = 0) => L.push([p, x, z, ry, s, y]);
  const run = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(l)), ry = Math.atan2(-(z2 - z1), x2 - x1); for (let i = 0; i < n; i++) put('KERB', x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, ry, [l / n, 1, 1]); };   // 화강석 턱 (한 장 1 m)
  const rect = (x1, x2, z1, z2) => { const t = .075; run(x1, z1 + t, x2, z1 + t); run(x1, z2 - t, x2, z2 - t); run(x1 + t, z2 - .15, x1 + t, z1 + .15); run(x2 - t, z2 - .15, x2 - t, z1 + .15); };
  const B = SEJONG.bed, g = SEJONG.gap, pt = t => [B.x + (B.a - .1) * Math.cos(t), B.zN + (B.b - .1) * Math.sin(t)], tg = Math.acos(g / (B.a - .1)), n = 6;
  for (const s of [0, 1]) for (let i = 0; i < n; i++) { const a = tg * i / n, b = tg * (i + 1) / n, p = pt(s ? PI - a : a), q = pt(s ? PI - b : b); run(...(s ? q : p), ...(s ? p : q)); }
  run(B.x - B.a, B.zN + .075, B.x + B.a, B.zN + .075); { const zs = pt(tg)[1]; for (const s of [-1, 1]) run(B.x + s * g, zs, B.x + s * g, zs - 1.3); }
  rect(ADMIRAL.bed.x1, ADMIRAL.bed.x2, ADMIRAL.bed.z1, ADMIRAL.bed.z2); SEJONG.benches.forEach(([x, z, ry]) => put('BENCH', x, z, ry));
  for (const [k, x, z, ry, q] of FILL) { const c = Math.cos(ry), s = Math.sin(ry);
    if (k === 'motto') put('MOTTO', x, z, ry); else if (k === 'name') put('MOTTO', x, z, ry, .8); else if (k === 'board') put('BOARD', x, z, ry); else if (k === 'tap') put('TAP', x, z, ry); else if (k === 'hose') put('HOSE', x, z, ry); else if (k === 'stoneBench') put('BENCH', x, z, ry);
    else if (k === 'kerbBed') rect(x - q[0] / 2, x + q[0] / 2, z - q[1] / 2, z + q[1] / 2);
    else if (k === 'pots') for (let i = 0; i < q; i++) { const d = (i - (q - 1) / 2) * POT_GAP; put('POT' + ((i * 3 + (x > -50 ? 0 : 2)) % 5), x + d * c, z - d * s, hsh(x + i, z, 4) * .3 - .15); }
    else if (k === 'bikeRack') for (let i = 0; i < q; i++) { const d = (i - (q - 1) / 2) * RACK_GAP; put('RACK', x + d * c, z - d * s, ry, 1, slab(x, z)); } }
  for (const [x, z, ry] of TREE_TAGS) put('TAG', x, z, ry);
  return L;
}
// 화단 흙 [x1, x2, z1, z2, 높이] + 세종상 반원 (북쪽 곧은 변)
export const SOILS = () => [[ADMIRAL.bed.x1 + .14, ADMIRAL.bed.x2 - .14, ADMIRAL.bed.z1 + .14, ADMIRAL.bed.z2 - .14, .13], [GIRL.bed.x1 + .1, GIRL.bed.x2 - .1, GIRL.bed.z1 + .1, GIRL.bed.z2 - .1, .10], ...FILL.filter(f => f[0] === 'kerbBed').map(([, x, z, , q]) => [x - q[0] / 2 + .14, x + q[0] / 2 - .14, z - q[1] / 2 + .14, z + q[1] / 2 - .14, .12])];

// ── 부스 불빛 셰이더 ── 등관(세계 좌표 a → b)에서 가장 가까운 점까지의 거리와 각도로 밝기를 셈한다
const TUBE = { uBL: { value: 0 }, uBA: { value: new THREE.Vector3() }, uBB: { value: new THREE.Vector3() } };
export function boothLit(m, back = 0) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, TUBE); sh.vertexShader = 'varying vec3 vBW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvBW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = 'uniform float uBL; uniform vec3 uBA; uniform vec3 uBB; varying vec3 vBW;\n' + sh.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
${back ? '' : `	{ float bF = step( vBW.y, 0.18 ) * ( 1.0 - smoothstep( 0.400, 0.425, max( abs( vBW.x - ${BOOTH.x.toFixed(3)} ), abs( vBW.z - ${BOOTH.z.toFixed(3)} ) ) ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.085, 0.086, 0.084 ) + diffuseColor.rgb * 0.20, bF ); roughnessFactor = mix( roughnessFactor, 0.93, bF ); metalnessFactor *= 1.0 - 0.94 * bF; }   // 바닥 무늬 강판: 닳고 젖은 때 — 달빛이 비쳐 정전 때에도 하얗게 빛나 보이던 것`}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	{ vec3 bAB = uBB - uBA; vec3 bQ = uBA + bAB * clamp( dot( vBW - uBA, bAB ) / dot( bAB, bAB ), 0.0, 1.0 ) - vBW; float bD = dot( bQ, bQ ); vec3 bN = inverseTransformDirection( normal, viewMatrix ); float bC = dot( bN, normalize( bQ ) );
	bC = ${back ? 'abs( bC ) * 0.55 + 0.45' : 'max( bC, 0.0 ) * 0.86 + 0.05'}; float bIn = smoothstep( 0.60, 0.47, max( abs( vBW.x - ${BOOTH.x.toFixed(3)} ), abs( vBW.z - ${BOOTH.z.toFixed(3)} ) ) ) * step( vBW.y, 2.03 );
	totalEmissiveRadiance += diffuseColor.rgb * ${back ? 'vec3( 0.52, 0.94, 0.98 )' : 'vec3( 0.84, 0.99, 0.97 )'} * ( uBL * bIn * bC * ${back ? '0.95' : '1.25'} / ( bD + 0.30 ) ); }`); };
  m.customProgramCacheKey = () => 'odBooth' + back; Object.assign(m.userData, { noMacro: true, detailed: true, noDetail: true }); return m;
}
// 바닥에 번지는 빛: 등관의 다섯 점에서 바닥 점까지 선을 그어 기둥 · 가로 살 · 전화기 기둥에 가린 만큼 뺀다 (한 번만 셈한다)
export function poolPixels(N = 176, R = 3.4) {
  const O = new Float32Array(N * N), H = 1.945, W = .44, hit = (x, z) => { let s = 0; const d2 = x * x + z * z; if (Math.max(Math.abs(x), Math.abs(z)) < .50) return 0;
    for (let i = 0; i < 5; i++) { const lx = -.27 + i * .135, dx = x - lx; let t = 1, side = ''; for (const [d, o, k] of [[dx, lx, 'x'], [z, 0, 'z']]) if (d) { const u = ((d > 0 ? W : -W) - o) / d; if (u < t) { t = u; side = k + (d > 0 ? 1 : 0); } }
      const y = H * (1 - t), px = lx + dx * t, pz = z * t; if (Math.min(Math.abs(Math.abs(px) - W), 9) < .055 && Math.min(Math.abs(Math.abs(pz) - W), 9) < .055) continue; if (side !== 'z1' && (y < .19 || (y > .79 && y < .89))) continue;
      const tc = -.34 / (z || -1e-6); if (z < 0 && tc < 1) { const cx = lx + dx * tc; if (cx > .09 && cx < .39) continue; } s += side === 'z1' ? 1 : .8; }
    return s / 5 * H * H * H * H / ((H * H + d2) * (H * H + d2)) * Math.max(0, 1 - Math.sqrt(d2) / R); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) O[j * N + i] = hit(((i + .5) / N * 2 - 1) * R, ((j + .5) / N * 2 - 1) * R); return O;
}

const FONT = "'Nanum Myeongjo','Batang','Noto Serif KR','Noto Serif CJK KR','Yu Mincho',serif", SANS = "'Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif";
const PAPER = {   // 게시판 종이 (서북 쉼터)
  head: ['서린고 학사 공지 · 제41회 서린제 무기한 연기', 'Seorin High Notices · 41st Seorin Festival postponed', 'ソリン高 お知らせ · 第41回ソリン祭 無期限延期', '瑞林高中公告 · 第41届瑞林节无限期延期'],
  p: [['서린제 합창 연습 안내', 'Choir rehearsal for the festival', 'ソリン祭 合唱練習のお知らせ', '瑞林节合唱排练通知'], ['야간 자율학습 수칙', 'Evening study rules', '夜間自習の心得', '晚自习守则'], ['방송부원 모집 공고', 'Broadcasting club: members wanted', '放送部員募集', '广播社招募社员'], ['수영장 휴장 안내', 'Swimming pool closed', 'プール休業のお知らせ', '游泳池停用通知'], ['「서린제 · 10월 15~17일」', '"Seorin Festival · Oct. 15–17"', '「ソリン祭 · 10月15~17日」', '“瑞林节 · 10月15–17日”']],
  stamp: ['무기한 연기', 'POSTPONED', '無期限延期', '无限期延期'], phone: ['공중전화', 'Public Phone', '公衆電話', '公用电话'], lcd: [['카드 · 동전', '사용할 수 있습니다'], ['CARD OR COIN', 'READY'], ['カード · 硬貨', '使用できます'], ['磁卡 · 硬币', '可以使用']], lift: [['카드 · 동전을', '넣어 주십시오'], ['INSERT CARD', 'OR COIN'], ['カードか硬貨を', '入れてください'], ['请插入磁卡', '或投入硬币']],
};
// 글씨 한 장의 칸 [x, y, 너비, 높이] / 2048 × 1024
export const CELLS = { sejong: [0, 0, 560, 256], admiral: [568, 0, 520, 293], girl: [1096, 0, 400, 164], clock: [0, 264, 560, 272], motto: [568, 300, 700, 324], name: [1276, 300, 700, 324], tag_zelkova: [1504, 0, 170, 108], tag_ginkgo: [1682, 0, 170, 108], tag_cherry: [1860, 0, 170, 108], donor: [1624, 640, 400, 190], keys: [1504, 116, 150, 180], phone: [1662, 116, 380, 84], head: [0, 544, 560, 60], p0: [0, 640, 262, 360], p1: [270, 640, 262, 360], p2: [540, 640, 262, 360], p3: [810, 640, 262, 360], p4: [1080, 640, 270, 380], blank: [1360, 640, 256, 256] };
function drawText(q, k, L) {   // L = 언어 번호
  q.clearRect(0, 0, 2048, 1024); q.textAlign = 'center'; q.textBaseline = 'middle'; const fit = (t, font, size, w) => { q.font = `${font[0]} ${size}px ${font[1]}`; const m = q.measureText(t).width; if (m > w) q.font = `${font[0]} ${Math.floor(size * w / m)}px ${font[1]}`; };
  const engrave = (t, x, y, col, lo, d = 1.5) => { q.fillStyle = lo; q.fillText(t, x + d * .6, y + d); q.fillStyle = col; q.fillText(t, x, y); };
  const plate = (id, rows, col, lo) => { const [x, y, w, h] = CELLS[id]; let c = y + h * (rows.length === 3 ? .30 : rows.length === 2 ? .38 : .5); rows.forEach((t, i) => { const s = h * (i === 0 ? (rows.length === 1 ? .34 : .33) : .17); fit(t, ['700', FONT], s, w * .90); engrave(t, x + w / 2, c, col, lo); c += h * (i === 0 ? .27 : .19); }); };
  const T = id => TEXT[id].plate[L] || TEXT[id].plate[0];
  plate('sejong', T('sejong'), '#f6e2ac', 'rgba(12,8,4,.95)'); plate('admiral', T('admiral'), '#f6e2ac', 'rgba(12,8,4,.95)'); plate('girl', T('girl'), '#08090a', 'rgba(236,238,234,.6)'); plate('clock', T('clock'), '#d4d2c8', 'rgba(0,0,0,.9)'); plate('motto', T('motto'), '#d8d6cc', 'rgba(0,0,0,.9)'); plate('name', T('name'), '#d8d6cc', 'rgba(0,0,0,.9)'); plate('donor', T('donor'), '#d8d6cc', 'rgba(0,0,0,.9)');
  for (const id of ['tag_zelkova', 'tag_ginkgo', 'tag_cherry']) { const [x, y, w, h] = CELLS[id]; q.fillStyle = '#d8d6c4'; q.fillRect(x, y, w, h); q.strokeStyle = '#2c5a3c'; q.lineWidth = 5; q.strokeRect(x + 6, y + 6, w - 12, h - 12); q.fillStyle = '#1e3a28'; fit(T(id)[0], ['700', SANS], 38, w - 34); q.fillText(T(id)[0], x + w / 2, y + h * .42); q.fillStyle = '#5a6a5c'; q.fillRect(x + 30, y + h * .72, w - 60, 3); }
  { const [x, y, w, h] = CELLS.keys; q.font = `700 24px ${SANS}`; '123456789*0#'.split('').forEach((c, i) => { q.fillStyle = 'rgba(30,30,32,.92)'; q.fillText(c, x + w * (.185 + (i % 3) * .318), y + h * (.138 + Math.floor(i / 3) * .243)); }); }
  { const [x, y, w, h] = CELLS.phone; q.fillStyle = '#1d5b63'; q.beginPath(); q.arc(x + 46, y + h / 2, 32, 0, 7); q.fill(); q.strokeStyle = '#f0f0ea'; q.lineWidth = 9; q.lineCap = 'round'; q.beginPath(); q.arc(x + 46, y + h / 2 + 22, 25, PI * 1.22, PI * 1.78); q.stroke(); q.fillStyle = '#f0f0ea'; for (const s of [-1, 1]) q.fillRect(x + 46 + s * 17 - 7, y + h / 2 + 2, 14, 12); q.fillStyle = '#1d4a50'; q.textAlign = 'left'; fit(PAPER.phone[L], ['700', SANS], 54, w - 104); q.fillText(PAPER.phone[L], x + 94, y + h / 2 + 2); q.textAlign = 'center'; }
  { const [x, y, w, h] = CELLS.head; q.fillStyle = '#1b3228'; q.fillRect(x, y, w, h); q.fillStyle = '#f2ead2'; fit(PAPER.head[L], ['600', SANS], 28, w - 30); q.fillText(PAPER.head[L], x + w / 2, y + h / 2); }
  const wrap = (t, w) => { const ws = /[a-z]/i.test(t) ? t.split(' ').map(s => s + ' ') : t.split(L === 0 ? /(?<= )/ : ''), R = ['']; for (const s of ws) { if (q.measureText(R[R.length - 1] + s).width > w && R[R.length - 1]) R.push(s); else R[R.length - 1] += s; } return R; };
  PAPER.p.forEach((a, i) => { const [x, y, w, h] = CELLS['p' + i], bg = ['#e6dfc8', '#cfd9dc', '#e2cfc6', '#d2dccf', '#dcd2ae'][i], g = q.createLinearGradient(x, y, x + w * .4, y + h); g.addColorStop(0, bg); g.addColorStop(1, '#b8ae92'); q.fillStyle = g; q.fillRect(x, y, w, h);
    q.fillStyle = '#26241f'; q.font = `700 ${i === 4 ? 34 : 28}px ${SANS}`; wrap(a[L], w - 36).forEach((r, k) => q.fillText(r, x + w / 2, y + 44 + k * 36)); q.fillStyle = 'rgba(40,38,34,.42)'; for (let k = 0; k < (i === 4 ? 3 : 8); k++) q.fillRect(x + 26, y + 142 + k * 22, (w - 52) * (.62 + .38 * hsh(i, k, 3)), 5);
    if (i === 4) { q.save(); q.translate(x + w / 2, y + 262); q.rotate(-.09); q.fillStyle = '#ece6d4'; q.fillRect(-122, -44, 244, 88); q.fillStyle = '#9a2a20'; q.font = `800 38px ${SANS}`; fit(PAPER.stamp[L], ['800', SANS], 40, 220); q.fillText(PAPER.stamp[L], 0, 2); q.restore(); } else { q.strokeStyle = 'rgba(150,40,32,.7)'; q.lineWidth = 4; q.strokeRect(x + w - 66, y + h - 62, 40, 40); }
    q.fillStyle = 'rgba(120,104,70,.16)'; q.beginPath(); q.ellipse(x + w * (.2 + .6 * hsh(i, 1)), y + h * .8, 60, 34, 1, 0, 7); q.fill(); q.fillStyle = 'rgba(225,220,196,.75)'; q.fillRect(x + w / 2 - 24, y, 48, 15); });
}
const qd = (id, w, h, W = 2048, H = 1024) => { const g = new THREE.PlaneGeometry(w, h), [x, y, cw, ch] = CELLS[id], u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + 2 + u.getX(i) * (cw - 4)) / W, 1 - (y + 2 + (1 - u.getY(i)) * (ch - 4)) / H); return g; };

// 등나무 덩굴 끝: 깃꼴겹잎 한 가지(작은 잎 11장) 하나를 떨기마다 흩어 놓는다. 시월 하순이라 절반은 졌다
let SPR = null; const sprig = () => { if (SPR) return SPR; const p = [], ix = [], q = (a, b, c, d) => { const i = p.length / 3; p.push(...a, ...b, ...c, ...d); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }, y = t => .02 * Math.sin(t * 9) - .55 * t * t; q([-.0022, 0, 0], [.0022, 0, 0], [.0015, y(.17), .17], [-.0015, y(.17), .17]); q([-.0015, y(.17), .17], [.0015, y(.17), .17], [.001, y(.31), .31], [-.001, y(.31), .31]);
  const leaf = (z, s, l, w) => { const o = [0, y(z), z], d = s ? [s * .86, -.30, .42] : [0, -.5, .86], n = s ? [.42 * w, .06, -.86 * w * s * s] : [w, 0, 0], at = (u, v) => o.map((c, i) => c + d[i] * l * u + n[i] * v); q(at(0, 0), at(.48, .5), at(1, 0), at(.48, -.5)); }; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) leaf(.075 + i * .048, s, .066 - Math.abs(i - 2) * .006, .034); leaf(.31, 0, .064, .036);
  SPR = new THREE.BufferGeometry(); SPR.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); SPR.setIndex(ix); SPR.computeVertexNormals(); return SPR; };
// 시렁 위를 기는 가는 가지 104줄기(가벼운 화질 40) + 가지마다 달린 잎. 가지는 한 메시, 잎은 인스턴스 하나 (그리기 호출 2)
function vines(Q, n) { const g = new THREE.Group(), N = LITE ? 40 : 104, gs = [], C = []; Object.assign(g.userData, FLAG); const h = (i, j) => hsh(i, Q.x + j * 3.1, j);
  for (let i = 0; i < N; i++) { const t0 = ARBOR.vines[i % 2], a = i * 2.4 + h(i, 1) * .9, L = 1.3 + 2.1 * h(i, 2), P = [], up = i % 5 === 0 ? .38 : i % 3 === 0 ? .27 : .10; let x = t0[0] + (i > 7 ? (h(i, 3) - .5) * 5.2 : 0), z = i > 7 ? (h(i, 4) - .5) * 3.2 : t0[1], d = a; if (i > 7 && i % 5 < 2) { z = (i % 2 ? 1 : -1) * (1.62 + .2 * h(i, 4)); d = (i % 4 < 2 ? 0 : PI) + (h(i, 1) - .5) * .5; }   // 다섯에 둘은 가장자리 보를 따라 기어 잎이 처마 밖으로 늘어진다
    for (let k = 0; k < 6; k++) { P.push(new THREE.Vector3(Q.x + Math.max(-3.25, Math.min(3.25, x)), ARBOR.top + .02 + up * Math.sin(k / 5 * PI * .94) + .03 * h(i * 7 + k, 5), Q.z + Math.max(-2.1, Math.min(2.1, z)))); d += (h(i * 5 + k, 6) - .5) * 1.5; x += Math.cos(d) * L / 5 * 1.25; z += Math.sin(d) * L / 5 * .9; } if (i % 3 === 1) P[5].y -= .22; const c = new THREE.CatmullRomCurve3(P); C.push(c); const q = new THREE.TubeGeometry(c, 14, (i < 8 ? .020 : i % 4 === 0 ? .013 : .007) + .009 * h(i, 8), 5, false); gs.push([q, new THREE.Matrix4(), null]); }
  const bm = new THREE.MeshStandardMaterial({ color: 0x4a3e32, roughness: .95 }); bm.name = 'MI_OD_TWIG'; const tw = new THREE.Mesh(collect(null, gs), bm); tw.name = 'OD_ARBOR_twig'; g.add(tw);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .72, side: THREE.DoubleSide }); m.name = 'MI_OD_VINE'; for (const q of [m, bm]) Object.assign(q.userData, { noMacro: true, detailed: true }); const im = new THREE.InstancedMesh(sprig(), m, n), o = new THREE.Object3D(), c = new THREE.Color(), v = new THREE.Vector3(); o.rotation.order = 'YXZ'; im.name = 'OD_ARBOR_leaf'; g.add(im);
  for (let i = 0; i < n; i++) { const e = j => hsh(i, Q.z, j); C[i % N].getPoint(.12 + .88 * Math.sqrt(e(1)), v); const out = Math.abs(v.z - Q.z) > 1.2 || Math.abs(v.x - Q.x) > 2.5; o.position.set(v.x + (e(2) - .5) * .03, v.y + (e(3) - .5) * .02, v.z + (e(4) - .5) * .03); o.rotation.set(out ? .35 + .8 * e(5) : -.35 + 1.0 * e(5), out ? Math.atan2(v.x - Q.x, (v.z - Q.z) * 2) + (e(6) - .5) * 1.8 : e(6) * 6.283, (e(7) - .5) * .8); o.scale.setScalar(.62 + .42 * e(8)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.setHSL(.095 + .06 * e(9), .58 + .16 * e(10), .15 + .12 * e(11)); im.setColorAt(i, c); }
  im.computeBoundingSphere(); for (const q of [im, tw]) { q.castShadow = q.receiveShadow = true; Object.assign(q.userData, FLAG); } return g; }

// 재질별 메시 목록 → 세모를 골라(pick) 자리마다 옮겨 한 지오메트리로 (양자화된 속성도 실수로 풀어 쓴다)
function collect(src, list) {   // list = [[geo, matrix, x중심|null], …]
  const p = [], n = [], u = [], c = [], ix = [], v = new THREE.Vector3(), m3 = new THREE.Matrix3(); let hasC = false;
  for (const [g, m, cx] of list) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, I = g.index, map = new Map(); m3.getNormalMatrix(m); hasC ||= !!C;
    for (let t = 0; t < I.count; t += 3) { const a = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (cx != null && Math.abs((P.getX(a[0]) + P.getX(a[1]) + P.getX(a[2])) / 3 - cx) > 2) continue;
      for (const i of a) { let j = map.get(i); if (j == null) { j = p.length / 3; map.set(i, j); v.fromBufferAttribute(P, i); if (cx != null) v.x -= cx; v.applyMatrix4(m); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(m3).normalize(); n.push(v.x, v.y, v.z); u.push(U.getX(i), U.getY(i)); if (C) c.push(C.getX(i), C.getY(i), C.getZ(i)); } ix.push(j); } } }
  const G = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; G.setAttribute('position', new F(p, 3)); G.setAttribute('normal', new F(n, 3)); G.setAttribute('uv', new F(u, 2)); if (hasC) G.setAttribute('color', new F(c, 3)); G.setIndex(ix); G.computeBoundingSphere(); G.computeBoundingBox(); return G;
}

export function installOutdoor({ scene, world, floors, lite = LITE, lang = () => 'ko', clock = () => 11 * 60 + 40, load } = {}) {
  const OUT = world.OUT || scene, root = new THREE.Group(); root.name = 'OUTDOOR_2008'; Object.assign(root.userData, FLAG); OUT.add(root);
  const L4 = () => Math.max(0, ['ko', 'en', 'ja', 'zh'].indexOf(lang())), get = load || (n => new Promise((res, rej) => new GLTFLoader().load(new URL(`./assets/models/outdoor/SM_OUT_${n}.glb?v=577`, import.meta.url).href, g => res(g.scene), undefined, rej)));
  const M4 = (x, y, z, ry = 0, s = 1) => placeMatrix(x, y, z, ry, s), api = { root, sites: [], ready: null, on: 0, parts: {}, lod: [] }; world.OD = api;
  // 묶음: 가까운 것끼리
  const site = (x, z, r = 15) => { let b = null, bd = r; for (const s of api.sites) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } if (!b) { b = { x, z, g: new THREE.Group(), list: [], far: lite ? 48 : 80 }; b.g.name = `OD_SITE_${api.sites.length}`; Object.assign(b.g.userData, FLAG); root.add(b.g); api.sites.push(b); } return b; };
  const tag = (o, name, cast = true) => { o.name = name; o.castShadow = cast; o.receiveShadow = true; Object.assign(o.userData, FLAG); return o; };
  floors[0].col.push(...outdoorColliders()); world.props.push(...PROPS.filter(p => !p.keep).map(p => ({ ...p })));
  // ── 글씨 한 장 ──
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; let tx = null, lcdT = null, lcdC = null, was = '';
  if (cv) { cv.width = lite ? 1024 : 2048; cv.height = cv.width / 2; tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; lcdC = document.createElement('canvas'); lcdC.width = 256; lcdC.height = 96; lcdT = new THREE.CanvasTexture(lcdC); lcdT.colorSpace = THREE.SRGBColorSpace; }
  api.lcd = (lift = false) => { if (!lcdC) return; const q = lcdC.getContext('2d'); if (!q) return; q.fillStyle = '#16210f'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#a7d864'; q.textAlign = 'center'; q.textBaseline = 'middle'; PAPER[lift ? 'lift' : 'lcd'][L4()].forEach((t, i) => { q.font = `600 29px ${SANS}`; const w = q.measureText(t).width; if (w > 240) q.font = `600 ${Math.floor(29 * 240 / w)}px ${SANS}`; q.fillText(t, 128, 28 + i * 40); }); lcdT.needsUpdate = true; };
  const redraw = () => { was = lang(); if (cv) { const q = cv.getContext('2d'); if (q) { q.setTransform(cv.width / 2048, 0, 0, cv.width / 2048, 0, 0); drawText(q, null, L4()); tx.needsUpdate = true; } } api.lcd(!!api.lifted); };
  const inkM = new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .5, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .035 }); inkM.name = 'MI_OD_INK'; const sheetM = new THREE.MeshStandardMaterial({ map: tx, roughness: .85, side: THREE.DoubleSide }); sheetM.name = 'MI_OD_SHEET'; for (const m of [inkM, sheetM]) Object.assign(m.userData, { noMacro: true, detailed: true });
  const ink = (id, S, w, h, y, z, tilt = 0, mat = inkM) => { const g = new THREE.Group(); g.position.set(S.x, 0, S.z); g.rotation.y = S.ry; const m = tag(new THREE.Mesh(qd(id, w, h), mat), 'OD_TEXT_' + id, false); m.position.set(0, y, z); m.rotation.x = tilt; m.renderOrder = 2; g.add(m); Object.assign(g.userData, FLAG); return g; };
  // ── 디딤돌 · 기증 표석 · 흙 (모형 없이 바로) ──
  const st = [], stone = (x, z, w, d, h, ry, k) => { const s = new THREE.Shape(), n = 9; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = .86 + .22 * hsh(x + i * .37, z, k); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * r, Math.sin(a) * d / 2 * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h - .012, bevelEnabled: true, bevelSize: .014, bevelThickness: .012, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-HP); g.rotateY(ry); g.translate(x, -.02, z); const p = g.attributes.position, u = g.attributes.uv, nr = g.attributes.normal; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.abs(nr.getY(i)) > .5 ? p.getX(i) : p.getX(i) + p.getZ(i)) / .6, (Math.abs(nr.getY(i)) > .5 ? p.getZ(i) : p.getY(i)) / .6); st.push(g); };
  for (let i = 0; STONES.x1 + i * STONES.step <= STONES.x2 + .01; i++) { const x = STONES.x1 + i * STONES.step, z = STONES.z + (hsh(i, 2) - .5) * .16; stone(x, z, .56, .44, .06, hsh(i, 5) * .7, i); }
  SEJONG.steps.forEach(([x, z], i) => stone(x + (hsh(i, 7) - .5) * .12, z, .62, .40, .155, hsh(i, 9) * .4, 40 + i));
  // ── 나무 (있는 모형) ──
  try { vegCarrier(OUT, 'outdoor578', TREES.map(([k, x, z, s], i) => ({ k, m: M4(x, 0, z, hsh(x, z, 3) * 6.283, s * (.94 + .12 * hsh(x, z, 4))), c: new THREE.Color().setHSL(...{ zelkova: [.082 + .03 * hsh(x, z, 5), .50, .20 + .05 * hsh(x, z, 6)], ginkgo: [.118 + .02 * hsh(x, z, 5), .66, .30 + .07 * hsh(x, z, 6)], cherry: [.035 + .035 * hsh(x, z, 5), .58, .25 + .06 * hsh(x, z, 6)] }[k]) }))); } catch (e) { console.warn('[outdoor] 나무', e && e.message); }

  // ── 소품을 묶음에 나눠 담는다 ──
  for (const [k, x, z, ry, s, y] of pieces()) site(x, z).list.push([k, M4(x, y, z, ry, s)]);
  for (const S of [SEJONG, ADMIRAL, GIRL, CLOCK]) { const s = site(S.x, S.z, 6); S === GIRL || (s.far = lite ? 90 : 130); }
  const inkAt = [];
  for (const id of Object.keys(PLATE)) { const [S, w, h, y, z, t] = PLATE[id]; inkAt.push([S.x, S.z, ink(id, S, w, h, y, z, t)]); }
  for (const f of FILL) if (f[0] === 'motto' || f[0] === 'name') { const k = f[0] === 'name' ? .8 : 1; inkAt.push([f[1], f[2], ink(f[0], { x: f[1], z: f[2], ry: f[3] }, 1.44 * k, .667 * k, .98 * k, .4335 * k)]); }
  inkAt.push([DONOR.x, DONOR.z, ink('donor', { x: DONOR.x, z: DONOR.z, ry: 0 }, .44, .209, .98 * .30 - .02, .4335 * .34)]);
  for (const [x, z, ry, k] of TREE_TAGS) inkAt.push([x, z, ink(k, { x, z, ry }, .164, .102, .3975, -.0128, -.42, sheetM)]);
  for (const [x, z, g] of inkAt) { site(x, z).g.add(g); const m = g.children[0]; api.parts[m.name] = m; }
  // 게시판 종이 · 유리 두 짝
  { const f = FILL.find(q => q[0] === 'board'), g = new THREE.Group(); g.position.set(f[1], 0, f[2]); g.rotation.y = f[3]; Object.assign(g.userData, FLAG); const P = api.papers = [];
    for (const [id, x, y, w, h, r] of [['head', -.72, 2.0, 1.30, .139, 0], ['p0', -1.20, 1.50, .42, .58, .02], ['p1', -.75, 1.53, .42, .58, -.015], ['p4', -.28, 1.47, .46, .65, .01], ['p2', .31, 1.51, .42, .58, .025], ['p3', .84, 1.49, .42, .58, -.03]]) { const q = new THREE.PlaneGeometry(w, h, 1, id === 'head' ? 1 : 5), a = qd(id, w, h).attributes.uv, U = q.attributes.uv, o = q.attributes.position, u0 = a.getX(0), u1 = a.getX(1), v1 = a.getY(0), v0 = a.getY(2); for (let i = 0; i < U.count; i++) { const v = U.getY(i); U.setXY(i, u0 + (u1 - u0) * U.getX(i), v0 + (v1 - v0) * v); if (id !== 'head') { o.setZ(i, .016 * (1 - v) ** 2 * (.6 + hsh(x, i, 1))); } } q.translate(0, -h / 2, 0); q.computeVertexNormals();
      const m = tag(new THREE.Mesh(q, sheetM), 'OD_PAPER_' + id, false); m.position.set(x, y + h / 2, -.0425); m.rotation.z = r; g.add(m); P.push(m); }
    api.board = g; site(f[1], f[2]).g.add(g); }

  // ── 모형 읽기 ──
  const parts = src => { const by = []; src.updateMatrixWorld(true); src.traverse(o => { if (o.isMesh) by.push(o); }); return by; }; let gran = null;
  const matOf = m => { if (m.name === 'MI_OUT_Granite') { if (gran) { if (gran !== m) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap']) m[k] && m[k].dispose(); return gran; } gran = m; } if (/SEJONG|ADMIRAL/.test(m.name)) { m.color.setRGB(3.1, 2.8, 2.42); m.metalness = .5; m.envMapIntensity = 1.6; m.emissiveMap = m.map; m.emissive.setRGB(.115, .12, .135); }   // 청동: 그림의 밝기로는 밤에도 낮에도 검은 덩어리로만 보여 결이 읽히게 밝히고, 등 뒤 현관 불빛에 얼굴이 묻히지 않게 하늘빛을 조금 구워 넣는다 (새 조명 없음)
    Object.assign(m.userData, { noMacro: true, detailed: true }); if (m.map) m.map.anisotropy = 4; return m; };
  const jobs = [], job = (n, f) => jobs.push(get(n).then(s => s && f(s)).catch(e => console.warn('[outdoor]', n, e && e.message)));
  // 가까운 것 · 먼 것을 가진 모형 (동상 · 시계탑)
  const big = (n, S, near) => job(n, src => { src.updateMatrixWorld(true); const s = site(S.x, S.z), w = M4(S.x, 0, S.z, S.ry), e = { x: S.x, z: S.z, near, n: [], f: [], site: s }; src.children.slice().forEach(c => { const far = c.name.endsWith('_L'); if (!far && c.name !== 'SM_OUT_' + n) return; parts(c).forEach(o => { const m = tag(new THREE.Mesh(o.geometry, matOf(o.material)), `OD_${n}${far ? '_L' : ''}_${o.material.name.slice(7)}`); m.matrixAutoUpdate = false; m.matrix.copy(w).multiply(o.matrixWorld); m.matrixWorldNeedsUpdate = true; m.visible = far; s.g.add(m); e[far ? 'f' : 'n'].push(m); }); }); api.lod.push(e);
    if (n === 'CLOCK') { const D = e.dial = e.n.concat(e.f).filter(m => /CLOCK$/.test(m.material.name)).map(m => m.material)[0]; if (D) { D.emissive.set(0xffffff); D.emissiveIntensity = 0; api.dial = D; } const hm = D.clone(); hm.emissiveMap = null; hm.emissive.set(0); hm.name = 'MI_OUT_HAND'; hm.userData = { noMacro: true, detailed: true };
      api.hands = ['HAND_H', 'HAND_M'].map(k => { const o = src.getObjectByName(k), g = (o.isMesh ? o : o.children[0]).geometry, im = tag(new THREE.InstancedMesh(g, hm, 4), 'OD_' + k, false); im.frustumCulled = false; s.g.add(im); return im; }); setHands(true); } });
  big('SEJONG', SEJONG, 24); big('ADMIRAL', ADMIRAL, 24); big('GIRL', GIRL, 20); big('CLOCK', CLOCK, 30);
  // 바늘: 시각이 바뀔 때만 네 면을 고친다
  let shown = -1; const A = new THREE.Matrix4(), B = new THREE.Matrix4(), C = new THREE.Matrix4(); const setHands = force => { const t = Math.floor(clock()) % 720; if (!api.hands || (t === shown && !force)) return; shown = t; api.time = t; const a = [t / 720, (t % 60 + (api.shiver || 0)) / 60]; api.hands.forEach((im, i) => { for (let k = 0; k < 4; k++) { M4(0, 0, 0); A.copy(M4(CLOCK.x, 0, CLOCK.z, CLOCK.ry + k * HP)); B.makeTranslation(0, CLOCK.dial.y, .6545); C.makeRotationZ(-a[i] * PI * 2); im.setMatrixAt(k, A.multiply(B).multiply(C)); } im.instanceMatrix.needsUpdate = true; }); }; api.setHands = setHands;
  // 화단 소품: 묶음마다 재질별로 하나씩
  for (const f of ['GARDA', 'GARDB']) job(f, src => { const o = parts(src)[0], mt = matOf(o.material); for (const s of api.sites) { const L = s.list.filter(q => PIECE[q[0]][0] === f); if (!L.length) continue; s.g.add(tag(new THREE.Mesh(collect(null, L.map(([k, m]) => [o.geometry, m, PIECE[k][1] * 4])), mt), 'OD_' + f + '_' + api.sites.indexOf(s))); } });
  // 등나무 쉼터: 몸체 + 잎(있는 덩굴 모형) + 나무 의자
  for (const Q of ARBORS) { const s = site(Q.x, Q.z, 8); s.far = lite ? 55 : 95; s.g.add(vines(Q, lite ? 480 : 1500)); out08Instances(s.g, 'bench', ARBOR.benches.map(([x, z, ry]) => M4(Q.x + x, 0, Q.z + z, ry)), { cast: true, userData: FLAG }).name = 'OD_ARBOR_bench'; }
  job('ARBOR', src => { const o = parts(src)[0], mt = matOf(o.material); { const p = o.geometry.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(p.getY(i) < .30 ? .34 + .66 * Math.max(0, p.getY(i) / .30) : 1, i * 3, i * 3 + 3); o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); mt.vertexColors = true; }   // 기둥 발치의 흙때
    for (const Q of ARBORS) { const m = tag(new THREE.Mesh(o.geometry, mt), 'OD_ARBOR'); m.position.set(Q.x, 0, Q.z); site(Q.x, Q.z, 8).g.add(m); } });
  out08Instances(site(GIRL.x, GIRL.z).g, 'bench', GIRL.benches.map(([x, z, ry]) => M4(x, 0, z, ry)), { cast: true, userData: FLAG }).name = 'OD_GIRL_bench';
  // 자전거: 거치대마다 몇 대 (경비실 옆 자전거와 같은 모형)
  { const at = BIKES; api.bikes = at;
    if (load !== null) import('./rebuild/models.js?v=580').then(R => { for (const s of new Set(at.map(q => site(q[0], q[1])))) R.placeModels(s.g, at.filter(q => site(q[0], q[1]) === s).map(([x, z, ry]) => ({ name: 'guard/SM_GRD_BICY', x, y: slab(x, z), z, ry }))); }).catch(e => console.warn('[outdoor] 자전거', e && e.message)); }
  // 돌 재질이 오면 디딤돌에도 입힌다
  { const g = collect(null, st.map(q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); return [q, new THREE.Matrix4(), null]; })), c = new Float32Array(g.attributes.position.count * 3).fill(.86); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = tag(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8c8880, roughness: .9 })), 'OD_STEPS', false); root.add(m); api.steps = m; }
  { const s = site(DONOR.x, DONOR.z); s.list.push(['MOTTO', M4(DONOR.x, -.02, DONOR.z, 0, [.30, .30, .34])]); }
  // 흙
  { const p = [], n = [], u = [], ix = [], V = (x, y, z) => { p.push(x, y, z); n.push(0, 1, 0); u.push(x / 1.1, z / 1.1); return p.length / 3 - 1; }, hum = (x, z) => .022 * (Math.sin(x * 5.3 + z * 2.1) + Math.sin(z * 7.7 - x * 3.1));
    for (const [x1, x2, z1, z2, y] of SOILS()) { const a = Math.max(2, Math.round((x2 - x1) / .4)), b = Math.max(2, Math.round((z2 - z1) / .4)), id = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const x = x1 + (x2 - x1) * i / a, z = z1 + (z2 - z1) * j / b, e = Math.min(1, Math.min(i, a - i, j, b - j)); id.push(V(x, y - .05 + e * (.05 + hum(x, z)), z)); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = j * (a + 1) + i; ix.push(id[q], id[q + a + 1], id[q + 1], id[q + 1], id[q + a + 1], id[q + a + 2]); } }
    { const Q = SEJONG.bed, R = 7, N = 20, id = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const t = PI * i / N, k = j / R, x = Q.x + (Q.a - .16) * k * Math.cos(t), z = Q.zN + .10 + (Q.b - .26) * k * Math.sin(t); id.push(V(x, .10 + (j === R || i === 0 || i === N ? 0 : hum(x, z) * .8), z)); } for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; ix.push(id[q], id[q + 1], id[q + N + 1], id[q + 1], id[q + N + 2], id[q + N + 1]); } }
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(p, 3)); g.setAttribute('normal', new F(n, 3)); g.setAttribute('uv', new F(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const T = typeof document !== 'undefined' ? k => { const t = new THREE.TextureLoader().load(new URL(`./assets/tex/veg_soil_${k}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; } : () => null; const mt = new THREE.MeshStandardMaterial({ map: T('map'), normalMap: T('normal'), color: 0xb8aea2, roughness: 1 }); mt.name = 'MI_OD_SOIL'; mt.userData.surface = 'dirt'; root.add(tag(new THREE.Mesh(g, mt), 'OD_SOIL', false));
    // 등나무 아래 밟혀 드러난 마사토: 가장자리가 잔디로 스며든다 (정점 투명도)
    const P2 = [], U2 = [], C2 = [], I2 = [], NX = 30, NZ = 20, hx = ARBOR.W / 2 + .55, hz = ARBOR.D / 2 + .55; for (const Q of ARBORS) { const b0 = P2.length / 3; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const lx = (i / NX * 2 - 1) * hx, lz = (j / NZ * 2 - 1) * hz, x = Q.x + lx, z = Q.z + lz, e = Math.min(hx - Math.abs(lx), hz - Math.abs(lz)), w = .22 * (Math.sin(x * 3.1 + z * 1.7) + Math.sin(z * 4.3 - x * 2.2)); P2.push(x, .016, z); U2.push(x / 1.9, z / 1.9); const a = e < .01 ? 0 : Math.max(0, Math.min(1, (e + w * .6 - .06) / .62)); C2.push(1, 1, 1, a * a * (3 - 2 * a)); if (i < NX && j < NZ) { const q = b0 + j * (NX + 1) + i; I2.push(q, q + NX + 1, q + 1, q + 1, q + NX + 1, q + NX + 2); } } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new F(P2, 3)); g2.setAttribute('normal', new F(P2.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g2.setAttribute('uv', new F(U2, 2)); g2.setAttribute('color', new F(C2, 4)); g2.setIndex(I2); const tm = k => (typeof document !== 'undefined' ? outTex('masato', k) : null), m2 = new THREE.MeshStandardMaterial({ map: tm(), normalMap: tm('normal'), color: 0xa89c88, roughness: 1, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m2.name = 'MI_OD_MASATO'; Object.assign(m2.userData, { surface: 'dirt', noMacro: true, detailed: true }); const q2 = tag(new THREE.Mesh(g2, m2), 'OD_ARBOR_ground', false); q2.renderOrder = 1; root.add(q2); }

  // ── 공중전화 부스 ──
  { const Q = BOOTH, g = new THREE.Group(), s = site(Q.x, Q.z, 4); s.far = lite ? 90 : 130; g.name = 'OD_BOOTH'; Object.assign(g.userData, FLAG); g.position.set(Q.x, 0, Q.z); g.rotation.y = Q.ry; s.g.add(g); g.updateMatrixWorld(true); TUBE.uBA.value.set(-.28, 1.945, 0).applyMatrix4(g.matrixWorld); TUBE.uBB.value.set(.28, 1.945, 0).applyMatrix4(g.matrixWorld); api.booth = g;
    const ph = new THREE.Group(); ph.position.set(Q.phone.side, Q.phone.y, -.34); g.add(ph); api.phone = ph; const hs = new THREE.Group(); hs.position.set(-.090, .290, .152); ph.add(hs); api.handset = hs;
    job('BOOTH', q => { const o = parts(q)[0]; g.add(tag(new THREE.Mesh(o.geometry, boothLit(o.material)), 'OD_BOOTH_frame')); }); job('PHONE', q => { const o = parts(q)[0]; ph.add(tag(new THREE.Mesh(o.geometry, boothLit(o.material)), 'OD_PHONE')); }); job('HANDSET', q => { const o = parts(q)[0]; hs.add(tag(new THREE.Mesh(o.geometry, boothLit(o.material)), 'OD_HANDSET')); });
    // 유리: 세 면 × 위 · 아래 (긁힘 · 먼지 그림 왼쪽 반 = 위, 오른쪽 반 = 아래)
    const gl = [], paper = HP; for (const [cx, cz, ry] of [[0, -.44, 0], [-.44, 0, HP], [.44, 0, -HP]]) for (const [y0, y1, u0] of [[.88, 1.945, ry === paper ? 0 : .5], [.185, .80, .5]]) { const q = new THREE.PlaneGeometry(.81, y1 - y0), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u0 + (ry < 0 ? 1 - u.getX(i) : u.getX(i)) * .5); q.rotateY(ry); q.translate(cx, (y0 + y1) / 2, cz); gl.push([q, new THREE.Matrix4(), null]); }
    const gt = typeof document !== 'undefined' ? new THREE.TextureLoader().load(new URL('./assets/tex/od_glass.webp', import.meta.url).href) : null; if (gt) { gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 4; } const gm = new THREE.MeshStandardMaterial({ map: gt, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .22, metalness: 0, envMapIntensity: 1.4 }); gm.name = 'MI_OD_GLASS'; const G = tag(new THREE.Mesh(collect(null, gl), boothLit(gm, 1)), 'OD_BOOTH_glass', false); G.renderOrder = 4; g.add(G); api.glass = gm;
    // 등관 · 화면 · 숫자판 · 흰 띠 글씨 · 바닥 빛
    const tb = tag(new THREE.Mesh(new THREE.CylinderGeometry(.0135, .0135, .575, 10).rotateZ(HP), new THREE.MeshBasicMaterial({ color: 0x8a9090 })), 'OD_BOOTH_tube', false); tb.position.y = 1.941; g.add(tb); api.tube = tb.material;
    const lm = new THREE.MeshBasicMaterial({ map: lcdT, color: 0x60705a }), sc = tag(new THREE.Mesh(new THREE.PlaneGeometry(.112, .040), lm), 'OD_PHONE_lcd', false); sc.position.set(.0435, .4035, .1562); ph.add(sc); api.screen = lm;
    const km = boothLit(inkM.clone()), ky = tag(new THREE.Mesh(qd('keys', .112, .150), km), 'OD_PHONE_keys', false); ky.position.set(.022, .268, .1548); ph.add(ky); for (const [x, z, ry] of [[0, .4805, 0], [.4805, 0, HP], [-.4805, 0, -HP]]) { const m = tag(new THREE.Mesh(qd('phone', .56, .124), inkM), 'OD_BOOTH_sign', false); m.position.set(x, 2.122, z); m.rotation.y = ry; g.add(m); }
    if (typeof document !== 'undefined') { const N = 176, c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); if (q && q.createImageData) { const P = poolPixels(N), im = q.createImageData(N, N); for (let i = 0; i < P.length; i++) { const v = Math.min(255, P[i] * 255); im.data.set([v, v, v, 255], i * 4); } q.putImageData(im, 0, 0); } const t = new THREE.CanvasTexture(c); const m = tag(new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8).rotateX(-HP), new THREE.MeshBasicMaterial({ map: t, color: 0xb8d0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), 'OD_BOOTH_pool', false); m.position.y = .058; m.renderOrder = 3; g.add(m); api.pool = m; } }

  // ── 매 프레임: 먼 것 감추기 · 먼 모형 · 바늘 · 불빛 ──   o: { x, z, day(0~1), live(외등 회로), calm }
  let acc = 9, fl = 0, T = 0; api.tick = (dt, o) => { acc += dt; T += dt; const live = o.live ? 1 : 0, was0 = api.on; api.on += (live - api.on) * Math.min(1, dt * 9); if (Math.abs(api.on - live) < .01) api.on = live;
    if (acc > .2) { acc = 0; for (const s of api.sites) s.g.visible = Math.hypot(s.x - o.x, s.z - o.z) < s.far; for (const e of api.lod) { const d = Math.hypot(e.x - o.x, e.z - o.z), nr = d < e.near * (lite ? .6 : 1) + (e.is ? 1.5 : 0); e.is = nr; for (const m of e.n) m.visible = nr; for (const m of e.f) m.visible = !nr; } setHands(); if (was !== lang()) redraw(); }
    let k = api.on; if (live && !o.calm) { fl -= dt; if (fl < -23 - 17 * hsh(Math.floor(T / 7), 1)) fl = .42; if (fl > 0) k *= Math.sin(fl * 61) > .1 ? .25 : 1; }   // 낡은 등관: 이따금 두어 번 깜박인다
    if (k === api.k && o.day === api.day) return; api.k = k; api.day = o.day; const nt = 1 - (o.day || 0); TUBE.uBL.value = k * (.30 + .42 * nt); if (api.tube) { const q = .035 + .26 * (1 - nt); api.tube.color.setRGB(q + 1.76 * k, q + 1.9 * k, q + 1.84 * k); }; if (api.pool) { api.pool.material.opacity = k * nt * .55; api.pool.visible = k * nt > .01; } if (api.screen) api.screen.color.setScalar(.10 + .75 * k); if (api.dial) api.dial.emissiveIntensity = k * (.10 + .62 * nt); };
  redraw(); api.redraw = redraw; api.ready = Promise.all(jobs).then(() => { if (gran && api.steps) { api.steps.material = gran; } return api; }); return api;
}
