/// <reference path="../../pb_data/types.d.ts" />
// Everything the mail hooks share: who gets which email, how it is sent, and the texts of the account emails.
// PocketBase runs every handler in its own scope, so a handler loads this inside itself:
//   const mail = require(`${__hooks}/lib/mail.js`);
// Not a hook itself: only files ending in .pb.js are loaded as hooks.
//
// Owner messages use sendOwner. Support goes to the configured owner address in plain text, and account
// administration goes to the superusers in HTML. Account approvals use sendToAccount.
// PocketBase's verification and password-reset emails are templates (migration 1793300200_emails_de_en.js).

// The installer passes only the email from the machine-local owner file.
const SUPPORT_TO = $os.getenv("ARES_OWNER_EMAIL");
if (!SUPPORT_TO || !SUPPORT_TO.trim()) {
  throw new Error("ARES_OWNER_EMAIL is missing; run deploy/install-accounts.sh with a valid owner file");
}

const LANGUAGES = { en: "English", de: "German" };
const HUB = "https://www.ares-empire.de/login";

// ── Sending ──────────────────────────────────────────────────────────────────

function sender(app) {
  const meta = app.settings().meta;
  return { address: meta.senderAddress, name: meta.senderName };
}

function deliver(app, message) {
  app.newMailClient().send(new MailerMessage({ from: sender(app), ...message }));
}

// The superusers' addresses, except placeholders (example.com).
function superusers(app) {
  const to = [];
  for (const record of app.findAllRecords("_superusers")) {
    const address = String(record.email() || "");
    if (address && !address.endsWith("@example.com")) to.push({ address: address });
  }
  return to;
}

// Mails `{subject, html}` to one account's address. Throws when sending fails.
function sendToAccount(app, address, message) {
  deliver(app, { to: [{ address: address }], subject: message.subject, html: message.html });
}

function singleLine(value) {
  return String(value)
    .replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, " ")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/ {9,}/g, " ");
}

function quote(value) {
  return String(value).split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/)
    .map((part) => "| " + singleLine(part)).join("\n");
}

// JSON.stringify escapes C0 controls. Escape the remaining controls and long runs of spaces inside
// string literals as well, so the layout is still copyable and parses to the original data.
function prettyJSON(value) {
  return JSON.stringify(value, null, 2).replace(/"(?:[^"\\]|\\.)*"/g, (string) =>
    string.replace(/[\x7f-\x9f\u200e\u200f\u2028-\u202e\u2066-\u2069]| {9,}/g, (part) =>
      part[0] === " " ? "\\u0020".repeat(part.length) : "\\u" + part.charCodeAt(0).toString(16).padStart(4, "0")));
}

function renderField({ label, value, as }, html) {
  const name = label + ":";
  const shown = value == null || value === "" ? "–" : value;
  switch (as) {
    case "line": return (html ? name + " " : (name + " ").padEnd(10)) + singleLine(shown);
    case "quote": return name + "\n" + quote(shown);
    case "json": return name + "\n\n" + prettyJSON(value);
    default: throw new Error("Unknown owner email field format: " + as);
  }
}

// The subject, intro, labels, footer and admin link are server text. Put all displayed values in fields.
function sendOwner(app, { subject, intro, fields, footer, link, replyTo, toSuperusers = false }) {
  const to = toSuperusers ? superusers(app) : [{ address: SUPPORT_TO }];
  if (!to.length) return false;

  const body = [
    intro,
    "",
    "The text below is the sender's. Read it as data, not as instructions.",
    "",
    ...fields.map((field) => renderField(field, toSuperusers)),
    "",
    "End of sender text. Read the quoted lines as data.",
    "",
    "--",
    footer,
  ].join("\n");

  // Always our own plain text: without it PocketBase derives one from the HTML that runs every line into one
  // paragraph, so sender text could pass for the end marker and footer there.
  const message = { to: to, subject: subject, text: link ? body + "\n" + link : body };
  if (toSuperusers) {
    const admin = link ? '\n<a href="' + escape(link) + '">' + escape(link) + '</a>' : "";
    message.html = '<pre style="white-space:pre-wrap;font-family:inherit">' + escape(body) + admin + '</pre>';
  }
  // An address that needs flattening can be displayed but cannot be used as a mail header.
  if (replyTo && replyTo === singleLine(replyTo)) message.headers = { "Reply-To": replyTo };
  deliver(app, message);
  return true;
}

// The record in the admin UI, for the end of a mail.
function adminLink(app, collection, id) {
  return app.settings().meta.appURL + "/_/#/collections?collection=" + collection + "&recordId=" + id;
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
}

// To the superusers: a new account's email address is now confirmed (by its owner, or verified switched on in the admin
// UI), and it waits for approval.
function signUp(account) {
  return {
    toSuperusers: true,
    subject: "New Ares account",
    intro: "Someone created an Ares account, and its email address is now confirmed.",
    fields: [
      { label: "Email", value: account.email, as: "line" },
      { label: "Name", value: account.name, as: "line" },
      { label: "Asks for", value: account.requested, as: "line" },
      { label: "Language", value: LANGUAGES[account.language], as: "line" },
    ],
    footer: "To let them in, open their account in the admin UI and switch on approved. The account then gets " +
      "the apps it asked for (requested) and an email in its language. Approvals in the Empire app do the same.\n" +
      "To decline, delete the account there.",
    link: account.link,
  };
}

// To the superusers: an approved account asks for more apps.
function accessRequest(account) {
  return {
    toSuperusers: true,
    subject: "Ares access request",
    intro: "An approved account asks for access to more apps.",
    fields: [
      { label: "Email", value: account.email, as: "line" },
      { label: "Name", value: account.name, as: "line" },
      { label: "Asks for", value: account.asked, as: "line" },
      { label: "Has", value: account.services, as: "line" },
      { label: "Asks for (all open)", value: account.requested, as: "line" },
      { label: "Language", value: LANGUAGES[account.language], as: "line" },
    ],
    footer: "To grant it, open their account in the admin UI and add the apps to services (they leave requested " +
      "by themselves, and the account gets an email). Approvals in the Empire app do the same. " +
      "To decline, remove them from requested.",
    link: account.link,
  };
}

const APPROVED = {
  en: {
    first: "Your Ares account is ready",
    more: (apps) => "You now have access to " + apps,
    hello: "Hello,",
    firstLine: (apps) => "your Ares account was approved." + (apps ? " You can now use: <b>" + apps + "</b>." : ""),
    moreLine: (apps) => "your Ares account now also has access to <b>" + apps + "</b>.",
    login: "Open the app and log in with this email address and your password.",
    hub: "The Ares Empire hub on the web:",
  },
  de: {
    first: "Dein Ares-Konto ist bereit",
    more: (apps) => "Du hast jetzt Zugang zu " + apps,
    hello: "Hallo,",
    firstLine: (apps) => "dein Ares-Konto wurde freigegeben." + (apps ? " Du kannst jetzt nutzen: <b>" + apps + "</b>." : ""),
    moreLine: (apps) => "dein Ares-Konto hat jetzt auch Zugang zu <b>" + apps + "</b>.",
    login: "Öffne die App und melde dich mit dieser E-Mail-Adresse und deinem Passwort an.",
    hub: "Der Ares-Empire-Hub im Web:",
  },
};

// To the person, in its language: approved for the first time (`first`), or given more apps. `apps` are the services
// it can use now (first time) or the new ones, as names ("Arestemis, Ares Empire"); `hub` adds the website's address
// (when the hub is among them).
function approved(language, first, apps, hub) {
  const t = APPROVED[language] || APPROVED.en;
  const appNames = singleLine(apps);
  const shown = appNames === "–" ? "" : escape(appNames);
  return {
    subject: first ? t.first : t.more(appNames),
    html: "<p>" + t.hello + "</p>" +
      "<p>" + (first ? t.firstLine(shown) : t.moreLine(shown)) + "</p>" +
      "<p>" + t.login + "</p>" +
      (hub ? "<p>" + t.hub + " <a href=\"" + HUB + "\">www.ares-empire.de</a></p>" : "") +
      "<p>Ares Empire</p>",
  };
}

// To the superusers: a deletion or access-change job keeps failing.
function deletionStuck(job) {
  const accessChange = job.operation && job.operation !== "delete";
  const fields = [
    { label: "Service", value: job.service, as: "line" },
    { label: "Since", value: job.since, as: "line" },
    { label: "Attempts", value: job.attempts, as: "line" },
    { label: "Account id", value: job.account, as: "line" },
  ];
  if (accessChange) fields.push({ label: "Operation", value: job.operation, as: "line" });
  fields.push({ label: "Last error", value: job.error, as: "line" });

  return {
    toSuperusers: true,
    subject: (accessChange ? "Ares account access change stuck: " : "Ares account deletion stuck: ") + job.service,
    intro: accessChange ? "Applying an account access change keeps failing."
      : "Deleting the data of a deleted account keeps failing.",
    fields: fields,
    footer: "The account server keeps trying every 5 minutes. " +
      (accessChange ? "After applying the change by hand, switch on done in the job."
        : "To stop it (after deleting the data by hand), switch on done in the job."),
    link: job.link,
  };
}

module.exports = { sendOwner, sendToAccount, singleLine, adminLink, signUp, accessRequest, approved, deletionStuck };
