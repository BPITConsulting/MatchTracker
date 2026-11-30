// Azure Function (Node.js, programmamodel v4): POST /api/aanmelden
// Ontvangt een aanmelding van aanmelden.html en mailt ze via Microsoft Graph vanuit de gedeelde mailbox
// (MAIL_SENDER, bv. matchtracker@bpitconsulting.be) naar MAIL_RECIPIENT (bv. hello@bpitconsulting.be).
// Instellingen (app settings): TENANT_ID, CLIENT_ID, CLIENT_SECRET, MAIL_SENDER, MAIL_RECIPIENT, ALLOWED_ORIGINS.
import { app } from '@azure/functions';
import { validate, buildMail, sendMail, rateLimiter } from '../lib.js';

const allowed = (process.env.ALLOWED_ORIGINS || 'https://matchtracker.bpitconsulting.be').split(',').map(s => s.trim()).filter(Boolean);
const limit = rateLimiter(5, 60 * 60 * 1000);   // max. 5 aanmeldingen per uur per IP-adres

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
      return json(200, { ok: true });
    } catch (e) {
      context.error('Versturen mislukt', e.message);
      return json(502, { error: 'De aanmelding kon niet verstuurd worden' });
    }
  },
});
