#!/usr/bin/env python3
"""Fail the build when a page declares the same top-level name twice.

The theme bootstrap in every page's head declares a top-level `var`. A classic
script's `var` and another classic script's `const`/`let`/`class` of the same
name share the global scope, so the second script fails to parse and not one
line of it runs. That is how the play wrapper stopped working: its own
`const t` collided with the bootstrap's `var t`, the wrapper script never
executed, and the Play button opened a page that sat on its loading overlay
with an empty frame. A valid frame URL looks fine to every other check, so this
one reads the bindings themselves.

Only depth-0 declarations count: a `const` inside a function or a block is its
own scope and cannot collide.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP_DIRS = {"tools", "proto", "dist", "node_modules", ".git", "assets", "downloads", "tmpcopy"}

SCRIPT_RE = re.compile(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", re.S | re.I)
IDENT = r"[A-Za-z_$][\w$]*"
DECL_RE = re.compile(r"\b(var|let|const|class|function)\s+(" + IDENT + r")")
FOR_RE = re.compile(r"\b(var|let|const)\s+(" + IDENT + r")\s+(?:in|of)\b")


def strip_code(js: str) -> str:
    """Blank out comments, strings, templates and regexes, keeping offsets."""
    out = list(js)
    i, n = 0, len(js)
    while i < n:
        c = js[i]
        if c == "/" and i + 1 < n and js[i + 1] == "/":
            while i < n and js[i] != "\n":
                out[i] = " "; i += 1
        elif c == "/" and i + 1 < n and js[i + 1] == "*":
            out[i] = out[i + 1] = " "; i += 2
            while i + 1 < n and not (js[i] == "*" and js[i + 1] == "/"):
                if js[i] != "\n": out[i] = " "
                i += 1
            if i + 1 < n:
                out[i] = out[i + 1] = " "; i += 2
        elif c in "'\"`":
            q = c; out[i] = " "; i += 1
            while i < n:
                if js[i] == "\\":
                    out[i] = " "; 
                    if i + 1 < n: out[i + 1] = " "
                    i += 2; continue
                if js[i] == q:
                    out[i] = " "; i += 1; break
                if js[i] != "\n": out[i] = " "
                i += 1
        elif c == "/":
            # a regex literal only where an expression may start; blank it if it closes on this line
            prev = "".join(out).rstrip()[-1:] if i else ""
            if prev in "(,=:[!&|?{};" or prev == "":
                j = i + 1; ok = False
                while j < n and js[j] != "\n":
                    if js[j] == "\\": j += 2; continue
                    if js[j] == "[": 
                        while j < n and js[j] != "]": j += 1
                    elif js[j] == "/": ok = True; break
                    j += 1
                if ok:
                    for k in range(i, j + 1):
                        if js[k] != "\n": out[k] = " "
                    i = j + 1; continue
            i += 1
        else:
            i += 1
    return "".join(out)


def top_level_decls(js: str):
    """(kind, name, scope) for declarations that can bind at page level.

    scope is "top" for a declaration at depth 0, "block" for one inside a
    top-level block (a try/catch or an if), and skipped entirely inside a
    function body, where a name cannot reach the page's scope. `var` binds at
    function scope, so a var inside a top-level try block is still a page-level
    name: that is exactly how the bootstrap declared t inside try{} and broke
    the wrapper's own const t.
    """
    code = strip_code(js)
    found = []
    stack = []          # one entry per open brace/paren: True when it opens a function body
    depth = 0
    last = 0
    for m in re.finditer(r"[{}()\[\]]", code):
        seg = code[last:m.start()]
        if not any(stack):
            scope = "top" if depth == 0 else "block"
            for d in DECL_RE.finditer(seg):
                found.append((d.group(1), d.group(2), scope))
            for d in FOR_RE.finditer(seg):
                found.append((d.group(1), d.group(2), scope))
        ch = m.group(0)
        if ch in "{([":
            if ch == "{":
                prev = code[max(0, m.start() - 90):m.start()]
                is_func = bool(re.search(r"function\b[^{]*$", prev) or re.search(r"=>\s*$", prev)
                               or re.search(r"\bfunction\b[^;{}]*\)\s*$", prev))
                stack.append(is_func)
            else:
                stack.append(False)
            depth += 1
        else:
            if stack:
                stack.pop()
            depth = max(0, depth - 1)
        last = m.end()
    if not any(stack):
        scope = "top" if depth == 0 else "block"
        for d in DECL_RE.finditer(code[last:]):
            found.append((d.group(1), d.group(2), scope))
    return found


def main() -> int:
    problems = []
    pages = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in SKIP_DIRS:
            continue
        try:
            s = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if "<script" not in s:
            continue
        pages += 1
        var_names, lex_names = {}, {}
        for blk in SCRIPT_RE.finditer(s):
            for kind, name, scope in top_level_decls(blk.group(1)):
                if kind == "var":
                    var_names.setdefault(name, 0)
                    var_names[name] += 1
                elif scope == "top":
                    lex_names.setdefault(name, 0)
                    lex_names[name] += 1
        for name in sorted(set(var_names) & set(lex_names)):
            problems.append("%s: '%s' is declared with var and again with let/const/class/function" % (rel, name))
        for name, n in sorted(lex_names.items()):
            if n > 1:
                problems.append("%s: '%s' is declared %d times with let/const/class/function" % (rel, name, n))
    if problems:
        print("check_theme_bindings: FAIL (%d pages)" % pages)
        for x in problems[:40]:
            print("  " + x)
        return 1
    print("check_theme_bindings: ok  %d pages, no top-level name declared twice" % pages)
    return 0


if __name__ == "__main__":
    sys.exit(main())
