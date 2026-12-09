#!/usr/bin/env python3
"""Collect the publisher's own facts for a game and lay out an empty copy file to fill.

    python3 tools/gen/draft_copy.py <slug> [--frame /downloads/x.png]

Writes tmpcopy/<slug>/facts.json (publisher text split into sentences, tags, orientation)
and tmpcopy/<slug>/skeleton.txt with the sections the page needs. It never writes final
copy: the words are the writer's job, this only stops the facts being guessed at.
"""
import argparse
import html
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
API = "https://api.gamepix.com/v3/games/ns/%s"


def fetch(slug):
    out = subprocess.run(["curl", "-sS", "--max-time", "20", API % slug],
                         capture_output=True, text=True)
    if out.returncode != 0:
        raise SystemExit("curl failed for %s: %s" % (slug, out.stderr.strip()))
    try:
        return json.loads(out.stdout)
    except ValueError:
        raise SystemExit("%s: API did not return JSON: %s" % (slug, out.stdout[:200]))


def text_of(field):
    if not field:
        return ""
    s = re.sub(r"<(br|/p|/li|/div)[^>]*>", " ", str(field), flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def sentences(s):
    return [x.strip() for x in re.split(r"(?<=[.!?])\s+", s) if len(x.strip()) > 2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--frame", default="")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    rec = fetch(args.slug)
    data = rec.get("data") or rec
    if not data:
        raise SystemExit("%s: API returned no game record (%r)" % (args.slug, list(rec)[:6]))

    desc = text_of(data.get("description") or data.get("desc"))
    tags = [t.get("name") if isinstance(t, dict) else str(t) for t in (data.get("tags") or [])]
    facts = {
        "slug": args.slug,
        "gameId": data.get("id") or data.get("gameId"),
        "title": text_of(data.get("title")),
        "description": desc,
        "description_sentences": sentences(desc),
        "tags": [t for t in tags if t],
        "orientation": data.get("orientation") or data.get("mobile") or "",
        "category": (data.get("category") or {}).get("name") if isinstance(data.get("category"), dict) else data.get("category"),
        "controls": text_of(data.get("instructions") or data.get("controls")),
        "frame": args.frame,
    }
    d = ROOT / "tmpcopy" / args.slug
    d.mkdir(parents=True, exist_ok=True)
    if (d / "facts.json").exists() and not args.force:
        raise SystemExit("%s: facts.json already there, pass --force" % args.slug)
    (d / "facts.json").write_text(json.dumps(facts, ensure_ascii=False, indent=1) + "\n")

    sk = ["==TITLE", "%s - <what kind of game it is, from the tags>" % facts["title"], "==DESC",
          "<one or two sentences: what you do. Publisher sentences are in facts.json>", "==LEDE",
          "<same as DESC unless the article needs a different opening>", "==ALT",
          "<what the poster actually shows>", "==ARTICLE"]
    if facts["description_sentences"]:
        sk.append("<h2 class=\"sec\">What it is</h2>\n<p><from the publisher's description: %s></p>"
                  % facts["description_sentences"][0][:90])
    else:
        sk.append("<h2 class=\"sec\">What it is</h2>\n<p>DROP: the publisher's record has no description</p>")
    sk += ['<h2 class="sec">How it plays</h2>', '<p><from the frame and the description></p>',
           '<h2 class="sec">How it looks</h2>', '<p><from the frame only></p>']
    if facts["controls"]:
        sk += ['<h2 class="sec">Controls</h2>', "<p>%s</p>" % facts["controls"]]
    sk += ['<h2 class="sec">Good to know</h2>', '<p><free, no install, and only what the record supports></p>',
           "==FAQ", "<details><summary>...</summary><p>...</p></details>"]
    (d / "skeleton.txt").write_text("\n".join(sk) + "\n")
    print(json.dumps({k: facts[k] for k in ("slug", "title", "gameId", "tags", "orientation", "category")},
                     ensure_ascii=False))
    print("sentences:", len(facts["description_sentences"]), "| controls:", bool(facts["controls"]))
    print("wrote", d / "facts.json", "and skeleton.txt")


if __name__ == "__main__":
    main()
