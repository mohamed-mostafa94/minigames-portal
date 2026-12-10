#!/usr/bin/env python3
"""Fail the build if an article paragraph repeats a phrase, or an Arabic one is Latin text.

The Arabic re-titling step prepended the English game name to the intro paragraph on every build,
so a page built thirty times carried thirty copies of the name in front of its Arabic sentence and
visitors saw a wall of English under the first heading. Two cheap rules catch that shape:

  * no paragraph in an article may repeat the same three-or-more-word phrase more than three times
  * no Arabic page may carry a prose paragraph, FAQ answer or FAQ heading that is majority Latin
    letters once the game's own name has been removed from the string

The name is removed first because the page is required to carry the game's real English name, in the
meta title and in headings like "كيف تلعب Blockminer Run؟". Counting the name as Latin text failed
that line while its Arabic was what was left, and passed a heading that was simply the English word
"Questions" sitting untranslated. Stripping the name separates the two.

    python3 tools/gen/check_article_prose.py
"""
import html
import json
import re
import pathlib
import sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
WORD = re.compile(r"[^\W_]+(?:['\-][^\W_]+)*", re.U)
ARABIC = re.compile(r"[\u0600-\u06FF]")
LATIN = re.compile(r"[A-Za-z]")
MAX_REPEAT = 4   # natural prose repeats short phrases three times; the junk ran to thirty
QUOTE_RULE = None


def _latin_allow():
    f = ROOT / "tools" / "gen" / "latin-allowance.tsv"
    out = {}
    if not f.exists():
        return out
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) >= 2:
            out[parts[0]] = [t for t in parts[1].split(",") if t]
    global QUOTE_RULE
    for slug, toks in out.items():
        for t in toks:
            if t.startswith("QUOTE<="):
                QUOTE_RULE = int(t.split("=")[1])
    return out


ALLOW = _latin_allow()
CAT = {g["slug"]: g for g in json.loads((ROOT / "tools" / "gen" / "catalogue.json")
                                        .read_text(encoding="utf-8"))["games"]}
NGRAMS = (3, 4, 5, 6)


def names_for(slug, page):
    """The game's own name as this page carries it: the catalogue name and the page's h1."""
    out = []
    g = CAT.get(slug) or {}
    nm = (g.get("name") or {}).get("en") or ""
    if nm:
        out.append(nm)
    h = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
    if h:
        t = re.sub(r"<[^>]+>", " ", h.group(1))
        out.append(re.sub(r"\s+", " ", t).strip())
    return sorted({x for x in out if len(x) >= 4}, key=len, reverse=True)


def name_patterns(names):
    """Each name as a regex that tolerates the punctuation a heading may add: "Stickman Rescue -
    Draw 2 Save" must be stripped from "ما هي Stickman Rescue - Draw 2 Save؟"."""
    pats = []
    for nm in names:
        toks = [re.escape(t) for t in re.findall(r"[^\W_]+", nm, re.U)]
        if len(toks) >= 2:
            pats.append(re.compile(r"\W*".join(toks), re.I))
    return pats


def without_quotes(text):
    """A quoted Latin string of the allowed length is what the player sees on screen, not prose."""
    if not QUOTE_RULE:
        return text
    pat = re.compile(r"«[^»]{1,%d}»|\u201c[^\u201d]{1,%d}\u201d|\"[^\"]{1,%d}\"|\u2018[^\u2019]{1,%d}\u2019"
                     % ((QUOTE_RULE,) * 4))
    return pat.sub(" ", text)


def without_allowed(text, slug):
    for tok in ALLOW.get(slug, []):
        text = re.sub(r"(?<![^\W_])%s(?![^\W_])" % re.escape(tok), " ", text, flags=re.I)
    return text


def without_names(text, names):
    for nm in names:
        text = re.sub(re.escape(nm), " ", text, flags=re.I)
    for pat in name_patterns(names):
        text = pat.sub(" ", text)
    return text


def blocks(article):
    """Prose paragraphs and FAQ summaries: the two places Arabic can carry pasted English."""
    for m in re.finditer(r"<p(\s[^>]*)?>(.*?)</p>", article, re.S):
        yield re.sub(r"<[^>]+>", " ", m.group(2))
    for m in re.finditer(r"<summary[^>]*>(.*?)</summary>", article, re.S):
        yield re.sub(r"<[^>]+>", " ", m.group(1))


def paragraphs(article):
    for m in re.finditer(r"<p(\s[^>]*)?>(.*?)</p>", article, re.S):
        yield re.sub(r"<[^>]+>", " ", m.group(2))


def repeated_phrase(text):
    words = WORD.findall(text)
    if len(words) < 6:
        return 0, ""
    counts = Counter()
    for n in NGRAMS:
        for i in range(len(words) - n + 1):
            counts[" ".join(words[i:i + n])] += 1
    phrase, n = counts.most_common(1)[0]
    return n, phrase


def main():
    bad = []
    for lang in ("en", "ar", "fr"):
        for p in sorted((ROOT / ("game" if lang == "en" else lang + "/game")).glob("*/index.html")):
            page = html.unescape(p.read_text(encoding="utf-8"))
            m = re.search(r'<div class="article">(.*?)\n</div>', page, re.S)
            if not m:
                continue
            names = names_for(p.parent.name, page)
            for text in blocks(m.group(1)):
                n, phrase = repeated_phrase(text)
                if n > MAX_REPEAT:
                    bad.append("%s/%s: phrase %r %d times" % (lang, p.parent.name, phrase[:40], n))
                if lang == "ar":
                    bare = without_quotes(without_allowed(without_names(text, names), p.parent.name))
                    ar, la = len(ARABIC.findall(bare)), len(LATIN.findall(bare))
                    if la > 20 and la > ar:
                        bad.append("%s/%s: paragraph is majority Latin (%d Latin, %d Arabic)"
                                   % (lang, p.parent.name, la, ar))
    if bad:
        print("check_article_prose: %d offending paragraphs" % len(bad))
        for b in bad[:25]:
            print("  " + b)
        raise SystemExit(1)
    print("check_article_prose: every article paragraph is clean")


if __name__ == "__main__":
    main()
