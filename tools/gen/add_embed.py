#!/usr/bin/env python3
"""Add the embed surface to the site: one player page per game, one "embed code" block
on every game page, and a developer page at /embed/ in the three languages.

Run:  python3 tools/gen/add_embed.py            (writes the files)
      python3 tools/gen/add_embed.py --check    (writes nothing, reports what it would do)

What it writes
  /embed/<slug>/index.html, /ar/embed/<slug>/, /fr/embed/<slug>/
      A bare player: the game's own frame, full viewport, plus a credit badge that links
      to the game page. noindex,follow - the game page is the page that should rank.
      The frame src is copied from the game page's own #gameFrame data-src, so a game
      hosted in /play/ and a game hosted in /play-ext/ both embed the same way.
  /embed/index.html, /ar/embed/index.html, /fr/embed/index.html
      The developer page: the rules, the code, and the link to /games/ to pick a game.
  game/<slug>/index.html (x3 languages)
      A block before </main>: the code for that game, in a readonly textarea, with a
      copy button. Idempotent: the block sits between the two markers below.

Nothing here decides what a game is: every fact (frame src, frame size, title) is read
from the page that already has it.
"""
import html
import re
import sys
import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
LANGS = ("en", "ar", "fr")
START = "<!-- embed-block:start -->"
END = "<!-- embed-block:end -->"

FRAME = re.compile(r'<iframe[^>]*id="gameFrame"[^>]*>')
DATA_SRC = re.compile(r'data-src="([^"]+)"')
DATA_GW = re.compile(r'data-gw="(\d+)"')
DATA_GH = re.compile(r'data-gh="(\d+)"')
H1 = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S)
TAGS = re.compile(r"<[^>]+>")

COPY = {
    "en": {
        "sec": "Embed {name} on your site",
        "body": ("Free for personal and non-commercial sites. Copy the code, paste it into your page "
                 "and keep the credit link under the game. The game keeps running from Box Games, "
                 "nothing to install."),
        "btn": "Copy code",
        "copied": "Copied",
        "credit": "{name} on Box Games",
        "title": "Play {name} - Box Games",
        "badge": "{name} on Box Games",
        "more": "Code for the other games",
        "dir": "ltr",
    },
    "ar": {
        "sec": "ضمّن {name} في موقعك",
        "body": ("مجاني للمواقع الشخصية وغير التجارية. انسخ الكود وحطه في صفحتك، وسيب لينك المصدر "
                 "تحت اللعبة. اللعبة بتشتغل من بوكس جيمز، مفيش حاجة تتحمّل."),
        "btn": "انسخ الكود",
        "copied": "اتنسخ",
        "credit": "{name} على بوكس جيمز",
        "title": "العب {name} - بوكس جيمز",
        "badge": "{name} على بوكس جيمز",
        "more": "كود باقي الألعاب",
        "dir": "rtl",
    },
    "fr": {
        "sec": "Intégrez {name} sur votre site",
        "body": ("Gratuit pour les sites personnels et non commerciaux. Copiez le code, collez-le dans "
                 "votre page et gardez le lien de crédit sous le jeu. Le jeu reste servi par Box Games, "
                 "rien à installer."),
        "btn": "Copier le code",
        "copied": "Copié",
        "credit": "{name} sur Box Games",
        "title": "Jouer à {name} - Box Games",
        "badge": "{name} sur Box Games",
        "more": "Le code des autres jeux",
        "dir": "ltr",
    },
}


def page_path(lang, slug):
    prefix = "" if lang == "en" else lang + "/"
    return ROOT / prefix / "game" / slug / "index.html"


def embed_rel(lang, slug):
    return ("/embed/%s/" % slug) if lang == "en" else ("/%s/embed/%s/" % (lang, slug))


def game_url(lang, slug):
    return BASE + ("/game/%s/" % slug if lang == "en" else "/%s/game/%s/" % (lang, slug))


def frame_of(page):
    m = FRAME.search(page)
    if not m:
        return None
    tag = m.group(0)
    src = DATA_SRC.search(tag)
    if not src:
        return None
    gw = DATA_GW.search(tag)
    gh = DATA_GH.search(tag)
    if gw and gh:
        return src.group(1), int(gw.group(1)), int(gh.group(1))
    q = urllib.parse.parse_qs(urllib.parse.urlparse(src.group(1)).query)
    try:
        return src.group(1), int(q["w"][0]), int(q["h"][0])
    except (KeyError, ValueError):
        return src.group(1), 4, 3


def name_of(page, lang):
    m = H1.search(page)
    if not m:
        return None
    return html.unescape(TAGS.sub("", m.group(1))).strip()


def absolute_src(lang, slug, src):
    here = BASE + ("/game/%s/" % slug if lang == "en" else "/%s/game/%s/" % (lang, slug))
    return urllib.parse.urljoin(here, src)


EMBED_PAGE = """<!DOCTYPE html>
<html lang="{lang}" dir="{dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,follow">
<meta name="color-scheme" content="dark light">
<script src="/assets/box-privacy.v1.js?v=7ba3f6db4a" defer></script>
<title>{title}</title>
<style>
  html,body{{margin:0;height:100%;background:#0d0b1e;overflow:hidden}}
  body{{display:grid;place-items:center;font-family:'Noto Kufi Arabic','Segoe UI',Tahoma,Arial,sans-serif}}
  .frame{{position:relative;width:min(100vw, calc(100vh * {ar}));height:min(100vh, calc(100vw / {ar}));}}
  iframe{{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#0d0b1e}}
  .bg-credit{{position:fixed;top:8px;{inset_end}:8px;z-index:5;display:inline-flex;align-items:center;gap:6px;
    padding:6px 11px;border-radius:999px;background:rgba(13,11,30,.82);border:1px solid rgba(255,255,255,.28);
    color:#fff;font-size:12px;font-weight:700;text-decoration:none;opacity:.9}}
  .bg-credit:hover{{opacity:1}}
  .bg-credit svg{{width:14px;height:14px;flex:0 0 auto}}
  /* the consent script mounts its "privacy settings" button here, and the visitor must be
     able to reach it after choosing: fixed, so the centred frame keeps the whole screen */
  .bg-foot{{position:fixed;inset-block-end:8px;{inset_end}:8px;z-index:6;display:flex;gap:8px;
    align-items:center;font-size:12px}}
  .bg-foot button,.bg-foot a{{font:inherit;color:#fff;background:rgba(13,11,30,.82);
    border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:6px 11px;cursor:pointer}}
</style>
</head>
<body>
<div class="frame">
<iframe src="{src}" title="{title_attr}" allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen loading="eager"></iframe>
</div>
<a class="bg-credit" href="{game_url}" target="_blank" rel="noopener">
<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>{badge}</a>
<footer class="bg-foot" data-bg-privacy-mount></footer>
<script>
(function(){{var l=new URLSearchParams(location.search).get('l');if(!l)return;
var f=document.querySelector('iframe');if(!f)return;
var u=new URL(f.src);u.searchParams.set('l',l.slice(0,2));f.src=u.toString();}})();
</script>
</body>
</html>
"""

BLOCK = """{start}
<style>
#embed-block{{margin:34px 0 0;padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--card)}}
#embed-block h2.sec{{margin:0 0 8px}}
#embed-block p{{color:var(--dim);font-size:14.5px;margin:0 0 12px}}
#embed-block textarea{{width:100%;box-sizing:border-box;min-height:96px;padding:12px;border-radius:12px;
  border:1px solid var(--line);background:var(--bg);color:var(--txt);font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;
  direction:ltr;text-align:left;resize:vertical}}
#embed-block .embed-copy{{margin-top:10px}}
</style>
<section id="embed-block">
<h2 class="sec">{sec}</h2>
<p>{body}</p>
<textarea id="embed-code" readonly spellcheck="false" aria-label="{sec}">{code}</textarea>
<button type="button" class="bar-btn embed-copy" data-copied="{copied}" onclick="var t=document.getElementById('embed-code');t.select();t.setSelectionRange(0,t.value.length);try{{navigator.clipboard.writeText(t.value)}}catch(e){{try{{document.execCommand('copy')}}catch(e2){{}}}};var o=this.textContent;this.textContent=this.dataset.copied;var b=this;setTimeout(function(){{b.textContent=o}},1600);">{btn}</button>
<p class="embed-more" style="margin:10px 0 0;font-size:13.5px"><a href="{more_href}">{more}</a></p>
</section>
{end}
"""

HUB = """<!DOCTYPE html>
<html lang="{lang}" dir="{dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<style>
  :root{{--bg:#0d0b1e;--card:#171432;--line:rgba(255,255,255,.14);--txt:#f5f3ff;--dim:#b9b4d9;--acc:#ffb74d}}
  html{{background:var(--bg)}}body{{margin:0;background:var(--bg);color:var(--txt);line-height:1.8;
    font-family:'Noto Kufi Arabic','Segoe UI',Tahoma,Arial,sans-serif}}
  .wrap{{max-width:820px;margin:0 auto;padding:22px 18px 60px}}
  a{{color:var(--acc)}}h1{{font-size:26px;line-height:1.4;margin:8px 0 6px}}
  h2{{font-size:19px;margin:34px 0 10px}}p,li{{font-size:15.5px}}ul{{padding-inline-start:20px}}
  code,pre{{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}}
  pre{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;overflow-x:auto;direction:ltr;text-align:left}}
  .note{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;color:var(--dim);font-size:14px}}
</style>
</head>
<body><div class="wrap">
<h1>{h1}</h1>
<p>{lede}</p>
<h2>{h_how}</h2>
<ol>{steps}</ol>
<h2>{h_code}</h2>
<pre>{example}</pre>
<h2>{h_rules}</h2>
<ul>{rules}</ul>
<p class="note">{pick}</p>
</div></body>
</html>
"""

HUB_COPY = {
    "en": dict(
        title="Embed a game on your site - Box Games",
        desc="Put any Box Games browser game on your own page with one iframe. Free, no account, no key.",
        h1="Put a Box Games game on your page",
        lede="Every game on Box Games can be embedded on another site with one line of HTML. No account, no key, no request to us.",
        h_how="How it works",
        steps=("<li>Pick a game on <a href=\"/games/\">All games</a>.</li>"
               "<li>Open its page and copy the code from the block under the article.</li>"
               "<li>Paste it into your page. The game runs from Box Games inside the iframe.</li>"),
        h_code="The code",
        h_rules="The rules",
        rules=("<li>Free for personal and non-commercial sites.</li>"
               "<li>Keep the credit link under the game: it is the only thing we ask.</li>"
               "<li>Do not modify the game, wrap it in your own ads, or hide the credit line.</li>"
               "<li>The games belong to their publishers; we host them the way the publisher allows.</li>"
               "<li>If a game stops working, tell us through the <a href=\"/contact/\">contact page</a>.</li>"),
        pick="Pick a game: every game page carries its own code, sized for that game.",
    ),
    "ar": dict(
        title="ضمّن لعبة في موقعك - بوكس جيمز",
        desc="حط أي لعبة من بوكس جيمز في صفحتك بكود واحد. مجاني، بدون حساب وبدون مفتاح.",
        h1="حط لعبة من بوكس جيمز في صفحتك",
        lede="كل لعبة على بوكس جيمز ينفع تتضمّن في موقع تاني بسطر HTML واحد. بدون حساب، بدون مفتاح، وبدون ما تطلب مننا حاجة.",
        h_how="إزاي بتشتغل",
        steps=("<li>اختار لعبة من <a href=\"/ar/games/\">كل الألعاب</a>.</li>"
               "<li>افتح صفحة اللعبة وانسخ الكود من البلوك اللي تحت المقال.</li>"
               "<li>الصقه في صفحتك. اللعبة بتشتغل من بوكس جيمز جوه الإطار.</li>"),
        h_code="الكود",
        h_rules="الشروط",
        rules=("<li>مجاني للمواقع الشخصية وغير التجارية.</li>"
               "<li>سيب لينك المصدر تحت اللعبة: ده الطلب الوحيد.</li>"
               "<li>ممنوع تعدّل اللعبة أو تحط إعلاناتك فوقها أو تخفي سطر المصدر.</li>"
               "<li>الألعاب ملك ناشريها؛ إحنا بنستضيفها بالطريقة اللي الناشر بيسمح بيها.</li>"
               "<li>لو لعبة وقفت، قولنا من <a href=\"/ar/contact/\">صفحة التواصل</a>.</li>"),
        pick="اختار لعبة: كل صفحة لعبة فيها الكود بتاعها بالمقاس الصح.",
    ),
    "fr": dict(
        title="Intégrer un jeu sur votre site - Box Games",
        desc="Placez n'importe quel jeu de navigateur Box Games sur votre page avec une seule iframe. Gratuit, sans compte, sans clé.",
        h1="Placez un jeu Box Games sur votre page",
        lede="Chaque jeu de Box Games peut être intégré sur un autre site avec une ligne de HTML. Sans compte, sans clé, sans demande.",
        h_how="Comment ça marche",
        steps=("<li>Choisissez un jeu dans <a href=\"/fr/games/\">Tous les jeux</a>.</li>"
               "<li>Ouvrez sa page et copiez le code du bloc sous l'article.</li>"
               "<li>Collez-le dans votre page. Le jeu est servi par Box Games dans l'iframe.</li>"),
        h_code="Le code",
        h_rules="Les règles",
        rules=("<li>Gratuit pour les sites personnels et non commerciaux.</li>"
               "<li>Gardez le lien de crédit sous le jeu : c'est notre seule demande.</li>"
               "<li>Ne modifiez pas le jeu, n'ajoutez pas vos publicités par-dessus, ne masquez pas le crédit.</li>"
               "<li>Les jeux appartiennent à leurs éditeurs ; nous les hébergeons comme l'éditeur l'autorise.</li>"
               "<li>Si un jeu ne fonctionne plus, dites-le via la <a href=\"/fr/contact/\">page de contact</a>.</li>"),
        pick="Choisissez un jeu : chaque page de jeu porte son propre code, à la bonne taille.",
    ),
}


def snippet(lang, slug, name, gw, gh):
    embed = BASE + embed_rel(lang, slug)
    credit = '<a href="%s" target="_blank" rel="noopener">%s</a> %s' % (
        game_url(lang, slug), html.escape(name), COPY[lang]["credit"].format(name="").strip())
    return ('<iframe src="%s" width="%d" height="%d" style="max-width:100%%;border:0;border-radius:14px" '
            'loading="lazy" allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen '
            'title="%s - Box Games"></iframe>\n<p>%s</p>') % (
        embed, gw, gh, html.escape(name), credit)


def build_embed_page(lang, slug, name, src, gw, gh):
    ar = gw / gh
    return EMBED_PAGE.format(
        lang=lang,
        dir=COPY[lang]["dir"],
        title=html.escape(COPY[lang]["title"].format(name=name)),
        title_attr=html.escape(name),
        ar=("%.5f" % ar).rstrip("0").rstrip("."),
        src=html.escape(src),
        game_url=game_url(lang, slug),
        badge=html.escape(COPY[lang]["badge"].format(name=name)),
        inset_end="right" if lang != "ar" else "left",
    )


def insert_block(page, block):
    page = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", page, flags=re.S)
    if "</main>" not in page:
        return None
    return page.replace("</main>", block + "</main>", 1)


def main():
    check = "--check" in sys.argv
    games = sorted(p.name for p in (ROOT / "game").iterdir() if (p / "index.html").exists())
    written = {"embed_pages": 0, "game_pages": 0, "skipped": []}
    hub_example = None
    for slug in games:
        for lang in LANGS:
            p = page_path(lang, slug)
            if not p.exists():
                written["skipped"].append(str(p.relative_to(ROOT)))
                continue
            page = p.read_text(encoding="utf-8")
            fr = frame_of(page)
            name = name_of(page, lang)
            if not fr or not name:
                written["skipped"].append(str(p.relative_to(ROOT)) + " (no frame or h1)")
                continue
            src, gw, gh = fr
            abs_src = absolute_src(lang, slug, src)
            embed_page = build_embed_page(lang, slug, name, abs_src, gw, gh)
            out = ROOT / embed_rel(lang, slug).lstrip("/") / "index.html"
            if not check:
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_text(embed_page, encoding="utf-8")
            written["embed_pages"] += 1
            # 2026-12-15 (Main, on Mohamed's call): the per-game "Embed X on your site" block is
            # retired. It took space on every game page, nobody lifts code from a site that is still
            # building its audience, and it pulled the eye away from Play. The code generator stays
            # available on the standalone /embed/ page in the three languages. This script no longer
            # writes the block, and it strips any block it finds, so a rebuild cleans instead of re-adding.
            new = insert_block(page, "")
            if new is None:
                written["skipped"].append(str(p.relative_to(ROOT)) + " (no </main>)")
                continue
            if not check and new != page:
                p.write_text(new, encoding="utf-8")
            written["game_pages"] += 1
            if hub_example is None and lang == "en" and slug in ("2048", "fish-rain"):
                hub_example = snippet(lang, slug, name, gw, gh)   # the /embed/ page still shows one
    for lang in LANGS:
        c = HUB_COPY[lang]
        rel = "/embed/" if lang == "en" else "/%s/embed/" % lang
        out = ROOT / rel.lstrip("/") / "index.html"
        body = HUB.format(lang=lang, dir=COPY[lang]["dir"], canonical=BASE + rel,
                          example=html.escape(hub_example or ""), **c)
        if not check:
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(body, encoding="utf-8")
    print("embed pages: %d" % written["embed_pages"])
    print("game pages cleaned of the block: %d" % written["game_pages"])
    print("skipped: %d" % len(written["skipped"]))
    for s in written["skipped"][:10]:
        print("  " + s)


if __name__ == "__main__":
    main()
