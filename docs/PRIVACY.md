# Privacy — what personal data the Empire handles

**Written 2026-10-24** (brief E6) from the code of every repo, for the privacy policy
(`www.ares-empire.de/datenschutz`, `/privacy`), the imprint (`/impressum`, `/imprint`) and Apple's privacy answers
(`empire-ios/docs/APP-STORE.md`). Keep it current: a service that starts storing or sending something new updates its
row here, then the pages (`web/legal/`), then the app's `PrivacyInfo.xcprivacy`.

Facts the code cannot show (server settings, providers) were confirmed by the lead on 2026-10-24/25; the AVV with
netcup was concluded by the owner on 2026-10-25. The pages went live on 2026-10-25 after the owner read them. A page is not
served while it contains `[lead to confirm]` or `[ADDRESS]` (`webauth/legal.py`): keep that marker for anything unconfirmed.

## Owner file

All three sites (`ares-empire`, `ares` and `aresium`) share one owner file per machine, outside every repo.
The path is `$ARES_OWNER_FILE` when set, otherwise `~/.config/ares-empire/owner.json` for the process user:
`/root/.config/ares-empire/owner.json` on the server, `~/.config/ares-empire/owner.json` for the signed-in user on
the Mac. It is never committed, copied into a repo, or printed in logs.

The file is a JSON object with exactly `name`, `street`, `city` (postcode and town on one line) and `email`, each
a non-empty string. Missing files, invalid JSON, extra or missing keys and empty values stop startup with the
path and problem, without the values. The hub loads it once at startup for the legal pages.
Restart the web services after changing it. Legal pages must always show the configured address.

PocketBase runs as `empire-accounts` and cannot read root's home. Run `deploy/install-accounts.sh` as root after
an owner email change: it validates the same file and writes only the email as `ARES_OWNER_EMAIL` to the root-only
`/etc/empire-accounts/owner.env`. systemd reads it before switching users; `accounts/pb_hooks/lib/mail.js` requires
that variable. The installer restarts `empire-accounts`. Tests use temporary made-up files via `ARES_OWNER_FILE`;
account rule tests use a made-up `ARES_OWNER_EMAIL`, never the real file.

## What the public pages cover

This file is the full internal inventory. The hub's policy covers www.ares-empire.de and its demo, the Arestemis
demo at arestemis.de, Empire accounts and the shared account server, the hub's contact forms, and app processing
that concerns people other than the owner, including signed-in support, push and Arestemis searches. Services that
hold only the owner's data (Aresus, Arestoteles, Aresync and Arestia) are documented here and omitted by name from
the public pages (owner, 2026-10-25). Shared processing that affects other people is described generically.
The apps Ares Empire, Arestemis, Aresus, Arestoteles and Arestia link the hub's pages from Settings
(`empire-ios`: `Shared/Auth/EmpireSession.swift`, `Shared/Design/SettingsScreen.swift`). The public text uses
impersonal statements, with “Sie” or “you” where the reader has to act, as in the rights section (owner, 2026-10-27).

The Aresium app and aresium.de, including its demo and contact form, use the policy at
[aresium.de/privacy](https://aresium.de/privacy) and [aresium.de/datenschutz](https://aresium.de/datenschutz) since
Aresium PR9 (2026-12-09; app and App Store links from version 1.1). That policy describes Aresium's use of the shared
account server and links back to the hub for the Empire account itself. The hub's section 6 points to Aresium's policy
in the matching language. Bank formats, bank requests and Aresium contact submissions still reach the shared account
server and are recorded below.

**Rule:** when a province is opened to other accounts (its service given to anyone but the owner, or `open` in the hub
catalog), document the processing in the policy covering that service, in German and English, **before** that happens.
If it brings a new kind of data (beyond the categories below), update the AV contract with netcup too (customer panel →
Stammdaten → AV-Vertrag).

## Facts that hold everywhere

- **Controller:** the details in the [owner file](#owner-file). A private project, no company; no data
  protection officer needed (§ 38 BDSG: fewer than 20 people process data). The owner chose the address (2026-10-25); the
  public pages show it only in the policy's controller line and the imprint.
- **Supervisory authority:** Bayerisches Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach,
  www.lda.bayern.de (checked 2026-10-24).
- **Host:** one netcup VPS in Germany runs every service below (lead, 2026-10-24); Caddy in front, TLS everywhere.
  Processing agreement (AVV) with netcup concluded in the customer panel (owner, 2026-10-25). Declared there: affected persons: Interessenten (contact and support messages), visitors of the
  websites, users of the websites and apps (registered accounts); data: Personenstammdaten (name, optional; email),
  Kommunikationsdaten (email, messages), access and usage data (login data, IP addresses, server logs, push device
  ids), content data of the applications (settings, search profiles, notes); no special categories (Art. 9). No bank,
  payment or financial data: Aresium for other people keeps its data on their iPhone (decided 2026-10-25), and
  the owner's own Aresium data on the server is his private data, not processed for anyone else. No device location.
- **DNS:** Hetzner (lead). Hetzner answers name lookups for our domains; it receives no account data.
- **No tracking** in the apps: no analytics, ads, crash-reporting or other third-party SDKs (lead; the Xcode projects
  have no packages). The hub sets `empire_session`; aresium.de sets its own `aresium_session` (described in Aresium's policy).
- **Logins:** PocketBase tokens last 30 days (`1792774800_login_30_days.js`). Website: the `empire_session` cookie
  (HttpOnly, Secure, SameSite=Lax). Apps: one Keychain item shared by the apps using the Empire login, readable only while the phone
  is unlocked, never synced off the device (`kSecAttrAccessibleWhenUnlockedThisDeviceOnly`). Services keep a 60 s
  cache keyed by the token's SHA-256, never the token.
- **Home-front SSH:** The owner's own SSH connections are logged with source IP addresses in the server journal for 14 days.

## Per service

### Accounts (PocketBase, `auth.ares-empire.de`, `empire-accounts.service`)

| | |
|---|---|
| **Data** | Email, password (PocketBase stores only a hash), `name` (optional; the apps' sign-up asks for it, the website's does not), `verified`, `approved`, `services`, `requested` (the apps an account asked for and does not have yet), `language` (`en`/`de`, for later emails), `admin`, created/updated. The saved hub ring (`ring`) was dropped on 2026-10-25 with what it held (migration `1793400000_drop_ring.js`): the ring is now the account's `services`. |
| **Where** | `/var/lib/empire-accounts/pb_data` (SQLite). |
| **How long** | Until the account is deleted. Unapproved sign-ups stay until the owner approves or deletes them (no automatic clean-up). |
| **Emails** (Resend) | Confirmation link, password reset, "login from a new location" alert (PocketBase built-in), "approved" mail to the person. The superusers receive approval requests after email confirmation and when approved accounts request more services (`pb_hooks/accounts.pb.js`). Notices include the account email, optional name, requested services and language. |
| **Notifications** (push service, since 2026-10-25) | To the account itself: that its apps are ready (none to the owner about other accounts: he gets sign-ups and requests by email, 2026-10-26) (`pb_hooks/lib/push.js`). Through Apple once the APNs key exists (push service below). |
| **Logs** | PocketBase's request log: time, method, request URI, status, user agent and referrer, among other request metadata. Settings → Logs on the server: `maxDays` 5, `logIP` false since 2026-12-07 (true from 2026-10-24), `logAuthId` false. These disable the dedicated IP and authenticated account ID fields. Account IDs can still appear in request URIs and error entries (`webauth/server.py`, `pb_hooks/lib/push.js`, `pb_hooks/accounts.pb.js`). The IP (Caddy's `X-Forwarded-For`, `trustedProxy` in the first migration) is still used in memory for rate limits. The log database is backed up as `accounts/auxiliary.db`. |
| **New-location alerts** | `_authOrigins` rows: `collectionRef`, `recordRef` (the account), `fingerprint`, `created`, `updated`. PocketBase 0.40.6 (`apis/record_helpers.go`, `authAlert`): `fingerprint = MD5(ip + userAgent)`, the user agent cut to 200 characters; no plain IP is stored. Made or refreshed at each login (password, OTP, OAuth2; not at a token refresh); at most 5 per account (`maxAuthOrigins`, the oldest go); deleted when the password changes or the account is deleted (`core/auth_origin_model.go`). A login with a new fingerprint (not the first login) emails the person the time, IP and user agent. |
| **Admins** | See the email, name, creation time, requested apps and whether the email is confirmed of accounts waiting for approval and of approved accounts that asked for another app, to decide them (`admin-visibility.pb.js`, hub `GET /api/empire/approvals`). |
| **Basis** | Account and login: Art. 6(1)(b) GDPR. Logs, rate limits and alerts: Art. 6(1)(f) (security). Deletion records: Art. 6(1)(f) (carrying out deletions reliably and documenting their outcome). |
| **Deleting** | Apps using the Empire login: Settings → Account → Delete Ares account. The account server queues deletion jobs for Arestemis and push and keeps the job records with the account ID and outcome. Those records remain after account deletion with no fixed retention period or automatic cleanup (`pb_hooks/lib/deletions.js`). An admin account cannot be deleted this way. |

### Hub (`www.ares-empire.de`, `webauth/server.py`)

- Login, sign-up and reset forms pass email and password to PocketBase on localhost with the visitor's IP (for
  PocketBase's rate limit). Account records are stored in PocketBase.
- Its log lines (journald) hold the request line and Caddy's address, **not** the visitor's IP (`address_string()`
  is the proxy). Since 2026-10-25 also: the traceback of an unexpected API error (method and path; no IP, token or
  body), and short notes when `state.json` entries are skipped or the pending count is unavailable. The system
  journal is configured for 14 days (`deploy/journald/retention.conf`). Caddy can record request details on errors.
  Its live site config is maintained on the server.
- `GET /api/empire` (website and Empire app): asks Aresium's `/api/pulse` and Aresus's overview with the visitor's
  token for the live lines, cached 60 s per account in memory, only for the provinces the account has.
- `POST /api/empire/request` (the "+", 2026-10-25): writes the account's own `requested` on the account server with
  the account's token; the hub keeps nothing.
- The intro records a flag in the browser's session storage (`empire-intro-seen`, `web/app/boot.jsx`) to avoid
  replaying in the same session (§ 25(2) no. 2 TDDDG). The contact pages' local storage is described under Website
  contact forms.
- **No third parties in the browser** (since 2026-10-25): the fonts (`web/fonts/`, `fonts.css`) and the scripts
  (React, Babel, Lucide in `web/vendor/`, byte-identical to unpkg, hashes in its README) are served by the hub itself;
  the same on aresium.de and arestoteles.de. Before that, every visitor's browser sent its IP to Google Fonts and
  unpkg (German courts ruled against Google Fonts loaded this way, LG München I, 3 O 17493/20). A new page or site
  loads nothing from another host (`webauth/test_server.py` checks the hub's pages).

### Push service (`empire-push.service`, `push/`)

| | |
|---|---|
| **Data** | Per device: app (bundle id), APNs device token, account id, `sandbox`/`production`, language, created/updated (`push/store.py`). Outbox: the last 200 notifications (time, app, account id or "all", title, body, link, language, result), never a device token. Aresus addresses its pushes to the owner's account id (since 2026-10-25), not "all". The account server's notifications go only to an account about itself ("… is ready"); none tell anyone about another account (2026-10-26). |
| **Where** | `/var/lib/empire-push/push.db`. |
| **How long** | Device: until logout, losing the app's service, Apple calling the token stale, or 60 days without re-registration (daily clean-up). Outbox: last 200 rows. |
| **Recipient** | Apple Push Notification service (title, body, link of each notification, the device token) once the APNs key exists; until then a dry run that sends nothing. Apple: for the EU, Apple Distribution International Ltd. (Ireland); its privacy policy says transfers from the EU to the US run under Standard Contractual Clauses (checked 2026-10-24; Apple was not found on the DPF list, whose search needs JavaScript). |
| **Logs** | Request line and status with the proxy address. Device tokens only as their first 6 characters in registration, removal and delivery diagnostics. System journal, configured for 14 days. |
| **Basis** | Art. 6(1)(b); the iOS permission decides whether the phone shows them. |

### Arestemis (`arestemis.service`, `~/Arestemis`)

| | |
|---|---|
| **Data** | Per account: hunts (since 2026-11-01 several, up to 30, each with an optional name; a flat search: kinds, people, places, areas, sizes, rents, move-in dates, sublets, portals, the free "extras" text; a thing search (brief 116): the search words, words to leave out, price range and VB allowance, condition, pickup places and radius or shipping, private sellers only, sites, the extras text; a page watch (brief 130): the page address, the change to look for in the user's words, how often; a Preismonitor (brief 134): the product page's address, whether to keep its price history and the alarm's limit), active/paused and times; settings (`application_mode`, `own_text` ≤ 5000 chars, `about_me` ≤ 2000 chars, notification switches); matches (listing, state new/saved/applied/dismissed, the AI's reason and warnings, the contact name from a flat listing, the application text and how it was made, whether it was found when the hunt started, how far a VB price lies over the maximum); filtered-out listings with reasons. Listings themselves are public portal data (title, rent or price, size or condition, address, district or place and distance, description, photo link); a flat listing can name a landlord or flatmate. **For things no seller name is stored** (brief 116: `contact` stays empty, the facts hold only the listing's attributes); the description is stored and sent to the model as written, so a name a seller writes into it is kept like any public listing text (security sweep 2026-11-07). For a page watch (brief 130) the server keeps the page's latest readable text (to compare the next read with), the AI's one line on what the page says now, and for each found change the changed lines; pages are public, and a page could name someone the way any public page can. |
| **"About you"** | Free text the AI uses ("22, Informatics at TUM, non-smoker"). The app's caption suggests gender and age (STATUS.md 05:27, because listings restrict on them). Nothing in it is required. |
| **Where** | `data/arestemis.db` in `/root/Arestemis`. |
| **How long** | Hunt, matches, rejected and seen rows: deleted with the hunt (`DELETE /hunts/{id}`, cascade). Asking-price records of thing searches (`item_price_records`, schema 26, Arestemis brief 254, 2026-11-07): per hunt only site, a hashed listing key, a hashed offer key, the EUR amount, fixed/negotiable and the first-seen time, no title, text, link or seller; 365 days, deleted with the hunt and the account, restarted when the search's words or limits change; public policy line added 2026-11-07. Rejected: 7 days. Listings no match needs: 30 days. Seen listing ids: 180 days. Settings are deleted with the account or when leaving Arestemis (`src/arestemis/api.py` and `src/arestemis/db.py`, `delete_account`). The access marker remains to prevent stale requests from restoring the searches. |
| **Groq** (Groq, Inc., USA) | Each flat listing that passes the exact checks: the search, `about_me`, the listing (`types/flat/prompts.py` `verify_messages`). Each thing listing that passes them: the thing search and the listing, **without `about_me`** (`types/item/prompts.py`). Each page watch's read that changed the page: the watch's description, its last "now" line and the changed lines (at most about 6,000 characters); when a watch is saved or its address or description changes, the page's text (at most about 14,000 characters), **without `about_me`** (brief 130). AI applications: the listing, `own_text`, `about_me`, the contact name. "Describe it": the sentence typed (not stored by Arestemis). The spelling check (brief 177): a thing search's search words when it is saved, and a Preismonitor "Überall"'s product words when nothing fits (kept only in the server's memory for up to 24 hours). A page watch's first read also sends up to 12 of the page's own links (address and link text) whose words match the description (brief 177). Groq is not certified under the DPF; the safeguard is the Standard Contractual Clauses in Groq's customer data processing addendum, part of its terms (lead, 2026-10-24). The policy names no Groq retention period: Groq processes the data only to give the answer, under that addendum. |
| **Cloudflare** (Cloudflare, Inc., USA; Workers AI) | Live since 2026-11-07 (`CLOUDFLARE_AI=live`, Arestemis brief 236). Only thing checks that Groq cannot answer (its free daily allowance used up, or Groq failing: error, network, unreadable answer): the thing search and the listing, **without `about_me`**, the same request as to Groq (`types/item/prompts.py`). Never flats, applications, page watches, prices, the spelling check or "describe it". Cloudflare's Workers AI data page: it does not use the content to train models and does not keep inputs or outputs after they are no longer needed (only metadata such as times and token counts). Cloudflare is certified under the EU-U.S. Data Privacy Framework, with Standard Contractual Clauses as the fallback; its data processing addendum is part of the Self-Serve Subscription Agreement without any step (Cloudflare GDPR page, checked 2026-11-07). The account is the owner's free account; no other Cloudflare service sees Arestemis data. |
| **Telegram** | Only for the account in `TELEGRAM_FALLBACK_USER` (owner): a copy of each new match to his own chat, until push works. No other account's data. |
| **Portals** | The server reads WG-Gesucht, Kleinanzeigen, Immowelt and ImmoScout24 (no user data sent). For a thing hunt it sends each chosen site the search as a search there would; no account or person is named anywhere. Kleinanzeigen (brief 116): the search words, the price range, the place and radius, private sellers or not, shipping or not. MTB-News Bikemarkt (brief 122): the search words, Germany-wide. mydealz (brief 120): nothing (one shared feed of all new deals, filtered on the server). eBay (brief 118, through eBay's official Browse API; keys since 2026-11-02, registered as storing no eBay user data): the search words, price, condition, and for pickup the town's postcode and radius. IKEA Preowned (brief 126): the search words and the town's coordinates and radius. Vinted (briefs 127/128): the search words, price and condition. On the phone, listing photos load straight from the portal's image server (`AsyncImage(image_url)`), so the portal sees the phone's IP; "Open listing" opens the portal page. **Watched pages and Preismonitors** (briefs 130, 134, 136): the server reads the address a watch or monitor names, with a real Chrome on the server when the page needs one (its own user, able to reach only the public internet). The site sees the server, not the person. A Preismonitor keeps the product's price and stock over time (public shop data, a year), shared by everyone watching the same page. |
| **Place coordinates** (OpenStreetMap Foundation, UK; Nominatim) | Approved by the owner 2026-11-02 (brief 125). When a thing search is saved, the server looks up each of its places that has none yet: the town's name and federal state, from the server's address, with an Arestemis User-Agent; never while someone types, never for places used only by flat hunts. Kept: the town's coordinates and postcode, on the place record (towns are shared between accounts, not personal data). The UK has an adequacy decision; a town name identifies no one. Attribution "© OpenStreetMap contributors (ODbL)" in the app's Fonts & licences page. |
| **Proxy provider** | Some sites are read through a proxy provider. The connection is HTTPS through the proxy, so the provider sees which site the server connects to and how much data moves, not the search or the answers. |
| **Logs** | uvicorn's access log (journald) with the visitor's IP (uvicorn trusts `X-Forwarded-For` from 127.0.0.1 by default), method, path and status; the query string (`?q=` of the place search) is dropped since 2026-10-25 (`main.py`, `_NoQueryInAccessLog`). Journald keeps 14 days since 2026-10-25 (`deploy/journald/retention.conf`). |
| **Basis** | Art. 6(1)(b) (the AI check and applications are the service asked for). |

### Aresus (`aresus.service`, `~/aresus`) and Aresync

| | |
|---|---|
| **Data** | About the owner's server and machines, not about app users: check results, incidents (30 days after resolved), uptime per day (14 days), server vitals, last deploy per repo (commit hash, subject, date), Aresync run reports per machine (machine name, OS, times, counts, log lines with repo names and commits, problems, alerts; 30 days). Machine tokens only as SHA-256. |
| **Users** | Accounts with the `aresus` service (the owner decides). Their account and push data are covered above. |
| **Telegram** | None since 2026-11-01: Aresync's alerts reach the owner as Aresus pushes (its Telegram copy retired). |
| **Logs** | uvicorn access log with client address, method, path (including query string when present) and status; system journal, configured for 14 days. Aresus uses uvicorn's default access logging (`src/aresus/main.py`). |

### Demo pages

- The hub demo shows a made-up guest (`app/samples/empire.demo.json`, `tools/empire_samples.py --web`); the Arestemis
  demo shows sample searches and listings (`Arestemis/web/app/demo.sample.json`). Their demo inputs stay in the
  browser. Requests for the hub demo and its assets are logged like other hub requests. Both demos are covered
  by the hub's policy.
- Aresium's demo answers its own API requests in the browser using a seeded sample and refuses changes
  (`app/dashboard.sample.json`). Aresium's policy covers visits to that demo. Its web server logs errors.

### patrikbreeck.com (the owner's personal site, repo `Ares-Empire/ares` in `~/ares`; public 2026-11-02, private again since 2026-11-28)

- Static pages served by Caddy from `/srv/ares` (no login, no forms, no API). Its own privacy policy and imprint are on
  the site (`content/legal/`, English and German), with the controller's facts from `content/site.json`, the same as
  here.
- Processing: only the request itself (IP address, time, URL); the Caddy block writes no access log, Caddy's error
  entries keep 14 days (journald). No cookies, no analytics, nothing from other hosts (Content-Security-Policy
  `'self'`). The look (light, dark, red) and the companions' choices stay in the visitor's browser (localStorage; the
  companions' Motion choice in sessionStorage), § 25(2) no. 2 TDDDG; nothing is sent back.
- It links the contact forms on www.ares-empire.de and aresium.de (the apps' Request access, passing only `topic` and
  `look` in the address) and the demos. The policy on the destination site covers the linked form or demo. The companions' menu shows their
  credits (`vendor/companions/NOTICE.md`), loaded from the site itself.
- A change that processes something new (a form, an embed, a log) goes into its policy first, in both languages.

### Aresium (`aresium.service`, `aresium.de`, `~/aresium`)

- The owner's own bank (VR Bank CAMT/CSV) and PayPal transactions: date, amount, balance, description, counterparty
  (names of people and shops), category, city/country, trip, the raw export row; categories, rules, corrections.
  Postgres in `aresium-db-1`. Imports through the app or website are parsed and not kept as files.
- **Only the owner:** `EMPIRE_ALLOWED_USERS` lets in only listed account ids, even with the `aresium` service.
- Manual scripts only (`npm run ai`, `npm run places`, not the import route): transactions (description,
  counterparty, amount, date, place) to Groq for categories; merchant name + city to OpenStreetMap Nominatim.
- Telegram bot and reminders (`src/bot/`) talk only to the owner's chat (`TELEGRAM_CHAT_ID`).
- The above is the owner's own data (server mode, the owner list): personal use by one person (Art. 2(2)(c) GDPR), not
  described in the public pages.
- **Everyone else: phone mode, no account** (built 2026-10-27, briefs 15, 18, 22; D7 in
  [ARESIUM-FOR-OTHERS.md](ARESIUM-FOR-OTHERS.md); `empire-ios/docs/apps/aresium/storage-and-engine.md` → "Aresium phone mode"). Aresium opens without
  a login. The bank files and everything read from them (payments with the bank's original row, the other party's
  IBAN, balances), the chosen categories, learned rules and confirmed column layouts are read, sorted and stored on
  the iPhone: SwiftData, one store per iPhone (`Application Support/Aresium/local/`), file protection complete, not
  excluded from the person's device backups. Sorting uses the bundled shop list and the person's corrections; no AI,
  no network for sorting. The app has no login. It can send contact messages, bank formats and missing bank names
  at the person's request (see the sections below). Since brief 382 (2026-12-04), it no longer asks
  `GET /api/mode` when the person is signed in to another Ares app.
- The data belongs to the iPhone. Deleted by Settings → “Delete Aresium data on this iPhone” (also any older
  per-account store left by the move-over), the lock's “Forgot the code?”, or removing the app. Widgets keep the
  newest month of spending from imported transactions, cash entries and receipts in Aresium's own App Group
  container: totals and category labels, including custom names, plus symbols, colours and the date of the
  newest entry. The snapshot is deleted with the data, and no spending snapshot is kept while the lock is on.
  Export and restore use a JSON file shared to a destination the person chooses.
- The lock (optional): Face ID is checked by iOS (the app gets only the result); the own 6-digit code only as a salted
  PBKDF2 hash in Aresium's own Keychain item, this device only.
- Receipts (brief 31, 2026-10-28): photographed with the camera or picked from the photo library; read on the
  iPhone with Vision (text and the register's QR code). The store keeps read rows, shop, date, time, total,
  currency, payment method, category, whether the reading used a QR code or text, and linked and ruled-out
  payments, among other receipt details. The image is discarded, and the raw QR payload is used for parsing.
- Import dates (overall and per account) are kept on the phone even when notifications are off. Import reminders
  and monthly reviews are local notifications. With the lock on they omit amounts and the time since the last
  import.
- Contact & support sends to the `contact` collection without login, with a required name and email address,
  the app language, and a footer naming the app, its version, the iOS version, device type and topic.
- Aresium's public policy covers these features. The netcup AVV does not include financial data from other people;
  imported bank transactions and receipts stay on the phone.

### Arestoteles (`arestoteles.service`, `~/Arestoteles`; vault `carlsenares/opinions`)

- The owner's Weltbild vault (his notes, including political views). The `arestoteles` service gives access to his
  vault and is given only to the owner and the test account (ARESTOTELES-APP.md).
- Edits from the app are committed as "the [owner file](#owner-file) (Arestoteles app)" and pushed to GitHub (GitHub, Inc., USA;
  private repo). GitHub is an active EU–US DPF participant (dataprivacyframework.gov participant 6174, next
  certification due 2027-08-03; checked 2026-10-24).
- Search (`GET /search?q=`) runs on our server (local model, brief E3); the query is not stored (uvicorn's access log
  drops the query string since 2026-10-25).
- On the phone: the vault copy and unsent quick notes in Application Support (file protection), the notes in
  Spotlight (on the device); all deleted at logout.
- Discuss: copies a prompt to the clipboard and opens `claude.ai/code`, only when tapped; Anthropic then gets what
  the user pastes, under their own Claude account.
- The website arestoteles.de keeps its own single password (the owner only), serves its own fonts and scripts,
  and links the hub's legal pages from the signed-in dashboard (`Arestoteles/web/app/panels.jsx`).

### Contact & support in the apps (brief E5)

- Collection `feedback` on the account server: account (deleted with the account), app, kind, message (≤ 5000),
  app version, system ("iOS 27.0 · iPhone"), language, created. Superusers only can read it.
- A hook mails each message through Resend to the [owner](#owner-file), Reply-To the account's email. The mailbox is at
  IONOS SE, Germany (MX `mx00`/`mx01.ionos.de`; lead, 2026-10-24).
- Manual deletion 12 months after the matter is handled (collection and mailbox). The record also cascades
  when the account is deleted. This collection has no handled-date cleanup and is outside the public sends' daily
  mail cap.
- Basis: Art. 6(1)(b) for questions about the service, otherwise 6(1)(f).

### Website contact forms (brief E7, `/kontakt`, `/contact`; Aresium's own since 2026-10-30, the hub's two since 2026-11-01)

- Anyone, no account. Three pages, each also where people ask for its app: Aresium's (aresium.de/contact and /kontakt,
  `aresium` `src/web/contact-page.ts`) and on the hub the Ares Empire's (/contact and /kontakt, which replaced the hub's
  general form on 2026-11-01 and stays the Empire's general contact) and Arestemis's (/arestemis/contact and
  /arestemis/kontakt), both `webauth/contact.py`. They post from the browser straight to the account server's
  `contact` collection: name (optional, ≤ 100), email, message (≤ 5000; may be empty when asking for the app), the
  page's language, the app (`aresium`, `empire`, `arestemis`), the topic (`kind`: get the app, question, problem, idea,
  other), and the honeypot `website` (always empty from people), created. Superusers only can read it. The pages load
  no external assets; the hub's are served only while the privacy policy in their language is. Section 4 of the hub's
  policy covers its forms. Aresium's policy covers its form.
- On the hub, the failed-send message and the note for browsers without JavaScript link to the imprint in the
  page's language for the email address.
- The hub's two pages remember the light setting chosen with their header's switch (dark removes the setting) in the
  browser's `localStorage` (`ares-empire-appearance`), as aresium.de does with its own switch (`aresium-appearance`).
  The stored value stays in the browser and is only set or cleared when the visitor uses the switch.
  Section 3 of each site's policy covers its own setting (§ 25(2) no. 2 TDDDG). On the hub, a display setting
  supplied in the URL applies for the visit and can be carried to the other language in its URL.
- Asking for an app: the email address is used to send the link for installing it (a TestFlight link the owner sends
  himself). If the owner instead invites people by email in App Store Connect, their address goes to Apple: the policy
  must name that first. Arestemis and the Ares Empire app also need an Ares account (created in the app; the policy's
  account section covers it). A request is only a contact message. The public policy has its Arestemis section since 2026-11-07 (section 6 "Arestemis", Groq and Cloudflare
  in sections 7 and 8; the owner: "lets update now, be safe"), so the `arestemis` service may go to other people.
- A hook forwards up to 30 submissions per UTC day through Resend to the [owner](#owner-file) (IONOS), Reply-To the
  given address. The cap is shared by the `contact`, `bank_formats` and `bank_requests` collections, including
  Arestia's in-app form in `contact`. Accepted records above the mail cap remain available in the admin UI. An
  overflow alert contains day and count, without message content.
- IP address: only in PocketBase's in-memory rate limiter (5 per hour per address); not in the request log (since
  2026-12-07) and not stored with the message.
- The account server deletes the record automatically 12 months after the controller sets the `handled` date
  in the admin UI. The date starts the retention period; unhandled records remain. Mailbox copies are deleted by
  hand after the same period.
- Basis: Art. 6(1)(f) (answering enquiries).

### Bank formats shared from Aresium (brief 21, 2026-10-27)

- Aresium users can choose to send a bank's file format without signing in. The account server keeps the bank name
  they type and the layout, with the creation time. The layout describes the header labels, column assignments,
  separator, and date and number formats. The create hook discards the app version and language in the request body; the
  records saved before this went live (brief 404) were cleared of them on 2026-12-07.
  Only superusers can read the `bank_formats` collection ([ACCOUNTS.md](ACCOUNTS.md) → Bank formats shared from
  Aresium).
- The app and server require recognisable labels on the mapped date and money columns whenever a layout has a
  header. This prevents a payment row or title without those labels from going through as a header. The app and
  server also reject text that looks like an IBAN, account number, email address, date, amount or long number.
  These text checks cannot identify a person's name embedded in a column label or typed as a bank name.
- Within the daily mail cap, a hook sends the bank name and layout through Resend to the
  [owner](#owner-file) (IONOS). The email has no Reply-To.
- IP address: only in PocketBase's in-memory rate limiter (5 per hour per address); not in the request log (since
  2026-12-07) and not stored with the format.
- Kept until the bank is added to Aresium, at most 12 months. The account server deletes the record automatically
  after 12 months. The email is deleted by hand. The nightly backup keeps copies as for all account data (Backups below).
- Basis: Art. 6(1)(f) for supporting more formats and rate limiting. Aresium's policy describes this send.
  The phone's outbox also handles this send (see Bank requests below).

### Bank requests from Aresium (brief 26, 2026-10-27)

- Aresium users can ask for a missing bank by sending its name without signing in. The account server keeps the
  bank name and creation time. The create hook discards the app version and language in the request body; the
  records saved before this went live (brief 404) were cleared of them on 2026-12-07. Only
  superusers can read the `bank_requests` collection ([ACCOUNTS.md](ACCOUNTS.md) → Bank requests from Aresium).
- The app and server apply the same checks to the bank name as for a bank format. They cannot identify a person's
  name typed as a bank name.
- Within the daily mail cap, a hook sends the bank name through Resend to the [owner](#owner-file) (IONOS). The
  email has no Reply-To.
- IP address: only in PocketBase's in-memory rate limiter (5 per hour per address); not in the request log (since
  2026-12-07) and not stored with the request.
- Kept until handled (the bank added to Aresium, or decided against), at most 12 months. The account server deletes the
  record automatically after 12 months. The email is deleted by hand. The nightly backup keeps copies as for all
  account data (Backups below).
- Basis: Art. 6(1)(f) for supporting more banks and rate limiting. Aresium's policy describes this send.
- The app can queue a bank name or format on the phone after connection failures, rate limits or server errors.
  It retries when opened again, drops submissions the server rejects, and stops after three server-error attempts.
  The outbox is deleted with the app's local data (`empire-ios`, `BankOutbox.swift`).

### Resend (email)

Resend (Plus Five Five, Inc.), USA: sends account emails and forwards support submissions from `noreply@ares-empire.de` (`smtp.resend.com:2465`), from AWS
`us-east-1` (the domain's SPF addresses; lead, 2026-10-24). Resend is certified under the EU–US Data Privacy
Framework; its DPA also has the SCCs. On Free, Pro and Scale, Resend keeps its own copy of sent emails and
delivery logs for 30 days ([Resend's GDPR documentation](https://resend.com/security/gdpr)). The actual plan is
not recorded in the repo.

### Backups and copies

- **Nightly backup** since 2026-10-25 ([BACKUP.md](BACKUP.md)): every service's data that cannot be rebuilt
  (accounts including PocketBase's auxiliary database, Arestemis, Aresus, push, Aresium, the hub's data and the
  services' configuration). The server retains the 7 newest copies (plain, root only). The owner's MacBook keeps
  the 7 newest copies plus the newest from each of the 4 most recent weeks and 6 most recent months, encrypted with
  age. Backups made before IP logging was turned off on 2026-12-07 can still contain the logged IP addresses. The
  server copies are covered by the netcup AVV. Deleted data leaves the backups when the last copy
  containing it expires, usually after about 7 days on the server and about 6 months on the Mac.
- The one-off copies made during the builds of 2026-10-24/25 (`pb_data.before-*`, `/root/arestemis-backup-*`,
  `/root/backups/`, `state.json.bak-*`) were deleted on 2026-10-25. A copy made before a migration is deleted once the
  migration is checked live.

## Published

2026-10-25: the owner approved the text, the AVV with netcup is concluded, journald keeps 14 days
(`deploy/journald/retention.conf`), the address is filled in (his choice), the imprint's second contact route is the
contact form.

2026-10-26 (ring-access): section 5 of both policies: the saved hub ring ("the applications selected in the hub" /
"die im Hub ausgewählten Anwendungen") is gone from the list of account data, since it is no longer stored. The
controller's notice about sign-ups and access requests stays an email (no push notification), so that passage is
unchanged.

2026-10-27 (Aresium): section 6 → "Aresium" added to both policies (the owner approved the text with his notes); section
5's first sentence names Aresium as usable without an account; section 7's Resend line names bank formats and bank
names; section 11 names Aresium's contact form. Published by merging to main; the account server's bank_formats and
bank_requests inboxes and the "[Aresium]" contact email were deployed the same day.

2026-10-28 (Aresium receipts): section 6 → "Aresium", one paragraph on receipts in both policies (camera or photo
library, read on the iPhone, photo discarded, what is stored, nothing transmitted); the owner approved the text.

2026-11-01 (the hub's contact pages): section 4 of both policies names the contact forms on www.ares-empire.de
(among them /contact, /kontakt) and aresium.de, the chosen topic and the install link for a request for an app;
section 3 names the look remembered in the browser by the switch on aresium.de and on the hub's contact pages
(localStorage, § 25(2) no. 2 TDDDG). The owner approved both texts; published with the pages.

2026-11-02 (patrikbreeck.com public): the site's own policy (section 4: the companions on the home and apps pages,
section 5: the contact forms it links) and imprint; the owner approved those sections, the rest follows this file's facts,
checked against the server the same day. Password and noindex removed (Caddyfile, `content/site.json` `public`).

## To do (follow-up builds)

1. ~~**Delete your account** in every app.~~ Done 2026-10-25 (briefs F1/F2): every app creates, leaves and deletes the
   account (Settings → Account); deleting reaches every service with per-account data (`deletions` jobs: Arestemis,
   push); leaving an app deletes its server data first (`DELETE /api/arestemis/me`). The website has no delete button
   yet (the policy names the apps and email). The optional name is now also asked at sign-up in the apps.
2. ~~**Self-host the website fonts and scripts.**~~ Done 2026-10-25: hub, aresium.de and arestoteles.de serve them
   themselves; the policy's "Externe Inhalte" / "External content" section and the Google/unpkg lines are gone (the
   sections after it moved up by one).
3. ~~**Search terms in logs.**~~ Done 2026-10-25: Arestemis and Arestoteles drop the query string from uvicorn's
   access log (path, status and IP stay, 14 days).
4. ~~**Links.**~~ Done 2026-10-25: the login pages, the apps' Settings, and the signed-in hub, aresium.de and
   arestoteles.de (a quiet "Privacy · Imprint" line, desktop and phone) link the privacy policy and imprint.
5. ~~**Backups.**~~ Done 2026-10-25: the one-off copies are deleted, the nightly backup runs ([BACKUP.md](BACKUP.md)),
   and the policy's section 9 (Speicherdauer / Storage period) names it and its periods (the owner approved the text
   2026-10-25).
6. ~~**Aresium for other people, before it opens**~~: done 2026-10-27. The hub's policy originally documented this
   under section 6 → "Aresium"
   (German and English, approved by the owner with his notes: no PayPal, no "no AI", no account talk): the bank data,
   categories and sorting stay on the iPhone and never reach our servers; deleting, export and device backups, the
   lock, sending a bank's format or a missing bank's name ("Bank formats" and "Bank requests" sections above), and
   contact through the contact form's route. Section 5 said that Aresium works without an account. Aresium's own
   policy now covers this processing. The netcup AVV needs no change. The `aresium` service stays with the owner's own accounts (the hub catalog
   has Aresium as "coming-soon", so nobody can ask for it). If anyone else ever gets it, builds before brief 382 ask
   `GET /api/mode` for them, and the policy must name that request again before; since brief 382 (2026-12-04) the app
   asks nothing. The legal check of the server route (AVV entries,
   Groq, transfers, Art. 9, Art. 30, DPIA) is kept on branch `codex/03-aresium-privacy` in case server sorting comes
   back.
7. ~~**Aresium's own contact form (aresium.de/contact, /kontakt), before it goes live**~~: done 2026-10-31. The hub's
   policy covered it at launch. Section 4 of Aresium's own policy now covers it.
8. ~~**The hub's contact pages (Ares Empire, Arestemis; 2026-11-01), with or before them going live:**~~ done 2026-11-01
   (the owner approved section 4 and the optional section 3 sentence; published with the pages). Before: section 4 of both
   policies says the topic is processed "on aresium.de" only; the hub's pages send it too, and the app. Drafted on
   ares-empire branch `contact-pages-privacy` (section 4: the contact forms on www.ares-empire.de and aresium.de, the
   chosen topic, a request for an app), **needs the owner's OK**. Optional, his call: a sentence in section 3 on the look
   remembered in the browser by the switch on aresium.de and the hub's contact pages. Set "Last updated" / "Stand" to
   the day it is published. No new recipient, no change to the netcup AVV (the same collection, server and mailbox).
9. **Arestemis look searches and demo links.** The look-search code has an Anthropic route when configured
   (`Arestemis/src/arestemis/main.py`, `Arestemis/docs/OPENAI.md`). Confirm the deployed provider routing, retention
   and transfer terms for the public policy. The Arestemis demo also needs links to the hub's privacy policy and
   imprint.
