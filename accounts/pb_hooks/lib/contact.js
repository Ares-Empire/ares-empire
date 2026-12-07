/// <reference path="../../pb_data/types.d.ts" />
// The contact collection's checks and its email to the owner (pb_hooks/contact.pb.js; migrations 1793200000_contact.js and
// 1793700000_contact_app_kind.js). Three senders write to it, all without a login:
// - an app's own contact page on the web: name, email, message, language, `app` and `kind`. Aresium's on aresium.de
//   (/contact, /kontakt), and since 2026-11-01 on the hub the Ares Empire's (www.ares-empire.de/contact, /kontakt; app
//   `empire`, also the Empire's general contact) and Arestemis's (/arestemis/contact, /arestemis/kontakt). The hub's
//   older general form sent no app or kind; a message without them is still taken ("[Website] Contact");
// - an iPhone app's Contact & support without a login (Aresium, Arestia): builds out today end the message with a
//   footer, "— Aresium 1.0 (12) · iOS 27.0 · iPhone · Problem" (empire-ios Shared/Support/SupportMessage.swift), read
//   here as if it were `app`, `app_version`, `system` and `kind`; a later build can send those as fields instead.
// Not a hook itself: only files ending in .pb.js are loaded as hooks.

// The apps' names and the kinds as the owner's emails say them (the same words as feedback.pb.js, plus asking for the app).
// Arestia (the flat) has no account and no web form, so the `app` field can't hold it (its migration's values): only its
// footer names it.
const APPS = {
  empire: "Ares Empire", aresium: "Aresium", arestemis: "Arestemis", aresus: "Aresus", arestoteles: "Arestoteles",
  arestia: "Arestia",
};
const KINDS = { access: "Get the app", question: "Question", problem: "Problem", idea: "Idea", other: "Other" };
// The footer names the kind in English (SupportKind.englishName in empire-ios).
const FOOTER_KINDS = { Problem: "problem", Idea: "idea", Question: "question", Other: "other" };
// The footer starts with the app's name as APPS says it (EmpireAppIdentity.name in empire-ios).
const FOOTER = new RegExp("\\n— (" + Object.values(APPS).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|") + ") ([^\\n]*)$");

// PocketBase's own answer for a missing field, so every client reads it as it reads the field checks.
function missing(field) {
  const data = {};
  data[field] = new ValidationError("validation_required", "Cannot be blank.");
  return new BadRequestError("Failed to create record.", data);
}

/**
 * The name is optional and fits on one line. A message needs text unless it asks for the app (`kind` access),
 * and asking for the app needs the app.
 */
function validate(e) {
  const record = e.record;
  if (/[\x00-\x1f\x7f\u0085\u2028\u2029]/.test(record.getString("name"))) {
    throw new BadRequestError("Failed to create record.", {
      name: new ValidationError("validation_invalid_format", "Use a single line for the name."),
    });
  }
  const asksForApp = record.getString("kind") === "access";
  if (asksForApp && !record.getString("app")) throw missing("app");
  if (!asksForApp && !record.getString("message")) throw missing("message");
}

/**
 * The footer an iPhone app's message ends with, read into its parts, or null: {text (the message without it), app
 * (its key in APPS), version, system, kind}.
 */
function footer(message) {
  const found = FOOTER.exec(message);
  if (!found) return null;
  const parts = found[2].split(" · ");
  return {
    text: message.slice(0, found.index).trim(),
    app: Object.keys(APPS).find((key) => APPS[key] === found[1]),
    version: parts[0],
    system: parts.slice(1, -1).join(" · "),
    kind: Object.hasOwn(FOOTER_KINDS, parts[parts.length - 1]) ? FOOTER_KINDS[parts[parts.length - 1]] : "",
  };
}

/** The parts of the owner email about a new contact record. */
function email(app, record) {
  const mail = require(`${__hooks}/lib/mail.js`);
  const german = record.getString("language") === "de";
  const address = record.getString("email");
  const old = footer(record.getString("message"));
  const text = old ? old.text : record.getString("message");
  const appKey = record.getString("app") || (old ? old.app : "");
  const kindKey = record.getString("kind") || (old ? old.kind : "");
  const version = record.getString("app_version") || (old ? old.version : "");
  const system = record.getString("system") || (old ? old.system : "");
  const appName = Object.hasOwn(APPS, appKey) ? APPS[appKey] : "";
  const kind = Object.hasOwn(KINDS, kindKey) ? KINDS[kindKey] : "";
  const asksForApp = kindKey === "access";
  const fromPhone = Boolean(old || version || system);
  const language = german ? "German" : "English";

  let first;
  if (fromPhone) first = "A message from " + (appName || "an app") + "'s Contact & support, sent without a login (" + language + ")";
  else if (asksForApp) first = "Someone asks for " + appName + " on its website (" + language + " page)";
  else if (appName) first = "A message from " + appName + "'s website (" + language + " page)";
  else first = "A message from the website's contact form (" + language + " page)";

  const fields = [];
  if (kind) fields.push({ label: "Kind", value: kind, as: "line" });
  if (appName) fields.push({ label: "App", value: appName, as: "line" });
  fields.push(
    { label: "Name", value: record.getString("name"), as: "quote" },
    { label: "Email", value: address, as: "line" },
    { label: "Language", value: record.getString("language"), as: "line" },
  );
  if (version) fields.push({ label: "Version", value: version, as: "line" });
  if (system) fields.push({ label: "System", value: system, as: "line" });
  fields.push({ label: "Message", value: text || "(no message)", as: "quote" });

  const topic = kind || (german ? "Kontakt" : "Contact");
  const reply = asksForApp ? "To send the install link, use the sender's email address above."
    : "To answer, use the sender's email address above.";
  return {
    subject: "[" + (appName || "Website") + "] " + topic,
    intro: first,
    fields: fields,
    footer: reply + "\nSet the handled date in the admin UI once the matter is closed:",
    link: mail.adminLink(app, "contact", record.id),
    replyTo: address,
  };
}

module.exports = { APPS, KINDS, validate, footer, email };
