// Beelden voor de rondleiding (rondleiding.html) en het losse bestand om mee te sturen.
//
// 1. Schermen maken in de blauwe Matchpuls-stijl (club 'matchtracker'), met de lokale webserver aan:
//      node tools/screenshots.mjs --club matchtracker --opp "FC De Kampioenen" --oppcolor "#fad800" --out <map>
// 2. Daarna:
//      node tools/rondleiding.mjs <map>/tutorial
//    Dat maakt docs/rondleiding/<scherm>.jpg (520 px breed, het kantinescherm 1040 px; enkel de schermen die rondleiding.html gebruikt)
//    en docs/rondleiding/matchpuls-rondleiding.html: de rondleiding als één bestand, met alle schermen erin
//    (werkt ook zonder internet; om mee te sturen naar een club).
//
// Vereist Node 22+ en Google Chrome of Microsoft Edge (geen andere bibliotheken).

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARGS = process.argv.slice(2), EN = ARGS.includes('--lang') && ARGS[ARGS.indexOf('--lang') + 1] === 'en';
const IN = ARGS.find(a => !a.startsWith('--') && a !== 'en');
if (!IN || !existsSync(IN)){ console.error('Gebruik: node tools/rondleiding.mjs <map met T…png>  (zie de uitleg bovenaan dit script)'); process.exit(1); }
// --lang en: de Engelse rondleiding (en/tour.html) → docs/en/rondleiding/ en matchpuls-tour.html
const OUT = join(ROOT, 'docs', ...(EN ? ['en'] : []), 'rondleiding'); mkdirSync(OUT, { recursive: true });
const page = readFileSync(join(ROOT, ...(EN ? ['en', 'tour.html'] : ['rondleiding.html'])), 'utf8');
const SOLO = EN ? 'matchpuls-tour.html' : 'matchpuls-rondleiding.html', SITE = EN ? 'https://matchpuls.be/en/' : 'https://matchpuls.be/';
const NAMES = [...new Set(page.match(/'T\d+[a-z]?-[a-z0-9-]+'/g).map(s => s.slice(1, -1)))];
const W = 520, Q = 0.82;

const PORT = 9336;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!exe){ console.error('Geen Chrome of Edge gevonden.'); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'mt-tour-'));
const browser = spawn(exe, ['--headless=new', ...(EN ? ['--lang=en-GB', '--accept-lang=en-GB'] : ['--lang=nl-BE', '--accept-lang=nl-BE']), `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, nextId = 1; const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });

try {
  for (let i = 0; i < 50 && !ws; i++){
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = list.find(t => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {}
    if (!ws) await sleep(200);
  }
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)){ const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
  const shots = {};
  for (const n of NAMES){
    const src = join(IN, n + '.png'); if (!existsSync(src)){ console.warn('✘ ontbreekt:', src); continue; }
    const png = 'data:image/png;base64,' + readFileSync(src).toString('base64');
    // in Chrome verkleinen en als JPEG bewaren (canvas)
    const r = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const i = new Image(); i.src = ${JSON.stringify(png)}; await i.decode();
      const c = document.createElement('canvas'); c.width = ${/kantine/.test(n) ? 2 * W : W}; c.height = Math.round(i.naturalHeight * c.width / i.naturalWidth);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', ${Q}); })()` });
    const url = r.result.value; shots[n] = url;
    writeFileSync(join(OUT, n + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    console.log('✔ docs/rondleiding/' + n + '.jpg');
  }
  // los bestand: schermen en logo erin, links naar de site
  const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'brand', 'icon-192.png')).toString('base64');
  let solo = page.replace(/const IMG = n => `[^`]*`;/, 'const SHOTS = ' + JSON.stringify(shots) + ';\nconst IMG = n => SHOTS[n];')
    .replace(/src="(\.\.\/)?brand\/icon-192\.png"/g, `src="${logo}"`)
    .replace(/<link rel="icon"[^>]*>\n?/, `<link rel="icon" href="${logo}">\n`)
    .replace(/href="(?!https?:|#|data:)([^"]+)"/g, (m, h) => `href="${new URL(h.replace(/&amp;/g, '&'), SITE).href.replace(/&/g, '&amp;')}"`)
    .replace(/<!-- los: weg -->[\s\S]*?<!-- \/los -->\n?/g, '');
  if (!solo.includes('const SHOTS')) throw new Error('IMG-regel niet gevonden in rondleiding.html');
  writeFileSync(join(OUT, SOLO), solo);
  console.log('✔ ' + SOLO + ' (' + Math.round(solo.length / 1024) + ' kB)');
} catch (e) {
  console.error('Fout:', e.message); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  browser.kill(); await sleep(400);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
