"""Give every script and stylesheet a URL that changes whenever its content changes.

Two halves, one rule: the URL of a local .js or .css file carries a fingerprint of that
file's bytes, so a changed file is a new URL and an unchanged one keeps its cache.

  The site bundle gets a new filename: assets/site.js is copied to
  assets/site.<sha1[:10]>.js and every page points at that name.
  Every other local script and stylesheet keeps its name and carries ?v=<sha1[:10]>,
  which is what proto/*-app.js and site.css need because their names never change.

A hand-incremented number in the query is the fault this replaces: ?v=69 on
battle-app.js survived several builds that changed the script, so visitors kept the old
file from the edge and reviewers saw a build that was not the one on disk.


The pages loaded /assets/site.25be5ea169.js and _headers marks /assets/site.*.js immutable for a year.
That name was a fixed string in the template, so the edge cached the file the first time it was asked
for and kept serving it: the copy in production was 12,883 bytes and had no back-arrow code, while the
real script was 27,131 bytes. Every script change since was invisible to visitors.

This step copies the current assets/site.js to assets/site.<content hash>.js and points every page at
that name, so a changed script is a new URL, and an unchanged one keeps its immutable cache.

Idempotent: the same script content always produces the same name.
"""
import hashlib
import os
import pathlib
import re
import subprocess

SRC = pathlib.Path("assets/site.js")
# The bundle's own name carries its hash; any query on it is noise, and a query written as a
# hash (not a number) used to survive the rewrite and land twice in the URL
# (site.65fa2d8732.jsccc1ab, 16 Dec 2026). Match both forms so neither survives.
REF = re.compile(r'assets/site(?:\.[0-9a-f]{10})?\.js(?:\?v=[0-9a-f]+)?')
SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/")


# Every local script and stylesheet reference on a page: relative, root-relative, with or
# without a query. Group 1 is the part before the name, 2 the name, 3 any query.
ASSET_REF = re.compile(r'(\b(?:src|href)=")([^":]+?\.(?:js|css|webp|png|jpg|jpeg|svg))(?:\?[^"]*)?(")')
# A responsive image names its candidates in srcset, as "URL descriptor, URL descriptor".
# ASSET_REF only sees a src= or href= attribute, so before 19 Dec 2026 every srcset
# candidate kept a bare URL: 631 of them on the home page alone, and a changed candidate
# stayed at the edge under its old URL. Same rule, applied to each candidate.
SRCSET_ATTR = re.compile(r'(srcset=")([^"]*)(")')
SKIP_DIRS = ("dist/", "tools/", "node_modules/", "tmpcopy/")


def asset_hash(name):
    f = pathlib.Path(name)
    if not f.is_file():
        return None
    return hashlib.sha1(f.read_bytes()).hexdigest()[:10]


def resolve(page, ref):
    """The file on disk a page's reference points at, or None when it is not ours to touch."""
    if ref.startswith(("http://", "https://", "//", "data:", "mailto:")):
        return None
    if ref.startswith("/"):
        p = pathlib.Path(ref.lstrip("/"))
    else:
        p = pathlib.Path(os.path.normpath(os.path.join(os.path.dirname(page), ref)))
    s = str(p)
    if s.startswith("..") or s.startswith(SKIP_DIRS):
        return None
    return s


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    # git ls-files also lists pages deleted from the tree but not yet staged, so a
    # removed game would crash the pass; only files that exist are ours to rewrite.
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES) and pathlib.Path(f).is_file()]


def main():
    # 1. The site bundle keeps its content in its filename, because _headers marks
    #    /assets/site.*.js immutable for a year.
    data = SRC.read_bytes()
    name = "assets/site.%s.js" % hashlib.sha1(data).hexdigest()[:10]
    target = pathlib.Path(name)
    if not target.exists():
        target.write_bytes(data)
        print("bundle written: %s (%d bytes)" % (name, len(data)))
    counts = {}
    for f in html_files():
        p = pathlib.Path(f)
        s = p.read_text(encoding="utf-8")
        new = REF.sub(name, s)
        if new != s:
            p.write_text(new, encoding="utf-8")
            counts["bundle"] = counts.get("bundle", 0) + 1

    # 2. Every local script and stylesheet carries ?v=<hash of its own bytes>, so a
    #    changed file is a new URL whatever its name does.
    refs = {}
    missed = set()
    for f in html_files():
        p = pathlib.Path(f)
        s = p.read_text(encoding="utf-8")

        def sub(m):
            ref = m.group(2)
            disk = resolve(f, ref)
            if disk is None:
                return m.group(0)
            h = asset_hash(disk)
            if h is None:
                missed.add(ref)
                return m.group(0)
            refs[disk] = h
            # The site bundle's name already is its fingerprint and _headers caches it immutable;
            # a query on top of it is what produced the doubled fingerprint. Leave it bare.
            if re.search(r"(^|/)site\.[0-9a-f]{10}\.js$", disk):
                return "%s%s%s" % (m.group(1), ref, m.group(3))
            return "%s%s?v=%s%s" % (m.group(1), ref, h, m.group(3))

        def sub_set(m):
            out = []
            for cand in m.group(2).split(","):
                parts = cand.strip().split(None, 1)
                if not parts:
                    continue
                url, desc = parts[0], (" " + parts[1]) if len(parts) > 1 else ""
                if url.startswith(("http://", "https://", "//", "data:", "mailto:")):
                    out.append(url + desc)
                    continue
                disk = resolve(f, url.split("?")[0])
                h = asset_hash(disk) if disk else None
                if h is None or re.search(r"(^|/)site\.[0-9a-f]{10}\.js$", disk):
                    out.append(url.split("?")[0] + desc)
                    continue
                refs[disk] = h
                out.append("%s?v=%s%s" % (url.split("?")[0], h, desc))
            return m.group(1) + ", ".join(out) + m.group(3)

        new = ASSET_REF.sub(sub, s)
        withsets = SRCSET_ATTR.sub(sub_set, new)
        if withsets != s:
            p.write_text(withsets, encoding="utf-8")
            if withsets != new:
                counts["srcset"] = counts.get("srcset", 0) + 1
            if new != s:
                counts["query"] = counts.get("query", 0) + 1
    print("fingerprints: %d files, %d html rewritten, %d unresolved refs%s"
          % (len(refs), len(html_files()), len(missed),
             (": " + ", ".join(sorted(missed)[:5])) if missed else ""))
    print("  " + " ".join("%s=%d" % (k, v) for k, v in sorted(counts.items())))


if __name__ == "__main__":
    main()
