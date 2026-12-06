/// <reference path="../pb_data/types.d.ts" />
const COLLECTIONS = ["contact", "bank_formats", "bank_requests"];
const HANDLED_INDEX = "CREATE INDEX idx_contact_handled ON contact (handled) WHERE handled != ''";

migrate((app) => {
  for (const name of COLLECTIONS) {
    const collection = app.findCollectionByNameOrId(name);
    collection.fields.add(new BoolField({ name: "mailed", hidden: true }));
    if (name === "contact") {
      collection.fields.add(new DateField({ name: "handled" }));
      collection.fields.getByName("name").pattern = "^[^\\x00-\\x1f\\x7f\\x{0085}\\x{2028}\\x{2029}]*$";
      collection.indexes = [...collection.indexes, HANDLED_INDEX];
    }
    app.save(collection);
  }
  // Keep old contacts editable under the new pattern. GLOB matches non-NUL controls and instr finds embedded NULs.
  const legacyNames = arrayOf(new DynamicModel({ id: "", name: "" }));
  app.db().newQuery("SELECT id, name FROM contact WHERE name GLOB {:pattern} OR instr(name, char(0)) > 0")
    .bind({ pattern: "*[\x01-\x1f\x7f\u0085\u2028\u2029]*" }).all(legacyNames);
  for (const row of legacyNames) {
    app.db().newQuery("UPDATE contact SET name = {:name} WHERE id = {:id}")
      .bind({ id: row.id, name: row.name.replace(/[\x00-\x1f\x7f\u0085\u2028\u2029]/g, " ") }).execute();
  }
  // Daily counts and SMTP reservations survive restarts and deletion of individual records.
  app.db().newQuery(`
    CREATE TABLE support_send_days (
      day TEXT PRIMARY KEY NOT NULL,
      contact INTEGER NOT NULL,
      bank_formats INTEGER NOT NULL,
      bank_requests INTEGER NOT NULL,
      mail_slots INTEGER NOT NULL,
      suppressed INTEGER NOT NULL DEFAULT 0,
      alert_claimed INTEGER NOT NULL DEFAULT 0
    )
  `).execute();
  // The old hooks tried SMTP for every accepted record. Charge today's existing records to the first day's
  // budget without claiming their mail was delivered.
  const counts = COLLECTIONS.map((name) => `(SELECT count(*) FROM ${name}
    WHERE created >= date('now') || ' 00:00:00.000Z' AND created < date('now', '+1 day') || ' 00:00:00.000Z')`);
  app.db().newQuery(`
    INSERT INTO support_send_days (day, contact, bank_formats, bank_requests, mail_slots)
    SELECT date('now'), ${counts.join(", ")}, ${counts.join(" + ")}
  `).execute();
}, (app) => {
  for (const name of COLLECTIONS) {
    const collection = app.findCollectionByNameOrId(name);
    collection.fields.removeByName("mailed");
    if (name === "contact") {
      collection.fields.removeByName("handled");
      collection.fields.getByName("name").pattern = "";
      collection.indexes = collection.indexes.filter((index) => index !== HANDLED_INDEX);
    }
    app.save(collection);
  }
  app.db().newQuery("DROP TABLE support_send_days").execute();
});
