// 미니게임 화면만 따로 그려 보는 도구 (게임 전체를 띄우지 않는다 · CPU 렌더)
//   node tools/minigames/shots.mjs <나갈 폴더> <640x360,1280x720,…> [놀이,놀이…]    PW = playwright-core 가 있는 폴더, CHROME = 실행 파일   MGLANG=en 이면 번역된 화면 · UI=1.4 이면 설정의 UI 크기
//   스타일은 게임과 같은 순서로 모두 읽는다 (예전엔 index.html 안의 것만 읽어, uiDesign.css 가 덮어쓰는 부분을 놓쳤다)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
import { KINDS } from './kinds.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PW = process.env.PW || 'C:/Users/sms93/Documents/서린고_작업도구/pw';
const { chromium } = createRequire(path.join(PW, 'x.js'))('playwright-core'), { nvArgs } = await import(pathToFileURL(path.join(PW, 'nvgpu.mjs')));
const [out, sizes = '1280x720', only = ''] = process.argv.slice(2), lang = process.env.MGLANG || ''; fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), css = [...html.matchAll(/<style[^>]*>[\s\S]*?<\/style>|<link rel="stylesheet"[^>]*>/g)].map(m => m[0]).join('\n'), mg = html.match(/<div id="mg" class="overlay">.*/)[0];
const page = `<!doctype html><meta charset=utf8>${css}<body style="background:#111">${mg}</body>`, MT = { '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.css': 'text/css' };
const br = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Users/sms93/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe', args: nvArgs({ light: true }) });
try {
  const want = only ? only.split(',') : Object.keys(KINDS), parts = []; for (let i = 0; i < want.length; i += 8) parts.push(want.slice(i, i + 8));   // CPU 렌더는 화면을 닫아도 메모리를 늦게 돌려준다 → 여덟 가지마다 새 창
  for (const size of sizes.split(',')) for (const part of parts) {
    const [width, height] = size.split('x').map(Number), touch = process.env.TOUCH === '1', p = await (await br.newContext({ viewport: { width, height }, hasTouch: touch })).newPage();
    p.on('pageerror', e => console.log('ERR', size, e.message)); p.on('console', m => m.type() === 'warning' && /minigame/.test(m.text()) && console.log('WARN', m.text().slice(0, 300)));
    await p.route('**/*', r => { const u = decodeURI(new URL(r.request().url()).pathname); if (u === '/') return r.fulfill({ contentType: 'text/html', body: page }); if (u === '/audio.js') return r.fulfill({ contentType: 'text/javascript', body: 'export const sfx = new Proxy({}, { get: () => () => {} }), playVoice = () => {};' }); if (u === '/voice.js') return r.fulfill({ contentType: 'text/javascript', body: 'export const VHOOK = {}, emoFor = () => null;' }); const f = path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); r.fulfill({ contentType: MT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await p.goto('http://kit.local/'); if (process.env.UI) await p.evaluate(v => document.documentElement.style.setProperty('--ui', v), process.env.UI); if (lang) { await p.evaluate(async l => { localStorage.setItem('haegyo_set', JSON.stringify({ lang: l })); await (await import('/i18n.js')).initI18n(); }, lang); } await p.evaluate(async o => { const s = o.src.replace(/^export const KINDS/m, 'window.KINDS').replace(/^export const/mg, 'const'); (0, eval)(s); window.M = await import('/minigames.js'); }, { src: fs.readFileSync(path.join(ROOT, 'tools/minigames/kinds.mjs'), 'utf8') });
    for (const id of part) {
      const r = await p.evaluate(async ({ id, js, wait }) => { const K = window.KINDS[id]; window.M.run(K.kind || id, K.opts()).then(r => { window.LAST = r; }); await new Promise(r => setTimeout(r, 700)); if (js) { await (0, eval)(`(async()=>{${js}})()`); } await new Promise(r => setTimeout(r, wait));
        const w = document.querySelector('#mg .win').getBoundingClientRect(), o = document.getElementById('mg'); return { w: [w.left, w.top, w.right, w.bottom].map(Math.round), zoom: document.getElementById('mgBody').style.zoom || '1', heap: Math.round(performance.memory.usedJSHeapSize / 1048576), text: getComputedStyle(o).getPropertyValue('--mgt') || '1', scroll: o.scrollHeight > innerHeight + 1 || o.scrollWidth > innerWidth + 1, sh: [o.scrollWidth, o.scrollHeight] }; }, { id, js: process.env.JS || '', wait: +(process.env.WAIT || 200) });
      const bad = r.w[0] < 0 || r.w[1] < 0 || r.w[2] > width || r.w[3] > height || r.scroll; console.log(bad ? 'OVER' : 'ok', size, id, r.w.join(','), 'zoom', r.zoom, 'text', r.text, 'scroll', r.sh.join('x'), 'heap', r.heap);
      await p.screenshot({ path: path.join(out, `${id}_${size}.jpg`), type: 'jpeg', quality: 82 });
      await p.evaluate(async () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 60)); if (window.M.MG.active) { window.M.MG.win(); await new Promise(r => setTimeout(r, 900)); } });
    }
    await p.context().close();
  }
} finally { await br.close(); }
