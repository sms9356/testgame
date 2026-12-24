// Runtime-only static image budget. Originals stay intact for explicit high quality.
export function createTextureBudget({ quality = 'mid', batchSize = 2, releaseOriginals = false, sliceMs = () => 0,
  yieldTask = () => new Promise(resolve => setTimeout(resolve, 0)),
  makeCanvas = () => document.createElement('canvas'),
  isStaticImage = image => (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement) ||
    (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap),
} = {}) {
  const caps = { low: 512, mid: 1024, high: 1024, ultra: Infinity };   // 높음도 1K: 2K · 4K 텍스처 한 장 올리는 데 수십~수백 ms 씩 멈췄다 (최고 품질만 원본)
  const records = new Map(), originals = new WeakMap(), limits = new WeakMap();   // limits: 원본(Source)별 최대 변 (성능 3차 VRAM 예산 — vramBudget.js)
  let revision = 0, pending = Promise.resolve(); const freed = { n: 0, MiB: 0 };
  // 원본 놓아주기 (v562): GLB 속 그림(ImageBitmap)은 압축이 풀린 채 메모리에 남는다 — 1K 한 장 4MB, 학교 전체로 약 1.9GB.
  //   줄인 그림을 다 만든 뒤에도 원본 그대로 쓰는 곳이 없으면 원본을 닫고, 가장 큰 줄인 그림을 새 원본으로 삼는다 (다시 켜면 원본부터 시작).
  function release() {
    const live = new Map(); for (const r of records.values()) live.set(r.shared, live.get(r.shared) || r.source.data === r.shared.image);
    for (const [sh, on] of live) { const im = sh.image; if (on || typeof im.close !== 'function') continue;
      let best = null; for (const c of sh.cache.values()) if (!best || c.width * c.height > best.width * best.height) best = c; if (!best) continue;
      freed.n++; freed.MiB += im.width * im.height * 4 / 1048576; sh.image = best; originals.set(best, sh); im.close(); }
  }
  function register(texture) {
    if (!texture?.isTexture || texture.isRenderTargetTexture || texture.isVideoTexture ||
        texture.isDataTexture || texture.isCompressedTexture || texture.isCubeTexture || texture.mipmaps?.length) return;
    const source = texture.source, image = source?.data;
    let record = records.get(source);
    if (!record) {
      if (!isStaticImage(image) || !(image.width > 0 && image.height > 0)) return;
      let shared = originals.get(image);
      if (!shared) { shared = { image, cache: new Map() }; originals.set(image, shared); }
      record = { source, shared, textures: new Set() }; records.set(source, record);
    }
    record.textures.add(texture);
  }
  function resized(shared, cap) {
    const image = shared.image, size = Math.max(image.width, image.height);
    if (size <= cap) return image;
    if (shared.cache.has(cap)) return shared.cache.get(cap);
    const canvas = makeCanvas();
    canvas.width = Math.max(1, Math.round(image.width * cap / size));
    canvas.height = Math.max(1, Math.round(image.height * cap / size));
    const ctx = canvas.getContext('2d');
    if (!ctx) return image;
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, 0, 0, canvas.width, canvas.height);   // 'high': 4분의 1 이하로 줄일 때 자글거리지 않게
    if (shared.cache.size > 1) shared.cache.delete(shared.cache.keys().next().value);   // 예전 크기는 하나만 남긴다 (메모리)
    shared.cache.set(cap, canvas); return canvas;
  }
  async function process(version) {
    let count = 0, t0 = performance.now();
    for (const record of records.values()) {
      if (version !== revision) return;
      let image;
      try { image = resized(record.shared, Math.min(caps[quality], limits.get(record.source) ?? Infinity)); } catch { continue; }
      if (record.source.data !== image) {
        // Release all known GPU variants before replacing a shared Three.Source.
        for (const texture of record.textures) texture.dispose();
        record.source.data = image;
        for (const texture of record.textures) texture.needsUpdate = true;
        if (++count % batchSize === 0 && performance.now() - t0 >= sliceMs()) { await yieldTask(); t0 = performance.now(); }
      }
    }
    if (releaseOriginals && version === revision) release();
  }
  function enqueue() {
    const version = ++revision;
    pending = pending.then(() => process(version)); return pending;
  }
  function collect(root) {
    root.traverse(object => {
      for (const material of [].concat(object.material || [])) {
        for (const value of Object.values(material)) if (value?.isTexture) register(value);
      }
    });
  }
  return {
    prepareTextures(textures) { for (const texture of textures) register(texture); return enqueue(); },
    prepare(root) { collect(root); return enqueue(); },
    setQuality(value) {
      if (!(value in caps)) throw new Error('Unknown texture quality: ' + value);
      if (quality === value) return pending;
      quality = value; return enqueue();
    },
    ready() { return pending; },
    // 성능 3차: 원본별 한도 (예산 계획) — 품질 단계 한도와 둘 중 작은 쪽
    setLimits(plan) { let n = 0; for (const [source, dim] of plan) if (records.has(source) && limits.get(source) !== dim) { limits.set(source, dim); n++; } return n ? enqueue() : pending; },
    clearLimits() { for (const r of records.values()) limits.delete(r.source); return enqueue(); },
    originalDim(source) { const r = records.get(source); return r ? Math.max(r.shared.image.width, r.shared.image.height) : 0; },
    has(source) { return records.has(source); },
    // 같은 그림 합치기로 텍스처의 원본이 바뀌었을 때: 예전 원본 기록에서 빼고 새 원본에 등록
    relink(texture, oldSource) { const r = records.get(oldSource); if (r) { r.textures.delete(texture); if (!r.textures.size) records.delete(oldSource); } register(texture); },
    stats() {
      const current = new Map(), original = new Map();
      for (const record of records.values()) {
        const mip = [...record.textures].some(t => t.generateMipmaps) ? 4 / 3 : 1;
        current.set(record.source.data, Math.max(current.get(record.source.data) || 0, mip));
        original.set(record.shared.image, Math.max(original.get(record.shared.image) || 0, mip));
      }
      const bytes = images => [...images].reduce((sum, [image, mip]) => sum + image.width * image.height * 4 * mip, 0);
      return { quality, freed: { n: freed.n, MiB: Math.round(freed.MiB) }, sources: records.size, originalImages: original.size,
        originalEstimatedMiB: bytes(original) / 1048576, currentEstimatedMiB: bytes(current) / 1048576 };
    },
  };
}
