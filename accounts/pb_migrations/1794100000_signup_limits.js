/// <reference path="../pb_data/types.d.ts" />
// Sign-up limits (owner, 2026-12-07). Before this, PocketBase's general "*:create" rule (20 per 5 s) was the only limit
// on new accounts, so anyone could type other people's addresses and make ares-empire.de mail them. Now one address may
// create at most 5 accounts per hour, like the contact form (contact:create). It may also ask for at most 5 confirmation
// emails and 5 password-reset emails per hour: those two routes send the mail to whatever address an account has, and
// PocketBase on its own only holds back a second confirmation email to the same account for 2 minutes.
//
// The address is the visitor's: Caddy's X-Forwarded-For, trusted since the first migration (rightmost entry). The hub's
// /signup and /forgot pass the visitor's address the same way (webauth/server.py → pb_call). Superusers are never rate
// limited (the admin UI, the test fixtures).
const RATE_LIMITS = [
  { label: "users:create", audience: "", duration: 3600, maxRequests: 5 },
  { label: "users:requestVerification", audience: "", duration: 3600, maxRequests: 5 },
  { label: "users:requestPasswordReset", audience: "", duration: 3600, maxRequests: 5 },
];
const LABELS = RATE_LIMITS.map((rule) => rule.label);

migrate((app) => {
  const settings = app.settings();
  settings.rateLimits.rules = settings.rateLimits.rules
    .filter((rule) => !LABELS.includes(rule.label))
    .concat(RATE_LIMITS);
  app.save(settings);
}, (app) => {
  const settings = app.settings();
  settings.rateLimits.rules = settings.rateLimits.rules.filter((rule) => !LABELS.includes(rule.label));
  app.save(settings);
});
