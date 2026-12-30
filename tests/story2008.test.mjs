// 2008 단일 시점 이야기: 1998년 과거 사건은 지웠다. 게임에 실려 나가는 글에 옛 설정(1998 · '98 · 10년 전)이 남으면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ls = d => fs.readdirSync(new URL('../' + d, import.meta.url)).filter(f => /\.(m?js|html)$/.test(f)).map(f => (d ? d + '/' : '') + f);
// 실려 나가는 코드 (tests · tools · server 는 빼고)
const SHIPPED = [...ls(''), ...ls('rebuild'), ...ls('rooms')].filter(f => !/^(tests|tools|server)\//.test(f) && !/\.test\.m?js$/.test(f));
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

test('글이 바뀐 녹음(stale)은 재녹음 전까지 자막만 — 재녹음한 줄은 녹음 원문이 자막과 같다 (voice/REDUB_2008.md)', () => {
  const m = JSON.parse(read('voice/manifest.json')), redub = read('voice/REDUB_2008.md'), redub2 = read('voice/REDUB_V2.md'), redub3 = read('voice/REDUB_V3.md');
  for (const [id, v] of Object.entries(m).filter(([, v]) => v && v.stale)) {
    assert.ok(['2008', 'v2', 'v3'].includes(v.stale), id);   // 2008: 연도 개편 · v2: 이야기 v2 · v3: 이야기 정본 3판 (목록: voice/REDUB_V3.md)
    const list = { v2: redub2, v3: redub3 }[v.stale] || redub;
    assert.ok(list.includes('`' + id + '`'), `REDUB(${v.stale}).md 에 ${id} 없음`);
  }
  // 재녹음 목록의 줄 (괄호 안 글은 소리 내 읽지 않는다): 아직 stale 이거나, 새 녹음(eleven_v4) 의 프롬프트가 지금 자막과 같은 글이다
  const norm = s => s.replace(/\([^)]*\)/g, ' ').replace(/\[[a-z][a-z ,'-]*\]/g, ' ').replace(/<[^>]+>/g, ' ').replace(/[\[\]()（）「」“”"'‘’,.…·—–\-:;!?。、]/g, ' ').replace(/\s+/g, ' ').trim();
  const ids = [...redub.matchAll(/^\| `([\w-]+)` \|/gm)].map(x => x[1]);
  assert.ok(ids.length >= 80);
  for (const id of ids) {
    const v = m[id];
    assert.ok(v, id);
    if (v.stale) continue;
    assert.equal(v.generation.model_id, 'eleven_v4', id);
    assert.equal(norm(v.eleven), norm(v.text), id);
    assert.ok(fs.existsSync(new URL('../voice/' + id + '.mp3', import.meta.url)), id);
  }
  // 이준호는 2008 개편 뒤 18세 방송부장 — 녹음한 줄은 모두 새 목소리 (한 인물에 두 목소리가 섞이지 않게)
  const junho = Object.entries(m).filter(([, v]) => v && v.spk === 'junho' && v.generation && !v.stale);
  assert.ok(junho.length + Object.values(m).filter(v => v && v.spk === 'junho' && v.stale && v.stale !== '2008').length >= 13);   // v2 에서 글이 바뀐 줄(명단)은 재녹음 대기
  for (const [id, v] of junho) assert.equal(v.generation.voice_id, 'wTXdkXzGU9ms1BO1l9Vj', id);
  const v = read('voice.js'), at = v.indexOf('async function speakNow');
  const body = v.slice(at, v.indexOf('\n}', at));
  // speakNow: 번역 음성(브라우저) 다음, 한국어 녹음 재생 전에 stale 이면 자막 시간만 돌려준다
  assert.match(v, /export const isStale = id =>/);
  assert.ok(body.indexOf('if (isStale(id)) return est;') > body.indexOf('VHOOK.speak'));
  assert.ok(body.indexOf('if (isStale(id)) return est;') < body.indexOf('playVoice('));
  // 미리 불러오기도 건너뛴다
  assert.match(v, /if \(!i\.nofile && !isStale\(id\)\) loadVoice/);
});
