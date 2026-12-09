"""The legal pages: privacy policy and imprint, in German and English, open to everyone (no login).

They are the one exception to "websites stay English" (legal pages in Germany are German), with the contact pages
(webauth/contact.py). The text lives in `web/legal/<name>.html` (body only, what the owner approves); `web/legal/page.html`
is the frame in the hub's look, its footer linking the contact page in the page's language (`/kontakt`, `/contact`),
or the form of the app the visitor came from (`?app=`, APP_CONTACT below).
A page that still holds a draft marker is not served (404), so merging a draft never publishes it; set
LEGAL_PREVIEW=1 to look at drafts locally. The contact pages collect personal data, so they are served only while
the privacy policy in their language is (`is_published`).
"""

from __future__ import annotations

import html
import os
from dataclasses import dataclass
from string import Template

from webauth import owner

# Placeholders that must be gone before a page goes online (docs/PRIVACY.md).
DRAFT_MARKERS = ("[ADDRESS]", "[lead to confirm]")


@dataclass(frozen=True)
class LegalPage:
    file: str          # in web/legal/
    language: str      # "de" | "en"
    title: str
    other: str         # the same page in the other language


PAGES = {
    "/datenschutz": LegalPage("datenschutz.html", "de", "Datenschutzerklärung", "/privacy"),
    "/privacy": LegalPage("privacy.html", "en", "Privacy policy", "/datenschutz"),
    "/impressum": LegalPage("impressum.html", "de", "Impressum", "/imprint"),
    "/imprint": LegalPage("imprint.html", "en", "Imprint", "/impressum"),
}

# The footer: the pages in the page's language, then the contact form (CONTACT_LABEL). The language link names the other
# language in that language.
NAV = {"de": (("/datenschutz", "Datenschutz"), ("/impressum", "Impressum")),
       "en": (("/privacy", "Privacy"), ("/imprint", "Imprint"))}
OTHER_LANGUAGE = {"de": ("en", "English"), "en": ("de", "Deutsch")}

# The contact form these pages link: the footer's "Contact", and the imprint's "Contact form" line through
# {{CONTACT_FORM_URL}} and {{CONTACT_FORM_ADDRESS}}. Each app gets its own form instead of the hub's (owner,
# 2026-10-30), so an app that links these pages passes ?app=<name>, and the form is then that app's, in the page's
# language; the links between these pages keep the parameter. A missing or unknown value leaves the hub's form
# (webauth/contact.py): the value is only looked up in APP_CONTACT, never written into the page. Every form opens in
# these pages' look (?look=dark, read for the visit: web/contact/appearance.js, aresium.de).
CONTACT_LABEL = {"de": "Kontakt", "en": "Contact"}
HUB_CONTACT = {"de": "/kontakt", "en": "/contact"}
APP_CONTACT = {
    "aresium": {"de": "https://aresium.de/kontakt", "en": "https://aresium.de/contact"},   # aresium src/web/links.ts
    "arestemis": {"de": "/arestemis/kontakt", "en": "/arestemis/contact"},                 # webauth/contact.py
}
HUB_HOST = "www.ares-empire.de"   # how the imprint writes the hub's own paths

# What the frame needs besides the page text: its font (self-hosted, so the pages contact no other host) and licence.
ASSET_PATHS = frozenset({"/fonts/SpaceGrotesk-Variable.ttf", "/fonts/OFL-SpaceGrotesk.txt"})


def is_draft(text: str) -> bool:
    return any(marker in text for marker in DRAFT_MARKERS)


def preview_enabled() -> bool:
    return os.environ.get("LEGAL_PREVIEW") == "1"


def _read(web_root: str, name: str) -> str | None:
    try:
        with open(os.path.join(web_root, "legal", name), encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def is_published(path: str, web_root: str) -> bool:
    """Whether the page may go online: its text is there and final."""
    entry = PAGES.get(path)
    if entry is None:
        return False
    content = _read(web_root, entry.file)
    return content is not None and not is_draft(content)


def app_from(value: str | None) -> str | None:
    """The app `?app=` names if it has a contact form of its own (APP_CONTACT), else None: the hub's form."""
    return value if value in APP_CONTACT else None


def contact_form(language: str, app: str | None) -> tuple[str, str]:
    """The contact form for a page in `language` reached from `app`: its link (in these pages' look) and its address
    as the imprint writes it."""
    url = (APP_CONTACT[app] if app in APP_CONTACT else HUB_CONTACT)[language]
    address = url.removeprefix("https://") if url.startswith("https://") else HUB_HOST + url
    return f"{url}?look=dark", address


def render(path: str, web_root: str, preview: bool = False, app: str | None = None) -> tuple[bytes, str] | None:
    """The page for `path` and its language, or None (not a legal page, missing, or not published yet). `app` is the
    raw `?app=` value: a known app's contact form replaces the hub's, anything else is ignored."""
    entry = PAGES.get(path)
    if entry is None:
        return None
    content = _read(web_root, entry.file)
    frame = _read(web_root, "page.html")
    if content is None or frame is None:
        return None
    if not preview and not is_published(path, web_root):
        return None
    app = app_from(app)
    keep = f"?app={app}" if app else ""   # the links to the other legal pages stay with the app
    form, address = contact_form(entry.language, app)
    other_language, other_label = OTHER_LANGUAGE[entry.language]
    links = []
    for href, label in NAV[entry.language]:
        current = ' aria-current="page"' if href == path else ""
        links.append(f'<a href="{html.escape(href + keep)}"{current}>{html.escape(label)}</a>')
    links.append(f'<a href="{html.escape(form)}">{html.escape(CONTACT_LABEL[entry.language])}</a>')
    nav = " · ".join(links)
    content = content.replace("{{CONTACT_FORM_URL}}", html.escape(form)).replace("{{CONTACT_FORM_ADDRESS}}",
                                                                              html.escape(address))
    page = Template(frame).substitute(lang=entry.language, title=html.escape(entry.title),
                                      other_href=html.escape(entry.other + keep), other_lang=other_language,
                                      other_label=other_label, nav=nav, content=owner.fill(content))
    return page.encode("utf-8"), entry.language
