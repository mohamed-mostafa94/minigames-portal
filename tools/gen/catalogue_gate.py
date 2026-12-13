#!/usr/bin/env python3
"""Catalogue entry rules: a game only enters the catalogue with content in all three
languages, and the counts stored in catalogue.json must equal the list itself.

The gate blocks new entries. The legacy backlog (games listed before this rule) is
reported by --audit and never blocks a push, because deleting or rebuilding 70+ pages
is a decision, not a build step.

    python3 tools/gen/catalogue_gate.py --audit      # report the backlog
    python3 tools/gen/catalogue_gate.py <slug>...    # check specific games
"""
import json
import subprocess
import sys
from pathlib import Path

GEN = Path(__file__).resolve().parent
ROOT = GEN.parents[1]
sys.path.insert(0, str(GEN))
def check_lang(lang, slug):
    """Late import: preflight imports this module, so the reverse import must be deferred."""
    from preflight import check_lang as _check_lang
    return _check_lang(lang, slug)

CATALOGUE = GEN / "catalogue.json"


def catalogue():
    return json.loads(CATALOGUE.read_text(encoding="utf-8"))


def computed_counts():
    per = {}
    for game in catalogue()["games"]:
        for cat in (game.get("listed_in") or [game.get("cat")]):
            if cat:
                per[cat] = per.get(cat, 0) + 1
    per["all"] = len(catalogue()["games"])
    return per


def counts_errors():
    stored = catalogue().get("counts") or {}
    real = computed_counts()
    return [f"catalogue counts stale: {key} stored {stored.get(key)} but list has {value}"
            for key, value in sorted(real.items()) if stored.get(key) != value]


def content_errors(slugs):
    errors = []
    for slug in slugs:
        for lang in ("ar", "en", "fr"):
            ok, problems, _facts = check_lang(lang, slug)
            if not ok:
                errors.append(f"{slug} [{lang}]: " + "; ".join(problems))
    return errors


def additions(base="origin/main", head="HEAD"):
    """Slugs whose catalogue record is new in this range."""
    def read(rev):
        out = subprocess.run(["git", "show", f"{rev}:tools/gen/catalogue.json"], cwd=ROOT,
                             text=True, capture_output=True)
        if out.returncode:
            return set()
        return {g["slug"] for g in json.loads(out.stdout)["games"]}

    return sorted(read(head) - read(base))


def audit():
    per = computed_counts()
    empty, thin = [], []
    for game in catalogue()["games"]:
        words = {}
        for lang in ("ar", "en", "fr"):
            ok, problems, facts = check_lang(lang, game["slug"])
            words[lang] = facts.get("words")
            if not facts:
                words[lang] = 0
        if any((words.get(lang) or 0) == 0 for lang in ("ar", "en", "fr")):
            empty.append((game["slug"], words))
        elif any((words.get(lang) or 0) < 700 for lang in ("ar", "en", "fr")):
            thin.append((game["slug"], words))
    print(f"catalogue: {per['all']} games, {len(empty)} with an empty language, {len(thin)} thin")
    for slug, words in empty:
        print(f"  EMPTY {slug} {words}")
    for slug, words in thin[:20]:
        print(f"  THIN  {slug} {words}")
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args or args[0] == "--audit":
        raise SystemExit(audit())
    errors = counts_errors() + content_errors(args)
    for error in errors:
        print(error)
    print("catalogue gate: " + ("REJECTED" if errors else "OK"))
    raise SystemExit(bool(errors))
