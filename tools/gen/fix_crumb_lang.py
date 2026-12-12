#!/usr/bin/env python3
"""Point a breadcrumb at the visitor's own language.

A handful of Arabic and French game pages link their breadcrumb to the English
category: /ar/game/curve-free-kick/ sends the reader to /category/sports/ and
loses their language on the way back. Every other page already prefixes the
category with its language, so this repairs the stragglers rather than
changing how the breadcrumb is built.

Idempotent: a second run finds nothing to change and prints 0.
"""
import argparse, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("ar", "fr")
CRUMB = re.compile(r'(<nav[^>]*class="crumbs"[^>]*>.*?</nav>)', re.S | re.I)
EN_CAT = re.compile(r'(?:https://boxgames\.online)?/category/')


def fix(html, lang):
    def one(m):
        block = m.group(1)
        block = re.sub(r'(https://boxgames\.online)/category/', r'\1/%s/category/' % lang, block)
        block = re.sub(r'href="/category/', 'href="/%s/category/' % lang, block)
        return block
    html = CRUMB.sub(one, html)
    # the BreadcrumbList in JSON-LD carries the same address
    def ld(m):
        block = m.group(0)
        return re.sub(r'(https://boxgames\.online)/category/', r'\1/%s/category/' % lang, block)
    return re.sub(r'\{[^{}]*"@type": "BreadcrumbList".*?\]\}', ld, html, flags=re.S)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--only", nargs="*", default=None)
    args = ap.parse_args()
    touched = 0
    for lang in LANGS:
        for p in sorted((ROOT / lang / "game").glob("*/index.html")):
            if args.only and p.parent.name not in args.only:
                continue
            html = p.read_text(encoding="utf-8")
            new = fix(html, lang)
            if new == html:
                continue
            touched += 1
            if args.write:
                p.write_text(new, encoding="utf-8")
            else:
                print("would fix", p)
    print("pages fixed:", touched)


if __name__ == "__main__":
    main()
