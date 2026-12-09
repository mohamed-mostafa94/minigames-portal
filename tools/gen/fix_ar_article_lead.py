#!/usr/bin/env python3
"""Rebuild an Arabic game page's opening paragraph so it reads once, in Arabic.

The Arabic re-titling step prepends the English game name to the intro paragraph, and b2.py reads
each page back from the last commit rather than from a frozen copy, so every build inherited the
previous build's prepend and added another: twenty-two Arabic pages were showing the English name
stacked thirty-odd times above their Arabic sentence.

This step does not care who wrote the stack. It reads the article's first paragraph and, when that
paragraph is mostly Latin or repeats a phrase, rebuilds it as one copy of the page's English name
followed by the text from its first Arabic letter onwards. Running it every build keeps the
paragraph at one name however many times the loop would otherwise add one.

    python3 tools/gen/fix_ar_article_lead.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CAT = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
NAMES = {g["slug"]: g["name"]["en"] for g in CAT["games"]}
ARABIC = re.compile(r"[\u0600-\u06FF]")
LATIN = re.compile(r"[A-Za-z]")
WORD = re.compile(r"[^\W_]+(?:['\-][^\W_]+)*", re.U)


def repeats(text, limit=3):
    words = WORD.findall(text)
    counts = {}
    for n in (3, 4, 5):
        for i in range(len(words) - n + 1):
            counts[" ".join(words[i:i + n])] = counts.get(" ".join(words[i:i + n]), 0) + 1
    return bool(counts) and max(counts.values()) > limit


def collapse(text):
    """Strip a run of the same phrase repeated back to back, keeping one copy."""
    for n in range(4, 160):
        unit = text[:n]
        if len(unit.strip()) < 4:
            continue
        rest, k = text, 0
        while rest.startswith(unit):
            rest = rest[len(unit):]
            k += 1
        if k >= 3:
            return unit.strip() + " " + rest.strip()
    return text


def main():
    changed = 0
    for p in sorted((ROOT / "ar" / "game").glob("*/index.html")):
        slug = p.parent.name
        name = NAMES.get(slug)
        if not name:
            continue
        s = p.read_text(encoding="utf-8")
        m = re.search(r'(<div class="article">\s*<h2[^>]*>.*?</h2>\s*)(<p(\s[^>]*)?>)(.*?)(</p>)', s, re.S)
        if not m:
            continue
        body = m.group(4)
        text = html.unescape(re.sub(r"<[^>]+>", " ", body))
        latin, arabic = len(LATIN.findall(text)), len(ARABIC.findall(text))
        if not (repeats(text) or (latin > 20 and latin > arabic)):
            continue
        flat = html.unescape(re.sub(r"<[^>]+>", " ", body)).strip()
        if flat.startswith(name):
            flat = flat[len(name):].strip()
        flat = collapse(flat)
        if not flat:
            continue
        new_text = flat if flat.startswith(name) else name + " " + flat
        new_body = html.escape(new_text, quote=False)
        if new_body == body:
            continue
        s = s[:m.start(4)] + new_body + s[m.end(4):]
        p.write_text(s, encoding="utf-8")
        changed += 1
    print("ar article lead: %d pages rebuilt" % changed)


if __name__ == "__main__":
    main()
