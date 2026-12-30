// 등 불빛 효과 (v570): 니스 · 인조석 · 타일 바닥에 비치는 형광등 줄무늬 · 사람 발밑 그늘 · 가로등 무리
//   바닥 반사는 지금 선 건물 층의 지도 두 장(1024x256)을 읽어 만든다. 가만히 있으면 다시 그리지 않으므로 비용이 없다.
//     방 지도(층이 바뀔 때만): R 방 번호(복도 · 현관 · 계단은 1) · G 그 방 등 높이(바닥에서, .05m 칸) · B 바닥 높이(층 바닥에서, .04m 칸 · 2m 아래부터) · A 물기 있는 방
//     등 지도(스위치 · 정전 · 층이 바뀔 때만): 켜진 등의 모양. 칸(RGBA)은 방 번호의 나머지(&3)로 고른다 — 번진 밉에는 벽 너머 등이 섞이므로, 붙어 있는 방끼리 다른 칸을 쓰게 번호를 매긴다(numberRooms)
//   재질에 넣는 셰이더는 surfaceMacro.js 가 바닥 재질에만 붙인다(텍스처 두 장). 낮음(화면에 바로 그리는 재질)은 TONE_MAPPING 으로 통째로 빠져 예전 그대로다.
//   ?nolampfx 면 이 파일이 만드는 것은 하나도 쓰이지 않는다.
import * as THREE from './vendor/three.module.js';
import { ROOMS as UNION } from './unionPlan.js?v=580'; import { ROOMS as LIBRARY } from './libraryPlan.js?v=580'; import { ROOMS as CAFE } from './cafePlan.js?v=580'; import { ROOMS as DORM } from './dormPlan.js?v=580';
import { ROOMS as GYM } from './gymPlan.js?v=580'; import { ROOMS as POOL } from './poolPlan.js?v=580'; import { ROOMS as AUD } from './audPlan.js?v=580'; import { ROOMS as HIST } from './histPlan.js?v=580'; import { ROOMS as ASTRO } from './astroPlan.js?v=580';

export const wantLampFx = search => !/[?&](nolampfx|perfbase)\b/.test(search || '');
export const LAMPFX = { want: wantLampFx(globalThis.location?.search), on: true, floor: 12, beam: .125, halo: .026 };   // on: 점검용 — 실행 중 예전 그림과 견줄 때만 끈다. floor · beam · halo: 세기 (beam 은 화면 평균이 예전 원뿔과 같게 맞춘 값)
if (typeof window !== 'undefined') window.__lampfx = LAMPFX;

const W = 1024, H = 256, CAP = .35, H_STEP = .05, Y_STEP = .04, Y_LOW = 2, FH = 3.6;
// 표면 이름(발소리 태그) → 광택. 카펫 · 콘크리트 · 흙 · 아스팔트 · 고무 · 계단은 없음 = 셰이더도 붙이지 않는다
const GLOSS = { terrazzo: 1, wood: 1, stage: 1.1, sportwood: 1.1, ceramic: .95, tile: .85, pvc: .6 };
export const glossOf = m => GLOSS[m && m.userData && m.userData.surface] || 0;

const blank = lamp => { const t = new THREE.DataTexture(new Uint8Array(W * H * 4), W, H, THREE.RGBAFormat); t.name = lamp ? 'lamp-map' : 'lamp-rooms'; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (lamp) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; } t.needsUpdate = true; return t; };
// 모든 바닥 재질이 같은 uniform 객체를 본다. uLrR: 지도의 원점(x,z) · 1/크기 / uLrK: x 층 바닥 높이 · y 세기(0 이면 아무것도 읽지 않는다) · z 상한 · w 90도 돌려 담음(1)
export const LR = { uLrTex: { value: null }, uLrRm: { value: null }, uLrR: { value: new THREE.Vector4(0, 0, 1, 1) }, uLrK: { value: new THREE.Vector4(0, 0, CAP, 0) } };

export const REFLECT_PARS = `
#ifndef TONE_MAPPING
uniform sampler2D uLrTex, uLrRm; uniform vec4 uLrR, uLrK; uniform float uLrG;
vec2 lrUv(vec2 p) { vec2 q = (p - uLrR.xy) * uLrR.zw; return uLrK.w > .5 ? q.yx : q; }
vec2 lrDir(vec2 d) { d *= uLrR.zw; return uLrK.w > .5 ? d.yx : d; }
#endif
`;
// 니스 바닥의 미세 요철은 반사된 등을 '보는 방향'으로 1/sin² 만큼 길게, 옆으로는 조금만 번지게 한다 → 물웅덩이가 아니라 긴 줄무늬.
//   그 번짐을 밉맵 + 비등방 표본 네 번으로 근사하고, 표본마다 방 번호를 확인하고 제 방 칸만 읽어 벽 너머 등이 비치지 않게 한다
export const REFLECT = `
#ifndef TONE_MAPPING
if (uLrK.y > 0.0 && vMcN.y > .9) {
  vec2 lrQ = lrUv(vMcW.xz), lrS = vec2(textureSize(uLrTex, 0));
  if (all(greaterThan(lrQ, vec2(0.0))) && all(lessThan(lrQ, vec2(1.0)))) {
    vec4 lrC = texelFetch(uLrRm, ivec2(lrQ * lrS), 0); float lrId = floor(lrC.r * 255.0 + .5); vec4 lrM = vec4(equal(ivec4(int(lrId) & 3), ivec4(0, 1, 2, 3)));
    if (lrId > .5 && abs(vMcW.y - uLrK.x - (lrC.b * ${(255 * Y_STEP).toFixed(2)} - ${Y_LOW.toFixed(1)})) < .3) {
      vec3 lrV = normalize(cameraPosition - vMcW), lrN = inverseTransformDirection(normal, viewMatrix);
      float lrF = .04 + .5 * pow(max(0.0, 1.0 - lrV.y), 5.0), lrWet = lrC.a, lrH = lrC.g * ${(255 * H_STEP).toFixed(2)};
      vec3 lrR = reflect(-lrV, normalize(vec3(lrN.x * .22, 1.0, lrN.z * .22))); float lrY = max(lrR.y, .045);
      vec2 lrP = vMcW.xz + lrR.xz * (lrH / lrY), lrA = normalize(lrR.xz + vec2(1e-5, 0.0)), lrB = vec2(-lrA.y, lrA.x);
      float lrW = lrH * mix(.10 + .10 * clamp(mcRough + .1, 0.0, .3), .05, lrWet), lrL = min(lrW / (lrY * lrY), 7.0);   // 옆 · 보는 방향 번짐(m)
      vec2 lrDx = lrDir(lrB * lrW * 2.0), lrDy = lrDir(lrA * max(lrL * .9, lrW * 2.0)); float lrT = 0.0;
      for (int i = 0; i < 4; i++) { float o = float(i) - 1.5;
        vec2 q = lrUv(lrP + lrA * (o * lrL * .85)); if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) continue;
        float id = floor(texelFetch(uLrRm, ivec2(min(q * lrS, lrS - 1.0)), 0).r * 255.0 + .5); if (abs(id - lrId) > .5) continue;
        lrT += dot(textureGrad(uLrTex, q, lrDx, lrDy), lrM) * (abs(o) < 1.0 ? .36 : .14);
      }
      float lrG = lrT * uLrK.y * lrF * uLrG * (1.0 + lrWet * .8) * clamp(1.0 - mcRough * 2.5, .45, 1.25);   // 닳은 자리는 덜 비친다
      outgoingLight += vec3(.93, 1.0, .97) * uLrK.z * (1.0 - exp(-lrG / uLrK.z));   // 상한 .35 까지 부드럽게
    }
  }
}
#endif
`;

const EMPTY = [];
const inBox = (r, x, z) => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2;
const size = r => (r.x2 - r.x1) * (r.z2 - r.z1), roomOf = (rooms, l) => { let b = null; for (const r of rooms) if (l.x > r.x1 - .12 && l.x < r.x2 + .12 && l.z > r.z1 - .12 && l.z < r.z2 + .12 && (!b || size(r) <= size(b))) b = r; return b ? b.id : 1; };   // 가장 작은 방 = 지도에서 맨 위에 칠해지는 방. 칸막이 바로 위에 걸친 등(화장실)은 벽 두께만큼 넉넉히 본다
// ── 지도 그리기 (순수 계산 — tests/lampFx.test.mjs) ──
// spec: { x0, z0, w, d, y0, rooms: [{ x1,x2,z1,z2, id, wet, y, h }], lamps: [{ x, z, hx, hz }] } — 큰 방부터 칠하고 작은 방이 덮는다
// 방 번호 다시 매기기: 번호 1(트인 곳)은 1번 칸, 나머지는 붙은 방과 칸(&3)이 다르고 같은 칸끼리는 되도록 멀게. 트인 곳에 등이 없는 건물(급식실: 모두 방)은 1번 칸도 방이 쓴다
const apart = (A, B) => { let m = 99; for (const a of A) for (const b of B) m = Math.min(m, Math.hypot(Math.max(0, b.x1 - a.x2, a.x1 - b.x2), Math.max(0, b.z1 - a.z2, a.z1 - b.z2))); return m; };
export function numberRooms(rooms, lamps = EMPTY) {
  const G = new Map(); for (const r of rooms) if (r.id !== 1) { if (!G.has(r.id)) G.set(r.id, []); G.get(r.id).push(r); }
  const list = [...G.values()].sort((a, b) => a[0].x1 + a[0].z1 - b[0].x1 - b[0].z1), col = new Map(), use = lamps.some(l => roomOf(rooms, l) === 1) ? [2, 3, 0] : [2, 3, 0, 1];
  for (let k = 0; k < 3; k++) for (const g of list) { let best = 2, far = -1; for (const c of use) { let d = 99; for (const [h, hc] of col) if (h !== g && hc === c) d = Math.min(d, apart(g, h)); if (d > far + .01) { far = d; best = c; } } col.set(g, best); }
  const n = [4, 5, 2, 3]; for (const g of list) { const c = col.get(g); for (const r of g) r.id = n[c]; n[c] += 4; } return rooms;
}
export function paintRooms(s, px, w = W, h = H) {
  const sw = s.d > s.w; s.swap = sw; const at = (x, z) => { const u = (x - s.x0) / s.w, v = (z - s.z0) / s.d; return sw ? [v * w, u * h] : [u * w, v * h]; };
  px.fill(0); for (const r of [...s.rooms].sort((a, b) => size(b) - size(a))) {
    const [a, b] = at(r.x1, r.z1), [c, d] = at(r.x2, r.z2), E = r.wet ? 255 : 0, G = Math.max(1, Math.min(255, Math.round((r.h || 2.6) / H_STEP))), B = Math.max(0, Math.min(255, Math.round(((r.y || 0) + Y_LOW) / Y_STEP)));
    for (let j = Math.max(0, Math.round(b)), J = Math.min(h, Math.round(d)); j < J; j++) for (let i = Math.max(0, Math.round(a)), I = Math.min(w, Math.round(c)); i < I; i++) { const k = (j * w + i) * 4; px[k] = r.id; px[k + 1] = G; px[k + 2] = B; px[k + 3] = E; }
  }
  s.at = at; s.rm = px; return px;
}
// 켜진 등만, 그 등이 달린 방의 칸에 (두 방에 걸친 등은 화소가 놓인 방마다 나눠 적는다): 칸이 등에 덮인 넓이만큼 (작은 밉에서도 넓이가 맞게)
export function paintLamps(s, on, px, w = W, h = H) {
  px.fill(0);
  s.lamps.forEach((l, n) => { if (!on[n]) return; const own = roomOf(s.rooms, l); const [a, b] = s.at(l.x - l.hx, l.z - l.hz), [c, d] = s.at(l.x + l.hx, l.z + l.hz);
    for (let j = Math.max(0, Math.floor(b)); j < Math.min(h, Math.ceil(d)); j++) for (let i = Math.max(0, Math.floor(a)); i < Math.min(w, Math.ceil(c)); i++) { const t = s.rm[(j * w + i) * 4], k = (j * w + i) * 4 + ((t > 1 ? t : own) & 3), f = Math.max(0, Math.min(i + 1, c) - Math.max(i, a)) * Math.max(0, Math.min(j + 1, d) - Math.max(j, b)); px[k] = Math.min(255, px[k] + f * 255); } });
  return px;
}

const FAC = { union: UNION, library: LIBRARY, cafe: CAFE, dorm: DORM, gym: GYM, pool: POOL, aud: AUD, hist: HIST, astro: ASTRO };
const tail = (rooms, lamps) => { for (const r of rooms) { let n = 0, s = 0; for (const l of lamps) if (inBox(r, l.x, l.z)) { n++; s += l.y; } if (n) r.h = s / n - (r.y0 + (r.y || 0)); } return rooms; };   // 방마다 등 높이 = 그 방 등의 평균
// 본관 · 별관 한 층. b.lampRooms 는 rebuildGame.js tagLampRooms 가 적어 둔 [복도, ...방] (월드 좌표)
export function schoolSpec(b, f, lights, pk) {
  const y0 = f * b.spec.FH, boxes = b.lampRooms && b.lampRooms[f]; if (!boxes) return null;
  const L = b.layout, c = [b.toWorld(-L.L / 2 - .3, L.zN - .3), b.toWorld(L.L / 2 + .3, L.zS + .3)], x0 = Math.min(c[0][0], c[1][0]), x1 = Math.max(c[0][0], c[1][0]), z0 = Math.min(c[0][1], c[1][1]), z1 = Math.max(c[0][1], c[1][1]);
  const lamps = lights.filter(l => { const p = l.position; return p.y > y0 + 2.2 && p.y < y0 + b.spec.FH && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; }).map(l => ({ x: l.position.x, z: l.position.z, y: l.position.y + .1, hx: l.userData.hx || .6, hz: l.userData.hz || .15, on: () => l.intensity > .8 * pk() }));   // 덮개가 켜지는 문턱(.5)과 같다
  // 방으로 적히지 않은 칸(옆 계단실 등)은 복도와 트여 있다 → 1
  const rooms = tail([{ x1: x0, x2: x1, z1: z0, z2: z1, id: 1, y0 }, ...boxes.map((r, i) => ({ x1: r.x1, x2: r.x2, z1: r.z1, z2: r.z2, id: r.hall === r || r.open ? 1 : i + 1, wet: r.wet, y0 }))], lamps);
  return { x0, z0, w: x1 - x0, d: z1 - z0, y0, rooms: numberRooms(rooms, lamps), lamps };
}
// 시설 한 층. 방 목록이 없는 곳은 층 전체가 한 공간
export function facilitySpec(id, Z, lvl, lights, plan = FAC[id]) {
  const x0 = Z.cx - Z.W / 2 - .3, z0 = Z.cz - Z.D / 2 - .3, w = Z.W + .6, d = Z.D + .6, y0 = lvl * FH, R = plan ? plan.filter(r => (r.lvl || 0) === lvl) : EMPTY, one = !plan || !plan.some(r => (r.lvl || 0) > 0), ids = {};
  const lamps = lights.filter(l => l.fac && l.x > x0 && l.x < x0 + w && l.z > z0 && l.z < z0 + d && (one ? true : l.y > y0 && l.y < y0 + FH)).map(l => ({ x: l.x, z: l.z, y: l.vy ?? l.y + .1, hx: l.hx || .59, hz: l.hz || .11, on: () => l.lit ?? !l.off }));
  let n = 1; const rooms = [{ x1: x0, x2: x0 + w, z1: z0, z2: z0 + d, id: 1, y0, y: 0 }]; for (const r of R) rooms.push({ x1: r.x1 + Z.cx, x2: r.x2 + Z.cx, z1: r.z1 + Z.cz, z2: r.z2 + Z.cz, id: r.open || r.id === 'lob' ? 1 : ids[r.of || r.id] ||= ++n, wet: r.fin === 'wet' || r.fin === 'pool', y: r.y || 0, y0 });
  return { x0, z0, w, d, y0, rooms: numberRooms(tail(rooms, lamps), lamps), lamps };
}

// ── 게임에서: 지금 선 건물 층을 찾고, 바뀐 것이 있을 때만 지도를 다시 그린다 ──
export function createLampReflect({ renderer, RBG, zones = {}, lights = () => EMPTY, gain = () => 1 }) {
  const tex = LR.uLrTex.value ||= blank(true), px = tex.image.data, rm = LR.uLrRm.value ||= blank(false); tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 1);
  let key = '', spec = null, on = [], t = 0, g = 0, n = 0; const st = { redraw: 0, key: '' };
  const pk = () => RBG && RBG._pk || 0;
  function where(x, z, feet) {
    if (RBG && RBG.inBuilding(x, z)) for (const b of RBG.BLD) { const L = b.layout; if (!L || !b.lampRooms) continue; const [lx, lz] = b.toLocal(x, z); if (Math.abs(lx) < L.L / 2 + .3 && lz > L.zN - .3 && lz < L.zS + .3) { const f = Math.max(0, Math.min(b.spec.floors - 1, Math.round(feet / b.spec.FH))); return [b.name + '|' + f, () => schoolSpec(b, f, RBG.lamps, pk)]; } }
    for (const id in zones) { const Z = zones[id]; if (Math.abs(x - Z.cx) < Z.W / 2 && Math.abs(z - Z.cz) < Z.D / 2) { const top = (FAC[id] || EMPTY).reduce((m, r) => Math.max(m, r.lvl || 0), 0), f = Math.max(0, Math.min(top, Math.round(feet / FH))); return [id + '|' + f, () => facilitySpec(id, Z, f, lights())]; } }
    return null;   // 바깥: 마지막 지도를 그대로 둔다 (문 · 창 너머로 보이는 바닥)
  }
  function tick(dt, { x, z, feet = 0, floor = 0, low = false, blackout = false }) {
    if (low || !LAMPFX.want || !LAMPFX.on || floor !== 0) { LR.uLrK.value.y = 0; g = 0; return st; }
    t -= dt; if (t <= 0) { t = .15; const w = where(x, z, feet), k = lights().length; if (w && (w[0] !== key || k !== n)) { const nk = w[0] !== key, s = w[1](); n = k; if (s) { spec = s; key = st.key = w[0]; on = s.lamps.map(() => -1); if (nk) g = 0; LR.uLrR.value.set(s.x0, s.z0, 1 / s.w, 1 / s.d); paintRooms(s, rm.image.data); rm.needsUpdate = true; LR.uLrK.value.x = s.y0; LR.uLrK.value.w = s.swap ? 1 : 0; st.redraw++; } } }
    if (!spec) return st;
    let ch = false, any = 0; const L = spec.lamps; for (let i = 0; i < L.length; i++) { const v = !blackout && L[i].on() ? 1 : 0; if (v !== on[i]) { on[i] = v; ch = true; } any += v; }
    if (ch) { paintLamps(spec, on, px); tex.needsUpdate = true; st.redraw++; }
    g = Math.min(1, g + dt * 3.5); LR.uLrK.value.y = any ? LAMPFX.floor * g * gain() : 0; st.lit = any; return st;   // 층을 옮기면 .3초에 걸쳐 나타난다 · 켜진 등이 없으면 0
  }
  return LAMPFX.map = { tick, st, LR, get spec() { return spec; } };   // LAMPFX.map: 점검용
}

// ── 사람 발밑 그늘 · 가로등 무리: 화면 후처리(postChain.js resolve)에 넘길 가까운 네 개씩 ──
const PEOPLE = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, w: 0 })), HALO = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, k: 0, c: null }));
export const OUT = { people: PEOPLE, np: 0, halo: HALO, nh: 0 };
const _v = new THREE.Vector3(), cand = [];
const shown = o => { let a = o; for (;; a = a.parent) { if (!a.visible) return false; if (!a.parent) return !!a.isScene; } };   // 장면에 붙어 있고 보이는 사람만 (초상화용으로 따로 둔 모형은 뺀다)
// 가까운 넷을 거리만으로 고르고, 바뀔 때는 하나하나 .5초에 걸쳐 켜고 끈다 → 고개만 돌리거나 한 걸음 옮길 때 툭 켜지거나 부풀지 않는다
const slots = () => [0, 1, 2, 3].map(() => ({ o: null, w: 0, to: 0, x: 0, y: 0, z: 0 })), PS = slots(), HS = slots();
function ease(S, far, soft, dt) {
  cand.sort((a, b) => a.d - b.d); if (cand.length > 4) cand.length = 4; for (const s of S) s.to = 0;
  for (const c of cand) { const s = S.find(s => s.o === c.o) || S.find(s => !s.o); if (!s) continue; if (s.o !== c.o) { s.o = c.o; s.w = 0; } s.to = Math.min(1, (far - c.d) / soft); s.x = c.x; s.y = c.y; s.z = c.z; }   // 빈 자리가 없으면 물러나는 것이 다 꺼진 뒤에
  for (const s of S) if (s.o) { const m = dt * 2; s.w += Math.max(-m, Math.min(m, s.to - s.w)); if (s.w <= .001 && !s.to) { s.o = null; s.w = 0; } }
}
// 화면에 그늘이 닿을 수 없는 사람(카메라 1m 넘게 뒤 · 다른 층)은 뺀다: 한 명만 있어도 화면 전체가 무거운 셰이더로 바뀐다
export function nearPeople(holders, cam, dir, feet, dt = 9, out = OUT) {
  cand.length = 0; for (const h of holders) { if (!h || !h.position || !shown(h)) continue; _v.setFromMatrixPosition(h.matrixWorld); const dx = _v.x - cam.x, dy = _v.y - cam.y, dz = _v.z - cam.z, d = Math.hypot(dx, dz); if (d < 14 && Math.abs(_v.y - feet) < 2.5 && dx * dir.x + dy * dir.y + dz * dir.z > -1) cand.push({ d, o: h, x: _v.x, y: _v.y, z: _v.z }); }
  ease(PS, 14, 2, dt); let n = 0; for (const s of PS) if (s.w > 0) { const a = PEOPLE[n++]; a.x = s.x; a.y = s.y; a.z = s.z; a.w = s.w; } out.np = n; return out;
}
const SODIUM = new THREE.Color(0xffb468), MERCURY = new THREE.Color(0xe6efff);
// kind: 'out' 바깥 가로등 · 'hi' 체육관 · 수영장 고천장등 · '' 없음. k: 세기 0~1. 옆 · 뒤로 벗어나 화면에 나올 수 없는 등은 뺀다
export function nearHalo(list, kind, k, cam, dir, dt = 9, out = OUT) {
  cand.length = 0; if (kind && k > .01) for (const l of list) { if (kind === 'out' ? !l.street || l.off : !(l.hi || l.highbay) || l.off || l.lit === false) continue; const y = l.vy ?? l.y, dx = l.x - cam.x, dy = y - cam.y, dz = l.z - cam.z, d = Math.hypot(dx, dy, dz); if (d < 60 && dx * dir.x + dy * dir.y + dz * dir.z > -.17 * d) cand.push({ d, o: l, x: l.x, y, z: l.z }); }
  ease(HS, 60, 15, dt); let n = 0; for (const s of HS) if (s.w > 0 && k > .01) { const a = HALO[n++]; a.x = s.x; a.y = s.y; a.z = s.z; a.k = s.w * k; a.c = s.o.street ? SODIUM : MERCURY; } out.nh = n; return out;
}
