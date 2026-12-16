#!/usr/bin/env python3
"""A debt entry is a promise that a page is thin. Nothing checks the promise again.

On 14 Dec 2026 the word-debt list held 116 slugs; 44 of them had long since
reached 550 words and a figure in all three languages, and nobody had noticed,
because a debt entry is written once and then read as if it were still true.

This measures every slug in word_debt.json and missing_lang_debt.json against the
same numbers the gate uses, and removes the entry when the page has earned it, so
the list stays a computed state instead of a memory.

    python3 tools/gen/debt_check.py            # remove what has been earned, print it
    python3 tools/gen/debt_check.py --check    # print only, exit 1 if any entry is stale

Run from the repository root. Idempotent: a list with nothing stale is left alone.
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import preflight  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")
FILES = ("word_debt.json", "missing_lang_debt.json")
HOLD = pathlib.Path(__file__).resolve().parent / "noindex_hold.json"


def state(slug):
    """(words, figures) per language, measured as a published page."""
    out = {}
    for lang in LANGS:
        try:
            ok, problems, facts = preflight.check_lang(lang, slug, as_published=True)
        except Exception:
            return None
        out[lang] = (facts.get("words", 0), facts.get("figures", 0))
    return out


def earned(slug):
    d = state(slug)
    if d is None:
        return False
    return all(d[l][0] >= preflight.MIN_WORDS and d[l][1] >= preflight.MIN_FIGURES
               for l in LANGS)


def main():
    check = "--check" in sys.argv
    stale = []
    for name in FILES:
        p = pathlib.Path(__file__).resolve().parent / name
        data = json.loads(p.read_text(encoding="utf-8"))
        pages = data.get("pages") or {}
        hits = [s for s in sorted(pages) if earned(s)]
        if not hits:
            continue
        stale.extend((name, s) for s in hits)
        if not check:
            for s in hits:
                pages.pop(s, None)
            p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    # A content hold says "hidden because the page is short or missing a language".
    # Once that stops being true the hold has no reason left, and a hold nobody revisits
    # is how five finished pages sat hidden after their text was written. Holds that record
    # a decision (the game does not start, ads, desktop only) live under "held" and are
    # never touched here.
    if HOLD.exists():
        data = json.loads(HOLD.read_text(encoding="utf-8"))
        content = data.get("content_holds") or {}
        released = [s for s in sorted(content) if earned(s)]
        if released:
            stale.extend(("content_holds", s) for s in released)
            if not check:
                for s in released:
                    content.pop(s, None)
                data["content_holds"] = content
                HOLD.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n",
                                encoding="utf-8")

    # A decision hold is not supposed to expire, but some of them were written with a
    # condition in the reason ("held until en, fr and the figures exist"). That condition
    # can come true, and a hold that reads as a decision then sits there for ever because
    # nothing measures it. This does not release them - a decision stays a decision - it
    # prints them so the condition is read by someone.
    if HOLD.exists():
        data = json.loads(HOLD.read_text(encoding="utf-8"))
        markers = ("until", "pending", "waiting", "once ", "as soon as", "لحد", "حتى", "بانتظار")
        for slug, entry in sorted((data.get("held") or {}).items()):
            # every entry is {date, reason, evidence, recheck} since 16 Dec 2026
            reason = entry.get("reason", "") if isinstance(entry, dict) else str(entry)
            low = reason.lower()
            if any(m in low for m in markers):
                print("debt CONDITIONAL: %s is held as a decision but its reason names a "
                      "condition - read it, and if the condition is met it belongs in "
                      "content_holds: %s" % (slug, reason[:160]))

    if stale:
        verb = "stale" if check else "removed"
        for name, s in stale:
            print("debt %s: %s (%s)" % (verb, s, name))
        print("debt_check: %d entry(s) %s" % (len(stale), verb))
    else:
        print("debt_check: every debt entry still describes a thin page")
    return 1 if (check and stale) else 0


if __name__ == "__main__":
    sys.exit(main())
