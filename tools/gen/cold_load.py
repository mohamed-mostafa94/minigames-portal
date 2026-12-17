"""Record a game's cold-load result in the registry (Main, 17 Dec 2026).

A page that failed its cold load twice in a row publishes noindex until someone retests it:
block_from_page._earned_index reads this field and vetoes index on result == "fail".
A row with no cold_load is never judged, so rows written before this rule are untouched.

    python3 tools/gen/cold_load.py --fail <slug> [--by <name>]
    python3 tools/gen/cold_load.py --pass <slug> [--by <name>]
    python3 tools/gen/cold_load.py --clear <slug>
    python3 tools/gen/cold_load.py --show <slug>

attempts is always written: the share of games that fail only their first load is the noise
figure a one-attempt gate would hide.
"""
import json, sys, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
REG = ROOT / "registry.json"


def find(reg, slug):
    for r in reg.get("games", []):
        if r.get("slug") == slug:
            return r
    return None


def main():
    a = sys.argv[1:]
    if len(a) < 2:
        print(__doc__)
        return 2
    mode = a[0].lstrip("-")
    if mode not in ("fail", "pass", "clear", "show"):
        print(__doc__)
        return 2
    slug = a[1]
    by = a[a.index("--by") + 1] if "--by" in a else None
    reg = json.loads(REG.read_text(encoding="utf-8"))
    r = find(reg, slug)
    if r is None:
        print("no registry row for %s" % slug)
        return 1
    if mode == "show":
        print(json.dumps(r.get("cold_load"), ensure_ascii=False))
        return 0
    if mode == "clear":
        r.pop("cold_load", None)
        print("%s: cold_load removed (no veto)" % slug)
    else:
        prev = r.get("cold_load") or {}
        attempts = int(prev.get("attempts") or 0) + (2 if mode == "fail" else 1)
        r["cold_load"] = {"result": "fail" if mode == "fail" else "pass", "attempts": attempts,
                          "at": datetime.datetime.now().astimezone().replace(microsecond=0).isoformat(),
                          "by": by or "cold_load.py"}
        print("%s: cold_load=%s attempts=%d" % (slug, r["cold_load"]["result"], attempts))
    REG.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
