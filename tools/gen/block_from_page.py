#!/usr/bin/env python3
"""Read a live game page and emit the data block that reproduces it.

Old pages were written before the block path existed, so nothing measures them.
This reads a page in all three languages and writes tools/gen/games/<slug>.json in
the merge-shapes shape: article sections, FAQ pairs, lede, meta and embed are
carried over from the page itself, and every play figure keeps its section and its
image. Nothing is invented: if a page has no lede, the first sentence of its own
first paragraph is used; if it has no control sentence, the block carries no
controls and the caller must not publish it.

  python3 tools/gen/block_from_page.py <slug> [--write]
"""
import html
import json
import pathlib
import re
import sys
from urllib.parse import urlparse, parse_qs, unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
CTRL_WORDS = re.compile(
    r"\b(mouse|click|tap|touch|arrow keys?|keyboard|drag|swipe|WASD|space ?bar)\b"
    r"|الفأرة|الماوس|اضغط|الضغط|المس|اللمس|اسحب|السحب|الأسهم|أسهم|لوحة المفاتيح|المفاتيح|شاشة اللمس"
    r"|\b(souris|cliquez|clic|touchez|toucher|glissez|glisser|flèches|clavier|balayez)\b", re.I)


def text(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def article_fragment(h):
    start = h.find('<div class="article">')
    if start < 0:
        return ""
    start += len('<div class="article">')
    end = h.find('<div class="faq"', start)
    if end < 0:
        end = h.find("<!-- writer:end -->", start)
    return h[start:end if end > 0 else len(h)]


def sections(fragment):
    out = []
    for chunk in re.split(r"(?=<h2)", fragment):
        if not chunk.strip():
            continue
        m = re.match(r"(?s)<h2[^>]*>(.*?)</h2>", chunk)
        head = text(m.group(1)) if m else ""
        body = chunk[m.end():] if m else chunk
        paras = [text(p) for p in re.findall(r"(?s)<p[^>]*>(.*?)</p>", body)]
        figs = []
        for f in re.findall(r"(?s)<figure.*?</figure>", body):
            src = re.search(r'src="([^"]+)"', f)
            alt = re.search(r'alt="([^"]*)"', f)
            cap = re.search(r"(?s)<figcaption[^>]*>(.*?)</figcaption>", f)
            if src:
                figs.append({"src": src.group(1),
                             "alt": html.unescape(alt.group(1)) if alt else "",
                             "cap": text(cap.group(1)) if cap else ""})
        extra = bool(re.search(r"<(ul|ol|table|blockquote)\b", body))
        out.append({"h2": head, "p": [x for x in paras if x], "figures": figs, "extra": extra})
    return out


def faq_pairs(h):
    pairs = []
    for m in re.finditer(r"(?s)<details[^>]*>\s*<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", h):
        q, a = text(m.group(1)), text(m.group(2))
        if q and a:
            pairs.append([q, a])
    return pairs


def one(slug, lang):
    p = ROOT / (PAGE[lang] % slug)
    if not p.exists():
        return None
    h = p.read_text(encoding="utf-8")
    title = re.search(r"(?s)<title>(.*?)</title>", h)
    desc = re.search(r'<meta name="description" content="([^"]*)"', h)
    h1 = re.search(r"(?s)<h1[^>]*>(.*?)</h1>", h)
    lede = re.search(r'(?s)class="b2-glede"[^>]*>(.*?)</p>', h)
    frame = re.search(r'data-src="([^"]*)"', h)
    og = re.search(r'<meta property="og:image" content="([^"]*)"', h)
    genre = re.search(r'"genre"\s*:\s*"([^"]*)"', h)
    robots = re.search(r'<meta name="robots" content="([^"]*)"', h)
    params = parse_qs(urlparse(html.unescape(frame.group(1))).query) if frame else {}
    return dict(
        title=text(title.group(1)) if title else "",
        description=html.unescape(desc.group(1)) if desc else "",
        h1=text(h1.group(1)) if h1 else slug,
        lede=text(lede.group(1)) if lede else "",
        embed=unquote(params.get("u", [""])[0]),
        w=int(params.get("w", ["800"])[0]), h=int(params.get("h", ["600"])[0]),
        og=html.unescape(og.group(1)) if og else "",
        genre=genre.group(1) if genre else "",
        # 14 Dec 2026 (Main 12:37): the block used to record the page's CURRENT robots tag.
        # That is a loop: a page that went noindex for one transient reason (thin content at the
        # time) was captured as indexable=false, every rebuild then wrote noindex from the block,
        # and the page could never earn its way back even after fix_noindex's content gate said it
        # had. The answer comes from the content gate, not from the tag it is about to overwrite.
        indexable=_earned_index(slug),
        sections=sections(article_fragment(h)),
        faq=faq_pairs(h),
    )


def _earned_index(slug):
    """True when the page passes the same content gate fix_noindex.py uses (all languages).

    One source of truth for "has this page earned index?": preflight.check_lang, the measurement
    the publish gate uses. Anything else - the live robots tag, a hand-set flag - can disagree
    with it and then two writers fight over the same tag.
    """
    try:
        import preflight, json, pathlib
        # A person can hold a page back for a reason the content gate cannot see (the game does
        # not start, a decision is pending). That list is part of the answer, not an override.
        hold = pathlib.Path(__file__).with_name("noindex_hold.json")
        if hold.exists():
            held = json.loads(hold.read_text(encoding="utf-8")).get("held", {})
            if slug in held:
                return False
        for lang in ("en", "ar", "fr"):
            ok, errs, _facts = preflight.check_lang(lang, slug)
            if not ok:
                return False
        # Main, 17 Dec 2026: a game that failed its cold load twice in a row publishes noindex
        # until someone retests it. The result lives in the REGISTRY, not in the page block: a
        # flag in the block freezes the page forever (the loop this file's comment describes).
        # A row with no cold_load is not judged - the rows written before this rule stay as they
        # are. This read must never raise: the except above turns a raise into noindex.
        try:
            import json as _json, pathlib as _pl
            reg = _json.loads((_pl.Path(__file__).resolve().parents[2] / "registry.json").read_text(encoding="utf-8"))
            for row in reg.get("games", []):
                if row.get("slug") == slug:
                    if (row.get("cold_load") or {}).get("result") == "fail":
                        return False
                    break
        except Exception:
            pass
        return True
    except Exception:
        # A gate we cannot run must not silently grant index.
        return False


CATS = ("puzzle", "arcade", "action", "racing", "shooting", "sports", "strategy", "two-player")


def norm_cat(genre):
    g = (genre or "").strip().lower()
    for c in CATS:
        if c in g:
            return c
    return "arcade"


def control_lines(per_lang):
    out = {}
    for lang, d in per_lang.items():
        hits = [p for s in d["sections"] for p in s["p"] if CTRL_WORDS.search(p)]
        out[lang] = hits[:2]
    return out


def build(slug):
    per_lang = {}
    for lang in ("en", "ar", "fr"):
        d = one(slug, lang)
        if d is None:
            return None, ["missing page for %s" % lang]
        per_lang[lang] = d
    en = per_lang["en"]
    problems = []
    for lang, d in per_lang.items():
        if not d["sections"]:
            problems.append("%s: no article sections" % lang)
        if any(s["extra"] for s in d["sections"]):
            problems.append("%s: article holds a list or table, carried as text only" % lang)
        if not d["faq"]:
            problems.append("%s: no FAQ pairs" % lang)
    ctrl = control_lines(per_lang)
    for lang, lines in ctrl.items():
        if len(lines) < 2:
            problems.append("%s: %d control sentence(s) on the page" % (lang, len(lines)))
    lede = {}
    for lang, d in per_lang.items():
        lede[lang] = d["lede"] or (
            d["sections"][0]["p"][0].split(". ")[0] + "." if d["sections"] and d["sections"][0]["p"] else "")
    block = {
        "slug": slug,
        "name": en["h1"],
        "publisher": "",
        "category": norm_cat(en["genre"]),
        "platform": "Phone and computer",
        "player_size": [en["w"], en["h"]],
        "embed": en["embed"],
        "og_image": en["og"],
        "icon": {"240": "/assets/icons/v2/%s-240.webp" % slug, "120": "/assets/icons/v2/%s-120.webp" % slug},
        "lede": lede,
        "controls": ctrl,
        "meta": {lang: {"title": per_lang[lang]["title"], "description": per_lang[lang]["description"]} for lang in per_lang},
        "article": {lang: [{"h2": s["h2"], "p": s["p"]} for s in per_lang[lang]["sections"]] for lang in per_lang},
        "faq": {lang: per_lang[lang]["faq"] for lang in per_lang},
        "indexable": en["indexable"],
        "notes": "Carried over from the live page by block_from_page.py on 2026-12-14; no new claims.",
    }
    figures = {}
    for lang, d in per_lang.items():
        entries = {}
        for i, s in enumerate(d["sections"]):
            if s["figures"]:
                f = s["figures"][0]
                tag = re.sub(r"-v\d+$", "", pathlib.Path(f["src"]).stem.split("-", 1)[-1]) or "shot"
                entries[str(i)] = {"tag": tag, "alt": f["alt"], "cap": f["cap"]}
        figures[lang] = entries
    return (block, figures), problems


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    slug = args[0]
    res, problems = build(slug)
    if res is None:
        print("FAILED", slug, problems)
        return 1
    block, figures = res
    if "--write" in sys.argv:
        p = ROOT / "tools" / "gen" / "games" / (slug + ".json")
        p.write_text(json.dumps(block, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        q = ROOT / "tools" / "gen" / "games" / (slug + ".figures.json")
        q.write_text(json.dumps(figures, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("wrote", p.name, q.name)
    else:
        print(json.dumps({k: block[k] for k in ("slug", "name", "category", "player_size", "indexable")}, ensure_ascii=False))
        print("sections:", {l: len(v) for l, v in block["article"].items()})
        print("faq:", {l: len(v) for l, v in block["faq"].items()})
        print("controls:", {l: len(v) for l, v in block["controls"].items()})
    if problems:
        print("PROBLEMS:")
        for x in problems:
            print("  -", x)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
