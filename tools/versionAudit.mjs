// ?v= 캐시 버전 감사 — tools/bump-version.mjs 와 tests/versionConsistency.test.mjs 가 함께 쓴다.
// 규칙
//  1) 게임 파일(루트 *.js · rebuild/*.js · rooms/*.js · index.html · *.css)의 모든 <파일>?v=<숫자> 는 version.js 의 VERSION 과 같다.
//  2) 로컬 모듈(vendor/ 제외) import · import() 는 반드시 ?v=VERSION 을 붙인다 — 빠지면 업데이트 뒤 HTTP 캐시의 예전 파일과
//     새 파일이 섞이고, 같은 파일을 ?v 있이/없이 가져오면 모듈이 두 벌 실행된다(상태 · 이벤트 중복).
//  3) vendor/ 모듈은 절대 ?v 를 붙이지 않는다(같은 three.js 가 두 벌 뜨는 것 방지).
//  4) 에셋(그림 · 모델 · 소리)의 ?v= 는 게임 버전이 아니라 파일 내용 해시(sha256 앞 10자리)다 — 버전을 올릴 때마다 바뀌지 않은
//     큰 파일까지 새 주소가 되어 브라우저 캐시를 버리고 다시 받던 것을 막는다(docs/TRAFFIC_2008.md). 파일을 찾을 수 없는 주소
//     (템플릿 문자열 등)는 건드리지 않는다.
//  5) 조각으로 짓는 주소(`x/${a}.glb` · 'x/' + a)에는 ?v=<숫자> 를 붙이지 않는다 — 도구가 고칠 수 없어 옛 번호로 굳고, 서비스 워커(sw.js)는 다른 판의
//     요청으로 보아 담지 않으므로 올 때마다 다시 받는다. ?v 없이 부르면 워커가 판마다 바뀐 것만 챙긴다.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');   // fileURLToPath: Windows 에서도 C:\ 경로가 맞게
export function readVersion() { return Number(fs.readFileSync(path.join(ROOT, 'version.js'), 'utf8').match(/export const VERSION = (\d+);/)[1]); }
export function gameFiles() {
  const top = fs.readdirSync(ROOT).filter(f => /\.(js|html|css)$/.test(f) && f !== 'version.js');
  const reb = ['rebuild', 'rooms'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|html)$/.test(f)).map(f => d + '/' + f) : []);
  return [...top, ...reb];
}
const IMPORT_RE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"?]+?\.js)(\?[^'"]*)?\2/g;
const V_RE = /([A-Za-z0-9_\-./]+\.(?:js|json|css))\?v=(\d+)/g;
const ASSET_RE = /([A-Za-z0-9_\-./]+\.(?:webp|png|jpg|glb|gltf|mp3|ogg|wav))\?v=([0-9a-z]+)/g;
const hashCache = new Map();
// 에셋 내용 해시 (없는 파일이면 null). rel: 그 주소를 쓴 파일(상대 경로 해석용)
export function assetHash(rel, f, root = ROOT) {
  const cands = [path.join(root, f), path.join(root, path.dirname(rel), f)];
  for (const p of cands) {
    if (hashCache.has(p)) return hashCache.get(p);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) { const h = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 10); hashCache.set(p, h); return h; }
  }
  return null;
}
const norm = (rel, spec) => path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
// 파일 하나를 검사(fix=true 면 고친 본문도 돌려준다)
export function auditText(rel, src, ver, fix = false) {
  const issues = [], V = String(ver);
  let out = src.replace(IMPORT_RE, (m, kw, q, spec, query) => {
    if (/^vendor\//.test(norm(rel, spec))) { if (query) { issues.push(`${rel}: vendor import 에 ?v 금지: ${spec}${query}`); return kw + q + spec + q; } return m; }
    if (!query) { issues.push(`${rel}: ?v 없는 import: ${spec}`); return kw + q + spec + '?v=' + V + q; }
    const v = (query.match(/[?&]v=(\d+)/) || [])[1];
    if (v !== V) { issues.push(`${rel}: import ${spec}${query} ≠ ?v=${V}`); return kw + q + spec + '?v=' + V + q; }
    return m;
  });
  out = out.replace(V_RE, (m, f, v) => { if (v === V) return m; issues.push(`${rel}: ${f}?v=${v} ≠ ${V}`); return f + '?v=' + V; });
  out = out.replace(ASSET_RE, (m, f, v) => { const h = assetHash(rel, f); if (!h || v === h) return m; issues.push(`${rel}: ${f}?v=${v} ≠ 내용 해시 ${h}`); return f + '?v=' + h; });
  // sw.js: 본문이 버전마다 달라야 새 워커가 설치된다
  if (rel === 'sw.js') {
    const m = out.match(/const SW_BUILD = (\d+);/);
    if (!m) issues.push('sw.js: const SW_BUILD = <버전>; 없음');
    else if (m[1] !== V) { issues.push(`sw.js: SW_BUILD ${m[1]} ≠ ${V}`); out = out.replace(/const SW_BUILD = \d+;/, `const SW_BUILD = ${V};`); }
  }
  return { issues: [...new Set(issues)], out: fix ? out : src, fixed: out };
}
// 고칠 수 없이 굳은 번호 (규칙 5). src: 고칠 수 있는 것은 이미 고친 본문
export function stuckNumbers(rel, src, ver) { return [...src.matchAll(/\?v=(\d{1,6})(?![0-9A-Za-z])/g)].filter(m => Number(m[1]) !== Number(ver)).map(m => `${rel}: 굳은 번호 …${src.slice(Math.max(0, m.index - 40), m.index).replace(/\s+/g, ' ')}${m[0]} — ?v 를 떼거나 내용 해시를 붙인다`); }
// 같은 모듈을 서로 다른 주소(쿼리)로 가져오는지 — 두 벌 실행
export function duplicateInstances(files) {
  const seen = new Map(), dup = [];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const m of src.matchAll(IMPORT_RE)) {
      const abs = norm(rel, m[3]), q = m[4] || '';
      if (!seen.has(abs)) seen.set(abs, new Set()); seen.get(abs).add(q);
    }
  }
  for (const [f, qs] of seen) if (qs.size > 1) dup.push(`${f}: ${[...qs].map(q => q || '(쿼리 없음)').join(' · ')}`);
  return dup;
}
export function auditAll(fix = false, ver = readVersion()) {
  const files = gameFiles(), issues = [];
  for (const rel of files) {
    const p = path.join(ROOT, rel), src = fs.readFileSync(p, 'utf8');
    const r = auditText(rel, src, ver, fix); issues.push(...r.issues, ...stuckNumbers(rel, r.fixed, ver));
    if (fix && r.out !== src) fs.writeFileSync(p, r.out);
  }
  return { issues, duplicates: duplicateInstances(files) };
}
