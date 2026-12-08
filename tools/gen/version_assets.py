"""Give the site script a name that changes whenever its content changes.

The pages loaded /assets/site.25be5ea169.js and _headers marks /assets/site.*.js immutable for a year.
That name was a fixed string in the template, so the edge cached the file the first time it was asked
for and kept serving it: the copy in production was 12,883 bytes and had no back-arrow code, while the
real script was 27,131 bytes. Every script change since was invisible to visitors.

This step copies the current assets/site.js to assets/site.<content hash>.js and points every page at
that name, so a changed script is a new URL, and an unchanged one keeps its immutable cache.

Idempotent: the same script content always produces the same name.
"""
import hashlib
import pathlib
import re
import subprocess

SRC = pathlib.Path("assets/site.js")
REF = re.compile(r'assets/site\.[0-9a-f]{10}\.js(\?v=\d+)?')
SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/")


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES)]


def main():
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
            counts["changed"] = counts.get("changed", 0) + 1
        else:
            counts["already"] = counts.get("already", 0) + 1
    print("script name %s: %s" % (name, " ".join("%s=%d" % (k, v) for k, v in sorted(counts.items()))))


if __name__ == "__main__":
    main()
