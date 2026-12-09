#!/usr/bin/env python3
"""Build a static legal page from the About page's shell, in all three languages.

About, Privacy and Terms were each hand-written as a full copy of the shell with its own head,
crumbs, h1 and article body. A new page that way means another three copies to keep in step.
This script reads the shell as it already stands and swaps only what differs: the absolute URLs,
the title, the description, the h1, and the article body. Everything else - head, styles, header,
footer, the language switch - comes from the live shell.

    python3 tools/gen/build_legal.py cookie-policy
    python3 tools/gen/build_legal.py --list

Every substitution is checked: if a string the shell used to carry is no longer there, the build
stops instead of writing a page that still says About.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LEGAL = ROOT / "tools" / "gen" / "legal"
LANGS = ("en", "ar", "fr")

SPEC = {
    "cookie-policy": dict(
        dir="cookie-policy",
        en=dict(title="Cookie policy | Box Games", h1="Cookie policy",
                desc="Every cookie and every piece of local storage Box Games uses, what each one is for, how long it stays and how to remove it."),
        ar=dict(title="سياسة الكوكيز | بوكس جيمز", h1="سياسة الكوكيز",
                desc="كل كوكي وكل شيء يحفظه بوكس جيمز في متصفحك، ووظيفة كل واحد منها، وكم يبقى، وكيف تحذفه."),
        fr=dict(title="Politique de cookies | Box Games", h1="Politique de cookies",
                desc="Tous les cookies et tout ce que Box Games garde dans votre navigateur, à quoi sert chacun, combien de temps il reste et comment le supprimer."),
    ),
    "contact": dict(
        dir="contact",
        en=dict(title="Contact | Box Games", h1="Contact",
                desc="How to reach Box Games: take a game down, report something broken, ask about privacy or suggest a game."),
        ar=dict(title="تواصل معنا | بوكس جيمز", h1="تواصل معنا",
                desc="كيف تصل إلى بوكس جيمز: رفع لعبة، أو الإبلاغ عن خلل، أو سؤال عن الخصوصية، أو اقتراح لعبة."),
        fr=dict(title="Contact | Box Games", h1="Contact",
                desc="Comment joindre Box Games : retirer un jeu, signaler une panne, poser une question de confidentialité ou proposer un jeu."),
    ),
}


def shell_for(lang):
    return ROOT / ("" if lang == "en" else lang + "/") / "about" / "index.html"


def out_for(lang, slug):
    return ROOT / ("" if lang == "en" else lang + "/") / slug / "index.html"


def build(slug, lang):
    spec = SPEC[slug][lang]
    src = shell_for(lang).read_text(encoding="utf-8")
    t = src

    # 1. absolute URLs: ar/ and fr/ first so the bare /about/ does not eat them
    for L in ("ar", "fr", "en"):
        pre = "" if L == "en" else L + "/"
        old, new = ("https://boxgames.online/%sabout/" % pre,
                    "https://boxgames.online/%s%s/" % (pre, slug))
        if old not in t:
            raise SystemExit("%s %s: shell has no %s" % (slug, lang, old))
        t = t.replace(old, new)

    # 2. title text, wherever it appears (title, og:title, twitter:title, image alts)
    old_title = re.search(r"<title>([^<]*)</title>", src).group(1)
    t = t.replace(old_title, spec["title"])

    # 3. description text, wherever it appears (meta, og, twitter)
    old_desc = re.search(r'<meta name="description" content="([^"]*)"', src).group(1)
    t = t.replace(old_desc, spec["desc"])

    # 4. h1 text: also the crumb label and the ld+json name
    old_h1 = re.search(r"<h1[^>]*>([^<]*)</h1>", src).group(1)
    t = t.replace(old_h1, spec["h1"])

    # 5. the article body
    body = (LEGAL / ("%s-%s.html" % (slug, lang))).read_text(encoding="utf-8").strip()
    if "__ADDRESS__" in body:
        raise SystemExit("%s %s: the body still holds __ADDRESS__ - the contact address has not "
                         "been decided, so this page cannot be built yet" % (slug, lang))
    m = re.search(r'<div class="article">.*?</div>\s*(?=<footer)', t, re.S)
    if not m:
        raise SystemExit("%s %s: no article block in the shell" % (slug, lang))
    # the h1 lives inside the article block in the current shell, so replacing the block
    # takes the heading with it: put it back, in the shell's own heading style
    t = (t[:m.start()] + '<div class="article">\n<h1 class="b2-ph1 b2-ph1v">' + spec["h1"] + '</h1>\n'
         + body + '\n</div>\n' + t[m.end():])

    out = out_for(lang, slug)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(t, encoding="utf-8")
    words = len(re.sub(r"<[^>]+>", " ", body).split())
    print("%-22s %s  %6d bytes  %4d words  %s" % (slug, lang, len(t), words, out.relative_to(ROOT)))


def main():
    if "--list" in sys.argv:
        print("\n".join(sorted(SPEC)))
        return
    if len(sys.argv) < 2:
        raise SystemExit("usage: build_legal.py <slug>|--list")
    slug = sys.argv[1]
    if slug not in SPEC:
        raise SystemExit("no such page: %s" % slug)
    for lang in LANGS:
        build(slug, lang)


if __name__ == "__main__":
    main()
