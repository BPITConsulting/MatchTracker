// Controle van de vertaling (README, "Vertaling"): welke teksten hebben nog geen Engelse vertaling in taal-en.js?
//
//   node tools/vertaling.mjs           → overzicht + alle tr()-sleutels zonder vertaling (die moeten er altijd in)
//   node tools/vertaling.mjs --html    → ook de vaste tekst in de HTML van index.html zonder vertaling
//   node tools/vertaling.mjs --ongebruikt → ook vertalingen in taal-en.js die nergens meer gebruikt worden
//
// Zonder afhankelijkheden (Node 22+). Stopt met code 1 als er een tr()-sleutel zonder vertaling is, of als een vertaling
// andere plaatshouders ({n}, {p} …) heeft dan de Nederlandse tekst.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const lees = f => readFileSync(new URL(f, root), 'utf8');
const html = lees('index.html');
const ctx = { TAAL_EN: {} };
vm.runInNewContext(lees('taal-en.js'), ctx);
const EN = ctx.TAAL_EN;
const arg = new Set(process.argv.slice(2));

/* --- 1. tr('…') en tr.n(n, '…', '…') in de scripts van index.html --- */
// de tekst tussen de haakjes van elke oproep (met haakjes, strings en template literals in rekening)
function oproepen(src){
  const res = [], re = /\btr(\.n)?\(/g;
  let m;
  while ((m = re.exec(src))){
    if (/[\w$.]/.test(src[m.index - 1] || '')) continue;   // bv. attr( of x.tr(
    let i = re.lastIndex, diepte = 1, q = null;
    const start = i;
    for (; i < src.length && diepte; i++){
      const c = src[i];
      if (q){ if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === "'" || c === '"' || c === '`') q = c;
      else if (c === '(' || c === '{' || c === '[') diepte++;
      else if (c === ')' || c === '}' || c === ']') diepte--;
    }
    res.push({ n: !!m[1], args: src.slice(start, i - 1), pos: m.index });
  }
  return res;
}
// argumenten splitsen op komma's op het hoogste niveau
function splits(a){
  const out = []; let d = 0, q = null, cur = '';
  for (let i = 0; i < a.length; i++){
    const c = a[i];
    if (q){ cur += c; if (c === '\\'){ cur += a[++i]; } else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`'){ q = c; cur += c; continue; }
    if ('({['.includes(c)) d++; if (')}]'.includes(c)) d--;
    if (c === ',' && !d){ out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}
// enkel de teksten zelf, niet de vergelijkingen in een voorwaarde (tr(k === 'goal' ? 'raak' : 'mis'))
function strings(a){
  const out = []; let i = 0;
  while (i < a.length){
    const c = a[i];
    if (c === "'" || c === '"' || c === '`'){
      let j = i + 1, t = '';
      while (j < a.length && a[j] !== c){ if (a[j] === '\\'){ t += a[j + 1]; j += 2; } else t += a[j++]; }
      if (c === "'" && !/[=!]==\s*$/.test(a.slice(0, i))) out.push(t);
      i = j + 1;
    } else i++;
  }
  return out;
}
const lijn = pos => html.slice(0, pos).split('\n').length;
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const sleutels = new Map();   // tekst → eerste lijn
for (const s of scripts){
  for (const o of oproepen(s[1])){
    const a = splits(o.args), mee = o.n ? a.slice(1, 3) : a.slice(0, 1);
    for (const k of mee.flatMap(strings)) if (!sleutels.has(k)) sleutels.set(k, lijn(s.index + '<script>'.length + o.pos));
  }
}
const ph = t => [...String(t).matchAll(/\{(\w+)\}/g)].map(x => x[1]).sort().join(',');
const ontbreekt = [...sleutels].filter(([k]) => !Object.hasOwn(EN, k));
const fouteph = [...sleutels].filter(([k]) => Object.hasOwn(EN, k) && ph(k) !== ph(EN[k]));

/* --- 2. vaste tekst in de HTML (wat taalDom vertaalt) --- */
const body = html.slice(html.indexOf('<body'), html.lastIndexOf('</body>'))
  .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<svg[\s\S]*?<\/svg>/g, '');
const ent = t => t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const vast = new Set();
for (const m of body.matchAll(/>([^<]+)</g)){ const t = ent(m[1]).trim(); if (/\p{L}{2}/u.test(t)) vast.add(t); }
for (const m of body.matchAll(/\s(?:title|aria-label|placeholder|alt)="([^"]+)"/g)){ const t = ent(m[1]).trim(); if (/\p{L}{2}/u.test(t)) vast.add(t); }
// data-nt: niet vertalen (taalDom slaat die over) – eenvoudige benadering: tekst direct in een element met data-nt
for (const m of body.matchAll(/<[^>]*\sdata-nt[^>]*>([^<]+)</g)) vast.delete(ent(m[1]).trim());
const vastOntbreekt = [...vast].filter(t => !Object.hasOwn(EN, t));

/* --- verslag --- */
console.log(`taal-en.js: ${Object.keys(EN).length} vertalingen`);
console.log(`tr()-sleutels in index.html: ${sleutels.size}, zonder vertaling: ${ontbreekt.length}`);
console.log(`vaste tekst in de HTML: ${vast.size}, zonder vertaling: ${vastOntbreekt.length}${arg.has('--html') ? '' : ' (lijst: --html)'}`);
if (ontbreekt.length){ console.log('\nZonder vertaling (tr):'); ontbreekt.forEach(([k, l]) => console.log(`  ${String(l).padStart(5)}  ${JSON.stringify(k)}`)); }
if (fouteph.length){ console.log('\nAndere plaatshouders in de vertaling:'); fouteph.forEach(([k, l]) => console.log(`  ${String(l).padStart(5)}  ${JSON.stringify(k)} → ${JSON.stringify(EN[k])}`)); }
if (arg.has('--html') && vastOntbreekt.length){ console.log('\nZonder vertaling (vaste tekst in de HTML):'); vastOntbreekt.forEach(t => console.log('  ' + JSON.stringify(t))); }
if (arg.has('--ongebruikt')){
  const weg = Object.keys(EN).filter(k => !sleutels.has(k) && !vast.has(k));
  console.log(`\nNiet (meer) gebruikt in index.html: ${weg.length}`); weg.forEach(k => console.log('  ' + JSON.stringify(k)));
}
process.exit(ontbreekt.length || fouteph.length ? 1 : 0);
