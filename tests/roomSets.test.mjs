import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 본관 · 별관 방 배치표 (rooms/*.js · roomSet.js, v564): 실제 buildMainBuilding() 을 지어 본다. 벽 · 문 · 겹침 · 걸어서 닿는가 · 쪽지 받침은 tools/rooms/plan.mjs 의 검사를 함께 쓴다
const { build, checkRooms, RS, RI } = await import('../tools/rooms/plan.mjs'), THREE = await import('../vendor/three.module.js');
const noop = () => {}, read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), V = /VERSION\s*=\s*['"]?(\d+)/.exec(read('version.js'))[1];
const BLD = { main: build('main'), annex: build('annex') }, D = RI.ROOM_DATA, setsOf = B => [...new Set(B.models.map(m => m.set).filter(Boolean))];
const { out, bad, warn } = checkRooms();

test('다시 꾸민 방: 본관 · 별관의 남은 방마다 배치표가 있다 · 저사양 · ?norooms 는 예전 가구 그대로', () => {
  const have = Object.fromEntries(Object.entries(BLD).map(([w, B]) => [w, setsOf(B).map(id => id.split(':')[1])]));
  for (const t of ['principal', 'meeting', 'avroom', 'counsel', 'career', 'teacher', 'nurse', 'club', 'storage', 'council', 'archive', 'library', 'study', 'computer', 'corehall', 'corridor', 'toilet']) assert.ok(have.main.some(k => k.startsWith(t)), '본관 ' + t);
  for (const t of ['dance', 'history', 'lounge', 'tech', 'math', 'english', 'prep', 'band', 'music', 'art', 'toilet']) assert.ok(have.annex.some(k => k.startsWith(t)), '별관 ' + t);
  assert.ok(out.length >= 35, '방 ' + out.length); for (const r of out) if (r.type !== 'corridor' && r.type !== 'bridge') { assert.ok(r.items.length >= 6, `${r.tag} 가구 ${r.items.length}`); assert.ok(r.spots.length >= 1, r.tag + ' 조사 자리'); }
  const old = build('annex', '?norooms'); assert.equal(setsOf(old).length, 0); assert.ok(old.models.length > 50); assert.equal(setsOf(build('main', '?noroom3d')).length, 0);
});

test('가구: 벽 · 천장 · 문 앞 · 큰 가구끼리 뚫지 않고, 조사 자리 · 옛 조사 지점에 걸어가 손이 닿으며 쪽지 밑에 받침이 있다', () => {
  assert.deepEqual(bad, []);
  const SEAT = /^(CHAIR|LCHR|PCHR|WCHR|STOOL|SCHR|OCHR)$/, seat = w => (String(w).match(/([\w/-]+)\(/g) || []).map(s => s.slice(0, -1)).filter(n => SEAT.test(n)).length, eye = warn.filter(w => !seat(w));   // 책상 밑에 밀어 넣은 의자 · 둥글게 놓은 의자는 당연히 겹친다. 남는 것 = 책상 위 물건 · 선반 안 상자
  assert.ok(eye.length < 45, '눈으로 볼 것 ' + eye.length + '\n' + eye.join('\n'));
  for (const [w, B] of Object.entries(BLD)) for (const m of B.models.filter(m => m.set && /^(fac|room|staff|bcast)\//.test(m.name))) assert.ok(fs.existsSync(new URL(`../assets/models/${m.name}.glb`, import.meta.url)), `${w} 모델 파일 ${m.name}`);
});

test('글: 네 언어가 모두 있고 금지어가 없다 · 묶음끼리 이름이 겹치지 않는다', () => {
  const own = {}; RI.PACKS.forEach((p, i) => { for (const k of ['TXT', 'MSG', 'ROOMS', 'SEARCH']) for (const n of Object.keys(p[k] || {})) { const id = k + '.' + n; assert.ok(own[id] === undefined, `${id} 이 묶음 ${own[id]} · ${i} 에 모두 있다`); own[id] = i; } });
  const sz = {}; for (const p of RI.PACKS) for (const [n, v] of Object.entries(p.SZ || {})) { assert.ok(!sz[n] || sz[n] === String(v), `크기 ${n} 이 묶음마다 다르다 ${sz[n]} · ${v}`); sz[n] = String(v); }
  const all = [...Object.entries(D.TXT), ...Object.entries(D.MSG), ...Object.entries(D.SEARCH), ...Object.entries(D.SEARCH_L)]; assert.ok(all.length > 200, '글 ' + all.length);
  for (const [k, v] of all) for (const e of Array.isArray(v[0]) ? v : [v]) { assert.equal(e.length, 4, k); assert.ok(e.every(t => typeof t === 'string' && t.length > 0), k); assert.ok(!/시신|주검|사체|1998|10년|십 년|해마다|매년|ten years|every year|毎年|每年|corpse/i.test(e.join(' ')), `${k} ${e[0]}`); }
});

test('옛 뒤지기 자리: 라벨마다 네 언어 글이 있고 조사할 수 있다', () => {
  const world = { props: [] }, labels = Object.values(BLD).flatMap(B => B.props.filter(p => p.kind === 'search').map(p => p.label)); assert.ok(labels.length >= 30, '자리 ' + labels.length);
  for (const l of labels) { assert.ok(D.SEARCH[l], '글 없음 ' + l); assert.ok(D.SEARCH_L[l], '라벨 번역 없음 ' + l); }
  assert.equal(RS.installSearch({ world, RBG: { BLD: Object.values(BLD) }, lang: () => 'en' }, D), labels.length);
  for (const p of world.props) { assert.ok(p.label && !/[가-힣]/.test(p.label), p.label); const t = p.fn(); assert.ok(t.length > 10 && !/[가-힣]/.test(t), t); assert.ok(p._rb && p._rf && p._eq); }
});

test('상호작용: 네 언어 라벨 · 두 번씩 눌러도 오류 없이 돌고, 움직임은 스스로 멈춘다', async () => {
  let lang = 'ko', total = 0; const err = [], w0 = console.warn;
  for (const [w, B] of Object.entries(BLD)) { const scene = new THREE.Scene(), by = {}; scene.add(B.root); for (const m of B.models) (by[m.name] ||= []).push(m);
    const added = Object.entries(by).map(([n, L]) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), L.length); im.name = 'RBM_' + n; L.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(m.x, m.y, m.z))); B.root.add(im); return im; });
    const world = { props: [] }, q = []; let now = 1000; console.warn = (...a) => err.push(a.join(' ').slice(0, 200));
    try { total += RS.installRoomSets({ THREE, scene, world, RBG: { BLD: [B] }, sfx: new Proxy({}, { get: () => noop }), P: { x: 0, z: 0, floor: 0, fear: 0 }, cols: [], power: () => true, lang: () => lang, raf: f => q.push(f), cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } }, D);
      await new Promise(r => setTimeout(r, 30));
      for (const p of world.props) { const lab = () => (typeof p.label === 'function' ? p.label() : p.label), l0 = lab(); for (lang of ['ko', 'en', 'ja', 'zh']) if (!lab() || /undefined|null/.test(lab())) err.push(`${w} 라벨 ${l0} ${lang}`); lang = 'ko'; assert.ok(p._rb && p._rf && p.rbY != null, l0);
        for (let i = 0; i < 2; i++) { try { const r = p.fn(p); if (/undefined|null|NaN/.test(String(r ?? ''))) err.push(`${w} ${l0} → ${r}`); } catch (e) { err.push(`${w} ${l0} ${e.message}`); } for (let k = 0; k < 40 && q.length; k++) { now += 60; for (const f of q.splice(0)) f(now); } } }
      for (let k = 0; k < 6000 && q.length; k++) { now += 100; for (const f of q.splice(0)) f(now); } if (q.length) err.push(`${w} 10분이 지나도 멈추지 않는 움직임 ${q.length}`);
    } finally { console.warn = w0; for (const im of added) B.root.remove(im); } }
  assert.deepEqual([...new Set(err)].slice(0, 20), []); assert.ok(total >= 150, '상호작용 ' + total);
});

test('게임 연결: 방 상호작용 · 뒤지기를 설치하고, 모듈 버전이 맞다', () => {
  const g = read('game.js'); assert.match(g, /installRoomSets\(\{[^\n]{0,260}ROOM_DATA\)/); assert.match(g, /installSearch\(\{[^\n]{0,200}ROOM_DATA\)/);
  for (const f of fs.readdirSync(new URL('../rooms/', import.meta.url))) for (const m of read('rooms/' + f).matchAll(/\?v=(\d+)/g)) assert.equal(m[1], V, f);
});
