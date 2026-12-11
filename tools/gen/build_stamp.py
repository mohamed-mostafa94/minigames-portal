"""A date for generated files that does not change when the clock does.

A wall-clock date in generated output means the tree can never be rebuilt to
the same bytes twice: run the pipeline tomorrow and every stamped file differs,
even though nothing about the site changed. Everything here derives from the
repository instead, so a rebuild of the same commit gives the same bytes.

Rule: no `datetime.now()`, no `date.today()`, no `time.time()` in anything that
writes a file the pipeline owns.
"""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def build_date() -> str:
    """The date of the commit being built, YYYY-MM-DD.

    Falls back to a fixed string when git is unavailable, because a wrong date
    that never changes is still reproducible and a today() never is.
    """
    try:
        out = subprocess.run(["git", "-C", str(ROOT), "log", "-1", "--format=%cd", "--date=short"],
                             capture_output=True, text=True, timeout=10)
        stamp = out.stdout.strip()
        if out.returncode == 0 and len(stamp) == 10:
            return stamp
    except Exception:
        pass
    return "2026-12-11"
