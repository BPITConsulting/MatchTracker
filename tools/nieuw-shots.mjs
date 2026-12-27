// Maakt de uitsnedes voor "Wat is er nieuw" (docs/nieuw/<club>/*.png en het lichte thema in docs/nieuw/<club>/licht/): per club, in de kleuren van die club,
// enkel het stuk van het scherm waar het nieuwtje over gaat. Fictieve demodata, tegenstander FC De Kampioenen (geel).
//
// Gebruik (vanuit de projectmap, met een lokale webserver op poort 5173):
//   python -m http.server 5173
//   node tools/nieuw-shots.mjs [http://localhost:5173] [--clubs kwsclauwe,kfcheist] [--nieuw] [--jobs 4]
//
//   --nieuw    enkel uitsnedes die nog niet bestaan (bij een nieuwtje: de rest blijft zoals hij is)
//   --lang en  Engelse uitsnedes in docs/nieuw/<club>/en/ (en licht/en/); nieuw.html valt terug op de Nederlandse als er geen Engelse is
//   --jobs N   aantal rondes (club × thema) tegelijk, elk in een eigen Chrome (standaard: aantal processorkernen, max. 4)
//
// Vereist Node 22+ (ingebouwde WebSocket) en Google Chrome of Microsoft Edge. Er gaat niets naar Firebase.

import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ARGS = process.argv.slice(2), opt = k => { const i = ARGS.indexOf(k); return i >= 0 ? ARGS[i + 1] : null; };
const BASE = (ARGS.find(a => /^https?:/.test(a)) || 'http://localhost:5173').replace(/\/$/, '');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = Object.keys(new Function(readFileSync(join(ROOT, 'clubs.js'), 'utf8') + '; return CLUBS;')());
const CLUBS = opt('--clubs') ? opt('--clubs').split(',') : ALL;
const OPP = 'FC De Kampioenen', OPPCOLOR = '#fad800';
const PORT = Number(opt('--port')) || 9334;
// --worker: één ronde voor het hoofdproces (zie onderaan); --theme dark|light kiest het thema van die ronde
const WORKER = ARGS.includes('--worker'), NIEUW = ARGS.includes('--nieuw'), EN = opt('--lang') === 'en';
const T = (nl, en) => EN ? en : nl;   // demotekst in de taal van de uitsnedes
const THEMES = opt('--theme') ? [opt('--theme') === 'light'] : [false, true];
const JOBS = Math.max(1, Number(opt('--jobs')) || Math.min(4, availableParallelism()));
const PARALLEL = !WORKER && JOBS > 1 && CLUBS.length * THEMES.length > 1;
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
];
const exe = BROWSERS.find(existsSync);
if (!exe) { console.error('Geen Chrome of Edge gevonden.'); process.exit(1); }

let profile, browser;
function startBrowser(){
  profile = mkdtempSync(join(tmpdir(), 'mt-nieuw-'));
  browser = spawn(exe, ['--headless=new', ...(EN ? ['--lang=en-GB', '--accept-lang=en-GB'] : ['--lang=nl-BE', '--accept-lang=nl-BE']), `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-gpu', 'about:blank'], { stdio: 'ignore', env: EN ? {...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB'} : process.env });
}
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

let OUT;
// voortgang: aantal uitsnedes per ronde (club × thema) uit dit script zelf geteld, met een schatting van de resterende tijd
const PER_ROUND = (readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/await crop\('/g) || []).length;
const TOTAL = PER_ROUND * CLUBS.length * THEMES.length, T0 = Date.now();
let done = 0;
function progress(){
  done++;
  const pct = Math.min(100, Math.round(done / TOTAL * 100)), bar = '█'.repeat(Math.round(pct / 5)).padEnd(20, '░');
  const left = Math.max(0, (Date.now() - T0) / done * (TOTAL - done) / 1000), eta = left >= 60 ? `nog ~${Math.round(left / 60)} min` : `nog ~${Math.round(left)} s`;
  return `[${bar}] ${String(pct).padStart(3)}% ${done}/${TOTAL} · ${eta} ·`;
}
// een regel per uitsnede; een worker geeft enkel de regel door, het hoofdproces zet de voortgang ervoor
const report = (sym, name) => { const line = `${sym} ${OUT.split(/[\\/]nieuw[\\/]/).pop().replace(/\\/g, '/')}/${name}`;
  console.log(WORKER ? line : `${progress()} ${line}`); };
async function crop(name, selectors, { pad = 10, maxH = 0, scroll = true } = {}){
  if (NIEUW && existsSync(join(OUT, name))) return report('·', name);   // bestaat al
  const r = await evaluate(`
    const els = ${JSON.stringify(selectors)}.flatMap(s => [...document.querySelectorAll(s)]);
    if (!els.length) return null;
    if (${scroll}){ const t = els[0].getBoundingClientRect().top + scrollY - 16; window.scrollTo(0, Math.max(0, t)); await new Promise(r => setTimeout(r, 250)); }
    const rs = els.map(e => e.getBoundingClientRect());
    const x1 = Math.min(...rs.map(b => b.left)), y1 = Math.min(...rs.map(b => b.top)), x2 = Math.max(...rs.map(b => b.right)), y2 = Math.max(...rs.map(b => b.bottom));
    return {x: x1, y: y1, w: x2 - x1, h: y2 - y1, sx: scrollX, sy: scrollY, vw: innerWidth, vh: innerHeight};`);
  if (!r) return report('✘ niet gevonden:', name);
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  const w = Math.min(r.vw - x, r.w + 2 * pad), h = Math.min(r.vh - y, maxH || Infinity, r.h + 2 * pad);
  await sleep(300);
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: x + r.sx, y: y + r.sy, width: w, height: h, scale: 1 } });
  writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
  report('✔', name);
}
const at = sec => `st.runStart = Date.now() - ${sec} * 1000; save();`;
let THEME_LIGHT = false;   // tweede ronde: alles in het lichte thema (docs/nieuw/<club>/licht/)
const LIGHT = on => `${on || THEME_LIGHT ? "document.documentElement.dataset.theme = 'light'" : 'delete document.documentElement.dataset.theme'}; applyTheme();`;

async function club(id, light){
  THEME_LIGHT = light;
  OUT = join(ROOT, 'docs', 'nieuw', id, ...(light ? ['licht'] : []), ...(EN ? ['en'] : [])); mkdirSync(OUT, { recursive: true });
  // ---- trainer ----
  await go(`${BASE}/index.html`);
  await evaluate(`localStorage.clear(); ${EN ? "localStorage.setItem('mt.lang', 'en');" : ''} ${light ? "localStorage.setItem('mt.theme', 'light');" : ''}`);
  await go(`${BASE}/index.html?club=${id}${id === 'voorbeeld' ? '&proef=30' : ''}`);   // voorbeeld is altijd verlopen; ?proef=30 laat de wedstrijd toe
  await evaluate(`window.confirm = () => true;
    Object.assign(st.setup, {team: CLUB.team + ' U10', opponent: ${JSON.stringify(OPP)}, oppColor: ${JSON.stringify(OPPCOLOR)}, weAreHome: true, periods: 4, periodMin: 15, fieldSize: 8, squadSize: 12,
      kickoff: '10:30', whenTouched: true, keeperNr: 1, players: {1:'Noah',2:'Lars',4:'Jules',5:'Mila',6:'Finn',7:'Lucas',8:'Mats',9:'Bram',10:'Emma',11:'Lotte'}});
    save(); render(); window.scrollTo(0, 0);`);
  await crop('N-thema-knop.png', ['#v-setup .brand']);
  await crop('N-naam.png', ['#v-setup .brand']);
  // banner vanuit de beheersite (fictief gepland onderhoud; even wachten zodat het echte /status-antwoord ze niet overschrijft)
  await evaluate(`await new Promise(r => setTimeout(r, 1500));
    mbData = {id: 'nieuw-shot', niveau: 'onderhoud', titel: ${JSON.stringify(T('Gepland onderhoud zondag 7/12, 8:00–8:30', 'Planned maintenance Sunday 7/12, 8:00–8:30'))}, tekst: ${JSON.stringify(T('Live delen kan dan even niet. Het bijhouden van de wedstrijd werkt gewoon.', "Sharing live won't be possible for a moment. Keeping track of the match works as usual."))},
      voor: 'trainer,ouders,dashboard', clubs: '*', van: 0, tot: Date.now() + 36e5}; localStorage.removeItem('mt.statusSeen'); renderMb(); window.scrollTo(0, 0);`);
  await crop('N-banner.png', ['#mb']);
  await evaluate(`mbData = null; renderMb();`);
  // kleur tegenstander: knop Kleur in het naamveld, met het paneel open
  await evaluate(`S().opponent = 'SV Wevelgem'; S().oppColor = '#e53935'; renderSetup(); document.querySelector('#s-opponent').scrollIntoView({block: 'center'});
    oppPop(true); await new Promise(r => setTimeout(r, 250));`);
  await crop('N-kleur.png', ['#s-opponent', '#s-oppPop'], { scroll: false, pad: 12 });
  await evaluate(`oppPop(false); S().opponent = ''; S().oppColor = THEM_COLOR; renderSetup(); window.scrollTo(0, 0);`);
  // competitie of beker (bovenaan de kaart Wedstrijd)
  await evaluate(`S().cup = true; renderSetup(); document.querySelector('#s-comp').scrollIntoView({block: 'center'}); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-beker.png', ['#s-comp'], { scroll: false, pad: 12 });
  // locatie (v192): thuis staat het terrein van de club er vanzelf (fictief adres, zoals TEST_TERREIN in de app)
  await evaluate(`localStorage.setItem('mt.terrein', JSON.stringify({[CLUB.id]: {n: 'Sportpark Voorbeeld', a: 'Sportlaan 1, 8930 Voorbeeld'}}));
    renderSetup(); document.querySelector('#s-loc').scrollIntoView({block: 'center'}); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-locatie.png', ['div#s-home', '#s-loc'], { scroll: false, pad: 12 });
  await evaluate(`S().cup = false; renderSetup(); window.scrollTo(0, 0);`);
  // meerdere ploegen: tijdelijk een tweede ploeg, daarna weer weg
  await evaluate(`const t = loadTeams(); window.__teams = JSON.stringify(t);
    t.push({id: 'tU11', short: 'U11', prefs: {...t[0].prefs, team: CLUB.team + ' U11', squadSize: 10}}); saveTeams(t); render(); openTeamSheet(); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-ploegen.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`closeSheet(); localStorage.setItem('mt.teams', window.__teams); render(); await new Promise(r => setTimeout(r, 300));
    openPlayerSheet('3'); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-rugnummer.png', ['#sheet'], { scroll: false, pad: 0 });
  // enkel het venster tonen (geen klik op Start live delen: er gaat niets naar Firebase)
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300));
    openSheet('<h3>' + sym('live') + ' ' + tr('Live link voor ouders') + '</h3><div class="sub">' + tr('Deel een link zodat andere ouders de score, de klok en alle acties live kunnen volgen. Ze kunnen niets aanpassen.') + '</div>' + liveNamesHtml());
    await new Promise(r => setTimeout(r, 400));`);
  await crop('N-live-namen.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300)); openMelden(); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-melden.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`$('#mld-tekst').value = ${JSON.stringify(T('Graag de speelminuten per speler in het verslag.', 'Please add playing time per player to the match report.'))}; $('#mld-email').value = ${JSON.stringify(T('trainer@voorbeeld.be', 'coach@example.com'))};`);
  await crop('N-melden-mail.png', ['label[for="mld-tekst"]', '#mld-tekst', '#mld-mailhint'], { scroll: false, pad: 10 });
  // taalkeuze (vraagteken → Taal · Language, of het knopje onderaan): Automatisch, Nederlands, English
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300)); openTaal(); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-taal.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300)); window.scrollTo(0, 0);`);
  await crop('N-datum.png', ['#s-date', '#s-kickoff'], { pad: 12 });
  await evaluate(`localStorage.setItem('mt.opponents', JSON.stringify([{name: ${JSON.stringify(OPP)}, color: ${JSON.stringify(OPPCOLOR)}, used: 3}, {name: 'SK Westrand', color: '#1e63d6', used: 2}, {name: 'VV Zuidhoek', color: '#2e9e4f', used: 1}]));
    const i = document.querySelector('#s-opponent'); i.value = ''; i.focus(); renderOppSug();`);
  await crop('N-tegenstanders.png', ['#s-opponent', '#s-oppSug']);
  await evaluate(`const i = document.querySelector('#s-opponent'); i.value = ${JSON.stringify(OPP)}; i.blur(); document.querySelector('#s-oppSug').hidden = true; window.scrollTo(0, 0);
    document.querySelector('#s-go').click(); await new Promise(r => setTimeout(r, 400));`);
  // ploeg verplicht (v175): welke ploeg is dit? U10 B
  await evaluate(`document.querySelector('[data-u="U10"]').click(); document.querySelector('[data-abc="B"]').click(); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-ploeg-kiezen.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`document.querySelector('#pg-ok').click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('#l-main').click(); await new Promise(r => setTimeout(r, 400));`);
  // Wie is er vandaag? (#3 en #12 zijn er niet)
  await evaluate(`[3, 12].forEach(n => document.querySelector('#sheet [data-n="' + n + '"]').click()); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-aanwezig.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`document.querySelector('#pr-ok').click(); await new Promise(r => setTimeout(r, 700));
    [1,4,5,6,7,8,10,11].forEach(n => document.querySelector('#sheet [data-n="' + n + '"]').click()); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-keeper-onthouden.png', ['#sheet .lu-pick', '#sheet .lu-hint'], { pad: 12 });   // keeper van vorige keer staat al klaar
  await evaluate(`    const pick = (id, v) => { const s = document.querySelector(id); s.value = String(v); s.dispatchEvent(new Event('change', {bubbles: true})); }; pick('#lu-gk', 1); await new Promise(r => setTimeout(r, 300));
    pick('#lu-cap', 7); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-keuzelijst.png', ['#sheet .lu-pick'], { pad: 12 });
  // keeper en kapitein even weg- en terugtikken: ze blijven aangeduid (v173)
  await evaluate(`for (const n of [1, 7, 1, 7]){ document.querySelector('#sheet .pgrid [data-n="' + n + '"]').click(); await new Promise(r => setTimeout(r, 150)); }`);
  await crop('N-keeper-kapitein.png', ['#sheet .pgrid', '#sheet .lu-pick'], { pad: 12 });
  await evaluate(`document.querySelector('[data-posopen]').click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('[data-form="3-3-1"]').click(); await new Promise(r => setTimeout(r, 300));
    document.querySelector('#sheet [data-form]').scrollIntoView({block: 'start'}); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-posities.png', ['#sheet [data-form]', '#f2b'], { pad: 10, scroll: false });
  await evaluate(`document.querySelector('#lu-ok').click();
    const log = (sec, ev) => { ${at('sec')} logEvent({...ev, ...capture()}); };
    log(250, {type:'goal', team:'us', player:'#7 Lucas', assist:'#10 Emma'});
    log(470, {type:'save', team:'us', player:'#1 Noah'});
    log(570, {type:'goal', team:'them', player:'#9'});
    log(700, {type:'yellow', team:'us', player:'#5 Mila'});
    ${at(900)} endPeriod(); await new Promise(r => setTimeout(r, 500));`);
  // wissels op het 3D-veld na het einde van een kwart (v176): Bram voor Mats, daarna geschrapt zodat de rest hetzelfde blijft
  await evaluate(`document.getElementById('toast').classList.remove('on');
    document.querySelector('[data-wf="8"]').click(); document.querySelector('[data-wb="9"]').click(); await new Promise(r => setTimeout(r, 700));`);
  await crop('N-wissel-rust.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`document.querySelector('[data-wx="0"]').click(); await new Promise(r => setTimeout(r, 200));
    document.querySelector('#ws-ok, #lu-ok').click();
    mainAction();
    const log = (sec, ev) => { ${at('sec')} logEvent({...ev, ...capture()}); };
    log(200, {type:'goal', team:'us', player:'#10 Emma', assist:'#7 Lucas'});
    ${at(504)}
    document.getElementById('toast').classList.remove('on'); window.scrollTo(0, 0);
    st.sel = 'us'; document.querySelector('#l-grid [data-type="sub"]').click(); await new Promise(r => setTimeout(r, 500));
    document.querySelector('[data-wf="8"]').click(); document.querySelector('[data-wb="9"]').click();
    document.querySelector('[data-wb="2"]').click(); document.querySelector('[data-wf="5"]').click(); await new Promise(r => setTimeout(r, 700));`);
  // meerdere wissels tegelijk tijdens het spel (v176); Annuleer, zodat de rest van de uitsnedes hetzelfde blijft
  await crop('N-wissel-veld.png', ['#sheet'], { scroll: false, pad: 0 });
  // van plaats ruilen door te slepen (v177): de invaller Bram halverwege naar de plek van Jules (gesimuleerde aanraking)
  await evaluate(`const c = el => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
    const a = document.querySelector('#wsp [data-wf="8"] .ws-ghost'), b = document.querySelector('#wsp [data-wf="4"] .ws-real'), A = c(a), B = c(b);
    const pe = (t, el, p) => el.dispatchEvent(new PointerEvent(t, {bubbles: true, clientX: p.x, clientY: p.y, pointerId: 7, pointerType: 'touch'}));
    pe('pointerdown', a, A); for (let i = 1; i <= 10; i++) pe('pointermove', a, {x: A.x + (B.x - A.x) * i / 10, y: A.y + (B.y - A.y) * i / 10});
    window.__pe = () => pe('pointerup', a, B); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-wissel-ruilen.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`window.__pe(); await new Promise(r => setTimeout(r, 300));`);
  // kapitein op de bank (v178): Lucas even naar de bank, het C-teken staat bij de bankzitters; daarna terug zoals het was
  await evaluate(`document.querySelector('#ws-skip').click(); await new Promise(r => setTimeout(r, 300));
    st.events.push({id: 'capbank', type: 'sub', team: 'us', in: '#9 Bram', out: '#7 Lucas', ...capture(), ts: Date.now()}); save(); renderLive();
    document.querySelector('#l-grid [data-type="sub"]').click(); await new Promise(r => setTimeout(r, 500));`);
  await crop('N-kapitein-bank.png', ['#sheet .ws-bank'], { scroll: false, pad: 12 });
  await evaluate(`closeSheet(); st.events = st.events.filter(e => e.id !== 'capbank'); save(); renderLive(); await new Promise(r => setTimeout(r, 300));
    st.sel = 'us'; document.querySelector('#l-grid [data-type="sub"]').click(); await new Promise(r => setTimeout(r, 400));`);
  await evaluate(`document.querySelector('#ws-skip').click(); await new Promise(r => setTimeout(r, 300)); window.scrollTo(0, 0);`);
  await crop('N-geel-veld.png', ['#l-field']);
  await crop('N-kapitein.png', ['#l-field']);
  await evaluate(`window.scrollTo(0, 0); logEvent({type:'shot', team:'us', player:'#9', ...capture()}); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-melding.png', ['#toast'], { scroll: false, pad: 0 });
  await evaluate(`document.getElementById('toast').classList.remove('on'); st.events.pop(); save(); render(); ${LIGHT(true)} window.scrollTo(0, 0);`);
  await crop('N-licht.png', ['#v-live .topbar', '#v-live .board'], { scroll: false });
  await evaluate(`${LIGHT(false)}`);
  await evaluate(`window.scrollTo(0, 0); logEvent({type:'red', team:'us', player:'#8 Mats', ...capture()}); document.getElementById('toast').classList.remove('on');
    editLineup(); await new Promise(r => setTimeout(r, 450)); document.getElementById('sheet').scrollTop = 0;`);
  await crop('N-rood.png', ['#sheet'], { scroll: false, pad: 0, maxH: 470 });
  await evaluate(`closeSheet(); st.events = st.events.filter(e => e.type !== 'red'); save(); render(); await new Promise(r => setTimeout(r, 300));`);
  const body = await evaluate(`return liveBody('demo');`);
  // Mijn wedstrijden
  await evaluate(`${at(905)} finish(); document.getElementById('toast').classList.remove('on'); await new Promise(r => setTimeout(r, 500));`);
  await crop('N-speelminuten.png', ['.card:has(#r-minutes)'], { pad: 0, maxH: 400 });
  await evaluate(`const blob = await buildResultImage(), img = new Image(); img.src = URL.createObjectURL(blob); await img.decode();
    const o = document.createElement('div'); o.id = 'shot-img'; o.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000;display:flex;align-items:flex-start;justify-content:center;padding:12px';
    img.style.cssText = 'width:100%;height:auto;border-radius:10px'; o.appendChild(img); document.body.appendChild(o); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-uitslag.png', ['#shot-img img'], { scroll: false, pad: 0 });
  await evaluate(`document.getElementById('shot-img').remove();
    const h = loadHist(), base = h[0];
    const fake = (opp, date, kick, ev) => ({id: uid() + uid(), live: null, savedAt: Date.now(), match: {...base.match, date, setup: {...base.match.setup, opponent: opp, kickoff: kick, oppColor: '#1e63d6'}, events: ev}});
    const g = (team, n) => Array.from({length: n}, (_, i) => ({id: uid(), type: 'goal', team, period: 1, sec: 60 * (i + 1), player: '', ts: i}));
    h.push(fake('SK Westrand', '2026-11-21', '11:00', [...g('us', 2), ...g('them', 2)]));
    saveHist(h); show('history');`);
  await crop('N-mijn-wedstrijden.png', ['.hm']);

  // strafschoppen na een gelijkspel in de beker (tijdelijke toestand, daarna terug)
  await evaluate(`window.__keep = JSON.stringify(st); st.setup.cup = true; st.status = 'break'; st.period = st.setup.periods;
    st.so = {n: 5, first: 'us', kicks: [{team: 'us', res: 'goal', player: '#7 Lucas', ts: 1}, {team: 'them', res: 'goal', player: '', ts: 2},
      {team: 'us', res: 'goal', player: '#10 Emma', ts: 3}, {team: 'them', res: 'miss', player: '', ts: 4}, {team: 'us', res: 'miss', player: '', ts: 5}]};
    show('live'); await new Promise(r => setTimeout(r, 400)); document.querySelector('#l-so').scrollIntoView({block: 'center'}); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-strafschoppen.png', ['#l-so'], { scroll: false, pad: 0 });
  await evaluate(`st = JSON.parse(window.__keep); save(); render();`);

  // tornooi: drie korte wedstrijden na elkaar (Volgende wedstrijd), daarna het overzicht van de dag
  await go(`${BASE}/index.html`);
  await evaluate(`localStorage.clear(); ${EN ? "localStorage.setItem('mt.lang', 'en');" : ''} ${light ? "localStorage.setItem('mt.theme', 'light');" : ''}`);
  await go(`${BASE}/index.html?club=${id}${id === 'voorbeeld' ? '&proef=30' : ''}`);
  await evaluate(`window.confirm = () => true;
    Object.assign(st.setup, {team: CLUB.team + ' U9', weAreHome: true, periods: 4, periodMin: 15, fieldSize: 5, squadSize: 8, whenTouched: true, keeperNr: 1,
      players: {1:'Noah',2:'Lars',4:'Jules',5:'Mila',6:'Finn',7:'Lucas',8:'Mats',10:'Emma'}});
    save(); render();
    document.querySelector('#s-mode [data-mode=trn]').click(); await new Promise(r => setTimeout(r, 200));
    const nm = document.querySelector('#s-trnName'); nm.value = ${JSON.stringify(T('Kersttornooi', 'Christmas tournament'))}; nm.dispatchEvent(new Event('input', {bubbles: true}));
    const op = document.querySelector('#s-opponent'); op.value = ${JSON.stringify(OPP)}; op.dispatchEvent(new Event('input', {bubbles: true}));
    document.querySelector('#s-go').click(); await new Promise(r => setTimeout(r, 300));
    if (document.querySelector('#pg-ok')){ document.querySelector('[data-u="U9"]').click(); document.querySelector('#pg-ok').click(); await new Promise(r => setTimeout(r, 300)); }   // ploeg verplicht (v175)
    closeSheet();
    window.__sim = (us, them) => { const pl = squadList().slice(0, S().fieldSize).map(q => plabel(q.num, q.name)), t0 = Date.now() - 600000;
      st.events.push({id: uid(), sys: true, type: 'period_start', period: 1, sec: 0, ts: t0});
      st.events.push({id: uid(), sys: true, type: 'lineup', start: true, period: 1, sec: 0, ts: t0 + 1, players: pl, keeper: pl[0]});
      for (let i = 0; i < us; i++) st.events.push({id: uid(), type: 'goal', team: 'us', period: 1, sec: 60 + i * 30, player: pl[1 + i % 3], assist: pl[4], ts: t0 + 10 + i});
      for (let i = 0; i < them; i++) st.events.push({id: uid(), type: 'goal', team: 'them', period: 1, sec: 200 + i * 30, ts: t0 + 50 + i});
      st.events.push({id: uid(), sys: true, type: 'period_end', period: 1, sec: S().periodMin * 60, ts: t0 + 99});
      st.status = 'paused'; st.acc = S().periodMin * 60000; finish(); };
    window.__next = async opp => { document.querySelector('#rt-next').click(); await new Promise(r => setTimeout(r, 300));
      document.querySelector('#nx-opp').value = opp; document.querySelector('#nx-go').click(); await new Promise(r => setTimeout(r, 500)); closeSheet(); };
    __sim(3, 1); await new Promise(r => setTimeout(r, 300)); await __next('SK Westrand');
    __sim(1, 1); await new Promise(r => setTimeout(r, 300)); await __next('VV Zuidhoek');
    st.events.push({id: uid(), sys: true, type: 'period_start', period: 1, sec: 0, ts: Date.now() - 240000}); st.status = 'running'; st.runStart = Date.now() - 240000; save();
    document.getElementById('toast').classList.remove('on');`);
  const trnBody = await evaluate(`return liveBody('demo');`);
  await evaluate(`st.events.pop(); st.status = 'ready'; st.runStart = null; save(); __sim(2, 0); document.getElementById('toast').classList.remove('on');
    await new Promise(r => setTimeout(r, 300)); document.querySelector('#rt-ov').click(); await new Promise(r => setTimeout(r, 450));`);
  await crop('N-tornooi.png', ['#sheet'], { scroll: false, pad: 0 });
  // v197: Volgende wedstrijd met kleur en thuis/uit; lange naam van de tegenstander over twee regels; eindrangschikking
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300)); openNextSheet(); await new Promise(r => setTimeout(r, 350));
    const o = document.querySelector('#nx-opp'); o.value = ${JSON.stringify(T('Sporting Oosterveld Noord', 'Sporting Oosterveld North'))}; o.dispatchEvent(new Event('input', {bubbles: true}));
    document.querySelector('#nx-col [data-ncol="#8e44ad"]').click(); document.querySelector('#nx-home [data-home="0"]').click(); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-volgende-wedstrijd.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`document.querySelector('#nx-go').click(); await new Promise(r => setTimeout(r, 600)); closeSheet(); document.getElementById('toast').classList.remove('on'); window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 300));`);
  await crop('N-naam-tegenstander.png', ['#v-live .board'], { scroll: false, pad: 4 });
  await evaluate(`__sim(1, 0); await new Promise(r => setTimeout(r, 300)); document.getElementById('toast').classList.remove('on');
    setTrnRank(st.trn.id, {pos: 2, of: 8}); const tt = loadTrn(); tt.closed = true; saveTrn(tt); save(); openTrnSheet(st.trn.id); await new Promise(r => setTimeout(r, 450));`);
  await crop('N-tornooi-rang.png', ['#sheet'], { scroll: false, pad: 0 });
  const trnBody2 = await evaluate(`return liveBody('demo');`);
  await evaluate(`closeSheet(); localStorage.clear(); ${EN ? "localStorage.setItem('mt.lang', 'en');" : ''} ${light ? "localStorage.setItem('mt.theme', 'light');" : ''}`);

  // Engelse handleiding (en/guide.html): bovenaan met het knopje NL en de clubstijl
  await go(`${BASE}/en/guide.html?club=${id}`);
  await evaluate(`document.querySelector('.taalbalk')?.remove(); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-handleiding-en.png', ['.top', '.brand', '.card'], { scroll: false, maxH: 520 });
  // ---- nieuw logo ----
  await go(`${BASE}/home.html`);
  await evaluate(`document.body.innerHTML = '<div id="lg" style="display:flex;align-items:center;gap:18px;padding:22px 24px;background:#10213a;width:max-content">'
    + '<img src="brand/icon-192.png" width="96" height="96" style="border-radius:50%"><b style="font:800 34px system-ui,sans-serif;color:#fff">Match<span style="color:#4fa3ff">puls</span></b></div>';
    document.body.style.background = '#10213a'; await new Promise(r => setTimeout(r, 400));`);
  await crop('N-logo.png', ['#lg'], { scroll: false, pad: 0 });

  // ---- clubdashboard (fictieve wedstrijden, zoals bij de voorbeeldclubs) ----
  await go(`${BASE}/index.html?club=${id}&live`);
  await evaluate(`${LIGHT()} dashErr = false; dashData = dashDemo(); renderDash(); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-clubdashboard.png', ['#dash .dhead', '#dash .dgrid'], { scroll: false, pad: 10 });
  await crop('N-dashboard-thema.png', ['#dash .dhead'], { scroll: false, pad: 10 });   // knop licht/donker rechtsboven
  // kantinescherm (&tv, 960×540): kolom Laatste goals (roadmap #128)
  await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 2, mobile: false });
  await go(`${BASE}/index.html?club=${id}&live&tv`);
  await evaluate(`${LIGHT()} dashErr = false; dashData = dashDemo(); dashGoalSeen = null; renderDash(); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-kantine-goals.png', ['#dash .gcol'], { scroll: false, pad: 8 });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  // ---- ouderview ----
  await go(`${BASE}/index.html?volg=demo&club=${id}`);
  await evaluate(`window.__b = ${JSON.stringify(body)};
    demoState = () => { viewerCount = 9; return {...window.__b, updated: Date.now()}; };
    document.querySelector('#w-demo').hidden = true;
    prevUsGoals = null; applyRemote(demoState(), false); document.querySelector('#w-upd').innerHTML = wUpdText(); window.scrollTo(0, 0);`);
  await crop('N-live.png', ['#v-watch .brand', '#v-watch .topbar'], { scroll: false });
  // locatie bij de ouders voor de aftrap (v192): kaart met het terrein en de knop Route
  await evaluate(`window.__b0 = window.__b; window.__b = {...window.__b, status: 'ready', period: 1, acc: 0, runStart: null, events: []};
    prevUsGoals = null; applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 300)); document.querySelector('#w-board').scrollIntoView(); await new Promise(r => setTimeout(r, 200));`);
  await crop('N-locatie-ouders.png', ['#w-board', '#w-loc'], { scroll: false });
  await evaluate(`window.__b = window.__b0; prevUsGoals = null; applyRemote(demoState(), false); window.scrollTo(0, 0);`);
  await evaluate(`playGoalFx(); await new Promise(r => setTimeout(r, 700));`);
  await crop('N-goal.png', ['#w-board'], { scroll: false });
  await evaluate(`await new Promise(r => setTimeout(r, 2600));`);
  await crop('N-verloop.png', ['#w-scorers .gs-chrono']);
  await evaluate(`const b = document.querySelector('[data-field3d]'); b.scrollIntoView(); b.click(); await new Promise(r => setTimeout(r, 2800));`);
  await crop('N-veld3d.png', ['#sheet'], { scroll: false, pad: 0 });
  await crop('N-veld-stand.png', ['#f3sb'], { scroll: false, pad: 12 });
  // goal terwijl het veld open staat: de boogbal van de assistgever naar de scoorder (halverwege de vlucht)
  await evaluate(`const lu = lineupNow(), gk = pnum(lu.keeper), of = [...lu.keys()].filter(n => n !== gk).sort((a, b) => a - b);
    const last = sortedEvents().pop() || {period: 1, sec: 0};
    window.__b0 = window.__b; window.__b = {...window.__b, events: [...window.__b.events, {id: 'ng', type: 'goal', team: 'us', player: lu.get(of[of.length - 1]),
      assist: lu.get(of[Math.floor(of.length / 2)]), period: last.period || 1, sec: (last.sec || 0) + 5, ts: Date.now()}]};
    prevUsGoals = score().us; applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 750));`);
  await crop('N-goal-veld.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`await new Promise(r => setTimeout(r, 8000)); window.__b = window.__b0; prevUsGoals = null; applyRemote(demoState(), false);`);
  // redding terwijl het veld open staat: de keeper duikt naar de bal
  await evaluate(`const lu = lineupNow(), last = sortedEvents().pop() || {period: 1, sec: 0};
    window.__b = {...window.__b, events: [...window.__b.events, {id: 'ns', type: 'save', team: 'us', player: lu.keeper, period: last.period || 1, sec: (last.sec || 0) + 5, ts: Date.now()}]};
    applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 900));`);
  await crop('N-redding-veld.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`await new Promise(r => setTimeout(r, 5500)); window.__b = window.__b0; applyRemote(demoState(), false);
    closeSheet(); await new Promise(r => setTimeout(r, 300));`);
  // reacties: emojibalk boven het eerste doelpunt (met fictieve reacties van andere ouders)
  await evaluate(`localStorage.setItem('mt.rxHint', '1');
    const g = window.__b.events.filter(canReact), codes = ['clap', 'fire', 'clap', 'love', 'clap', 'ball', 'strong'];
    window.__b = {...window.__b, rx: Object.fromEntries(g.map((e, i) => [e.id, Object.fromEntries(codes.slice(0, 3 + (i % 4)).map((c, j) => ['o' + j, c]))]))};
    applyRemote(demoState(), false);
    const el = document.querySelector('.gs-r[data-rx]'); el.scrollIntoView(); window.scrollBy(0, -90); await new Promise(r => setTimeout(r, 250));
    window.__rxid = el.dataset.rx; openRxBar(el); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-reacties.png', ['#rxbar', '.rx-lift'], { scroll: false, pad: 8 });
  await evaluate(`closeRxBar(); openRxGrid(window.__rxid); await new Promise(r => setTimeout(r, 450));`);
  await crop('N-meer-emoji.png', ['#sheet'], { scroll: false, pad: 0 });
  await evaluate(`closeSheet(); await new Promise(r => setTimeout(r, 300));`);
  // de tip zoals op een computer met muis (in de telefoonweergave van dit script geldt anders de tip voor aanraken)
  await evaluate(`localStorage.removeItem('mt.rxHint'); applyRemote(demoState(), false);
    document.querySelector('.rxh-touch').style.display = 'none'; document.querySelector('.rxh-mouse').style.display = 'inline';
    document.querySelector('#w-rxhint').scrollIntoView(); window.scrollBy(0, -20); await new Promise(r => setTimeout(r, 250));
    // een doelpunt ver genoeg onder de tip, zodat de emojibalk de tip niet bedekt
    const hb = document.querySelector('#w-rxhint').getBoundingClientRect().bottom, els = [...document.querySelectorAll('.gs-r[data-rx]')];
    const el = els.find(e => e.getBoundingClientRect().top > hb + 85) || els[els.length - 1];
    openRxBar(el); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-rechtsklik.png', ['#w-rxhint', '#rxbar', '.rx-lift'], { scroll: false, pad: 8 });
  await evaluate(`closeRxBar(); localStorage.setItem('mt.rxHint', '1'); document.querySelector('.rxh-touch').style.display = ''; document.querySelector('.rxh-mouse').style.display = ''; applyRemote(demoState(), false);`);

  await evaluate(`window.scrollTo(0, 0); window.__b = {...window.__b, events: [...window.__b.events, {id: 'n1', type: 'save', team: 'us', player: '#1 Noah', period: 2, sec: 520, ts: Date.now()}]};
    applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 400));`);
  await crop('N-ouder-melding.png', ['#toast'], { scroll: false, pad: 0 });
  await evaluate(`document.getElementById('toast').classList.remove('on');
    window.__b = {...window.__b, status: 'break', runStart: null}; applyRemote(demoState(), false); window.scrollTo(0, 0);`);
  await crop('N-rust.png', ['#v-watch .topbar', '#w-board'], { scroll: false });
  // tornooi bij de ouders: de uitslagen van de vorige wedstrijden onder de lopende wedstrijd
  await evaluate(`window.__b = ${JSON.stringify(trnBody)}; applyRemote(demoState(), false); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-tornooi-ouders.png', ['#w-trn'], { pad: 4 });
  await evaluate(`window.__b = ${JSON.stringify(trnBody2)}; applyRemote(demoState(), false); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 300));`);
  await crop('N-tornooi-afgelopen-ouders.png', ['#v-watch .brand', '#w-trn'], { scroll: false, pad: 4 });
  await evaluate(`demoState = () => null; applyRemote(null); window.scrollTo(0, 0);`);
  await crop('N-niet-gevonden.png', ['#v-watch .brand', '#v-watch .topbar'], { scroll: false });
  // live pagina: knopje Alle wedstrijden (naar het clubdashboard) onder de knoppen rechtsboven
  await crop('N-alle-wedstrijden.png', ['#v-watch .brand'], { scroll: false });
  // live pagina: Nog X live wedstrijden onder Alle wedstrijden (roadmap #119); vast op 2, zodat het bij elke club gelijk is
  await evaluate(`document.getElementById('w-dashnog').hidden = false; document.querySelector('#w-dashnog i').style.animation = 'none'; document.getElementById('w-dashnog-t').textContent = tr.n(2, 'Nog 1 live wedstrijd', 'Nog {n} live wedstrijden');`);
  await crop('N-nog-live.png', ['#v-watch .brand'], { scroll: false });
}

// Parallel: het hoofdproces verdeelt de rondes (club × thema) over JOBS workers, elk met een eigen Chrome en poort.
// Elke ronde begint met een lege localStorage in een eigen profiel, dus ze zitten elkaar niet in de weg.
async function parallel(){
  const queue = CLUBS.flatMap(id => THEMES.map(light => [id, light]));
  console.log(`${queue.length} rondes, ${Math.min(JOBS, queue.length)} tegelijk${NIEUW ? ', enkel nieuwe uitsnedes' : ''}`);
  const runOne = ([id, light], slot) => new Promise(res => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), BASE, '--worker', '--clubs', id, '--theme', light ? 'light' : 'dark',
      '--port', String(9340 + slot), ...(NIEUW ? ['--nieuw'] : []), ...(EN ? ['--lang', 'en'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '';
    child.stdout.on('data', d => { buf += d; const lines = buf.split('\n'); buf = lines.pop();
      lines.filter(Boolean).forEach(l => console.log(/^[✔✘·]/.test(l) ? `${progress()} ${l}` : l)); });
    child.on('close', code => { if (code) process.exitCode = 1; res(); });
  });
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async (_, slot) => { while (queue.length) await runOne(queue.shift(), slot); }));
  const s = Math.round((Date.now() - T0) / 1000);
  console.log(`Klaar in ${Math.floor(s / 60)} min ${s % 60} s.`);
}

if (PARALLEL) await parallel();
else {
  startBrowser();
  try {
    await connect();
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    for (const id of CLUBS) for (const light of THEMES) await club(id, light);
  } catch (e) {
    console.error('Fout:', e.message); process.exitCode = 1;
  } finally {
    try { ws && ws.close(); } catch {}
    browser.kill();
    await sleep(500);
    try { rmSync(profile, { recursive: true, force: true }); } catch {}
  }
}
