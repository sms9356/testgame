// 복도 재설계 v571 — 재질 · 형광등 · 북쪽 창 안전봉 · 돌출 실명판 · 나뭇결 2단 사물함 (문과 창은 doors08.js)
//   mainBuilding.js 가 CORR8 일 때만 부른다 (?nocorr8 = 옛 복도). 좌표는 모두 건물 안쪽 좌표 (별관은 다 지은 뒤 180° 돌린다).
//   텍스처: tools/tex/corr08_tex.py → assets/tex/{terrazzo08,wain08,locker08}_*.webp (출처 docs/TEXTURE_SOURCES.md)
//   C = mainBuilding 의 c8() : { THREE, S, box, G, col, mat, lights, zN, LITE … } — box / G 는 재질 키마다 한 메시로 합쳐지므로 드로우콜이 늘지 않는다
const HP = Math.PI / 2;
// 하부벽 색 (본관 바랜 민트 · 별관 옅은 청회). wain08_map 평균 sRGB .90 으로 나눠, 화면 평균이 이 색이 되게 한다
const WAIN = { main: 0x9fb8ae, annex: 0x8fb0bd }, WAIN_MEAN = .787, OAK_MEAN = [.418, .242, .107];   // 선형 값
const ATLAS = new WeakMap();   // signC 재질 → 실명판 아틀라스 상태

// ── 재질 ─────────────────────────────────────────────────────
export function addMats({ THREE, M, mat, tx, UVM, MAINB, canvasTex }) {
  const Std = o => new THREE.MeshStandardMaterial(o), tint = (hex, mean) => { const c = new THREE.Color(hex), m = [].concat(mean); c.r /= m[0]; c.g /= m[1] ?? m[0]; c.b /= m[2] ?? m[0]; return c; };
  // 하부벽: 유성페인트 붓칠. 결(노멀)은 .83 m 마다, 얼룩(색)은 2.5 m 마다 반복 — 두 주기가 달라 반복이 덜 보인다
  mat.wainC = M('wainC', () => { const n = tx('wain08_normal.webp'); n.repeat?.set(3, 3); return Std({ map: tx('wain08_map.webp', true), normalMap: n, normalScale: new THREE.Vector2(.8, .8), color: tint(MAINB ? WAIN.main : WAIN.annex, WAIN_MEAN), roughness: .5 }); });
  // 본관 복도 바닥: 인조석 물갈기 + 1.2 m 황동 줄눈 (줄눈은 그림 속). 옛 terrazzo 노멀은 300 각 타일 줄이 남아 있어 쓰지 않는다. 거칠기 평균 .37 — 너무 번들거리면 roughness 를 1.35 까지
  mat.terrC = M('terrC', () => Std({ map: tx('terrazzo08_map.webp', true), roughnessMap: tx('terrazzo08_rough.webp'), roughness: 1 }));
  mat.terrC.userData.surface = 'terrazzo';
  // 문틀 · 문짝을 상자로 지을 때 (LITE · 모델 실패) 와 나눈 방 세로 기둥: 본관 갈색 니스 나무 · 별관 참나무 필름 · 흰 PVC
  const oak = (hex, r) => Std({ map: tx('fac_oak_map.webp', true), roughnessMap: tx('fac_oak_rough.webp'), roughness: r, color: tint(hex, OAK_MEAN) });
  mat.timberM = M('timberM', () => oak(0x845739, .8));   // 색은 구운 모형의 실제 평균에 맞춘다 (옆에 붙는 기둥 · 창턱이 튀지 않게)
  mat.filmA = M('filmA', () => oak(0xbf9e6f, .75));
  mat.pvcA = M('pvcA', () => Std({ color: 0xe2e0d4, roughness: .42, map: canvasTex ? canvasTex(4, 4, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }) : null }));   // 흰 맵: 공용 질감 보강이 가는 창틀에 무늬를 늘여 붙이지 않게
  // 나뭇결 2단 사물함 (문 · 옆판 · 상판이 한 재질) — 교실 안 철제 사물함(lockerF · lockerS)은 그대로 둔다
  mat.lockerC = M('lockerC', () => { const m = Std({ map: tx('locker08_map.webp', true), normalMap: tx('locker08_normal.webp'), roughness: .52 }); m.userData.noDetail = true; return m; });   // noDetail: 철제 사물함용 찌그러짐 무늬를 덧입히지 않는다
  mat.signC = M('signC', () => signMat(THREE, MAINB));
  Object.assign(UVM, { wainC: 2.5, terrC: 2.4, timberM: 1.2, filmA: 1.2, pvcA: 1.2, signC: 1 });
}
// 교실 안에서도 함께 쓰는 옛 철제 사물함 재질 — 복도는 lockerC 를 쓰므로 그대로 돌려준다
export const lockerMat = ({ THREE, tx, PT }) => new THREE.MeshStandardMaterial({ map: PT.lockerDoors(), normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.4, .4), roughness: .5, metalness: .35 });

// ── 형광등 ───────────────────────────────────────────────────
// 불 꺼짐 덮개는 lampCover.js 가 여기 적은 모양(tube · louver) 그대로 만든다
export function lamp(C, x, yc, z, MAINB) {
  const { THREE, box, G, LITE } = C, a = .6; C.lights.push({ x, y: yc - .15, z, a, b: MAINB ? .06 : .15, ...(MAINB ? { tube: LITE ? .0235 : .0185 } : { louver: .1425 }) });   // a · b: 등 반 크기 (v570 바닥 반사가 읽는다)
  if (MAINB) {   // 노출 2등용: 산 모양 흰 갓 + FL40 관 2개 + 양 끝 소켓
    if (LITE) { box('white', x - .62, x + .62, yc - .035, yc, z - .06, z + .06); [-1, 1].forEach(s => box('lamp', x - a, x + a, yc - .068, yc - .036, z + s * .042 - .015, z + s * .042 + .015)); return; }
    G('white', prism(THREE, .606, .06, .022, .040).translate(x, yc, z));
    [-1, 1].forEach(s => { G('lamp', new THREE.CylinderGeometry(.0155, .0155, a * 2, 8, 1, true).rotateZ(HP).translate(x, yc - .053, z + s * .043)); });
    [-1, 1].forEach(s => box('white', x + s * .613 - .012, x + s * .613 + .012, yc - .070, yc, z - .061, z + .061));   // 끝 소켓 판 (관 2개를 문다)
    return;
  }
  // 별관: 매입 루버 2등 — 천장에 얕게 물린 테 + 발광면 + 가로 살 5 · 세로 살 1
  const b = .15, yb = yc - .045; box('white', x - .62, x + .62, yb, yc, z - b - .02, z - b); box('white', x - .62, x + .62, yb, yc, z + b, z + b + .02); box('white', x - .62, x - a, yb, yc, z - b, z + b); box('white', x + a, x + .62, yb, yc, z - b, z + b);
  G('lamp', new THREE.PlaneGeometry(a * 2, b * 2).rotateX(HP).translate(x, yc - .006, z));
  if (LITE) return;
  for (let k = 1; k < 6; k++) { const q = x - a + k * a / 3; box('white', q - .004, q + .004, yb + .004, yc - .008, z - b, z + b); }
  box('white', x - a, x + a, yb + .006, yc - .008, z - .005, z + .005);
}
// 사다리꼴 기둥 (윗면은 천장에 붙어 안 보인다): 길이 2L, 윗폭 2w, 아랫폭 2v, 높이 h — 원점 = 천장면
function prism(THREE, L, w, v, h) {
  const P = [], N = [], U = [], I = [], n = Math.hypot(h, w - v), q = (pts, nx, ny, nz) => { const i = P.length / 3; pts.forEach(p => { P.push(...p); N.push(nx, ny, nz); U.push(p[0] / 1.4 + .5, (Math.abs(ny) > .9 ? p[2] : p[1]) / 1.4 + .5); }); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  q([[-L, -h, -v], [L, -h, -v], [L, -h, v], [-L, -h, v]], 0, -1, 0);
  q([[-L, -h, v], [L, -h, v], [L, 0, w], [-L, 0, w]], 0, -(w - v) / n, h / n);
  q([[L, -h, -v], [-L, -h, -v], [-L, 0, -w], [L, 0, -w]], 0, -(w - v) / n, -h / n);
  const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}

// ── 북쪽 복도창: 가로 살 1줄 + 안전봉 2줄 (Ø38, 창턱 위 12 · 26 cm) ──
export function northBars(C, r, y0) {
  if (C.LITE) return; const { THREE, box, G, zN } = C, a = r.x1 + 1.5, b = r.x2 - 1.5, zc = zN - .15, zr = zN - .04, R = .019, n = 4, mid = (a + b) / 2;
  box('aluW', a + .05, b - .05, y0 + 1.48, y0 + 1.52, zc - .064, zc + .064);
  for (const y of [y0 + 1.22, y0 + 1.36]) {
    for (const [p, q] of [[a, mid], [mid, b]]) G('alu', new THREE.CylinderGeometry(R, R, q - p, 10, 1, true).rotateZ(HP).translate((p + q) / 2, y, zr));
    for (const [e, s] of [[a, 1], [b, -1]]) { G('alu', new THREE.CylinderGeometry(.034, .034, .008, 10, 1, true).rotateZ(HP).translate(e + s * .004, y, zr)); G('alu', new THREE.CircleGeometry(.034, 10).rotateY(s * HP).translate(e + s * .008, y, zr)); }   // 창 옆벽에 박은 받침
    for (let k = 1; k < n; k++) { const x = a + k * (b - a) / n; box('alu', x - .007, x + .007, y - .011, y + .011, zc + .055, zr); }   // 세로 창살에서 나온 까치발
  }
}

// ── 돌출 실명판: 짙은 판 .44 × .16, 흰 글씨. 건물마다 아틀라스 한 장 (본관 4 × 10칸 1024², 별관 4 × 5칸 1024 × 512) ──
const CW = 256, CH = 93, SG = { silver: [40, 24], dark: [120, 24] };   // 칸 크기(px) · 맨 아래 남는 띠의 단색 자리 (x, 아래에서 px)
function signMat(THREE, MAINB) {
  const W = 1024, H = MAINB ? 1024 : 512, rows = Math.floor((H - 40) / CH), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#20262b'; g.fillRect(0, 0, W, H); g.fillStyle = '#a9adb0'; g.fillRect(0, H - 40, 80, 40); g.fillStyle = '#20262b'; g.fillRect(80, H - 40, 80, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .42, metalness: .05 }); ATLAS.set(m, { g, t, W, H, rows, cells: new Map() }); return m;
}
function signCell(m, text) {
  const A = ATLAS.get(m); let i = A.cells.get(text); if (i != null) return i; i = A.cells.size;
  if (i >= A.rows * 4) { console.warn('[corr8] 실명판 칸이 모자람', text); return A.rows * 4 - 1; }
  A.cells.set(text, i); const { g } = A, x = (i % 4) * CW, y = (i >> 2) * CH;
  g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + CH); gr.addColorStop(0, '#2b3238'); gr.addColorStop(1, '#1b2025'); g.fillStyle = gr; g.fillRect(x, y, CW, CH);   // 짙은 아크릴 판
  g.strokeStyle = '#9ba1a5'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, CW - 4, CH - 4); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.strokeRect(x + 4.5, y + 4.5, CW - 9, CH - 9);   // 알루미늄 테
  const cls = /^\d+-\d+$/.test(text), s = cls ? text.replace('-', ' - ') : text.length <= 3 ? [...text].join(' ') : text, px = cls ? 68 : text.length <= 3 ? 58 : text.length === 4 ? 54 : text.length === 5 ? 46 : 41;
  g.font = `bold ${px}px 'Malgun Gothic','Noto Sans KR','Apple SD Gothic Neo',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4f2ea'; g.fillText(s, x + CW / 2, y + CH / 2 + 3, CW - 24);
  g.restore(); A.t.needsUpdate = true; return i;
}
export function sign(C, text, x, y) {
  const { THREE, G, mat, LITE } = C, m = mat.signC, A = ATLAS.get(m); if (!A) return;
  const i = signCell(m, text), solid = ([px, up]) => [px / A.W, up / A.H], put = (g, p) => { const uv = g.attributes.uv, [u, v] = solid(p); for (let k = 0; k < uv.count; k++) uv.setXY(k, u, v); return g; };
  const g = put(new THREE.BoxGeometry(.016, .16, .44), SG.silver), uv = g.attributes.uv, u0 = (i % 4) * CW, v0 = (i >> 2) * CH, e = .5;   // 옆면은 테 색, 넓은 두 면(±x)에만 글씨
  for (let f = 0; f < 2; f++) for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, (u0 + (k % 2 ? CW - e : e)) / A.W, 1 - (v0 + (k < 2 ? e : CH - e)) / A.H);   // BoxGeometry 면 정점 순서: 왼위 · 오른위 · 왼아래 · 오른아래 (두 면 모두 바르게 읽힌다)
  G('signC', g.translate(x, y, -.34));
  if (LITE) return;
  G('signC', put(new THREE.BoxGeometry(.06, .2, .012), SG.silver).translate(x, y, -.117));   // 벽 받침판 (마감면 −.112 에 물린다)
  for (const s of [-1, 1]) G('signC', put(new THREE.BoxGeometry(.028, .022, .03), SG.silver).translate(x, y + s * .06, -.129));   // 판을 무는 집게 2개
}

// ── 복도 나뭇결 사물함: 2단 × n열. 앞면 한 장 + 옆판 2 + 상판, 문마다 튀어나온 자물쇠 원통 ──
//   옛 상자와 같은 자리 · 같은 충돌 (xa ~ xb, 높이 h, 앞면 z = zf, 벽 z = zw)
export function lockers(C, xa, xb, y0, h, zf, zw) {
  const { THREE, G, col, LITE } = C, W = xb - xa, D = zw - zf, n = Math.max(1, Math.round(W / .378)), cw = W / n, off = Math.abs(Math.round(xa * 1.37 + y0 * 5.1)) % 4;
  col.push({ x1: xa, x2: xb, z1: zf, z2: zw, y1: y0, y2: y0 + h });
  const uvs = (g, f) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, ...f(uv.getX(k), uv.getY(k))); return g; };
  G('lockerC', uvs(new THREE.PlaneGeometry(W, h), (u, v) => [(u * n + off) / 4, .25 + v * .75]).rotateY(Math.PI).translate((xa + xb) / 2, y0 + h / 2, zf - .002));
  const side = (u, v) => [.03 + v * h * .66, .006 + u * .238];   // 옆판: 결을 세운다 (텍스처 맨 아래 띠)
  G('lockerC', uvs(new THREE.PlaneGeometry(D + .002, h), side).rotateY(-HP).translate(xa, y0 + h / 2, (zf + zw) / 2 - .001));
  G('lockerC', uvs(new THREE.PlaneGeometry(D + .002, h), side).rotateY(HP).translate(xb, y0 + h / 2, (zf + zw) / 2 - .001));
  { const g = new THREE.BoxGeometry(W + .02, .02, D + .012), p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;   // 상판: 앞 · 옆으로 1 cm 내밀었다
    for (let k = 0; k < uv.count; k++) { const up = Math.abs(nn.getY(k)) > .5; uv.setXY(k, (Math.abs(nn.getX(k)) > .5 ? p.getZ(k) : p.getX(k)) * .66, up ? .125 + p.getZ(k) / (D + .012) * .238 : .1 + p.getY(k)); }
    G('lockerC', g.translate((xa + xb) / 2, y0 + h + .01, (zf + zw) / 2 - .006)); }
  if (LITE) return;   // 저사양: 자물쇠는 그림만
  for (let t = 0; t < 2; t++) for (let k = 0; k < n; k++) {   // 그림 속 자물쇠 자리 (칸 256 × 384 px 의 x 219, 윗단 y 332 · 아랫단 y 52) 와 맞춘다
    const x = xb - (k + 219.5 / 256) * cw, y = y0 + h / 2 * (t ? 1 - 52.5 / 384 : 2 - 332.5 / 384);
    G('alu', new THREE.CylinderGeometry(.0105, .0105, .012, 8, 1, true).rotateX(-HP).translate(x, y, zf - .008)); G('alu', new THREE.CircleGeometry(.0105, 8).rotateY(Math.PI).translate(x, y, zf - .014)); }
}

// ── 복도 형광등 스위치 자리 (v572) ───────────────────────────────
// 예전엔 층마다 하나, 그것도 방화문 안쪽 서쪽 계단실 벽에만 있어 복도에서는 불을 켤 수 없었다 → 한 회로를 여러 곳에서 켜고 끈다 (3로 스위치)
//   양 끝 방화문 옆 벽의 복도 쪽 · 계단실 쪽, 가운데 현관 · 계단실 양옆 기둥. 돌려주는 값: 벽면 위 점(x, z)과 벽이 보는 쪽(nx, nz) — 건물 안쪽 좌표
export function switchSpots(B) {
  const R = B.layout.rooms, w = (B.spec.wall || .2) / 2 + .012, out = [], mid = R.filter(r => r.kind === 'core' || r.kind === 'cstair');
  for (const r of R) if (r.kind === 'stair') { const west = r.x1 < 0, xi = west ? r.x2 : r.x1, s = west ? 1 : -1, z = -.6;
    out.push({ x: xi + s * w, z, nx: s, nz: 0, at: west ? '서쪽 복도' : '동쪽 복도' }, { x: xi - s * w, z, nx: -s, nz: 0, at: west ? '서쪽 계단실' : '동쪽 계단실' }); }
  if (mid.length) for (const x of [Math.min(...mid.map(r => r.x1)), Math.max(...mid.map(r => r.x2))]) out.push({ x, z: -.262, nx: 0, nz: -1, at: x < 0 ? '가운데 서쪽' : '가운데 동쪽' });
  return out;
}
