#!/usr/bin/env python3
"""Refuse a push whose _redirects carries more rules than Pages will apply.

Cloudflare Pages applies the first RULE_CAP rules of _redirects and silently ignores the rest:
no build error, no warning, the rule simply is not there. Measured on boxgames.online,
20 Dec 2026 21:14 EET, on one deploy: /privacy-policy (rule 99) and /terms-of-service
(rule 100) answered 301, /terms-of-use (rule 101) answered 404. A wildcard block appended
at the end of the file had been dead the moment it was written and nothing said so - a
15-rule block only ever applied its first two rules.

Pages documents a second cap on top of the first, and both are checked here:
  RULE_CAP    100  rules of any kind, in file order (measured above)
  DYNAMIC_CAP 100  rules carrying * or : (the documented static/dynamic split)

Two rules claiming the same source are also an error: Pages matches the first and the
second never fires, which is how a rule looks present in the file and absent on the site.

Usage:
  python3 tools/gen/check_redirects.py            # the repo's _redirects
  python3 tools/gen/check_redirects.py --check    # same, for the gates that pass --check
  python3 tools/gen/check_redirects.py --file /tmp/x

Exit 0 when every rule will apply, 1 with the dropped or shadowed rules named when not.
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RULE_CAP = 100
DYNAMIC_CAP = 100
# Below this many free slots the run says so: the next desk adding a redirect needs to know
# there is no room before it writes one, not after the deploy that drops it.
HEADROOM_WARN = 5
STATUS = re.compile(r"^[1-5][0-9][0-9]$")


def rules_of(path):
    """(line number, source, destination, status) for every rule, comments skipped."""
    out = []
    for n, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        out.append((n, parts))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="check only (the default behaviour)")
    ap.add_argument("--file", default=str(ROOT / "_redirects"))
    args = ap.parse_args()

    path = pathlib.Path(args.file)
    if not path.exists():
        print("REDIRECTS: no file at %s" % path)
        return 1

    parsed = rules_of(path)
    errors = []
    seen = {}
    dynamic = 0

    for n, parts in parsed:
        if len(parts) not in (2, 3):
            errors.append("line %d: %d fields, expected 'source destination [status]': %s"
                          % (n, len(parts), " ".join(parts)))
            continue
        src, dst = parts[0], parts[1]
        status = parts[2] if len(parts) == 3 else "302"
        if not STATUS.match(status):
            errors.append("line %d: '%s' is not an HTTP status" % (n, status))
        if not (dst.startswith("/") or dst.startswith("http")):
            errors.append("line %d: destination '%s' is not a path or URL" % (n, dst))
        if "*" in src or ":" in src or "*" in dst or ":" in dst:
            dynamic += 1
        if src in seen:
            errors.append("line %d: source '%s' already claimed on line %d, this rule never fires"
                          % (n, src, seen[src]))
        else:
            seen[src] = n

    total = len(parsed)
    if total > RULE_CAP:
        dropped = [p for p in parsed[RULE_CAP:]]
        errors.append("%d rules, Pages applies only the first %d - these %d are dead:"
                      % (total, RULE_CAP, len(dropped)))
        for n, parts in dropped:
            errors.append("  line %d: %s" % (n, " ".join(parts)))
    if dynamic > DYNAMIC_CAP:
        errors.append("%d rules carry * or :, the Pages limit is %d" % (dynamic, DYNAMIC_CAP))

    headroom = RULE_CAP - total
    room = ("%d slot%s free" % (headroom, "" if headroom == 1 else "s") if headroom >= 0
            else "over the cap by %d" % -headroom)
    print("redirects: %d/%d rules (%d wildcard, %d static), %s"
          % (total, RULE_CAP, dynamic, total - dynamic, room))

    if errors:
        for e in errors:
            print("REDIRECTS: " + e)
        return 1
    if headroom <= HEADROOM_WARN:
        print("REDIRECTS: %d slot(s) left - a new rule needs one freed first, or it will be dropped"
              % headroom)
    return 0


if __name__ == "__main__":
    sys.exit(main())
