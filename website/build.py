#!/usr/bin/env python3
"""Builds the website into website/public. Python standard library only.

  python3 website/build.py            build for a local preview (gaps are marked)
  python3 website/build.py --release  build for publishing; stops if the legal notice is incomplete
  … --date=2027-01-01                 build as on that day (values under "from" in site.json apply from their date on)
"""
import hashlib
import html
import json
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).parent
OUT = HERE / "public"
SITE = json.loads((HERE / "site.json").read_text())
# Werte, die erst ab einem Datum gelten, zum Beispiel eine neue Adresse. Es zählt der Tag in Deutschland.
TODAY = next((a[7:] for a in sys.argv if a.startswith("--date=")), None) or datetime.now(ZoneInfo("Europe/Berlin")).date().isoformat()
for day, values in sorted(SITE.pop("from", {}).items()):
    if day <= TODAY:
        SITE.update(values)
APP = json.loads((HERE / "app.json").read_text())  # texts, designs and libraries of the app
RELEASE = "--release" in sys.argv
BASE = SITE["base"] if RELEASE or "--base" in sys.argv else ""

# key: (German address, English address)
PAGES = {
    "home": ("", "en/"),
    "privacy": ("datenschutz/", "en/privacy/"),
    "imprint": ("impressum/", "en/legal-notice/"),
    "terms": ("nutzungsregeln/", "en/terms/"),
    "licenses": ("lizenzen/", "en/licenses/"),
    "delete": ("daten-loeschen/", "en/delete-data/"),
    "feedback": ("feedback/", "en/feedback/"),
    "testers": ("tester/", "en/testers/"),
}
WORDS = {
    "de": {"privacy": "Datenschutz", "imprint": "Impressum", "terms": "Nutzungsregeln", "licenses": "Lizenzen und Datenquellen",
           "delete": "Daten löschen", "feedback": "Feedback", "testers": "Tester werden", "source": "GitHub", "other": "English", "home": "Zur Startseite",
           "pre": "Vorregistrieren bei Google Play", "get": "Jetzt bei Google Play", "skip": "Zum Inhalt", "thanks": "Danke an <b>@Robbe</b> fürs Testen des Autopiloten und für das Feedback.",
           "fiction": "Alle Profile auf dieser Website sind frei erfunden und stellen keine realen Personen dar. Ähnlichkeiten mit echten Personen können vorkommen, sind aber nicht beabsichtigt. Linien gibt es wirklich, Zeiten und Fahrten sind Beispiele.",
           "apart": "Unabhängiges Projekt, nicht von Träwelling oder der Deutschen Bahn. Google Play und das Google Play-Logo sind Marken von Google LLC."},
    "en": {"privacy": "Privacy policy", "imprint": "Legal notice", "terms": "Terms of use", "licenses": "Licences and data sources",
           "delete": "Delete your data", "feedback": "Feedback", "testers": "Become a tester", "source": "GitHub", "other": "Deutsch", "home": "Home page",
           "pre": "Pre-register on Google Play", "get": "Get it on Google Play", "skip": "Skip to content", "thanks": "Thanks to <b>@Robbe</b> for testing the autopilot and for the feedback.",
           "fiction": "All profiles on this website are entirely fictional and do not depict real people. Similarities to real people may occur but are not intended. The lines are real, times and rides are examples.",
           "apart": "An independent project, not run by Träwelling or Deutsche Bahn. Google Play and the Google Play logo are trademarks of Google LLC."},
}


def version(name):
    """Kennung aus dem Inhalt: Ändert sich eine Datei, holt der Browser sie neu, statt alte Gestaltung mit neuer Seite zu mischen."""
    return "?v=" + hashlib.sha256((HERE / "static" / name).read_bytes()).hexdigest()[:10]


def fail(text):
    sys.exit(f"error: {text}")


def owner(key):
    if SITE[key]:
        return html.escape(SITE[key])
    if RELEASE:
        fail(f'"{key}" is missing in website/site.json')
    return f'<mark>[{key}]</mark>'


def play_button(lang):
    """Google's official badges, unchanged. "store" in site.json: soon (tester sign-up form instead, see render), preregister or live (both need "play")."""
    state, w = SITE["store"], WORDS[lang]
    if state not in ("soon", "preregister", "live"):
        fail('"store" in website/site.json must be soon, preregister or live')
    file, alt = (f"google-play-pre-{lang}.png", w["pre"]) if state != "live" else (f"google-play-{lang}.svg", w["get"])
    badge = f'<img src="{BASE}/static/img/{file}" alt="{alt}" height="64">'
    if state == "soon":
        return ""
    if not SITE["play"]:
        fail('"play" is missing in website/site.json')
    return f'<a class="play" href="{html.escape(SITE["play"])}">{badge}</a>'


def libraries():
    rows = "".join(f'<li><b>{html.escape(l["name"])}</b> <span>{html.escape(l["version"])} · {html.escape(l["license"])}</span></li>' for l in APP["libraries"])
    return f'<ul class="libs">{rows}</ul>'


def app_text(lang):
    """The texts the rebuilt screens show, the same as in the app."""
    texts = APP["texts"][lang]
    code = "".join((HERE / "static" / f).read_text() for f in ("app.js", "lines.js", "scenes.js", "day.js", "pilot.js"))
    for key in re.findall(r'(?:say\(|^ *|\[\[|, \[)"((?:say|autopilot|log|review|stage|people|auth|checkin|live|first|film|ride|finale|profile|stat|header|search|welcome)_\w+)"', code):
        if key not in texts and not key.endswith("_"):
            fail(f"website/app.json has no text {key} ({lang})")
    return json.dumps({"_img": f"{BASE}/static/img", "_icons": f"{BASE}/static/img/icons.svg" + version("img/icons.svg"), **texts}, ensure_ascii=False).replace("<", "\\u003c")


def link(key, lang):
    return f'{BASE}/{PAGES[key][0 if lang == "de" else 1]}'


def render(key, lang):
    source = (HERE / "pages" / lang / f"{key}.html").read_text()
    meta, body = source.split("\n---\n", 1)
    title, description = meta.split("\n")[:2]
    w = WORDS[lang]
    fill = {
        "owner": owner("owner"), "street": owner("street"), "city": owner("city"), "mail": owner("mail"), "repo": SITE["repo"],
        "phone": f'<br>{"Telefon" if lang == "de" else "Phone"}: {html.escape(SITE["phone"])}' if SITE["phone"] else "",
        "updated": SITE["updated"][lang], "play": play_button(lang), "libraries": libraries(), "de_page": link(key, "de"), "img": f"{BASE}/static/img", "static": f"{BASE}/static",
        "fiction": w["fiction"], **{f"to_{k}": link(k, lang) for k in PAGES},
    }

    def put(m):
        if m[1] not in fill:
            fail(f"{lang}/{key}: unknown placeholder {m[1]}")
        return fill[m[1]]

    # Bis zum Start steht das Anmeldeformular für den Test dort, wo später der Google-Play-Knopf ist.
    if SITE["store"] == "soon":
        body = body.replace("{{play}}", "{{join}}")
    form = (HERE / "pages" / lang / "join.html").read_text()
    for n in range(body.count("{{join}}")):
        body = body.replace("{{join}}", re.sub(r'"mail(-hint)?"', rf'"mail{n}\1"', form), 1)
    body = re.sub(r"\{\{(\w+)\}\}", put, body)
    other = "en" if lang == "de" else "de"
    full = SITE["url"] + "/" + PAGES[key][0 if lang == "de" else 1]
    script = f'<script>(e=>{{e.className="js";setTimeout(()=>e.classList.contains("on")||(e.className=""),4000)}})(document.documentElement)</script>\n<link rel="stylesheet" href="{BASE}/static/app.css{version("app.css")}">\n' + "".join(f'<script src="{BASE}/static/{f}.js{version(f + ".js")}" defer></script>\n' for f in ("app", "lines", "scenes", "day", "pilot", "film")) + f'<script type="application/json" id="app-text">{app_text(lang)}</script>\n' if key == "home" else ""
    if 'class="join"' in body:
        script += f'<script src="{BASE}/static/testers.js{version("testers.js")}" defer></script>\n'
    legal = "" if key == "home" else ' class="paper"'
    nav = "".join(f'<li><a href="{link(k, lang)}"{" aria-current=page" if k == key else ""}>{w[k]}</a></li>' for k in ("privacy", "imprint", "terms", "licenses", "delete", "feedback", "testers"))
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#0a120f">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{SITE["url"]}/static/img/{"og.png" if lang == "de" else "og-en.png"}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Gleisbuch">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="{full}">
<link rel="canonical" href="{full}">
<link rel="alternate" hreflang="{other}" href="{SITE["url"]}/{PAGES[key][1 if lang == "de" else 0]}">
<link rel="icon" href="{BASE}/static/img/icon.svg{version("img/icon.svg")}" type="image/svg+xml">
<link rel="stylesheet" href="{BASE}/static/style.css{version("style.css")}">
{script}</head>
<body{legal}>
<a class="skip" href="#content">{w["skip"]}</a>
<header class="top">
  <a class="brand" href="{link("home", lang)}" aria-label="Gleisbuch, {w["home"]}"><img src="{BASE}/static/img/icon.svg{version("img/icon.svg")}" alt="" width="60" height="60"><span>Gleisbuch</span></a>
  <a class="lang" href="{link(key, other)}" lang="{other}" hreflang="{other}">{w["other"]}</a>
</header>
<main id="content">
{body}
</main>
<footer class="foot">
  <ul>{nav}<li><a href="{SITE["repo"]}">{w["source"]}</a></li></ul>
  <p class="pride"><i></i>Made with Pride</p>
  <p>{w["thanks"]}</p>
  <p class="small">{w["fiction"]}</p>
  <p class="small">{w["apart"]}</p>
</footer>
</body>
</html>
"""


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(HERE / "static", OUT / "static")
    for key, addresses in PAGES.items():
        for lang, address in zip(("de", "en"), addresses):
            if not RELEASE and not (HERE / "pages" / lang / f"{key}.html").exists():
                print(f"still missing: {lang}/{key}")
                continue
            target = OUT / address / "index.html"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(render(key, lang))
    # Return address after signing in. Android normally opens the app instead of this page.
    (OUT / "login").mkdir()
    shutil.copy(HERE / "login.html", OUT / "login" / "index.html")
    (OUT / ".nojekyll").touch()
    print(f"{len(PAGES) * 2} pages in {OUT}")


if __name__ == "__main__":
    main()
