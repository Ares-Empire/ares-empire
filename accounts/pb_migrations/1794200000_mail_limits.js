/// <reference path="../pb_data/types.d.ts" />
// The last two routes that mail an address someone types get an hourly limit too (PR10's full review, 2026-12-07):
// - `users:requestEmailChange` mails a confirmation to whatever new address the logged-in account types. Before this,
//   only PocketBase's general "/api/" limit (300 per 10 s) held it back, so an approved account, or someone who took
//   one over, could make ares-empire.de mail any address that often.
// - `_superusers:requestPasswordReset` needs no login and mails an existing administrator address. PocketBase holds back
//   only a second reset of the same account for 2 minutes, so anyone who knows the address could send about 30 an hour.
// Now one address may ask for at most 5 of each per hour, like the users' confirmation and reset emails
// (1794100000_signup_limits.js). The address is the visitor's, as there. A logged-in superuser is never limited.
const RATE_LIMITS = [
  { label: "users:requestEmailChange", audience: "", duration: 3600, maxRequests: 5 },
  { label: "_superusers:requestPasswordReset", audience: "", duration: 3600, maxRequests: 5 },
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
