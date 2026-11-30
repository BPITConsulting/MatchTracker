// Logica van de aanmelding, los van Azure Functions zodat ze lokaal te testen is (node api/test.mjs).
// Geen externe pakketten: Node 22 heeft fetch ingebouwd.

const LIMITS = { name: 100, email: 200, phone: 40, club: 120, website: 300, message: 2000 };

/** Aanvraag nakijken en opschonen. Geeft {ok, data} of {ok:false, status, error}. */
export function validate(body, { now = Date.now() } = {}){
  if (!body || typeof body !== 'object') return fail(400, 'Ongeldige aanvraag');
  // spamval: een verborgen veld dat mensen niet zien en dus leeg laten
  if (body.website2) return fail(400, 'Ongeldige aanvraag');
  // te snel ingevuld (minder dan 3 s na het openen van de pagina): wellicht een robot
  const opened = Number(body.opened || 0);
  if (opened && now - opened < 3000) return fail(400, 'Even geduld: probeer het opnieuw');

  const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
  const data = {
    name: clean(body.name, LIMITS.name),
    email: clean(body.email, LIMITS.email).toLowerCase(),
    phone: clean(body.phone, LIMITS.phone),
    club: clean(body.club, LIMITS.club),
    website: clean(body.website, LIMITS.website),
    message: clean(body.message, LIMITS.message),
    consent: body.consent === true || body.consent === 'true' || body.consent === 'on',
  };
  if (!data.name) return fail(400, 'Vul je naam in');
  if (!/^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/i.test(data.email)) return fail(400, 'Vul een geldig e-mailadres in');
  if (!data.club) return fail(400, 'Vul de naam van de club in');
  if (data.website && !/^(https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(data.website)) return fail(400, 'Vul een geldig webadres in (bv. www.mijnclub.be)');
  if (data.website && !/^https?:\/\//i.test(data.website)) data.website = 'https://' + data.website;
  if (!data.consent) return fail(400, 'Vink aan dat je de privacyverklaring gelezen hebt');
  return { ok: true, data };
}
const fail = (status, error) => ({ ok: false, status, error });

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Mail voor de beheerder (Microsoft Graph sendMail-formaat). */
export function buildMail(d, { sender, recipient, received = new Date() }){
  const rows = [['Club', d.club], ['Website', d.website || '–'], ['Contactpersoon', d.name], ['E-mail', d.email], ['Telefoon', d.phone || '–'],
    ['Opmerking', d.message || '–'], ['Ontvangen', received.toLocaleString('nl-BE', { timeZone: 'Europe/Brussels' })]];
  const html = `<h2 style="font-family:Segoe UI,Arial,sans-serif">Nieuwe aanmelding: ${esc(d.club)}</h2>
<table style="font-family:Segoe UI,Arial,sans-serif;border-collapse:collapse">${rows.map(([k, v]) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${esc(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${
      k === 'Website' && d.website ? `<a href="${esc(d.website)}">${esc(d.website)}</a>` : esc(v)}</td></tr>`).join('')}</table>
<p style="font-family:Segoe UI,Arial,sans-serif;color:#555">Verzonden via de aanmeldpagina van de Match Tracker. Antwoorden gaat rechtstreeks naar de aanvrager.</p>`;
  return {
    message: {
      subject: `Aanmelding Match Tracker: ${d.club}`,
      body: { contentType: 'HTML', content: html },
      toRecipients: [{ emailAddress: { address: recipient } }],
      replyTo: [{ emailAddress: { address: d.email, name: d.name } }],
    },
    saveToSentItems: true,
  };
}

/** Bevestiging voor de aanvrager, in de stijl van de Match Tracker (nachtblauw, generiek logo als inline afbeelding).
 *  Bewust vaste tekst: enkel naam en club van de aanvrager worden overgenomen (ontsmet), zodat het formulier niet
 *  misbruikt kan worden om eigen tekst naar willekeurige adressen te sturen. */
export function buildConfirmation(d, { replyTo, logoBase64, site = 'https://matchtracker.bpitconsulting.be' }){
  const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const first = esc(d.name.split(/\s+/)[0] || d.name);
  // knop als tabelcel ("bulletproof"): Outlook verknoeit links met padding, rand en marge
  const btn = (href, label, primary) => { const bg = primary ? '#4fa3ff' : '#16304f', fg = primary ? '#0b1a2e' : '#ffffff';
    return `<td valign="top" style="padding:0 8px 8px 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr>
      <td align="center" bgcolor="${bg}" style="background:${bg};border-radius:10px;mso-padding-alt:12px 18px"><a href="${href}" target="_blank" style="display:inline-block;padding:12px 18px;${F};font-size:15px;font-weight:700;line-height:1.2;color:${fg};text-decoration:none;border-radius:10px">${label}</a></td></tr></table></td>`; };
  const step = (n, text) => `<tr><td valign="top" style="padding:0 12px 12px 0"><div style="width:26px;height:26px;border-radius:13px;background:#16304f;color:#ffffff;${F};font-size:13px;font-weight:800;line-height:26px;text-align:center">${n}</div></td>
      <td style="padding:2px 0 12px;${F};font-size:15px;line-height:1.5;color:#33415c">${text}</td></tr>`;
  const html = `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#eef2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
    <tr><td style="background:#10213a;padding:22px 24px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td valign="middle"><img src="cid:logo" width="56" height="56" alt="Match Tracker" style="display:block;border:0;border-radius:12px"></td>
        <td valign="middle" style="padding-left:14px"><div style="${F};font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#a9c1e0">Club aanmelden</div>
          <div style="${F};font-size:22px;font-weight:800;color:#ffffff">Match Tracker</div></td></tr></table>
    </td></tr>
    <tr><td style="height:4px;background:#4fa3ff;font-size:0;line-height:0">&nbsp;</td></tr>
    <tr><td style="padding:26px 24px 8px">
      <div style="${F};font-size:20px;font-weight:800;color:#10213a;margin:0 0 10px">Bedankt, ${first}!</div>
      <p style="${F};font-size:15px;line-height:1.6;color:#33415c;margin:0 0 18px">Je aanmelding voor <b style="color:#10213a">${esc(d.club)}</b> is goed ontvangen. We gaan met je gegevens aan de slag.</p>
      <div style="${F};font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7f9bbf;margin:0 0 10px">Wat gebeurt er nu?</div>
      <table role="presentation" cellpadding="0" cellspacing="0">
        ${step(1, 'We halen het logo en de clubkleuren op en zetten je club in de app.')}
        ${step(2, 'Je krijgt binnenkort een mail met je <b style="color:#10213a">gepersonaliseerde link</b>, in de stijl van je club.')}
        ${step(3, 'Die link deel je met je trainers. Zij zetten de app op hun beginscherm en kunnen meteen aan de slag.')}
      </table>
    </td></tr>
    <tr><td style="padding:4px 24px 24px">
      <p style="${F};font-size:15px;line-height:1.6;color:#33415c;margin:0 0 14px">Intussen al eens kijken hoe het werkt?</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${btn(site + '/tutorial.html', 'Bekijk de video-uitleg', true)}${btn(site + '/?volg=demo', 'Live voorbeeld', false)}</tr></table>
    </td></tr>
    <tr><td style="background:#f6f8fb;border-top:1px solid #e3e9f1;padding:16px 24px">
      <p style="${F};font-size:13px;line-height:1.6;color:#6b7a90;margin:0">Vragen? Antwoord gewoon op deze mail of mail naar <a href="mailto:${esc(replyTo)}" style="color:#1e63d6">${esc(replyTo)}</a>.<br>
      Je ontvangt deze mail omdat je je club aanmeldde op <a href="${site}/aanmelden.html" style="color:#1e63d6">matchtracker.bpitconsulting.be</a>. <a href="${site}/privacy.html" style="color:#1e63d6">Privacy</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
  return {
    message: {
      subject: 'Je aanmelding voor de Match Tracker is goed ontvangen',
      body: { contentType: 'HTML', content: html },
      toRecipients: [{ emailAddress: { address: d.email, name: d.name } }],
      replyTo: [{ emailAddress: { address: replyTo } }],
      attachments: logoBase64 ? [{ '@odata.type': '#microsoft.graph.fileAttachment', name: 'logo.png', contentType: 'image/png',
        contentBytes: logoBase64, contentId: 'logo', isInline: true }] : [],
    },
    saveToSentItems: true,
  };
}

/** Token via client credentials en mail versturen vanuit de (gedeelde) mailbox van de afzender. */
export async function sendMail(payload, { tenantId, clientId, clientSecret, sender }, fetchImpl = fetch){
  const tok = await fetchImpl(`https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' }),
  });
  if (!tok.ok) throw new Error('token ' + tok.status);
  const { access_token } = await tok.json();
  const r = await fetchImpl(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
    method: 'POST', headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  if (r.status !== 202) throw new Error('sendMail ' + r.status + ' ' + (await r.text()).slice(0, 300));
}

/** Eenvoudige rem per IP-adres (per instantie van de Function): max. `max` aanvragen per `windowMs`. */
export function rateLimiter(max = 5, windowMs = 60 * 60 * 1000){
  const hits = new Map();
  return (key, now = Date.now()) => {
    const list = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (list.length >= max){ hits.set(key, list); return false; }
    list.push(now); hits.set(key, list);
    if (hits.size > 5000) hits.clear();
    return true;
  };
}
