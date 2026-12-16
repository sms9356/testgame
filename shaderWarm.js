// 셰이더 준비 (성능 3차)
//   예전: 메뉴 · 시작 뒤 6 · 15 · 30 · 50초에 씬 전체를 '화면 직접(null)'과 '후처리 렌더 타깃' 두 대상으로 compileAsync →
//         셰이더 프로그램 600여 개(같은 재질이 대상마다 따로 · 늦은 배칭 전 원본 재질까지) · 플레이 중 컴파일.
//   이제: 로딩 화면에서(배칭 · 재질 보강이 다 끝난 뒤) 실제로 그리는 대상 하나로만, 작은 묶음씩 나눠 compileAsync 하고 묶음마다 한 프레임 양보.
//         같은 재질 · 같은 물체 종류(인스턴싱 · 스키닝 · 정점 속성 구성)는 한 번만 넘긴다(키 계산도 줄인다).
export const isRenderable = o => !!(o && (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material);

// 셰이더 키에 영향을 주는 '물체 쪽' 성질: 인스턴싱 · 인스턴스 색 · 스키닝 · 배치 · 모프 · 정점 속성(색 성분 수 · 탄젠트 · uv1~3)
export function objSig(o) {
  const g = o.geometry, a = g && g.attributes ? g.attributes : {};
  let s = (o.isInstancedMesh ? 'I' : '') + (o.instanceColor ? 'C' : '') + (o.isSkinnedMesh ? 'S' : '') + (o.isBatchedMesh ? 'B' : '') + (o.isPoints ? 'P' : o.isLine ? 'L' : o.isSprite ? 'R' : 'M');
  if (a.color) s += 'c' + a.color.itemSize; if (a.tangent) s += 't'; if (a.uv1) s += 'u1'; if (a.uv2) s += 'u2'; if (a.uv3) s += 'u3';
  const ma = g && g.morphAttributes; if (ma) for (const k in ma) if (ma[k] && ma[k].length) s += 'm' + k[0] + ma[k].length;
  return s;
}
const matIds = m => Array.isArray(m) ? m.map(x => x && x.id).join(',') : String(m.id);

// 컴파일할 물체 목록: skip(o) 이 참이면 그 물체와 아래를 건너뛴다. 재질 × 물체 서명이 같으면 하나만.
export function collectWarm(root, { skip = null } = {}) {
  const out = [], seen = new Set();
  const visit = o => {
    if (skip && skip(o)) return;
    if (isRenderable(o)) { const k = matIds(o.material) + '|' + objSig(o); if (!seen.has(k)) { seen.add(k); out.push(o); } }
    const ch = o.children; for (let i = 0; i < ch.length; i++) visit(ch[i]);
  };
  visit(root); return out;
}

// 작은 묶음씩 compileAsync (병렬 컴파일 확장이 없으면 동기 compile — 그래도 묶음 사이에 양보한다)
export async function warmBatches({ renderer, scene, camera, target = null, objects, batch = 48, nextFrame = () => new Promise(r => setTimeout(r, 0)),
  onProgress = () => {}, prepare = () => null, restore = () => {}, timeoutMs = 60000, now = () => performance.now() } = {}) {
  const t0 = now(), p0 = renderer.info && renderer.info.programs ? renderer.info.programs.length : 0;
  const par = !!(renderer.compileAsync && renderer.extensions && renderer.extensions.has && renderer.extensions.has('KHR_parallel_shader_compile'));
  let done = 0, timedOut = false, batches = 0;
  for (let i = 0; i < objects.length; i += batch) {
    const slice = objects.slice(i, i + batch).filter(o => o.parent || o === scene);
    const proxy = { traverse: f => { for (const o of slice) f(o); }, traverseVisible: () => {} };
    const prev = renderer.getRenderTarget(), st = prepare(); let p = null;
    try { renderer.setRenderTarget(target); if (par) p = renderer.compileAsync(proxy, camera, scene); else renderer.compile(proxy, camera, scene); }
    catch (e) { /* 실패한 재질은 실제 그리기에서 다시 보고된다 */ }
    finally { renderer.setRenderTarget(prev); restore(st); }
    if (p) { const left = timeoutMs - (now() - t0); if (left <= 0) timedOut = true; else await Promise.race([p.catch(() => {}), new Promise(r => setTimeout(() => { timedOut = true; r(); }, left))]); }
    done += slice.length; batches++; onProgress(Math.min(1, (i + batch) / objects.length));
    if (timedOut) break;
    await nextFrame();
  }
  return { objs: objects.length, done, batches, ms: Math.round(now() - t0), progs: (renderer.info && renderer.info.programs ? renderer.info.programs.length : 0) - p0, timedOut, parallel: par };
}

// 셰이더 프로그램 분석 (측정용): 총수 · 지금 씬 재질이 쓰는 것 · 셰이더 종류별
export function programReport(renderer, scene) {
  const progs = (renderer.info && renderer.info.programs) || [], used = new Set(), mats = new Set();
  if (scene && renderer.properties) scene.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { if (!m || mats.has(m)) continue; mats.add(m); const p = renderer.properties.get(m); if (p && p.currentProgram) used.add(p.currentProgram); if (p && p.programs) for (const q of p.programs.values()) used.add(q); } });
  // 셰이더 종류(키 첫 칸: physical · basic · lambert · 셰이더 재질 번호) + 사용자 키(onBeforeCompile 패치 이름, 기본값은 생략)
  const by = {}; for (const p of progs) { const k = String(p.cacheKey || ''), parts = k.split(','), last = parts[parts.length - 1] || ''; const n = parts[0] + (last && !/^\(?\s*function|=>|^\(\)/.test(last) && last.length < 40 ? '|' + last : ''); by[n] = (by[n] || 0) + 1; }
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 20);
  return { total: progs.length, usedByScene: progs.filter(p => used.has(p)).length, materials: mats.size, byShader: Object.fromEntries(top) };
}

// 결과가 같은 셰이더 기능 끄기 (변형 수 줄이기): 맵 · 알파맵 · 정점 알파 없이 불투명(opacity 1)인 재질의 alphaTest(0~1) 는 아무것도 버리지 않는다 → 0
export function normalizeMaterials(root) {
  let n = 0; const seen = new Set();
  root.traverse(o => { if (!o.material || o.isSprite || o.isPoints) return; const vA = !!(o.geometry && o.geometry.attributes && o.geometry.attributes.color && o.geometry.attributes.color.itemSize === 4);
    for (const m of [].concat(o.material)) { if (!m || seen.has(m)) continue; seen.add(m);
      if (!(m.alphaTest > 0 && m.alphaTest < 1) || m.map || m.alphaMap || m.transparent || m.opacity < 1 || vA || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || m.isShaderMaterial) continue;
      m.alphaTest = 0; m.needsUpdate = true; n++; } });
  return n;
}

// 성능 5차: 셰이더 변형 줄이기 — 맵이 없는 기본 재질에 1×1 흰 텍스처를 채워 '맵 있음/없음' 변형을 하나로 (흰색을 곱하므로 결과는 같다)
//   표준/물리: map · roughnessMap(g) · metalnessMap(b) / 기본 · 램버트 · 퐁: map. 노멀맵은 채우지 않는다(접선 계산이 달라질 수 있다).
//   셰이더 패치(onBeforeCompile) · 셰이더 재질 · 투명 · alphaMap · 점 · 선 · 스프라이트 · userData.noWhiteMap 은 건드리지 않는다.
let WHITE = null;
export function whiteTex(THREE) { if (!WHITE) { WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.name = 'white1'; WHITE.userData.whiteMap = true; WHITE.needsUpdate = true; } return WHITE; }
const FILL = { MeshStandardMaterial: ['map', 'roughnessMap', 'metalnessMap'], MeshPhysicalMaterial: ['map', 'roughnessMap', 'metalnessMap'], MeshBasicMaterial: ['map'], MeshLambertMaterial: ['map'], MeshPhongMaterial: ['map'] };
export function fillWhiteMaps(root, THREE) {
  // 쓰는 메시 중 하나라도 uv 가 없으면 그 재질은 건너뛴다 (WebGPU 는 uv 없는 지오메트리에 맵을 붙이면 파이프라인이 깨진다 · WebGL 도 굳이 채울 이유가 없다)
  let n = 0; const mats = new Map(), w = whiteTex(THREE);
  root.traverse(o => { if (!o.isMesh || !o.material) return; const uv = !!(o.geometry && o.geometry.attributes && o.geometry.attributes.uv);
    for (const m of [].concat(o.material)) if (m) mats.set(m, (mats.get(m) ?? true) && uv); });
  for (const [m, uv] of mats) {
    const keys = FILL[m.type]; if (!uv || !keys || m.isShaderMaterial || m.transparent || m.alphaMap || (m.userData && m.userData.noWhiteMap)) continue;
    if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) continue;
    let ch = false; for (const k of keys) if (m[k] === null) { m[k] = w; ch = true; }
    if (ch) { m.needsUpdate = true; n++; } }
  return n;
}

// 측정용: 셰이더 종류별 프로그램 키에서 칸마다 값이 몇 가지인지 (어느 설정이 변형을 늘리는지 찾기)
export function variantSpread(renderer, kind = 'physical') {
  const ks = ((renderer.info && renderer.info.programs) || []).map(p => String(p.cacheKey || '').split(',')).filter(a => a[0] === kind);
  const spread = {}; if (!ks.length) return { n: 0, spread };
  const L = Math.max(...ks.map(a => a.length));
  for (let i = 1; i < L; i++) { const s = new Set(ks.map(a => a[i])); if (s.size > 1) spread[i] = { n: s.size, vals: [...s].slice(0, 6).map(v => String(v).slice(0, 40)) }; }
  return { n: ks.length, spread };
}
