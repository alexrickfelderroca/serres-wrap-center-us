/* 62-form-channel-neutral.js — 2026-12-06, owner: "Directo a WhatsApp".

   FormSubmit (the e-mail relay behind every quote form) has been unreachable since the
   first test send, so the owner chose to route the forms straight to WhatsApp until it
   is back. The switch itself is ONE flag in assets/business.js (formViaWhatsApp).

   This script makes the copy true in BOTH modes, so flipping the flag back to e-mail
   needs no copy edit:
     - "goes straight to the studio's inbox" / "by e-mail"  ->  "goes straight to the studio"
     - the privacy policy names WhatsApp (Meta) as the other way a request can travel.

   Exact-string edits, idempotent: an edit whose result is already in the file counts as
   done; otherwise its source must occur exactly once, or the run fails and writes nothing.

   node _build/us/62-form-channel-neutral.js            apply
   node _build/us/62-form-channel-neutral.js --dry-run  report only */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DRY = process.argv.includes('--dry-run');

const EDITS = {
  'contact/index.html': [
    ['or send the quote form below — it goes straight to our inbox.</p>',
     'or send the quote form below — it goes straight to the studio.</p>'],
    ['<p class="cn-form-terms">Your request goes straight to the studio’s inbox. We answer with one exact figure — never a range.</p>',
     '<p class="cn-form-terms">Your request goes straight to the studio. We answer with one exact figure — never a range.</p>'],
    ['<b>It lands in our inbox</b>',
     '<b>It reaches the studio</b>'],
    ['<p>The form goes straight to the studio by e-mail. If it cannot get through, it tells you so and keeps what you typed — we would rather say that than fake a confirmation.</p>',
     '<p>The form sends it straight to the studio — by e-mail, or as a WhatsApp message written out for you. If it cannot get through, it tells you so and keeps what you typed — we would rather say that than fake a confirmation.</p>'],
    ['Prefer e-mail? The quote form on this page goes straight to the studio’s inbox, and we answer with one exact figure.</p>',
     'Rather fill in a form? The quote form on this page goes straight to the studio, and we answer with one exact figure.</p>'],
    ['<span class="cn-d-note">Straight to the studio’s inbox — <a class="cn-link" href="#quote">fill it in above</a>.</span>',
     '<span class="cn-d-note">Straight to the studio — <a class="cn-link" href="#quote">fill it in above</a>.</span>'],
  ],
  '_build/data/faq.json': [
    ['Prefer e-mail? The quote form on this page goes straight to the studio inbox."',
     'Rather fill in a form? The quote form on this page goes straight to the studio."'],
  ],
  'paint-protection-film/index.html': [
    ['<p>Your request goes straight to the studio’s inbox, and we answer with one exact figure.</p>',
     '<p>Your request goes straight to the studio, and we answer with one exact figure.</p>'],
  ],
  'ppf-boca-raton/index.html': [
    ['Your details go straight to the studio’s inbox. We answer with one exact figure.</p>',
     'Your details go straight to the studio. We answer with one exact figure.</p>'],
  ],
  'ppf-delray-beach/index.html': [
    ['This goes straight to the studio’s inbox — the same questions we would ask you on the phone.</p>',
     'This goes straight to the studio — the same questions we would ask you on the phone.</p>'],
  ],
  'ppf-fort-lauderdale/index.html': [
    ['Your answers go straight to the studio&rsquo;s inbox. We answer with one exact figure.</p>',
     'Your answers go straight to the studio. We answer with one exact figure.</p>'],
  ],
  'ppf-pompano-beach/index.html': [
    ['This goes straight to the studio&rsquo;s inbox. We answer with one exact figure.</p>',
     'This goes straight to the studio. We answer with one exact figure.</p>'],
  ],
  'reserve/index.html': [
    ['Send the form and it goes straight to the studio’s inbox.',
     'Send the form and it goes straight to the studio.'],
    ['<p class="rs-form-terms">This goes to the studio by e-mail. Nothing is paid on this page.</p>',
     '<p class="rs-form-terms">This goes straight to the studio. Nothing is paid on this page.</p>'],
  ],
  'privacy/index.html': [
    ['the service and your message — is e-mailed to the studio so we can answer you.',
     'the service and your message — is sent to the studio so we can answer you.'],
    ["There is no database on this site and nothing is stored here.</p>\n",
     "There is no database on this site and nothing is stored here.</p>\n" +
     "          <p>When e-mail delivery is unavailable, the form opens <strong>WhatsApp</strong> instead, with your request already written in. Nothing is sent until you press send inside WhatsApp, and from then on WhatsApp (Meta) handles the message under its own privacy policy.</p>\n"],
    ['<li><strong>Meta</strong> — advertising measurement, once a pixel is configured.</li>',
     '<li><strong>Meta</strong> — WhatsApp, when you message the studio there or the quote form hands your request to it; and advertising measurement, once a pixel is configured.</li>'],
    ["the studio's phone line went live and the quote form now delivers to the studio by e-mail.</p>",
     "the studio's phone line went live, WhatsApp was added on the same number, and the quote form delivers to the studio by e-mail or, when e-mail is unavailable, through WhatsApp.</p>"],
  ],
};

let applied = 0, already = 0;
const out = {};
for (const [rel, edits] of Object.entries(EDITS)) {
  const abs = path.join(ROOT, rel);
  const raw = fs.readFileSync(abs, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let src = raw.replace(/\r\n/g, '\n');
  for (const [from, to] of edits) {
    if (src.includes(to)) { already++; continue; }
    const n = src.split(from).length - 1;
    if (n !== 1) { console.error(`FAIL ${rel}: expected 1 match, found ${n}:\n  ${from.slice(0, 120)}`); process.exit(1); }
    src = src.replace(from, () => to);
    applied++;
  }
  out[abs] = { raw, next: src.replace(/\n/g, eol) };
}
if (!DRY) for (const [abs, { raw, next }] of Object.entries(out)) if (next !== raw) fs.writeFileSync(abs, next);
console.log(`${DRY ? 'dry run: ' : ''}${applied} edit(s) ${DRY ? 'would apply' : 'applied'}, ${already} already in place`);
