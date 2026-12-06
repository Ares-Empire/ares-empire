/// <reference path="../pb_data/types.d.ts" />
// Contact & support from the apps (migration 1793100000_feedback.js): every new feedback record is mailed to the owner
// (lib/mail.js), with Reply-To the account's email so he can answer straight from his inbox. A failed email is logged and
// the record stays (he still finds it in the admin UI); it never fails the create.

onRecordAfterCreateSuccess((e) => {
  e.next();

  const APPS = {
    empire: "Ares Empire", aresium: "Aresium", arestemis: "Arestemis", aresus: "Aresus", arestoteles: "Arestoteles",
  };
  const KINDS = { problem: "Problem", idea: "Idea", question: "Question", other: "Other" };

  const app = e.app;
  const record = e.record;
  try {
    const mail = require(`${__hooks}/lib/mail.js`);
    const account = app.findRecordById("users", record.getString("user"));
    const email = String(account.email() || "");
    const appKey = record.getString("app");
    const kindKey = record.getString("kind");
    const appName = Object.hasOwn(APPS, appKey) ? APPS[appKey] : "Ares";
    const kind = Object.hasOwn(KINDS, kindKey) ? KINDS[kindKey] : "Feedback";

    mail.sendOwner(app, {
      subject: "[" + appName + "] " + kind,
      intro: kind + " from the " + appName + " app",
      fields: [
        { label: "Kind", value: kind, as: "line" },
        { label: "App", value: appName, as: "line" },
        { label: "Version", value: record.getString("app_version"), as: "line" },
        { label: "System", value: record.getString("system"), as: "line" },
        { label: "Language", value: record.getString("language"), as: "line" },
        { label: "Account", value: email, as: "line" },
        { label: "Message", value: record.getString("message"), as: "quote" },
      ],
      footer: "To answer, use the account email above.\nIn the admin UI:",
      link: mail.adminLink(app, "feedback", record.id),
      replyTo: email,
    });
  } catch (err) {
    app.logger().error("feedback email failed", "feedback", record.id, "error", String(err));
  }
}, "feedback");
