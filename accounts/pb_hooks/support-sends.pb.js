/// <reference path="../pb_data/types.d.ts" />
onRecordCreate((e) => {
  require(`${__hooks}/lib/support-sends.js`).create(e);
}, "contact", "bank_formats", "bank_requests");

// Admin UI → Settings → Crons → empire-support-sends. PocketBase schedules its crons in UTC.
cronAdd("empire-support-sends", "5 0 * * *", () => {
  require(`${__hooks}/lib/support-sends.js`).daily($app);
});
