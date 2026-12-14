#!/usr/bin/env python3
"""Keep one article block and one FAQ block per page, filled from the block.

The donor page carried a second article/faq pair, so pages built from it could keep
the donor's own questions in the FAQ a visitor reads (1941 Frozen Front's, on other
games' pages). build_from_block now refuses that, but pages built before the fix
still hold the second pair. This repairs them: the first article and the first FAQ
take the block's words, any further pair is removed, and a page whose block has no
FAQ is left alone and reported.

    python3 tools/gen/fix_page_sections.py [--dry] [slug ...]
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
ART = '<div class="article">'
FAQ = '<div class="faq">'
DONOR_MARKERS = ("Which side should I start with", "What is 1941 Frozen Front")


def norm(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()


def faq_html(pairs):
    return "\n".join('<details><summary>%s</summary><p>%s</p></details>'
                     % (html.escape(q), html.escape(a)) for q, a in pairs)


def spans(page, opener):
    """[(start, end)] for every occurrence of a div block that starts with opener."""
    out = []
    i = page.find(opener)
    while i >= 0:
        close = page.find("</details>", i)
        if close < 0:
            break
        end = page.find("</div>", close)
        if end < 0:
            break
        out.append((i, end + len("</div>")))
        i = page.find(opener, end)
    return out


def faq_schema(pairs):
    return [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs]


def fix_jsonld(page, block, lang):
    """The structured data can hold the donor's FAQPage too: rewrite it from the block."""
    pairs = (block.get("faq") or {}).get(lang) or []
    if not pairs:
        return page, False
    out, changed, pos = page, False, 0
    while True:
        m = re.search(r'(<script[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', out[pos:], re.S)
        if not m:
            break
        start = pos + m.start(2)
        raw = m.group(2)
        try:
            data = json.loads(raw)
        except Exception:
            pos = pos + m.end()
            continue
        nodes = []
        stack = [data]
        while stack:                      # the FAQPage can sit inside @graph
            cur = stack.pop()
            if isinstance(cur, dict):
                nodes.append(cur)
                stack.extend(v for v in cur.values() if isinstance(v, (dict, list)))
            elif isinstance(cur, list):
                stack.extend(cur)
        hit = False
        for node in nodes:
            if isinstance(node, dict) and node.get("@type") == "FAQPage":
                if node.get("mainEntity") != faq_schema(pairs):
                    node["mainEntity"] = faq_schema(pairs)
                    hit = True
        if hit:
            out = out[:start] + json.dumps(data, ensure_ascii=False) + out[start + len(raw):]
            changed = True
        pos = start + len(raw)
    return out, changed


def fix(page, block, lang):
    """Return (new_page, notes)."""
    notes = []
    pairs = (block.get("faq") or {}).get(lang) or []
    blocks = spans(page, FAQ)
    if not blocks:
        return page, ["no faq block"]
    if not pairs:
        return page, ["block has no faq, page left alone"]
    # Repair whenever the visible pairs are not the block's pairs. Comparing text
    # catches a leaked FAQ in any language; marker words only catch English.
    visible = page[blocks[0][0]:blocks[0][1]]
    shown = [(norm(q), norm(a)) for q, a in
             re.findall(r"(?s)<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", visible)]
    want = [(norm(q), norm(a)) for q, a in pairs]
    if shown == want and len(blocks) == 1:
        return page, ["clean"]
    first_start, first_end = blocks[0]
    body = FAQ + "\n" + faq_html(pairs) + "\n" + "</div>"
    page = page[:first_start] + body + page[first_end:]
    # remove any further faq pair, recomputing spans after the edit
    while len(spans(page, FAQ)) > 1:
        s, e = spans(page, FAQ)[1]
        page = page[:s] + page[e:]
        notes.append("removed an extra faq block")
    # the same for a second article block
    while page.count(ART) > 1:
        i = page.find(ART, page.find(ART) + 1)
        j = page.find("</div>", page.find("</details>", i) if "</details>" in page[i:i + 20000] else i)
        if j < 0:
            break
        page = page[:i] + page[j + len("</div>"):]
        notes.append("removed an extra article block")
    return page, notes


def sync_jsonld_to_visible(p):
    """For a page with no block: its structured data must say what the page says."""
    page = p.read_text(encoding="utf-8")
    f = page.find('<div class="faq">')
    if f < 0:
        return 0
    fe = page.find("</div>", page.find("</details>", f))
    pairs = [(norm(q), norm(a)) for q, a in
             re.findall(r"(?s)<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", page[f:fe])]
    if not pairs:
        return 0
    want = faq_schema(pairs)
    out, changed, pos = page, False, 0
    while True:
        m = re.search(r'(<script[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', out[pos:], re.S)
        if not m:
            break
        start = pos + m.start(2)
        raw = m.group(2)
        try:
            data = json.loads(raw)
        except Exception:
            pos = start + len(raw)
            continue
        nodes, stack = [], [data]
        while stack:
            cur = stack.pop()
            if isinstance(cur, dict):
                nodes.append(cur)
                stack.extend(v for v in cur.values() if isinstance(v, (dict, list)))
            elif isinstance(cur, list):
                stack.extend(cur)
        hit = False
        for node in nodes:
            if isinstance(node, dict) and node.get("@type") == "FAQPage" and node.get("mainEntity") != want:
                node["mainEntity"] = want
                hit = True
        if hit:
            out = out[:start] + json.dumps(data, ensure_ascii=False) + out[start + len(raw):]
            changed = True
        pos = start + len(raw)
    if changed:
        p.write_text(out, encoding="utf-8")
        return 1
    return 0


def main():
    dry = "--dry" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    slugs = args or sorted(p.stem for p in (ROOT / "tools" / "gen" / "games").glob("*.json")
                           if not p.name.endswith(".figures.json"))
    changed = leaks = 0
    for slug in slugs:
        bpath = ROOT / "tools" / "gen" / "games" / (slug + ".json")
        if not bpath.exists():
            continue
        block = json.loads(bpath.read_text(encoding="utf-8"))
        for lang, pref in LANGS.items():
            p = ROOT / pref / slug / "index.html"
            if not p.exists():
                continue
            page = p.read_text(encoding="utf-8")
            before = page
            page, notes = fix(page, block, lang)
            page, jl = fix_jsonld(page, block, lang)
            if jl:
                notes.append("rewrote the JSON-LD FAQ")
            if any(m in page for m in DONOR_MARKERS) and slug != "1941-frozen-front":
                leaks += 1
                print("LEAK %s/%s (%s)" % (pref, slug, ", ".join(notes) or "no note"))
            if page != before:
                changed += 1
                if not dry:
                    p.write_text(page, encoding="utf-8")
                print("fixed %s/%s: %s" % (pref, slug, ", ".join(notes)))
    synced = 0
    for root in ("game", "ar/game", "fr/game"):
        for p in (ROOT / root).glob("*/index.html"):
            slug = p.parent.name
            if (ROOT / "tools" / "gen" / "games" / (slug + ".json")).exists():
                continue
            synced += sync_jsonld_to_visible(p)
    print("pages with no block, structured data synced to the visible FAQ: %d" % synced)
    print("pages changed: %d | pages still leaking: %d" % (changed, leaks))
    return 1 if leaks else 0


if __name__ == "__main__":
    raise SystemExit(main())
