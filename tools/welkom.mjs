// Welkomstmail voor een nieuwe club: de gepersonaliseerde link, in de stijl van de club (logo en clubkleur uit clubs.js).
//
// Gebruik (vanuit de projectmap):
//   node tools/welkom.mjs --club kfcheist --to jan@voorbeeld.be --naam "Jan"            voorbeeld + Outlook-concept maken
//   node tools/welkom.mjs --club kfcheist --to jan@voorbeeld.be --naam "Jan" --send     meteen versturen via Microsoft Graph
//
// Zonder --send komen er twee bestanden in _welkom/ (staat niet in git):
//   welkom-<club>.html  voorbeeld om in de browser te bekijken
//   welkom-<club>.eml   opent in Outlook als concept: afzender kiezen (matchtracker@), eventueel aanpassen, versturen
// Met --send gaat de mail vanuit MAIL_SENDER (matchtracker@) via dezelfde app registration als de Azure Function.
// De instellingen komen uit api/local.settings.json (niet in git; zie api/local.settings.example.json) of uit omgevingsvariabelen.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { sendMail } from '../api/src/lib.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://matchtracker.bpitconsulting.be';

// ---- argumenten ----
const args = {}; const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++){ const a = argv[i]; if (a.startsWith('--')){ const k = a.slice(2); args[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; } }
const fail = m => { console.error('Fout: ' + m); process.exit(1); };
if (!args.club || !args.to) fail('gebruik: node tools/welkom.mjs --club <id> --to <e-mail> [--naam <voornaam>] [--cc <e-mail>] [--send]');

// ---- club uit clubs.js (zelfde gegevens als de app) ----
const ctx = { URLSearchParams, location: { search: '' }, localStorage: { getItem: () => null } };
vm.runInNewContext(readFileSync(join(ROOT, 'clubs.js'), 'utf8') + '\nthis.CLUBS = CLUBS; this.DEFAULT_CLUB = DEFAULT_CLUB;', ctx);
const id = String(args.club).toLowerCase(), club = ctx.CLUBS[id];
if (!club) fail(`club "${args.club}" staat niet in clubs.js (wel: ${Object.keys(ctx.CLUBS).join(', ')})`);
const logoPath = join(ROOT, club.logo);
if (!/\.png$/i.test(club.logo) || !existsSync(logoPath)) fail(`het logo van de club moet een PNG zijn (${club.logo})`);
const logo = readFileSync(logoPath).toString('base64');

// ---- mail ----
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = id === ctx.DEFAULT_CLUB ? SITE + '/' : `${SITE}/?club=${id}`;
const linkText = link.replace(/^https:\/\//, '');
const q = id === ctx.DEFAULT_CLUB ? '' : `?club=${id}`;
const hi = args.naam ? `Hallo ${esc(args.naam)},` : 'Hallo,';
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const C = club.color, ON = club.on;
const step = (n, text) => `<tr><td valign="top" style="padding:0 12px 14px 0"><div style="width:26px;height:26px;border-radius:13px;background:#10213a;color:#ffffff;${F};font-size:13px;font-weight:800;line-height:26px;text-align:center">${n}</div></td>
  <td style="padding:2px 0 14px;${F};font-size:15px;line-height:1.55;color:#33415c">${text}</td></tr>`;
// Knoppen als tabelcel ("bulletproof"): Outlook verknoeit links met padding, rand en marge (vooral in een concept)
const button = (href, label, bg, fg, size = 14) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr>
  <td align="center" bgcolor="${bg}" style="background:${bg};border-radius:10px;mso-padding-alt:10px 16px"><a href="${href}" target="_blank" style="display:inline-block;padding:${size > 15 ? '14px 24px' : '10px 16px'};${F};font-size:${size}px;font-weight:700;line-height:1.2;color:${fg};text-decoration:none;border-radius:10px">${label}</a></td></tr></table>`;
// meerdere knoppen naast elkaar (smal scherm: ze lopen gewoon door op de volgende regel)
const buttonRow = list => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${list.map((b, i) =>
  `<td valign="top" style="padding:0 ${i < list.length - 1 ? 8 : 0}px 8px 0">${b}</td>`).join('')}</tr></table>`;

const subject = `Jullie Match Tracker staat klaar: ${club.name}`;
const html = `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#eef2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
    <tr><td style="background:#10213a;padding:22px 24px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td valign="middle"><img src="cid:clublogo" width="60" height="60" alt="${esc(club.name)}" style="display:block;border:0"></td>
        <td valign="middle" style="padding-left:14px"><div style="${F};font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C}">${esc(club.name)}</div>
          <div style="${F};font-size:22px;font-weight:800;color:#ffffff">Match Tracker</div></td></tr></table>
    </td></tr>
    <tr><td style="height:5px;background:${C};font-size:0;line-height:0">&nbsp;</td></tr>
    <tr><td style="padding:26px 24px 6px">
      <div style="${F};font-size:20px;font-weight:800;color:#10213a;margin:0 0 10px">${hi}</div>
      <p style="${F};font-size:15px;line-height:1.6;color:#33415c;margin:0 0 18px">De Match Tracker van <b style="color:#10213a">${esc(club.name)}</b> staat klaar, met jullie naam, logo en clubkleuren. Dit is jullie eigen link:</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:0 0 8px">
        ${button(link, 'Open de Match Tracker', C, ON, 17)}
      </td></tr><tr><td align="center" style="padding:0 0 20px">
        <div style="${F};font-size:14px;color:#33415c;background:#f1f5fa;border:1px dashed #c3d0e0;border-radius:10px;padding:10px 12px;word-break:break-all"><a href="${link}" style="color:#1e63d6;text-decoration:none">${esc(linkText)}</a></div>
      </td></tr></table>
      <div style="${F};font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7f9bbf;margin:0 0 10px">Zo begin je</div>
      <table role="presentation" cellpadding="0" cellspacing="0">
        ${step(1, 'Deel de link met je trainers, bv. in de WhatsApp-groep van de staf.')}
        ${step(2, 'Open de link op je telefoon en zet de app op je beginscherm: iPhone via <b>Deel → Zet op beginscherm</b>, Android via <b>⋮ → Toevoegen aan startscherm</b>. Het icoon en de naam van de club staan er dan meteen goed.')}
        ${step(3, 'Vul de ploegnaam aan (bv. <i>' + esc(club.team) + ' U10</i>) en eenmalig de rugnummers en namen van je spelers.')}
        ${step(4, 'Tijdens de match: tik op <b>Live delen</b> en stuur de link naar de ouders. Zij volgen mee zonder app of account.')}
      </table>
    </td></tr>
    <tr><td style="padding:2px 24px 22px">
      <p style="${F};font-size:15px;line-height:1.6;color:#33415c;margin:0 0 12px">Meer weten?</p>
      ${buttonRow([button(SITE + '/tutorial.html', 'Video-uitleg (1 min)', '#16304f', '#ffffff'), button(SITE + '/handleiding.html' + q, 'Handleiding', '#16304f', '#ffffff'),
        button(SITE + '/?volg=demo' + (q ? '&club=' + id : ''), 'Live voorbeeld', '#16304f', '#ffffff')])}
    </td></tr>
    <tr><td style="background:#f6f8fb;border-top:1px solid #e3e9f1;padding:16px 24px">
      <p style="${F};font-size:13px;line-height:1.6;color:#6b7a90;margin:0">Vragen of iets aan te passen (logo, kleuren, naam)? Antwoord gewoon op deze mail of mail naar <a href="mailto:hello@bpitconsulting.be" style="color:#1e63d6">hello@bpitconsulting.be</a>.<br>
      Tip: laat de ouders weten dat je live deelt; meer info in de <a href="${SITE}/privacy.html" style="color:#1e63d6">privacyverklaring</a>.</p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

// ---- uitvoer ----
if (!args.send){
  const out = join(ROOT, '_welkom'); mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `welkom-${id}.html`), html.replace('cid:clublogo', 'data:image/png;base64,' + logo));
  // .eml met X-Unsent: Outlook opent dit als concept dat je nog kan aanpassen en versturen
  const b = 'mt-' + Date.now().toString(36), wrap = s => s.replace(/.{1,76}/g, '$&\r\n');
  const encWord = s => '=?UTF-8?B?' + Buffer.from(s).toString('base64') + '?=';
  const eml = [`X-Unsent: 1`, `To: ${args.naam ? encWord(args.naam) + ' ' : ''}<${args.to}>`, ...(args.cc ? [`Cc: <${args.cc}>`] : []),
    `Reply-To: hello@bpitconsulting.be`, `Subject: ${encWord(subject)}`, 'MIME-Version: 1.0', `Content-Type: multipart/related; boundary="${b}"; type="text/html"`, '',
    `--${b}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap(Buffer.from(html).toString('base64')),
    `--${b}`, 'Content-Type: image/png; name="logo.png"', 'Content-Transfer-Encoding: base64', 'Content-ID: <clublogo>', 'Content-Disposition: inline; filename="logo.png"', '', wrap(logo),
    `--${b}--`, ''].join('\r\n');
  writeFileSync(join(out, `welkom-${id}.eml`), eml);
  console.log(`✔ _welkom/welkom-${id}.html  (voorbeeld)\n✔ _welkom/welkom-${id}.eml   (dubbelklik: opent in Outlook als concept)\n  Versturen via Microsoft 365: zelfde commando met --send`);
} else {
  let env = { ...process.env };
  const ls = join(ROOT, 'api', 'local.settings.json');
  if (existsSync(ls)) env = { ...JSON.parse(readFileSync(ls, 'utf8')).Values, ...env };
  const cfg = { tenantId: env.TENANT_ID, clientId: env.CLIENT_ID, clientSecret: env.CLIENT_SECRET, sender: env.MAIL_SENDER };
  if (Object.values(cfg).some(v => !v)) fail('TENANT_ID, CLIENT_ID, CLIENT_SECRET en MAIL_SENDER ontbreken (api/local.settings.json of omgevingsvariabelen)');
  await sendMail({ message: {
    subject, body: { contentType: 'HTML', content: html },
    toRecipients: [{ emailAddress: { address: args.to, ...(args.naam ? { name: String(args.naam) } : {}) } }],
    ...(args.cc ? { ccRecipients: [{ emailAddress: { address: args.cc } }] } : {}),
    replyTo: [{ emailAddress: { address: 'hello@bpitconsulting.be' } }],
    attachments: [{ '@odata.type': '#microsoft.graph.fileAttachment', name: 'logo.png', contentType: 'image/png', contentBytes: logo, contentId: 'clublogo', isInline: true }],
  }, saveToSentItems: true }, cfg);
  console.log(`✔ welkomstmail verstuurd naar ${args.to} (vanuit ${cfg.sender})`);
}
