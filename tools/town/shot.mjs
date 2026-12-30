// 담장 밖 동네만 작은 시험 쪽에 세워 사진을 찍는다 (게임을 띄우지 않는다 · 그래픽카드를 쓰지 않고 CPU 로 그린다)
//   node tools/town/shot.mjs <출력 폴더> <보기,보기…>   보기 이름은 scene.js 의 VIEWS · 이름 뒤 _d 는 낮 · _i 는 실내 안개(복도 창에서 볼 때). Q=mid|high|low|igpu · OLD=<예전 neighborhood2008.js> 이면 그 파일로 바꿔 그린다. 반드시 pw/lock.sh 잠금 안에서만
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const GM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), T = process.env.PW_DIR || 'C:/Users/sms93/Documents/서린고_작업도구/pw';
const { chromium } = createRequire(T + '/x.js')('playwright-core'), { memGuard } = await import('file:///' + T + '/memguard.mjs'), { nvArgs } = await import('file:///' + T + '/nvgpu.mjs');
const [OUT, want = ''] = process.argv.slice(2), W = +(process.env.W || 1280), H = +(process.env.H || 720), Q = process.env.Q || 'mid', OLD = process.env.OLD; fs.mkdirSync(OUT, { recursive: true });
const br = await chromium.launch({ headless: true, executablePath: 'C:/Users/sms93/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe', args: nvArgs({ light: true }) });
let stopped = false; const end = memGuard(() => { stopped = true; br.close().catch(() => {}); }); const kill = setTimeout(() => { stopped = true; br.close().catch(() => {}); }, 88000); kill.unref?.();
try {
  const p = await br.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => (['error', 'warning'].includes(m.type()) || /^@/.test(m.text())) && !/GL Driver|GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
  const MT = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.json': 'application/json' };
  await p.route('**/*', r => { const u = decodeURI(new URL(r.request().url()).pathname); if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/webgpu":"/vendor/three.webgpu.js","three/tsl":"/vendor/three.tsl.js"}}</script><body></body>' }); let f = GM + u; if (OLD && u === '/neighborhood2008.js') f = OLD; if (!fs.existsSync(f)) { if (!/favicon/.test(u)) console.log('404', u); return r.fulfill({ status: 404, body: '' }); } r.fulfill({ contentType: MT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('http://kit.local/'); const t0 = Date.now();
  await p.evaluate(async ([v, W, H, Q]) => { const m = await import('/tools/town/scene.js'); window.S = await m.start(v, W, H, Q); }, [want, W, H, Q]); console.log('준비', Date.now() - t0, 'ms');
  for (const k of want.split(',').filter(Boolean)) { if (stopped) break; const t = Date.now(), d = await p.evaluate(k => window.S.shot(k), k); fs.writeFileSync(`${OUT}/${k}${process.env.TAG || ''}.jpg`, Buffer.from(d.url.split(',')[1], 'base64')); console.log(k, Date.now() - t, 'ms', JSON.stringify(d.info)); }
} catch (e) { console.log(stopped ? '멈춤 (메모리 또는 시간)' : String(e).slice(0, 900)); }
clearTimeout(kill); console.log('가장 적었던 메모리', end()); if (!stopped) await br.close(); process.exit(stopped ? 3 : 0);
