// 업데이트 호환: 모든 ?v= 가 version.js 의 VERSION 하나를 따르고, 같은 모듈이 두 주소로 두 벌 실행되지 않는지
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { auditAll, auditText, readVersion, assetHash, stuckNumbers } from '../tools/versionAudit.mjs';
import { VERSION } from '../version.js';

test('version.js 가 단일 출처이고 index.html 의 net.js · game.js 버전과 같다', () => {
  assert.equal(readVersion(), VERSION);
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html.match(/net\.js\?v=(\d+)/)[1], String(VERSION));
  assert.equal(html.match(/game\.js\?v=(\d+)/)[1], String(VERSION));
});

test('?v 누락 · 불일치 import 와 ?v 가 다른 리소스 주소가 없다 (고치기: node tools/bump-version.mjs --fix)', () => {
  const { issues } = auditAll(false);
  assert.deepEqual(issues, []);
});

test('같은 모듈을 ?v 있이/없이(또는 다른 ?v 로) 가져와 두 벌 실행되는 곳이 없다', () => {
  assert.deepEqual(auditAll(false).duplicates, []);
});

test('감사기 자체: 누락 · 불일치 · vendor ?v 를 잡고 --fix 로 고친다', () => {
  const src = "import a from './a.js';\nimport { b } from './b.js?v=1';\nimport * as T from './vendor/three.module.js?v=2';\nconst m = await import('./c.js');\nfetch('voice/manifest.json?v=3');";
  const r = auditText('x.js', src, 9, true);
  assert.equal(r.issues.length, 5);
  assert.equal(r.out, "import a from './a.js?v=9';\nimport { b } from './b.js?v=9';\nimport * as T from './vendor/three.module.js';\nconst m = await import('./c.js?v=9');\nfetch('voice/manifest.json?v=9');");
  assert.deepEqual(auditText('x.js', r.out, 9).issues, []);
  // sw.js 본문은 버전마다 달라야 한다(같으면 브라우저가 새 워커를 설치하지 않음)
  const sw = auditText('sw.js', 'const SW_BUILD = 1;', 9, true);
  assert.equal(sw.issues.length, 1); assert.equal(sw.out, 'const SW_BUILD = 9;');
  assert.equal(auditText('sw.js', '//', 9).issues.length, 1);
});

test('조각으로 짓는 주소에 굳은 번호를 붙이지 않는다 (서비스 워커가 담지 않아 올 때마다 다시 받는다)', () => {
  assert.equal(stuckNumbers('x.js', "load(`a/${k}.glb?v=457`); load('b/' + k + '.webp?v=9'); load('c.webp?v=0123456789'); import('./d.js?v=475');", 475).length, 2);
  assert.deepEqual(stuckNumbers('x.js', "load(`a/${k}.glb`); load('c.webp?v=0123456789'); import('./d.js?v=475');", 475), []);
});

test('에셋 ?v= 는 게임 버전이 아니라 내용 해시 — 버전을 올려도 바뀌지 않은 큰 파일은 같은 주소(브라우저 캐시 유지)', () => {
  const h = assetHash('index.html', 'assets/ui/title_main.webp');
  assert.match(h, /^[0-9a-f]{10}$/);
  const r = auditText('x.js', "load('assets/ui/title_main.webp?v=474'); load(`assets/characters/${k}.glb?v=457`); load('assets/none.glb?v=1');", 475, true);
  assert.equal(r.issues.length, 1);   // 없는 파일 · 템플릿 주소는 건드리지 않는다
  assert.equal(r.out, `load('assets/ui/title_main.webp?v=${h}'); load(\`assets/characters/\${k}.glb?v=457\`); load('assets/none.glb?v=1');`);
  assert.deepEqual(auditText('x.js', r.out, 476).issues, []);   // 다음 버전에도 그대로
});
