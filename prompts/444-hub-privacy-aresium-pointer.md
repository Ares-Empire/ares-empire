# 444: The hub's privacy policy: Aresium points to aresium.de's own, and the hub's wrong points fixed

Status: merged (2026-12-10), b3d951c; SAFE 7a44672 (Claude Opus review + fix check)
Branch: `codex/444-hub-privacy` · Worktree: `../ares-empire-444-hub-privacy` · Model: `gpt-6.2-sol`, effort `high`
(careful reading of code against text across three repos; no new logic)
Review: one fresh Claude reviewer who checks every changed statement against the code (published text, corrected by
another edit at any time; the risk is a statement that stays wrong unnoticed)

## Goal

The hub's privacy policy (`web/legal/privacy.html`, English, and `web/legal/datenschutz.html`, German, served at
www.ares-empire.de/privacy and /datenschutz) still describes Aresium in full: section 6 → "Aresium", and its first
sentence names aresium.de. Since aresium PR9 (2026-12-09), aresium.de has its own policy (aresium.de/privacy and
/datenschutz, `aresium` repo `src/web/legal-page.ts`), and the Aresium iPhone app and its App Store page link that one.
Two copies of the same rules have already drifted apart: aresium PR9's fix round found the points below wrong or
missing in the hub's text. After this brief:

1. The hub's policy covers what the hub and its other apps process. For the Aresium app and aresium.de it says in one
   short paragraph (each language) that they have their own policy, with the link. Everything Aresium-specific that
   aresium.de's policy already covers leaves the hub's text. If something the hub's text says about Aresium is true
   and **missing** from aresium.de's policy, do not drop it silently: list it in your report (it goes into aresium's
   policy in a separate change).
2. Every statement that stays in the hub's text and that the list below touches is true for the code as it is today.
3. `docs/PRIVACY.md` (the internal record) says which policy covers what, in step with the pages.

## The points found wrong or missing (from aresium PR9's fix round, 2026-12-09)

Many are about Aresium and simply leave with step 1. Check each one that remains against the code and fix it:

- widgets described as "shared by the Ares apps" (Aresium's are in its own App Group, used by no other app)
- "stored in log files" for every request (check what the hub's server, Caddy and each service really log, and for how
  long)
- bank formats said to contain "no ... names"
- app version and language described as stored and forwarded
- no word on the bank outbox (sends wait on the phone and are retried)
- support in Aresium: no name requirement, no device type or language
- receipts described without time, category, QR content
- no local reminders or review prompts mentioned
- forwarding without the daily limit (30 a day)
- contact deletion: "once added" / no manual deletion; it really follows the owner's handled mark (brief 398)
- backups "at most 6 months" -> about 6 months (`docs/BACKUP.md` is the source)
- "Resend, Inc." -> Resend (Plus Five Five, Inc.); Resend keeps its own copy of sent emails for 30 days on non-Enterprise
  plans
- cookies: only `empire_session` named; `aresium_session` exists too (does the hub's text need it once Aresium points
  away? decide and say why)
- `docs/PRIVACY.md:253` says "each message" while a daily mail limit exists
- import dates in reminders; widget month and category names; receipt fields incomplete; bank-send retries

## Read first

- This repo: `EMPIRE.md` (charter), `docs/PRIVACY.md` (all of it), `docs/BACKUP.md`, `web/legal/privacy.html`,
  `web/legal/datenschutz.html`, how they are served (`webauth/server.py`, the legal pages module) and their tests in
  `webauth/test_server.py`, `accounts/pb_hooks/` (contact, bank formats, bank requests, mail, deletions), `prompts/398-*`.
- aresium (read-only, `~/aresium` at its main): `src/web/legal-page.ts` and its test: what aresium.de's policy covers.
- empire-ios (read-only, `~/empire-ios` at its main): which app links which policy (`Shared/`, `EmpireAppIdentity`,
  `legalSite`), only to know who links the hub's pages after the change.

## Rules

- Work only in the worktree. Do not commit, push, deploy or touch the server. Do not edit aresium or empire-ios.
- Both languages say the same thing; the German keeps the existing German page's style and form of address.
- No personal data: the controller's name and address come from the owner file at runtime, never written into the
  repo. No absolute home paths.
- Keep the pages' structure and numbering readable after a section shrinks (renumber if a section disappears, and fix
  any in-page links).
- Run `python3 -m unittest webauth.test_server` (or the repo's documented test command) and report the result.

## Done when

- Both pages changed as above; tests pass; `docs/PRIVACY.md` updated.
- Your report lists: each point above with "left with Aresium", "fixed: <what>, checked at path:line" or "already
  true: path:line"; anything true about Aresium that aresium.de's policy lacks; anything else you found wrong in the
  hub's text (fixed or not, and why).
