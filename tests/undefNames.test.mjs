// 선언도 수입도 안 된 이름 (v573): game.js 의 긴 import 줄 가운데에 // 주석이 끼어 29개 수입이 통째로 사라졌는데 node --check 와 다른 시험은 모두 통과했다
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), WEB = new Set('window document localStorage sessionStorage location devicePixelRatio innerWidth innerHeight requestAnimationFrame cancelAnimationFrame addEventListener removeEventListener dispatchEvent matchMedia KeyboardEvent Image'.split(' '));
test('바깥 작업이 건드린 모듈과 game.js 에 없는 이름을 부르는 곳이 없다', () => {
  const F = ['game.js', 'world.js', 'map.js', 'megaCampus15000.js', 'campusGrounds2008.js', 'streetV2.js', 'vegModels.js', 'yardPlan.js', 'yardStand.js', 'plantModels.js', 'plantPlan.js', 'plantBeds.js', 'pondPlan.js', 'pondWater.js', 'outdoorPlan.js', 'outdoorBuild.js', 'outdoorLife.js', 'outdoorModels.js', 'footSurface.js'];
  const R = JSON.parse(execFileSync(process.execPath, ['--expose-internals', 'tools/undef.cjs', ...F], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }));
  for (const f of F) assert.deepEqual(R[f].filter(s => !WEB.has(s.split(':')[0])), [], f);
});
