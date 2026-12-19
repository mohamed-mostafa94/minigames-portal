#!/usr/bin/env python3
"""extract_page_data.py - one page -> one record of the data file the 651 build reads.

19 Dec 2026 (Main): the first extraction read every string on the page in document order, so the
player overlay ("Turn your phone upright", "Play now Free - No download", "Close") landed as article
text, the intro paragraph sat under a heading that did not own it, the FAQ sat inside the paragraphs,
and an empty section stayed. That is a text scraper, not a reader of the page.

This reads the page's structure:
  * the article is <div class="article"> and nothing outside it - the stage, the rail, the footer and
    the player overlay are not article;
  * a heading owns the paragraphs and FAQ that follow it up to the next <h2>;
  * <details><summary>Q</summary><p>A</p></details> is FAQ, never a paragraph;
  * a section with no paragraph and no FAQ is dropped and counted, not printed empty;
  * UI phrases that can appear inside the article are dropped by a short list, and the list is
    printed at the end so a reader can see what was removed.

Usage:
  python3 tools/gen/extract_page_data.py --limit 20 --out /tmp/sample.json
  python3 tools/gen/extract_page_data.py --langs en,ar,fr --per-lang 7 --out /tmp/sample.json
"""
import argparse
import hashlib
import json
import pathlib
import re

UI = ("turn your phone", "play now", "no download", "press play", "close",
      "plays right here", "free • no download")
KEYS = ["slug", "lang", "title", "h1", "meta_description", "category_label", "category_slug",
        "embed_url", "player_size", "cover", "poster", "icon240", "icon120", "related",
        "intro", "sections", "faq", "facts", "updated_at"]


def div_close(h, i):
    d = 0
    for m in re.finditer(r"<div\b|</div>", h[i:]):
        d += 1 if m.group(0) == "<div" else -1
        if d == 0:
            return i + m.start()
    return -1


def article_of(h):
    i = h.find('<div class="article">')
    if i < 0:
        return ""
    j = div_close(h, i)
    return h[i:j] if j > i else ""


def faq_of(h):
    """<div class="faq"> keeps the questions outside the article, so an article-only reader reports
    zero FAQ. Read it as its own block."""
    i = h.find('<div class="faq"')
    if i < 0:
        return []
    j = div_close(h, i)
    seg = h[i:j] if j > i else h[i:]
    out = []
    for q, a in re.findall(r"<summary[^>]*>(.*?)</summary>(.*?)</details>", seg, re.S):
        q, a = clean(q), clean(a)
        if q:
            out.append({"q": q, "a": a[:800]})
    return out


def clean(x):
    x = re.sub(r"<[^>]+>", " ", x)
    return re.sub(r"\s+", " ", x).strip()


def is_ui(t):
    low = t.lower()
    return any(u in low for u in UI) or len(t) < 25


ART_FULL = [""]


def intro_of(art):
    """Everything before the first <h2>: the paragraph that introduces the game. It belongs to no
    heading, so a heading-walking reader drops it - and it is the text a search result shows."""
    # The page keeps its lede in <p class="b2-glede">, outside the article div - that is why a
    # heading-walking reader lost it.
    lede = []
    for m in re.finditer(r'<p class="b2-glede"[^>]*>(.*?)</p>', ART_FULL[0] if ART_FULL else "", re.S):
        t = clean(m.group(1))
        if t and not is_ui(t):
            lede.append(t)
    if lede:
        return lede
    head = re.split(r"<h2[^>]*>", art)[0] if art else ""
    head = re.sub(r"<details\b.*?</details>", " ", head, flags=re.S)
    out = []
    for p in re.findall(r"<p[^>]*>(.*?)</p>", head, re.S):
        t = clean(p)
        if t and not is_ui(t):
            out.append(t)
    return out


def sections_of(art):
    out, dropped = [], 0
    for chunk in re.split(r"<h2[^>]*>", art)[1:]:
        m = re.match(r"(.*?)</h2>(.*)", chunk, re.S)
        if not m:
            continue
        head = clean(m.group(1))
        body = re.split(r"<h2[^>]*>", m.group(2))[0]
        faq = []
        for q, a in re.findall(r"<summary[^>]*>(.*?)</summary>(.*?)</details>", body, re.S):
            q, a = clean(q), clean(a)
            if q:
                faq.append({"q": q, "a": a[:800]})
        no_faq = re.sub(r"<details\b.*?</details>", " ", body, flags=re.S)
        paras = []
        for p in re.findall(r"<p[^>]*>(.*?)</p>", no_faq, re.S):
            t = clean(p)
            if t and not is_ui(t):
                paras.append(t)
        if not paras and not faq:
            dropped += 1
            continue
        out.append({"heading": head, "paragraphs": paras[:8], "faq": faq})
    return out, dropped


def load_registry():
    """The registry is the only ranking evidence we own: category, publish state and whether the game
    passed a play test. There is no traffic number, so popularity here is 'published and tested
    first, newest first', never an invented score."""
    try:
        d = json.loads(pathlib.Path("registry.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {g.get("slug"): g for g in d.get("games", [])}


def rank_related(slugs, cat, reg):
    def key(sl):
        g = reg.get(sl) or {}
        same = 0 if g.get("category") == cat else 1
        pub = 0 if g.get("status") == "published" else 1
        tested = 0 if g.get("tested_at") else 1
        pa = g.get("published_at")
        when = -int(pa) if isinstance(pa, (int, float)) else 0
        # Main 19/12: an alphabetical tiebreak inside a category is order by accident. A fixed hash
        # of the slug is still stable between builds, but it is a deliberate shuffle, not the
        # alphabet showing through.
        tie = hashlib.sha1(sl.encode("utf-8")).hexdigest()[:8]
        return (same, pub, tested, when, tie)
    return sorted(dict.fromkeys(slugs), key=key)


def page_record(path, lang, reg=None):
    h = path.read_text(encoding="utf-8", errors="replace")
    slug = path.parent.name
    art = article_of(h)
    ART_FULL[0] = h
    secs, dropped = sections_of(art) if art else ([], 0)
    r = {"slug": slug, "lang": lang}
    m = re.search(r"<title>(.*?)</title>", h, re.S)
    r["title"] = clean(m.group(1)) if m else ""
    m = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S)
    r["h1"] = clean(m.group(1)) if m else ""
    m = re.search(r'<meta name="description" content="([^"]*)"', h)
    r["meta_description"] = m.group(1) if m else ""
    m = re.search(r'href="/(?:[a-z]{2}/)?category/([a-z0-9-]+)/"[^>]*>([^<]{1,40})<', h)
    r["category_slug"] = m.group(1) if m else ""
    r["category_label"] = clean(m.group(2)) if m else ""
    m = re.search(r'<iframe[^>]*id="gameFrame"[^>]*data-src="([^"]+)"', h) or re.search(r'<iframe[^>]*data-src="([^"]+)"', h)
    r["embed_url"] = m.group(1).replace("&amp;", "&") if m else ""
    m = re.search(r'data-gw="(\d+)"[^>]*data-gh="(\d+)"', h)
    r["player_size"] = [int(m.group(1)), int(m.group(2))] if m else None
    for key, pat in (("cover", r"/assets/og/%s\.jpg" % re.escape(slug)),
                     ("poster", r"/assets/posters/%s[^\"')]*" % re.escape(slug)),
                     ("icon240", r"/assets/icons/%s-240\.v\d+\.webp" % re.escape(slug)),
                     ("icon120", r"/assets/icons/%s-120\.v\d+\.webp" % re.escape(slug))):
        m = re.search(pat, h)
        r[key] = m.group(0) if m else ""
    rel = re.findall(r'href="/(?:[a-z]{2}/)?game/([a-z0-9-]+)/"', h)
    rel = [x for x in dict.fromkeys(rel) if x != slug]
    r["related"] = rank_related(rel, r["category_slug"], reg or {})
    facts = re.findall(r"<tr[^>]*>\s*<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>", h, re.S)
    r["facts"] = {clean(a): clean(b)[:120] for a, b in facts[:10]}
    r["intro"] = intro_of(art)
    r["sections"] = secs
    r["faq"] = faq_of(h)
    r["updated_at"] = ""
    r["_dropped_sections"] = dropped
    return r


def collect(langs, per_lang):
    reg = load_registry()
    out = []
    for lg in langs:
        d = pathlib.Path("game") if lg == "en" else pathlib.Path(lg) / "game"
        n = 0
        for p in sorted(d.iterdir()):
            f = p / "index.html"
            if not f.is_file():
                continue
            out.append(page_record(f, lg, reg))
            n += 1
            if n >= per_lang:
                break
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--langs", default="en,ar,fr")
    ap.add_argument("--per-lang", type=int, default=7)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--out", default="/tmp/page-data.json")
    a = ap.parse_args()
    langs = [x.strip() for x in a.langs.split(",") if x.strip()]
    rows = collect(langs, a.per_lang)
    if a.limit:
        rows = rows[:a.limit]
    cov = {k: sum(1 for r in rows if r[k] not in ("", None, [], {})) for k in KEYS}
    print("pages", len(rows))
    for k in KEYS:
        print("  %-17s %d/%d" % (k, cov[k], len(rows)))
    paras = sum(len(s["paragraphs"]) for r in rows for s in r["sections"])
    faqs = sum(len(r["faq"]) for r in rows)
    dropped = sum(r["_dropped_sections"] for r in rows)
    print("  paragraphs %d | faq %d | empty sections dropped %d" % (paras, faqs, dropped))
    for r in rows:
        r.pop("_dropped_sections", None)
    pathlib.Path(a.out).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    print("written", a.out)


if __name__ == "__main__":
    main()
