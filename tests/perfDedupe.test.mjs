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

test('잔향 IR 합성은 새 게임 시작 프레임에서 하지 않는다', () => {
  const au = readFileSync(new URL('../audio.js', import.meta.url), 'utf8');
  assert.ok(!/rev\.buffer\s*=\s*makeIR/.test(au));
});
