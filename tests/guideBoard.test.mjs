// 교내 안내도 · 장소 카드 (v564): 안내도는 실제 건물 자리에서 그리고, 카드 그림은 지금 건물을 찍은 것이다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PLACES, rectOf, drawGuide } from '../guideBoard.js'; import { ZONES } from '../facilityRebuild.js'; import { NET } from '../streetPlan.js';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), game = rd('game.js'), world = rd('world.js'), html = rd('index.html'), L = ['en', 'ja', 'zh'].map(l => JSON.parse(rd(`lang/${l}.json`)));
const ctx = calls => new Proxy({ measureText: s => ({ width: String(s).length * 12 }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === 'fillText') calls.push([a[0], a[1], a[2]]); }), set: (t, k, v) => { t[k] = v; return true; } });
const size = f => { const b = fs.readFileSync(new URL('../assets/img/' + f + '.webp', import.meta.url)), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };

test('안내도 번호 1~20 이 빠짐없고, 시설 자리는 배치표와 같으며 서로 겹치지 않는다', () => {
  assert.deepEqual(PLACES.map(p => p[0]), PLACES.map((_, i) => i + 1)); const R = PLACES.map(p => [p[1], rectOf(p, ZONES, null)]);
  for (const p of PLACES) if (typeof p[3] === 'string' && !/^(main|annex)$/.test(p[3])) assert.ok(ZONES[p[3]], p[1]);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const [n, a] = R[i], [m, b] = R[j]; assert.ok(!(Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > .3 && Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1) > .3), `${n} · ${m}`); }
});
test('안내도에는 이름마다 한 번, 번호는 지도와 풀이에 한 번씩 나오고 모든 글이 네 언어로 있다', () => {
  for (const [W, H, notes] of [[1240, 800, null], [1230, 600, ['방문하신 분께', '· 문의: 본관 1층 행정실']]]) {
    const c = []; drawGuide(ctx(c), W, H, { zones: ZONES, net: NET, here: { x: 0, z: 62 }, notes }); const n = t => c.filter(q => q[0] === t).length;
    for (const p of PLACES) { assert.equal(n(p[1]), 1, p[1]); assert.equal(n(String(p[0])), 2, '번호 ' + p[0]); }
    for (const [t, x, y] of c) { assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `${t} 가 판 밖`); if (/[가-힣]/.test(t)) for (const D of L) assert.ok(D[t], t); }
  }
  for (const m of game.matchAll(/notes: \[([^\]]*방문하신 분께[^\]]*)\]/g)) for (const [, t] of m[1].matchAll(/'([^']+)'/g)) for (const D of L) assert.ok(D[t], t);
});
test('안내도는 지도 창과 정문 안내판 두 곳에서 쓰고, 옛 배치 그림은 남아 있지 않다', () => {
  assert.match(html, /<canvas id="guideMap"/); assert.equal((game.match(/drawGuide\(/g) || []).length, 2); assert.doesNotMatch(html + game + world, /map_aerial|map_floors|map_old/);
  for (const f of ['map_aerial', 'map_floors', 'map_old']) assert.ok(!fs.existsSync(new URL(`../assets/img/${f}.webp`, import.meta.url)), f);
});
test('장소 카드: 그림이 있고 가로로 넓으며, 제목과 설명이 네 언어로 있다', () => {
  const s = game.slice(game.indexOf('const CARDS = {') + 14), C = Function('return ' + s.slice(0, s.indexOf('\n};') + 2))(); assert.ok(C.aud);
  for (const [k, [img, title, text]] of Object.entries(C)) { const [w, h] = size(img); assert.ok(w >= 600 && w / h > 1.6 && w / h < 2, `${k} ${img} ${w}x${h}`); for (const t of [title, text]) for (const D of L) assert.ok(D[t] || D[t.replace(/\s*\(.*\)$/, '')], `${k} ${t}`); }
  assert.match(game, /P\.x < -96 && Math\.abs\(P\.z - 55\.6\) < 10\) k = 'westGate'/);
});
test('증거 사진 다섯 장과 복사된 종이는 저마다 그림이 있다', () => {
  const files = [...world.matchAll(/p\d: \{ img: '(\w+)'/g), ...game.matchAll(/world\.PHOTOS\.p\d = \{ img: '(\w+)'/g), ...game.matchAll(/showNote\(\{ img: '(copy_class)'/g)].map(m => m[1]); assert.equal(files.length, 6); assert.equal(new Set(files).size, 6);
  for (const f of files) { const [w] = size(f); assert.ok(w >= 600, f + ' ' + w); }
});
