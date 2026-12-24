// 이야기 정본 3판(v561) 재녹음 목록 만들기: manifest 의 stale v3 → voice/REDUB_V3.md   (node tools/redub_v3.mjs)
import fs from 'node:fs';
const m = JSON.parse(fs.readFileSync('voice/manifest.json', 'utf8')), L = Object.entries(m).filter(([, v]) => v && v.stale === 'v3'), say = t => t.replace(/\([^)]*\)/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), n = L.reduce((a, [, v]) => a + say(v.text).length, 0);
fs.writeFileSync('voice/REDUB_V3.md', `# 이야기 정본 3판 — 재녹음 목록 (v561)

- 글이 바뀐 녹음 ${L.length}줄 · ${n}자. 녹음 전까지는 소리 없이 자막만 나온다 (\`stale: "v3"\` · voice.js \`isStale\`).
- 크레딧 예상: 글자당 약 0.6 → 약 ${Math.round(n * .6 / 10) * 10} 크레딧 (한 줄 한 번 생성 · 재시도 없음). **사용자 승인 전에는 녹음하지 않는다.**

| id | 화자 | 글자 | 대사 |
|---|---|---|---|
${L.map(([id, v]) => `| \`${id}\` | ${v.spk} | ${say(v.text).length} | ${v.text.replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ')} |`).join('\n')}
`); console.log(L.length, '줄', n, '자');
