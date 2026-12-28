// 손전등의 바탕 (v569): 그림자 거리 · 그림자 끝 · 무늬(쿠키). three 를 불러오지 않는 순수 함수라 시험에서 그대로 부른다
// 1) 그림자 거리 — r186 SpotLightShadow.updateMatrices 는 매번 far = light.distance || camera.far 로 덮어써서 camera.far 를 줄여도 32m 까지 그렸다
//    → 그림자 행렬을 만드는 동안만 빛 거리를 maxFar 로 속인다. 빛 자체의 거리(감쇠)는 그대로. maxFar 가 0 이면 예전 그대로
export function limitShadow(shadow, maxFar = 0) {
  const base = shadow.updateMatrices; shadow.maxFar = maxFar;
  shadow.updateMatrices = function (light, ...rest) { const d = light.distance; if (this.maxFar > 0) light.distance = d > 0 ? Math.min(d, this.maxFar) : this.maxFar; try { return base.call(this, light, ...rest); } finally { light.distance = d; } };
  return shadow;
}
// 안 14m · 바깥 10m: 문을 드나들 때 그림자 끝이 한 번에 뛰지 않게 초속 6m 로 옮긴다 (첫 값과 '제한 없음'은 바로). 자동 '낮음' · 저사양은 그림자를 켜 둔 채라 want 0(제한 없음)으로 예전 그대로 그린다
//   제한이 있는 동안만 그림자 세기를 .0005 올려 둔다 — 셰이더가 이 값을 보고 아래 2)를 켠다(유니폼 · 변형을 늘리지 않으려고). 눈에는 같은 세기이고, 셰이더 보정이 빠져도 탈이 없다
export const SHADOW_IN = 14, SHADOW_OUT = 10, SHADOW_NEAR = .45, SHADOW_STEP = 6, SHADOW_I = .72, FADE_I = .7205;
export function stepShadowFar(shadow, want, dt) { const c = shadow.maxFar; shadow.intensity = want > 0 ? FADE_I : SHADOW_I; return (shadow.maxFar = !(c > 0) || !(want > 0) ? want : c + Math.max(-dt * SHADOW_STEP, Math.min(dt * SHADOW_STEP, want - c))); }
// 2) 그림자 끝 — 범위 너머는 '빛 받음'이라 14m 에서 그림자가 칼로 자른 듯 끊긴다 → 마지막 20% 에서 서서히 옅어지게.
//    깊이 좌표에서 (w - z) / near ≈ 1 - 거리/far 이므로 유니폼이 필요 없다. 부팅 때 한 번(첫 컴파일 전). 세기가 FADE_I 인 빛(보통 이상의 손전등)만 옅어지고 낮음 · 저사양 · 미니게임 조명은 식까지 예전 그대로 · 그림자가 없는 '낮음'은 이 줄이 아예 컴파일되지 않는다
export function fadeShadowEnd(chunk, near = SHADOW_NEAR) {
  const a = 'spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity,'; if (!chunk.includes(a)) return null;
  return chunk.replace(a, `spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity * ( abs( spotLightShadow.shadowIntensity - ${FADE_I} ) < 0.0002 ? smoothstep( 0.0, 0.2, ( vSpotLightCoord[ i ].w - vSpotLightCoord[ i ].z ) * ${(1 / near).toFixed(4)} ) : 1.0 ),`);
}
// 3) 무늬 — K: 그림자 틀이 빛 원뿔보다 넓은 비율(FLASH_K). r = 1 이 빛 원뿔의 가장자리. 둘 다 틀 끝은 검정(틀 밖은 빛 0)
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 옛 무늬(128): '낮음' 은 이것 그대로 — 2008년 반사갓 손전등, 밝은 중심 · 반사갓 링 · 약간 어긋난 얼룩
function oldPx(dx, dy) { const r = Math.hypot(dx, dy), r2 = Math.hypot(dx - .05, dy + .03);
  let v = .5 * Math.exp(-r * r * 9) + .55 * Math.exp(-Math.pow((r - .42) / .07, 2)) * .35 + .42 * Math.max(0, 1 - r * 1.05) + .5 * Math.exp(-r2 * r2 * 40);
  v *= 1 - .06 * Math.sin(Math.atan2(dy, dx) * 7 + r * 9); v *= r < .98 ? 1 : 0; const t = Math.min(1, v); return [255 * t, 246 * t, 222 * t]; }
// 새 무늬(256): 필라멘트 때문에 비스듬히 길쭉한 중심 + 옆에 겹친 옅은 상 · 넓고 부드러운 반사갓 테 · 렌즈 먼지 4점(옅게) · 바깥일수록 붉은 색. BODY 는 옛 무늬와 총 밝기를 맞춘 값(tests/lightBase.test.mjs 가 적분해 확인)
export const DUST = [[-.31, .22, .055, .09], [.24, .34, .038, .11], [.36, -.19, .062, .08], [-.12, -.4, .034, .1]], BODY = .47, C0 = [255, 246, 222], C1 = [255, 214, 160];
function newPx(dx, dy) { const r = Math.hypot(dx, dy), fx = (dx - .03) * .906 + (dy + .02) * .423, fy = -(dx - .03) * .423 + (dy + .02) * .906, gx = dx + .1, gy = dy - .07;
  let v = .6 * Math.exp(-(fx * fx) / .034 - (fy * fy) / .016) + .09 * Math.exp(-(gx * gx + gy * gy) / .012) + .34 * Math.exp(-r * r * 7) + BODY * Math.max(0, 1 - r) + .13 * Math.exp(-Math.pow((r - .43) / .1, 2));
  v *= 1 - .025 * Math.sin(Math.atan2(dy, dx) * 5 + r * 6); for (const [x, y, s, a] of DUST) { const q = ((dx - x) ** 2 + (dy - y) ** 2) / (s * s); if (q < 6) v *= 1 - a * Math.exp(-q * q * .7); }
  v *= 1 - ss(.74, 1, r); const t = Math.min(1, v), k = ss(.2, .95, r); return [C0[0] * t, (C0[1] + (C1[1] - C0[1]) * k) * t, (C0[2] + (C1[2] - C0[2]) * k) * t]; }
export function cookiePixels(kind, K, data) { const n = kind === 'old' ? 128 : 256, px = kind === 'old' ? oldPx : newPx, D = data || new Uint8ClampedArray(n * n * 4), h = n / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = px((x - h + .5) / h * K, (y - h + .5) / h * K), o = (y * n + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
  return { n, data: D }; }
// 텍스처 두 장을 처음 쓸 때 만들어 둔다. flash.map 은 늘 있으므로 바꿔 끼워도 셰이더는 그대로다 (three 는 '무늬 있는 빛의 수'만 본다)
export function cookieMaps(THREE, K) { const T = {};
  return kind => { if (T[kind]) return T[kind]; const c = document.createElement('canvas'), n = kind === 'old' ? 128 : 256; c.width = c.height = n; const g = c.getContext('2d'), id = g.createImageData(n, n); cookiePixels(kind, K, id.data); g.putImageData(id, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.name = 'flashCookie_' + kind; return (T[kind] = t); }; }
