#!/usr/bin/env python3
"""Put a writer's finished article on its three game pages, exactly as written.

Each file in tools/gen/writer/ is one game: a title line, then ## EN, ## AR and ## FR blocks.
Inside a block: **Meta title:**, **Meta description:**, then ### sections of paragraphs. A section
called Questions is a list of **Question?** followed by its answer, and becomes the page's FAQ.

Nothing here rewrites the writer's words: headings, sentences and answers are copied through, only
wrapped in the page's own markup (<h2 class="sec">, <p>, <details>/<summary>). A page's article is
replaced as a whole between markers, so a corrected file simply replaces the old text.

    python3 tools/gen/apply_writer_copy.py [--only SLUG ...] [--check]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "tools" / "gen" / "writer"
AR_PENDING = SRC.with_name("writer-ar")
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
ALLOW = ROOT / "tools" / "gen" / "thin_allowlist.json"
START, END = "<!-- writer:start -->", "<!-- writer:end -->"
# A file named for the page it describes, except where the writer used the game's own title.
SLUG_FIX = {"zombie-war-2026": "alnaji", "asteroids-survival": "space-survival"}
def _slugs():
    try:
        cat = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
        rows = cat if isinstance(cat, list) else cat["games"]
        return {r["slug"] for r in rows}
    except Exception:
        return set()
SLUGS = _slugs()
FAQ_HEAD = {"en": "Frequently asked questions", "ar": "الأسئلة الشائعة", "fr": "Questions fréquentes"}


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def inline(t):
    """**bold** becomes <strong>, the only markup the writer uses inside a sentence."""
    t = esc(t)
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)


def slug_of(path):
    stem = path.stem
    stem = re.sub(r"-[0-9a-f]{8}$", "", stem)
    # A slug can begin with a number (100-doors-escape-puzzle), so an exact slug wins
    # before the series number is stripped: the writer numbers files 01-alnaji.
    if stem in SLUGS or SLUG_FIX.get(stem, stem) in SLUGS:
        return SLUG_FIX.get(stem, stem)
    bare = re.sub(r"^\d+-", "", stem)
    if bare in SLUGS:
        return SLUG_FIX.get(bare, bare)
    return SLUG_FIX.get(bare, bare)


HTML_HEAD = {"english": "en", "en": "en", "arabic": "ar", "ar": "ar",
             "العربية": "ar", "français": "fr", "francais": "fr", "fr": "fr"}


def parse_html(text):
    """{lang: {title, desc, blocks, html}} from a file whose blocks are finished HTML.

    The second writer shape: "## English / ## العربية / ## Français", the article as h1/h2/p/ul,
    and a "### FAQ" marker followed by <h3>question</h3><p>answer</p> pairs. Nothing is rewritten:
    the tags are re-wrapped in the page's own structure and the words are left exactly as sent.
    The article's own <h1> becomes an h2.sec, because the page already has one h1 and a second
    would give the page two competing headlines.
    """
    out = {}
    parts = re.split(r"^##\s+(.+?)\s*$", text, flags=re.M)
    for i in range(1, len(parts), 2):
        lang = HTML_HEAD.get(parts[i].strip().lower().replace("\u2019", "'"))
        if not lang:
            continue
        body = parts[i + 1]
        # The two bold-labelled lines above the first HTML block are the page title and its
        # description, in this shape too. Position decides, not the words: the writer labels
        # them in the block's own language, and matching English labels alone silently dropped
        # every Arabic title. They are read here and taken out of the body so they never land in
        # the article as stray paragraphs.
        meta, kept, seen_block = [], [], False
        for line in body.splitlines():
            if not seen_block:
                # the label arrives two ways: a markdown bold line, and the shape the writers
                # send now, <p><strong>Meta title:</strong> the words</p>. Both are read before
                # the body starts, so neither can leak into the article as a paragraph.
                mm = (re.match(r"^\*\*(.+?):\*\*\s*(.+)$", line)
                      or re.match(r"^<p>\s*<strong>(.+?):</strong>\s*(.+?)\s*(?:</p>)?\s*$", line))
                if mm and len(meta) < 2:
                    meta.append(mm.group(2).strip())
                    continue
                if line.startswith('<') or line.startswith('#'):
                    seen_block = True
            kept.append(line)
        body = "\n".join(kept)
        # The marker is written in the block's own language: "### FAQ" in EN, "### أسئلة" in AR.
        # Matching the English word alone left the Arabic marker in the article as a line the
        # visitor could read (ar/game/alnaji, 14 December 2026).
        m = re.search(r"^###\s*(?:FAQ|Questions?|Frequently asked questions|"
                      r"أسئلة[^\n]*|الأسئلة[^\n]*)\s*$", body, flags=re.M | re.I)
        if not m:
            # the other way the writer marks the same thing: an ordinary h2 called Questions
            m = re.search(r"<h2>\s*(?:Questions|FAQ|Frequently asked questions|Questions fr[^<]*|"
                          r"الأسئلة[^<]*|أسئلة[^<]*)\s*</h2>", body, flags=re.I)
        art, faq = (body[:m.start()], body[m.end():]) if m else (body, "")
        # The marker is a heading, so it becomes one: "### أسئلة" was reaching the visitor as
        # text, and dropping it silently would leave the FAQ block with no title at all.
        if m:
            marker = m.group(0).strip()
            # The marker can arrive two ways: "### أسئلة" (markdown) or "<h2>أسئلة</h2>" (HTML).
            # Taking the HTML form whole and escaping it put the tag itself in front of the
            # reader as text, so the heading is stripped to its words first.
            inner = re.sub(r"^<h2[^>]*>|</h2>$", "", marker, flags=re.I).strip() if marker.lower().startswith("<h2") else marker.lstrip("#").strip()
            faq_head = '<h2 class="sec">%s</h2>' % esc(inner)
        else:
            faq_head = ""
        art = re.sub(r"^\s*-{3,}\s*$", "", art, flags=re.M)
        art = re.sub(r"<h1>(.*?)</h1>", r'<h2 class="sec">\1</h2>', art, flags=re.S)
        art = art.replace("<h2>", '<h2 class="sec">')
        art = re.sub(r"\n{3,}", "\n\n", art).strip()
        # A heading marker that is not the FAQ marker is still a heading: ### is a subheading,
        # # and ## are sections. Anything left over loses its marker rather than reaching the
        # visitor as text.
        art = re.sub(r"^#{3,6}\s*(.+?)\s*$", r"<h3>\1</h3>", art, flags=re.M)
        art = re.sub(r"^#{1,2}\s*(.+?)\s*$", r'<h2 class="sec">\1</h2>', art, flags=re.M)
        art = re.sub(r"^#{1,6}\s*$", "", art, flags=re.M)
        html = [art]
        if faq.strip():
            rows = re.findall(r"<h3>(.*?)</h3>\s*((?:<p>.*?</p>\s*)+)", faq, re.S)
            if rows:
                if faq_head:
                    html.append(faq_head)
                html.append('<div class="faq">')
                for q, a in rows:
                    html.append("<details><summary>%s</summary>%s</details>" % (q.strip(), a.strip()))
                html.append("</div>")
        out[lang] = {"title": meta[0] if len(meta) > 0 else None,
                     "desc": meta[1] if len(meta) > 1 else None,
                     "blocks": [], "html": "\n".join(html)}
    return out


def parse(text):
    """{lang: {title, desc, blocks}} from one writer file."""
    if re.search(r"^##\s+(English|العربية|Français)\s*$", text, flags=re.M):
        return parse_html(text)
    out = {}
    parts = re.split(r"^## (EN|AR|FR)\s*$", text, flags=re.M)
    # parts[0] is the title line before the first ##; then lang, body, lang, body...
    for i in range(1, len(parts), 2):
        lang, body = parts[i].lower(), parts[i + 1]
        # The two bold-labelled lines before the first section are the page title and its
        # description. The writer labels them in the block's own language - "Meta title" in EN and
        # FR, "عنوان الصفحة" in AR - so the position decides, not the words. Matching the English
        # label alone silently dropped every Arabic title and leaked both label lines into the
        # article as paragraphs.
        head, sep, rest = body.partition("\n### ")
        found, kept = [], []
        for line in head.splitlines():
            m = re.match(r"^\*\*(.+?):\*\*\s*(.+)$", line)
            if m and len(found) < 2:
                found.append(m.group(2).strip())
                continue
            kept.append(line)
        title = found[0] if len(found) > 0 else None
        desc = found[1] if len(found) > 1 else None
        body = "\n".join(kept) + (("\n### " + rest) if sep else "")
        blocks, mode, buf = [], None, []

        def flush():
            if buf and mode:
                blocks.append((mode, "\n".join(buf).strip()))

        for line in body.splitlines():
            m = re.match(r"^#{1,6}\s+(.+?)\s*$", line)
            if m:
                flush()
                buf = [m.group(1)]
                mode = "h"
                flush()
                mode, buf = "p", []
                continue
            if not line.strip():
                flush()
                buf = []
                continue
            buf.append(line.strip())
        flush()
        out[lang] = {"title": title, "desc": desc,
                     "blocks": blocks}
    return out


def is_faq(head):
    h = head.strip().lower()
    return h in ("questions", "faq") or h.startswith(("أسئلة", "questions", "faq"))


def render(lang, data):
    """The article markup for one language, in the page's own structure."""
    if data.get("html"):
        html_body = re.sub(r"^#{1,6}\s*", "", data["html"], flags=re.M)
        return '%s\n<div class="article">\n%s\n</div>\n%s' % (START, html_body, END)
    html, in_faq, faq_open = [], False, False
    for kind, text in data["blocks"]:
        if kind == "h":
            if in_faq and faq_open:
                html.append("</div>")
                faq_open = False
            in_faq = is_faq(text)
            head = FAQ_HEAD[lang] if in_faq else text
            html.append('<h2 class="sec">%s</h2>' % esc(head))
            if in_faq:
                html.append('<div class="faq">')
                faq_open = True
            continue
        if in_faq:
            m = re.match(r"^\*\*(.+?)\*\*\s*(.*)$", text, re.S)
            if m:
                q, a = m.group(1).strip(), m.group(2).strip()
                html.append("<details><summary>%s</summary><p>%s</p></details>" % (esc(q), inline(a)))
            else:
                html.append("<p>%s</p>" % inline(text))
        else:
            html.append("<p>%s</p>" % inline(text))
    if faq_open:
        html.append("</div>")
    body = "\n".join(html)
    body = re.sub(r"^#{1,6}\s*", "", body, flags=re.M)     # a marker is never page text
    return '%s\n<div class="article">\n%s\n</div>\n%s' % (START, body, END)


ARTICLE = '<div class="article"'


def article_span(s, start=0):
    """(open, close) of the first <div class="article"> at or after start, or None."""
    i = s.find(ARTICLE, start)
    if i < 0:
        return None
    depth = 0
    for m in re.finditer(r"<div\b|</div>", s[i:]):
        if m.group(0) == "</div>":
            depth -= 1
            if depth == 0:
                return i, i + m.end()
        else:
            depth += 1
    return None


def drop_extra_articles(s):
    """Keep one article container: the one inside the writer markers when they exist."""
    keep = None
    if START in s and END in s:
        a = s.find(START)
        keep = s.find(ARTICLE, a, s.find(END, a))
    if keep is None:
        keep = s.find(ARTICLE)
    out, pos = [], 0
    while True:
        i = s.find(ARTICLE, pos)
        if i < 0:
            break
        span = article_span(s, i)
        if span is None:
            break
        a, b = span
        if i != keep:          # i and keep are both original-string indices
            out.append(s[pos:a]); pos = b      # drop this one
        else:
            out.append(s[pos:b]); pos = b      # keep this one, gap included
    out.append(s[pos:])
    return "".join(out)


def apply(lang, slug, data, check=False):
    p = ROOT / (PATH[lang] % slug)
    if not p.exists():
        return "no page"
    s = p.read_text(encoding="utf-8")
    if data["title"]:
        s = re.sub(r"<title>.*?</title>", "<title>%s</title>" % esc(data["title"]), s, count=1, flags=re.S)
    if data["desc"]:
        # the tag's own ">" is kept: a second one would end the head early
        s = re.sub(r'<meta name="description" content="[^"]*"(?=>)',
                   '<meta name="description" content="%s"' % data["desc"].replace('"', "&quot;"), s, count=1)
        s = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
                   lambda m: m.group(1) + esc(data["desc"]) + m.group(2), s, count=1)
    block = render(lang, data)
    if START in s:
        s = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda m: block, s, count=1, flags=re.S)
    else:
        # 14 Dec 2026: this used to insert the block before </main>, which left the page's
        # own <div class="article"> in place and added a second one. The publish gate reads
        # the first article, so it counted the old copy and the page carried two containers.
        # The writer's copy replaces the page's article; it is never added beside it.
        span = article_span(s)
        if span is None:
            i = s.find("</main>")
            if i < 0:
                return "no main anchor"
            s = s[:i] + "\n" + block + "\n" + s[i:]
        else:
            a, b = span
            s = s[:a] + block + s[b:]
    # A page built before that fix can carry a second article div. One container, always.
    s = drop_extra_articles(s)
    if not check:
        p.write_text(s, encoding="utf-8")
    return "ok"


def main():
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1:])
    check = "--check" in sys.argv
    allow = json.loads(ALLOW.read_text())
    done = []
    for f in sorted(SRC.glob("*.md")):
        slug = slug_of(f)
        if only and slug not in only:
            continue
        data = parse(f.read_text(encoding="utf-8"))
        if set(data) != {"en", "ar", "fr"}:
            print("%-34s SKIP: languages found %s" % (slug, sorted(data)))
            continue
        res = [apply(lang, slug, data[lang], check) for lang in ("en", "ar", "fr")]
        if any(r != "ok" for r in res):
            print("%-34s SKIP: %s" % (slug, res))
            continue
        if slug in allow:
            allow.remove(slug)
        done.append(slug)
    # Arabic-first recovery of empty articles. A trilingual writer file takes
    # precedence, and the slug stays on the allowlist until all languages land.
    for f in sorted(AR_PENDING.glob("*.html")):
        slug = f.stem
        if slug not in SLUGS or slug in done or (only and slug not in only):
            continue
        result = apply("ar", slug, {"html": f.read_text(encoding="utf-8").strip(),
                                    "title": None, "desc": None}, check)
        if result != "ok":
            raise SystemExit("Arabic writer copy %s: %s" % (slug, result))
        print("Arabic writer copy applied: " + slug)
    if not check:
        ALLOW.write_text(json.dumps(sorted(set(allow)), ensure_ascii=False, indent=0) + "\n")
    print("writer copy applied to %d games: %s" % (len(done), ", ".join(done) if done else "-"))


if __name__ == "__main__":
    main()
