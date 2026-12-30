// 사이트(gh-pages)에 올리지 않을 파일 이름을 한 줄에 하나씩 낸다 — 저장소 main 에는 그대로 남는다
//   부르는 곳: .github/workflows/pages.yml · 시험: tests/publishSkip.test.mjs · 설명: docs/TRAFFIC_2008.md
//   · 개발용 폴더(FOLDERS): 게임 코드가 따옴표 안에서 그 폴더를 부르면 그 폴더는 올린다
//   · 틀 수 없는 녹음: 글이 바뀌어 자막만 나오는 줄(manifest 의 stale) · 새 낭독(nd_ · nv_)으로 바뀐 옛 쪽지 녹음(note_)
//     게임의 표(game.js)와 게임의 함수(voice.js registerLines · preload · speakNow)를 그대로 돌려 "모든 줄을 미리 받고 틀어도 부르지 않는 녹음"만 고른다
//     → 다시 녹음해 stale 이 풀리거나 새 줄이 생기면 저절로 올라간다
//   · 코드의 모양이 달라져 뜻을 장담할 수 없으면 녹음은 하나도 빼지 않는다(까닭은 stderr) — 덜 줄어들 뿐 게임은 그대로다
// 사용: node tools/publish-skip.mjs [저장소 폴더]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath, pathToFileURL } from 'node:url';

export const FOLDERS = ['tools', 'tests', 'docs', 'konan', 'server'];
const NOT_CODE = new Set([...FOLDERS, '.git', '.github', 'node_modules', 'vendor', 'assets', 'voice', 'desktop', 'UnrealPort']);
const lf = s => s.replace(/\r\n/g, '\n');

/** 게임이 읽는 글 파일(js · css · json · index.html) → Map(이름, 내용). 다른 html 은 개발용 미리보기(rebuild/preview.html)라 보지 않는다 */
export function readCode(root) {
  const out = new Map(), walk = d => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const p = d ? d + '/' + e.name : e.name;
      if (e.isDirectory()) { if (!NOT_CODE.has(p) && e.name !== 'node_modules') walk(p); } else if (/\.(m?js|css|json|webmanifest)$/.test(e.name) || p === 'index.html') out.set(p, lf(fs.readFileSync(path.join(root, p), 'utf8')));
    }
  };
  walk(''); return out;
}

/** 올리지 않아도 되는 폴더: 게임 코드가 따옴표 안에서 부르지 않는 것 */
export function freeFolders(code) {
  return FOLDERS.filter(f => { const re = new RegExp('(?:["\'`]|url\\()(?:\\.{0,2}/)*' + f + '/'); return ![...code.values()].some(t => re.test(t)); });
}

const cut = (t, a, b) => { const i = t.indexOf(a), e = i < 0 ? -1 : t.indexOf(b, i + a.length - 1); if (e < 0) throw new Error('코드에서 못 찾음: ' + a); return t.slice(i, e + b.length); };
const count = (t, s) => t.split(s).length - 1;

/** game.js 에서 대사표를 만드는 조각들 (파일에 있는 글 그대로) */
export function tablePieces(game) {
  return [cut(game, 'const NOTE_CAST = {', '\n};'),
    ...['const NV_SPK = ', 'for (const [k, spk] of Object.entries(NV_SPK))', 'NOTE_CAST.n_seomun_ilbo = ', 'const UNVOICED_NOTES = ', 'const ND_IDS = ', 'for (const k of ND_IDS)', 'const RECAST_LINE_KEYS = '].map(k => cut(game, k, '\n')),
    cut(game, '  const protagLines = {};', '\n  registerLines({ ...VO, ...protagLines, ...noteLines });')];
}

/** 게임이 틀 수 없는 녹음 이름들. 뜻을 장담할 수 없으면 던진다.
 *  code: readCode() · manifest: voice/manifest.json · story: { LINES, NOTES, VO } · files: voice/ 에 있는 mp3 이름(확장자 없이) */
export async function deadVoices({ code, manifest, story, files }) {
  const game = code.get('game.js'), voice = code.get('voice.js'); if (!game || !voice) throw new Error('game.js · voice.js 가 없음');
  const pieces = tablePieces(game), fn = [cut(voice, 'export function registerLines(map) {', '\n}'), cut(voice, 'export function preload(ids) {', '\n}'), cut(voice, 'export const isStale = ', ';\n'), cut(voice, 'async function speakNow(id, fx) {', '\n}')];
  // 녹음 파일 주소를 만드는 곳은 voice.js 의 preload · speakNow 둘뿐이어야 한다 (i18n.js 는 voice/<언어>/ 묶음만)
  if (count(voice, 'voice/${') !== 2 || count(fn[1], 'voice/${') !== 1 || count(fn[3], 'voice/${') !== 1) throw new Error('voice.js 가 녹음 주소를 만드는 방식이 달라짐');
  for (const [f, t] of code) {
    if (f === 'voice.js') continue;
    for (const m of t.matchAll(/["'`](?:\.{0,2}\/)*voice\/[^"'`\n]{0,40}/g)) if (f !== 'i18n.js' || !m[0].startsWith('`voice/${code}/')) throw new Error(`${f} 가 녹음 주소를 따로 만듦: ${m[0]}`);
  }
  // 어느 녹음을 쓸지 정하는 말(audioId · audioFile · recast)은 우리가 돌려 보는 조각 안에만 있어야 한다
  const rest = pieces.reduce((t, p) => t.replace(p, ''), game);
  for (const [f, t] of [...code, ['game.js', rest]]) { if (['voice.js', 'story.js', 'i18n.js'].includes(f) || (f === 'game.js' && t !== rest)) continue; const m = /\b(audioId|audioFile|recast)\b/.exec(t); if (m) throw new Error(`${f} 가 녹음을 따로 고름: ${m[1]}`); }

  const asked = new Set(), c = vm.createContext({ manifest: structuredClone(manifest), LINES: story.LINES, STORY_NOTES: story.NOTES, VO: story.VO, console,
    VS: { dub: true, engine: 'auto' }, VHOOK: { speak: () => null, file: () => undefined }, useBrowser: () => false, hasBrowserVoice: () => false, stopVoice() {}, emoFor: () => ({}), playVoice: async u => { asked.add(u); return null; }, loadVoice: u => { asked.add(u); } });
  vm.runInContext('let speechRequest = 0, playbackDone = null;\n' + cut(voice, '      for (const [k, val] of Object.entries(manifest)) {', '\n      }').replaceAll('m[val', 'manifest[val') + '\n'
    + fn.join('\n').replace(/^export /gm, '') + '\n' + pieces.join('\n'), c);
  await vm.runInContext('(async () => { const ids = Object.keys(manifest); preload(ids); for (const id of ids) await speakNow(id, "none"); })()', c);
  const live = new Set([...asked].map(u => { const m = /^voice\/([\w.-]+)\.mp3$/.exec(u); if (!m) throw new Error('모르는 녹음 주소: ' + u); return m[1]; }));

  const all = new Set(files), text = [...code.values()].join('\n');
  // 목록에 이름이 있는 파일만 고른다 — 모르는 파일은 남긴다
  const dead = files.filter(f => manifest[f] && !live.has(f) && !text.includes(f + '.mp3'));
  for (const f of dead) {   // 까닭이 분명한 것만: 이 줄이 stale 이거나, 이 줄이 지금 있는 다른 녹음을 쓴다
    const i = c.manifest[f]; if (!(i.stale || (i.audioFile && i.audioFile !== f && all.has(i.audioFile)))) throw new Error('까닭을 모르는 녹음: ' + f);
  }
  if (dead.length > files.length * .3) throw new Error(`너무 많음(${dead.length}/${files.length})`);
  return dead;
}

/** 저장소 폴더 → { folders, voices, warn } */
export async function publishSkip(root) {
  const code = readCode(root), folders = freeFolders(code), warn = FOLDERS.filter(f => !folders.includes(f)).map(f => `${f}/ 를 게임 코드가 부름 — 올린다`); let voices = [];
  try {
    const st = await import(pathToFileURL(path.join(root, 'story.js')).href), files = fs.readdirSync(path.join(root, 'voice')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
    voices = await deadVoices({ code, manifest: JSON.parse(fs.readFileSync(path.join(root, 'voice/manifest.json'), 'utf8')), story: { LINES: st.LINES, NOTES: st.NOTES, VO: st.VO }, files });
  } catch (e) { warn.push('녹음은 모두 올린다 — ' + e.message); }
  return { folders, voices, warn };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await publishSkip(path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..')));
  for (const w of r.warn) console.error((process.env.GITHUB_ACTIONS ? '::warning::' : '') + '[publish-skip] ' + w);
  console.log([...r.folders, ...r.voices.map(v => `voice/${v}.mp3`)].join('\n'));
}
