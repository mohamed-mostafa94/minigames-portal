#!/usr/bin/env python3
"""Check copy against the publishing bar before a page is built.

    python3 tools/gen/copy_check.py <slug> [<slug> ...]

Flags, per language: a section that is empty or too short to be worth its heading, filler
and unsourced-claim phrases, a FAQ item without an answer, and an ar/fr file whose section
shape does not match the English. Exit status is 1 when anything is flagged.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SECTIONS = ("TITLE", "DESC", "LEDE", "ALT", "ARTICLE", "FAQ")
MIN_SECTION = 90
BANNED = [
    "perfect for", "great for", "ideal for", "whether you're", "whether you are",
    "dive into", "dive in", "fun for the whole family", "hours of fun", "endless fun",
    "exciting", "addictive", "immersive", "stunning", "unleash", "embark",
    "the perfect", "a must-play", "must play", "you'll love", "you will love",
]
AR_MIN = 0.35
FR_WORDS = (" le ", " la ", " les ", " des ", " une ", " est ", " avec ", " pour ", " dans ")


def parse(p):
    out, cur = {}, None
    for line in p.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^==([A-Z]+)$", line.strip())
        if m:
            cur = m.group(1)
            out[cur] = []
        elif cur:
            out[cur].append(line)
    return {k: "\n".join(v).strip() for k, v in out.items()}


def plain(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()


def check(slug):
    d = ROOT / "tmpcopy" / slug
    if not d.is_dir():
        return ["%s: no copy directory" % slug]
    bad = []
    en = parse(d / "en.txt")
    for sec in SECTIONS:
        if not en.get(sec):
            bad.append("%s/en: missing %s" % (slug, sec))
    for lang in ("en", "ar", "fr"):
        f = d / ("%s.txt" % lang)
        if not f.exists():
            bad.append("%s/%s: file missing" % (slug, lang))
            continue
        c = parse(f)
        if set(c) != set(en):
            bad.append("%s/%s: sections %s vs en %s" % (slug, lang, sorted(c), sorted(en)))
        body = plain(c.get("ARTICLE", ""))
        heads = re.findall(r"<h2[^>]*>(.*?)</h2>", c.get("ARTICLE", ""))
        chunks = re.split(r"<h2[^>]*>.*?</h2>", c.get("ARTICLE", ""))[1:]
        for h, chunk in zip(heads, chunks):
            t = plain(chunk)
            if len(t) < MIN_SECTION:
                bad.append("%s/%s: section '%s' is %d chars, drop it or write it" % (slug, lang, plain(h), len(t)))
        low = (" " + plain(c.get("DESC", "")) + " " + body + " " + plain(c.get("LEDE", "")) + " ").lower()
        for phrase in BANNED:
            if phrase in low:
                bad.append("%s/%s: filler/claim phrase %r" % (slug, lang, phrase))
        for item in re.findall(r"<details>(.*?)</details>", c.get("FAQ", ""), re.S):
            ans = re.search(r"<p>(.*?)</p>", item, re.S)
            if not ans or len(plain(ans.group(1))) < 12:
                bad.append("%s/%s: FAQ item without a real answer" % (slug, lang))
        if lang == "ar":
            letters = [ch for ch in plain(c.get("ARTICLE", "")) if ch.isalpha()]
            share = sum(1 for ch in letters if "\u0600" <= ch <= "\u06ff") / max(1, len(letters))
            if share < AR_MIN:
                bad.append("%s/ar: only %.0f%% Arabic letters" % (slug, share * 100))
        if lang == "fr":
            t = " " + plain(c.get("ARTICLE", "")).lower() + " "
            if not any(w in t for w in FR_WORDS):
                bad.append("%s/fr: reads like English, no French function words" % slug)
    return bad


def main():
    slugs = sys.argv[1:]
    if not slugs:
        raise SystemExit("usage: copy_check.py <slug> [...]")
    problems = []
    for s in slugs:
        problems += check(s)
    for p in problems:
        print(p)
    print("checked %d slugs, %d flags" % (len(slugs), len(problems)))
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
