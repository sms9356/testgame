import assert from 'node:assert/strict';
import { createTextureBudget } from '../textureBudget.js';
const image = (width, height, kind = 'image') => ({ width, height, kind });
const texture = (source, extra = {}) => ({ isTexture: true, source, generateMipmaps: true,
  mipmaps: [], disposed: 0, dispose() { this.disposed++; }, colorSpace: 'srgb', wrapS: 1000,
  minFilter: 1008, channel: 1, ...extra });
let yields = 0, draws = 0;
const budget = createTextureBudget({ quality: 'low', batchSize: 1,
  isStaticImage: i => ['image', 'bitmap'].includes(i.kind),
  yieldTask: async () => { yields++; },
  makeCanvas: () => ({ kind: 'canvas', getContext: () => ({ drawImage() { draws++; } }) }),
});
const original = image(2048, 1024), source = { data: original };
const a = texture(source), b = texture(source), clone = texture({ data: original });
const bitmap = texture({ data: image(1024, 2048, 'bitmap') });
const excluded = [texture({ data: image(2048, 2048, 'canvas') }),
  texture({ data: image(2048, 2048) }, { isRenderTargetTexture: true }),
  texture({ data: image(2048, 2048) }, { isVideoTexture: true }),
  texture({ data: image(2048, 2048) }, { mipmaps: [{}] }),
  texture({ data: image(2048, 2048) }, { isDataTexture: true })];
await budget.prepareTextures([a, b, clone, bitmap, ...excluded]);
assert.equal(source.data.width, 512); assert.equal(source.data.height, 256);
assert.equal(bitmap.source.data.width, 256); assert.equal(bitmap.source.data.height, 512);
assert.equal(clone.source.data, source.data); assert.equal(draws, 2);
assert.equal(a.disposed, 1); assert.equal(b.disposed, 1); assert.equal(a.needsUpdate, true);
assert.equal(a.colorSpace, 'srgb'); assert.equal(a.wrapS, 1000); assert.equal(a.channel, 1);
assert.equal(a.minFilter, 1008); assert.equal(a.generateMipmaps, true);
assert(excluded.every(t => t.disposed === 0)); assert(yields >= 2);
const low = source.data; const stats = budget.stats();
assert.equal(stats.originalImages, 2); assert.equal(stats.sources, 3);
assert(stats.currentEstimatedMiB < stats.originalEstimatedMiB);
await budget.setQuality('ultra'); assert.equal(source.data, original);
assert.equal(clone.source.data, original); assert.equal(original.width, 2048);
await budget.setQuality('mid'); assert.equal(source.data.width, 1024);
await budget.setQuality('low'); assert.equal(source.data, low); assert.equal(draws, 4);
const late = texture({ data: image(4096, 1024) });
await budget.prepare({ traverse(fn) { fn({ material: [{ map: late }] }); } });
assert.equal(late.source.data.width, 512); assert.equal(late.source.data.height, 128);
await Promise.all([budget.setQuality('high'), budget.setQuality('mid'), budget.setQuality('low')]);
assert.equal(source.data, low); assert.equal(late.source.data.width, 512);
await budget.setQuality('high'); assert.equal(source.data.width, 1024);   // 높음도 1K 상한
assert.throws(() => budget.setQuality('bogus'));
// 원본 놓아주기: 줄인 그림만 쓰는 GLB 그림(ImageBitmap)은 원본을 닫고, 가장 큰 줄인 그림이 새 원본이 된다
{
  const bmp = (w, h) => ({ width: w, height: h, kind: 'bitmap', closed: 0, close() { this.closed++; this.width = this.height = 0; } });
  const mk = releaseOriginals => createTextureBudget({ quality: 'high', releaseOriginals, isStaticImage: i => ['image', 'bitmap'].includes(i.kind), yieldTask: async () => {},
    makeCanvas: () => ({ kind: 'canvas', getContext: () => ({ drawImage(im) { assert(im.width > 0, '닫힌 그림을 다시 그리면 안 된다'); } }) }) });
  const B = mk(true), im = bmp(1024, 1024), s1 = { data: im }, s2 = { data: im }, full = bmp(512, 512), sf = { data: full }, el = image(1024, 1024), se = { data: el };
  await B.prepareTextures([texture(s1), texture(s2), texture(sf), texture(se)]); assert.equal(im.closed, 0, '원본 크기로 쓰는 동안은 닫지 않는다');
  await B.setLimits(new Map([[s1, 256]])); assert.equal(im.closed, 0, '한 곳이라도 원본을 쓰면 닫지 않는다'); assert.equal(s2.data, im);
  await B.setLimits(new Map([[s2, 512], [se, 256]])); assert.equal(im.closed, 1); assert.equal(s1.data.width, 256); assert.equal(s2.data.width, 512); assert.equal(full.closed, 0); assert.equal(sf.data, full);
  assert.equal(B.originalDim(s1), 512, '남은 것 가운데 가장 큰 그림이 새 원본'); assert.equal(B.stats().freed.n, 1); assert.equal(B.stats().freed.MiB, 4); assert.equal(se.data.width, 256);
  const kept = s2.data; await B.setLimits(new Map([[s1, 1024], [s2, 1024]])); assert.equal(s1.data, kept); assert.equal(s2.data, kept); assert.equal(im.closed, 1);
  await B.setLimits(new Map([[s1, 128], [s2, 128]])); assert.equal(s1.data.width, 128); assert.equal(B.originalDim(s1), 512); assert.equal(im.closed, 1);
  const K = mk(false), im2 = bmp(1024, 1024), k1 = { data: im2 }; await K.prepareTextures([texture(k1)]); await K.setLimits(new Map([[k1, 256]])); assert.equal(im2.closed, 0); assert.equal(K.stats().freed.n, 0);
}
// 이어서 처리하는 시간(sliceMs): 시간이 남아 있으면 쉬지 않고, 0 이면 예전처럼 batchSize 장마다 쉰다
for (const [ms, want] of [[0, 4], [1e9, 0]]) { let y = 0; const S = createTextureBudget({ quality: 'low', batchSize: 1, sliceMs: () => ms, isStaticImage: () => true, yieldTask: async () => { y++; }, makeCanvas: () => ({ getContext: () => ({ drawImage() {} }) }) });
  await S.prepareTextures([1, 2, 3, 4].map(() => texture({ data: image(1024, 1024) }))); assert.equal(y, want); }
console.log('PASS: aspect, shared-source/image cache, exclusions, restore, metadata/mips, batching, late models, rapid switches, deduped estimates');
