#!/usr/bin/env python3
"""Land a batch of writer copy on the ten new game pages, in the writer's own format.

The writer's file is one block per page per language:

    ## PAGE: <slug>
    ### en  (624 words)
    H2: How to play <Game>
    <body paragraph, one line>
    H2: <Game>
    ...

An `H2:` line opens a section; every other non-empty line under it is one paragraph. The
tips section (a heading starting Tips / نصائح / Conseils) becomes a bullet list, one line
per bullet; every other section becomes one <p> per line. The page's own <figure> (poster,
alt, caption) is kept in place, right after the first section, and the FAQ is untouched.

The whole <div class="article"> is replaced, so a second run is a no-op.

    python3 tools/gen/apply_copy.py <batch.md>              # apply in the tree
    python3 tools/gen/apply_copy.py <batch.md> --root DIR   # apply into a copy
    python3 tools/gen/apply_copy.py <batch.md> --check      # report only
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
TIPS = ("tips", "نصائح", "conseils", "astuces")
PAGE_RE = re.compile(r"^## PAGE: (\S+)\s*$")
LANG_RE = re.compile(r"^### (en|ar|fr)\b")
H2_RE = re.compile(r"^H2: (.+?)\s*$")


def parse(md):
    """{slug: {lang: [(heading, [line, ...]), ...]}}"""
    out, slug, lang, cur = {}, None, None, None
    for raw in md.splitlines():
        line = raw.strip()
        m = PAGE_RE.match(line)
        if m:
            slug, lang, cur = m.group(1), None, None
            out[slug] = {}
            continue
        if slug is None:
            continue
        m = LANG_RE.match(line)
        if m:
            lang = m.group(1)
            out[slug][lang] = []
            cur = None
            continue
        if lang is None or not line or line.startswith("---"):
            continue
        m = H2_RE.match(line)
        if m:
            cur = (m.group(1), [])
            out[slug][lang].append(cur)
            continue
        if cur is None:
            sys.exit("%s/%s: body line before the first H2: %r" % (slug, lang, line[:60]))
        cur[1].append(line)
    return out


def esc(t):
    return (t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def article_html(sections):
    out = []
    for heading, lines in sections:
        out.append('<h2 class="sec">%s</h2>' % esc(heading))
        if heading.lower().startswith(TIPS):
            out.append("<ul> " + " ".join("<li>%s</li>" % esc(l) for l in lines) + " </ul>")
        else:
            out.extend("<p>%s</p>" % esc(l) for l in lines)
    return " ".join(out)


def close_of(t, start):
    i = t.index("<div", start)
    depth = 0
    while i < len(t):
        if t.startswith("<div", i):
            depth += 1
        elif t.startswith("</div>", i):
            depth -= 1
            if depth == 0:
                return i
            i += 5
            continue
        i += 1
    raise SystemExit("unbalanced div")


def apply(path, sections, check):
    p = pathlib.Path(path)
    t = p.read_text(encoding="utf-8")
    i = t.index('<div class="article">')
    end = close_of(t, i)
    head = t.index(">", i) + 1
    old = t[head:end]
    fig = re.search(r"<figure>.*?</figure>", old, re.S)
    if not fig:
        sys.exit("%s: no <figure> in the article, refusing to drop the poster" % path)
    html = article_html(sections)
    # the poster sits right after the first section's paragraph
    first_p = html.index("</p>") + 4 if "</p>" in html[:html.find("<h2", 1) if html.find("<h2", 1) > 0 else len(html)] else None
    if first_p is None:
        sys.exit("%s: first section has no paragraph to hang the figure on" % path)
    new = html[:first_p] + " " + fig.group(0) + html[first_p:]
    new = t[:head] + new + t[end:]
    words = len(re.sub(r"<[^>]+>", " ", new[head:head + len(new) - end + head]).split())
    if not check:
        p.write_text(new, encoding="utf-8")
    return words, new == t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("batch")
    ap.add_argument("--root", default=str(ROOT))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    data = parse(pathlib.Path(args.batch).read_text(encoding="utf-8"))
    for slug, langs in data.items():
        for lang, sections in langs.items():
            path = pathlib.Path(args.root) / ("%s/%s/index.html" % (LANGS[lang], slug))
            words, same = apply(path, sections, args.check)
            print("%-26s %s %5d words %s" % (slug, lang, words, "(unchanged)" if same else ""))


if __name__ == "__main__":
    main()
