#!/usr/bin/env python3
"""No page may publish with less text than the one it replaces.

Main, 16 Dec 2026: a full build changed 4,120 pages, 953 of them with fewer words, and
nothing in the build said so. A page that loses its own prose is the worst outcome this
repo can ship - it hands Google a thinner page than the one already indexed.

The comparison is the working tree against HEAD, page by page:
  * words: the visible text with scripts and styles removed. A page below 95% of its
    committed word count fails the build and is named with both numbers.
  * title: a changed <title> fails too, unless the page is new (no HEAD version). Titles
    are frozen for the SEO batches, so a build must never move one on its own.

Run last, after every step that writes pages. Exit 0 when nothing lost text, 1 otherwise.
Nothing here rewrites a page.
"""
import html
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
FLOOR = 0.95
SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/", "dist/")
ALLOW = pathlib.Path(__file__).resolve().parent / "link_loss_allow.txt"
TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
# Main, 16 Dec 2026: the game-list blocks are internal links, not decoration. A page that
# loses one loses a path a crawler walks, which costs more than the words do. Count every
# internal href (root-relative or on our own host) and fail on any decrease.
LINK = re.compile(r'href="(?:https?://boxgames\.online)?(/[^"#?]*)"', re.I)
SCRIPT = re.compile(r"<script.*?</script>|<style.*?</style>", re.S | re.I)


def words(text):
    text = SCRIPT.sub(" ", text)
    return len(re.findall(r"\S+", re.sub(r"<[^>]+>", " ", text)))


def title(text):
    m = TITLE.search(text)
    if not m:
        return ""
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1)))).strip()


def changed_pages():
    out = subprocess.run(["git", "diff", "--name-only", "HEAD", "--", "*.html"],
                         capture_output=True, text=True, cwd=str(ROOT)).stdout
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES)]


def head_text(path):
    r = subprocess.run(["git", "show", "HEAD:" + path], capture_output=True, text=True, cwd=str(ROOT))
    return r.stdout if r.returncode == 0 else None


def allowances():
    """Pages where fewer internal links is the fix. path -> reason."""
    out = {}
    if ALLOW.is_file():
        for line in ALLOW.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            path, _, reason = line.partition("|")
            out[path.strip()] = reason.strip()
    return out


def main():
    lost, retitled, unlinked, compared = [], [], [], 0
    allow = allowances()
    honoured = []
    for path in changed_pages():
        old = head_text(path)
        if old is None:
            continue
        f = ROOT / path
        if not f.is_file():
            continue
        new = f.read_text(encoding="utf-8", errors="ignore")
        compared += 1
        wo, wn = words(old), words(new)
        if wo and wn < wo * FLOOR:
            lost.append((path, wo, wn, round(100.0 * (wo - wn) / wo, 1)))
        if title(old) != title(new):
            retitled.append((path, title(old)[:60], title(new)[:60]))
        lo, ln = len(set(LINK.findall(old))), len(set(LINK.findall(new)))
        if ln < lo:
            if path in allow:
                honoured.append((path, lo, ln, allow[path]))
            else:
                unlinked.append((path, lo, ln))
    if lost:
        print("check_content_loss: %d page(s) lost more than %d%% of their words"
              % (len(lost), round((1 - FLOOR) * 100)))
        for p, wo, wn, pct in sorted(lost, key=lambda x: -x[3])[:20]:
            print("  %s  %d -> %d  (-%s%%)" % (p, wo, wn, pct))
    if retitled:
        print("check_content_loss: %d page(s) had their title changed" % len(retitled))
        for p, a, b in retitled[:10]:
            print("  %s  %r -> %r" % (p, a, b))
    if honoured:
        print("check_content_loss: %d page(s) allowed to carry fewer links" % len(honoured))
        for p, lo, ln, why in honoured:
            print("  %s  %d -> %d  (%s)" % (p, lo, ln, why))
    if unlinked:
        print("check_content_loss: %d page(s) lost internal links" % len(unlinked))
        for p, lo, ln in sorted(unlinked, key=lambda x: x[1] - x[2], reverse=True)[:20]:
            print("  %s  %d -> %d internal links" % (p, lo, ln))
    if lost or retitled or unlinked:
        return 1
    print("check_content_loss: %d page(s) compared, none lost text or internal links, no title moved" % compared)
    return 0


if __name__ == "__main__":
    sys.exit(main())
