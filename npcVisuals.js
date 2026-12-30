// 서린고 : 잊혀진 시간 — 초실사 캐릭터 피부 모공·홍채·직물 탄젠트 노멀맵(NormalMap) + 생체역학 본 IK 엔진 (v144)
import { genNormalMaps, NORMAL_MAP_SPECS } from './normalMapGen.js?v=580';
import { createMotion } from './npcMotion.js?v=580';
// ── 인물 셰이더 V3 (v569): 피부 산란 · 두 겹 광택 / 눈 각막 반사 / 교복 능직 결 — WebGL 전용, ?nochar3 로 모두 끈다 ──
//   규칙: ① 더하는 빛은 모두 directLight.color 에 비례한다(빛 0 → 정확히 0, 스스로 빛나지 않는다) ② 등급은 uCQ(0 낮음 · 1 보통 · 2 높음) 유니폼 하나
//   ③ 끼운 이름은 npc 로 시작하고 main 안의 임시 변수는 { } 로 감싼다 ④ 끼울 자리(#include)가 하나라도 없으면 그 재질은 원래 셰이더 그대로 둔다
const SKIN_V3 = {
  '#include <common>': `
uniform float uCQ; uniform vec4 uSss; uniform vec2 uLobe;
vec3 npcSoftN = vec3( 0.0, 0.0, 1.0 ), npcAdd = vec3( 0.0 ); float npcFace = 0.0;`,
  // 살결 속으로 번지는 빛은 요철을 덜 탄다 → 산란은 모공 노멀을 70% 편 법선으로 잰다. 얼굴(턱 아래 ~ 귀 앞)은 바인드 위치로 가려 목 · 손보다 조금 세게
  '#include <normal_fragment_maps>': `
if ( uCQ > 0.5 ) {
  vec3 npcD = ( vBindP - uMouth ) / uFace.w;
  npcFace = step( 0.001, uFace.x ) * smoothstep( -0.11, -0.06, npcD.y ) * smoothstep( -0.17, -0.11, npcD.z );
  npcSoftN = normalize( mix( normal, nonPerturbedNormal, 0.7 ) );
}`,
  // 번짐 = 경계(N·L = 0)에서 색마다 다른 폭으로 0 까지 매끄럽게 이어지는 램버트. 폭 밖에서는 램버트와 같고, 늘어난 넓이(폭² / 3)로 나눠 받은 빛보다 밝아지지 않는다
  //   원래 램버트와의 차이만 더한다(밝은 쪽은 조금 준다). 더한 양은 npcAdd 에 모아 아래 온기 계산에서 뺀다 — 두 번 붉어지지 않게
  '#include <lights_physical_pars_fragment>': `
void RE_Direct_NpcSkin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 npcS0 = reflectedLight.directSpecular;
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  if ( uCQ > 0.5 && max3( directLight.color ) > 0.0 ) {
  float npcNL = saturate( dot( geometryNormal, directLight.direction ) );
  vec3 npcW = uSss.rgb * mix( uSss.a, 1.0, npcFace ), npcX = vec3( dot( npcSoftN, directLight.direction ) );
  vec3 npcT = clamp( npcX + npcW, vec3( 0.0 ), 2.0 * npcW );
  vec3 npcWrap = ( npcT * npcT / ( 4.0 * npcW ) + max( npcX - npcW, vec3( 0.0 ) ) ) / ( 1.0 + npcW * npcW / 3.0 );
  vec3 npcD0 = reflectedLight.directDiffuse;
  reflectedLight.directDiffuse = max( npcD0 + ( npcWrap - npcNL ) * directLight.color * BRDF_Lambert( material.diffuseContribution ), vec3( 0.0 ) );
  npcAdd += reflectedLight.directDiffuse - npcD0;
  if ( uCQ > 1.5 && npcNL > 0.0 ) {
    PhysicalMaterial npcM = material; npcM.roughness = max( material.roughness * uLobe.x, 0.0525 );
    vec3 npcTight = npcNL * directLight.color * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, npcM ) * material.multiScatteringCompensation;
    reflectedLight.directSpecular = npcS0 + mix( reflectedLight.directSpecular - npcS0, npcTight, uLobe.y * mix( 0.5, 1.0, npcFace ) );
  }
  }
}
#undef RE_Direct
#define RE_Direct RE_Direct_NpcSkin`,
  // v565 온기는 번짐을 뺀, 예전과 같은 '받은 빛'으로 잰다
  'dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse': ' - npcAdd',
};
const EYE_V1 = {
  '#include <common>': `
uniform float uCQ; uniform vec4 uEye; float npcLid = 1.0; float npcScl = 0.0;`,
  // 각막은 눈알보다 볼록하다: 홍채 안쪽에서만 광택층 법선을 바깥으로 더 기울인다 → 손전등 반사가 작고 또렷해지고 시선을 따라 움직인다
  '#include <clearcoat_normal_fragment_maps>': `
#if defined( USE_CLEARCOAT ) && defined( USE_MAP )
if ( uCQ > 0.5 ) {
  vec2 npcE = ( vMapUv - 0.5 ) * 2.0; float npcR = length( npcE );
  vec3 npcPx = dFdx( - vViewPosition ), npcPy = dFdy( - vViewPosition ); vec2 npcUx = dFdx( vMapUv ), npcUy = dFdy( vMapUv );
  vec3 npcA = cross( npcPy, clearcoatNormal ), npcB = cross( clearcoatNormal, npcPx );
  vec3 npcT = npcA * npcUx.x + npcB * npcUy.x, npcQ = npcA * npcUx.y + npcB * npcUy.y;
  float npcDet = max( dot( npcT, npcT ), dot( npcQ, npcQ ) ), npcK = ( npcDet == 0.0 ) ? 0.0 : inversesqrt( npcDet );
  clearcoatNormal = normalize( clearcoatNormal + ( npcT * npcE.x + npcQ * npcE.y ) * npcK * uEye.x * ( 1.0 - smoothstep( 0.5, 0.74, npcR ) ) );
  npcScl = smoothstep( 0.55, 0.75, npcR );
  npcLid = mix( 0.25, 1.0, smoothstep( -0.95, -0.45, npcE.y ) );
}
#endif`,
  // 흰자는 젖어 있지만 거울은 아니다
  '#include <lights_physical_fragment>': `
#ifdef USE_CLEARCOAT
if ( uCQ > 0.5 ) material.clearcoatRoughness = min( material.clearcoatRoughness + uEye.y * npcScl, 1.0 );
#endif`,
  // 젖은 눈의 번진 빛무리: 광택을 하나 더 얹지 않고 원래 광택의 일부(uEye.w)를 더 거친 겹으로 바꾼다 → 받은 빛보다 밝아지지 않는다
  '#include <lights_physical_pars_fragment>': `
void RE_Direct_NpcEye( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  #ifdef USE_CLEARCOAT
    vec3 npcC0 = clearcoatSpecularDirect;
  #endif
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef USE_CLEARCOAT
    if ( uCQ > 0.5 && max3( directLight.color ) > 0.0 ) {
    PhysicalMaterial npcM = material; npcM.clearcoatRoughness = min( material.clearcoatRoughness + uEye.z, 1.0 );
    vec3 npcWet = saturate( dot( geometryClearcoatNormal, directLight.direction ) ) * directLight.color * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, npcM );
    clearcoatSpecularDirect = npcC0 + mix( clearcoatSpecularDirect - npcC0, npcWet, uEye.w ) * npcLid;
    }
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_NpcEye`,
  // 윗눈꺼풀이 가리는 만큼 환경 반사도 줄인다 (환경광 세기 자체는 게임이 방 밝기에 맞춘다)
  '#include <lights_fragment_maps>': `
#if defined( USE_ENVMAP ) && defined( USE_CLEARCOAT )
if ( uCQ > 0.5 ) clearcoatRadiance *= npcLid;
#endif`,
};
const CLOTH_V1 = {
  '#include <common>': `
uniform float uCQ; uniform vec4 uWeave;`,
  // 능직 골: 식으로 만든 물결이라 밉맵이 없다 → 화소당 물결 수(fwidth)가 나이퀴스트에 닿기 전에 0 으로 지운다. 밝기 변화의 평균은 0 이라 멀어져도 옷 색이 그대로다
  '#include <normal_fragment_maps>': `
#ifdef USE_NORMALMAP_TANGENTSPACE
if ( uCQ > 0.5 && uWeave.x > 0.0 ) {
  vec2 npcP = vNormalMapUv * uWeave.x;
  float npcF = max( length( dFdx( npcP ) ), length( dFdy( npcP ) ) ), npcOn = step( 1e-6, npcF );
  float npcRib = npcOn * ( 1.0 - smoothstep( 0.2, 0.42, npcF ) ), npcYarn = npcOn * ( 1.0 - smoothstep( 0.12, 0.28, npcF ) ) * step( 1.5, uCQ );
  if ( npcRib > 0.0 ) {
    float npcLt = 1.0 - 0.85 * smoothstep( 0.12, 0.4, dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) );   // 흰 셔츠는 교복과 한 그림이라 밝기로 가려 결을 거의 지운다
    float npcA = PI2 * ( npcP.x + 0.5 * npcP.y ), npcB = PI2 * ( 1.5 * npcP.y - 0.75 * npcP.x ), npcC = cos( npcB );
    vec2 npcG = vec2( 0.894, 0.447 ) * sin( npcA ) * ( 1.0 + 0.4 * npcYarn * npcC ) + vec2( -0.447, 0.894 ) * sin( npcB ) * 0.3 * npcYarn;
    normal = normalize( normal + ( tbn[ 0 ] * npcG.x + tbn[ 1 ] * npcG.y ) * uWeave.y * npcRib * npcLt );
    diffuseColor.rgb *= 1.0 + uWeave.w * npcRib * npcLt * cos( npcA ) * ( 1.0 + 0.3 * npcYarn * npcC );
  }
  // 실 굵기 얼룩(약 2cm): 1~4m 에서 옷이 비닐처럼 고르게 보이지 않게 거칠기만 아주 조금 흔든다
  float npcFar = npcOn * ( 1.0 - smoothstep( 0.6, 1.5, npcF ) );
  if ( npcFar > 0.0 ) {
  vec2 npcM = npcP * vec2( 0.17, 0.27 ), npcI = floor( npcM ), npcW = fract( npcM ); npcW = npcW * npcW * ( 3.0 - 2.0 * npcW );
  float npcN = mix( mix( rand( npcI ), rand( npcI + vec2( 1.0, 0.0 ) ), npcW.x ), mix( rand( npcI + vec2( 0.0, 1.0 ) ), rand( npcI + vec2( 1.0, 1.0 ) ), npcW.x ), npcW.y ) - 0.5;
  roughnessFactor = clamp( roughnessFactor + npcN * 0.14 * npcFar, 0.05, 1.0 );
  }
}
#endif`,
  // 가장자리 보풀 광은 낮게 눌러 어두운 복도에서 윤곽이 뜨지 않게 한다
  '#include <lights_physical_fragment>': `
#ifdef USE_SHEEN
if ( uCQ > 0.5 ) material.sheenColor *= uWeave.z;
#endif`,
};
// 조각 셰이더의 정해진 자리(거의 #include) 바로 뒤에 코드를 끼운다. 하나라도 자리가 없으면 아무것도 바꾸지 않는다
function injectFrag(sh, parts) {
  const miss = Object.keys(parts).filter(k => !sh.fragmentShader.includes(k));
  if (miss.length) { console.warn('[npc] 셰이더 자리 없음', miss.join(' ')); return false; }
  for (const k in parts) sh.fragmentShader = sh.fragmentShader.replace(k, () => k + parts[k]);
  return true;
}
// 옷 UV 1 이 실제 몇 m 인지 (바인드 공간은 m 단위): 삼각형 넓이 비로 잰다 → 옷마다 UV 배율이 달라도 골 굵기가 같다. uv 가 없으면 0
function uvPerMeter(geo) {
  const p = geo && geo.attributes.position, u = geo && geo.attributes.uv; if (!p || !u) return 0;
  const ix = geo.index, tri = Math.floor((ix ? ix.count : p.count) / 3), st = Math.max(1, Math.floor(tri / 1500)); let A = 0, B = 0;
  for (let t = 0; t < tri; t += st) {
    const [a, b, c] = [0, 1, 2].map(k => ix ? ix.getX(t * 3 + k) : t * 3 + k);
    const x1 = p.getX(b) - p.getX(a), y1 = p.getY(b) - p.getY(a), z1 = p.getZ(b) - p.getZ(a), x2 = p.getX(c) - p.getX(a), y2 = p.getY(c) - p.getY(a), z2 = p.getZ(c) - p.getZ(a);
    A += Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2);
    B += Math.abs((u.getX(b) - u.getX(a)) * (u.getY(c) - u.getY(a)) - (u.getX(c) - u.getX(a)) * (u.getY(b) - u.getY(a)));
  }
  return A > 1e-9 ? Math.sqrt(B / A) : 0;
}

// 머리카락 카드의 결 하이라이트: 화면에서 아주 작은 세모는 결 방향(T · B)과 법선이 서로 수직이 아니게 나와 나눗셈이 0 에 가까워지고, 어둠 속에서도 흰 점이 튄다 → 수직일 때 나올 수 있는 가장 작은 값에서 멈춘다 (멀쩡한 자리의 빛은 그대로)
export function calmStrands(THREE) {
  const c = THREE.ShaderChunk, k = 'lights_physical_pars_fragment', a = 'highp float v2 = dot( v, v );'; if (!c || !c[k] || !c[k].includes(a)) return false;
  c[k] = c[k].replace(a, 'highp float v2 = max( dot( v, v ), a2 * a2 );'); return true;
}

export function createNPCVisuals({ THREE, GLTFLoader, prepare, char3 = !(typeof location !== 'undefined' && /[?&]nochar3\b/.test(location.search)) }) {
  calmStrands(THREE);
  // V3 등급: on 이 false 면(처음 · 낮음 · igpu · WebGPU · ?nochar3) 셰이더 글자도 눈 그림도 예전과 똑같다.
  //   자동 품질이 낮음으로 내려갈 때: game.js 가 warmAs 로 예전 셰이더를 미리 만들어 두었으면(lowReady) 그대로 갈아끼운다.
  //   미리 만들지 못했으면 V3 셰이더를 둔 채 uCQ 만 0 으로 — 플레이 중에 셰이더를 만들며 멈추지 않는다(끼운 계산은 모두 uCQ 로 건너뛴다)
  const uCQ = { value: 0 }, shade = { on: false, lowReady: false, mats: [] };
  const tierOf = (q, webgpu) => webgpu ? 0 : q === 'high' || q === 'ultra' ? 2 : q === 'mid' ? 1 : 0;
  // uni 는 켜짐 · 꺼짐 모두 등록한다: 재질의 유니폼 표는 마지막에 컴파일한 것 하나뿐이라, 빠뜨리면 다시 켤 때 값이 올라가지 않는다
  function hookShade(mat, key, uni, parts, base = null, baseKey = mat.customProgramCacheKey(), eye = false) {
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, uni, { uCQ }); if (base) base(sh); if (shade.on) injectFrag(sh, parts); };
    mat.customProgramCacheKey = () => (shade.on ? key : baseKey);
    shade.mats.push({ ref: typeof WeakRef !== 'undefined' ? new WeakRef(mat) : { deref: () => mat }, eye });
  }
  // game.js applyQuality 가 부른다. q: 'igpu' | 'low' | 'mid' | 'high' | 'ultra' · fixed: 사용자가 직접 고른 등급(자동 아님) · webgpu: 셰이더 조각을 못 쓰는 엔진
  function setQuality(q, { fixed = false, webgpu = false } = {}) {
    if (!char3) return 0;
    const k = tierOf(q, webgpu), on = k > 0 || (shade.on && !shade.lowReady && !fixed && !webgpu && q !== 'igpu'), flip = on !== shade.on;
    uCQ.value = k; shade.on = on; shade.lowReady = false;
    shade.mats = shade.mats.filter(({ ref, eye }) => { const m = ref.deref(); if (!m) return false;
      if (eye) m.map = getPhotorealEyeTexture(k > 0);   // 그려 넣은 하이라이트는 각막 반사가 켜질 때만 뺀다 (그림만 바뀌므로 셰이더는 그대로)
      if (flip) m.needsUpdate = true; return true; });
    return k;
  }
  // 자동 품질이 바뀌기 전 셰이더 준비(game.js qRun)용: 돌려준 함수를 부를 때까지 q 등급의 셰이더 글자 · 키로 컴파일된다. 그 사이에 화면을 그리면 안 된다(같은 동기 구간에서 되돌린다)
  function warmAs(q, { webgpu = false } = {}) {
    if (!char3) return () => {};
    const was = shade.on; shade.on = tierOf(q, webgpu) > 0; shade.lowReady = !shade.on;
    return () => { shade.on = was; };
  }
  const loader = new GLTFLoader();
  const mixers = new Map();
  const rigs = new Map();
  const portraitSrc = {
    guard: 'assets/ui/npc_guard.webp',
    mina: 'assets/ui/npc_mina.webp',
  };
  const pending = new Map();
  let panel = null;
  let timeout = 0;

  // ── 1. 높이장(Heightfield) → RGB 탄젠트 스페이스 노멀맵(Tangent-Space NormalMap) 변환기 ──
  let normalMaps = null;
  // CPU 분산: 노멀맵 5장의 픽셀 계산(수백 ms~수 초)을 모듈 워커에서 미리 한다 (normalMapWorker.js · normalMapGen.js).
  //   처음 필요할 때 워커 결과가 아직 없으면 같은 계산을 메인 스레드에서 바로 한다 — 결과 바이트가 같아 화면은 같다.
  let preMaps = null;
  try {
    if (typeof Worker !== 'undefined') {
      const w = new Worker(new URL('./normalMapWorker.js?v=580', import.meta.url), { type: 'module' });
      w.onmessage = e => { if (e.data && e.data.ok && !normalMaps) preMaps = e.data.maps; w.terminate(); };
      w.onerror = () => w.terminate();
      w.postMessage(0);
    }
  } catch (e) { /* 워커 불가 → 필요할 때 메인 스레드에서 */ }
  function getNormalMaps() {
    if (normalMaps) return normalMaps;
    const raw = preMaps || genNormalMaps(); preMaps = null;
    const toTex = ({ size, rep, data }) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = size;
      const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size); img.data.set(data); ctx.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep, rep);
      t.anisotropy = 16;
      return t;
    };
    normalMaps = {}; for (const k of NORMAL_MAP_SPECS) normalMaps[k] = toTex(raw[k]);
    return normalMaps;
  }

  // ── 2. 원본 UV(flipY=false)를 100% 보존하면서 피부 모공·혈색·눈동자 각막 하이라이트·의상 질감을 고해상도 리마스터링 ──
  function remasterCharacterTexture(tex, role = 'generic', charId = '') {
    if (!tex || tex.userData?.remasteredV151) return;
    tex.anisotropy = 16;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const img = tex.image;
    if (img && img.width && img.height && typeof document !== 'undefined') {
      try {
        const w = img.width, h = img.height;
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.filter = role === 'skin'
          ? (charId === 'guard' ? 'contrast(1.10) saturate(0.85) brightness(0.95)' : 'contrast(1.06) saturate(0.92) brightness(0.98)')
          : 'contrast(1.12) saturate(1.06)';
        ctx.drawImage(img, 0, 0, w, h);
        ctx.filter = 'none';
        const prevFlipY = tex.flipY;
        tex.image = cv;
        tex.flipY = prevFlipY;
      } catch (e) {}
    }
    tex.userData = { ...(tex.userData || {}), remasteredV151: true };
    tex.needsUpdate = true;
  }
  // 표준 재질 → 물리 재질 (sheen · clearcoat 를 쓰려고): 텍스처 · 색 · 알파 설정은 그대로 옮긴다
  function toPhysical(mat) {
    if (mat.isMeshPhysicalMaterial) return mat;
    const p = new THREE.MeshPhysicalMaterial();
    THREE.MeshStandardMaterial.prototype.copy.call(p, mat);
    p.defines = { STANDARD: '', PHYSICAL: '' };
    p.name = mat.name;
    return p;
  }
  // 피부 산란 근사: 그늘진 쪽에도 붉은 기가 남도록 간접광에 피의 색을 조금 더하고, 명암 경계를 따뜻하게 감싼다
  //   face(선택): 바인드 공간 입 중심(치아 메시 중심) → 입술 붉은 기 · 촉촉한 광 · 볼 홍조를 정점 위치로 칠한다 (텍스처 UV 와 무관 · 스키닝과 같이 움직인다)
  //   유니폼 값만 다르고 셰이더 키는 같아서 민아 · 서연 · 지훈이 같은 프로그램을 재사용한다
  function addSkinScatter(mat, warm, face) {
    const uMouth = { value: face ? face.mouth.clone() : new THREE.Vector3(0, -99, 0) };
    const uFace = { value: new THREE.Vector4(face ? face.lip : 0, face ? face.blush : 0, face ? face.cheekX : 0.04, face ? face.scale : 1) };
    const uCheek = { value: new THREE.Vector2(face ? face.cheekDY : 0.03, 0) };
    const uWarm = { value: new THREE.Vector3(warm[0], warm[1], warm[2]) };   // 성능 3차: 인물마다 다른 피부 온기 값은 uniform (값마다 셰이더가 따로 생기던 것)
    mat.userData.faceUniforms = { uMouth, uFace, uCheek };
    const uSss = { value: new THREE.Vector4(0.3, 0.23, 0.19, 0.6) };   // 빛이 경계를 넘어가는 폭(붉은빛이 가장 멀리 · 차이가 크면 경계에 빨간 띠가 선다) · 얼굴 밖(목 · 손) 배율
    const uLobe = { value: new THREE.Vector2(0.72, 0.15) };           // 두 겹 광택: 좁은 겹의 거칠기 배율 · 섞는 양 (나머지 85% 는 원래의 넓은 겹)
    hookShade(mat, 'skinV3', { uMouth, uFace, uCheek, uWarm, uSss, uLobe }, SKIN_V3, sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBindP; uniform vec3 uMouth; uniform vec4 uFace; uniform vec2 uCheek; uniform vec3 uWarm; float fLip = 0.0;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 d = (vBindP - uMouth) / uFace.w;
          float front = smoothstep(-0.012, 0.004, d.z);
          fLip = exp(-(d.x * d.x) / (0.021 * 0.021) - ((d.y + 0.002) * (d.y + 0.002)) / (0.0075 * 0.0075)) * front * uFace.x;
          vec2 cL = vec2(d.x - uFace.z, d.y - uCheek.x), cR = vec2(d.x + uFace.z, d.y - uCheek.x);
          float blush = (exp(-dot(cL, cL) / (0.02 * 0.02)) + exp(-dot(cR, cR) / (0.02 * 0.02))) * smoothstep(-0.05, -0.02, d.z) * uFace.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.0, 0.6, 0.64), clamp(fLip, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.02, 0.8, 0.8), clamp(blush, 0.0, 1.0));
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, clamp(fLip, 0.0, 1.0));')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // v565: 온기는 받은 빛에 비례한다 — 예전엔 빛과 상관없이 더해서 불 꺼진 복도에서 얼굴이 스스로 빛났다
        { vec3 lw = vec3(0.3, 0.59, 0.11); float got = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, lw) / max(dot(diffuseColor.rgb, lw), 0.05);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * uWarm * min(1.0, got * 2.2); }
        reflectedLight.directDiffuse *= vec3(1.0, 0.96, 0.93) + vec3(0.06, 0.02, 0.0) * (1.0 - smoothstep(0.0, 0.6, length(reflectedLight.directDiffuse)));`);
    }, 'skinScatterFace3');
  }
  // 눈: 각막 기울기 · 흰자 거칠기 더하기 · 번진 겹 거칠기 더하기 · 번진 겹으로 바꾸는 몫
  function addEyeShade(mat) { if (char3) hookShade(mat, 'eyeV1', { uEye: { value: new THREE.Vector4(0.35, 0.14, 0.15, 0.35) } }, EYE_V1, null, undefined, true); }
  // 교복: 골 간격(m) → UV 1 당 골 수, 요철 세기, 보풀 광 배율, 골 음영. uv 없는 부품(리본)은 결을 넣지 않는다(uWeave.x = 0)
  function addClothShade(mat, geo, name) {
    if (!char3) return;
    const [gap, amp, sheen, shadeK] = /tie|ribbon/.test(name) ? [.0022, .06, .85, .04] : /shirt|capfabric/.test(name) ? [.002, .035, .7, .02] : /backpack/.test(name) ? [.0036, .1, 1, .05] : [.0032, .08, .7, .05];
    const upm = uvPerMeter(geo), rp = mat.normalMap && mat.normalMap.repeat ? mat.normalMap.repeat.x || 1 : 1;
    hookShade(mat, 'clothV1', { uWeave: { value: new THREE.Vector4(upm > 0 ? 1 / (upm * gap * rp) : 0, amp, sheen, shadeK) } }, CLOTH_V1);
  }
  // 입 중심 (바인드 공간): 치아 메시 경계 상자의 앞쪽 중심. 볼 간격은 눈 메시 폭에서 얻는다
  function findFaceAnchor(model) {
    let teeth = null, eyes = null;
    model.traverse(o => { if (!o.geometry) return; const n = o.name.toLowerCase(); if (/teeth/.test(n)) teeth = o; else if (/_eyes$/.test(n)) eyes = o; });
    if (!teeth) return null;
    // 치아 메시는 잇몸 · 안쪽까지 커서 상자 중심이 입보다 낮다 → 가장 앞쪽 앞니 정점들의 평균이 입술 사이 높이다
    teeth.geometry.computeBoundingBox(); const tb = teeth.geometry.boundingBox, tp = teeth.geometry.attributes.position;
    let sy = 0, sx = 0, cnt = 0;
    for (let i = 0; i < tp.count; i++) if (tp.getZ(i) > tb.max.z - 0.008) { sx += tp.getX(i); sy += tp.getY(i); cnt++; }
    const mouth = new THREE.Vector3(cnt ? sx / cnt : 0, cnt ? sy / cnt : (tb.min.y + tb.max.y) / 2, tb.max.z + 0.006);
    let cheekX = 0.04, cheekDY = 0.03;
    if (eyes) {
      eyes.geometry.computeBoundingBox(); const eb = eyes.geometry.boundingBox;
      cheekX = Math.max(0.025, Math.min(0.06, (eb.max.x - eb.min.x) * 0.5));
      cheekDY = Math.max(0.015, Math.min(0.06, (eb.min.y - 0.022) - mouth.y));   // 광대 = 눈 밑 2cm 남짓
    }
    return { mouth, cheekX, cheekDY, scale: 1 };
  }
  const TINY = /teeth|tongue|lash|brow|_eyes?$|eyeball|button|buckle|badge|emblem|zip/i;
  // 화면 밖 인물은 그리지 않는다. 뼈로 움직이는 메시라 경계는 몸 한가운데에서 반지름 2.1m (눕기 · 기대기 · 달리기를 모두 덮는다)
  function cullSphere(model, obj) {
    if (!obj.isSkinnedMesh || !obj.matrixWorld || !THREE.Sphere) { obj.frustumCulled = false; return; }
    const c = new THREE.Vector3(0, .85, 0).applyMatrix4(model.matrixWorld), inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), k = model.matrixWorld.getMaxScaleOnAxis() / Math.max(1e-6, obj.matrixWorld.getMaxScaleOnAxis());
    obj.boundingSphere = new THREE.Sphere(c.applyMatrix4(inv), 2.1 * k); obj.frustumCulled = true;
  }
  function enhanceCharacterMaterials(model, id) {
    const nm = getNormalMaps();
    const faceA = id === 'guard' ? null : findFaceAnchor(model);
    const female = id === 'mina' || id === 'seoyeon';
    const face = faceA && { ...faceA, lip: female ? 0.85 : 0.35, blush: female ? 0.55 : 0.18 };
    const swapped = new Map(); model.updateMatrixWorld(true);
    model.traverse(obj => {
      if (!obj.isMesh && !obj.isSkinnedMesh) return;
      obj.castShadow = !TINY.test(obj.name || '');   // 이 · 혀 · 눈 · 속눈썹 · 단추는 몸 그림자 안에 있다: 그림자 맵마다 다시 그리지 않는다
      obj.receiveShadow = true;
      cullSphere(model, obj);
      const arr = Array.isArray(obj.material);
      const mats = arr ? obj.material : [obj.material];
      const out = mats.map(mat => {
        if (!mat || !mat.isMeshStandardMaterial) return mat;
        if (swapped.has(mat)) return swapped.get(mat);
        const mName = ((obj.name || '') + '_' + (mat.name || '')).toLowerCase();
        let m = mat;
        if (/eye/.test(mName) && !/brow|lash|bunny/.test(mName)) {
          reprojectEyeMeshUVs(obj);
          m = toPhysical(mat);
          const eyeTex = getPhotorealEyeTexture(char3 && uCQ.value > 0);
          m.map = eyeTex;
          m.roughness = 0.35;           // 공막은 촉촉하되 거울은 아니다 — 반사는 각막(clearcoat)이 맡는다
          m.metalness = 0;
          m.clearcoat = 1; m.clearcoatRoughness = 0.03;
          addEyeShade(m);
          m.emissive = new THREE.Color(0x000000); m.emissiveMap = null; m.emissiveIntensity = 0;   // 어둠 속에서 눈이 스스로 빛나지 않게: 반짝임은 각막에 비친 빛뿐
        } else if (/skin|body|face|head/.test(mName)) {
          if (mat.map) remasterCharacterTexture(mat.map, 'skin', id);
          m = toPhysical(mat);
          m.roughness = id === 'guard' ? 0.62 : 0.55;   // 피지 · 땀이 적은 맨 피부: 0.5~0.65
          m.metalness = 0;
          m.specularIntensity = 0.55;                   // 피부 F0 ≈ 0.028 (기본 0.04 보다 낮다)
          m.sheen = id === 'guard' ? 0.12 : 0.3;        // 솜털 (가장자리 부드러운 광)
          m.sheenRoughness = 0.55;
          m.sheenColor = new THREE.Color(id === 'guard' ? 0x8a6a58 : 0xffd2c0);
          m.emissive = new THREE.Color(0x000000); m.emissiveIntensity = 0; m.emissiveMap = null;
          if (!m.normalMap) { m.normalMap = nm.skinNormal; m.normalScale = new THREE.Vector2(0.12, 0.12); }
          m.specularColor = new THREE.Color(0xfff4ee);   // 피부 정반사는 아주 약간 따뜻하게
          addSkinScatter(m, id === 'guard' ? [0.07, 0.025, 0.015] : [0.1, 0.03, 0.025], face);
        } else if (/teeth/.test(mName)) {
          mat.roughness = 0.25; mat.metalness = 0;
          mat.emissive = new THREE.Color(0x000000); mat.emissiveIntensity = 0;
        } else if (/tongue/.test(mName)) {
          mat.roughness = 0.3; mat.metalness = 0;
        } else if (/hair|bang/.test(mName)) {
          // 머리카락 카드: 블렌딩 대신 알파 테스트 + 깊이 기록 → 정렬 깨짐(뒷머리가 앞머리를 덮음) 없이 가닥 끝이 살아난다
          m = toPhysical(mat);
          if (/bang/.test(mName)) { m.transparent = true; m.alphaTest = 0.1; m.depthWrite = true; }   // 앞머리: 가닥 끝은 블렌딩으로 부드럽게, 희미한 가장자리만 잘라 깊이를 쓴다
          else { m.transparent = false; m.alphaTest = 0.42; m.depthWrite = true; m.alphaToCoverage = true; }
          if (m.map) { m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping; m.map.needsUpdate = true; }   // 반복 래핑이면 카드 끝에서 반대편 가닥을 샘플해 이마에 가는 선이 생긴다
          m.roughness = 0.44; m.metalness = 0;
          m.sheen = 0.7; m.sheenRoughness = 0.35; m.sheenColor = new THREE.Color(id === 'guard' ? 0x8a8680 : 0x5a4a44);   // 결을 따라 흐르는 광택 띠
          m.specularIntensity = 0.8; m.specularColor = new THREE.Color(id === 'guard' ? 0xd8d4cc : 0xe8d8cc);   // 검은 머리의 따뜻한 1차 반사
          m.side = THREE.DoubleSide;
          if ('anisotropy' in m) { m.anisotropy = 0.55; m.anisotropyRotation = Math.PI / 2; }   // 가닥 방향(카드 V축)으로 늘어진 하이라이트 (Kajiya-Kay 근사)
          if (!m.normalMap) { m.normalMap = nm.hairNormal; m.normalScale = new THREE.Vector2(0.35, 0.35); }
        } else if (/brow|lash/.test(mName)) {
          mat.roughness = 0.7; mat.metalness = 0; mat.depthWrite = false;
          if (!mat.userData.lashTone) { mat.userData.lashTone = true; mat.color.multiplyScalar(/lash/.test(mName) ? 0.55 : 0.85); }   // 속눈썹은 더 짙게 · 눈썹은 살짝   // 얇은 반투명 카드는 블렌딩 유지, 깊이는 쓰지 않는다
        } else if (/uniform|suit|capfabric|backpack|tie|ribbon|skirt|pants|shirt|blazer/.test(mName)) {
          m = toPhysical(mat);
          m.roughness = /ribbon|tie/.test(mName) ? 0.55 : 0.86;
          m.metalness = 0;
          m.sheen = /backpack/.test(mName) ? 0.15 : 0.45;   // 울 · 폴리 혼방 교복의 보풀 광
          m.sheenRoughness = 0.7;
          // 2008 동복: 남색 울 블레이저는 차갑고 어두운 보풀 광, 넥타이/리본은 폴리 능직이라 결이 촘촘하고 약간 더 반짝인다
          m.sheenColor = new THREE.Color(/tie|ribbon/.test(mName) ? 0x7a6a78 : /shirt/.test(mName) ? 0xd8dce4 : 0x5e6a8c);
          if (/tie|ribbon/.test(mName)) { m.specularIntensity = 0.6; m.sheenRoughness = 0.45; }
          else if (/blazer|suit|uniform|skirt|pants/.test(mName)) { m.specularIntensity = 0.35; }   // 울은 정반사가 약하다
          m.emissive = new THREE.Color(0x000000); m.emissiveIntensity = 0; m.emissiveMap = null;
          if (!m.normalMap) {
            const body = /uniform|suit|skirt|pants|shirt|blazer/.test(mName) && !/capfabric/.test(mName);
            m.normalMap = body ? nm.fabricFoldNormal : nm.fabricNormal;
            m.normalScale = body ? new THREE.Vector2(0.45, 0.45) : new THREE.Vector2(0.35, 0.35);
          }
          else { m.normalScale = new THREE.Vector2(0.7, 0.7); }
          addClothShade(m, obj.geometry, mName);
        } else if (/leather|belt|holster|pouch|boot|loafer|shoe|strap/.test(mName)) {
          m = toPhysical(mat);
          m.roughness = /strap|pouch|holster/.test(mName) ? 0.6 : 0.42;
          m.metalness = 0;
          if (/loafer|shoe|boot/.test(mName)) { m.clearcoat = 0.7; m.clearcoatRoughness = 0.18; }   // 광 낸 구두
          if (!m.normalMap) { m.normalMap = nm.leatherNormal; m.normalScale = new THREE.Vector2(0.3, 0.3); }
        } else if (/badge|buckle|steel|button|emblem|zip/.test(mName)) {
          mat.roughness = 0.28;
          mat.metalness = 0.9;
          mat.emissive = new THREE.Color(0x000000); mat.emissiveIntensity = 0;
        } else if (mat.roughness < 0.14) {
          mat.roughness = 0.14;
        }
        m.userData.keepGloss = true;   // game.js antiGlare 가 눈 · 머리 · 구두 · 교표의 광택을 눌러 버리지 않게
        m.needsUpdate = true;
        swapped.set(mat, m);
        if (m !== mat) mat.dispose();
        return m;
      });
      obj.material = arr ? out : out[0];
    });
    if (id === 'mina') addMinaUniformDetail(model);
  }

  // 민아 교복 디테일 (2008 여고 동복): 오른쪽 가슴 명찰 "3학년 박민아" (왼쪽은 교표), 넥 리본을 실제 크기로 키운다
  let nameTagTex = null;
  function addMinaUniformDetail(model) {
    if (model.userData.minaDetail) return; model.userData.minaDetail = true;
    try {
      model.updateMatrixWorld(true);
      // 리본: 바인드 공간 기하를 자기 중심으로 1.45배 (스키닝은 그대로 — 정점만 커진다)
      ['Mina_RibbonBow', 'Mina_RibbonTail_L', 'Mina_RibbonTail_R'].forEach(n => {
        const o = model.getObjectByName(n); const g = o && o.geometry; if (!g || g.userData.ribbonScaled) return;
        g.userData.ribbonScaled = true; g.computeBoundingBox();
        const c = new THREE.Vector3(); (n === 'Mina_RibbonBow' ? g.boundingBox : model.getObjectByName('Mina_RibbonBow').geometry.boundingBox || g.boundingBox).getCenter(c);
        g.translate(-c.x, -c.y, -c.z); g.scale(1.45, 1.45, 1.45); g.translate(c.x, c.y, c.z); g.computeBoundingBox(); g.computeBoundingSphere();
      });
      // 명찰: 교표(왼쪽 가슴)의 좌우 대칭 자리 = 오른쪽 가슴. 바인드 공간에서 가장 가까운 교복 정점을 찾아
      //   그 정점의 본 가중치를 그대로 쓰는 SkinnedMesh 로 만든다 → 앉기 · 달리기 등 어떤 동작에서도 옷과 같이 움직인다
      const emb = model.getObjectByName('Mina_Emblem'), suit = model.getObjectByName('Mina_Suit');
      if (!emb || !suit || !suit.isSkinnedMesh || !emb.geometry) return;
      emb.geometry.computeBoundingBox();
      const ec = emb.geometry.boundingBox.getCenter(new THREE.Vector3());
      const tx = -ec.x, ty = ec.y + 0.012, tz = ec.z;
      const sp = suit.geometry.attributes.position, sn = suit.geometry.attributes.normal;
      let best = -1, bd = 1e9;
      for (let i = 0; i < sp.count; i++) {
        const z = sp.getZ(i); if (z < tz - 0.04) continue;
        const d = (sp.getX(i) - tx) ** 2 + (sp.getY(i) - ty) ** 2 + 0.25 * (z - tz) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      if (best < 0) return;
      // 판 넓이 안에서 가장 앞으로 나온 교복 정점 + 여유 → 가슴 곡면에 묻히지 않는다 (교복 메시가 성겨 삼각형이 정점보다 불룩하다)
      let zMax = sp.getZ(best);
      for (let i = 0; i < sp.count; i++) if (Math.abs(sp.getX(i) - tx) < 0.05 && Math.abs(sp.getY(i) - ty) < 0.025 && sp.getZ(i) < zMax + 0.05) zMax = Math.max(zMax, sp.getZ(i));
      const P = new THREE.Vector3(tx, ty, zMax + 0.004);
      const N = new THREE.Vector3(tx < 0 ? -0.18 : 0.18, 0.1, 1).normalize();   // 가슴 바깥쪽 · 약간 위를 향한다
      if (!nameTagTex) {
        nameTagTex = new THREE.TextureLoader().load(new URL('./assets/characters/mina_nametag.webp', import.meta.url).href);
        if (THREE.SRGBColorSpace) nameTagTex.colorSpace = THREE.SRGBColorSpace;
        nameTagTex.anisotropy = 8;
      }
      const geo = new THREE.BoxGeometry(0.074, 0.0204, 0.0025);   // 얇은 아크릴 판 (옆면이 보여 스티커처럼 납작하지 않다)
      const o3 = new THREE.Object3D(); o3.position.copy(P).addScaledVector(N, 0.0035); o3.lookAt(o3.position.clone().add(N)); o3.updateMatrix();
      geo.applyMatrix4(o3.matrix);
      const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      const SI = suit.geometry.attributes.skinIndex, SW = suit.geometry.attributes.skinWeight;
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { si[i * 4 + k] = SI.getComponent(best, k); sw[i * 4 + k] = SW.getComponent(best, k); }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const face = new THREE.MeshPhysicalMaterial({ map: nameTagTex, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 });
      const edge = new THREE.MeshStandardMaterial({ color: 0x14285e, roughness: 0.4 });
      const tag = new THREE.SkinnedMesh(geo, [edge, edge, edge, edge, face, edge]);   // BoxGeometry 그룹 4 = +Z 앞면
      tag.name = 'Mina_NameTag';
      tag.position.copy(suit.position); tag.quaternion.copy(suit.quaternion); tag.scale.copy(suit.scale);
      tag.castShadow = false; tag.receiveShadow = true; tag.frustumCulled = false;
      suit.parent.add(tag);
      tag.bind(suit.skeleton, suit.bindMatrix);
    } catch (e) { console.warn('[npc] mina detail', e && e.message); }
  }

  function reprojectEyeMeshUVs(eyeMesh) {
    const geo = eyeMesh?.geometry;
    if (!geo || !geo.attributes?.position || geo.userData?.reprojectedEyeUV) return;
    geo.userData.reprojectedEyeUV = true;
    const pos = geo.attributes.position;
    let uv = geo.attributes.uv;
    if (!uv) {
      uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      geo.setAttribute('uv', uv);
    }
    // 좌안(x > 0)과 우안(x < 0) 각각의 실제 눈앞 정점(max Z)을 중심(cx, cy)으로 삼아 삼백안 현상을 원천 방지한다!
    const eyes = [
      { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, maxZ: -1e9, fx: 0.031, fy: 1.639 },
      { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, maxZ: -1e9, fx: -0.031, fy: 1.639 }
    ];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const e = x >= 0 ? eyes[0] : eyes[1];
      if (x < e.minX) e.minX = x; if (x > e.maxX) e.maxX = x;
      if (y < e.minY) e.minY = y; if (y > e.maxY) e.maxY = y;
      if (z > e.maxZ) { e.maxZ = z; e.fx = x; e.fy = y; }
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const e = x >= 0 ? eyes[0] : eyes[1];
      const cx = e.fx, cy = e.fy - 0.0016; // 홍채 중심을 살짝 아래로 내려 자연스럽고 인자한 눈매 완성!
      const rx = Math.max(0.005, (e.maxX - e.minX) * 0.44);
      const ry = Math.max(0.005, (e.maxY - e.minY) * 0.44);
      const u = Math.max(0.02, Math.min(0.98, 0.5 + (x - cx) / (rx * 2.0)));
      const v = Math.max(0.02, Math.min(0.98, 0.5 - (y - cy) / (ry * 2.0)));
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  function drawEyeCanvas() {
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const ctx = cv.getContext('2d');
    const cx = N * 0.5, cy = N * 0.50, irisR = N * 0.30, pupilR = N * 0.11;
    const img = ctx.createImageData(N, N);
    const d = img.data;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const k = (y * N + x) * 4;
        const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy);
        // 윗눈꺼풀 그림자 & 아랫눈꺼풀 음영으로 놀란 눈 느낌을 완전히 없애고 깊이감 있는 실제 사람의 눈매 구현
        let lidShade = 1.0;
        if (y < cy - irisR * 0.15) {
          lidShade = Math.max(0.5, 1.0 - (cy - irisR * 0.15 - y) / (N * 0.4));
        } else if (y > cy + irisR * 0.55) {
          lidShade = Math.max(0.55, 1.0 - (y - (cy + irisR * 0.55)) / (N * 0.28));
        }
        const cornerShade = Math.max(0.58, 1.0 - Math.pow(Math.abs(dx) / (N * 0.5), 2.2) * 0.45);
        const ao = lidShade * cornerShade;
        if (dist > irisR) {
          const edge = Math.min(1, Math.max(0, (dist - irisR) / (N * 0.22)));
          d[k]     = Math.round((214 - edge * 26) * ao);
          d[k + 1] = Math.round((204 - edge * 30) * ao);
          d[k + 2] = Math.round((198 - edge * 32) * ao);
          d[k + 3] = 255;
        } else if (dist > pupilR) {
          const t = (dist - pupilR) / (irisR - pupilR);
          const ang = Math.atan2(dy, dx);
          const fib = 0.85 + 0.22 * Math.sin(ang * 30) * Math.cos(ang * 14 + t * 3);
          const limbal = t > 0.76 ? Math.max(0.28, 1 - (t - 0.76) * 3.0) : 1.0;
          const f = fib * limbal * ao;
          d[k]     = Math.min(255, Math.round(74 * f));
          d[k + 1] = Math.min(255, Math.round(44 * f));
          d[k + 2] = Math.min(255, Math.round(26 * f));
          d[k + 3] = 255;
        } else {
          d[k] = 8; d[k + 1] = 6; d[k + 2] = 6; d[k + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  // 눈 그림 두 장(필요할 때 한 번만 만든다): clean = 하이라이트 없음(각막 셰이더가 켜진 등급 — 각막에 비친 진짜 빛만 남긴다) · 아니면 예전 그림 그대로
  const eyeTexCache = {};
  function getPhotorealEyeTexture(clean = false) {
    const slot = clean ? 'clean' : 'lit'; if (eyeTexCache[slot]) return eyeTexCache[slot];
    let cv;
    if (!clean && eyeTexCache.clean) { cv = document.createElement('canvas'); cv.width = cv.height = eyeTexCache.clean.image.width; cv.getContext('2d').drawImage(eyeTexCache.clean.image, 0, 0); }   // 플레이 중에 내려갈 때: 화소를 다시 셈하지 않고 베낀다
    else cv = drawEyeCanvas();
    if (!clean) {   // 은은하고 자연스러운 각막 하이라이트 (Catchlight)
      const ctx = cv.getContext('2d'), N = cv.width, cx = N * 0.5, cy = N * 0.50, irisR = N * 0.30, pupilR = N * 0.11;
      ctx.fillStyle = 'rgba(255,252,245,0.82)';
      ctx.beginPath(); ctx.arc(cx - irisR * 0.24, cy - irisR * 0.18, pupilR * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,252,245,0.45)';
      ctx.beginPath(); ctx.arc(cx + irisR * 0.22, cy + irisR * 0.20, pupilR * 0.18, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.flipY = false;
    tex.anisotropy = 16;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    eyeTexCache[slot] = tex;
    return tex;
  }
  function sculptGuardRealisticHead(model) {
    try {
      ['Guard_Cap_1', 'Guard_Cap_2', 'Guard_CapBrim', 'Guard_CapBadge', 'Guard_CapButton'].forEach(nm => {
        const m = model.getObjectByName(nm);
        if (m && m.geometry && !m.geometry.userData?.capLowered) {
          m.geometry.userData.capLowered = true;
          m.geometry.translate(0, -0.023, 0.008);
        }
      });
      const hair = model.getObjectByName('Guard_Hair');
      if (hair && hair.geometry && !hair.geometry.userData?.hairFitted) {
        hair.geometry.userData.hairFitted = true;
        hair.geometry.translate(0, -0.014, 0.006);
      }
    } catch (e) {}
  }

  // ── 3. 몸 움직임: 서기 · 걷기 · 뛰기 · 자세 · 손은 npcMotion.js 가 뼈를 직접 세운다. 여기서는 나머지 클립(자기 · 깨어남 · 일어서기)만 재생한다 ──
  const motion = THREE.Matrix4 ? createMotion({ THREE }) : null;   // 시험용 빈 THREE 에서는 만들지 않는다
  // ── 2차 움직임: 머리카락 · 리본 끈 끝이 몸의 가속에 늦게 따라오는 스프링 (뼈가 없으니 정점 셰이더에서 바인드 공간으로 흔든다 → 그 뒤 스키닝)
  function addSecondaryWobble(model) {
    const sw = { u: { uSwayT: { value: 0 }, uSway: { value: new THREE.Vector3() } }, x: 0, z: 0, vx: 0, vz: 0, lvx: 0, lvz: 0, init: false };
    const done = new Set();
    model.traverse(o => {
      if (!o.isSkinnedMesh || !/Mina_Hair|Mina_RibbonTail/.test(o.name) || done.has(o.material)) return;
      const mat = o.material; done.add(mat);
      const g = o.geometry; g.computeBoundingBox(); const bb = g.boundingBox;
      const ribbon = /Ribbon/.test(o.name), top = ribbon ? bb.max.y : bb.max.y - (bb.max.y - bb.min.y) * .25, len = Math.max(.02, top - bb.min.y);
      const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey && mat.customProgramCacheKey.bind(mat);
      // 성능 3차: 메시마다 다른 길이 · 세기(top · len · 리본 여부)는 uniform — 예전엔 값을 셰이더 글자로 넣어 메시마다 프로그램이 따로 생겼다
      const uSwayP = { value: new THREE.Vector4(top, len, ribbon ? .0035 : .0022, ribbon ? 1.6 : 1) };
      mat.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(mat, sh, r);
        sh.uniforms.uSwayT = sw.u.uSwayT; sh.uniforms.uSway = sw.u.uSway; sh.uniforms.uSwayP = uSwayP;
        sh.vertexShader = 'uniform float uSwayT;\nuniform vec3 uSway;\nuniform vec4 uSwayP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          { float w = clamp((uSwayP.x - position.y) / uSwayP.y, 0.0, 1.0); w *= w;
            transformed.xz += (uSway.xz + vec2(sin(uSwayT * 1.7 + position.y * 23.0), cos(uSwayT * 1.3 + position.x * 17.0)) * uSwayP.z) * w * uSwayP.w;
            transformed.y += abs(uSway.x + uSway.z) * w * -0.25; }`);
      };
      mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + 'sway2';
      mat.needsUpdate = true;
    });
    return done.size ? sw : null;
  }
  async function load(id, holder, options = {}) {
    if (!holder || !holder.isObject3D) throw new TypeError(id + ': 유효한 Three.js 그룹이 필요합니다');
    if (pending.has(holder)) return pending.get(holder);

    const url = (options.url || ('assets/characters/' + id + '.glb')) + '?v=565';
    const targetHeight = Number(options.height) || (id === 'mina' ? .95 : 1.75);
    const yaw = ((Number(options.yawDegrees) || 0) * Math.PI) / 180;
    const originalChildren = [...holder.children];

    const task = loader.loadAsync(url).then(async gltf => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const height = box.max.y - box.min.y;
      if (!Number.isFinite(height) || height <= .01) {
        throw new Error('GLB 모델에 유효한 메시와 높이가 없습니다');
      }

      if (!options.native) model.scale.multiplyScalar(targetHeight / height);
      model.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(model);
      model.position.x -= (b.min.x + b.max.x) / 2;
      model.position.y -= b.min.y;
      model.position.z -= (b.min.z + b.max.z) / 2;

      const pivot = new THREE.Group();
      pivot.name = id + '_VISUAL';
      pivot.rotation.y = yaw;
      pivot.position.y = Number(options.yOffset) || 0;
      if (Array.isArray(options.offset)) {
        pivot.position.x += options.offset[0] || 0;
        pivot.position.y += options.offset[1] || 0;
        pivot.position.z += options.offset[2] || 0;
      }
      pivot.add(model);

      enhanceCharacterMaterials(model, id);
      if (id === 'guard') sculptGuardRealisticHead(model);

      const clips = gltf.animations || [];
      if (clips.length) {
        const mixer = new THREE.AnimationMixer(model);
        const wanted = (options.clipNames ||
          (id === 'mina' ? ['sitting', 'sit', 'idle'] : ['idle', 'breathe', 'stand']))
          .map(s => s.toLowerCase());
        let clip = null;
        for (const w of wanted) {
          clip = clips.find(c => c.name.toLowerCase() === w) || clips.find(c => c.name.toLowerCase().includes(w));
          if (clip) break;
        }
        clip = clip || clips[0];
        const action = mixer.clipAction(clip);
        action.setLoop(THREE.LoopRepeat);
        action.play();
        mixers.set(holder, mixer);
        holder.userData.npcClips = clips;
        holder.userData.npcAction = action;
      }

      const entry = { id, model, body: null, sway: null };
      holder.add(pivot); try { entry.body = motion?.create(id, holder, pivot, model) || null; } catch (e) { console.warn('[npc] motion', id, e && e.message); } holder.remove(pivot);   // 뼈 길이를 재고 손에 드는 물건을 붙인다 (prepare 앞: 셰이더를 같이 데운다)
      if (id === 'mina' || id === 'seoyeon') entry.sway = addSecondaryWobble(model);
      { const ln = model.getObjectByName('Guard_FlashlightLens'); if (ln && ln.material && !Array.isArray(ln.material)) { ln.material = ln.material.clone(); entry.ownLens = ln; ln.userData.lit = ln.material.emissiveIntensity; } }   // 지훈은 모델에 손전등이 들어 있다 → 끄면 유리도 꺼지게
      rigs.set(holder, entry);

      if (prepare) { try { await prepare(pivot); } catch (e) {} }
      originalChildren.forEach(child => { if (child.name !== 'GUARD_TORCH_FX') child.visible = false; });
      holder.add(pivot);
      holder.userData.characterModel = pivot;

      const bl = [], tk = [];
      model.traverse(o => {
        if (o.morphTargetDictionary && o.morphTargetDictionary.Talk != null) tk.push([o, o.morphTargetDictionary.Talk]);
        if (o.morphTargetDictionary && o.morphTargetDictionary.Blink != null) {
          bl.push([o, o.morphTargetDictionary.Blink]);
        }
      });
      if (bl.length) blinkers.push({ holder, meshes: bl, t: 1 + Math.random() * 2.5 });
      if (tk.length) talkers.set(holder, { meshes: tk, on: false, t: 0, v: 0 });
      if (options.onLoad) { try { options.onLoad(pivot); } catch (e) { console.warn('[NPC] onLoad', e); } }
      return { ok: true, id, url, clips: clips.length };
    }).catch(err => {
      originalChildren.forEach(child => { child.visible = true; }); console.warn('[npc] load failed', id, err && err.message);
      return { ok: false, id, url, error: String(err.message) };
    });
    pending.set(holder, task);
    return task;
  }

  function ensurePanel() {
    if (panel) return panel;
    const css = document.createElement('style');
    css.textContent = '#npc-portrait-panel{position:fixed;z-index:100;left:24px;top:20px;width:176px;background:rgba(10,13,18,.94);color:#f0e9e1;border:1px solid #7d8291;box-shadow:0 10px 30px #000a;padding:7px;border-radius:5px;font:13px/1.5 system-ui,sans-serif;pointer-events:none;opacity:0;transform:translateX(-12px);transition:opacity .25s,transform .25s}#npc-portrait-panel.open{opacity:1;transform:translateX(0)}#npc-portrait-panel img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:center 20%;border-radius:2px}#npc-portrait-panel .npc-name{padding:7px 3px 1px;letter-spacing:.09em}@media(max-width:700px){#npc-portrait-panel{left:8px;top:8px;width:116px}}#objP{transition:opacity .25s} body.npc-portrait #objP{opacity:0}';
    document.head.appendChild(css);
    panel = document.createElement('aside');
    panel.id = 'npc-portrait-panel';
    panel.setAttribute('aria-label', 'NPC 캐릭터 초상화');
    panel.innerHTML = '<img alt="NPC 초상화"><div class="npc-name"></div>';
    document.body.appendChild(panel);
    return panel;
  }

  function portrait(id, label, durationMs = 4200) {
    if (!portraitSrc[id]) return;
    const p = ensurePanel();
    const img = p.querySelector('img');
    img.src = portraitSrc[id];
    img.alt = label + ' 초상화';
    img.onerror = () => { p.classList.remove('open'); document.body.classList.remove('npc-portrait'); };
    p.querySelector('.npc-name').textContent = label;
    window.clearTimeout(timeout);
    p.classList.add('open'); document.body.classList.add('npc-portrait');
    timeout = window.setTimeout(() => { p.classList.remove('open'); document.body.classList.remove('npc-portrait'); }, Math.max(800, durationMs));
  }

  const blinkers = [], talkers = new Map();   // talkers: 말할 때 움직이는 입 (Talk 모프)
  // 머리카락/리본 스프링 (프레임당 할당 없음)
  function secondary(holder, entry, dt, tNow) {
    const sw = entry.sway;
    if (sw) {
      const yaw = (holder.rotation.y || 0) + (holder.userData.characterModel ? holder.userData.characterModel.rotation.y : 0);
      const p = holder.position;
      if (!sw.init) { sw.px = p.x; sw.pz = p.z; sw.init = true; }
      const vx = (p.x - sw.px) / dt, vz = (p.z - sw.pz) / dt; sw.px = p.x; sw.pz = p.z;
      // 세계 가속 → 캐릭터 로컬(바인드 공간: +z 앞)로 회전, 관성 반대 방향으로 스프링을 민다
      const ax = Math.max(-30, Math.min(30, (vx - sw.lvx) / dt)), az = Math.max(-30, Math.min(30, (vz - sw.lvz) / dt)); sw.lvx = vx; sw.lvz = vz;
      const c = Math.cos(yaw), s = Math.sin(yaw), lx = ax * c - az * s, lz = ax * s + az * c;
      const spd = Math.hypot(vx, vz), bob = Math.sin(tNow * 9) * Math.min(1, spd / 3) * .006;
      sw.vx += (-60 * sw.x - 7 * sw.vx - lx * .02) * dt; sw.vz += (-60 * sw.z - 7 * sw.vz - lz * .02 - spd * .35) * dt;
      sw.x = Math.max(-.05, Math.min(.05, sw.x + sw.vx * dt)); sw.z = Math.max(-.05, Math.min(.05, sw.z + sw.vz * dt));
      sw.u.uSway.value.set(sw.x + bob, 0, sw.z); sw.u.uSwayT.value = tNow;
    }
    if (entry.ownLens && holder.userData.lampOn != null) entry.ownLens.material.emissiveIntensity = holder.userData.lampOn ? entry.ownLens.userData.lit : .02;
  }
  // eye(카메라 자리)를 주면 먼 사람은 드물게 움직인다: 12m 밖 2프레임에 한 번 · 25m 밖 4프레임에 한 번
  function update(dt, eye = null) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const stepDt = Math.min(.067, dt);
    const tNow = performance.now() / 1000;
    mixers.forEach((m, holder) => {
      if (!holder.visible && !holder.userData.mirrorLive) return;   // mirrorLive: 1인칭이라 화면에는 없지만 승강기 거울에 비치는 주인공
      const entry = rigs.get(holder), body = entry && entry.body, U = holder.userData, name = U.npcAction ? U.npcAction.getClip().name : '';
      if (!body || U.seated) m.update(stepDt);
      else { const p = holder.position, d = eye ? Math.hypot(p.x - eye.x, p.z - eye.z) : 0;
        if (motion.before(body, name)) { m.update(stepDt); motion.after(body); }
        motion.update(body, stepDt, U.curClipName || name, d > 25 ? 4 : d > 12 ? 2 : 1); }
      if (entry) secondary(holder, entry, stepDt, tNow);
    });
    for (const b of blinkers) {
      if (b.holder.userData.noBlink) continue;
      b.t -= stepDt;
      if (b.t < -.23) b.t = Math.random() < .12 ? .09 : 2.2 + Math.random() * 3.2;   // 가끔 두 번 연달아
      const q = -b.t, v = Math.max(.16, b.t >= 0 ? 0 : q < .07 ? q / .07 : 1 - (q - .07) / .16);   // 감기는 빠르고(.07초) 뜨기는 느리다(.16초) ·   // 눈꺼풀 쉼 위치를 살짝 내려 부릅뜬 인상 완화
      b.meshes.forEach(([o, i]) => { o.morphTargetInfluences[i] = v; });
    }
    talkers.forEach((k, holder) => {   // 말할 때 입: 음절 떨림 × 낱말 사이 쉼. 말이 끝나면 닫힌다
      if (!k.on && k.v === 0) return; k.t += stepDt; const t = k.t, gap = Math.sin(t * 2.1) + .5 * Math.sin(t * 5.3 + 1) > -.75 ? 1 : 0, want = k.on && holder.visible ? .55 * Math.abs(Math.sin(t * 9.3)) * (.65 + .35 * Math.sin(t * 3.7)) * gap : 0;
      k.v += (want - k.v) * Math.min(1, stepDt * 22); if (!k.on && k.v < .004) k.v = 0; for (const [o, i] of k.meshes) o.morphTargetInfluences[i] = k.v;
    });
  }

  function setTalking(holder, on) { const k = talkers.get(holder); if (!k || k.on === !!on) return false; k.on = !!on; if (on) k.t = Math.random() * 3; return true; }
  function setExpression(holder, name, v = 1) {
    const m = holder && holder.userData.characterModel; if (!m) return false; let hit = false;
    m.traverse(o => { if (o.morphTargetDictionary && o.morphTargetDictionary[name] != null) { o.morphTargetInfluences[o.morphTargetDictionary[name]] = v; hit = true; } });
    return hit;
  }

  function play(holder, name, { once = false, fade = .32, speed = 1 } = {}) {
    const mixer = mixers.get(holder), clips = holder && holder.userData.npcClips;
    if (!mixer || !clips) return Promise.resolve(false);
    const entry = rigs.get(holder);
    const clip = clips.find(c => c.name.toLowerCase() === String(name).toLowerCase())
      || clips.find(c => c.name.toLowerCase().includes(String(name).toLowerCase()));
    if (!clip) return Promise.resolve(false);
    const prev = holder.userData.npcAction, act = mixer.clipAction(clip);
    if (prev === act && act.isRunning() && !once) {
      act.timeScale = speed;
      return Promise.resolve(true);
    }
    act.reset();
    act.timeScale = speed;
    act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    act.clampWhenFinished = once;
    act.play();
    if (prev && prev !== act) prev.crossFadeTo(act, fade, false);
    holder.userData.npcAction = act;
    if (entry && entry.id !== 'guard') holder.userData.curClipName = clip.name;   // 경비원은 게임이 직접 기록한다
    if (!once) return Promise.resolve(true);
    return new Promise(res => {
      const h = e => { if (e.action === act) { mixer.removeEventListener('finished', h); res(true); } };
      mixer.addEventListener('finished', h);
    });
  }
  const has = holder => !!(holder && holder.userData.characterModel);
  return { load, portrait, update, setExpression, setTalking, play, has, enhanceCharacterMaterials, setQuality, warmAs, motion, bodyOf: h => rigs.get(h)?.body || null, _rigs: rigs };
}