/* Ares Empire — the manifest the hub renders from (window.EMPIRE).

   This is the machine-readable source of truth for the website: the orbital circle
   (projects), the EXPANSIONS board (ideas) and the timeline (chronicle) all read from
   here. It is the web-facing twin of the root EMPIRE.md — Claude Code keeps the two in
   step, and the CONQUER flow appends to `projects` / `chronicle` here when one is forged.

   Edit this file (or have Claude Code edit it) to add a service — the ring grows on
   its own, no UI code change. Keep it plain data; no imports, no build step. */
(function () {
  "use strict";

  // status vocabulary — the empire's martial states (drives the gold status word on each tab)
  const STATUS = {
    SCOUTED:    { label: "SCOUTED",    tone: "scout"  },  // an idea, not yet built
    MUSTERING:  { label: "MUSTERING",  tone: "muster" },  // declared & gearing up — not started yet
    BESIEGING:  { label: "BESIEGING",  tone: "wip"    },  // under active conquest (WIP)
    CONQUERED:  { label: "CONQUERED",  tone: "live"   },  // live and held
    FORTIFYING: { label: "FORTIFYING", tone: "hold"   },  // live, under maintenance
  };

  const EMPIRE = {
    name: "ARES EMPIRE",
    tagline: "The hub of the empire — every Ares service, one throne.",

    // ── the services in orbit (the ring). order = orbital order ──────────────
    projects: [
      {
        slug: "aresium",
        name: "Aresium",
        url: "https://aresium.de",
        logo: "brand/hermes.webp",
        status: "CONQUERED",
        domain: "aresium.de",
        blurb: "Personal finance from your bank's own exports — imported, sorted and understood.",
        // detail: the full-screen province page. Any field may be omitted — the page shows a
        // tidy empty state for what isn't filled in yet. `changelog` falls back to the chronicle
        // entries tagged with this slug.
        detail: {
          about: "The empire's personal-finance command. Aresium reads the exports of 17 banks and PayPal, " +
            "and CAMT and MT940 files from any bank, with no bank login and no aggregator in between, sorts " +
            "every payment into a category by itself and learns from each correction. It shows spending and " +
            "income by month and category, the monthly average and the fixed costs. A website and an iPhone " +
            "app; on the iPhone the data stays on the device.",
          features: [
            "CSV from 17 banks, CAMT and MT940 from any bank, PayPal, Excel and ZIP files",
            "Sorts by itself with known shops and local places, learns from every correction",
            "Spending and income by month and category, each day's payments",
            "The monthly average and the fixed costs, found on their own",
            "Quick sort, many payments at once, money paid back linked to its expense",
            "On the iPhone: data on the device, Face ID lock, receipts from a photo",
          ],
          setup: "",
          wip: [],
          ideas: [],
          changelog: [],
        },
      },
      {
        slug: "arestoteles",
        name: "Arestoteles",
        url: "https://arestoteles.de",
        logo: "brand/arestoteles.webp",
        status: "CONQUERED",
        domain: "arestoteles.de",
        blurb: "AI portfolio strategist — theses, falsifiers, conviction.",
        detail: {
          about: "An AI portfolio strategist. Arestoteles forms theses, names the falsifiers " +
            "that would break them, and tracks conviction — so positions are held or cut for " +
            "stated reasons rather than noise.",
          features: [
            "Thesis + falsifier tracking",
            "Conviction scoring",
            "Telegram control",
          ],
          setup: "",
          wip: [],
          ideas: [],
          changelog: [],
        },
      },

      {
        slug: "arestemis",
        name: "Arestemis",
        url: "https://arestemis.de",
        logo: "brand/artemis.webp",
        status: "CONQUERED",
        domain: "arestemis.de",
        blurb: "Searches that run for you — flats, things for sale, prices and web pages.",
        detail: {
          about: "The huntress. Arestemis runs searches from the iPhone: flats and WG rooms on the " +
            "housing portals, things for sale on marketplaces such as Kleinanzeigen, Vinted and eBay, " +
            "a product's price in one shop or across shops, and any web page, watched for a change " +
            "described in words. Every new find is checked against the whole search, first by its " +
            "fields and then by an AI reading its full text, and a push arrives when one fits. It " +
            "began as FlatSniper, a Telegram bot for flats.",
          features: [
            "Flats and WG rooms on WG-Gesucht, Kleinanzeigen, Immowelt and ImmoScout24",
            "Things for sale on Kleinanzeigen, Vinted, eBay and more, with what must be and what would be nice",
            "Preismonitor: a product's price in one shop or across shops, with a push under a chosen price",
            "Page watch: any web page, for a change described in words",
            "An AI check of every new find, and a push when one fits",
            "Application texts for flats",
          ],
          setup: "", wip: [], ideas: [], changelog: [],
        },
      },
      // ── MUSTERING: declared provinces, gearing up — not built yet ──────────────
      {
        slug: "aresolus",
        name: "Aresolus",
        url: "",
        logo: "brand/aeolus.webp",
        status: "MUSTERING",
        domain: "",
        blurb: "Flight finder — hunts the best flights; trains and more to come.",
        detail: {
          about: "Keeper of the winds. Aresolus searches for the best flights for a trip and " +
            "surfaces the strongest options; rail and other modes are planned.",
          features: ["Best-fare flight search", "Flexible date / route hunting"],
          ideas: ["Trains & buses", "Price-drop alerts"],
          setup: "", wip: [], changelog: [],
        },
      },
      {
        slug: "aresync",
        name: "Aresync",
        url: "",
        logo: "brand/janus.webp",
        status: "BESIEGING",
        domain: "",
        blurb: "Git sync across Windows & Mac — every repo, everywhere, automatically.",
        detail: {
          about: "The two-faced god of thresholds. Aresync keeps every " +
            "project in step across the Windows Lenovo at home, the MacBook on the go and the " +
            "server — it mirrors all GitHub repos locally, auto-commits and pushes local work, " +
            "and pulls everything else. The macOS half runs live; the Windows half is built and " +
            "awaiting setup.",
          features: [
            "Mirrors every GitHub repo locally",
            "Auto commit → rebase → push",
            "macOS LaunchAgent (login + daily)",
            "Windows Task Scheduler",
          ],
          setup: "",
          wip: ["Windows machine setup", "IntelliJ / Artemis uni-project sync"],
          ideas: [],
          changelog: [],
        },
      },
      {
        slug: "aresus",
        name: "Aresus",
        url: "",
        logo: "brand/zeus.webp",
        status: "MUSTERING",
        domain: "",
        blurb: "The watchtower — monitors every province, alerts when one falls.",
        detail: {
          about: "Zeus on the throne, watching all. Aresus is the empire's watchtower: it monitors " +
            "every project, alerts the moment something goes down, and gathers status in one place.",
          features: ["Uptime & health monitoring", "Down alerts", "Single status board"],
          setup: "", wip: [], ideas: [], changelog: [],
        },
      },
    ],

    // ── Expansions: future plans (the EXPAND view). Open one → it pre-fills the Forge. ──
    ideas: [
      { title: "Empire accounts", note: "One account for every service and app: sign up with email and password. Once your account is approved, every province trusts the login." },
      { title: "iPhone apps", note: "Real native apps via TestFlight, starting with Aresium — then widgets. Code in the empire-ios repo." },
      { title: "Aresgora", note: "A public agora: the empire's outward-facing landing for the services people can actually use." },
      { title: "The Council", note: "Open work and decisions in one place, so nothing waits unnoticed once a session moves on. A scan of every repo finds work that was built but never merged or shipped; sessions name themselves by topic, and open work goes to its topic's session. Decisions and actions that need a person show up in Aresus's “Waiting on you” tab: one tap answers, or opens the session that asked. Building since 2026-11-06." },
    ],

    // ── Chronicle: what was done, newest first (Claude Code appends here) ──
    chronicle: [
      { at: "2026-12-06", project: "aresium", text: "Before the App Store, everything Aresium sends was checked for what it gives away. Contact & support without a login now asks for a name and shows the exact line that goes with the message (app, version, iOS, language). A bank's layout is shared only when its first line really is a header, so no payment's text can go with it; the server refuses any other and no longer keeps the app's version or language with it. Both changes come with the next build. In App Store Connect, Aresium is set to free in 174 countries, released by hand after Apple's review." },
      { at: "2026-12-06", project: "aresium", text: "Aresium 1.0 is on TestFlight (build 32), the version meant for the App Store. Settings lists every import, and any import can be deleted again with the payments it added; when a new payment matches one already there only by day and amount, Aresium asks whether it is the same. And a sort that fails after an update no longer locks anyone out: the app opens with the payments as they were stored." },
      { at: "2026-12-06", project: "empire", text: "The contact form and the bank sends are ready for strangers before Aresium goes to the App Store: each kind of send takes at most 300 a day and the owner gets at most 30 emails a day from them, records delete themselves after 12 months, and every email to the owner is built in one place, so nothing a sender types can pass for the server's own lines." },
      { at: "2026-12-05", project: "aresium", text: "Aresium's layout chooser now swipes as the lock screen's wallpapers do (build 31): its row of cards is the iPhone's own scrolling, one card a swipe, springing back at the ends, instead of a gesture and spring of its own." },
      { at: "2026-12-05", project: "aresium", text: "A receipt is now joined to a bank payment only while that payment is still free (build 30). If another receipt took it in the meantime, or the receipt was changed, Aresium says so and joins nothing; questions that no longer fit go away. In German the month's “Ergebnis” is now “Summe”, and the layout chooser swipes more lightly: a quarter of the way or a short flick turns to the next layout." },
      { at: "2026-12-05", project: "aresium", text: "Aresium has three layouts to choose from (build 29). It opens on Numbers: the month's result in large, income and expenses, and every month below with its bar. Categories shows three numbers above one list, and Graph is the screen as it was. They are switched the way iPhone wallpapers are: hold an empty spot, swipe, use. The cards in the chooser are the real screens with one's own data. The tour explains the layout in use. A widget or a message now leads to the right page even when a window is open, and waits while something is being typed there." },
      { at: "2026-12-05", project: "arestia", text: "The flat's hall got a light that turns on by itself: an LED rail in a corner, which the flat service dims up when the motion sensor sees someone and off again soon after. Each part of the day has its own brightness and time to stay on (a little brighter in the evening, very low at night, only when it is dark). Arestia build 7 shows it with a brightness slider and a Motion screen where these phases are set on a 24-hour bar." },
      { at: "2026-12-04", project: "aresium", text: "Aresium shows everything now and runs entirely on the iPhone (build 28). Each month ends with \"Not counted\": transfers between one's own accounts and money put into savings or investments, with their lists, so a wrongly sorted one can be found and corrected. Under the month's heading stand the other total and whether the month ended up or down. Categories can be searched, and correcting one can apply to this payment and new ones only. Trade Republic's files are read, and salaries are sorted better. The app no longer has a login or any connection to a server. It is the first build on the way to the App Store." },
      { at: "2026-12-03", project: "aresus", text: "The always-on computer in the flat is now on Aresus's overview: whether it is connected and whether its flat service is running, with its history behind a tap. And a question from Claude can carry a command or text with its own copy button (Aresus build 13)." },
      { at: "2026-11-19", project: "aresium", text: "Money paid back can now count either way: a switch in Settings decides whether a payment linked as paid back comes off the totals, as before, or whether both payments count in full, as spent and as received, in their categories too. A short line under the totals and on a category's page says which way it counts and how much was paid back. Both the iPhone app (build 27) and aresium.de have it. Settings → Fonts & licences in the app now also shows the licences of the four code packages its engine includes, and the engine's build stops when a package's licence would be missing." },
      { at: "2026-11-12", project: "arestemis", text: "Arestemis can now search for a look, not only for words. For a search with a described look, Claude looks at each listing's photos, scores how close it comes to that look and says why; listings below the chosen minimum go to Filtered out with that reason. Thumbs up or down on a finding or a filtered-out listing teach it what is meant. Such a search also works through everything already for sale, ten listings at a time behind new ones, and its text checks run on Claude Haiku, so the other searches keep the free models. In the app, every listing page now opens with its photos." },
      { at: "2026-11-09", project: "aresus", text: "Files sent from the iPhone to the MacBook can now be as large as Aresus allows (200 MB): the web server in front of it refused every upload over 4 MB, so three of seven photos shared at once never arrived. A broken-off upload now ends cleanly on the server, and the app sends a file again as a new drop when the server no longer has it, instead of failing for good. Aresus also stopped taking any Linux machine for the server: AresOS, the laptop's own Linux, had raised a \"has not reported\" alarm after 30 minutes in Windows; the server is now marked as such, and every other machine only turns inactive after three days." },
      { at: "2026-11-08", project: "empire", text: "The public code got a licence and a front page. Aresium, the iPhone apps, the hub, Arestoteles, AresOS and the companions are free to use, change and share for non-commercial purposes (PolyForm Noncommercial 1.0.0); commercial use requires permission from the Ares Empire, and patrikbreeck.com's code stays all rights reserved. Every README now says what its app does today (Aresium reads CSV from 17 banks, CAMT and MT940 from any bank, Excel and ZIP; four iPhone apps share one account, Aresium needs none) and lists the parts from others with their licences. AresOS got a front page with its status, its design moved to its own file. On GitHub the organization shows the Empire's bust, a short description, a front page with the apps' banners and six pinned repos, and a shared repo link shows its banner. patrikbreeck.com's apps page links each app's code." },
      { at: "2026-11-07", project: "arestemis", text: "Arestemis now says what a thing usually costs: for each search it keeps the asking prices of the listings that fit, shows the usual range and the cheapest of the week, and marks a listing as cheap, expensive or unusually cheap (often bait). Its checks got fairer too: a listing is no longer sorted out for a distance it never had or for a wish it simply does not mention, and a Vinted search now asks the site itself for the right size and colour, so its pages show mostly candidates." },
      { at: "2026-11-07", project: "empire", text: "Every push now runs the tests. GitHub tests aresium, the hub, Arestoteles and the personal site's owner checks, and the five iPhone apps' unit tests on a simulator; the private services run theirs with one command on the MacBook. The first runs found two real faults (a test file that depended on the time zone, out-of-date hub previews). The iPhone tests no longer depend on how busy the machine is, and Release builds leave out the sample data, checked by a script before each upload." },
      { at: "2026-11-07", project: "aresium", text: "Aresium reads a Sparkasse's statements as they come, a ZIP of daily CAMT files, and Excel exports, without unzipping or converting first, and sorts a few more cafés, bars, clinics and bike shops by itself (10 fewer misses in the test set, the original payments stayed unchanged). A review of the new reader by another session found that a crafted Excel file could exhaust the app's memory and that a ZIP could merge two look-alike payments; both were fixed before testers got it. Automatic import was researched: the banks' own FinTS interface can fetch transactions straight from the iPhone with no server in between, once the banking association registers Aresium and Apple's rules for individual developers are clear (aresium/docs/AUTO-IMPORT.md). Build 26 went to Apple's review for testers." },
      { at: "2026-11-07", project: "aresync", text: "A file sent from the iPhone that already reached the MacBook no longer shows as “Not sent”. A receipt had landed in Rechnungen, but the phone missed the server's confirmation, sent the file again a day later and took the server's refusal for a failure. Now the app asks the server before it sends a file a second time, and clears such leftovers by itself when it opens. Aresus build 10." },
      { at: "2026-11-07", project: "aresync", text: "Claude's questions now arrive as one short push from Aresus (“Claude has a question”, or “Claude is waiting for you” when a session needs an answer to continue), without the question's text, and an answer in the app wakes the session that asked within seconds, even when it sits idle (a small background hook in every session, on the MacBook, the laptop and the server; tested with a real question). An answer in the chat itself now closes the question too, and each question in the app has a field for a written reply. Sessions no longer send a push of their own for a question." },
      { at: "2026-11-06", project: "arestemis", text: "A search for things now asks what must be and what would be nice: “Muss sein” sorts out listings that clearly break it, “Wäre schön” never does. Sizes, colours and materials come from the sites' own fields, so a size-41 shoe no longer reaches a size-43 search, and clear cases are decided at once without the slower text check. Listings that could not be checked in time no longer vanish: they stay seven days under “Nicht rechtzeitig geprüft”. App build 23." },
      { at: "2026-11-06", project: "aresus", text: "The empire keeps its open work in one place now. A scan of every repo finds work that was built but never merged or shipped; Claude sessions name themselves by topic and hand open work to the session on that topic; and only questions that need a person show up in Aresus's new “For you” tab, where one tap answers. Aresus build 9." },
      { at: "2026-11-05", project: "arestemis", text: "Arestemis's Preismonitor reads shipping costs on more sites now, so most offers compare by their real total; a price that only holds with a coupon counts at its normal price; and an offer whose shipping a shop does not state is no longer hidden: it shows in price order with “+ Versand unbekannt”, and its alarm says so, while the price curve keeps only known totals. App build 18." },
      { at: "2026-11-04", project: "aresium", text: "Aresium reads Sparda-Bank: a tester asked for it, and all eleven Sparda-Banks now run on the same online banking as the Volksbanks, so their files are read like a VR bank's and the account is named Sparda-Bank. The \"How do I get my file?\" guide has its steps in German and English, and build 23 went to TestFlight for testers, who can now join through a public link." },
      { at: "2026-11-04", project: "arestemis", text: "Arestemis's Preismonitor “Überall” got its second round: every offer is checked to be the product itself, so a case never counts as the headphones' price; words that name a family or a kind of product get up to four concrete suggestions or a way to a search for things; the monitor compares the price including shipping, or finds stores near a chosen place for pickup; and “Auch gebraucht” adds used listings from marketplaces to the same page. A Codex orchestrator built and tested every step live on the real sites, the app's screens included. App build 17." },
      { at: "2026-11-04", project: "arestemis", text: "The Preismonitor can watch a product everywhere now (“Überall”): type a product such as AirPods Max 2, and optionally a colour or size in words, and within seconds Arestemis finds it on price comparison sites, shops and marketplaces, shows the cheapest offer with its shop and every shop's price, keeps the cheapest price as a curve and sends a push when it falls under a chosen price. A list shows every site it checks, each with a switch, and a button suggests a shop that is missing. Thing searches also got more accurate after a check of 747 real listings: a complete article sold with extras, another name or language for the same thing, and a shipped offer from far away are no longer turned down by mistake. App build 16." },
      { at: "2026-11-03", project: "arestemis", text: "One Arestemis search can now look for several similar things: up to five search words, such as ties from three makers, each read on every chosen site, with one description of what fits per word and one list of results. Behind it, every site is now read three ways (the page's own data, its layout, its plain text), so a site that changes its layout no longer silently loses a listing's facts; a check per site alerts within the hour if it does, and an AI fills in facts that only the ad's text states. App build 15." },
      { at: "2026-11-03", project: "aresium", text: "The Aresium website caught up with the iPhone app: fixed costs and the monthly average, money paid back, search, the day and name pages, renaming, changing many payments at once, going through what is not sorted name by name, and categories made where one is chosen, on desktop and phone, in English and German, and all of it in the demo. Checking the new version on the real data showed that the balance line had been wrong for weeks, on the website and in the app: on a day with several payments, whichever was stored last decided it, and two accounts were mixed into one number. It is now each account's balance at the end of the day, read from the chain of its bookings, added up." },
      { at: "2026-11-03", project: "arestemis", text: "Arestemis's listing pages read like listings now: the numbers a search asks about in one card, a dash where the listing does not say, a few short notes on what to check, and the site's button first, while the application text moved to a quiet button. Where a site shows only a preview of the text, the page says so instead of looking cut off. New search lost most of its words: one line and one example per kind. Underneath, the AI was measured on 168 hand-labelled cases from real hunts, so things are now checked by a smaller model, and page watches on shop lists no longer take another product's price for the watched one. App build 14." },
      { at: "2026-11-02", project: "empire", text: "The code of the Ares Empire is public on GitHub: Aresium, the iPhone apps, the hub, Arestoteles and patrikbreeck.com, each a fresh repo whose history holds no personal data (name, address and email come from one file outside the repos, and the privacy check now lets commits that remove such data through). Arestemis, Aresus and Aresync stay private; the old repos are kept as private archives." },
      { at: "2026-11-02", project: "aresium", text: "Aresium now says what a month costs on average and how much of it is fixed: under the overview's total, the average of the finished months and the fixed part, which opens the fixed costs (rent, subscriptions, insurance), each found by its amount, how often it comes and a steady day, with when the next one is due; a cancelled subscription moves to Ended, and one counted by mistake is taken out with a long press. The income side shows regular money in the same way. Aresium also went to Apple's beta review for testers outside the empire, and a walk through a fresh install fixed three snags for newcomers first: skipping the category list left everything unsorted, the first days of a month showed almost nothing, and a German button read like 'delete'. Build 19 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "arestemis", text: "Arestemis explains itself now: a tour of eight steps, shown once after the first login and again from Settings, walks through sample searches in the app's own language, from starting a search to what a Preismonitor and a page watch are for. The tour was added because \"Webseite beobachten\" read as too vague, and the tour's frame is shared with Aresium's, whose tour looks exactly as before. App build 13." },
      { at: "2026-11-02", project: "aresync", text: "Aresync carries files from the iPhone to the MacBook from anywhere: in Aresus's Aresync tab a photo, a camera picture or any file is sent with a folder in Documents or Downloads chosen on the phone (a new one can be made there, or Sort later) and a name. The server encrypts it on arrival with a key whose secret half only the MacBook holds; the Mac's own program fetches it within a minute while the Mac is awake, puts it in place without overwriting anything, and a quiet push says it was delivered. The first file from the phone landed on 2026-11-02 (Aresus builds 2 and 3); sent files are deleted from the list with a swipe as in Mail. Aresus in the iPhone's share sheet comes next." },
      { at: "2026-11-02", project: "arestemis", text: "Arestemis has a fourth kind of search, the Preismonitor: one product in one shop, its price kept as a curve over 30, 90 or 365 days, a push when it falls under a chosen price or is back in stock, or both, switchable at any time on the monitor's page. It reads the shop's own product data first and asks the AI only where a page has none. New search became a page of four cards with examples, and every search can be renamed in place without starting it again. App builds 11 and 12." },
      { at: "2026-11-02", project: "aresium", text: "Aresium links money paid back for several payments at once: select the expenses someone paid back, tick the payments that came in from them, and the money is shared out expense by expense, the oldest first, each paid back in full before the next, until it runs out; or the other way round, several transfers paying back one expense. Before linking, a summary shows what each expense gets back and what stays open or still counts as income, and one undo takes every link back. A payment that came in can never pay back more than it brought. Build 18 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "aresium", text: "Bank files reach Aresium from anywhere now: shared from Files, Safari or AirDrop it opens and imports them, and a file dragged from Files onto its main screen is imported the same way, held until the lock opens. Watching the share sheet end to end for the first time found two bugs, both fixed: iOS's copy of a shared bank file was never deleted after reading, and an MT940 statement shared while Aresium was closed was refused. Build 17 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "aresium", text: "Aresium can take money paid back off what was spent: when someone pays back an expense, all of it or a share, the two payments are linked by hand on either payment's page (suggestions first: the same amount, half, a third, within days; a search for paybacks in parts), and only one's own share counts as spent, in the expense's month and category, while the payback no longer counts as income. Nothing is matched without asking, and every other payment still counts as it happened. The feature came about because Aresium's overview was counting shared expenses in full. Build 16 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "arestemis", text: "Arestemis can watch a web page now: give it an address and say in your own words what to look for (\"when KALLAX costs under 45 €\", \"when the Mensa has Schnitzel\"), and it reads the page every 15 minutes to once a day and tells you when it happens. Only a change goes to the AI, a list that merely reorders is no change, and a page that refuses the server is shown as stopped rather than knocked on again; pages of the sites it hunts and anything inside the server's own network are refused. It was tried on 17 real pages first. eBay went live the same afternoon with its own keys, and the app's Angebote tab now shows what is new grouped by search, and each search's listings on their own, with a search over all found listings, best match first. App builds 9 and 10." },
      { at: "2026-11-02", project: "aresium", text: "Selecting payments in Aresium works like Mail now: a finger sliding down the circles ticks every payment it passes and unticks them again on the way back, and held near the top or bottom the list scrolls on by itself. Selecting also became calm: a recording showed why the selection felt bouncy (each tick slid its circle in from the side and the count rolled letter by letter), so a tick now simply appears. Build 15 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "aresium", text: "Aresium can go through what is not sorted name by name: after an import it offers to show the unsorted payments grouped by who they are with, the most payments first, and one tap on a category sorts all of a name's payments at once and teaches Aresium the name for the next import. Money in and money out of the same person are separate cards, skip and undo are always there, and nothing already sorted is touched. Not sorted's list starts with the same offer. Build 14 went to the phone through TestFlight." },
      { at: "2026-11-02", project: "arestemis", text: "Arestemis hunts on five sites for things now: besides Kleinanzeigen and MTB-News Bikemarkt it reads mydealz's deals, IKEA Preowned (used IKEA furniture near the search's towns, which OpenStreetMap now gives coordinates) and Vinted. Each was tested with a real hunt: Kallax shelves near Garching with the accessories filtered out, Levi's 501 on Vinted with brand, size and the buyer-protection fee. The app greys a site that cannot serve the chosen delivery (IKEA only for pickup, Vinted and mydealz only shipped). App build 8." },
      { at: "2026-11-02", project: "arestemis", text: "Arestemis became a hunter for more than flats: an account can run several hunts, and a new kind of hunt looks for things for sale on Kleinanzeigen (search words, words to leave out, a price with an allowance for negotiable prices, condition, pickup near a place or shipping, private sellers). The AI check filters out spare parts and accessories and warns of signs of a scam; a new hunt checks what is online once, quietly. Things are read every 3 minutes and each site has an hourly budget, so the flat hunt keeps its pace. Underneath, the server was split into a shared hunting core and one search type per kind, proven to find exactly the same flats before and after. App build 6." },
      { at: "2026-11-01", project: "aresium", text: "Aresium knows Germany's local places: a list of 264,744 shops, restaurants, cafés, practices and other places from OpenStreetMap sorts a payment at a place it knows into its kind, packed so it costs the iPhone about 13 MB (as plain data it took 103 MB, measured and refused first). With a third round of sorting fixes, a fresh import of the same test files now finds 984 of 1,246 payments sorted on day one and needs 103 corrections over 14 months instead of 111. The list can be downloaded at aresium.de/osm under the ODbL. Build 13 went to the phone through TestFlight." },
      { at: "2026-11-01", project: "empire", text: "The Ares Empire and Arestemis got contact pages like Aresium's: www.ares-empire.de/contact (German /kontakt) replaces the hub's old form and stays the Empire's general contact, and www.ares-empire.de/arestemis/contact is Arestemis's own. Each is one form for asking for the iPhone app and for questions, problems and ideas, in the app's own look, light or dark, in words that address no one, and both share one form with Aresium's. patrikbreeck.com and the hub's demo now ask for each app on its own page." },
      { at: "2026-11-01", project: "aresium", text: "Aresium can now change many payments at once: a circle in a category's list ticks payments as in Mail, and Kategorie or Name moves, adds to or renames all of them with one question for their shops and an undo. Saving an added category now asks whether to leave the old one and whether the shop's other payments should get it too. Build 12 went to the phone through TestFlight, with the first round of sorting and reading fixes." },
      { at: "2026-11-01", project: "aresium", text: "Aresium now measures how well it reads bank files and sorts payments, with test sets of 228 hard bank files and 2,039 invented payments whose right answers two independent AI judges set without seeing each other. The first round of fixes found against them: sorting leaves far less unsorted (missed 304 to 135, wrong 21 to 4, and as well on the held-back part nobody looked at), and no test file is read wrong any more (40 silent errors to 0). A category name that exists is now used instead of refused (Freunde for income too), and categories can be renamed and deleted, their payments sorted again. Build 11 went to the phone through TestFlight." },
      { at: "2026-11-01", project: "aresium", text: "Aresium can search: a magnifying glass finds a name, your own or the bank's, best match first, and opens all its payments. A tap on a day of the graph opens that day's spending and income, side by side to swipe. A shop now shows one name even when its bank line changed over the year (Vinted, Apple), and unsorted money in reads Nicht sortiert. Build 10 went to the phone through TestFlight." },
      { at: "2026-11-01", project: "arestoteles", text: "Arestoteles on the phone, its first evening: a note now closes the moment it is saved and goes to the vault's Inbox in the background, also when the app is left right away; a note that cannot be sent waits on the phone and the tabs say so. The vault is unpacked and indexed away from the screen's work, so the app no longer stalls when the vault loads or after an edit. Build 2 went to the phone through TestFlight." },
      { at: "2026-11-01", project: "empire", text: "The Empire app was uploaded to TestFlight for iPhone testing, so all five Empire apps can now be tested on the same phone. A check of everything that differs between the simulator and a real iPhone found nothing in the way." },
      { at: "2026-11-01", project: "arestoteles", text: "Arestoteles was uploaded to TestFlight for iPhone testing. Its Aristotle lost the watermark an image tool had printed across the face: the app icon, the app, arestoteles.de and the hub's ring now show the hub's clean bust. When the app drops its saved notes after a logout in another Ares app, they now leave iPhone search too, and its copy of the vault stays out of the iPhone's backups, since it can always be downloaded again." },
      { at: "2026-11-01", project: "aresium", text: "Aresium lets every category have a side: one's own categories now work for money in too, and a spending category that also gets money back (Freunde, when a friend pays back) can be offered for money in from the change window, without cluttering the menus. Every payment now counts once, as it happened: money out as Ausgaben, money in as Einnahmen, each under its own category. Build 9 went to the phone through TestFlight." },
      { at: "2026-11-01", project: "arestemis", text: "Arestemis now searches ImmoScout24, Germany's biggest flat portal, in every town, and Immowelt in every town it knows instead of only München. Kleinanzeigen changed its list pages on the evening of 31 October; Arestemis missed its new listings for part of the evening until the fix went live. In Settings, Bewerbung became three rows like the others: a switch for automatic texts, a page with one's own text or with notes every automatic text includes, and About you; the automatic text is now written from the facts about the person and those notes. Build 3 went to the phone through TestFlight." },
      { at: "2026-10-31", project: "aresium", text: "Aresium makes a new category where one is chosen: the window that changes a payment's category, the receipt window and Bargeld eintragen offer \"Neue Kategorie\". The name is typed once, the category gets its own icon and colour and is already picked, so a payment no longer needs a detour through Settings. Build 8 went to the phone through TestFlight." },
      { at: "2026-10-31", project: "aresus", text: "Aresus, with its Aresync tab, was uploaded to TestFlight for iPhone testing. It now also watches each of Arestemis's search portals and sends a private alert when one is blocked or failing: only after an hour without a break, as a normal notification that does not break through Focus, and silently if it comes back within six hours; the \"running again\" note replaces the alert. Short blocks no longer send anything, and a crash during such a problem still alerts at once. The false alarm about Aresium's retired Telegram bot is gone." },
      { at: "2026-10-31", project: "aresium", text: "Aresium after its fifth round of iPhone testing: a payment's day reads as a date (\"4.\"), a name's months open as pages of their own, Settings no longer stalls, and the add-up icon always means all or none in its list. The graph is read by holding a finger on it and sliding, a tap opens that month, and it moves away while the categories scroll (a switch in Settings); the header's buttons lost their boxes. The tour now walks through all of it in 18 steps. Builds 6 and 7 went to the phone through TestFlight." },
      { at: "2026-10-31", project: "aresium", text: "Aresium got its own contact page at aresium.de/contact (German: /kontakt) instead of the hub's general form: one form for asking for the iPhone app and for questions, problems and ideas, laid out like Contact & support in the apps, in Aresium's look (dark, or light once the website is switched) and in words that address no one. \"Get the iPhone app\" on aresium.de, the demo, patrikbreeck.com and the hub's demo open it on Get the app. Contact emails now name the app and the topic (\"[Aresium] Get the app: …\"), and the privacy policy covers the new form." },
      { at: "2026-10-31", project: "arestemis", text: "Arestemis is on an iPhone, and its notifications arrive by push, so its Telegram copy is switched off. After the first iPhone test its sentences no longer mention the AI (the search fields are “filled in automatically”), and the hunt's start button says “Suche starten”; both reached the phone with build 2." },
      { at: "2026-10-30", project: "aresium", text: "Aresium after its fourth round: a payment is renamed where its name stands (a tap on the name or its pen) and its category is changed from the chip, Settings' switches read clearly in dark mode, and turning on Face ID or messages no longer flashes the cover. One shop under changing names is now one shop (Vinted's old and new company, dm's spellings, Apple's four names) for grouping, renaming and \"also the others\", and payments of one name can be added up into one row in a category's list: by a swipe, for a whole category, or everywhere." },
      { at: "2026-10-30", project: "empire", text: "The four other iPhone apps got their final usability tweaks before TestFlight. Arestemis: a dismissed listing comes back with Undo, the Hunt tab's latest listings take a long press to save or dismiss, Search keeps unsaved changes and offers Save at the top, and Listings loads older listings as you scroll. Aresus: the run report has a close button, a province's page opens its app or website, and the Aresync tab has Settings. Arestoteles asks before throwing away typed text, keeps the tab bar on notes, has a + for a new position and Undo after Done. The Empire app's approvals can be refreshed, and Create account keeps what was typed. The push key is in place, so notifications now reach iPhones. Arestemis went to the phone through TestFlight." },
      { at: "2026-10-30", project: "aresium", text: "Aresium after its third round: payments can be renamed to names one remembers (Aresium keeps the bank's name for sorting, so new imports get the name too), and all payments of one name are added up on a page of their own, reached by a swipe to the left, a long press or a line on the payment's page. The graph is a setting now and stays on; the header lost its sun and graph buttons. Aresium's messages come from the app itself instead of Telegram: a reminder to import new statements and a review of last month, both made on the iPhone and off until turned on. Build 4 went to the phone through TestFlight." },
      { at: "2026-10-30", project: "aresium", text: "Aresium after its second round of iPhone testing: scrolling the category list stays smooth while ticking (the work moved off the screen's thread: a pause of 86 ms after a few ticks is now 0.1 ms), a swipe to the right goes back on every screen of the dashboard, and a long press on a payment changes its category. Smaller comforts: Later on questions that can wait, Back in the check of an unknown bank's file, Done on the number keyboard, a question before typed text is thrown away, a spinner while a button works, bigger tap areas, Privacy and Imprint inside the app, and Log out asks first in every Ares app. Build 3 went to the phone through TestFlight." },
      { at: "2026-10-30", project: "aresium", text: "Aresium learned from its first day of iPhone testing: nothing counts twice any more (a PayPal purchase moved with its shop, money moved from PayPal to the bank, the same payment from two file formats), it sorts far more by itself (on the same real-world test files the payments left unsorted went from 400 to 280; card payments and Vinted now sort, and one correction covers a shop), ticking categories is instant, each own category gets an icon of its own, and an open app follows the iPhone switching between light and dark." },
      { at: "2026-10-29", project: "aresium", text: "Aresium is on an iPhone: Apple approved the developer account, all five apps are signed with its team, and the first build went through TestFlight to the phone. Testing is internal so far, so Apple did not need to review it. Later builds reach the phone the same way, uploaded with one command from the MacBook." },
      { at: "2026-10-28", project: "aresium", text: "Aresium reads receipts: a photo or a scan of a receipt is read on the iPhone into shop, date, total and card or cash, and every field can be corrected. A card receipt joins its bank payment so nothing counts twice, and Aresium asks when the amounts differ; a cash receipt comes out of the withdrawal it was paid from. Cash that never came from the bank, such as a gift, can be entered by hand, and a Cash page shows every cash movement in one place. The photo is never kept." },
      { at: "2026-10-27", project: "aresium", text: "Aresium now opens without an account: a friend installs it and starts with Import data or a tour over made-up data that points at each real button. An optional lock with Face ID or a code of its own protects it. For an unknown bank the app shows the first payments and asks whether they look right, and with two taps the bank's file format (never a payment) or the name of a missing bank is sent to Aresium so the app can learn it for everyone. A guide shows how to get the file from 16 banks and PayPal. The privacy policy now has its Aresium section." },
      { at: "2026-10-27", project: "empire", text: "The hub got a public demo at www.ares-empire.de/demo: a made-up guest with Aresium, Arestemis and Arestoteles on the ring and a made-up chronicle, for anyone without an account; Aresium opens its own demo, the others the request form. The real provinces, plans and chronicle stay behind the login, and the privacy policy now names aresium.de and every demo page." },
      { at: "2026-10-27", project: "aresium", text: "Aresium got a public demo at aresium.de/demo: the whole website with a made-up account, for anyone and without an account. Nothing reaches the server and nothing is saved; trying to import or change something asks the visitor to log in, and the login page links the demo. The regular Aresium site stays behind the login." },
      { at: "2026-10-27", project: "aresium", text: "Aresium can now be used by other people with their money staying on their own iPhone: the app reads exports from 25 German banks, sorts payments with 2,815 known shops and learns from each correction (98% right on day one in testing, about three corrections a month after that), with no AI and nothing sent to a server. The existing Aresium installation works as before." },
      { at: "2026-10-26", project: "empire", text: "Every Ares app on an iPhone now lets go of an account the moment it logs out in any of them: widgets drop its numbers, and notifications stop for all apps, not only the one used to log out. The app switcher shows each app's name instead of its screens. These were the last two checks before the apps go to more testers." },
      { at: "2026-10-26", project: "empire", text: "The Empire's ring now shows every app an account has access to, and its \"+\" lists the other apps open to users: requests go to the Ares Empire for approval, and the app joins the person’s ring when they’re notified of approval, with an Install button when the app is not on the phone yet. Sign-ups and requests still go to the Ares Empire by email." },
      { at: "2026-10-25", project: "empire", text: "The Empire app was reviewed by three independent reviewers before its first TestFlight build, and their fixes are in: the apps that hold private data (Aresium, Arestoteles, Aresus) now let one account in, so approving a request can no longer open them; the hub's answers and errors follow one checked shape; tapping a province always opens something; and every website links the privacy policy and imprint." },
      { at: "2026-10-25", project: "empire", text: "The empire's data is backed up every night: the server makes an encrypted copy of everything that cannot be rebuilt (accounts, Aresium, Arestemis, Aresus, push, the hub's data and the secrets) and keeps a week of them; the MacBook fetches each copy with Aresync, checks it file by file and keeps up to six months. A restore test brought back every transaction." },
      { at: "2026-10-25", project: "empire", text: "Every Empire app got light mode: Settings → Appearance (like the iPhone, light or dark) in each app, with every colour shared as a light and a dark value, so each future app has both from its first screen. Aresium keeps its red mode on top of either; the Empire app becomes a marble hall by day (ivory wall, antique gold, the bust as a faint relief); the widgets follow the home screen." },
      { at: "2026-10-25", project: "empire", text: "Every app now creates and runs the one Ares account itself: sign up, reset a password, ask for access to an app, change the password, leave an app (its data goes with it) or delete the account, which removes its data in every service; the privacy policy and imprint went live with a contact form." },
      { at: "2026-10-25", project: "empire", text: "Every Empire app got a Settings screen behind a gear: language (chosen in the app), notifications, a contact form that emails the Ares Empire, privacy policy, imprint, font licences, version and the account; and each app's name now ends its main screen, seen only when scrolling down." },
      { at: "2026-10-25", project: "arestoteles", text: "Arestoteles became quick to look things up in: search by meaning on the server (a German question finds the English passage that answers it, with a small open model on the empire's own server), a search field in every tab, short position cards, and notes, edits and \"discuss later\" marks instead of changing positions on the phone." },
      { at: "2026-10-24", project: "arestoteles", text: "Arestoteles became the iPhone app for the Weltbild vault: positions first, each with the evidence behind it, topics with briefings, mechanisms, an events timeline and search in English and German; positions can be confirmed, reworded or changed (old views kept with their date), notes edited, and any topic handed to Claude for a discussion that writes back to the vault. The trading bot is gone; the website stays." },
      { at: "2026-10-24", project: "empire", text: "Every Empire app now speaks English and German: each app follows the iPhone's language, and the servers write their status lines, notes and notifications in that language too. The rule holds for every future app." },
      { at: "2026-10-24", project: "arestemis", text: "Arestemis's search got simpler: flat or WG, how many move in, sizes, cold and warm rent ranges, dates, portals and extras, each field optional on its own; a sentence can fill in the fields." },
      { at: "2026-10-24", project: "aresus", text: "Aresus reached the home and lock screens: a widget that says \"All running\" or names the issue, always with how old the check is; and the Empire app's province cards now carry Aresus's live line for each province." },
      { at: "2026-10-24", project: "aresus", text: "Aresus went live as the empire's watchtower: every minute it checks each province on the server (services, websites, certificates, deploys), keeps incidents and uptime, and receives a report from every Aresync run on the MacBook and the server. Its iPhone app lists the provinces (issues first, then active, then inactive) and the sync runs, and pushes when something breaks or a sync fails. The server now deploys the hub, Arestemis and Aresus by itself after a push." },
      { at: "2026-10-24", project: "arestemis", text: "Arestemis became an iPhone app: the search set in fields (places anywhere in Germany), the hunt started and paused from the phone, an AI check of every listing against the whole search, matches with their states, and the application text (written once or by AI per listing). The server was rebuilt for Empire accounts; push notifications replace Telegram once the phone can receive them." },
      { at: "2026-10-24", project: "empire", text: "One push service for every Empire app: apps register with their Empire login, provinces send through it. Runs as a dry run until Apple approves the developer account." },
      { at: "2026-10-24", project: "empire", text: "The Empire got its own iPhone app: the approved phone hub rebuilt natively (ring, chronicle, province pages, adding a province, approvals), on the one login shared with Aresium; opening a province starts its app when installed. Runs on the simulator; TestFlight waits for Apple." },
      { at: "2026-10-24", project: "empire", text: "The hub reached the phone: each account now sees its own ring (admins see everything plus Approvals; others see their provinces and a \"+\" to add the ones opened to them, today Aresium as coming soon), on the desktop's own wheel and chronicle. Approvals run with the admin's own login, no superuser secret on the hub." },
      { at: "2026-10-23", project: "aresium", text: "The Aresium iPhone app grew to the full mobile site: transaction detail and recategorise, import (button and share sheet), the red Aresium mode with the ARESIUM band and intro, and two home-screen widgets (this month's spending line; Groceries + Drogerie). The server now also sends the recategorise choices and each month's running total; the old browser calculation and the paint animation are gone." },
      { at: "2026-10-23", project: "aresium", text: "The first iPhone app took shape: native SwiftUI Aresium (Empire login, the start, category and month screens of the mobile site) runs on the simulator. To serve website and app alike, Aresium now calculates every dashboard number on the server (`/api/data` v2), checked identical to the old browser calculation on all real data." },
      { at: "2026-10-23", project: "empire", text: "The hub and Aresium switched from shared passwords to Empire accounts: log in with email + password, sign up and wait for approval, reset a forgotten password." },
      { at: "2026-10-23", project: "empire", text: "Empire accounts went live at https://auth.ares-empire.de (PocketBase): sign-up, account approval, per-service access; email via Resend from ares-empire.de." },
      { at: "2026-10-23", project: "empire", text: "Charted the next campaign: Empire accounts (one login for every service) and native iPhone apps via TestFlight, starting with Aresium. Opened the `empire-ios` repo and the Connections table." },
      { at: "2026-06-19", project: "aresis", text: "Aresis joined the empire: a personal exposure scanner + privacy-remediation engine (OSINT → LLM severity judge → remediation → report), the full pipeline running end to end. Registered as a province." },
      { at: "2026-06-16", project: "aresync", text: "Aresync took the field: a git-based sync that mirrors every GitHub repo across the MacBook, the Windows Lenovo and the server — auto commit → rebase → push, clone-if-new. The macOS agent runs live (login + daily); the Windows task is built and awaiting setup." },
      { at: "2026-06-15", project: "empire", text: "Reworked the hub into a clean, modern black-and-gold room: the marble bust at the left edge, the provinces on a stretched circle, the chronicle as a timeline beneath, and an EXPAND view for the empire's expansions." },
      { at: "2026-06-15", project: "empire", text: "Went live at www.ares-empire.de — TLS, gated by the empire access key, behind the shared nginx." },
      { at: "2026-06-15", project: "empire", text: "Aresium and Arestoteles took their place as the first two provinces of the empire." },
    ],

    STATUS,
  };

  window.EMPIRE = EMPIRE;
})();
