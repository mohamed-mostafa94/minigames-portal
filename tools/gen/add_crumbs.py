"""Put the breadcrumb above the game, in the page's own words.

The trail existed in the old shape and was lost in the unification: the CSS for
nav.crumbs stayed, the markup did not, and `body.playing .crumbs{display:none}`
hid it while a game was running.

The text is built from the page's own BreadcrumbList, so what a visitor reads and
what Google reads cannot drift apart: same names, same order, same links.

Inserted above the stage, not above the h1, because the h1 sits below the game.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BRAND = {"en": "Box Games", "ar": "\u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632", "fr": "Box Games"}
_CATS = json.load(open(ROOT / "tools/gen/subtags.json", encoding="utf-8"))["cats"]
BY_EN = {v["label"]["en"]: v["label"] for v in _CATS.values()}


def localise(name, lang):
    """The category and the brand are interface; game titles are not touched."""
    if name in BY_EN:
        return BY_EN[name][lang]
    if name == BRAND["en"] and lang == "ar":
        return BRAND["ar"]
    return name
BLOCK = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
STAGE = '<div class="b2-gcard'
CRUMB = re.compile(r'<nav class="crumbs".*?</nav>', re.S)
OLD_CSS = "nav.crumbs{font-size:13px;color:var(--dim);margin:4px 0 10px}"
NEW_CSS = ("nav.crumbs{font-size:13.5px;color:var(--txt);opacity:.92;margin:10px 0 12px}"
           "nav.crumbs a{color:var(--txt);text-decoration:none;border-bottom:1px solid var(--line)}"
           "nav.crumbs a:hover{color:var(--acc);border-color:var(--acc)}")
HIDE = "body.playing .crumbs,"


def trail(page):
    s = page.read_text(encoding="utf-8")
    for m in BLOCK.finditer(s):
        if "BreadcrumbList" not in m.group(1):
            continue
        obj = json.loads(m.group(1))
        def find(node):
            if isinstance(node, dict):
                if node.get("@type") == "BreadcrumbList":
                    return node.get("itemListElement") or []
                for v in node.values():
                    r = find(v)
                    if r:
                        return r
            elif isinstance(node, list):
                for v in node:
                    r = find(v)
                    if r:
                        return r
            return None
        return find(obj)
    return None


def main():
    made = replaced = 0
    for lang in ("", "ar/", "fr/"):
        for page in sorted((ROOT / lang / "game").glob("*/index.html")):
            items = trail(page)
            if not items:
                continue
            lang_code = {"": "en", "ar/": "ar", "fr/": "fr"}[lang]
            fixed = False
            for it in items:
                new = localise(it.get("name") or "", lang_code)
                if new != it.get("name"):
                    it["name"] = new
                    fixed = True
            parts = []
            for it in items:
                name = it.get("name") or ""
                item = it.get("item")
                url = item.get("@id") if isinstance(item, dict) else item
                parts.append('<a href="%s">%s</a>' % (url, name) if url else "<span>%s</span>" % name)
            # The separator points the way the reader moves: left-to-right for en/fr,
            # right-to-left for ar, so the arrow never points back at where you came from.
            sep = " \u2039 " if lang_code == "ar" else " \u203a "
            nav = '<nav class="crumbs" aria-label="breadcrumb">%s</nav>' % sep.join(parts)
            s = old = page.read_text(encoding="utf-8")
            if CRUMB.search(s):
                s = CRUMB.sub(nav, s, count=1)
                replaced += 1
            elif STAGE in s:
                s = s.replace(STAGE, nav + STAGE, 1)
                made += 1
            else:
                continue
            s = s.replace(OLD_CSS, NEW_CSS, 1).replace(HIDE, "", 1)
            if fixed:
                def relocalise(m):
                    try:
                        obj = json.loads(m.group(1))
                    except ValueError:
                        return m.group(0)
                    def visit(node):
                        if isinstance(node, dict):
                            if node.get("@type") == "BreadcrumbList":
                                for it in node.get("itemListElement") or []:
                                    if isinstance(it.get("name"), str):
                                        it["name"] = localise(it["name"], lang_code)
                            for v in node.values():
                                visit(v)
                        elif isinstance(node, list):
                            for v in node:
                                visit(v)
                    visit(obj)
                    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'
                s = BLOCK.sub(relocalise, s)
            if s != old:
                page.write_text(s, encoding="utf-8")
    print("crumbs: %d added, %d rewritten" % (made, replaced))


if __name__ == "__main__":
    main()
