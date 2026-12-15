#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Give a game page a place for its own video - and only where a video exists.

WHERE THE PLACE GOES is one line: PLACEMENT, below. Nothing else in the tree carries the
position, so moving the block is that line and a re-run.

    "off"             no block anywhere. Any block already on a page, and its VideoObject, are
                      removed. The entry in videos.json stays - the video is not deleted, only
                      the place for it.
    "in-article"      inside the article body, immediately after its second <h2>; a page with
                      fewer than two headings puts it at the end of the article, and a page with
                      no article at all gets no block. An entry that carries "after_heading"
                      (per language) is placed after that heading instead, when the page has it -
                      for a page whose headings do not line up with the usual second one.
    "under-game"      directly under the game, above the game's name and information table.
    "before-next-up"  immediately before the "more games" row.

A game with no entry in videos.json comes out of this script byte-for-byte unchanged: no
empty frame, no reserved space, no extra margin. That is the whole point - the page a game has
today is the page it keeps until it has a video, and a page that loses its video gets its old
bytes back exactly.

Where a video does exist and a placement is set, the script writes:

    <style id="gvid-css">…</style>
    <section class="gvid" aria-labelledby="gvid-t">
      <div class="gvid-frame"><iframe …></iframe></div>
      <h2 class="gvid-t" id="gvid-t" dir="auto">the video's title</h2>
    </section>

and adds one VideoObject node to the page's JSON-LD graph (name, description, thumbnailUrl,
uploadDate, duration, embedUrl, contentUrl). No video, no VideoObject.

    python3 tools/gen/add_video_slot.py --dry
    python3 tools/gen/add_video_slot.py                 # every page with an entry
    python3 tools/gen/add_video_slot.py --slug 2048 --lang ar

Idempotent: an existing block and an existing VideoObject are replaced or removed, never
duplicated, so a second run leaves the tree byte-identical. A bad entry is reported and that
page is skipped.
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

# ---------------------------------------------------------------------------------------
# The one place the position lives. "off" | "under-game" | "before-next-up"
# ---------------------------------------------------------------------------------------
PLACEMENT = "in-article"

ANCHORS = {
    "under-game": '<div class="b2-gh">',
    "before-next-up": '<div class="b2-nxhead">',
}
ARTICLE = '<div class="article"'


def close_of(s, start):
    """Index just past the </div> that closes the div opened at `start`."""
    depth = 0
    for m in re.finditer(r'<div\b|</div>', s[start:]):
        if m.group(0) == '</div>':
            depth -= 1
            if depth == 0:
                return start + m.end()
        else:
            depth += 1
    return -1


def article_anchor(s, v=None, lang=None):
    """Where the block goes inside the article. Returns (index, None) or (-1, reason).

    An entry may name its own heading per language in "after_heading"; when the page carries that
    heading the block goes right after it, and when it does not the usual second-heading rule runs.
    """
    i = s.find(ARTICLE)
    if i < 0:
        return -1, "skip:no-article"
    e = close_of(s, i)
    if e < 0:
        return -1, "skip:unclosed-article"
    want = ((v or {}).get("after_heading") or {}).get(lang)
    if want:
        for m in re.finditer(r'<h2[^>]*>(.*?)</h2>', s[i:e], re.S):
            if re.sub(r'<[^>]+>', '', m.group(1)).strip() == want:
                return i + m.end(), None
    heads = [m.end() for m in re.finditer(r'</h2>', s[i:e])]
    if len(heads) >= 2:
        return i + heads[1], None          # just after the second heading
    return e - len('</div>'), None         # fewer than two headings: end of the article

STYLE = (
    '<style id="gvid-css">'
    '.gvid{width:min(calc(100% - 48px),760px);margin:12px auto 0}'
    '.gvid-frame{position:relative;aspect-ratio:16/9;width:100%;background:#0B1220;'
    'border:1px solid var(--line);border-radius:14px;overflow:hidden}'
    '.gvid-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}'
    '.gvid-t{margin:8px 2px 0;font-size:15px;line-height:1.45;color:var(--txt);font-weight:700}'
    # On a phone the frame takes the whole column: the page's own 16px side padding is given
    # back, so the video is as wide as the screen and not one pixel wider (owner, 14 December).
    '@media (max-width:820px){.gvid{width:calc(100% + 24px);max-width:none;margin-inline:-12px}}'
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
        + '<section class="gvid" id="gvid" aria-labelledby="gvid-t">'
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


def strip_block(s):
    s = re.sub(r'<style id="gvid-css">.*?</style>', "", s, count=1, flags=re.S)
    s = re.sub(r'<section class="gvid".*?</section>', "", s, count=1, flags=re.S)
    return s


def strip_node(s):
    m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
    if not m:
        return s
    js = json.loads(m.group(2))
    graph = js.get("@graph")
    if not isinstance(graph, list):
        return s
    kept = [n for n in graph if n.get("@type") != "VideoObject"]
    if len(kept) == len(graph):
        return s
    js["@graph"] = kept
    return s[:m.start(2)] + json.dumps(js, ensure_ascii=False) + s[m.end(2):]


def apply_video(s, v, lang):
    """Return (new_text, status). status: added | removed | unchanged | skip:<why>."""
    stripped = strip_node(strip_block(s))

    if PLACEMENT == "off" or PLACEMENT not in list(ANCHORS) + ["in-article"]:
        if stripped == s:                  # no place at all
            return s, "unchanged"
        return stripped, "removed"

    if PLACEMENT == "in-article":
        pos, why = article_anchor(stripped, v, lang)
        if pos < 0:
            return s, why
    else:
        pos = stripped.find(ANCHORS[PLACEMENT])
        if pos < 0:
            return s, "skip:no-anchor-%s" % PLACEMENT
    if lang not in (v.get("title") or {}):
        return s, "skip:no-%s-title" % lang
    for k in ("embed_url", "thumbnail", "upload_date", "duration"):
        if not v.get(k):
            return s, "skip:no-%s" % k

    s = stripped
    block = slot_html(v, lang)
    s = s[:pos] + block + s[pos:]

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

    if PLACEMENT != "off" and PLACEMENT not in list(ANCHORS) + ["in-article"]:
        print("PLACEMENT %r is not one of: off, %s" % (PLACEMENT, ", ".join(sorted(ANCHORS))))
        return 2

    videos = load_videos()
    if not videos:
        print("videos.json has no entries - nothing to do, no page touched")
        return 0

    counts = {"added": 0, "removed": 0, "unchanged": 0, "skip": 0}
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
            if status in ("added", "removed") and new == s:
                status = "unchanged"
            key = "skip" if status.startswith("skip") else status
            counts[key] += 1
            if status.startswith("skip"):
                problems.append("%s [%s] %s" % (slug, lang, status))
            if status in ("added", "removed") and not args.dry and new != s:
                f.write_text(new, encoding="utf-8")

    print("placement %s | added %d | removed %d | unchanged %d | skip %d"
          % (PLACEMENT, counts["added"], counts["removed"], counts["unchanged"], counts["skip"]))
    for p in problems:
        print("SKIP", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
