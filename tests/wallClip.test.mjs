import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const m = await readFile(new URL('../rebuild/mainBuilding.js', import.meta.url), 'utf8');

test('별관 휴게실 음료 자판기: 뒷면이 벽에 박히지 않게 벽에서 0.51m (모델 깊이 반) 띄운다', () => {
  assert.equal((m.match(/mdl\('sf_vending', x2 - \.51,/g) || []).length, 2);
  assert.match(m, /col\.push\(\{ x1: x2 - 1\.04, x2: x2 - \.1,/);
});

test('현관 CCTV: 받침 팔이 벽에 닿게 (벽에서 0.3m 이하)', () => {
  assert.match(m, /zN - T - \.3, Math\.PI\);/);
  assert.equal((m.match(/zd \+ \.3, 0\)/g) || []).length, 2);
  assert.match(m, /zN \+ \.2, sx > 0/);
});
