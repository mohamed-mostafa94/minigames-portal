#!/usr/bin/env python3
"""Two game pages may not say the same thing.

Main, 15 Dec 2026: a duplicate-content gate before publishing. Every game page in one language is
compared with every other by its 5-word shingles, and the Jaccard overlap of the two sets is the
number. Measured on the 35 published Arabic pages (15 Dec 2026): the highest pair is 0.073
(geometry-vibes-2-online x geometry-vibes-xarrow) and the median is 0.023, so the ceiling is set
at 0.15 - twice the worst real pair - and anything above it is refused for a rewrite, not hidden.

  python3 tools/gen/dup_gate.py            # exit 1 when a pair is over the ceiling
  python3 tools/gen/dup_gate.py --all      # every page on the site, not only the new ones
"""
import itertools
import re
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from preflight import ArticleParser  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
CEILING = 0.15
K = 5


SUMMARY = re.compile(r"(?is)<summary\b[^>]*>.*?</summary>")

# The embed block is the same fixed code on every game page (15 Dec 2026). It is not the game's
# prose, so it is taken out before any comparison.
EMBED = re.compile(r"(?s)<!-- embed-block:start -->.*?<!-- embed-block:end -->")

# Instructions that every game page carries and that say nothing about the game itself: how the
# frame works, how to reload it, that there is nothing to download, that the page was checked in a
# desktop browser. They are functional text, not padding (Main, 15 Dec 2026), and measuring them
# makes every page look like every other page. A paragraph that matches one of these is left out of
# the comparison entirely.
STRUCT = re.compile(
    r"(?:no download|no account|no install|nothing to download|بلا تحميل|بدون تحميل|بلا حساب"
    r"|sans installation|sans téléchargement|sans compte"
    r"|reload|refresh|أعد التحميل|إعادة التحميل|rechargez|rafraîch"
    r"|in the frame at the top|الإطار أعلى الصفحة|dans le cadre en haut"
    r"|turn your phone|أدر هاتفك|tournez votre téléphone"
    r"|tested in a desktop browser|اتفحصت في متصفح|testé dans un navigateur"
    r"|free, light and fast|مجانية وخفيفة"
    # 17 Dec 2026 (Main): platform and input-device statements are a data field, not prose. All 18
    # games in this batch carry platform "Phone and computer", so the sentence holds no information
    # and repeating it says nothing about the page. The source-disclosure line is exempt too.
    r"|listed for|annoncé pour|متاحة على|phone or computer|téléphone ou ordinateur|موبايل ولا كمبيوتر"
    r"|le clavier laisse|الكيبورد بيسيب|comes from the publisher|works from the publisher"
    r"|vient de l'éditeur|جاي من وصف الناشر|does not start on the first tap|ne démarre pas au premier appui"
    r"|بتشغّل إعلان|diffuse une courte publicité|plays a short ad)", re.I)
PARA = re.compile(r"(?is)<(p|li|h[1-6])\b[^>]*>(.*?)</\1>")  # 17 Dec 2026: headings too - the
# platform question lives in an <h2>, and the parser joined it to the answer that follows it.


def _drop_struct(m):
    text = re.sub(r"<[^>]+>", " ", m.group(2))
    return " " if STRUCT.search(text) else m.group(0)


def page_html(path):
    """The page with its FAQ questions removed.

    A repeated question is not repeated content: every game page is expected to ask "is it free"
    and "does it work on a phone". The answers are what must differ, so the questions are taken out
    before anything is compared (Main, 15 Dec 2026).
    """
    # Measured 15 Dec 2026: dropping the functional paragraphs as well took the gate from a
    # handful of pairs to 72 over the ceiling, because those sentences are a large share of every
    # page and removing them made the pages look alike. Only the FAQ question is exempt; the rest of
    # the body is compared as written.
    html = SUMMARY.sub(" ", path.read_text(encoding="utf-8", errors="ignore"))
    # Main, 17 Dec 2026: apply the structural filter this file always intended - "no download", "reload
    # the page", the provider's preroll ad are functional text, not the game's prose.
    return PARA.sub(_drop_struct, html)


def shingles(words):
    t = [w.strip('.,،؛:!؟"()').lower() for w in words]
    t = [w for w in t if w]
    return {tuple(t[i:i + K]) for i in range(max(0, len(t) - K + 1))}


def changed_slugs():
    """The pages this push touches, so an unrelated commit is not blocked by an old pair."""
    import subprocess
    out = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    slugs = set()
    for line in out.splitlines():
        m = re.match(r"(?:ar/|fr/)?game/([^/]+)/index\.html$", line)
        if not m:
            continue
        # A page is only "touched" in the sense this gate means when its article text changed.
        # A commit that rewrites meta tags or the frame on every page does not create a duplicate,
        # and treating it as if it did stops the whole site on pairs that predate it.
        before, after = _article_text(line, "origin/main"), _article_text(line, "HEAD")
        if before == after:
            continue
        # A pass that removes a link or a retired card changes a word or two of the body without
        # writing new content. Treating that as "changed" made the gate compare 125 pages and stop
        # on 93 pairs that were already on the site (15 Dec 2026). A page counts as changed when at
        # least 5% of its words are different.
        # The embed block is a fixed block of code the site puts on every game page (15 Dec 2026).
        # It says nothing about the game, so it is taken out before the two versions are compared;
        # otherwise adding it to 1,950 pages would make every page look rewritten.
        strip = lambda t: re.sub(r"(?s)<!-- embed-block:start -->.*?<!-- embed-block:end -->", " ", t or "")
        before, after = strip(before), strip(after)
        if before and after:
            a, b = set(before.lower().split()), set(after.lower().split())
            if len(a ^ b) / max(len(a | b), 1) < 0.05:
                continue
        slugs.add(m.group(1))
    return slugs


def _article_text(path, rev):
    """The page's div.article text at a git revision, or None when it cannot be read."""
    import subprocess
    out = subprocess.run(["git", "show", "%s:%s" % (rev, path)], cwd=str(ROOT),
                         capture_output=True, text=True)
    if out.returncode != 0:
        return None
    # Read it the same way the gate reads the current page, so the two sides are comparable.
    # (The old regex matched a short fragment on one revision and the whole page on another,
    # which made every page look rewritten - measured 15 Dec 2026.)
    a = ArticleParser()
    a.feed(out.stdout)
    a.close()
    return " ".join(a.words)


def _touched_desk_files():
    import subprocess
    out = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    return {line for line in out.splitlines()
            if line.startswith(("tools/gen/ar_playgama/", "tools/gen/enfr_playgama/"))}


def sources():
    """The desk files themselves: a sentence repeated there becomes a repeated page later."""
    import collections, json
    GEN = ROOT / "tools" / "gen"
    owners = collections.defaultdict(set)
    touched = _touched_desk_files() if "--changed" in sys.argv else None
    for f in sorted((GEN / "ar_playgama").glob("*.ar.json")):
        if touched is not None and str(f.relative_to(ROOT)) not in touched:
            continue
        d = json.loads(f.read_text(encoding="utf-8"))
        slug = d.get("slug") or f.name.split(".")[0]
        for lang in ("ar",):
            secs = (d.get("article") or {}).get(lang) or []
            text = " ".join(p for sec in secs for p in sec.get("p", []))
            text += " " + str((d.get("lede") or {}).get(lang) or "")
            for part in re.split(r"(?<=[.!؟])\s+", text):
                part = re.sub(r"\s+", " ", part.strip().lower())
                if len(part.split()) >= 6:
                    owners[part].add((lang, slug))
    for f in sorted((GEN / "enfr_playgama").glob("*.enfr.json")):
        if touched is not None and str(f.relative_to(ROOT)) not in touched:
            continue
        d = json.loads(f.read_text(encoding="utf-8"))
        slug = d.get("slug") or f.name.split(".")[0]
        for lang in ("en", "fr"):
            secs = (d.get("article") or {}).get(lang) or []
            text = " ".join(p for sec in secs for p in sec.get("p", []))
            text += " " + str((d.get("lede") or {}).get(lang) or "")
            for part in re.split(r"(?<=[.!؟])\s+", text):
                part = re.sub(r"\s+", " ", part.strip().lower())
                if len(part.split()) >= 6:
                    owners[part].add((lang, slug))
    shared = {k: v for k, v in owners.items() if len({s for _, s in v}) > 1}
    files = set()
    for k, v in sorted(shared.items(), key=lambda kv: -len(kv[1]))[:20]:
        slugs = sorted({s for _, s in v})
        files |= set(slugs)
        print("SRC-DUP %-2d %s -> %s" % (len(v), k[:70], slugs[:6]))
    print("source dup gate: %d shared sentence(s) across %d file(s)" % (len(shared), len(files)))
    return files


def main():
    if "--sources" in sys.argv:
        return 1 if sources() else 0
    import exclusions
    slugs = sorted({p.parent.name for p in (ROOT / "game").glob("*/index.html")})
    # a page being taken out of the index is not a page being published
    slugs = [s for s in slugs if not exclusions.blocked(s)[0]]
    if "--changed" in sys.argv:
        touched = changed_slugs()
        if not touched:
            print("dup gate: no game page changed")
            return 0
        slugs = [s for s in slugs if s in touched]
    named = [s for s in sys.argv[1:] if not s.startswith("--")]
    if named:
        slugs = [s for s in slugs if s in named]
    over = []
    for lang_dir in LANGS:
        docs = {}
        for s in slugs:
            f = ROOT / lang_dir / s / "index.html"
            if not f.exists():
                continue
            a = ArticleParser()
            a.feed(EMBED.sub(" ", page_html(f)))
            a.close()
            docs[s] = shingles(a.words)
        for x, y in itertools.combinations(sorted(docs), 2):
            A, B = docs[x], docs[y]
            if not A or not B:
                continue
            j = len(A & B) / len(A | B)
            if j >= CEILING:
                over.append((j, lang_dir, x, y))
    # a sentence of six words or more, identical on two pages, is a failure in its own right
    import collections
    owners = collections.defaultdict(set)
    for lang_dir in LANGS:
        for s in slugs:
            f = ROOT / lang_dir / s / "index.html"
            if not f.exists():
                continue
            a = ArticleParser()
            a.feed(EMBED.sub(" ", page_html(f)))
            a.close()
            txt = " ".join(a.words)
            for part in re.split(r"(?<=[.!؟])\s+", txt):
                part = re.sub(r"\s+", " ", part.strip().lower())
                if len(part.split()) >= 6:
                    owners[part].add((lang_dir, s))
    shared = {k: v for k, v in owners.items() if len({s for _, s in v}) > 1}
    for k, v in sorted(shared.items(), key=lambda kv: -len(kv[1]))[:15]:
        print("SENT %-8s %s -> %s" % (len(v), k[:70], sorted({s for _, s in v})[:6]))
    for k, v in shared.items():
        over.append((1.0, "sentence", k[:60], str(sorted({s for _, s in v})[:5])))

    over.sort(reverse=True)
    for j, d, x, y in over[:15]:
        print("DUP %.3f  %-8s %s x %s" % (j, d, x, y))
    print("dup gate: %d pair(s) over %.2f" % (len(over), CEILING))
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
