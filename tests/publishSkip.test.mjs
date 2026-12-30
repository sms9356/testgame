// 사이트에 올리지 않는 파일(tools/publish-skip.mjs)이 게임이 부를 수 있는 것을 하나도 담지 않는지 — 진짜 voice.js 를 돌려 확인한다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { publishSkip, deadVoices, freeFolders, readCode, tablePieces, FOLDERS } from '../tools/publish-skip.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), read = f => fs.readFileSync(ROOT + f, 'utf8');
const code = readCode(ROOT), manifest = JSON.parse(read('voice/manifest.json')), files = fs.readdirSync(ROOT + 'voice').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
const st = await import('../story.js'), story = { LINES: st.LINES, NOTES: st.NOTES, VO: st.VO }, few = new Map([...code].filter(([f]) => /^(game|voice|i18n|story)\.js$/.test(f)));   // few: 되풀이하는 시험은 녹음에 얽힌 파일만
const dead = (o = {}) => deadVoices({ code: few, manifest, story, files, ...o });
const withCode = (f, t) => new Map(few).set(f, t), sub = (f, a, b) => { const t = code.get(f); assert.ok(t.includes(a), `${f} 에 "${a}" 가 없음`); return withCode(f, t.replace(a, () => b)); };

test('오늘의 코드를 알아본다: 폴더 다섯 · 틀 수 없는 녹음을 까닭 없이 건너뛰지 않는다', async () => {
  const r = await publishSkip(ROOT);
  assert.deepEqual(r.warn, [], 'publish-skip 이 코드를 못 알아봄 — tools/publish-skip.mjs 를 코드에 맞춘다');
  assert.deepEqual(r.folders, FOLDERS);
  for (const [id, i] of Object.entries(manifest)) if (i.stale && files.includes(id)) assert.ok(r.voices.includes(id), `자막만 나오는 줄 ${id}`);
  assert.ok(r.voices.length < files.length * .3);
});

test('진짜 voice.js 로 모든 줄을 미리 받고 말해 보아도 뺀 녹음은 부르지 않는다 · 부르는 녹음은 모두 있다', async () => {
  const skip = new Set((await dead({ code })).map(v => `voice/${v}.mp3`)), asked = new Set(), keep = { fetch: globalThis.fetch, window: globalThis.window, setTimeout: globalThis.setTimeout, localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage') };
  // 가짜 소리판: 무엇을 불러도 되는 빈 물건 (숫자로 쓰면 0)
  const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'state' ? 'running' : k === 'sampleRate' ? 100 : k === 'getChannelData' ? () => new Float32Array(400) : any(), set: () => true, apply: any, construct: any });
  globalThis.window = { AudioContext: function () { return any(); } }; Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} }, configurable: true, writable: true });
  globalThis.setTimeout = (...a) => { const t = keep.setTimeout(...a); t.unref?.(); return t; };
  globalThis.fetch = async u => { u = String(u).replace(/\?.*$/, ''); if (u === 'voice/manifest.json') return new Response(JSON.stringify(manifest)); asked.add(u); return new Response('', { status: 404 }); };
  try {
    const V = await import('../voice.js'); await V.loadManifest(); V.VHOOK.file = () => undefined;   // 한국어일 때 i18n.js 가 돌려주는 값
    // game.js 의 대사표를 그대로 만들어 진짜 registerLines 에 넣는다
    vm.runInNewContext(tablePieces(code.get('game.js')).join('\n'), { LINES: st.LINES, STORY_NOTES: st.NOTES, VO: st.VO, registerLines: V.registerLines });
    const ids = Object.keys(V.allLines()); assert.ok(ids.length > 1000 && ids.some(k => k.startsWith('note_')));
    V.preload(ids); const pre = new Set([...asked].filter(u => u.startsWith('voice/'))); asked.clear();
    for (const id of ids) { await V.speak(id, 'none', true); V.stopSpeak(); }
    const said = new Set([...asked].filter(u => u.startsWith('voice/')));
    for (const [name, set] of [['미리 받기', pre], ['말하기', said]]) {
      assert.ok(set.size > 700, `${name}: ${set.size}`);
      assert.deepEqual([...set].filter(u => skip.has(u)), [], `${name}: 뺀 녹음을 부름`);
      assert.deepEqual([...set].filter(u => manifest[u.slice(6, -4)] && !files.includes(u.slice(6, -4))), [], `${name}: 목록에 있는데 파일이 없는 녹음을 부름`);
    }
  } finally { globalThis.fetch = keep.fetch; globalThis.setTimeout = keep.setTimeout; if (keep.window === undefined) delete globalThis.window; else globalThis.window = keep.window; if (keep.localStorage) Object.defineProperty(globalThis, 'localStorage', keep.localStorage); else delete globalThis.localStorage; }
});

test('다시 녹음하면(stale 이 풀리면) 저절로 다시 올린다 · 목록에 없는 파일은 남긴다', async () => {
  const id = files.find(f => manifest[f]?.stale && !f.startsWith('note_')); assert.ok(id);
  const m = structuredClone(manifest); delete m[id].stale;
  assert.ok((await dead()).includes(id)); assert.ok(!(await dead({ manifest: m })).includes(id));
  assert.ok(!(await dead({ files: [...files, 'my_new_line'] })).includes('my_new_line'));
});

test('코드의 모양이 달라지면 녹음을 하나도 빼지 않는다', async () => {
  const no = (c, re) => assert.rejects(dead({ code: c }), re);
  await no(withCode('x.js', "new Audio('voice/intro1n.mp3')"), /따로 만듦/);
  await no(withCode('x.js', 'play(`./voice/${id}.mp3`)'), /따로 만듦/);
  await no(withCode('x.js', "const L = { spk: 'mina', audioId: 'intro1n' };"), /따로 고름/);
  await no(withCode('game.js', code.get('game.js') + "\nregisterLines({ a: { spk: 'mina', text: '가', recast: true } });"), /따로 고름/);
  await no(sub('game.js', 'const NOTE_CAST = {', 'const NOTECAST = {'), /못 찾음/);
  await no(sub('voice.js', 'export function preload(ids) {', 'export function preload(ids) { loadVoice(`voice/${ids[0]}.mp3`);'), /방식이 달라짐/);
  await assert.rejects(dead({ manifest: Object.fromEntries(Object.entries(manifest).map(([k, v]) => [k, { ...v, stale: true }])) }), /너무 많음/);
  // 멈춘 녹음을 다시 틀도록 코드가 바뀌면 그 녹음은 남는다
  const stale = files.filter(f => manifest[f]?.stale), t = await dead({ code: sub('voice.js', 'if (isStale(id)) return est;', '') });
  assert.deepEqual(t.filter(f => stale.includes(f) && !f.startsWith('note_')), []);
});

test('게임 코드가 부르는 개발용 폴더는 올린다', () => {
  assert.deepEqual(freeFolders(new Map([['a.js', "// 도면(tools/cad/a.py)\nfetch('./docs/a.json')"]])), FOLDERS.filter(f => f !== 'docs'));
  assert.deepEqual(freeFolders(new Map([['a.css', 'a{background:url(../server/a.png)}']])), FOLDERS.filter(f => f !== 'server'));
});

test('배포 단계(pages.yml): 거른 뒤에 커밋하고 민다 · 거르기가 실패해도 배포는 된다', () => {
  const y = read('.github/workflows/pages.yml'), run = y.slice(y.indexOf('git config user.name')), at = s => { const i = run.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('node tools/publish-skip.mjs') < at('--pathspec-from-file=') && at('--pathspec-from-file=') < at('git commit') && at('git commit') < at('git push --force origin HEAD:refs/heads/gh-pages'));
  for (const l of run.split('\n').filter(l => /publish-skip|pathspec-from-file/.test(l) && !/^\s*#/.test(l))) assert.match(l, /\|\| (true|echo)/, l);
});
