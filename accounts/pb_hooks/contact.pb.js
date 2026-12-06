/// <reference path="../pb_data/types.d.ts" />
// The contact collection (migrations 1793200000_contact.js, 1793700000_contact_app_kind.js): the hub's contact form,
// each app's own form on its website (aresium.de/contact) and Aresium's Contact & support without a login. Checks and
// email text: lib/contact.js. PocketBase runs each handler in its own scope, so every handler loads what it needs.

// Before a create is saved: check the name and the fields required for the selected topic.
onRecordCreateRequest((e) => {
  require(`${__hooks}/lib/contact.js`).validate(e);
  e.next();
}, "contact");

// Mail a reserved submission to the owner with Reply-To the address checked by the email field.
onRecordAfterCreateSuccess((e) => {
  e.next();

  require(`${__hooks}/lib/support-sends.js`).notify(e.app, e.record, require(`${__hooks}/lib/contact.js`).email);
}, "contact");
