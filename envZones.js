// 구역별 환경광 (HDRI): 달밤 바깥 · 늦은 오후 바깥 · 어두운 복도/지하 · 불 켠 교실 · 체육관 · 대강당. 원본은 tools/build_env.py 가 만든 assets/env/*.webp (Poly Haven CC0)
//   핵심: scene.environment 텍스처(LIVE)는 끝까지 한 장이고 '내용'만 섞어 바꾼다 — 텍스처를 갈아 끼우면 모든 재질이 셰이더를 다시 고르고, 크기가 다르면 전부 다시 컴파일된다.
//   미리 거른 아틀라스는 선형 값이라 두 장을 섞어도 정확하다. 전환이 끝나면 아무것도 그리지 않는다(비용 0).
//   낮음 · 저사양 · WebGPU · 소프트웨어 GL · ?noenvz 는 이 파일을 쓰지 않고 예전 회색 방(surfaceDetail.setupEnv) 그대로다.
import * as THREE from './vendor/three.module.js';
import { makePMREM } from './engine.js?v=579';
import { envRoom } from './surfaceDetail.js?v=579';
import { ROOMS as UNION_ROOMS } from './unionPlan.js?v=579'; import { ROOMS as LIB_ROOMS } from './libraryPlan.js?v=579'; import { ROOMS as CAFE_ROOMS } from './cafePlan.js?v=579'; import { ROOMS as HIST_ROOMS } from './histPlan.js?v=579'; import { ROOMS as ASTRO_ROOMS } from './astroPlan.js?v=579';

export const ZONES = ['moon', 'dusk', 'dark', 'class', 'gym', 'hall'];
// 맵은 모두 평균 1 로 맞춰 두었으므로 이득 = 그 구역 환경광의 평균 밝기. 회색 방 평균이 .029 이고 확산은 ×.35 라, 어두운 곳은 이득 × .35 가 .029 를 넘지 않아야 지금보다 밝아지지 않는다 (tests/envZones.test.mjs)
export const ENV_GAIN = { dark: .05, hall: .07, moon: .07, gym: .12, class: .16, dusk: .22 };
export const IBL_DIFFUSE = .35, ROOM_MEAN = .029, RGBM_RANGE = 32;
const SIZE = 128, FADE = 1.2, FADE_SKY = 6, HOLD = .4, STEP = .05;   // 면 크기 · 전환 초 · 낮↔밤 전환 초(해가 지는 속도에 맞춰 길게) · 경계 떨림 막기 · 그리는 간격(초당 20번)

// 환경광의 확산만 줄이고 반사는 남긴다: 어두운 복도가 통째로 뜨지 않으면서 니스 · 금속에만 비친다. 첫 셰이더를 만들기 전에 한 번만 부른다.
//   TONE_MAPPING 은 화면에 바로 그리는 재질(= 낮음 품질)에만 켜진다 → 플레이 중 낮음으로 내려가면 예전 밝기 그대로. 대상이 바뀌면 어차피 다른 셰이더라 변형 수는 늘지 않는다
export function dimIBLDiffuse(chunk) {
  const a = 'iblIrradiance += getIBLIrradiance( geometryNormal );', c = chunk.lights_fragment_maps;
  if (!c || !c.includes(a)) { console.warn('[환경광] three 셰이더가 바뀌었다 — 확산 줄이기를 건너뜀'); return false; }
  chunk._envMaps = c; chunk.lights_fragment_maps = c.replace(a, `#ifdef TONE_MAPPING\n\t\t\t${a}\n\t\t\t#else\n\t\t\t${a.slice(0, -1)} * ${IBL_DIFFUSE};\n\t\t\t#endif`); return true;
}

export function undimIBLDiffuse(chunk) { if (chunk._envMaps) { chunk.lights_fragment_maps = chunk._envMaps; delete chunk._envMaps; } }   // initEnv 가 실패해 예전 회색 방으로 돌아갈 때: 확산도 예전 그대로 (아직 셰이더를 만들기 전이다)

// RGBM(위 = 색 · 아래 = 배율, 제곱근 부호화) → 반정밀도 RGBA. 텍스처 첫 줄이 아래쪽(v=0)이라 위아래를 뒤집어 담는다
export function decodeRGBM(px, w, h, out = new Uint16Array(w * h * 4)) {
  const one = THREE.DataUtils.toHalfFloat(1), K = RGBM_RANGE / 255 ** 4;
  for (let y = 0; y < h; y++) { let i = y * w * 4, m = i + h * w * 4, o = (h - 1 - y) * w * 4;
    for (let x = 0; x < w; x++, i += 4, m += 4, o += 4) { const M = px[m] * px[m] * K; out[o] = THREE.DataUtils.toHalfFloat(px[i] * px[i] * M); out[o + 1] = THREE.DataUtils.toHalfFloat(px[i + 1] * px[i + 1] * M); out[o + 2] = THREE.DataUtils.toHalfFloat(px[i + 2] * px[i + 2] * M); out[o + 3] = one; } }
  return out;
}

// 벽으로 나뉜 공간의 이름. 점조명은 벽을 뚫고 비추므로 거리만 보면 불 켠 옆방 때문에 캄캄한 방 · 복도가 '불 켠 곳'이 된다 → 지금 선 곳과 이름이 같은 등만 센다. f = 층(0부터)
const inR = (r, x, z) => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2, OPEN = '트인 곳';   // 복도 · 현관 · 계단은 서로 트여 있어 한 공간
export function rbSpace(BLD, x, z, f) {   // 본관 · 별관 (RBG.BLD). 앞벽이 없는 칸(현관 · 중앙 계단: z1 = 0)은 복도로 친다
  for (const b of BLD) { const L = b.layout; if (!L) continue; const [lx, lz] = b.toLocal(x, z); if (b.elevX != null && Math.abs(lx - b.elevX) < .97 && lz > L.zN - 2.1 && lz <= L.zN) return b.name + '|' + OPEN;   /* 엘리베이터 칸 */
    if (Math.abs(lx) > L.L / 2 + .3 || lz < L.zN - .3 || lz > L.zS + .3) continue;
    const r = b.props.find(p => p.kind === 'room' && !p.exit && p.floor === f && p.z1 > .05 && inR(p, lx, lz)); return b.name + '|' + (r ? f + '|' + r.label : OPEN); } return '밖';
}
const FAC_ROOMS = { union: UNION_ROOMS, library: LIB_ROOMS, cafe: CAFE_ROOMS, hist: HIST_ROOMS, astro: ASTRO_ROOMS };   // 방마다 스위치가 따로인 시설. 나머지(기숙사)는 층 전체가 스위치 하나라 나눌 것이 없다
export function facSpace(id, Z, x, z, f) { const r = (FAC_ROOMS[id] || []).find(q => (q.lvl || 0) === f && inR(q, x - Z.cx, z - Z.cz)); return id + '|' + (r && !r.open ? r.of || r.id : OPEN); }
// 주변 등 밝기 어림: same(등) 이 참인 등 · 등이 닿는 거리(distance) 안만. 위층 · 아래층 등은 뺀다. ky: 천장이 높은 홀은 높이를 덜 센다
export function lumAround(lights, x, y, z, same = null, k = 1, ky = 1, up = 2.6) {
  let L = 0; for (const l of lights) { if (!(l.intensity > 0)) continue; const p = l.position, dy = p.y - y; if (dy < -1 || dy > up) continue; const dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz + dy * dy; if (l.distance > 0 && d2 > l.distance * l.distance || same && !same(l)) continue; L += l.intensity / (1 + dx * dx + dz * dz + dy * dy * ky * ky); } return L * k;
}
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 구역 고르기. s: { out 바깥 · day 낮 정도 · floor · hall 대강당 홀 · gym 체육관 홀 · lum 주변 조도 · blackout }, p: 바로 전 결과(켜질 때와 꺼질 때 문턱을 달리해 경계에서 왔다 갔다 하지 않게)
export function pickZone(s, p = {}) {
  const lit = !s.blackout && smooth(.15, 1.2, s.lum || 0) > (p.lit ? .3 : .5), day = (s.day || 0) > (p.day ? .32 : .38);
  return { zone: s.out ? (day ? 'dusk' : 'moon') : s.floor === 4 ? 'dark' : s.hall ? 'hall' : s.gym ? 'gym' : lit ? 'class' : 'dark', lit, day };
}
// 불 꺼진 홀은 제 모습만 비치고 밝기는 어두운 복도와 같다
export const zoneGain = (zone, lit) => zone === 'room' ? 1 : (zone === 'gym' || zone === 'hall') && !lit ? ENV_GAIN.dark : ENV_GAIN[zone];

let S = null;
const makeRT = like => { const t = new THREE.WebGLRenderTarget(like.width, like.height, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false }); t.texture.mapping = THREE.CubeUVReflectionMapping; return t; };
const lost = () => { try { const gl = S.r.getContext(); return !!(gl && gl.isContextLost && gl.isContextLost()); } catch (e) { return false; } };   // 장치가 초기화되면 game.js 가 저장하고 다시 불러온다 — 그때까지 아무것도 그리지 않는다

// 화면 삼각형 하나로 dst = a·ga ↔ b·gb. 렌더러 상태(대상 · 지우기 · XR)는 되돌린다 — 뷰포트 · 가위는 대상마다 따로라 setRenderTarget 이 되살린다
function blend(dst, a, ga, b, gb, k) {
  const r = S.r, rt = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), ac = r.autoClear, xr = r.xr && r.xr.enabled, u = S.tri.material.uniforms;
  u.tA.value = a.texture; u.tB.value = b.texture; u.g.value.set(ga * (1 - k), gb * k);
  try { r.autoClear = false; if (r.xr) r.xr.enabled = false; r.setRenderTarget(dst); r.render(S.tri, S.cam); }
  finally { r.autoClear = ac; if (r.xr) r.xr.enabled = xr; r.setRenderTarget(rt, face, mip); u.tA.value = u.tB.value = null; }
  S.draws++;
}

// 회색 방으로 시작한다 (예전과 같은 장면 · 면만 128). 첫 셰이더보다 먼저, setupEnv 자리에서. 실패하면 던진다 → 부른 쪽이 setupEnv 로
export function initEnv(renderer, scene, { pm = makePMREM(renderer), intensity = .32 } = {}) {
  const env = envRoom(), room = pm.fromScene(env, .04, .1, 100, { size: SIZE }); env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({ name: 'envBlend', uniforms: { tA: { value: null }, tB: { value: null }, g: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, fog: false,
    vertexShader: 'void main(){ gl_Position = vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tA, tB; uniform vec2 g; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); gl_FragColor = vec4(texelFetch(tA, p, 0).rgb * g.x + texelFetch(tB, p, 0).rgb * g.y, 1.); }' });
  const tri = new THREE.Mesh(geo, mat); tri.frustumCulled = false;
  S = { r: renderer, scene, pm, room, live: makeRT(room), snap: makeRT(room), maps: {}, tri, cam: new THREE.Camera(), draws: 0, loading: null, seen: false, to: room, toG: 1, sky: false, k: 1, acc: 0, dur: FADE, want: room, wantG: 1, wantSky: false, wantT: 0 };
  S.live.texture.name = 'ENV.live'; blend(S.live, room, 1, room, 1, 1);
  scene.userData.envReady = true; scene.environment = S.live.texture; scene.environmentIntensity = intensity;   // 이후 갈아 끼우지 않는다
  return S.live.texture;
}

async function getMap(zone, signal) {
  const res = await fetch(`assets/env/${zone}.webp`, { signal }); if (!res.ok) throw new Error('HTTP ' + res.status);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), w = bmp.width, h = bmp.height; if (w !== SIZE * 4 || h !== SIZE * 4) { bmp.close(); throw new Error(`크기 ${w}x${h}`); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); bmp.close(); const d = x.getImageData(0, 0, w, h).data; c.width = c.height = 0;
  return decodeRGBM(d, w, h / 2);
}
// 여섯 장을 한꺼번에 받고(각 timeout) 한 장 구울 때마다 한 프레임 쉰다. 못 받은 구역은 회색 방으로 남고(반사는 예전과 같고 확산은 ×.35 라 예전보다 조금 어둡다), 다음 준비 때 다시 시도한다. 여러 번 불러도 안전
export function loadEnv(frame = () => new Promise(r => setTimeout(r, 0)), { get = getMap, timeout = 8000 } = {}) {
  if (!S) return Promise.resolve(0); if (S.loading) return S.loading;
  const need = ZONES.filter(z => !S.maps[z]), n = () => ZONES.filter(z => S.maps[z]).length; if (!need.length) return Promise.resolve(n());
  return (S.loading = (async () => { const bad = [];
    const jobs = need.map(z => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout); return Promise.race([get(z, ac.signal), new Promise((_, no) => ac.signal.addEventListener('abort', () => no(new Error('시간 초과'))))]).catch(e => { bad.push(z + ' ' + (e && e.message || e)); return null; }).finally(() => clearTimeout(t)); });
    try { for (let i = 0; i < need.length; i++) { const data = await jobs[i]; if (!data || lost()) continue;
      const tex = new THREE.DataTexture(data, SIZE * 4, SIZE * 2, THREE.RGBAFormat, THREE.HalfFloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.wrapS = THREE.RepeatWrapping; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.colorSpace = THREE.LinearSRGBColorSpace; tex.needsUpdate = true;
      try { S.pm ||= makePMREM(S.r); const rt = S.pm.fromEquirectangular(tex); if (rt.width !== S.live.width || rt.height !== S.live.height) { rt.dispose(); throw new Error('아틀라스 크기'); } S.maps[need[i]] = rt; } catch (e) { bad.push(need[i] + ' ' + (e && e.message || e)); } finally { tex.dispose(); }
      await frame(); } } finally { if (S.pm) { S.pm.dispose(); S.pm = null; } S.loading = null; }
    if (bad.length) console.warn('[환경광] 회색 방으로 남는 구역:', bad.join(' · ')); return n(); })());
}

// 매 프레임. zone: ZONES 중 하나 또는 'room'(낮음 품질 = 예전 방). fast: 기다리지 않고 빨리 (정전 · 품질 변경)
export function tickEnv(dt, zone, lit = false, fast = false) {
  if (!S) return; const map = S.maps[zone], rt = map || S.room, g = map ? zoneGain(zone, lit) : 1, sky = !!map && (zone === 'moon' || zone === 'dusk');
  if (rt !== S.want || g !== S.wantG) { S.want = rt; S.wantG = g; S.wantSky = sky; S.wantT = 0; } else S.wantT += dt;
  if (S.want === S.to && S.wantG === S.toG) { if (S.k >= 1) return; }
  else if ((S.wantT >= HOLD || fast || !S.seen) && !lost()) {   // 지금 보이는 내용(전환 도중이어도)을 사진 찍어 두고 거기서 새 구역으로 간다 → 튀지 않는다. 맨 처음(로딩 뒤 첫 프레임)만 바로 바꾼다
    if (S.k > 0) blend(S.snap, S.live, 1, S.live, 1, 1); S.dur = !S.seen ? 0 : fast ? .3 : S.sky && sky ? FADE_SKY : FADE; S.to = S.want; S.toG = S.wantG; S.sky = sky; S.seen = true; S.k = 0; S.acc = STEP; }
  if (S.k >= 1 || lost()) return;
  S.k = S.dur > 0 ? Math.min(1, S.k + dt / S.dur) : 1; S.acc += dt; if (S.acc < STEP && S.k < 1) return; S.acc = 0;
  blend(S.live, S.snap, 1, S.to, S.toG, S.k * S.k * (3 - 2 * S.k));
}
export const envInfo = () => S && ({ maps: Object.keys(S.maps), to: ZONES.find(z => S.maps[z] === S.to) || 'room', gain: S.toG, k: +S.k.toFixed(3), draws: S.draws });   // 점검용 (window.__envz)
