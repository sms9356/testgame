// 트래픽 정리: tex.js D2_SAME 세트는 d2_ 판과 원본이 바이트까지 같아야 원본 이름 공유가 화면을 바꾸지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../tex.js', import.meta.url), 'utf8');
const names = JSON.parse(src.match(/D2_SAME = new Set\((\[[^\]]*\])\)/)[1].replace(/'/g, '"'));

test('D2_SAME 세트는 d2_ 판과 원본이 같은 바이트', () => {
  assert.ok(names.length > 0);
  for (const n of names) for (const m of ['map', 'normal', 'rough']) {
    const a = readFileSync(new URL(`../assets/tex/${n}_${m}.webp`, import.meta.url));
    const b = readFileSync(new URL(`../assets/tex/d2_tex_${n}_${m}.webp`, import.meta.url));
    assert.ok(a.equals(b), `${n}_${m}`);
  }
});

test('h133 별칭과 시설 텍스처 별칭은 같은 바이트 파일만 묶는다', async () => {
  const { H133_SAME, h133File } = await import('../h133Alias.js');
  const ids = Object.keys(H133_SAME); assert.ok(ids.length >= 50);
  const rd = id => readFileSync(new URL(`../assets/models/h133/${id}.glb`, import.meta.url));
  for (const id of ids) { assert.ok(rd(id).equals(rd(H133_SAME[id])), id); assert.equal(H133_SAME[H133_SAME[id]], undefined); }
  assert.equal(h133File('ART-001'), 'ART-001');
  const fac = readFileSync(new URL('../facilityRebuild.js', import.meta.url), 'utf8');
  for (const [, a, b] of fac.match(/FAC_SAME = \{([^}]*)\}/)[1].matchAll(/(\w+): '(\w+)'/g)) {
    const f = x => readFileSync(new URL(`../assets/tex/fac_${x}.webp`, import.meta.url));
    assert.ok(f(a).equals(f(b)), a);
  }
});

test('같은 URL 은 한 번만 받고 모두에게 결과를 준다', async () => {
  const { loadShared } = await import('../h133Alias.js');
  let calls = 0, done; const loader = { load(u, ok) { calls++; done = ok; } };
  const got = []; loadShared(loader, 'x', g => got.push(g)); loadShared(loader, 'x', g => got.push(g));
  done('G'); loadShared(loader, 'x', g => got.push(g)); await new Promise(r => setTimeout(r, 0));
  assert.equal(calls, 1); assert.deepEqual(got, ['G', 'G', 'G']);
});

test('잔향 IR 합성은 새 게임 시작 프레임에서 하지 않는다', () => {
  const au = readFileSync(new URL('../audio.js', import.meta.url), 'utf8');
  assert.ok(!/rev\.buffer\s*=\s*makeIR/.test(au));
});
