#!/usr/bin/env python3
"""Remove one retired game from every public artefact, in one deterministic pass.

The retirement itself is declared in tools/gen/retired_games.json (slug, reason, date,
optional redirect). This script only applies that record: pages, listing cards, catalogue,
pack rows, tiles, search data, the sitemap and the orientation map. Running it twice is a
no-op, so a rebase that brings a page back is repaired by running it again.

    python3 tools/gen/retire_apply.py <slug>
    python3 tools/gen/retire_apply.py --all
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from retire_games import records, unlink_game  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "tools/gen"
JSON_DROP = ("tiles.json", "card_icon_map.json")
TSV_DROP = ("icon-sources.tsv", "provider-ids.tsv")


def archive_sources(slug):
    """Copy every source block of this game somewhere safe before anything deletes it.

    Main, 15 Dec 2026: two games were retired by mistake and their source blocks were gone
    (commit 15cc26a1). A retirement that cannot be undone is a retirement nobody can check.
    """
    dest = ROOT / "tools" / "gen" / "retired_sources" / slug
    copied = []
    for src in (GEN / "ar_playgama", GEN / "enfr_playgama", GEN / "games", GEN / "games" / "_partial"):
        if not src.exists():
            continue
        for f in sorted(src.glob(slug + ".*.json")) + sorted(src.glob(slug + ".json")):
            if f.is_file():
                dest.mkdir(parents=True, exist_ok=True)
                target = dest / f.name
                if not target.exists():
                    target.write_bytes(f.read_bytes())
                copied.append(str(target.relative_to(ROOT)))
    return copied


def pages(slug):
    gone = []
    archive_sources(slug)
    for pref in ("", "ar/", "fr/"):
        d = ROOT / f"{pref}game/{slug}"
        if d.exists():
            shutil.rmtree(d)
            gone.append(str(d.relative_to(ROOT)))
    return gone


def html_links(slug):
    touched = 0
    for p in ROOT.rglob("*.html"):
        if "tmpcopy" in p.parts or "dist" in p.parts:
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        if slug not in s:
            continue
        new = unlink_game(s, slug)
        if new != s:
            p.write_text(new, encoding="utf-8")
            touched += 1
    return touched


def sitemap(slug):
    p = ROOT / "sitemap-games.xml"
    s = p.read_text()
    block = re.compile(r"<url>(?:(?!</url>).)*?/(?:ar/|fr/)?game/%s/(?:(?!</url>).)*?</url>\n?" % re.escape(slug), re.S)
    new, n = block.subn("", s)
    p.write_text(new)
    return n


def catalogue(slug):
    p = GEN / "catalogue.json"
    data = json.loads(p.read_text())
    before = len(data["games"])
    data["games"] = [g for g in data["games"] if g["slug"] != slug]
    if len(data["games"]) != before:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    return before - len(data["games"])


def pack_rows(slug):
    p = GEN / "pack_rows.json"
    s = p.read_text()
    if f'"{slug}":' not in s:
        return 0
    data = json.loads(s)
    data.pop(slug, None)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    return 1


def json_keys(slug):
    n = 0
    for name in JSON_DROP:
        p = GEN / name
        s = p.read_text()
        if slug not in s:
            continue
        kept = [ln for ln in s.splitlines(keepends=True)
                if not re.match(r'\s*"%s(-[^"]*)?"\s*:' % re.escape(slug), ln)]
        p.write_text("".join(kept))
        n += 1
    return n


def allowlist(slug):
    p = GEN / "thin_allowlist.json"
    s = p.read_text()
    if f'"{slug}"' not in s:
        return 0
    p.write_text(re.sub(r'(?m)^\s*"%s",\n' % re.escape(slug), "", s))
    return 1


def search_data(slug):
    n = 0
    for name in ("search-en.json", "search-ar.json", "search-fr.json"):
        p = ROOT / "assets/data" / name
        data = json.loads(p.read_text())
        kept = [r for r in data if (r[0] if isinstance(r, list) else r) != slug]
        if len(kept) != len(data):
            p.write_text(json.dumps(kept, ensure_ascii=False, separators=(",", ":")))
            n += 1
    return n


def plain_lists(slug):
    n = 0
    p = ROOT / "assets/data/orientation.json"
    s = p.read_text()
    if f'"{slug}"' in s:
        p.write_text(re.sub(r'\s*"%s":\s*"[^"]*",' % re.escape(slug), "", s))
        n += 1
    p = ROOT / "assets/data/live-slugs.txt"
    lines = p.read_text().splitlines(keepends=True)
    kept = [ln for ln in lines if ln.strip() != slug]
    if len(kept) != len(lines):
        p.write_text("".join(kept))
        n += 1
    for name in TSV_DROP:
        p = GEN / name
        lines = p.read_text().splitlines(keepends=True)
        kept = [ln for ln in lines if not ln.startswith(slug + "\t")]
        if len(kept) != len(lines):
            p.write_text("".join(kept))
            n += 1
    return n


def apply(slug):
    print(f"retire_apply: {slug}")
    print("  pages removed      :", pages(slug) or "none")
    print("  html files unlinked:", html_links(slug))
    print("  sitemap urls       :", sitemap(slug))
    print("  catalogue records  :", catalogue(slug))
    print("  pack rows          :", pack_rows(slug))
    print("  tile/icon maps     :", json_keys(slug))
    print("  thin allowlist     :", allowlist(slug))
    print("  search datasets    :", search_data(slug))
    print("  orientation/slugs  :", plain_lists(slug))


def main():
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    slugs = sorted(records()) if args[0] == "--all" else args
    for slug in slugs:
        if slug not in records():
            raise SystemExit(f"{slug} has no record in retired_games.json")
        apply(slug)
    subprocess.run([sys.executable, str(GEN / "retire_games.py"), "--sync"], check=True)
    subprocess.run([sys.executable, str(GEN / "sync_counts.py")], check=True)


main()
