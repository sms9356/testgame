// 데스크톱 GPU 플래그 · 안전 모드 · 웹 전용 CDN 미러
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../desktop/main.cjs', import.meta.url), 'utf8');
const net = readFileSync(new URL('../net.js', import.meta.url), 'utf8');

test('공격적인 GPU 스위치는 --safe-gpu 가 아닐 때만', () => {
  const block = main.slice(main.indexOf('if (!SAFE_GPU) {'), main.indexOf('}', main.indexOf('if (!SAFE_GPU) {')));
  for (const f of ['ignore-gpu-blocklist', 'enable-gpu-rasterization', 'enable-zero-copy', 'force_high_performance_gpu']) {
    assert.ok(block.includes(`'${f}'`), f);
    assert.equal(main.split(`appendSwitch('${f}')`).length, 2, f + ' 한 번만');
  }
  assert.match(main, /max-old-space-size=\d+/);
  assert.match(main, /backgroundThrottling: false/);
  assert.match(main, /SAFE_GPU \? '\?webgl' : ''/);
});

test('CDN 미러는 http(s) · cdn-ref 고정 커밋이 있을 때만 (데스크톱 app:// 에선 꺼짐)', () => {
  assert.match(net, /if \(!\/\^https\?:\$\/\.test\(location\.protocol\)\) return null;/);
  assert.match(net, /meta\[name="cdn-ref"\]/);
  assert.match(net, /CDN\.bad\+\+; return attempt\(u\.href/);   // 미러 실패 → 원 서버
});
