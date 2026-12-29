// node tools/audit/run.mjs [pen,float,zf] : 감사를 돌려 결과를 파일(OUT)로 남긴다 (고칠 때 쓰는 도구 — 검사는 tests/overlapAudit.test.mjs)
import fs from 'node:fs'; import { mem } from './env.mjs'; import { buildSchool } from './school.mjs'; import { audit, table } from './audit.mjs';
const S = await buildSchool({ log: s => /늦은/.test(s) && console.log(s) }); if (S.warn.length) console.log(S.warn.map(w => w.slice(0, 300)).join('\n'));
const R = audit(S, { log: (s, o) => { console.log(s, mem() + 'MB'); if (process.env.OUT && o) fs.writeFileSync(process.env.OUT, JSON.stringify(o)); }, only: process.argv[2] ? process.argv[2].split(',') : null }); console.table(table(R.out)); if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(R.out));
