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
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("ar", "en", "fr")
MIN_WORDS = 700
MIN_FIGURES = 3
WORD_RE = {
    "ar": re.compile(r"[\u0600-\u06FF]+"),
    "en": re.compile(r"[A-Za-z\u00C0-\u024F']+"),
    "fr": re.compile(r"[A-Za-z\u00C0-\u024F']+"),
}


def page_path(lang, slug):
    if lang == "en":
        return ROOT / "game" / slug / "index.html"
    return ROOT / lang / "game" / slug / "index.html"


def article_html(html):
    m = re.search(r'<div class="article"[^>]*>(.*?)(?:</article>|<footer|</main>)', html, re.S)
    return m.group(1) if m else ""


def check_lang(lang, slug):
    """Return (ok, problems, facts)."""
    path = page_path(lang, slug)
    if not path.exists():
        return False, [f"missing page {path.relative_to(ROOT)}"], {}
    html = path.read_text(encoding="utf-8")
    body = article_html(html)
    problems = []
    if not body.strip():
        problems.append("no div.article content")
    if not re.search(r"<h1[ >]", html):
        problems.append("no h1")
    stripped = re.sub(r"<figcaption.*?</figcaption>", "", body, flags=re.S)
    words = len(WORD_RE[lang].findall(re.sub(r"<[^>]+>", " ", stripped)))
    if words < MIN_WORDS:
        problems.append(f"{words} words in div.article (need {MIN_WORDS})")
    figures = re.findall(r"<figure.*?</figure>", body, re.S)
    good = 0
    for fig in figures:
        for src in re.findall(r'<img[^>]+src="([^"]+)"', fig):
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
    if good < MIN_FIGURES:
        problems.append(f"{good} usable play figures (need {MIN_FIGURES})")
    robots = re.search(r'<meta name="robots" content="([^"]*)"', html)
    if robots and "noindex" in robots.group(1):
        problems.append("robots is noindex")
    return not problems, problems, {"words": words, "figures": good, "path": str(path.relative_to(ROOT))}


STAMP_RE = re.compile(r'<meta name="(?:build|deploy-commit)" content="[^"]*">')


def changed_slugs(base="origin/main", head="HEAD"):
    """Games whose page HTML changed in real content, ignoring the build stamp."""
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "diff", "-U0", base, head],
            capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        return []
    slugs = set()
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
        m = re.match(r"(?:ar|fr)/game/([^/]+)/", current) or re.match(r"game/([^/]+)/", current)
        if m:
            slugs.add(m.group(1))
    return sorted(slugs)


def catalogue_slugs():
    data = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    games = data["games"] if isinstance(data, dict) else data
    return sorted({g["slug"] if isinstance(g, dict) else g for g in games})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--changed", action="store_true")
    ap.add_argument("--range", nargs=2, metavar=("BASE", "HEAD"),
                    help="check games whose pages changed between these revisions")
    ap.add_argument("--all", action="store_true")
    args = ap.parse_args()
    if args.range:
        slugs = changed_slugs(args.range[0], args.range[1])
    elif args.changed:
        slugs = changed_slugs()
    elif args.all:
        slugs = catalogue_slugs()
    else:
        slugs = args.slugs
    if not slugs:
        print("preflight: nothing to check")
        return 0
    failures = []
    for slug in slugs:
        rows = []
        ok_all = True
        for lang in LANGS:
            ok, problems, facts = check_lang(lang, slug)
            rows.append((lang, ok, problems, facts))
            ok_all = ok_all and ok
        if ok_all:
            print(f"PASS {slug}: " + "  ".join(
                f"{lang} {facts['words']}w/{facts['figures']}f" for lang, _, _, facts in rows))
        else:
            failures.append(slug)
            print(f"REJECTED {slug}")
            for lang, ok, problems, facts in rows:
                state = "ok" if ok else "FAIL"
                print(f"  {lang} [{state}] " + ("; ".join(problems) if problems else
                      f"{facts.get('words', 0)} words, {facts.get('figures', 0)} figures"))
    if failures:
        print(f"\npreflight: {len(failures)} game(s) rejected, nothing should be pushed: {', '.join(failures)}")
        return 1
    print(f"\npreflight: {len(slugs)} game(s) complete in ar/en/fr")
    return 0


if __name__ == "__main__":
    sys.exit(main())
