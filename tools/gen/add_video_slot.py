#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Give every game page a place for its own video, right under the game, in all three languages.

The place exists only where a video exists. A game with no entry in videos.json comes out of
this script byte-for-byte unchanged: no empty frame, no reserved space, no extra margin. That
is the whole point - the page a game has today is the page it keeps until it has a video.

Where a video does exist the script writes, immediately under the game block and above the
game's name and information table:

    <style id="gvid-css">…</style>
    <section class="gvid" aria-labelledby="gvid-t">
      <div class="gvid-frame"><iframe …></iframe></div>
      <h2 class="gvid-t" id="gvid-t">the video's title</h2>
    </section>

and adds one VideoObject node to the page's JSON-LD graph (name, description, thumbnailUrl,
uploadDate, duration, embedUrl, contentUrl). No video, no VideoObject.

    python3 tools/gen/add_video_slot.py --dry
    python3 tools/gen/add_video_slot.py                 # every page with an entry
    python3 tools/gen/add_video_slot.py --slug golf-orbit --lang ar

Idempotent: an existing block and an existing VideoObject are replaced, not duplicated, so a
second run leaves the tree byte-identical. A bad entry is reported and that page is skipped.
"""
import argparse
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
LANGS = ("en", "ar", "fr")
DIRS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}

STYLE = (
    '<style id="gvid-css">'
    '.gvid{width:min(calc(100% - 48px),760px);margin:12px auto 0}'
    '.gvid-frame{position:relative;aspect-ratio:16/9;width:100%;background:#0B1220;'
    'border:1px solid var(--line);border-radius:14px;overflow:hidden}'
    '.gvid-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}'
    '.gvid-t{margin:8px 2px 0;font-size:15px;line-height:1.45;color:var(--txt);font-weight:700}'
    '</style>'
)
ALLOW = ("accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; "
         "picture-in-picture; web-share")


def load_videos():
    p = HERE / "videos.json"
    if not p.is_file():
        return {}
    data = json.loads(p.read_text(encoding="utf-8"))
    return {k: v for k, v in data.items() if not k.startswith("_")}


def page_description(s):
    m = re.search(r'<meta name="description" content="([^"]*)"', s)
    return html.unescape(m.group(1)) if m else ""


def slot_html(v, lang):
    title = v["title"][lang]
    src = html.escape(v["embed_url"], quote=True)
    t = html.escape(title, quote=True)
    return (
        STYLE
        + '<section class="gvid" aria-labelledby="gvid-t">'
        + '<div class="gvid-frame"><iframe src="%s" title="%s" loading="lazy" '
          'allow="%s" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
          % (src, t, ALLOW)
        + '<h2 class="gvid-t" id="gvid-t" dir="auto">%s</h2>' % html.escape(title)
        + '</section>'
    )


def video_node(v, lang, page_desc):
    node = {
        "@type": "VideoObject",
        "name": v["title"][lang],
        "description": (v.get("description") or {}).get(lang) or page_desc,
        "thumbnailUrl": [v["thumbnail"]],
        "uploadDate": v["upload_date"],
        "duration": v["duration"],
        "embedUrl": v["embed_url"],
    }
    if v.get("content_url"):
        node["contentUrl"] = v["content_url"]
    return node


def strip_existing(s):
    s = re.sub(r'<style id="gvid-css">.*?</style>', "", s, count=1, flags=re.S)
    s = re.sub(r'<section class="gvid".*?</section>', "", s, count=1, flags=re.S)
    return s


def apply_video(s, v, lang):
    """Return (new_text, status). status: added | unchanged | skip:<why>."""
    if "<div class=\"b2-gh\">" not in s:
        return s, "skip:no-title-anchor"
    if lang not in (v.get("title") or {}):
        return s, "skip:no-%s-title" % lang
    for k in ("embed_url", "thumbnail", "upload_date", "duration"):
        if not v.get(k):
            return s, "skip:no-%s" % k

    body = strip_existing(s)
    if body != s:
        s = body

    block = slot_html(v, lang)
    i = s.find('<div class="b2-gh">')
    s = s[:i] + block + s[i:]

    m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
    if not m:
        return s, "skip:no-jsonld"
    js = json.loads(m.group(2))
    graph = js.get("@graph")
    if not isinstance(graph, list):
        return s, "skip:jsonld-no-graph"
    graph = [n for n in graph if n.get("@type") != "VideoObject"]
    graph.append(video_node(v, lang, page_description(s)))
    js["@graph"] = graph
    s = s[:m.start(2)] + json.dumps(js, ensure_ascii=False) + s[m.end(2):]
    return s, "added"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--slug")
    ap.add_argument("--lang", choices=LANGS)
    args = ap.parse_args()

    videos = load_videos()
    if not videos:
        print("videos.json has no entries - nothing to do, no page touched")
        return 0

    counts = {"added": 0, "unchanged": 0, "skip": 0}
    problems = []
    for lang in LANGS:
        if args.lang and lang != args.lang:
            continue
        base = ROOT / DIRS[lang]
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            f = d / "index.html"
            if not f.is_file():
                continue
            slug = d.name
            if args.slug and slug != args.slug:
                continue
            v = videos.get(slug)
            if not v:
                continue
            s = f.read_text(encoding="utf-8")
            new, status = apply_video(s, v, lang)
            if status == "added" and new == s:
                status = "unchanged"
            key = "skip" if status.startswith("skip") else status
            counts[key] += 1
            if status.startswith("skip"):
                problems.append("%s [%s] %s" % (slug, lang, status))
            if status == "added" and not args.dry and new != s:
                f.write_text(new, encoding="utf-8")

    print("added %d | unchanged %d | skip %d" % (counts["added"], counts["unchanged"], counts["skip"]))
    for p in problems:
        print("SKIP", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
