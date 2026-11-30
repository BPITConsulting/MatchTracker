// Azure Function (Node.js, programmamodel v4): POST /api/aanmelden
// Ontvangt een aanmelding van aanmelden.html en mailt ze via Microsoft Graph vanuit de gedeelde mailbox
// (MAIL_SENDER, bv. matchtracker@bpitconsulting.be) naar MAIL_RECIPIENT (bv. hello@bpitconsulting.be),
// en stuurt de aanvrager een bevestiging in de stijl van de Match Tracker.
// Instellingen (app settings): TENANT_ID, CLIENT_ID, CLIENT_SECRET, MAIL_SENDER, MAIL_RECIPIENT, ALLOWED_ORIGINS.
import { app } from '@azure/functions';
import { readFileSync } from 'node:fs';
import { validate, buildMail, buildConfirmation, sendMail, rateLimiter } from '../lib.js';

const allowed = (process.env.ALLOWED_ORIGINS || 'https://matchtracker.bpitconsulting.be').split(',').map(s => s.trim()).filter(Boolean);
const limit = rateLimiter(5, 60 * 60 * 1000);                 // max. 5 aanmeldingen per uur per IP-adres
const confirmCap = rateLimiter(50, 24 * 60 * 60 * 1000);      // max. 50 bevestigingen per dag (tegen misbruik als mailrelais)
let logo = '';
try { logo = readFileSync(new URL('../assets/logo.png', import.meta.url)).toString('base64'); } catch {}

app.http('aanmelden', {
  methods: ['POST'],
  authLevel: 'anonymous',   // openbaar formulier; bescherming via herkomst, spamval, tijdscontrole en rem
  handler: async (request, context) => {
    const json = (status, body) => ({ status, jsonBody: body });
    const origin = request.headers.get('origin') || '';
    if (!allowed.includes(origin)) return json(403, { error: 'Niet toegelaten' });
    const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].split(':')[0].trim() || 'onbekend';
    if (!limit(ip)) return json(429, { error: 'Te veel aanvragen. Probeer het later opnieuw.' });

    let body;
    try { body = await request.json(); } catch { return json(400, { error: 'Ongeldige aanvraag' }); }
    const v = validate(body);
    if (!v.ok) return json(v.status, { error: v.error });

    const cfg = {
      tenantId: process.env.TENANT_ID, clientId: process.env.CLIENT_ID, clientSecret: process.env.CLIENT_SECRET,
      sender: process.env.MAIL_SENDER, recipient: process.env.MAIL_RECIPIENT,
    };
    if (Object.values(cfg).some(x => !x)){ context.error('Instellingen ontbreken'); return json(500, { error: 'De aanmelding kon niet verstuurd worden' }); }
    try {
      await sendMail(buildMail(v.data, cfg), cfg);
      context.log(`Aanmelding verstuurd voor club "${v.data.club}"`);
    } catch (e) {
      context.error('Versturen mislukt', e.message);
      return json(502, { error: 'De aanmelding kon niet verstuurd worden' });
    }
    // bevestiging voor de aanvrager; lukt die niet, dan is de aanmelding zelf toch binnen
    let confirmed = false;
    if (confirmCap('all')){
      try {
        await sendMail(buildConfirmation(v.data, { replyTo: cfg.recipient, logoBase64: logo }), cfg);
        confirmed = true;
      } catch (e) { context.warn('Bevestiging niet verstuurd', e.message); }
    } else context.warn('Dagmaximum bevestigingen bereikt');
    return json(200, { ok: true, confirmed });
  },
});
