// Neemt de video-tutorial (tutorial.html) op als videobestand: tutorial.mp4 (of .webm als mp4 niet kan).
//
// Gebruik (vanuit de projectmap, met een lokale webserver op poort 5173):
//   python -m http.server 5173
//   node tools/screenshots.mjs        (eerst, als de app zichtbaar veranderd is)
//   node tools/tutorial-video.mjs [http://localhost:5173] [--lang en]
//   --lang en: de Engelse video (en/video.html, met docs/en/tutorial van node tools/screenshots.mjs --lang en) → en/tutorial.mp4
//
// De tutorial wordt in Chrome/Edge (onzichtbaar) in realtime afgespeeld en met MediaRecorder opgenomen (±1 minuut).

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { faststart } from './mp4-faststart.mjs';

const ARGS = process.argv.slice(2), EN = ARGS.includes('--lang') && ARGS[ARGS.indexOf('--lang') + 1] === 'en';
const BASE = (ARGS.find(a => /^https?:/.test(a)) || 'http://localhost:5173').replace(/\/$/, '');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', ...(EN ? ['en'] : []));   // map van het videobestand
const PORT = 9334;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
if (!exe) { console.error('Geen Chrome of Edge gevonden.'); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'mt-video-'));
const browser = spawn(exe, ['--headless=new', ...(EN ? ['--lang=en-GB', '--accept-lang=en-GB'] : ['--lang=nl-BE', '--accept-lang=nl-BE']), `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--window-size=900,1600', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let ws, nextId = 1; const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
async function evaluate(expr){
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

try {
  for (let i = 0; i < 50 && !ws; i++){
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = list.find(t => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {}
    if (!ws) await sleep(200);
  }
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)){ const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
  await send('Page.enable');
  await send('Page.navigate', { url: `${BASE}/${EN ? 'en/video.html' : 'tutorial.html'}?record=1` });
  console.log('Opnemen… (±1 minuut)');
  let info;
  for (let i = 0; i < 240; i++){
    await sleep(1000);
    info = await evaluate(`window.__video ? {type: window.__video.type, done: window.__video.done, size: window.__video.size || 0} : null`).catch(() => null);
    if (info && info.done) break;
    if (i % 10 === 9) process.stdout.write(`  ${i + 1}s\n`);
  }
  if (!info || !info.done) throw new Error('Opname niet klaar binnen de tijd');
  const total = await evaluate('window.__video.b64.length');
  let b64 = '';
  for (let p = 0; p < total; p += 1_000_000) b64 += await evaluate(`window.__video.b64.slice(${p}, ${p + 1_000_000})`);
  const ext = info.type.includes('mp4') ? 'mp4' : 'webm';
  for (const old of ['tutorial.mp4', 'tutorial.webm']) if (existsSync(join(ROOT, old))) unlinkSync(join(ROOT, old));
  let data = Buffer.from(b64, 'base64');
  // Chrome schrijft een gefragmenteerde MP4 zonder beeldduur: omzetten naar een gewone MP4 (juiste lengte, spoelen werkt)
  if (ext === 'mp4'){ const r = faststart(data); data = r.buf; console.log(`  omgezet: ${r.samples} beelden, ${r.seconds.toFixed(1)} s`); }
  writeFileSync(join(ROOT, `tutorial.${ext}`), data);
  console.log(`✔ ${EN ? 'en/' : ''}tutorial.${ext} (${info.type}, ${Math.round(data.length / 1024)} kB)`);
} catch (e) {
  console.error('Fout:', e.message); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  browser.kill(); await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
