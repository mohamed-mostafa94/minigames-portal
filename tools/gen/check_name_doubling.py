#!/usr/bin/env python3
"""Fail the build when a game page opens with its own name written twice in a row."""
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.exit(subprocess.call([sys.executable, str(HERE / "name_doubling.py"), "--check"]))
