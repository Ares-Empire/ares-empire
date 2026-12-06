/// <reference path="../../pb_data/types.d.ts" />
const COLLECTIONS = ["contact", "bank_formats", "bank_requests"];
const DAILY_RECORDS = 300; // per collection
const DAILY_MAIL = 30; // shared by all three collections, plus one overflow alert
const MAIL_RESERVED = "supportMailReserved"; // transient record data passed to the after-create hook

function now() {
  return new Date();
}

function timestamp(date) {
  return date.toISOString().replace("T", " ");
}

function dayOf(date) {
  return date.toISOString().slice(0, 10);
}

function midnight(date) {
  return new Date(dayOf(date) + "T00:00:00.000Z");
}

function query(app, sql, params) {
  return app.db().newQuery(sql).bind(params);
}

// Seed the day's ledger from existing records, including the ones with confirmed mail. Further reservations
// and creates increment the ledger so a failed SMTP acknowledgement or a manual delete cannot reopen slots.
function ensureDay(app, date, day) {
  const start = midnight(date);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  const bounds = "created >= {:start} AND created < {:end}";
  const counts = COLLECTIONS.map((name) => `(SELECT count(*) FROM ${name} WHERE ${bounds})`);
  const mailed = COLLECTIONS.map((name) => `(SELECT count(*) FROM ${name} WHERE ${bounds} AND mailed = 1)`);
  query(app, `
    INSERT INTO support_send_days (day, contact, bank_formats, bank_requests, mail_slots)
    SELECT {:day}, ${counts.join(", ")}, ${mailed.join(" + ")}
    WHERE NOT EXISTS (SELECT 1 FROM support_send_days WHERE day = {:day})
  `, { day, start: timestamp(start), end: timestamp(end) }).execute();
}

// All model creates share the same check, including the admin UI. The count rolls back if the record save fails.
function create(e) {
  const collection = e.record.collection().name;
  const app = e.app;
  app.runInTransaction((tx) => {
    const date = now();
    const day = dayOf(date);
    ensureDay(tx, date, day);
    const count = query(tx, `
      UPDATE support_send_days SET ${collection} = ${collection} + 1
      WHERE day = {:day} AND ${collection} < {:cap}
    `, { day, cap: DAILY_RECORDS }).execute().rowsAffected();
    if (!count) throw new ApiError(429, "Too Many Requests.");
    e.record.setRaw(MAIL_RESERVED, reserveMail(tx, day));
    // Use the same timestamp for the record and the quota day, even when a save crosses midnight.
    e.record.setRaw("created", new DateTime(timestamp(date)));
    e.record.set("mailed", false);
    if (collection === "contact") e.record.set("handled", "");
    e.app = tx;
    try {
      e.next();
    } finally {
      e.app = app;
    }
  });
}

function reserveMail(tx, day) {
  const reserved = query(tx, `
    UPDATE support_send_days SET mail_slots = mail_slots + 1
    WHERE day = {:day} AND mail_slots < {:cap}
  `, { day, cap: DAILY_MAIL }).execute().rowsAffected() > 0;
  if (!reserved) {
    query(tx, "UPDATE support_send_days SET suppressed = suppressed + 1 WHERE day = {:day}", { day }).execute();
  }
  return reserved;
}

// Send only after the record commits and release the SQLite writer before calling SMTP.
function notify(app, record, makeMessage) {
  if (!record.getBool(MAIL_RESERVED)) return;
  const collection = record.collection().name;
  try {
    const message = makeMessage(app, record);
    require(`${__hooks}/lib/mail.js`).sendOwner(app, message);
    query(app, `UPDATE ${collection} SET mailed = 1 WHERE id = {:id}`, { id: record.id }).execute();
  } catch (err) {
    const label = { contact: "contact", bank_formats: "bank format", bank_requests: "bank request" }[collection];
    app.logger().error(label + " email failed", collection, record.id, "error", String(err));
  }
}

function expiryCutoff(date) {
  const cutoff = new Date(date);
  const month = cutoff.getUTCMonth();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  if (cutoff.getUTCMonth() !== month) cutoff.setUTCDate(0); // February 29 becomes February 28.
  return timestamp(cutoff);
}

function daily(app) {
  // The cron and a manual run can overlap. Only one run in this PocketBase process owns the claim.
  const store = app.store();
  const lock = "empire-support-sends-running";
  let acquired = false;
  store.getOrSet(lock, () => {
    acquired = true;
    return true;
  });
  if (!acquired) return;
  try {
    runDaily(app);
  } finally {
    store.remove(lock);
  }
}

function runDaily(app) {
  const date = now();
  const cutoff = expiryCutoff(date);
  const params = { today: dayOf(date) };
  const claimed = "day < {:today} AND alert_claimed = 1";
  const counts = {};
  const alerts = arrayOf(new DynamicModel({ day: "", suppressed: 0 }));
  app.runInTransaction((tx) => {
    for (const collection of COLLECTIONS) {
      const field = collection === "contact" ? "handled" : "created";
      // These collections have no files or relations that need PocketBase's record deletion hooks.
      counts[collection] = query(tx, `
        DELETE FROM ${collection} WHERE ${field} != '' AND ${field} < {:cutoff}
      `, { cutoff }).execute().rowsAffected();
    }
    // A surviving claim belongs to an interrupted run. Sent alerts are removed after SMTP confirms the send.
    query(tx, `UPDATE support_send_days SET alert_claimed = 0 WHERE ${claimed}`, params).execute();
    query(tx, `
      UPDATE support_send_days SET alert_claimed = 1
      WHERE day < {:today} AND suppressed > 0 AND alert_claimed = 0
    `, params).execute();
    query(tx, `SELECT day, suppressed FROM support_send_days WHERE ${claimed} ORDER BY day`, params).all(alerts);
    query(tx, "DELETE FROM support_send_days WHERE day < {:today} AND suppressed = 0", params).execute();
  });
  app.logger().info("support sends expired",
    "contact", counts.contact, "bank_formats", counts.bank_formats, "bank_requests", counts.bank_requests);
  if (!alerts.length) return;

  try {
    require(`${__hooks}/lib/mail.js`).sendOwner(app, {
      subject: "[Ares Empire] Support send limit reached",
      intro: "The daily support email limit was reached.",
      fields: alerts.map(({ day, suppressed }) => ({
        label: "Submissions",
        value: `${suppressed} additional submissions arrived on ${day} (UTC) after the daily email limit.`,
        as: "line",
      })),
      footer: "The records are in the admin screen under contact, bank_formats and bank_requests.",
      link: app.settings().meta.appURL + "/_/",
    });
  } catch (err) {
    query(app, `UPDATE support_send_days SET alert_claimed = 0 WHERE ${claimed}`, params).execute();
    app.logger().error("support sends overflow alert failed", "days", alerts.length, "error", String(err));
    return;
  }
  query(app, `DELETE FROM support_send_days WHERE ${claimed}`, params).execute();
  app.logger().info("support sends overflow alert sent", "days", alerts.length);
}

module.exports = { create, notify, daily };
