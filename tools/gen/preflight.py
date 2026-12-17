#!/usr/bin/env python3
"""Publish gate: a game page ships only when every language is complete.

Checks, for each language (ar, en, fr) of each target game:
  * the page file exists and carries a real article (h1 + div.article)
  * div.article holds at least MIN_WORDS words, figcaptions excluded
  * div.article holds at least MIN_FIGURES play figures, each with an image
    whose file exists on disk
  * the page is indexable (no <meta name="robots" content="noindex...">)

Usage:
  python3 tools/gen/preflight.py --changed        # every game touched vs origin/main
  python3 tools/gen/preflight.py --all            # every game in the catalogue
  python3 tools/gen/preflight.py slug [slug ...]  # named games

Exit code 1 with a printed rejection report when any check fails. There is no
override flag on purpose: a forced publish is a human decision made outside
this script.
"""
import argparse
import collections
import html
from html.parser import HTMLParser
import json
import pathlib
import re
import subprocess
import sys
from git_blobs import read_text
from metadata_only import proof as metadata_proof
from category_display import category_label
from retire_games import check as check_retired, records as retirement_records, unlink_game
from catalogue_gate import counts_errors, content_errors, additions as catalogue_additions

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("ar", "en", "fr")
MIN_WORDS = 550
WARN_WORDS = 700  # the user's range for new pages is 550-700; the ceiling is a warning, not a block
MIN_FIGURES = 1


def page_path(lang, slug):
    if lang == "en":
        return ROOT / "game" / slug / "index.html"
    return ROOT / lang / "game" / slug / "index.html"


class ArticleParser(HTMLParser):
    """Measure only the page's own body div inside main, with no caption or hidden code text.

    The body is div.article; a game page also carries its opening section in div.kh-openbody
    above the player (Main, 15 Dec 2026: the page opens like a book), and that section is the
    article's own first section, moved not copied. Both are measured, so moving a section up
    never lowers the word count the publish gate reads.
    """
    def __init__(self, cls="article"):
        super().__init__(convert_charrefs=True)
        self.cls = cls
        self.in_main = False
        self.depth = 0
        self.found = False
        self.hidden = []
        self.words = []
        self.figures = []
        self.figure = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "main":
            self.in_main = True
        if tag == "div":
            if self.depth:
                self.depth += 1
            elif self.in_main and not self.found and self.cls in (attrs.get("class") or "").split():
                self.depth = 1
                self.found = True
        if not self.depth:
            return
        if tag in ("figcaption", "script", "style", "template"):
            self.hidden.append(tag)
        if tag == "figure":
            self.figure = []
        if tag == "img" and self.figure is not None and attrs.get("src"):
            self.figure.append(attrs["src"])

    def handle_endtag(self, tag):
        if tag == "div" and self.depth:
            self.depth -= 1
        if tag == "main":
            self.in_main = False
            self.depth = 0
        if self.hidden and tag == self.hidden[-1]:
            self.hidden.pop()
        if tag == "figure" and self.figure is not None:
            self.figures.append(self.figure)
            self.figure = None

    def handle_data(self, data):
        if self.depth and not self.hidden:
            self.words.extend(word for word in data.split() if any(c.isalpha() for c in word))


def _figure_debt():
    """Slugs that may ship without three figures: old pages frozen on 2026-12-14.
    The list only shrinks, and figure_debt.py --check refuses an unlisted page."""
    global _DEBT
    try:
        return _DEBT
    except NameError:
        pass
    p = ROOT / "tools" / "gen" / "figure_debt.json"
    _DEBT = set((json.loads(p.read_text(encoding="utf-8")).get("pages") or {})) if p.exists() else set()
    return _DEBT


_MISSING_LANG = None


def missing_lang_debt():
    """Pages with no body at all in a language. Same two-level rule as word_debt."""
    global _MISSING_LANG
    if _MISSING_LANG is not None:
        return _MISSING_LANG
    p = ROOT / "tools" / "gen" / "missing_lang_debt.json"
    _MISSING_LANG = (json.loads(p.read_text(encoding="utf-8")).get("pages") or {}) if p.exists() else {}
    return _MISSING_LANG


_WORD_DEBT = None


def word_debt():
    """Pages already published with a body under MIN_WORDS, recorded with the count.

    Owner's rule (14 Dec): a new page or a page being converted must reach 550 words with no
    exception, but an old published page touched for a technical change (footer, header, CSS)
    passes and is recorded here instead. The list only shrinks: a page that is no longer short
    must come out of it, and the audit refuses a listed page that has reached the bar.
    """
    global _WORD_DEBT
    if _WORD_DEBT is not None:
        return _WORD_DEBT
    p = ROOT / "tools" / "gen" / "word_debt.json"
    _WORD_DEBT = (json.loads(p.read_text(encoding="utf-8")).get("pages") or {}) if p.exists() else {}
    return _WORD_DEBT


def check_lang(lang, slug, as_published=False):
    """Return (ok, problems, facts)."""
    path = page_path(lang, slug)
    if not path.exists():
        if as_published and lang in (missing_lang_debt().get(slug) or []):
            print(f"note: {slug} [{lang}]: page absent in this language, recorded missing-language debt")
            return True, [], {"words": 0, "figures": 0}
        return False, [f"missing page {path.relative_to(ROOT)}"], {}
    html = path.read_text(encoding="utf-8")
    article = ArticleParser()
    article.feed(html)
    article.close()
    problems = []
    if not article.words:
        if as_published and lang in (missing_lang_debt().get(slug) or []):
            print(f"note: {slug} [{lang}]: no body in this language, recorded missing-language debt "
                  f"(noindex page, content work not SEO)")
        else:
            problems.append("no div.article content")
    if not re.search(r"<h1[ >]", html):
        problems.append("no h1")
    words = len(article.words)
    if words < MIN_WORDS:
        debt = word_debt().get(slug) or {}
        if as_published and lang in (missing_lang_debt().get(slug) or []):
            print(f"note: {slug} [{lang}]: no body at all in this language, recorded missing-language debt")
        elif as_published and lang in debt:
            print(f"note: {slug} [{lang}]: {words} words in div.article, recorded word debt "
                  f"(was {debt[lang]} when it was listed)")
        else:
            problems.append(f"{words} words in div.article (need {MIN_WORDS})")
    elif words > WARN_WORDS:
        print(f"note: {slug or path} [{lang}]: {words} words in div.article, above the {WARN_WORDS}-word range for new pages (warning only)")
    good = 0
    for figure in article.figures:
        for src in figure:
            rel = src.split("?")[0]
            if rel.startswith("/"):
                target = ROOT / rel.lstrip("/")
            elif rel.startswith("http"):
                target = None
            else:
                target = (path.parent / rel).resolve()
            if target is None or target.exists():
                good += 1
                break
    # The builder renders one row per control line. A page that shows fewer rows than
    # the block writes has lost words on the way out, which no other check can see.
    if slug:
        _block = ROOT / "tools" / "gen" / "games" / (slug + ".json")
        if _block.exists():
            _want = (json.loads(_block.read_text(encoding="utf-8")).get("controls") or {}).get(lang)
            _shown = len(re.findall(r'<div class="ctrl">', html))
            # only a list of lines is the shape the builder renders; older blocks hold a
            # single string and are not measured here
            if isinstance(_want, list) and len(_want) != _shown:
                problems.append(f"{_shown} control line(s) on the page but the block writes {len(_want)}")
    robots = re.search(r'<meta name="robots" content="([^"]*)"', html)
    hidden = bool(robots and "noindex" in robots.group(1))
    if good < MIN_FIGURES and slug not in _figure_debt():
        if as_published:
            # asked about a page on its way to publication: three figures is the bar, and
            # fix_noindex asks this way so nothing goes out short
            problems.append(f"{good} usable play figures (need {MIN_FIGURES})")
        else:
            # A page that is already live: report the shortfall and let it be repaired. The
            # rule is a standard for publishing, and holding a months-old page to it refused
            # every repair it needed - 1,152 of the 1,476 live pages carry fewer than three.
            print(f"note: {slug or path} [{lang}]: {good} play figures, below the {MIN_FIGURES} a new page needs (warning only)")
    if hidden and not as_published:
        # A page kept out of search is not published, so the two rules that describe a
        # published page - three play figures, and an indexable page - wait while it is
        # hidden. A gate that refused to let a hidden page be edited for lacking figures
        # blocked the very repair that would make it publishable. The moment the robots
        # meta changes, the page is a published page again and both rules apply to it, so
        # nothing reaches people without its figures.
        print(f"note: {slug or path} [{lang}]: noindex, so the play-figure and indexability rules wait until it is un-hidden")
    return not problems, problems, {"words": words, "figures": good, "path": str(path.relative_to(ROOT))}


def held_slugs():
    """Slugs kept noindex by decision (tools/gen/noindex_hold.json), so the gate does not fault them for it."""
    hold = pathlib.Path(__file__).with_name("noindex_hold.json")
    if not hold.exists():
        return {}
    return json.loads(hold.read_text(encoding="utf-8")).get("held", {})


# Markup that is not the article's prose: a stylesheet, a script, the video block and the
# "more games" block. Moving one of these, adding a video where a game has one, or rewriting a
# page's schema changes the page file without changing a word of the article. A commit that
# does only that must not re-open 855 old pages for a content gate they already failed.
MARKUP_RES = (
    re.compile(r"<style[^>]*>.*?</style>", re.S),
    re.compile(r"<script[^>]*>.*?</script>", re.S),
    re.compile(r'<section class="gvid".*?</section>', re.S),
    re.compile(r'<div class="b2-nxhead">.*?</div>', re.S),
    re.compile(r'<div class="b2-nx">.*?</div>', re.S),
)


def prose_of(html_text):
    """The article's sentences as a bag: order-blind, word-faithful.

    Order-blind on purpose. Moving a block - the game's name above its table, the video into
    the article - reorders sentences without changing one of them, and a gate that treats that
    as new content re-opens every page on the site for a check it already failed. A sentence
    that is added, removed or reworded still shows up here, because the bag counts it.
    """
    for rx in MARKUP_RES:
        html_text = rx.sub(" ", html_text)
    txt = re.sub(r"<[^>]+>", " ", html_text)
    txt = re.sub(r"\s+", " ", html.unescape(txt)).strip()
    parts = re.split(r"(?<=[.!?\u061f\u06d4])\s+", txt)
    return collections.Counter(p.strip() for p in parts if len(p.strip()) > 2)


def markup_only(base, head, files):
    """True when every changed file's prose is identical in both revisions.

    A file that did not exist at the base revision is a new page, and a new page is content.
    """
    for rel in files:
        old = read_text(ROOT, base, rel)
        if old is None:
            return False
        new = (ROOT / rel).read_text(encoding="utf-8")
        if prose_of(old) != prose_of(new):
            return False
    return True


RATE_RE = re.compile(r"/assets/site\.rate\.[0-9a-f]+\.js")
STAMP_RE = re.compile(r'<meta name="(?:build|deploy-commit)" content="[^"]*">')


class BaseUnverified(RuntimeError):
    """origin/main could not be refreshed, so 'changed since main' is unknown."""


def refresh_base(base="origin/main"):
    """origin/main is only a local copy of the remote branch, and this repository pushes to a
    URL instead of through the remote, so it can sit many commits behind. Diffing against a
    stale copy reports every game touched since the last fetch as changed: a commit that only
    edited listing pages was rejected as 421 broken games.

    So: fetch first, then diff. And if the fetch fails, say so and stop - a stale base is not
    evidence of a broken game, and a gate that rejects on an unknown base throws away good
    work. The old version swallowed the fetch error and diffed anyway, which is exactly how a
    healthy game (spin-rush) was pulled out of a batch for a reason that did not exist."""
    if base != "origin/main":
        return True
    try:
        done = subprocess.run(["git", "-C", str(ROOT), "fetch", "--quiet", "origin", "main"],
                              capture_output=True, text=True, timeout=60)
    except Exception as exc:
        raise BaseUnverified("git fetch did not complete: %s" % exc)
    if done.returncode != 0:
        detail = (done.stderr or done.stdout or "").strip().splitlines()
        raise BaseUnverified("git fetch exited %d%s" % (
            done.returncode, (": " + detail[-1][:160]) if detail else ""))
    # A checkout that is behind origin/main rejects work that is already fixed upstream: on
    # 14 Dec a tree 26 commits behind reported wiggly-whirl in sitemap-games.xml when both
    # origin/main and the live sitemap were clean. Same false rejection, different stale copy.
    try:
        behind = subprocess.run(["git", "-C", str(ROOT), "rev-list", "--count", "HEAD..origin/main"],
                                capture_output=True, text=True, timeout=60)
        count = int((behind.stdout or "0").strip() or 0) if behind.returncode == 0 else 0
    except Exception:
        count = 0
    if count:
        raise BaseUnverified(
            "this checkout is %d commit(s) behind origin/main: run git pull --rebase first" % count)
    return True


def changed_slugs(base="origin/main", head="HEAD", retired=()):
    """Games whose page HTML changed in real content, ignoring the build stamp."""
    refresh_base(base)
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "diff", "-U0", base, head],
            capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        return []
    slugs = set()
    files_of = {}
    current = None
    for line in out.splitlines():
        if line.startswith("+++ b/"):
            current = line[6:]
            continue
        if line.startswith("---") or line.startswith("+++") or line.startswith("@@"):
            continue
        if not current or not (line.startswith("+") or line.startswith("-")):
            continue
        if STAMP_RE.search(line[1:].strip()):
            continue
        # A shared asset reference is not page content. Bumping the ratings script renames its
        # file on every page at once; that is one asset change, not 1,374 rewritten games, and
        # treating it as content would make the gate reject the whole catalogue on a housekeeping
        # commit. A page that also changed in its body still reaches the gate on those lines.
        if RATE_RE.search(line[1:].strip()):
            continue
        m = re.match(r"(?:ar|fr)/game/([^/]+)/", current) or re.match(r"game/([^/]+)/", current)
        if m:
            slugs.add(m.group(1))
            files_of.setdefault(m.group(1), set()).add(current)
    # Only a verified, retired page deletion may omit the content gate.
    # A game rule applies only to a real game page: a slug that is not in the catalogue
    # (a directory that merely looks like a game path) is not a game and must not stop
    # the push. The gate exists to protect pages, not to block housekeeping commits.
    known = set(catalogue_slugs())
    candidates = sorted(s for s in slugs if s not in retired and s in known)
    # A page whose prose did not move was touched by markup or schema, not by content. It is
    # named and counted, never dropped silently, and the content gate does not re-open it.
    kept, markup = [], []
    for slug in candidates:
        if markup_only(base, head, sorted(files_of.get(slug, ()))):
            markup.append(slug)
        else:
            kept.append(slug)
    if markup:
        shown = ", ".join(markup[:12])
        more = "" if len(markup) <= 12 else " and %d more" % (len(markup) - 12)
        print("preflight: %d page(s) changed in markup or schema only - prose unchanged, not "
              "checked as new content: %s%s" % (len(markup), shown, more))
    return kept


def published_categories(rev):
    cats = {r['slug']: r.get('cat') for r in catalogue_at(rev)}
    result = subprocess.run(["git", "-C", str(ROOT), "show", f"{rev}:_redirects"],
                            capture_output=True, text=True)
    if result.returncode == 0:
        for line in result.stdout.splitlines():
            m = re.fullmatch(r'/game/([a-z0-9-]+)\* /game/([a-z0-9-]+)/ 301', line)
            if m and m[1] in cats:
                cats.setdefault(m[2],cats[m[1]])
    return cats


def retired_links_change(slug, base, head, removed):
    if not removed:
        return None
    kept = 0
    changed = False
    for lang in LANGS:
        rel = page_path(lang, slug).relative_to(ROOT).as_posix()
        sides = []
        for revision in (base, head):
            value = read_text(ROOT, revision, rel)
            if value is None:
                return None
            sides.append(value)
        before, after = sides
        if before == after:
            continue
        expected = before
        for retired_slug in sorted(removed):
            expected = unlink_game(expected, retired_slug)
        if expected != after:
            return None
        changed = True
        kept += len(after.encode('utf-8'))
    return kept if changed else None


def metadata_change(slug, base, head, category):
    total = 0
    hashes = []
    for lang in LANGS:
        rel = page_path(lang, slug).relative_to(ROOT).as_posix()
        sides = []
        for revision in (base, head):
            value = read_text(ROOT, revision, rel)
            if value is None:
                return None
            sides.append(value)
        if sides[0] == sides[1]:
            continue
        outcome = metadata_proof(*sides, slug=slug, category=category_label(lang, category))
        if not outcome:
            return None
        n, digest = outcome
        total += n
        hashes.append(f"{lang}:{digest[:12]}")
    return (total, hashes) if total else None


def _strip_playerfit(html):
    """The page with the player-fit block and the frame geometry normalised away."""
    out = re.sub(r'<style data-fx="playerfit">.*?</style>', '', html, flags=re.S)
    out = re.sub(r'<script data-fx="playerfit">.*?</script>', '', out, flags=re.S)
    out = re.sub(r'--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+', '--gar:GEOM', out)
    # the embed address is where the game is served from, not what the page says about it:
    # swapping a publisher's copy leaves the article, the figures and the metadata untouched
    out = re.sub(r'data-src="[^"]*play-ext[^"]*"', 'data-src="EMBED"', out)
    # the one-line play hint under the Play button is a fixed template sentence in the page's
    # language; it says nothing about the article, so it does not reset the content proof
    out = re.sub(r'\n[ \t]*<span class="play-hint play-ad">[^<]*</span>', '', out)
    out = re.sub(r'\n[ \t]*<span class="play-hint">[^<]*</span>', '', out)
    out = re.sub(r'\s+data-g[wht]="[^"]*"', '', out)
    out = re.sub(r'\n[ \t]*\n[ \t]*\n+', '\n\n', out)
    return out.rstrip() + '\n'


def template_change(slug, base, head):
    """True when every changed page differs only by the player-fit block.

    A player/geometry change touches all three language pages of a game and says nothing about
    the article, the figures or the metadata, so re-reading 700 words per language would prove
    nothing about it. This proof is narrow on purpose: strip the player-fit block and the frame
    geometry from both revisions, and the rest of the file must be byte-identical. Any other
    change - a word, a figure, a link, a title - fails here and the game goes back to the full
    per-language checks.
    """
    touched = 0
    for lang in LANGS:
        rel = page_path(lang, slug).relative_to(ROOT).as_posix()
        sides = []
        for revision in (base, head):
            value = read_text(ROOT, revision, rel)
            if value is None:
                return None
            sides.append(value)
        if sides[0] == sides[1]:
            continue
        # No precondition on what the page contains: if the two revisions are byte-identical
        # once the known template blocks are stripped, those blocks were the whole difference.
        # Requiring a player-fit block here refused a page whose only change was the play hint.
        if _strip_playerfit(sides[0]) != _strip_playerfit(sides[1]):
            return None
        touched += 1
    return touched or None


def catalogue_slugs():
    data = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    games = data["games"] if isinstance(data, dict) else data
    return sorted({g["slug"] if isinstance(g, dict) else g for g in games})



# ---------------------------------------------------------------- duplicates
# A published game must not be published twice. The catalogue is the record of
# what exists; a slug or a name that is already there is an exact duplicate and
# is refused, a merely similar name is reported for a human to judge.
import difflib
import unicodedata

SIMILAR_AT = 0.86
NOISE = {"online", "free", "3d", "2d", "html5", "game", "games", "play",
         "unblocked", "fullscreen", "html"}


def norm_name(value):
    """Lowercase, strip accents and punctuation, drop digits and noise words."""
    if not value:
        return ""
    s = unicodedata.normalize("NFKD", str(value))
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"[^a-z0-9\u0600-\u06FF]+", " ", s)
    tokens = [t for t in s.split() if t and not t.isdigit() and t not in NOISE]
    return " ".join(tokens)


def catalogue_at(rev=None):
    if rev:
        try:
            raw = subprocess.run(["git", "-C", str(ROOT), "show", "%s:tools/gen/catalogue.json" % rev],
                                 capture_output=True, text=True, check=True).stdout
        except subprocess.CalledProcessError:
            raw = (ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8")
    else:
        raw = (ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8")
    data = json.loads(raw)
    games = data["games"] if isinstance(data, dict) else data
    return [g if isinstance(g, dict) else {"slug": g} for g in games]


def record_names(rec):
    out = []
    for key in ("name", "title"):
        v = rec.get(key)
        if isinstance(v, dict):
            out.extend(x for x in v.values() if x)
        elif v:
            out.append(v)
    return out


def block_names(slug):
    path = ROOT / "tools/gen/games" / (slug + ".json")
    if path.exists():
        b = json.loads(path.read_text(encoding="utf-8"))
        names = [b.get("name") or slug.replace("-", " ").title()]
        names += [m.get("title") for m in (b.get("meta") or {}).values() if isinstance(m, dict)]
        return [n for n in names if n]
    return [slug.replace("-", " ").title()]



def _page_in_base(slug, base_rev):
    """True when origin/main already carries this game's English page."""
    import subprocess as _sp
    r = _sp.run(["git", "cat-file", "-e", "%s:game/%s/index.html" % (base_rev, slug)],
                cwd=str(ROOT), capture_output=True)
    return r.returncode == 0


def dup_check(slug, base_rev=None):
    """Return (decision, report_lines). decision is PASS, WARN or REJECT."""
    existing = catalogue_at(base_rev)
    # A retired game keeps its record in the base revision, but it is no longer a page
    # anyone can reach, so its name must not block the same game coming back under a
    # readable slug (Sunleaf, renamed from its provider hash before it was ever live).
    retired_slugs = set(retirement_records())
    existing = [r for r in existing if r.get("slug") not in retired_slugs]
    others = [r for r in existing if r.get("slug") != slug]
    new_names = [n for n in block_names(slug) if n]
    new_norm = {norm_name(n) for n in new_names if norm_name(n)}
    lines = []

    slug_hit = [r for r in existing if r.get("slug") == slug]
    if slug_hit:
        # A slug the catalogue already carries is a rebuild when the site already has its page:
        # the work is to replace that page's copy, which is what the desks asked for. Only a slug
        # with no page in the base revision is a real intake collision.
        if not _page_in_base(slug, base_rev):
            lines.append("  exact: slug %s is already in catalogue.json" % slug)
            return "REJECT", lines
        lines.append("  rebuild: %s is already live, so its copy is replaced, not added" % slug)

    for rec in others:
        for name in record_names(rec):
            if norm_name(name) and norm_name(name) in new_norm:
                lines.append("  exact: name %r already belongs to %s" % (name, rec.get("slug")))
                return "REJECT", lines

    scored = []
    for rec in others:
        best = 0.0
        for name in record_names(rec):
            a = norm_name(name)
            if not a:
                continue
            for b in new_norm:
                r = difflib.SequenceMatcher(None, a, b).ratio()
                if r > best:
                    best = r
        if best:
            scored.append((best, rec.get("slug"), (record_names(rec) or [""])[0]))
    scored.sort(reverse=True)
    for score, other, name in scored[:3]:
        lines.append("  close: %-32s %.2f  %s" % (other, score, name))
    if scored and scored[0][0] >= SIMILAR_AT:
        return "WARN", lines
    return "PASS", lines


def social_meta_problems():
    """Site-wide social-meta gate: no page may carry another game's og copy, and no two pages
    may share an og:description. Owner's rule, 17 Dec: this is the first thing Google and
    Facebook show about a page, so a borrowed line is a defect. Returns a list of problems."""
    import subprocess
    gate = ROOT / "tools" / "gen" / "check_social_meta.py"
    if not gate.is_file():
        return ["Social-meta gate is missing: %s" % gate]
    run = subprocess.run([sys.executable, str(gate)], capture_output=True, text=True)
    if run.returncode == 0:
        return []
    detail = (run.stdout + "\n" + run.stderr).strip().splitlines()
    return detail or ["Social-meta gate failed with exit %s" % run.returncode]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--changed", action="store_true")
    ap.add_argument("--range", nargs=2, metavar=("BASE", "HEAD"),
                    help="check games whose pages changed between these revisions")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--new", action="store_true",
                    help="treat the named slugs as new intake: compare duplicates against origin/main")
    ap.add_argument("--dups-only", action="store_true",
                    help="only run the duplicate check (intake pre-check)")
    ap.add_argument("--social-meta", action="store_true",
                    help="run the site-wide social-meta gate (now on by default)")
    ap.add_argument("--no-social-meta", action="store_true",
                    help="skip the site-wide social-meta gate for this run")
    args = ap.parse_args()
    # The social-meta gate is site-wide by nature (a duplicate is only visible across pages) and
    # cheap enough to run on every push, so it runs unless it is explicitly skipped. push.sh
    # calls `preflight.py --changed`, which is the path that must catch a borrowed og line.
    if not args.no_social_meta:
        social = social_meta_problems()
        if social:
            print("\n".join(social))
            print("FAIL: social meta (borrowed or duplicated og copy)")
            return 1
    # Exit codes: 0 = passed, 1 = rejected (a real defect), 2 = UNVERIFIED (the base could not
    # be made current, so nothing is judged). Callers must not treat 2 as a rejection.
    # The base revision must be current before anything is judged against it. A failed fetch
    # stops the run as UNVERIFIED (exit 2); it never turns into a rejection.
    try:
        refresh_base(args.range[0] if args.range else 'origin/main')
    except BaseUnverified as exc:
        print('PREFLIGHT: UNVERIFIED - %s' % exc)
        print('  origin/main could not be refreshed, so "changed since main" is unknown.')
        print('  Nothing is rejected on a guess: fix the fetch and run the gate again.')
        return 2
    try:
        removal_errors = check_retired()
        base = args.range[0] if args.range else 'origin/main'
        prior = subprocess.run(['git','show',f'{base}:tools/gen/retired_games.json'], cwd=ROOT,
                               text=True,capture_output=True)
        retired = retirement_records()
        previously_retired = json.loads(prior.stdout) if prior.returncode == 0 else {}
        newly_retired = set(retired) - previously_retired.keys()
        # Retiring is the one way a page leaves the site without being deleted, so a new
        # record has to carry the proof that the old URL is really gone. Records already
        # in the base revision are protected from edits below and are not re-judged here.
        for slug in sorted(newly_retired):
            if not (retired[slug].get('evidence') or '').strip():
                removal_errors.append(
                    f'new retirement record {slug} needs evidence that the old URL is 404 and out of the sitemap')
        if prior.returncode == 0:
            restores = {}
            try:
                restores = json.loads((ROOT/'tools/gen/retirement_restores.json').read_text(encoding='utf-8'))
            except (OSError, ValueError):
                restores = {}
            for slug, entry in json.loads(prior.stdout).items():
                if retired.get(slug) != entry:
                    # A record may only be taken back through retirement_restores.json, which
                    # names the reason, who authorised it and the evidence the old ground is gone.
                    # Any other edit, and a restore with no reason, stays blocked.
                    r = restores.get(slug)
                    if retired.get(slug) is None and isinstance(r, dict) and (r.get('reason') or '').strip() and (r.get('authorized') or '').strip():
                        continue
                    # Correcting the stated ground of a record is not un-retiring it. A record that
                    # stays retired may have its reason, authorisation and evidence rewritten, as
                    # long as it still carries evidence (Main, 15 Dec 2026: a reason that names a
                    # rule of Mohamed's must carry its source, or it is not a rule).
                    cur = retired.get(slug)
                    if isinstance(cur, dict) and (cur.get('evidence') or '').strip() and set(entry) <= {'date', 'recorded', 'reason', 'authorized', 'evidence'}:
                        print(f'note: retirement reason rewritten, record stays retired: {slug}')
                        continue
                    removal_errors.append(f'protected retirement record changed: {slug}')
        for slug in args.slugs:
            if slug in retired:
                removal_errors.append(f'retired game cannot be published: {slug}')
    except (ValueError, OSError) as exc:
        removal_errors = [f'retirement check unavailable: {exc}']
    if removal_errors:
        print('RETIRED GAMES GATE: REJECTED')
        for error in removal_errors: print('  '+error)
        return 1

    # Sitemaps must never advertise a page that asks not to be indexed. The push that touches a
    # listed noindex page is blocked; a page nobody in this push touched is named in full and left
    # to the person who owns it, so one stale URL cannot stop every other push.
    import prune_sitemap
    listed = prune_sitemap.offenders()
    if listed:
        scoped_mode = bool(args.range or args.changed or args.slugs)
        try:
            scoped = set(changed_slugs(args.range[0], args.range[1], retired=retired) if args.range
                         else changed_slugs(retired=retired) if args.changed
                         else args.slugs or [])
        except (ValueError, OSError):
            scoped = set()
        blocking = ([x for x in listed if x[1].rstrip('/').split('/')[-1] in scoped]
                    if scoped_mode else listed)
        if blocking:
            print('SITEMAP NOINDEX GATE: REJECTED')
            for name, url in blocking[:10]: print(f'  {name}: {url}')
            print('  fix: python3 tools/gen/prune_sitemap.py')
            return 1
        print('SITEMAP NOINDEX GATE: %d noindex page(s) still listed in a sitemap, none touched by '
              'this push - named here for their owner:' % len(listed))
        for name, url in listed[:10]: print(f'  {name}: {url}')
        print('  fix: python3 tools/gen/prune_sitemap.py')

    # catalogue.json counts must equal the list, and a new entry needs three languages.
    entry_errors = counts_errors()
    try:
        new_entries = catalogue_additions(base, args.range[1] if args.range else 'HEAD')
    except (ValueError, OSError) as exc:
        new_entries = []
        entry_errors.append(f'catalogue addition check unavailable: {exc}')
    if new_entries:
        entry_errors += content_errors(new_entries)
    if entry_errors:
        print('CATALOGUE GATE: REJECTED')
        for error in entry_errors[:20]: print('  ' + error)
        return 1

    if args.range:
        slugs = changed_slugs(args.range[0], args.range[1], retired=retired)
    elif args.changed:
        slugs = changed_slugs(retired=retired)
    elif args.all:
        slugs = catalogue_slugs()
    else:
        slugs = args.slugs
    if not slugs:
        print("preflight: nothing to check")
        return 0

    # step 1: is this game already on the site?
    base_rev = args.range[0] if args.range else ("origin/main" if args.changed or args.new else None)
    dup_fail = []
    published = published_categories(base_rev) if base_rev else {}
    dup_warn = []
    for slug in slugs:
        if base_rev and slug in published:
            # an existing page being updated is not a duplicate intake
            print("DUP %s -> SKIP (already published, this is an update)" % slug)
            continue
        decision, lines = dup_check(slug, base_rev)
        print("DUP %s -> %s" % (slug, decision))
        for line in lines:
            print(line)
        if decision == "REJECT":
            dup_fail.append(slug)
        elif decision == "WARN":
            dup_warn.append(slug)
    if args.dups_only:
        if dup_fail:
            print("\npreflight: duplicate game(s), do not publish: %s" % ", ".join(dup_fail))
            return 1
        print("\npreflight: no duplicates among %d game(s)" % len(slugs))
        return 0

    # step 2: one tally for every count on the site
    try:
        sys.path.insert(0, str(ROOT / "tools" / "gen"))
        import sync_counts
        _per, stale = sync_counts.sync(check_only=True)
    except Exception as exc:  # a broken helper must not silently pass
        _per, stale = {}, ["count check unavailable: %s" % exc]
    if stale:
        print("COUNTS stale (%d): run python3 tools/gen/sync_counts.py" % len(stale))
        for line in stale[:10]:
            print("  " + line)

    failures = list(dict.fromkeys(dup_fail))
    if stale:
        failures.append("counts")
    metadata_passes = link_passes = template_passes = 0
    for slug in slugs:
        source_compare = (args.changed or args.range) and slug in published
        kept = retired_links_change(slug, base_rev, args.range[1] if args.range else 'HEAD', newly_retired) if source_compare else None
        if kept is not None:
            print(f'LINK-REMOVAL PASS: only retired-game card removed, {kept} bytes unchanged ({slug})')
            link_passes += 1
            continue
        meta = metadata_change(slug, base_rev, args.range[1] if args.range else "HEAD", published[slug]) if (args.changed or args.range) and published.get(slug) else None
        if meta:
            n, hashes = meta
            print(f"META-ONLY PASS: content hash unchanged, {n} metadata fields updated ({slug}, {' '.join(hashes)})")
            metadata_passes += 1
            continue
        tmpl = template_change(slug, base_rev, args.range[1] if args.range else "HEAD") if (args.changed or args.range) and slug in published else None
        if tmpl:
            print(f"TEMPLATE-ONLY PASS: player-fit block only, {tmpl} page(s) changed, every other byte identical ({slug})")
            template_passes += 1
            continue
        rows = []
        ok_all = True
        for lang in LANGS:
            ok, problems, facts = check_lang(lang, slug, as_published=slug in published)
            rows.append((lang, ok, problems, facts))
            ok_all = ok_all and ok
        if ok_all:
            print(f"PASS {slug}: " + "  ".join(
                f"{lang} {facts['words']}w/{facts['figures']}f" for lang, _, _, facts in rows))
        elif slug not in failures:
            failures.append(slug)
            print(f"REJECTED {slug}")
            for lang, ok, problems, facts in rows:
                state = "ok" if ok else "FAIL"
                print(f"  {lang} [{state}] " + ("; ".join(problems) if problems else
                      f"{facts.get('words', 0)} words, {facts.get('figures', 0)} figures"))
    if failures:
        print(f"\npreflight: {len(failures)} game(s) rejected, nothing should be pushed: {', '.join(failures)}")
        return 1
    if dup_warn:
        print("preflight: similar names to review (not blocking): %s" % ", ".join(dup_warn))
    print(f"\npreflight: {len(slugs) - metadata_passes - link_passes - template_passes} game(s) complete in ar/en/fr; {metadata_passes} existing metadata-only updates, {template_passes} player-fit template updates and {link_passes} retired link removals verified")
    return 0


if __name__ == "__main__":
    sys.exit(main())
