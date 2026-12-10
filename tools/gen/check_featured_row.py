#!/usr/bin/env python3
"""Fail the build if a homepage went out without its featured row.

A build once shipped three homepages with the whole section missing because a later step
rewrote them. This runs last and stops the build instead of shipping a page with a hole in it.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = {"en": "index.html", "ar": "ar/index.html", "fr": "fr/index.html"}
missing = [lang for lang, rel in PAGES.items() if "feat-row" not in (ROOT / rel).read_text(encoding="utf-8")]
if missing:
    sys.exit("check_featured_row: FAIL - the featured row is missing from %s" % ", ".join(missing))
print("check_featured_row: ok  featured row present on all three homepages")
