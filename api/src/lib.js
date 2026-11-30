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
