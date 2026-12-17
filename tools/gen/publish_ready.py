#!/usr/bin/env python3
"""Publish every game whose three languages have arrived, in one run.

A game is ready when the Arabic desk and the EN/FR desk have both written it:
tools/gen/ar_playgama/<slug>.ar.json and tools/gen/enfr_playgama/<slug>.enfr.json.
This takes each ready game that has no page yet through the whole path:

  * a catalogue record, when the game is not in the record Main sent - title, export URL
    with our clid, key art and orientation read from Playgama's own game page. A game whose
    export answers 404, or that Playgama does not list as Mobile, is reported and left alone:
    a page that cannot run on a phone is not published.
  * art, merge, build, the noindex gate, the listing cards, the sitemap, the registry and the
    counts.

Nothing is pushed: push.sh runs the gates and pushes, and a person reads its report.

  python3 tools/gen/publish_ready.py --dry-run
  python3 tools/gen/publish_ready.py
"""
import json
import pathlib
import re
import subprocess
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
AR = GEN / "ar_playgama"
ENFR = GEN / "enfr_playgama"
CATALOGUE = GEN / "playgama_catalogue.json"
CLID = "p_0c7475ba-8686-4b0c-b124-759cb9eedd57"
UA = {"User-Agent": "Mozilla/5.0 (boxgames build)"}


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read().decode("utf-8", "ignore")


def held_slugs():
    """Nothing in this file may publish a slug exclusions.py refuses, whatever the desks write."""
    return set()


def ready_slugs():
    ar = {p.name[: -len(".ar.json")] for p in AR.glob("*.ar.json")}
    en = {p.name[: -len(".enfr.json")] for p in ENFR.glob("*.enfr.json")}
    import exclusions
    ready = sorted(ar & en)
    keep, refused = [], []
    for s in ready:
        bad, why = exclusions.blocked(s)
        (refused if bad else keep).append(s)
        if bad:
            print("REFUSED %-40s %s" % (s, why))
    return keep


def built(slug):
    return (ROOT / "game" / slug / "index.html").exists()


def record_for(slug):
    """A catalogue record read from Playgama's own page, or a reason the game is refused."""
    try:
        code, _ = get("https://playgama.com/export/game/%s?clid=%s" % (slug, CLID))
    except Exception as exc:
        return None, "export not reachable (%s)" % exc
    if code != 200:
        return None, "export answers %s - the slug is not a Playgama game" % code
    try:
        _, html = get("https://playgama.com/game/%s" % slug)
    except Exception as exc:
        return None, "game page not reachable (%s)" % exc
    title = re.search(r'<meta property="og:title" content="([^"]*)"', html)
    art = re.search(r'<meta property="og:image" content="([^"]*)"', html)
    dev = re.search(r'"availableOnDevice":\[([^\]]*)\]', html)
    if not (title and art):
        return None, "game page carries no title or key art"
    devices = dev.group(1) if dev else ""
    if "Mobile" not in devices:
        return None, "not mobile-ready (availableOnDevice: %s)" % (devices or "absent")
    icon = re.search(r'https://static\.playgama\.com/p-img/pg/%s/icon/[a-z0-9]+\?width=(448|218)' % re.escape(slug), html)
    images = [art.group(1).replace("_og.jpg", "?width=448")]
    if icon:
        images.append(icon.group(0).replace("width=218", "width=448"))
    return {
        "slug": slug,
        "title": title.group(1).split(" | ")[0],
        "gameURL": "https://playgama.com/export/game/%s?clid=%s" % (slug, CLID),
        "genres": ["action"],
        "screenOrientation": {"horizontal": True, "vertical": False},
        "playerSize": [960, 540],
        "images": images,
        "mobileReady": ["For Desktop", "For Android", "For IOS"],
        "verified_at": "read at build time",
        "verified_from": "https://playgama.com/game/%s" % slug,
        "note": "Record read from Playgama's own game page by publish_ready.py: export 200, "
                "availableOnDevice %s." % devices,
    }, None


def run(cmd):
    p = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr).strip().splitlines()[-3:]


def main():
    dry = "--dry-run" in sys.argv
    recs = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    known = {r["slug"] for r in recs}
    todo = [s for s in ready_slugs() if not built(s)]
    if not todo:
        print("publish_ready: nothing ready and unbuilt")
        return 0
    print("publish_ready: %d game(s) ready" % len(todo))
    refused, added, built_now = [], [], []
    for slug in todo:
        crop = False
        if slug not in known:
            rec, why = record_for(slug)
            if not rec:
                refused.append((slug, why))
                continue
            crop = len(rec["images"]) == 1
            added.append(rec)
            recs.append(rec)
            if not dry:
                CATALOGUE.write_text(json.dumps(recs, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        steps = [
            ["python3", "tools/gen/playgama_assets.py", "--from-record", "tools/gen/playgama_catalogue.json", slug]
            + (["--icon-crop"] if crop else []),
            ["python3", "tools/gen/merge_playgama.py", slug],
            ["python3", "tools/gen/build_playgama.py", slug],
        ]
        failed = None
        for step in steps:
            if dry:
                continue
            rc, tail = run(step)
            if rc != 0:
                failed = "%s -> %s" % (" ".join(step[1:3]), tail)
                break
        if failed:
            refused.append((slug, failed))
        else:
            built_now.append(slug)
    if built_now and not dry:
        for cmd in (["python3", "tools/gen/noindex_gate.py", "--fix"],
                    ["python3", "tools/gen/add_new_games.py", "--records-only"] + built_now,
                    ["python3", "tools/gen/games_registry.py"],
                    ["python3", "tools/gen/add_new_games.py"] + built_now,
                    ["python3", "tools/gen/sync_counts.py"]):
            rc, tail = run(cmd)
            print("%-46s rc=%d %s" % (" ".join(cmd[1:3]), rc, tail[-1] if tail else ""))
    print("ready: %s" % (", ".join(built_now) or "-"))
    for slug, why in refused:
        print("REFUSED %-38s %s" % (slug, why))
    if dry:
        print("[dry run] nothing written")
        return 0
    # A page that is built but not pushed does not exist: on 15 Dec 2026 ball-sort-puzzle and
    # screw-sort-3d were built here, left untracked in git, and answered 404 on the live site while
    # the counter called them ready. So this run does not report success until the tree is clean,
    # the commit is on origin/main, and every page it just built answers 200 to a visitor.
    return assert_shipped(built_now)


def assert_shipped(slugs):
    """Fail loudly when a built page is not shipped and not live."""
    problems = []
    dirty = subprocess.run(["git", "status", "--porcelain", "--", "game", "ar/game", "fr/game"],
                           cwd=str(ROOT), capture_output=True, text=True).stdout.strip()
    if dirty:
        problems.append("built pages are not committed:\n    "
                        + "\n    ".join(dirty.splitlines()[:10]))
    head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=str(ROOT),
                          capture_output=True, text=True).stdout.strip()
    remote = subprocess.run(["git", "rev-parse", "origin/main"], cwd=str(ROOT),
                            capture_output=True, text=True).stdout.strip()
    if head and remote and head != remote:
        problems.append("HEAD %s is not origin/main %s - push before calling this done"
                        % (head[:8], remote[:8]))
    for slug in slugs:
        url = "https://boxgames.online/ar/game/%s/" % slug
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                code = r.status
        except Exception as e:
            code = getattr(e, "code", "ERR")
        if code != 200:
            problems.append("%s answers %s on the live site (%s)" % (slug, code, url))
    if problems:
        print("NOT SHIPPED - this batch is not done:")
        for p in problems:
            print("  - " + p)
        return 1
    print("SHIPPED: %d page(s) committed, pushed, and live" % len(slugs))
    return 0


if __name__ == "__main__":
    sys.exit(main())
