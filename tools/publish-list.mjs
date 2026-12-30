// 사이트(gh-pages)에 함께 올리는 파일 목록 files.txt 를 만든다 — 다시 온 사람이 바뀐 파일만 받게 한다 (sw.js 의 reuse 가 읽는다)
//   첫 줄: 게임 버전(version.js). 그 뒤: '/' 로 끝나는 줄은 폴더(뿌리는 '/'), 나머지는 git 파일 번호(blob SHA-1) 앞 10자리 + 파일 이름
//   번호는 지금 색인(git add/rm 까지 마친 상태)에서 읽으므로 .github/workflows/pages.yml 에서 올리지 않을 것을 뺀 다음, 커밋하기 직전에 부른다
//   게임이 부를 수 있는 종류만 담는다. index.html 은 늘 새로 받고 sw.js 는 브라우저가 따로 챙기므로 뺀다. 목록에 없는 파일은 예전처럼 받을 뿐이다
// 사용: node tools/publish-list.mjs > files.txt
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export const ID_LEN = 10, KIND = /\.(?:m?js|css|json|webmanifest|wasm|glb|gltf|bin|webp|png|jpe?g|gif|svg|ico|mp3|ogg|wav|m4a|woff2?|ttf|otf|hdr|ktx2)$/i;
/** files: [이름, 번호] → 목록 글 */
export function buildList(version, files) {
  const dirs = new Map();
  for (const [p, id] of files) {
    if (!KIND.test(p) || p === 'sw.js' || /[\x00-\x1f\x7f]/.test(p)) continue;
    const i = p.lastIndexOf('/') + 1, d = p.slice(0, i) || '/'; if (!dirs.has(d)) dirs.set(d, []); dirs.get(d).push(id.slice(0, ID_LEN) + p.slice(i));
  }
  return [String(version), ...[...dirs].flatMap(([d, l]) => [d, ...l])].join('\n') + '\n';
}
/** git ls-files -s -z 의 결과 → [이름, 번호] (이름 차례) */
export const parseIndex = t => t.split('\0').filter(Boolean).map(l => { const i = l.indexOf('\t'), [mode, id, stage] = l.slice(0, i).split(' '); return /^100/.test(mode) && stage === '0' ? [l.slice(i + 1), id] : null; }).filter(Boolean);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), v = /export const VERSION = (\d+);/.exec(fs.readFileSync(path.join(root, 'version.js'), 'utf8'))?.[1]; if (!v) throw new Error('version.js 에서 버전을 못 읽음');
  const files = parseIndex(execFileSync('git', ['-C', root, 'ls-files', '-s', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 })), t = buildList(v, files); if (t.split('\n').length < 100) throw new Error('목록이 너무 짧음'); process.stdout.write(t);
}
