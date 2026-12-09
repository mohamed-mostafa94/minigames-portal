#!/usr/bin/env python3
"""Fail the build if a second pass of the content applier changes any page.

The applier once re-applied block rows on every build, so pages grew a section per deploy and the
word count went up as the page got worse. This check is the class-level guard: apply the batches
again over the freshly built pages and require that nothing changes. A page that moves here is a
row that is not idempotent, and it stops the build rather than shipping.
"""
import hashlib
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"


def digest():
    out = {}
    for pat in ("game/*/index.html", "ar/game/*/index.html", "fr/game/*/index.html"):
        for p in ROOT.glob(pat):
            out[str(p.relative_to(ROOT))] = hashlib.sha256(p.read_bytes()).hexdigest()
    return out


def main():
    before = digest()
    subprocess.run([sys.executable, str(GEN / "apply_content_batches.py")],
                   capture_output=True, text=True, check=True)
    after = digest()
    moved = [k for k in before if before[k] != after.get(k)]
    print("check_applier_idempotent: %d pages, %d changed on a second pass" % (len(before), len(moved)))
    for k in moved[:10]:
        print("  " + k)
    if moved:
        sys.exit(1)


if __name__ == "__main__":
    main()
