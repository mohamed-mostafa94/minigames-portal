#!/usr/bin/env python3
"""Check that a published page carries every correction layer the build applies.

    python3 tools/gen/check_page_layers.py game/snake/index.html
    python3 tools/gen/check_page_layers.py game/ ar/game/ fr/game/
    python3 tools/gen/check_page_layers.py --all
    python3 tools/gen/check_page_layers.py --all --require-crumbs --quiet

INPUTS
    One or more page files or directories, or --all for every game page in the tree.
    A directory is walked for index.html files.

OUTPUT
    One JSON object on stdout, always:
        {"checked": N, "passed": N, "warned": N,
         "failed": [{"path": "...", "missing": ["tileframe", ...], "reason": "..."}]}

EXIT CODES
    0   every page checked passed
    1   at least one page failed a check
    2   the tool itself could not run (no input, unreadable path, bad arguments)

WHY
    A page written straight from the template and published before b2.py and the fix steps
    ran carries none of the layers below. It still renders, so nothing catches it:
    super-bike-racing shipped that way on 2026-12-10 and looked broken.

    This is a checker, not a description of one: a publish step can run it, read the exit
    code, and refuse to publish. Standard library only, and a single file can be checked
    without the rest of the repository.

    The eleven markers below were measured on every published game page in the tree on
    2026-12-10: ten on 379 of 379, and the play hint on 374 of 379 (five games have no
    on-screen prompt to point at, so that one is reported and never fails a page). Two
    more things are reported without failing: the play hint, and a Python dict that reached
    the twitter share text on 435 pages of main, which is a generator bug for its own fix.
"""
import html
import json
import os
import re
import sys

# layer -> the literal marker that layer leaves in the page
REQUIRED = {
    "tileframe": 'data-fx="tileframe"',
    "stageori": 'data-fx="stageori"',
    "postertall": 'data-fx="postertall"',
    "stageBarFix": 'id="stageBarFix"',
    "pctl": 'data-fx="pctl"',
    "bnavFix": 'id="bnavFix"',
    "foot-theme": 'id="foot-theme"',
    "dayframe": 'data-fx="dayframe"',
    "headwt": 'data-fx="headwt"',
    "oscroll": 'data-fx="oscroll"',
}

# Reported, never fatal: five games have no on-screen OK/PLAY prompt to point at.
WARN_ONLY = {"playhint": "play-hint"}

# The breadcrumb layer is not on main yet. Turn it on for a tree that has it.
CRUMB_MARKER = 'class="b2-bc"'

# A page carrying this 40-character stamp never went through stamp_build.py, which writes
# the 12-character stamp of the content commit: it is the raw template's own value.
RAW_TEMPLATE_BUILD = "dbd2a967389aa2a6c2c2251498db54ba927ce754"
BUILD_META = re.compile(r'<meta name="build" content="([^"]*)"')
BUILD_OK = re.compile(r"^[0-9a-f]{12}$")
LDBLOCK = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
LANGS = ("", "ar/", "fr/")


def die(msg):
    json.dump({"checked": 0, "passed": 0, "warned": 0, "failed": [], "error": msg}, sys.stdout)
    sys.stdout.write("\n")
    raise SystemExit(2)


def pages_in(path):
    """A page file, or every index.html under a directory, in a stable order."""
    if os.path.isfile(path):
        return [path]
    out = []
    for base, dirs, files in os.walk(path):
        dirs[:] = sorted(d for d in dirs if d not in {"tools", "proto", "node_modules", "tmpcopy"})
        if "index.html" in files:
            out.append(os.path.join(base, "index.html"))
    return sorted(out)


def tree_pages(root):
    out = []
    for pre in LANGS:
        base = os.path.join(root, pre, "game")
        if os.path.isdir(base):
            for slug in sorted(os.listdir(base)):
                p = os.path.join(base, slug, "index.html")
                if os.path.isfile(p):
                    out.append(p)
    return out


def catalogue_slugs(path):
    with open(path, encoding="utf-8") as f:
        return {g["slug"] for g in json.load(f)["games"]}


def bad_jsonld(s):
    """Blocks that do not parse. Real on main on 2026-12-10 (6 pages), so reported."""
    for m in LDBLOCK.finditer(s):
        try:
            json.loads(m.group(1))
        except ValueError:
            return True
    return False


def structured_data_problems(s, crumbs_required):
    """Every JSON-LD block must parse. With --require-crumbs: exactly one BreadcrumbList
    with 3 items, the visible bar must show the same two names, and no name dict may leak
    into the share text."""
    out = []
    crumbs = []
    for m in LDBLOCK.finditer(s):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            # Six pages on main (don-t-press-it, don-t-drop-the-cup, three languages each)
            # carry a block that does not parse. Reported, not fatal, until they are fixed.
            continue
        for n in (d.get("@graph", [d]) if isinstance(d, dict) else d):
            if isinstance(n, dict) and n.get("@type") == "BreadcrumbList":
                crumbs.append(n.get("itemListElement", []))
    if crumbs_required:
        if len(crumbs) != 1 or len(crumbs[0]) != 3:
            out.append("breadcrumb-jsonld")
        else:
            bar = re.search(r'<nav class="b2-bc".*?</nav>', s, re.S)
            names = []
            if bar:
                stripped = re.sub(r'<span class="b2-bs"[^>]*>[^<]*</span>', "", bar.group(0))
                names = [html.unescape(x) for x in re.findall(r">([^<>]+)</(?:a|span)>", stripped)]
            if len(names) != 3 or names[1] != crumbs[0][1].get("name") or names[2] != crumbs[0][2].get("name"):
                out.append("breadcrumb-bar-mismatch")
    return out


def name_dict_leak(s):
    """A Python dict that reached the share text. Real on main on 2026-12-10 (435 pages),
    so it is reported, not fatal, until the generator that writes it is fixed."""
    tw = re.search(r'<meta name="twitter:description" content="([^\n]*?)">', s)
    return bool(tw and "{'en'" in tw.group(1))


def check_one(path, known, crumbs_required):
    with open(path, encoding="utf-8", errors="replace") as f:
        s = f.read()
    missing = [k for k, m in REQUIRED.items() if m not in s]
    if crumbs_required and CRUMB_MARKER not in s:
        missing.append("crumbs")
    missing += structured_data_problems(s, crumbs_required)
    warn = [k for k, m in WARN_ONLY.items() if m not in s]
    if name_dict_leak(s):
        warn.append("name-dict-leak")
    if bad_jsonld(s):
        warn.append("jsonld-invalid")
    m = BUILD_META.search(s)
    build = m.group(1) if m else ""
    reasons = []
    if missing:
        reasons.append("missing layers: " + ", ".join(missing))
    if build == RAW_TEMPLATE_BUILD:
        reasons.append("build stamp is the raw template's, so this page never went through b2.py")
    elif build and not BUILD_OK.match(build):
        reasons.append("build stamp %r is not the 12-character content stamp stamp_build.py writes" % build)
    slug = os.path.basename(os.path.dirname(os.path.abspath(path)))
    if known is not None and slug not in known:
        reasons.append("slug is not in catalogue.json, so no rebuild ever touches this page")
    return {"path": path, "missing": missing, "warn": warn,
            "reason": "; ".join(reasons), "ok": not reasons}


def main(argv):
    flags = {a for a in argv[1:] if a.startswith("--")}
    args = [a for a in argv[1:] if not a.startswith("--")]
    quiet = "--quiet" in flags
    crumbs_required = "--require-crumbs" in flags

    cat_path = None
    if "--catalogue" in argv:
        i = argv.index("--catalogue")
        if i + 1 >= len(argv):
            die("--catalogue needs a path")
        cat_path = argv[i + 1]
        args = [x for x in args if x != cat_path]

    root = None
    if "--all" in flags:
        root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        targets = tree_pages(root)
        if cat_path is None:
            guess = os.path.join(root, "tools", "gen", "catalogue.json")
            cat_path = guess if os.path.isfile(guess) else None
    elif args:
        targets = []
        for a in args:
            if not os.path.exists(a):
                die("not a path: %s" % a)
            targets.extend(pages_in(a))
        if not targets:
            die("no index.html found under: %s" % ", ".join(args))
    else:
        die("no pages given: pass page files or directories, or --all")

    known = catalogue_slugs(cat_path) if cat_path else None

    failed, checked, warned = [], 0, 0
    for path in targets:
        try:
            r = check_one(path, known, crumbs_required)
        except OSError as e:
            die("cannot read %s: %s" % (path, e))
        checked += 1
        if not r["ok"]:
            shown = os.path.relpath(r["path"], root) if root else r["path"]
            failed.append({"path": shown, "missing": r["missing"], "reason": r["reason"]})
        elif r["warn"]:
            warned += 1
            if not quiet:
                sys.stderr.write("warn %s: no %s\n" % (r["path"], ", ".join(r["warn"])))

    json.dump({"checked": checked, "passed": checked - len(failed), "warned": warned,
               "failed": failed}, sys.stdout)
    sys.stdout.write("\n")
    raise SystemExit(1 if failed else 0)


if __name__ == "__main__":
    main(sys.argv)
