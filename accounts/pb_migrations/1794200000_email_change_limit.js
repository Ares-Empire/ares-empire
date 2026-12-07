/// <reference path="../pb_data/types.d.ts" />
// The email change gets the sign-up limits too (full review of PR10, 2026-12-07): `users:requestEmailChange` mails a
// confirmation to whatever new address the logged-in account types, and before this only PocketBase's general "/api/"
// limit (300 per 10 s) held it back. So an approved account, or someone who took one over, could make ares-empire.de
// mail any address that often. Now one address may ask for at most 5 email changes per hour, like the confirmation and
// password-reset emails (1794100000_signup_limits.js). The address is the visitor's, as there; superusers are never
// limited.
const RULE = { label: "users:requestEmailChange", audience: "", duration: 3600, maxRequests: 5 };

migrate((app) => {
  const settings = app.settings();
  settings.rateLimits.rules = settings.rateLimits.rules.filter((rule) => rule.label !== RULE.label).concat([RULE]);
  app.save(settings);
}, (app) => {
  const settings = app.settings();
  settings.rateLimits.rules = settings.rateLimits.rules.filter((rule) => rule.label !== RULE.label);
  app.save(settings);
});
