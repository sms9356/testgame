// 텍스처 VRAM 예산 (성능 3차)
//   측정(성능 2차): 씬 재질이 쥔 텍스처 원본 1,871장 · 528M 화소 → 밉맵 포함 추정 2.7GB (4GB 카드 '높음'에서 넘침).
//   1) 같은 그림 합치기: 내용이 같은 원본(같은 파일을 두 번 받은 이미지 · 같은 내용의 캔버스)을 한 원본으로 (16×16 미리보기 해시 → 전체 화소 비교로 확정)
//   2) 예산 맞추기 (v562 다시 짬): 그림이 실제로 펼쳐진 크기(UV 한 칸이 몇 m 인지)를 재서, 모든 표면이 같은 촘촘함(화소/m)을 갖도록 나눈다.
//      예전엔 큰 그림부터 무조건 반씩 줄여, 건물이 늘자 10cm 소품과 10m 벽이 똑같이 256 화소가 되고 마지막 차례인 문패까지 256 으로 눌려 글씨가 깨졌다.
//      · 요철 · 거칠기 그림은 색 그림의 절반이면 된다 · 인물(hero)은 4배, 글씨가 있는 그림(textMark.js · userData.text)은 2배 촘촘하게 + 글씨 높이 12 화소 밑으로는 줄이지 않는다.
//      이미지(HTMLImageElement · ImageBitmap)는 textureBudget 의 한도(limit)로 — 원본은 그대로 남아 품질을 올리면 되돌아온다.
//      정적 캔버스(만든 뒤 다시 그리지 않은 것)는 작은 캔버스로 바꾸고, 나중에 다시 그리면(needsUpdate) 원래 캔버스로 되돌린다.
//   3) 안 쓰는 텍스처 정리: 예전에 씬에 있었지만 지금은 어떤 재질도 쥐지 않는, 이미 GPU 에 올라간 텍스처는 dispose.
import { readPx } from './textMark.js?v=572';
export const MIP = 4 / 3;
export const texBytes = (w, h, mip = true) => w * h * 4 * (mip ? MIP : 1);
const isImg = d => (typeof HTMLImageElement !== 'undefined' && d instanceof HTMLImageElement) || (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap);
const isCanvas = d => (typeof HTMLCanvasElement !== 'undefined' && d instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && d instanceof OffscreenCanvas);
export function kindOf(tex) {
  if (!tex || !tex.isTexture) return 'none';
  if (tex.isRenderTargetTexture || tex.isDepthTexture) return 'rt';
  if (tex.isVideoTexture) return 'video'; if (tex.isCompressedTexture) return 'compressed'; if (tex.isCubeTexture) return 'cube';
  if (tex.isDataTexture || tex.isData3DTexture || tex.isDataArrayTexture) return 'data';
  const d = tex.source && tex.source.data; if (!d) return 'empty';
  if (isCanvas(d)) return 'canvas'; if (isImg(d)) return 'image';
  return d.width && d.height ? 'other' : 'empty';
}

// UV 한 칸이 몇 m 인가 (삼각형을 띄엄띄엄 골라 넓이 비율로) · 배율이 고르면 지오메트리마다 한 번만 잰다
const _mpu = new WeakMap();
export function metersPerUV(geo, sx = 1, sy = 1, sz = 1, max = 40) {
  const p = geo && geo.attributes && geo.attributes.position, u = geo && geo.attributes && geo.attributes.uv; if (!p || !u || !p.count || !(u.count >= p.count)) return 0;
  const I = geo.index, n = Math.floor((I ? I.count : p.count) / 3), st = Math.max(1, Math.floor(n / max)); let A = 0, B = 0;
  for (let t = 0; t < n; t += st) { const a = I ? I.getX(t * 3) : t * 3, b = I ? I.getX(t * 3 + 1) : t * 3 + 1, c = I ? I.getX(t * 3 + 2) : t * 3 + 2;
    const ax = (p.getX(b) - p.getX(a)) * sx, ay = (p.getY(b) - p.getY(a)) * sy, az = (p.getZ(b) - p.getZ(a)) * sz, bx = (p.getX(c) - p.getX(a)) * sx, by = (p.getY(c) - p.getY(a)) * sy, bz = (p.getZ(c) - p.getZ(a)) * sz;
    const s = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx), q = Math.abs((u.getX(b) - u.getX(a)) * (u.getY(c) - u.getY(a)) - (u.getX(c) - u.getX(a)) * (u.getY(b) - u.getY(a)));
    if (s > 0 && q > 0) { A += s; B += q; } }
  return B > 1e-9 ? Math.sqrt(A / B) : 0;
}
function spreadOf(o) {   // 이 물체에서 UV 한 칸의 길이 (m) — 모르면 0
  const g = o.geometry, e = o.matrixWorld && o.matrixWorld.elements; if (!g || !e || o.isSprite) return 0;
  let sx = Math.hypot(e[0], e[1], e[2]) || 1, sy = Math.hypot(e[4], e[5], e[6]) || 1, sz = Math.hypot(e[8], e[9], e[10]) || 1;
  if (o.isInstancedMesh && o.instanceMatrix && o.count > 0) { const m = o.instanceMatrix.array; sx *= Math.hypot(m[0], m[1], m[2]); sy *= Math.hypot(m[4], m[5], m[6]); sz *= Math.hypot(m[8], m[9], m[10]); }
  const hi = Math.max(sx, sy, sz), lo = Math.min(sx, sy, sz); if (!(hi > 0)) return 0;
  if (hi / Math.max(lo, 1e-6) < 1.03) { let k = _mpu.get(g); if (k === undefined) { k = metersPerUV(g); _mpu.set(g, k); } return k * hi; }
  return metersPerUV(g, sx, sy, sz);
}
// 원래 캔버스는 약하게만 쥔다 (v565): 다시 그릴 곳(만든 쪽)이 캔버스를 쥐고 있으면 살아 있고, 아무도 쥐지 않으면 브라우저가 메모리를 돌려받는다.
//   예전엔 줄인 뒤에도 원본을 모두 쥐고 있어서 큰 그림과 작은 그림이 함께 메모리에 남았다. 놓아준 그림은 품질을 올려도 다시 켤 때까지 작은 그림을 쓴다
const weak = d => (typeof WeakRef !== 'undefined' ? new WeakRef(d) : { deref: () => d }), alive = w => (w && w.deref ? w.deref() : w) || null;
// 줄여 놓은 캔버스라면 원래 크기 (품질을 올리면 여기까지 되돌릴 수 있다)
const canvasOrig = src => { const U = src.userData; return U && U.vramSmall && U.vramSmall === src.data ? alive(U.vramOrig) || src.data : src.data; };
export const canvasDim = r => { const d = r.kind === 'canvas' ? canvasOrig(r.source) : null; return d ? Math.max(d.width, d.height) : Math.max(r.w, r.h); };

// 씬이 쥔 텍스처 → 원본(Source)별 묶음
export function auditTextures(roots, { uploaded = () => false, hero = () => false, text = t => !!(t.userData && t.userData.text), extra = [] } = {}) {
  const by = new Map(), seenM = new Set(), AUX = /^(normal|roughness|metalness|bump|ao)Map$/;
  const addTex = (t, o, k = '') => {
    if (!t || !t.isTexture || !t.source) return; let r = by.get(t.source);
    if (!r) { const d = t.source.data || {}; r = { source: t.source, tex: new Set(), kind: kindOf(t), w: d.width || d.videoWidth || 0, h: d.height || d.videoHeight || 0, mip: false, hero: false, users: 0, up: false, aux: true }; by.set(t.source, r); }
    if (!AUX.test(k)) r.aux = false;
    if (!r.tex.has(t)) { r.tex.add(t); if (t.generateMipmaps !== false && t.minFilter !== 1006 && t.minFilter !== 1003) r.mip = true; if (uploaded(t)) r.up = true; }
    r.users++; if (o && hero(o, t)) r.hero = true; if (t.userData && t.userData.hero) r.hero = true; if (text(t)) r.text = true;
    if (o) { const m = spreadOf(o) / (Math.sqrt(Math.abs((t.repeat ? t.repeat.x : 1) * (t.repeat ? t.repeat.y : 1))) || 1); if (m > (r.mpu || 0)) r.mpu = m; }   // 여러 곳에 쓰면 가장 넓게 펼친 자리를 따른다
  };
  const visitMat = (m, o) => { if (!m) return; for (const k in m) { const v = m[k]; if (v && v.isTexture) addTex(v, o, k); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) addTex(v, o); } seenM.add(m); };
  for (const root of [].concat(roots)) if (root) root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) visitMat(m, o); });
  for (const t of extra) addTex(t, null);
  const list = [...by.values()];
  for (const r of list) { r.bytes = texBytes(r.w, r.h, r.mip); if (r.kind === 'canvas') r.txt = readPx(canvasOrig(r.source)); }
  return { list, materials: seenM.size };
}
export function summarize(list) {
  const MiB = 1048576, byKind = {}; let total = 0, up = 0, px = 0;
  for (const r of list) { if (r.kind === 'rt') continue; total += r.bytes; px += r.w * r.h; if (r.up) up += r.bytes; const k = (byKind[r.kind] ||= { n: 0, MiB: 0 }); k.n++; k.MiB += r.bytes / MiB; }
  for (const k in byKind) byKind[k].MiB = Math.round(byKind[k].MiB);
  const sizes = {}; for (const r of list) { if (r.kind === 'rt') continue; const m = Math.max(r.w, r.h), b = m > 2048 ? '>2K' : m > 1024 ? '2K' : m > 512 ? '1K' : m > 256 ? '512' : '≤256'; sizes[b] = (sizes[b] || 0) + 1; }
  return { sources: list.filter(r => r.kind !== 'rt').length, mpx: +(px / 1e6).toFixed(1), estMiB: Math.round(total / MiB), uploadedMiB: Math.round(up / MiB), byKind, sizes };
}

// 예산 계획: 각 원본의 최대 변 길이(dim). 촘촘함 D(화소/m)를 하나 정하면 모든 그림의 크기가 정해지고, 예산에 들어가는 가장 큰 D 를 찾는다.
//   크기는 원본의 1/2^k 또는 그 3/4 (고운 축소). 남은 예산은 요구보다 가장 모자란 그림부터 한 단계씩 돌려준다.
export function planBudget(list, { budgetBytes, cap = 1024, heroCap = 2048, textCap = 4096, minDim = 256, heroMin = 512, textMin = 1024, textPx = 12, resizable = r => true, origDim = r => Math.max(r.w, r.h) } = {}) {
  const plan = new Map(), items = []; let fixed = 0;
  const bytesAt = (r, dim) => { const m = Math.max(r.w, r.h) || 1, k = dim / m; return texBytes(r.w * k, r.h * k, r.mip); };   // 현재 데이터의 가로세로 비율로 (이미지는 원본 크기까지 다시 올릴 수 있다)
  for (const r of list) {
    if (r.kind === 'rt') continue;
    if (!resizable(r)) { fixed += r.bytes; continue; }
    const od = origDim(r) || Math.max(r.w, r.h), text = !!(r.txt || r.text), top = Math.min(od, text ? textCap : r.hero ? heroCap : cap), m = r.mpu > 0 ? r.mpu : 0;
    const plain = m ? Math.min(minDim, Math.max(64, minDim * m)) : minDim;   // 작은 소품은 256 보다 더 줄여도 256 화소/m 는 남는다
    const floor = text ? (r.txt ? od * Math.min(1, textPx / r.txt) : textMin) : r.hero ? heroMin : r.aux ? Math.max(64, plain / 2) : plain;
    items.push({ r, top, floor: Math.min(top, floor), need: (m || 1) * (text ? 2 : r.hero ? 4 : r.aux ? .5 : 1), dim: top });
  }
  const dimAt = (it, D) => { const want = Math.max(it.floor, Math.min(it.top, D * it.need)); let d = it.top; while (d / 2 >= want) d /= 2; if (d * .75 >= want) d *= .75; return Math.max(1, Math.round(d)); };   // 단계: 1 · 3/4 · 1/2 · 3/8 …
  const total = D => { let s = fixed; for (const it of items) s += bytesAt(it.r, dimAt(it, D)); return s; };
  let D = 65536; if (total(D) > budgetBytes) { let lo = 0, hi = D; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (total(m) <= budgetBytes) lo = m; else hi = m; } D = lo; }
  let sum = fixed; for (const it of items) { it.dim = dimAt(it, D); sum += bytesAt(it.r, it.dim); }
  if (sum < budgetBytes) for (const it of items.filter(i => i.dim < i.top).sort((a, b) => a.dim / a.need - b.dim / b.need)) { const q = Math.log2(it.top / it.dim), nd = Math.min(it.top, Math.round(it.dim * (Math.abs(q - Math.round(q)) < .02 ? 1.5 : 4 / 3))), add = bytesAt(it.r, nd) - bytesAt(it.r, it.dim); if (sum + add <= budgetBytes) { sum += add; it.dim = nd; } }
  for (const it of items) plan.set(it.r.source, it.dim);
  return { plan, totalBytes: sum, fits: sum <= budgetBytes, density: Math.round(D) };
}

// 정적 캔버스 줄이기 + 다시 그리면 되돌리기
//   늘 원래 캔버스에서 다시 줄이므로 품질을 올리면 커지고, 두 번 줄여도 뭉개지지 않는다
export function shrinkCanvasSource(r, dim, makeCanvas = () => document.createElement('canvas')) {
  const src = r.source, cur = src.data; if (!isCanvas(cur)) return false;
  const U = src.userData || (src.userData = {}), orig = canvasOrig(src), m = Math.max(orig.width, orig.height), full = !(m > dim);
  if (full ? cur === orig : Math.max(cur.width, cur.height) === dim) return false;
  const unhook = () => { for (const u of U.vramHook || []) delete u.needsUpdate; U.vramHook = null; };
  const put = d => { for (const t of r.tex) t.dispose(); src.data = d; src.needsUpdate = true; r.w = d.width; r.h = d.height; r.bytes = texBytes(r.w, r.h, r.mip); };
  if (full) { unhook(); U.vramSmall = null; put(orig); return true; }
  const k = dim / m, c = makeCanvas(); c.width = Math.max(1, Math.round(orig.width * k)); c.height = Math.max(1, Math.round(orig.height * k));
  const g = c.getContext('2d'); if (!g) return false; g.imageSmoothingQuality = 'high'; g.drawImage(orig, 0, 0, c.width, c.height);
  const ref = weak(orig); put(c); U.vramOrig = ref; U.vramSmall = c; const hooked = U.vramHook || (U.vramHook = []);
  for (const t of r.tex) {
    if (Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) continue; hooked.push(t);
    Object.defineProperty(t, 'needsUpdate', { configurable: true, get() { return false; }, set(v) {
      if (v !== true) return; const small = U.vramSmall; unhook();   // 누군가 다시 그렸다 → 원래 캔버스로 (그린 내용이 그쪽에 있다)
      const back = alive(ref); if (small && back && src.data === small) { for (const u of r.tex) u.dispose(); U.vramSmall = null; src.data = back; src.needsUpdate = true; }   // 크기가 바뀌므로 GPU 저장소를 새로 (texStorage 는 크기 고정)
      t.needsUpdate = true; } });
  }
  return true;
}

// 내용이 같은 원본 합치기. thumb(r) → 키(같으면 후보), same(a, b) → 전체 비교
export function dedupeSources(list, { thumb, same, onMerge = () => {} } = {}) {
  const groups = new Map(); let merged = 0, savedBytes = 0;
  for (const r of list) {
    if (r.kind !== 'image' && r.kind !== 'canvas') continue; if (!(r.w >= 64 && r.h >= 64)) continue;
    if (r.kind === 'canvas' && r.source.version > 3) continue;   // 여러 번 다시 그린 캔버스는 제외 (한두 번은 이방성 필터 · 설정 변경)
    let k; try { k = thumb(r); } catch (e) { continue; } if (!k) continue;
    const g = groups.get(k); if (!g) { groups.set(k, [r]); continue; }
    let into = null; for (const c of g) { let eq = false; try { eq = same(c, r); } catch (e) { eq = false; } if (eq) { into = c; break; } }
    if (!into) { g.push(r); continue; }
    const moved = [...r.tex];
    for (const t of moved) { const Src = t.source.constructor, own = weak(t.source.data), data = t.source.userData; t.dispose(); t.source = into.source; t.needsUpdate = true; into.tex.add(t);
      // 캔버스: 나중에 자기 캔버스를 다시 그리면(needsUpdate) 자기 원본으로 되돌린다 — 처음엔 같던(빈 화면 등) 캔버스가 달라지는 경우
      if (r.kind === 'canvas' && !Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) Object.defineProperty(t, 'needsUpdate', { configurable: true, get() { return false; }, set(v) {
        if (v !== true) return; delete t.needsUpdate; const back = alive(own); if (!back) { t.needsUpdate = true; return; } into.tex.delete(t); t.dispose(); t.source = new Src(back); if (data) t.source.userData = data; t.needsUpdate = true; } }); }
    into.users += r.users; savedBytes += r.bytes; r.tex = new Set(); r.users = 0; r.merged = true; merged++; onMerge(r, into, moved);
  }
  return { merged, savedBytes };
}

// 브라우저용 미리보기 해시 · 전체 비교
export function canvasHasher(makeCanvas = () => document.createElement('canvas')) {
  const N = 32, S = 16, W = N * S, c = makeCanvas(); c.width = W; c.height = W; const g = c.getContext('2d'), stat = { thumbs: 0, reads: 0, same: 0 };
  const hash = (r, a, k) => { let h = 2166136261 >>> 0; for (let y = 0, o = ((k / N | 0) * W * S + (k % N) * S) * 4; y < S; y++, o += W * 4) for (let i = o; i < o + S * 4; i++) { h ^= a[i]; h = Math.imul(h, 16777619) >>> 0; } return r.w + 'x' + r.h + ':' + h.toString(36); };
  // 미리보기를 한 판에 모아 그리고 한 번에 읽는다: 그림 카드에서 읽어 오기가 한 번에 수 ms 라, 장마다 읽으면 2천 장에 18초가 걸렸다
  const prime = (list, put) => { for (let i = 0; i < list.length; i += N * N) { const L = list.slice(i, i + N * N), ok = []; g.clearRect(0, 0, W, W); L.forEach((r, k) => { try { g.drawImage(r.source.data, (k % N) * S, (k / N | 0) * S, S, S); ok[k] = true; } catch (e) { /* 아직 그릴 수 없는 그림 */ } });
    const a = g.getImageData(0, 0, W, W).data; stat.reads++; L.forEach((r, k) => { if (ok[k]) { stat.thumbs++; put(r, hash(r, a, k)); } }); } };
  const thumb = r => { let v; prime([r], (q, h) => { v = h; }); return v; };
  const full = d => { const f = makeCanvas(); f.width = d.width; f.height = d.height; const q = f.getContext('2d', { willReadFrequently: true }); q.drawImage(d, 0, 0); return q.getImageData(0, 0, d.width, d.height).data; };
  const same = (a, b) => { stat.same++; const x = full(a.source.data), y = full(b.source.data); if (x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
  return { thumb, same, prime, stat };
}

// 예전에 본 텍스처 중 지금 아무 재질도 쥐지 않고 GPU 에 올라가 있는 것 → dispose
export function disposeOrphans(seenBefore, liveSet, uploaded) {
  let n = 0; for (const t of seenBefore) { if (liveSet.has(t)) continue; if (uploaded(t)) { t.dispose(); n++; } } return n;
}
