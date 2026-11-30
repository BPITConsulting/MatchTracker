// Snelle test van de aanmeldlogica zonder Azure of Microsoft 365: node api/test.mjs
import assert from 'node:assert/strict';
import { validate, buildMail, buildConfirmation, sendMail, rateLimiter } from './src/lib.js';
import { readFileSync, writeFileSync } from 'node:fs';

const ok = { name: 'Jan Voorbeeld', email: 'Jan@Voorbeeld.be', club: 'VV Voorbeeld', website: 'www.vvvoorbeeld.be', consent: true, opened: 0 };

// geldige aanvraag: opgeschoond
let v = validate(ok);
assert.equal(v.ok, true); assert.equal(v.data.email, 'jan@voorbeeld.be'); assert.equal(v.data.website, 'https://www.vvvoorbeeld.be');
// verplichte velden en spamval
assert.equal(validate({ ...ok, name: '' }).ok, false);
assert.equal(validate({ ...ok, email: 'geen-mail' }).ok, false);
assert.equal(validate({ ...ok, club: ' ' }).ok, false);
assert.equal(validate({ ...ok, consent: false }).ok, false);
assert.equal(validate({ ...ok, website2: 'spam' }).ok, false);
assert.equal(validate({ ...ok, website: 'javascript:alert(1)' }).ok, false);
assert.equal(validate({ ...ok, opened: 1000 }, { now: 2000 }).ok, false);        // na 1 s: te snel
assert.equal(validate({ ...ok, opened: 1000 }, { now: 10000 }).ok, true);
// lengtes worden afgekapt, HTML wordt ontsmet in de mail
v = validate({ ...ok, club: '<b>Club</b>' + 'x'.repeat(500), message: '<script>alert(1)</script>' });
assert.equal(v.data.club.length, 120);
const mail = buildMail(v.data, { sender: 'matchtracker@bpitconsulting.be', recipient: 'hello@bpitconsulting.be' });
assert.ok(!mail.message.body.content.includes('<script>')); assert.ok(mail.message.body.content.includes('&lt;script&gt;'));
assert.equal(mail.message.toRecipients[0].emailAddress.address, 'hello@bpitconsulting.be');
assert.equal(mail.message.replyTo[0].emailAddress.address, 'jan@voorbeeld.be');
assert.ok(mail.message.subject.startsWith('Aanmelding Match Tracker: '));
// rem: 5 per uur
const lim = rateLimiter(5, 1000);
for (let i = 0; i < 5; i++) assert.equal(lim('1.2.3.4', 0), true);
assert.equal(lim('1.2.3.4', 10), false); assert.equal(lim('5.6.7.8', 10), true); assert.equal(lim('1.2.3.4', 2000), true);
// versturen met nagebootste Microsoft-diensten
const calls = [];
const fake = async (url, opts) => { calls.push({ url, opts });
  if (url.includes('/oauth2/')) return new Response(JSON.stringify({ access_token: 'tok' }), { status: 200 });
  return new Response(null, { status: 202 }); };
await sendMail(mail, { tenantId: 't', clientId: 'c', clientSecret: 's', sender: 'matchtracker@bpitconsulting.be' }, fake);
assert.match(calls[1].url, /\/users\/matchtracker%40bpitconsulting\.be\/sendMail$/);
assert.equal(calls[1].opts.headers.Authorization, 'Bearer tok');
await assert.rejects(sendMail(mail, { tenantId: 't', clientId: 'c', clientSecret: 's', sender: 'x' }, async u => u.includes('oauth2') ? new Response('{}', { status: 401 }) : null));
// bevestiging voor de aanvrager
const logo = readFileSync(new URL('./src/assets/logo.png', import.meta.url)).toString('base64');
const conf = buildConfirmation(validate({ ...ok, name: 'Jan <b>Voorbeeld</b>', club: 'VV <i>Voorbeeld</i>' }).data, { replyTo: 'hello@bpitconsulting.be', logoBase64: logo });
assert.equal(conf.message.toRecipients[0].emailAddress.address, 'jan@voorbeeld.be');
assert.equal(conf.message.replyTo[0].emailAddress.address, 'hello@bpitconsulting.be');
assert.ok(conf.message.body.content.includes('cid:logo')); assert.equal(conf.message.attachments[0].contentId, 'logo'); assert.equal(conf.message.attachments[0].isInline, true);
assert.ok(!conf.message.body.content.includes('<b>Voorbeeld</b>') && !conf.message.body.content.includes('<i>Voorbeeld</i>'));
assert.ok(conf.message.body.content.includes('Bedankt, Jan!'));
// voorbeeld om in een browser te bekijken (logo als data-URL i.p.v. bijlage)
if (process.argv[2]) writeFileSync(process.argv[2], conf.message.body.content.replace('cid:logo', 'data:image/png;base64,' + logo));
console.log('✔ alle tests geslaagd');
