#!/usr/bin/env python3
"""Every claim in a page's structured data must be visible on that page.

Google's rule is one-way: the markup describes the page, so a field the visitor
cannot see is a violation, not a gap to fill. This reads each page's JSON-LD and
checks the fields a visitor can verify:

  FAQPage      every question and answer must be in the visible FAQ
  name/headline must be the page's h1
  genre        must be the category label shown on the page
  BreadcrumbList names must be the crumbs shown on the page
  image        must be an image the page shows
  aggregateRating / offers / datePublished / author
               must be visible somewhere in the page text

  python3 tools/gen/audit_schema.py [--fix] [slug ...]
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
UNBACKED_KEYS = ("aggregateRating", "offers", "datePublished", "author", "review")


def norm(t):
    if not isinstance(t, str):
        t = " ".join(t) if isinstance(t, (list, tuple)) else str(t)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()


def visible_faq(page):
    f = page.find('<div class="faq">')
    if f < 0:
        return []
    fe = page.find("</div>", page.find("</details>", f))
    return [(norm(q), norm(a)) for q, a in
            re.findall(r"(?s)<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", page[f:fe])]


def nodes(data):
    out, stack = [], [data]
    while stack:
        cur = stack.pop()
        if isinstance(cur, dict):
            out.append(cur)
            stack.extend(v for v in cur.values() if isinstance(v, (dict, list)))
        elif isinstance(cur, list):
            stack.extend(cur)
    return out


def page_text(page):
    return norm(page)


def check(page, lang_root):
    problems = []
    h1 = re.search(r"(?s)<h1[^>]*>(.*?)</h1>", page)
    h1 = norm(h1.group(1)) if h1 else ""
    ttl = re.search(r"(?s)<title>(.*?)</title>", page)
    heading = h1 + " " + (norm(ttl.group(1)) if ttl else "")
    crumbs = [norm(c) for c in re.findall(r'(?s)<nav class="crumbs".*?</nav>', page)]
    crumb_names = re.findall(r'(?s)<nav class="crumbs".*?</nav>', page)
    crumb_txt = norm(crumb_names[0]) if crumb_names else ""
    body = page_text(page)
    faq = visible_faq(page)
    for m in re.finditer(r'(?s)<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', page):
        try:
            data = json.loads(m.group(1))
        except Exception as exc:
            problems.append("unparseable JSON-LD: %s" % exc)
            continue
        for node in nodes(data):
            t = node.get("@type")
            if t == "FAQPage":
                for q in node.get("mainEntity") or []:
                    qq = norm(q.get("name") or "")
                    aa = norm((q.get("acceptedAnswer") or {}).get("text") or "")
                    if (qq, aa) not in faq:
                        problems.append("FAQPage question not in the visible FAQ: %r" % qq[:60])
            elif t in ("VideoGame", "Game", "SoftwareApplication"):
                nm = norm(node.get("name") or "")
                if nm and heading.strip() and nm not in heading:
                    problems.append("name %r is not in the page heading %r" % (nm[:40], h1[:40]))
                g = node.get("genre")
                if g:
                    items = g if isinstance(g, list) else [g]
                    for one in items:
                        if norm(one) and norm(one) not in body:
                            problems.append("genre %r is not shown on the page" % one)
                img = node.get("image")
                if isinstance(img, str) and img:
                    fname = img.rsplit("/", 1)[-1]
                    if fname and fname not in page:
                        problems.append("image %r is not used by the page" % fname)
                for key in UNBACKED_KEYS:
                    if key not in node:
                        continue
                    if key == "offers":
                        if re.search(r"\b(free|مجاني|مجانًا|gratuit)\b", body, re.I):
                            continue
                        problems.append("offers in the markup but the page shows no price")
                    elif key == "datePublished":
                        dp = norm(str(node.get(key)))
                        if dp and dp not in body:
                            problems.append("datePublished %r is not on the page" % dp)
                    elif key == "author":
                        au = norm((node.get(key) or {}).get("name") if isinstance(node.get(key), dict) else node.get(key))
                        if au and au not in body:
                            problems.append("author %r is not on the page" % au[:30])
                    else:
                        problems.append("%s in the markup but not shown on the page" % key)
            elif t == "BreadcrumbList":
                for el in node.get("itemListElement") or []:
                    nm = norm(el.get("name") or "")
                    if nm and nm not in crumb_txt:
                        problems.append("breadcrumb %r is not in the crumbs" % nm)
    return problems


def fix_page(page):
    """Make the markup describe the page: name from the h1, crumbs from the crumbs."""
    h1 = re.search(r"(?s)<h1[^>]*>(.*?)</h1>", page)
    h1 = norm(h1.group(1)) if h1 else ""
    crumb = re.search(r'(?s)<nav class="crumbs".*?</nav>', page)
    crumb_names = [norm(c) for c in re.findall(r"(?s)<a[^>]*>(.*?)</a>", crumb.group(0))] if crumb else []
    changed = False
    out, pos = page, 0
    while True:
        m = re.search(r'(<script[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', out[pos:], re.S)
        if not m:
            break
        start = pos + m.start(2)
        raw = m.group(2)
        try:
            data = json.loads(raw)
        except Exception:
            pos = start + len(raw)
            continue
        hit = False
        for node in nodes(data):
            t = node.get("@type")
            if t in ("VideoGame", "Game", "SoftwareApplication") and h1:
                if norm(node.get("name") or "") and norm(node["name"]) not in h1:
                    node["name"] = h1
                    hit = True
            if t == "BreadcrumbList" and crumb_names:
                for i, el in enumerate(node.get("itemListElement") or []):
                    if i < len(crumb_names) and norm(el.get("name") or "") != crumb_names[i]:
                        el["name"] = crumb_names[i]
                        hit = True
        if hit:
            out = out[:start] + json.dumps(data, ensure_ascii=False) + out[start + len(raw):]
            changed = True
        pos = start + len(raw)
    return out, changed


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    fix = "--fix" in sys.argv
    pages = []
    for root in LANGS:
        pages += sorted((ROOT / root).glob("*/index.html"))
    if args:
        pages = [p for p in pages if p.parent.name in args]
    bad = 0
    kinds = {}
    for p in pages:
        page = p.read_text(encoding="utf-8")
        problems = check(page, "")
        if problems and fix:
            page2, changed = fix_page(page)
            if changed:
                p.write_text(page2, encoding="utf-8")
                page = page2
                problems = check(page, "")
                if not problems:
                    continue
        if problems:
            bad += 1
            for x in problems:
                k = x.split(":")[0][:40]
                kinds[k] = kinds.get(k, 0) + 1
            if bad <= 6:
                print("%s" % p.relative_to(ROOT))
                for x in problems[:4]:
                    print("   -", x)
    print("pages checked: %d | pages with unbacked markup: %d" % (len(pages), bad))
    for k, v in sorted(kinds.items(), key=lambda kv: -kv[1])[:12]:
        print("   %-42s %d" % (k, v))
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
