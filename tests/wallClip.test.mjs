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

test('복도 끝벽 CCTV(층마다 2대 · 14대): 받침(모델 뒤 0.30m)이 끝벽에 닿게 L/2 - .31', async () => {
  const b = JSON.parse((await readFile(new URL('../modelBounds.js', import.meta.url), 'utf8')).match(/"security_camera_01":\s*(\[[^\]]*\])/)[1]);
  const back = -b[2];   // 모델 뒤(-z) 깊이
  const off = +m.match(/mdl\('security_camera_01', sx \* \(LY\.L \/ 2 - ([\d.]+)\)/)[1];
  assert.ok(off - back >= 0 && off - back <= .03, `끝벽과 틈 ${(off - back).toFixed(3)}m`);
});
