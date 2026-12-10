// 2008 단일 시점 이야기: 1998년 과거 사건은 지웠다. 게임에 실려 나가는 글에 옛 설정(1998 · '98 · 10년 전)이 남으면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ls = d => fs.readdirSync(new URL('../' + d, import.meta.url)).filter(f => /\.(m?js|html)$/.test(f)).map(f => (d ? d + '/' : '') + f);
// 실려 나가는 코드 (tests · tools · server 는 빼고)
const SHIPPED = [...ls(''), ...ls('rebuild')].filter(f => !/^(tests|tools|server)\//.test(f) && !/\.test\.m?js$/.test(f));
// 글이 아니라 이름인 것 (텍스처 · 함수 이름 · 난수 씨앗) — 화면에 나오지 않는다
const ALLOW = [/build1998SchoolWallPBR/g, /buildLayered1998Wall/g, /photo_bcast_1998/g, /rng\(1998\)/g];
const BAN = /1998|[‘'’]98(?![\d'])|10년 ?전|십 ?년 ?전|ten years ago|10 years ago|十年前|10年前/i;

test('실려 나가는 글에 1998 · \'98 · 10년 전이 없다 (코드 · 사전 · 녹음 자막)', () => {
  const bad = [];
  assert.ok(SHIPPED.length > 50 && SHIPPED.includes('story.js') && SHIPPED.includes('index.html'));
  for (const f of SHIPPED) {
    const s = ALLOW.reduce((a, r) => a.replace(r, ''), read(f));
    s.split('\n').forEach((l, i) => { const m = l.match(BAN); if (m) bad.push(`${f}:${i + 1}: …${l.slice(Math.max(0, m.index - 30), m.index + 30)}…`); });
  }
  for (const l of ['en', 'ja', 'zh']) for (const [k, v] of Object.entries(JSON.parse(read(`lang/${l}.json`)))) if (BAN.test(k) || BAN.test(String(v))) bad.push(`lang/${l}: ${k.slice(0, 40)} → ${String(v).slice(0, 60)}`);
  for (const [id, v] of Object.entries(JSON.parse(read('voice/manifest.json')))) if (v && BAN.test(v.text || '')) bad.push(`voice/manifest: ${id}`);
  assert.deepEqual(bad, []);
});

test('지금은 2008.10.19 (일) 저녁 — 사건은 일주일 전 10월 12일 (일), 신문 스크랩은 그 사이 날짜', async () => {
  const S = await import('../story.js');
  const { NEWS_NOTES } = await import('../noteArt.js');
  assert.match(S.INTRO_COLD.date, /^2008\.10\.19 \(일\)/);
  for (const [id, n] of Object.entries(NEWS_NOTES)) {
    const d = n.clip.date.replace(/\./g, '-');
    assert.ok(d >= '2008-10-12' && d <= '2008-10-19', `${id}: ${n.clip.date}`);
    assert.equal(n.year, '2008', id);
  }
  // 휴업 중인 학교 (폐교가 아니다)
  assert.doesNotMatch(read('story.js').replace(/\/\/.*$/gm, ''), /폐교/);
});

test('글이 바뀐 녹음(stale)은 재녹음 전까지 자막만 — 목록은 voice/REDUB_2008.md', () => {
  const m = JSON.parse(read('voice/manifest.json')), redub = read('voice/REDUB_2008.md');
  const stale = Object.entries(m).filter(([, v]) => v && v.stale);
  assert.ok(stale.length > 0);
  for (const [id, v] of stale) {
    assert.equal(v.stale, '2008', id);
    assert.ok(redub.includes('`' + id + '`'), `REDUB_2008.md 에 ${id} 없음`);
  }
  // 재녹음 목록의 줄은 모두 stale 표시가 있다
  for (const [, id] of redub.matchAll(/^\| `([\w-]+)` \|/gm)) assert.ok(m[id] && m[id].stale, id);
  // speakNow: 번역 음성(브라우저) 다음, 한국어 녹음 재생 전에 stale 이면 자막 시간만 돌려준다
  const v = read('voice.js'), at = v.indexOf('async function speakNow');
  const body = v.slice(at, v.indexOf('\n}', at));
  assert.match(v, /export const isStale = id =>/);
  assert.ok(body.indexOf('if (isStale(id)) return est;') > body.indexOf('VHOOK.speak'));
  assert.ok(body.indexOf('if (isStale(id)) return est;') < body.indexOf('playVoice('));
  // 미리 불러오기도 건너뛴다
  assert.match(v, /if \(!i\.nofile && !isStale\(id\)\) loadVoice/);
});
