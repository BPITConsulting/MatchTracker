// Maakt de screenshots voor de README (docs/screenshots/*.png), de tutorial (docs/tutorial/) en de
// uitsnedes voor de handleiding (docs/handleiding/), allemaal met fictieve demodata en de neutrale
// testclub 'Onze club' (grijs, zie clubs.js), zodat de beelden bij elke club passen.
//
// Gebruik (vanuit de projectmap, met een lokale webserver op poort 5173):
//   python -m http.server 5173
//   node tools/screenshots.mjs [http://localhost:5173]
//
// Vereist Node 22+ (ingebouwde WebSocket) en Google Chrome of Microsoft Edge.
// Er gaat niets naar Firebase: live delen wordt niet gestart, de ouderview krijgt de data rechtstreeks.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// opties: [basisadres] [--club <id>] [--out <map>] [--lang en]
//   --club  club voor de schermen (standaard 'neutraal', grijs)
//   --out   alles in deze map i.p.v. docs/screenshots, docs/tutorial en docs/handleiding (bv. voor de homepagina)
const ARGS = process.argv.slice(2), opt = k => { const i = ARGS.indexOf(k); return i >= 0 ? ARGS[i + 1] : null; };
const BASE = (ARGS.find(a => /^https?:/.test(a)) || 'http://localhost:5173').replace(/\/$/, '');
const CLUB = opt('--club') || 'neutraal';
// --opp "naam" en --oppcolor #kleur: tegenstander in de schermen (standaard FC De Kampioenen, geel)
const OPP = opt('--opp') || 'FC De Kampioenen', OPPCOLOR = opt('--oppcolor') || '#fad800';
// --lang en: alles in het Engels (app, demodata, handleiding en/guide.html), standaard in docs/en/ (screenshots, tutorial, handleiding)
const EN = opt('--lang') === 'en';
const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const OUTROOT = opt('--out') || (EN ? join(DOCS, 'en') : null);
const OUT = OUTROOT || join(DOCS, 'screenshots');
const PORT = 9333;
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
];
const exe = BROWSERS.find(existsSync);
if (!exe) { console.error('Geen Chrome of Edge gevonden.'); process.exit(1); }
mkdirSync(OUT, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'mt-shots-'));
const browser = spawn(exe, ['--headless=new', ...(EN ? ['--lang=en-GB', '--accept-lang=en-GB'] : ['--lang=nl-BE', '--accept-lang=nl-BE']), `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-gpu', 'about:blank'], { stdio: 'ignore', env: EN ? {...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB'} : process.env });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- minimale Chrome DevTools Protocol-client ----
let ws, nextId = 1; const pending = new Map(), waiters = [];
async function connect(){
  for (let i = 0; i < 50; i++){
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const page = list.find(t => t.type === 'page'); if (page){ ws = new WebSocket(page.webSocketDebuggerUrl); break; } } catch {}
    await sleep(200);
  }
  if (!ws) throw new Error('Kon niet verbinden met de browser');
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){ const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else if (m.method) waiters.filter(w => w.method === m.method).forEach(w => { waiters.splice(waiters.indexOf(w), 1); w.res(m.params); });
  });
}
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const once = method => new Promise(res => waiters.push({ method, res }));
async function evaluate(expr){
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function go(url){ const loaded = once('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded; await sleep(600); }
async function shot(name){   // schermafbeelding van wat zichtbaar is (390 × 844, ×2)
  await sleep(450);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
  console.log('✔', name);
}

// ---- demodata (fictief) ----
const DEMO = `
  window.confirm = () => true;
  const S2 = st.setup;
  Object.assign(S2, {team:${JSON.stringify(EN ? 'Our club U10' : 'Onze club U10')}, opponent:${JSON.stringify(OPP)}, oppColor:${JSON.stringify(OPPCOLOR)}, weAreHome:true, periods:4, periodMin:15, fieldSize:8, squadSize:12,
    kickoff:'10:30', whenTouched:true, players:{1:'Noah',2:'Lars',4:'Jules',5:'Mila',6:'Finn',7:'Lucas',8:'Mats',9:'Bram',10:'Emma',11:'Lotte'}});
  const T2 = loadTeams(); T2[0].short = 'U10'; saveTeams(T2);   // korte naam op de ploegkaart
  save(); render();
`;
const at = sec => `st.runStart = Date.now() - ${sec} * 1000; save();`;

// ---- tutorial: extra schermen + tikposities (docs/tutorial/) ----
const TUT = OUTROOT ? join(OUTROOT, 'tutorial') : join(DOCS, 'tutorial');
mkdirSync(TUT, { recursive: true });
const taps = {};
async function tap(name, selector){   // middelpunt van een element in schermpixels (×2) bewaren voor de tutorial
  const p = await evaluate(`const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round((b.left + b.width / 2) * 2), y: Math.round((b.top + b.height / 2) * 2)};`);
  if (p) (taps[name] = taps[name] || []).push(p);
}
// ---- uitsnedes voor de handleiding (docs/handleiding/): enkel het relevante stuk van het scherm ----
const HAND = OUTROOT ? join(OUTROOT, 'handleiding') : join(DOCS, 'handleiding');
mkdirSync(HAND, { recursive: true });
async function crop(name, selectors, { pad = 10, maxH = 0, scroll = true } = {}){
  const r = await evaluate(`
    const els = ${JSON.stringify(selectors)}.flatMap(s => [...document.querySelectorAll(s)]);
    if (!els.length) return null;
    if (${scroll}){ const t = els[0].getBoundingClientRect().top + scrollY - 16; window.scrollTo(0, Math.max(0, t)); await new Promise(r => setTimeout(r, 250)); }
    const rs = els.map(e => e.getBoundingClientRect());
    const x1 = Math.min(...rs.map(b => b.left)), y1 = Math.min(...rs.map(b => b.top)), x2 = Math.max(...rs.map(b => b.right)), y2 = Math.max(...rs.map(b => b.bottom));
    return {x: x1, y: y1, w: x2 - x1, h: y2 - y1, sx: scrollX, sy: scrollY, vw: innerWidth, vh: innerHeight};`);
  if (!r){ console.warn('✘ niet gevonden:', name); return; }
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  const w = Math.min(r.vw - x, r.w + 2 * pad), h = Math.min(r.vh - y, maxH || Infinity, r.h + 2 * pad);
  await sleep(300);
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: x + r.sx, y: y + r.sy, width: w, height: h, scale: 1 } });
  writeFileSync(join(HAND, name), Buffer.from(data, 'base64'));
  console.log('✔ handleiding/' + name);
}
async function tshot(name){ await sleep(450); const { data } = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(TUT, name), Buffer.from(data, 'base64')); console.log('✔ tutorial/' + name); }

try {
  await connect();
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });

  // 1. instellen
  await go(`${BASE}/index.html`);
  await evaluate(`localStorage.clear();` + (EN ? `localStorage.setItem('mt.lang', 'en');` : ''));
  await go(`${BASE}/index.html?club=${CLUB}`);
  await evaluate(DEMO + `window.scrollTo(0, 0);`);
  await shot('01-instellen.png');
  await tap('T01-instellen.png', '#s-opponent'); await tap('T01-instellen.png', '#s-kickoff');
  await tshot('T01-instellen.png');

  // handleiding: eerdere tegenstanders als suggestie
  await evaluate(`localStorage.setItem('mt.opponents', JSON.stringify([{name:${JSON.stringify(OPP)}, color:${JSON.stringify(OPPCOLOR)}, used:3}, {name:'SK Westrand', color:'#1e63d6', used:2}, {name:'VV Zuidhoek', color:'#2e9e4f', used:1}]));
    const i = document.querySelector('#s-opponent'); i.value = ''; i.focus(); renderOppSug();`);
  await crop('H01-tegenstanders.png', ['label.f:has(+ .opp-wrap)', '#s-opponent', '#s-oppSug']);
  await evaluate(`const i = document.querySelector('#s-opponent'); i.value = ${JSON.stringify(OPP)}; i.blur(); document.querySelector('#s-oppSug').hidden = true; window.scrollTo(0, 0);`);

  // handleiding: meerdere ploegen (tijdelijk een tweede ploeg, daarna weer weg)
  await evaluate(`const t = loadTeams(); t.push({id:'tdemo', short:'U8', prefs:{team:${JSON.stringify(EN ? 'Our club U8' : 'Onze club U8')}, weAreHome:true, periods:4, periodMin:12, squadSize:10, fieldSize:6, players:{}}}); saveTeams(t);
    window.scrollTo(0, 0); renderSetup(); openTeamSheet(); await new Promise(r => setTimeout(r, 500));`);
  await crop('H12-ploegen.png', ['#sheetBody'], { maxH: 520, scroll: false });
  await evaluate(`closeSheet(); saveTeams(loadTeams().filter(t => t.id !== 'tdemo')); renderSetup(); await new Promise(r => setTimeout(r, 300));`);

  // tutorial: spelers invullen
  await evaluate(`window.scrollTo(0, document.querySelector('#s-nums').closest('.card').getBoundingClientRect().top + scrollY - 12);`);
  await tap('T02-spelers.png', '[data-num="7"]');
  await tshot('T02-spelers.png');

  // tutorial en handleiding: wie is er vandaag? (#2 Lars afwezig)
  await evaluate(`window.scrollTo(0, 0); document.querySelector('#s-go').click();
    if (document.querySelector('#pg-ok')){ document.querySelector('[data-u="U10"]').click(); document.querySelector('#pg-ok').click(); }   // ploeg verplicht (v175)
    document.querySelector('#l-main').click(); await new Promise(r => setTimeout(r, 400));
    document.querySelector('#sheetBody [data-n="2"]').click(); await new Promise(r => setTimeout(r, 300));`);
  await tap('T03a-aanwezig.png', '#sheetBody [data-n="2"]'); await tap('T03a-aanwezig.png', '#pr-ok');
  await tshot('T03a-aanwezig.png');
  await crop('H10-aanwezig.png', ['#sheetBody'], { maxH: 560, scroll: false });

  // tutorial: opstelling bij de aftrap
  await evaluate(`document.querySelector('#pr-ok').click(); await new Promise(r => setTimeout(r, 700));
    [1,4,5,6,7,8,10,11].forEach(n => document.querySelector('[data-n="' + n + '"]').click());
    const pick = (id, v) => { const s = document.querySelector(id); s.value = String(v); s.dispatchEvent(new Event('change', {bubbles: true})); }; pick('#lu-gk', 1); pick('#lu-cap', 10); await new Promise(r => setTimeout(r, 400));
    document.querySelector('#sheet .lu-pick').scrollIntoView({block: 'center'}); await new Promise(r => setTimeout(r, 300));`);
  await tap('T03-opstelling.png', '#lu-gk');
  await tshot('T03-opstelling.png');
  // posities op het veld (optioneel): opstelling 3-3-1
  await evaluate(`document.querySelector('[data-posopen]').click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('[data-form="3-3-1"]').click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('#sheet [data-form]').scrollIntoView({block: 'start'}); document.querySelector('#sheet').scrollTop -= 100; await new Promise(r => setTimeout(r, 300));`);
  await crop('H13-posities.png', ['#sheet [data-form]', '#f2b'], { pad: 14, scroll: false });
  await tap('T03b-posities.png', '[data-form="3-3-1"]'); await tap('T03b-posities.png', '#f2b [data-pn="11"]');
  await tshot('T03b-posities.png');
  await evaluate(`const sh = document.querySelector('#sheet'); sh.scrollTop = sh.scrollHeight; await new Promise(r => setTimeout(r, 300));`);

  // wedstrijd opbouwen: opstelling + 1e kwart + 2e kwart
  await evaluate(`
    document.querySelector('#lu-ok').click();
    const log = (sec, ev) => { ${at('sec')} logEvent({...ev, ...capture()}); };
    log(250, {type:'goal', team:'us', player:'#7 Lucas', assist:'#10 Emma'});
    log(330, {type:'corner', team:'us'});
    log(470, {type:'save', team:'us', player:'#1 Noah'});
    log(570, {type:'goal', team:'them', player:'#9'});
    log(640, {type:'yellow', team:'them', player:'#4'});
    log(700, {type:'yellow', team:'us', player:'#5 Mila'});
    ${at(900)} endPeriod(); document.querySelector('#ws-ok, #lu-ok').click();
    mainAction();
    log(60, {type:'sub', team:'us', in:'#9 Bram', out:'#8 Mats'});
    log(200, {type:'goal', team:'us', player:'#10 Emma', assist:'#7 Lucas'});
    log(410, {type:'shot', team:'them', player:'#11'});
    log(470, {type:'pen_goal', team:'us', player:'#7 Lucas'});
    ${at(504)}
    document.getElementById('toast').classList.remove('on'); window.scrollTo(0, 0);
  `);
  await shot('02-wedstrijd.png');
  await crop('H02-scorebord.png', ['#v-live .board', '#l-controls']);
  await crop('H03-acties.png', ['#l-teamseg', '#l-grid']);
  await evaluate(`window.scrollTo(0, 0);`);
  await tap('T04-wedstrijd.png', '#l-main'); await tap('T05-goal.png', '[data-type=goal]');
  await tshot('T04-wedstrijd.png');
  await tshot('T05-goal.png');

  await evaluate(`window.scrollTo(0, document.querySelector('#l-field').getBoundingClientRect().top + scrollY - 12);`);
  await shot('03-veld-doelpunten.png');
  await crop('H05-op-het-veld.png', ['#l-field']);
  await tap('T08-veld.png', '#l-field [data-lineup]');
  await tshot('T08-veld.png');

  await evaluate(`window.scrollTo(0, 0); document.querySelector('[data-type=goal]').click();`);
  await shot('04-wie-scoorde.png');
  await crop('H04-wie-scoorde.png', ['#sheetBody'], { maxH: 442, scroll: false });
  await tap('T06-wie-scoorde.png', '[data-pick="#7 Lucas"]');
  await tshot('T06-wie-scoorde.png');
  await evaluate(`document.querySelector('[data-pick="#7 Lucas"]').click();`);
  await tap('T07-assist.png', '[data-pick="#10 Emma"]');
  await tshot('T07-assist.png');
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300)); editLineup();`);
  await shot('05-opstelling.png');
  await evaluate(`closeSheet();`);

  // tutorial: live delen (zonder Firebase: dode server, niets wordt verstuurd)
  await evaluate(`LIVE.dbUrl = 'http://127.0.0.1:9'; publish = async () => {}; getToken = async () => ({id: 'demo', uid: 'demo'});
    st.live = 'demo1234567890'; setPub('ok'); viewerCount = 7; showViewerCount();
    await new Promise(r => setTimeout(r, 300)); openLiveSheet(); await new Promise(r => setTimeout(r, 500));
    document.querySelector('.linkbox').textContent = 'https://matchpuls.be/?volg=k3x9p2m7q4w8z1';`);
  await tap('T09-live-delen.png', '#lv-share');
  await crop('H06-live-delen.png', ['#sheetBody'], { maxH: 560, scroll: false });
  await tshot('T09-live-delen.png');
  await evaluate(`closeSheet(); clearTimeout(pubTimer); st.live = null; viewerCount = null; showViewerCount(); setPub('off');`);

  // data voor de ouderview (zoals de coach ze zou doorsturen)
  const body = await evaluate(`return liveBody('demo');`);

  // verslag
  await evaluate(`${at(905)} finish(); document.getElementById('toast').classList.remove('on'); window.scrollTo(0, 0);`);
  await shot('06-verslag.png');
  await tap('T12-verslag.png', '#r-pdf');
  await tshot('T12-verslag.png');
  await evaluate(`window.scrollTo(0, document.querySelector('#r-scorers').closest('.card').getBoundingClientRect().top + scrollY - 12);`);
  await shot('07-verslag-doelpunten.png');
  // tutorial: speelminuten in het verslag
  await evaluate(`window.scrollTo(0, document.querySelector('#r-minutes').closest('.card').getBoundingClientRect().top + scrollY - 12);`);
  await tshot('T12a-speelminuten.png');
  // tutorial en handleiding: uitslag als afbeelding (de echte afbeelding, getoond over het verslag)
  await evaluate(`window.scrollTo(0, 0); const blob = await buildResultImage(), url = URL.createObjectURL(blob);
    const o = document.createElement('div'); o.id = 'demo-img';
    o.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px';
    o.innerHTML = '<img src="' + url + '" style="width:100%;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.6)"><div style="color:#ddd;font:600 15px system-ui">${EN ? 'Ready to share via WhatsApp, Signal, email …' : 'Klaar om te delen via WhatsApp, Signal, mail …'}</div>';
    document.body.appendChild(o); await new Promise(r => setTimeout(r, 600));`);
  await tshot('T12b-uitslag.png');
  await crop('H11-uitslag.png', ['#demo-img img'], { pad: 0, scroll: false });
  await evaluate(`document.getElementById('demo-img').remove();`);

  // tutorial: Mijn wedstrijden (met twee extra fictieve wedstrijden in de lijst)
  await evaluate(`
    const h = loadHist(), base = h[0];
    const fake = (opp, date, kick, ev) => ({id: uid() + uid(), live: null, savedAt: Date.now(),
      match: {...base.match, date, setup: {...base.match.setup, opponent: opp, kickoff: kick, oppColor: '#1e63d6'}, events: ev}});
    const g = (team, n) => Array.from({length: n}, (_, i) => ({id: uid(), type: 'goal', team, period: 1, sec: 60 * (i + 1), player: '', ts: i}));
    h.push(fake('SK Westrand', '2026-11-21', '11:00', [...g('us', 2), ...g('them', 2)]), fake('VV Zuidhoek', '2026-11-14', '10:00', [...g('us', 4), ...g('them', 1)]));
    saveHist(h); show('history');`);
  await tap('T13-mijn-wedstrijden.png', '.hm');
  await tshot('T13-mijn-wedstrijden.png');
  await crop('H09-mijn-wedstrijden.png', ['.hm']);

  // ouderview (zonder Firebase: data rechtstreeks)
  // ?volg=demo start het live voorbeeld zonder Firebase; we vervangen de demo-stand door onze eigen wedstrijd
  await go(`${BASE}/index.html?volg=demo&club=${CLUB}`);
  await evaluate(`
    const body = ${JSON.stringify(body)};
    demoState = () => { viewerCount = 9; return {...body, updated: Date.now()}; };
    document.querySelector('#w-demo').hidden = true;
    prevUsGoals = null; applyRemote(demoState(), false); document.querySelector('#w-upd').innerHTML = wUpdText();
    window.scrollTo(0, 0);
  `);
  await shot('08-ouderview.png');
  await crop('H07-ouder-scorebord.png', ['#v-watch .topbar', '#w-board'], { scroll: false });
  await tshot('T10-ouderview.png');
  await evaluate(`playGoalFx(); await new Promise(r => setTimeout(r, 700));`);
  await sleep(0);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, '09-ouderview-goal.png'), Buffer.from(data, 'base64')); console.log('✔ 09-ouderview-goal.png');
  writeFileSync(join(TUT, 'T11-goal.png'), Buffer.from(data, 'base64')); console.log('✔ tutorial/T11-goal.png');
  await evaluate(`await new Promise(r => setTimeout(r, 2600)); window.scrollTo(0, document.querySelector('#w-scorers').closest('.card').getBoundingClientRect().top + scrollY - 12);`);
  await shot('10-ouderview-verloop.png');
  await crop('H08-verloop.png', ['#w-scorers .gs-chrono']);
  await evaluate(`const b = document.querySelector('[data-field3d]'); b.scrollIntoView({block: 'center'}); b.click(); await new Promise(r => setTimeout(r, 2800));`);
  await crop('H14-veld3d.png', ['#sheet'], { pad: 0, scroll: false });
  await tshot('T10b-veld3d.png');
  // goal terwijl het veld open staat: boogbal van de assistgever naar de scoorder (voor de rondleiding)
  await evaluate(`const lu = lineupNow(), gk = pnum(lu.keeper), of = [...lu.keys()].filter(n => n !== gk).sort((a, b) => a - b);
    const last = sortedEvents().pop() || {period: 1, sec: 0}, b0 = demoState();
    window.__b1 = {...b0, events: [...b0.events, {id: 'tg', type: 'goal', team: 'us', player: lu.get(of[of.length - 1]), assist: lu.get(of[Math.floor(of.length / 2)]),
      period: last.period || 1, sec: (last.sec || 0) + 5, ts: Date.now()}]};
    demoState = () => ({...window.__b1, updated: Date.now()}); prevUsGoals = score().us; applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 380));`);
  await tshot('T10c-goal-veld.png');
  await evaluate(`await new Promise(r => setTimeout(r, 6000)); closeSheet(); await new Promise(r => setTimeout(r, 300));`);

  // clubdashboard: de voorbeeldwedstrijden van de testclub, zonder de melding "Voorbeeld"
  const noNote = `const s = document.createElement('style'); s.textContent = '.dash .dnote{display:none} .dash i{animation:none!important}'; document.head.append(s); window.scrollTo(0, 0);`;
  await go(`${BASE}/index.html?club=${CLUB}&live`);
  await evaluate(noNote + ` await new Promise(r => setTimeout(r, 400));`);
  await tap('T14-clubdashboard.png', '#dash .dgrid > :first-child');
  await tshot('T14-clubdashboard.png');
  await crop('H15-clubdashboard.png', ['#dash .dhead', '#dash .dgrid > :first-child'], { scroll: false });
  // doorgeklikt vanuit het dashboard: live pagina met de knop terug
  await go(`${BASE}/index.html?volg=demo&club=${CLUB}&van=dashboard`);
  await evaluate(`
    const body = ${JSON.stringify(body)};
    demoState = () => { viewerCount = 9; return {...body, updated: Date.now()}; };
    document.querySelector('#w-demo').hidden = true;
    prevUsGoals = null; applyRemote(demoState(), false); document.querySelector('#w-upd').innerHTML = wUpdText();
    window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 300)); document.getElementById('toast').classList.remove('on');
  `);
  await tshot('T14b-dashboard-volg.png');
  // kantinescherm (16:9, voor de rondleiding)
  await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 2, mobile: false });
  await go(`${BASE}/index.html?club=${CLUB}&live&tv`);
  await evaluate(noNote + ` await new Promise(r => setTimeout(r, 400));`);
  await tshot('T14c-kantine.png');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  // handleiding
  await go(`${BASE}/${EN ? 'en/guide.html' : 'handleiding.html'}?club=${CLUB}`);
  await shot('11-handleiding.png');

  writeFileSync(join(TUT, 'taps.json'), JSON.stringify(taps, null, 1)); console.log('✔ tutorial/taps.json');
} catch (e) {
  console.error('Fout:', e.message); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  browser.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
