// Maakt de beeldbestanden van het generieke logo uit brand/logo.svg:
//   brand/icon-512.png, icon-192.png, apple-touch-icon.png (180), favicon-32.png, icon-maskable-512.png
//   brand/og.png (1200 × 630): voorbeeldafbeelding bij delen via WhatsApp en andere apps
//
// Gebruik (vanuit de projectmap; geen webserver nodig): node tools/brand.mjs
// Vereist Node 22+ en Google Chrome of Microsoft Edge.

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'brand');
const svg = readFileSync(join(OUT, 'logo.svg'), 'utf8');
const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const PORT = 9335;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!exe) { console.error('Geen Chrome of Edge gevonden.'); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'kwsc-brand-'));
const browser = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let ws, nextId = 1; const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });

const page = (w, h, body) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#10213a}
  img{display:block}
</style></head><body>${body}</body></html>`;

const ASSETS = [
  ['icon-512.png', 512, 512, `<img src="${src}" width="512" height="512">`],
  ['icon-192.png', 192, 192, `<img src="${src}" width="192" height="192">`],
  ['apple-touch-icon.png', 180, 180, `<img src="${src}" width="180" height="180">`],
  ['favicon-32.png', 32, 32, `<img src="${src}" width="32" height="32">`],
  // Android "maskable": alles binnen de veilige cirkel (80 %), zodat niets wegvalt bij ronde of andere vormen
  ['icon-maskable-512.png', 512, 512, `<img src="${src}" width="410" height="410" style="margin:51px">`],
  ['og.png', 1200, 630, `<div style="display:flex;align-items:center;gap:56px;height:630px;padding:0 90px;box-sizing:border-box;
      font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#fff;background:radial-gradient(circle at 26% 50%,#16304f 0,#10213a 60%)">
      <img src="${src}" width="400" height="400" style="border-radius:84px;flex:none">
      <div><div style="font-size:92px;font-weight:800;line-height:1;letter-spacing:-1px">Match Tracker</div>
        <div style="font-size:42px;color:#a9c1e0;margin-top:22px;display:flex;align-items:center;gap:16px">
          <span style="width:22px;height:22px;border-radius:50%;background:#ff3b30;display:inline-block"></span>Volg de wedstrijd live</div>
        <div style="font-size:30px;color:#7f9bbf;margin-top:26px">Klok · score · opstelling · verslag</div></div></div>`],
];

try {
  for (let i = 0; i < 50 && !ws; i++){
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = list.find(t => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {}
    if (!ws) await sleep(200);
  }
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)){ const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
  await send('Page.enable');
  for (const [name, w, h, body] of ASSETS){
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const frameId = (await send('Page.getFrameTree')).frameTree.frame.id;
    await send('Page.setDocumentContent', { frameId, html: page(w, h, body) });
    await sleep(400);
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
    writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
    console.log('✔ brand/' + name);
  }
} catch (e) {
  console.error('Fout:', e.message); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  browser.kill(); await sleep(400);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
