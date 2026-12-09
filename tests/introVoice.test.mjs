// 인트로 대사 4줄(음성 사서함 → 내레이션 1 · 2 → 주인공 독백)이 빠짐없이 · 순서대로 나오는지 (소스 구조 + 녹음 목록 점검)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VO } from '../story.js';

const src = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
const man = JSON.parse(fs.readFileSync(new URL('../voice/manifest.json', import.meta.url), 'utf8'));
const startFn = src.slice(src.indexOf('function start(skipIntro'), src.indexOf('let introCue = 0'));

test('인트로: 네 줄 모두 녹음 파일이 있고 자막 글과 녹음 글이 같다', () => {
  for (const c of ['s', 'j']) for (const n of [1, 2, 3, 4]) {
    const v = VO[`intro${n}_${c}`]; assert.ok(v && v.text && v.audioId, `intro${n}_${c} 정의`);
    assert.ok(man[v.audioId], `녹음 ${v.audioId} 가 manifest 에 있다`);
  }
});

test('인트로: 대사는 3 → 1 → 2 → 4 순서로 한 번씩, manifest 준비 뒤에 시작', () => {
  const calls = [...startFn.matchAll(/say4\((\d|i)\)/g)].map(m => m[1]);
  assert.deepEqual(calls, ['2', 'i', '3'], '사서함(2) · 내레이션 반복(0,1) · 독백(3)');
  assert.match(startFn, /for \(const i of \[0, 1\]\)/);
  const man = startFn.indexOf('loadManifest()'), first = startFn.indexOf('say4(2)');
  assert.ok(man > 0 && man < first, 'manifest(대사 등록)를 기다린 뒤 첫 대사');
});

test('인트로: 넘기기 키는 대사가 끝나기 전엔 지금 줄만 넘기고, 인트로 전체를 끝내지 않는다', () => {
  const adv = src.slice(src.indexOf('function introAdvance'), src.indexOf('\n', src.indexOf('function introAdvance')));
  assert.match(adv, /if \(introVoDone\) finishIntro\(\); else if \(introNext\) introNext\(\);/);
  assert.doesNotMatch(src, /state === 'intro'[^\n]*\['Space', 'Enter', 'Escape'\][^\n]*\) finishIntro\(\)/, '키가 곧바로 finishIntro 를 부르지 않는다');
  assert.doesNotMatch(src, /\$\('intro'\)\.addEventListener\('click', \(\) => \{[^\n]*finishIntro/, '클릭이 곧바로 finishIntro 를 부르지 않는다');
});
