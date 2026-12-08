#!/usr/bin/env python3
"""Read a GamePix game's own code and report whether it carries music.

The halal rule is no music, and GamePix records carry no audio field, so the only
answer that scales is the game's build itself: the player API gives gameId and
version, the build lives at

    https://games.builds.gamepix.com/<gameId>/<version>/index.html

and its scripts name their own audio. A game with a soundtrack plays it through
something called bgMusic, playMusic, setMusicVolume or a music slider, and it
fetches an .mp3/.ogg/.m4a to do it. A game with effects only has short sfx names
and no music tokens.

    python3 tools/gen/musiccheck.py slug [slug ...]
    python3 tools/gen/musiccheck.py --file slugs.txt --tsv out.tsv

Verdicts:
    MUSIC    music tokens or an audio track file: do not add
    SFX      sound effects, no music: add
    SILENT   no audio at all: add
    UNKNOWN  the build is not plain JavaScript (Unity, Godot, WASM) or it did not
             load: a human has to play it
"""
import argparse
import pathlib
import json
import re
import sys
import urllib.request

API = "https://api.gamepix.com/v3/games/ns/%s/player"
BUILD = "https://games.builds.gamepix.com/%s/%s/index.html"
HEAD = {"User-Agent": "Mozilla/5.0", "Origin": "https://play.gamepix.com",
        "Referer": "https://play.gamepix.com/"}

MUSIC = re.compile(r"bgMusic|playMusic|stopMusic|setMusicVolume|musicVolume|music-slider|"
                   r"savedMusicVol|musicEnabled|musicOn|toggleMusic|\bmusic\b", re.I)
TRACK = re.compile(r"[A-Za-z0-9_/.\-]+\.(?:mp3|ogg|m4a|aac|opus)\b", re.I)
SFX = re.compile(r"\bsfx\b|soundEffect|playSound|audioSprite|\bclick\.(?:mp3|ogg|wav)\b", re.I)


def get(url, limit=8_000_000):
    req = urllib.request.Request(url, headers=HEAD)
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read(limit)


def check(slug):
    row = dict(slug=slug, title="", status="", gameId="", version="", verdict="", evidence="")
    try:
        meta = json.loads(get(API % slug, 200_000))
    except Exception as e:
        row["verdict"] = "UNKNOWN"
        row["evidence"] = "player api failed: %s" % e
        return row
    row.update(title=meta.get("title", ""), status=meta.get("status", ""),
               gameId=meta.get("gameId", ""), version=meta.get("version", ""))
    if not row["gameId"]:
        row["verdict"] = "UNKNOWN"
        row["evidence"] = "no gameId/version in the record"
        return row
    base = BUILD % (row["gameId"], row["version"] or "undefined")
    try:
        html = get(base).decode("utf-8", "replace")
    except Exception as e:
        row["verdict"] = "UNKNOWN"
        row["evidence"] = "build index.html failed: %s" % e
        return row
    srcs = re.findall(r'src="([^"]+\.js[^"]*)"', html) + re.findall(r'href="([^"]+\.js[^"]*)"', html)
    if not srcs:
        row["verdict"] = "UNKNOWN"
        row["evidence"] = "no script tags in the build (engine build?)"
        return row
    root = base.rsplit("/", 1)[0] + "/"
    text = html
    for s in srcs[:6]:
        u = s if s.startswith("http") else root + s.lstrip("./")
        try:
            text += get(u, 30_000_000).decode("utf-8", "replace")
        except Exception:
            pass
    tracks = sorted(set(m.group(0) for m in TRACK.finditer(text)))
    music = sorted(set(m.group(0).lower() for m in MUSIC.finditer(text)))
    sfx = sorted(set(m.group(0).lower() for m in SFX.finditer(text)))
    ev = []
    if music:
        ev.append("music tokens: " + ", ".join(music[:8]))
    if tracks:
        ev.append("tracks: " + ", ".join(tracks[:6]))
    if sfx:
        ev.append("sfx: " + ", ".join(sfx[:4]))
    row["evidence"] = " | ".join(ev) if ev else "no audio strings"
    row["verdict"] = "MUSIC" if (music or tracks) else ("SFX" if sfx else "SILENT")
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--file")
    ap.add_argument("--tsv")
    a = ap.parse_args()
    slugs = list(a.slugs)
    if a.file:
        slugs += [l.strip() for l in open(a.file) if l.strip() and not l.startswith("#")]
    if not slugs:
        raise SystemExit("no slugs")
    done = {}
    if a.tsv and pathlib.Path(a.tsv).exists():
        for line in pathlib.Path(a.tsv).read_text(encoding="utf-8").splitlines():
            f = line.split("\t")
            if len(f) >= 3:
                done[f[0]] = line
        print("resuming: %d already done" % len(done), file=sys.stderr)
    slugs = [s for s in slugs if s not in done]
    rows = []
    import concurrent.futures as cf
    with cf.ThreadPoolExecutor(max_workers=4) as ex:
        futs = {ex.submit(check, s): s for s in slugs}
        for fu in cf.as_completed(futs):
            try:
                r = fu.result()
            except Exception as e:
                r = {"slug": futs[fu], "title": "", "verdict": "ERROR", "evidence": str(e)[:120]}
            rows.append(r)
            if a.tsv:
                with open(a.tsv, "a", encoding="utf-8") as f:
                    f.write("%s\t%s\t%s\t%s\n" % (r["slug"], r["title"], r["verdict"], r["evidence"]))
                    f.flush()
                print("  + %s %s" % (r["slug"], r["verdict"]), file=sys.stderr, flush=True)

    out = ["%s\t%s\t%s\t%s" % (r["slug"], r["title"], r["verdict"], r["evidence"]) for r in rows]
    print("\n".join(out))

    counts = {}
    for r in rows:
        counts[r["verdict"]] = counts.get(r["verdict"], 0) + 1
    print("\n%d checked: %s" % (len(rows), ", ".join("%s %d" % kv for kv in sorted(counts.items()))),
          file=sys.stderr)


if __name__ == "__main__":
    main()
