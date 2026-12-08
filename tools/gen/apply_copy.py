#!/usr/bin/env python3
"""Land a batch of writer copy on a game page, in whichever of the two shapes it arrives.

Shape A (batches 1-3):
    ## PAGE: <slug>
    ### en  (647 words)
    <optional lede line, before any heading>
    H2: <section heading>
    <one line = one paragraph, or one bullet in a tips section>

Shape B (the revision files):
    ## <slug> | <en|ar|fr>
    ### <section heading>
    <body lines>
    ### FAQ: <question>
    <one new answer>

Both shapes mean the same thing: a page block, a language block, then headings with body
lines under them. A heading that starts with "FAQ:" carries an answer for the question of
that name. Every other heading is an article section.

The conversion:
- replaces the whole <div class="article">, keeping the page's own <figure> (poster, alt,
  caption) directly after the first section;
- a section whose heading is exactly the game's own name is the frame block: its lines go
  in as plain paragraphs after the figure, with no heading, so the h2 outline is unchanged;
- a tips section (heading starts Tips / نصائح / Conseils) becomes a bullet list, one line per
  bullet; a section that holds a list on the live page takes its first line as a lead
  paragraph and the rest as bullets; every other section is one paragraph per line;
- a leading line before the first heading replaces the lede above the fact rows;
- an FAQ item replaces the answer of the page's existing question of the same name, in the
  visible FAQ and in the ld+json, and only that answer. A question the page does not have is
  reported and skipped, never added. A page with no FAQ item keeps its FAQ untouched.

A second run over the same source is a no-op.

    python3 tools/gen/apply_copy.py <file.md> [<file2.md> ...]   # apply in the tree
    python3 tools/gen/apply_copy.py <file.md> --root DIR         # into a copy
    python3 tools/gen/apply_copy.py <file.md> --check            # report only
"""
import argparse
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
TIPS = ("tips", "نصائح", "conseils", "astuces")
PAGE_A = re.compile(r"^##\s*PAGE:\s*([A-Za-z0-9-]+)(?:\s*\((en|ar|fr)\))?")
PAGE_B = re.compile(r"^##\s*([A-Za-z0-9-]+)\s*\|\s*(en|ar|fr)\s*$")
LANG_A = re.compile(r"^###\s*(en|ar|fr)\b")
HEAD_A = re.compile(r"^H2:\s*(.+?)\s*$")
HEAD_B = re.compile(r"^###\s+(.+?)\s*$")


def parse(md):
    """{slug: {lang: {"lede": [...], "sections": [(heading, [lines])], "faq": [(q, [lines])]}}}"""
    out, slug, lang, cur, kind = {}, None, None, None, None
    for raw in md.splitlines():
        line = raw.strip()
        if line.startswith("### "):
            pass  # a section heading, handled below
        elif line.startswith("## "):
            ma, mb = PAGE_A.match(line), PAGE_B.match(line)
            if ma:
                slug, lang, cur = ma.group(1), ma.group(2), None
                out.setdefault(slug, {})
                if lang:
                    out[slug].setdefault(lang, {"lede": [], "sections": [], "faq": []})
                continue
            if mb:
                slug, lang, cur = mb.group(1), mb.group(2), None
                out.setdefault(slug, {}).setdefault(lang, {"lede": [], "sections": [], "faq": []})
                continue
            continue
        if slug is None:
            continue
        if LANG_A.match(line):
            lang = LANG_A.match(line).group(1)
            out[slug].setdefault(lang, {"lede": [], "sections": [], "faq": []})
            cur = None
            continue
        if lang is None or not line or line.startswith("---") or (line.startswith("# ") and not line.startswith("### ")):
            continue
        m = HEAD_A.match(line) or HEAD_B.match(line)
        if m:
            head = m.group(1).strip()
            if head.lower().startswith("faq:"):
                cur = ("faq", head[4:].strip())
                out[slug][lang]["faq"].append((cur[1], []))
            else:
                cur = ("sec", head)
                out[slug][lang]["sections"].append((head, []))
            continue
        block = out[slug][lang]
        if cur is None:
            block["lede"].append(line)
        elif cur[0] == "faq":
            block["faq"][-1][1].append(line)
        else:
            block["sections"][-1][1].append(line)
    return out


def esc(t):
    return html.escape(t, quote=False)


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


def live_has_list(article, idx):
    """Does the live article's section at position idx hold a <ul>?"""
    parts = article.split('<h2 class="sec">')
    if idx + 1 >= len(parts):
        return False
    return "<ul>" in parts[idx + 1]


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s)).strip().lower()


def build_article(sections, fig, live, name):
    out = []
    for idx, (heading, lines) in enumerate(sections):
        if name and heading.strip().lower() == name.strip().lower():
            # the frame block: its lines follow the poster, and it carries no heading
            out.extend("<p>%s</p>" % esc(l) for l in lines)
            continue
        out.append('<h2 class="sec">%s</h2>' % esc(heading))
        if heading.lower().startswith(TIPS):
            out.append("<ul> " + " ".join("<li>%s</li>" % esc(l) for l in lines) + " </ul>")
        elif live_has_list(live, idx) and len(lines) > 1:
            out.append("<p>%s</p>" % esc(lines[0]))
            out.append("<ul> " + " ".join("<li>%s</li>" % esc(l) for l in lines[1:]) + " </ul>")
        else:
            out.extend("<p>%s</p>" % esc(l) for l in lines)
        if idx == 0:
            out.append(fig)
    return " ".join(out)


def apply_page(path, block, check):
    p = pathlib.Path(path)
    t = p.read_text(encoding="utf-8")
    name = re.search(r"<title>([^<]+?)\s+[-–]", t)
    name = name.group(1).strip() if name else ""
    i = t.index('<div class="article">')
    end = close_of(t, i)
    head = t.index(">", i) + 1
    live = t[head:end]
    figm = re.search(r"<figure>.*?</figure>", live, re.S)
    if not figm:
        sys.exit("%s: no <figure> in the article, refusing to drop the poster" % path)
    fig = figm.group(0)
    new_article = build_article(block["sections"], fig, live, name)
    new = t[:head] + new_article + t[end:]
    # the lede above the fact rows
    if block["lede"]:
        lede = " ".join(block["lede"])
        new = re.sub(r'(<p class="b2-glede"[^>]*>).*?(</p>)',
                     lambda m: m.group(1) + esc(lede) + m.group(2), new, count=1, flags=re.S)
    # FAQ answers, visible and in the ld+json
    done, skipped = [], []
    for q, lines in block["faq"]:
        answer = " ".join(lines).strip()
        hit = False
        for m in re.finditer(r"<details><summary>(.*?)</summary><p>.*?</p></details>", new, re.S):
            if norm(m.group(1)) == norm(q):
                new = new[:m.start()] + ("<details><summary>%s</summary><p>%s</p></details>"
                                         % (m.group(1), esc(answer))) + new[m.end():]
                hit = True
                break
        js = re.search(r'<script type="application/ld\+json">(.*?)</script>', new, re.S)
        ld_changed = False
        if js:
            obj = json.loads(js.group(1))
            for node in obj.get("@graph", []):
                if node.get("@type") != "FAQPage":
                    continue
                for ent in node.get("mainEntity") or []:
                    if norm(ent.get("name", "")) == norm(q):
                        if ent["acceptedAnswer"]["text"] != answer:
                            ent["acceptedAnswer"]["text"] = answer
                            ld_changed = True
                        hit = True
        if js and ld_changed:
            new = new[:js.start(1)] + json.dumps(obj, ensure_ascii=False) + new[js.end(1):]
        (done if hit else skipped).append(q)
    if not check and new != t:
        p.write_text(new, encoding="utf-8")
    return new, done, skipped


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--root", default=str(ROOT))
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    for f in args.files:
        data = parse(pathlib.Path(f).read_text(encoding="utf-8"))
        for slug, langs in data.items():
            for lang, block in langs.items():
                path = pathlib.Path(args.root) / ("%s/%s/index.html" % (LANGS[lang], slug))
                new, done, skipped = apply_page(path, block, args.check)
                body = re.sub(r"<[^>]+>", " ", new[new.index('<div class="article">'):])
                words = len(body.split())
                print("%-30s %s  %2d sections %2d faq-answers %5d words%s"
                      % (slug, lang, len(block["sections"]), len(done), words,
                         ("  SKIPPED FAQ: " + "; ".join(skipped)) if skipped else ""))


if __name__ == "__main__":
    main()
