/// <reference path="../pb_data/types.d.ts" />
// Bank formats shared from Aresium (migration 1793500000_bank_formats.js): the app sends a bank file's format, never
// a payment; Claude adds the bank for everyone with the next app update. The checks and the email are in
// lib/bank-formats.js; PocketBase runs each handler in its own scope, so every handler loads it itself.

// Before a create is saved: refuse a format that is not in the shape the app sends or holds anything that looks like
// personal data (a 400 with a sentence in the request's language). The app checks the same first; this is the second
// check, for an app with a bug.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/bank-formats.js`).refuseUnsafe(e);
  // Older apps still send these fields. Keep only the bank submission itself.
  e.record.set("app_version", "");
  e.record.set("language", "");
  e.next();
}, "bank_formats");

// After a create: mail the format to the owner (lib/mail.js), with the command that turns it into a bank profile. A
// failed email is logged and the record stays (he still finds it in the admin UI); it never fails the create.
onRecordAfterCreateSuccess((e) => {
  e.next();

  require(`${__hooks}/lib/support-sends.js`).notify(e.app, e.record, require(`${__hooks}/lib/bank-formats.js`).email);
}, "bank_formats");
