// 텍스처 VRAM 예산 (성능 3차)
//   측정(성능 2차): 씬 재질이 쥔 텍스처 원본 1,871장 · 528M 화소 → 밉맵 포함 추정 2.7GB (4GB 카드 '높음'에서 넘침).
//   1) 같은 그림 합치기: 내용이 같은 원본(같은 파일을 두 번 받은 이미지 · 같은 내용의 캔버스)을 한 원본으로 (16×16 미리보기 해시 → 전체 화소 비교로 확정)
//   2) 예산 맞추기: 가장 큰 것부터 반씩 줄여 예산 안으로. 주인공 표면(hero: 인물 · userData.hero)은 마지막까지 2K 까지 남긴다.
//      같은 크기면 요철 · 거칠기 그림이 색 그림보다 먼저 줄어든다 (눈에 덜 띈다).
//      이미지(HTMLImageElement · ImageBitmap)는 textureBudget 의 한도(limit)로 — 원본은 그대로 남아 품질을 올리면 되돌아온다.
//      정적 캔버스(만든 뒤 다시 그리지 않은 것)는 작은 캔버스로 바꾸고, 나중에 다시 그리면(needsUpdate) 원래 캔버스로 되돌린다.
//   3) 안 쓰는 텍스처 정리: 예전에 씬에 있었지만 지금은 어떤 재질도 쥐지 않는, 이미 GPU 에 올라간 텍스처는 dispose.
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

// 씬이 쥔 텍스처 → 원본(Source)별 묶음
export function auditTextures(roots, { uploaded = () => false, hero = () => false, extra = [] } = {}) {
  const by = new Map(), seenM = new Set(), AUX = /^(normal|roughness|metalness|bump|ao)Map$/;
  const addTex = (t, o, k = '') => {
    if (!t || !t.isTexture || !t.source) return; let r = by.get(t.source);
    if (!r) { const d = t.source.data || {}; r = { source: t.source, tex: new Set(), kind: kindOf(t), w: d.width || d.videoWidth || 0, h: d.height || d.videoHeight || 0, mip: false, hero: false, users: 0, up: false, aux: true }; by.set(t.source, r); }
    if (!AUX.test(k)) r.aux = false;
    if (!r.tex.has(t)) { r.tex.add(t); if (t.generateMipmaps !== false && t.minFilter !== 1006 && t.minFilter !== 1003) r.mip = true; if (uploaded(t)) r.up = true; }
    r.users++; if (o && hero(o, t)) r.hero = true; if (t.userData && t.userData.hero) r.hero = true;
  };
  const visitMat = (m, o) => { if (!m) return; for (const k in m) { const v = m[k]; if (v && v.isTexture) addTex(v, o, k); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) addTex(v, o); } seenM.add(m); };
  for (const root of [].concat(roots)) if (root) root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) visitMat(m, o); });
  for (const t of extra) addTex(t, null);
  const list = [...by.values()];
  for (const r of list) r.bytes = texBytes(r.w, r.h, r.mip);
  return { list, materials: seenM.size };
}
export function summarize(list) {
  const MiB = 1048576, byKind = {}; let total = 0, up = 0, px = 0;
  for (const r of list) { if (r.kind === 'rt') continue; total += r.bytes; px += r.w * r.h; if (r.up) up += r.bytes; const k = (byKind[r.kind] ||= { n: 0, MiB: 0 }); k.n++; k.MiB += r.bytes / MiB; }
  for (const k in byKind) byKind[k].MiB = Math.round(byKind[k].MiB);
  const sizes = {}; for (const r of list) { if (r.kind === 'rt') continue; const m = Math.max(r.w, r.h), b = m > 2048 ? '>2K' : m > 1024 ? '2K' : m > 512 ? '1K' : m > 256 ? '512' : '≤256'; sizes[b] = (sizes[b] || 0) + 1; }
  return { sources: list.filter(r => r.kind !== 'rt').length, mpx: +(px / 1e6).toFixed(1), estMiB: Math.round(total / MiB), uploadedMiB: Math.round(up / MiB), byKind, sizes };
}

// 예산 계획: 각 원본의 최대 변 길이(dim). 큰 것부터 반씩 — 주인공은 다른 것을 다 줄인 뒤에만
export function planBudget(list, { budgetBytes, cap = 1024, heroCap = 2048, minDim = 256, resizable = r => true, origDim = r => Math.max(r.w, r.h) } = {}) {
  const plan = new Map(); let total = 0;
  const bytesAt = (r, dim) => { const m = Math.max(r.w, r.h) || 1, k = dim / m; return texBytes(r.w * k, r.h * k, r.mip); };   // 현재 데이터의 가로세로 비율로 (이미지는 원본 크기까지 다시 올릴 수 있다)
  const items = [];
  for (const r of list) {
    if (r.kind === 'rt') continue;
    if (!resizable(r)) { total += r.bytes; continue; }
    const od = origDim(r) || Math.max(r.w, r.h); let dim = Math.min(od, r.hero ? heroCap : cap);
    const it = { r, dim, od, b: bytesAt(r, dim) }; items.push(it); total += it.b;
  }
  const wt = it => it.b * (it.r.aux ? 3.9 : 1), order = pass => items.filter(it => (pass ? true : !it.r.hero) && it.dim > minDim).sort((a, b) => wt(b) - wt(a) || a.r.users - b.r.users);
  for (const pass of [0, 1]) {
    let q = order(pass);
    while (total > budgetBytes && q.length) {
      const it = q[0]; const nd = Math.max(minDim, it.dim >> 1); const k = nd / it.dim, nb = it.b * k * k;
      total -= it.b - nb; it.b = nb; it.dim = nd;
      if (it.dim <= minDim) q.shift();
      // 정렬 유지: 줄인 항목을 제자리로 (삽입 정렬 한 번)
      else { q.shift(); let i = 0; const w = wt(it); while (i < q.length && (wt(q[i]) > w || (wt(q[i]) === w && q[i].r.users <= it.r.users))) i++; q.splice(i, 0, it); }
    }
    if (total <= budgetBytes) break;
  }
  for (const it of items) plan.set(it.r.source, it.dim);
  return { plan, totalBytes: total, fits: total <= budgetBytes };
}

// 정적 캔버스 줄이기 + 다시 그리면 되돌리기
export function shrinkCanvasSource(r, dim, makeCanvas = () => document.createElement('canvas')) {
  const src = r.source, orig = src.data; if (!isCanvas(orig)) return false;
  const m = Math.max(orig.width, orig.height); if (!(m > dim)) return false;
  const k = dim / m, c = makeCanvas(); c.width = Math.max(1, Math.round(orig.width * k)); c.height = Math.max(1, Math.round(orig.height * k));
  const g = c.getContext('2d'); if (!g) return false; g.imageSmoothingQuality = 'high'; g.drawImage(orig, 0, 0, c.width, c.height);
  for (const t of r.tex) t.dispose();
  src.data = c; src.needsUpdate = true; src.userData = src.userData || {}; src.userData.vramOrig = orig;
  const hooked = [];
  for (const t of r.tex) {
    if (Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) continue; hooked.push(t);
    Object.defineProperty(t, 'needsUpdate', { configurable: true, get() { return false; }, set(v) {
      if (v !== true) return; for (const u of hooked) delete u.needsUpdate;   // 누군가 다시 그렸다 → 원래 캔버스로 (그린 내용이 그쪽에 있다)
      if (src.data === c) { for (const u of r.tex) u.dispose(); src.data = orig; src.needsUpdate = true; }   // 크기가 바뀌므로 GPU 저장소를 새로 (texStorage 는 크기 고정)
      t.needsUpdate = true; } });
  }
  r.w = c.width; r.h = c.height; r.bytes = texBytes(r.w, r.h, r.mip); return true;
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
    for (const t of moved) { const own = t.source; t.dispose(); t.source = into.source; t.needsUpdate = true; into.tex.add(t);
      // 캔버스: 나중에 자기 캔버스를 다시 그리면(needsUpdate) 자기 원본으로 되돌린다 — 처음엔 같던(빈 화면 등) 캔버스가 달라지는 경우
      if (r.kind === 'canvas' && !Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) Object.defineProperty(t, 'needsUpdate', { configurable: true, get() { return false; }, set(v) {
        if (v !== true) return; delete t.needsUpdate; into.tex.delete(t); t.dispose(); t.source = own; t.needsUpdate = true; } }); }
    into.users += r.users; savedBytes += r.bytes; r.tex = new Set(); r.users = 0; r.merged = true; merged++; onMerge(r, into, moved);
  }
  return { merged, savedBytes };
}

// 브라우저용 미리보기 해시 · 전체 비교
export function canvasHasher(makeCanvas = () => document.createElement('canvas')) {
  const c = makeCanvas(); c.width = 16; c.height = 16; const g = c.getContext('2d', { willReadFrequently: true });
  const thumb = r => { const d = r.source.data; g.clearRect(0, 0, 16, 16); g.drawImage(d, 0, 0, 16, 16); const a = g.getImageData(0, 0, 16, 16).data; let h = 2166136261 >>> 0; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619) >>> 0; } return r.w + 'x' + r.h + ':' + h.toString(36); };
  const full = d => { const f = makeCanvas(); f.width = d.width; f.height = d.height; const q = f.getContext('2d', { willReadFrequently: true }); q.drawImage(d, 0, 0); return q.getImageData(0, 0, d.width, d.height).data; };
  const same = (a, b) => { const x = full(a.source.data), y = full(b.source.data); if (x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
  return { thumb, same };
}

// 예전에 본 텍스처 중 지금 아무 재질도 쥐지 않고 GPU 에 올라가 있는 것 → dispose
export function disposeOrphans(seenBefore, liveSet, uploaded) {
  let n = 0; for (const t of seenBefore) { if (liveSet.has(t)) continue; if (uploaded(t)) { t.dispose(); n++; } } return n;
}
