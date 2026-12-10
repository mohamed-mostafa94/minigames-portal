# check_page_layers.py

A page can be published straight from the template, before `b2.py` and the fix steps have
run on it. It still renders, so nothing catches it: `super-bike-racing` shipped that way on
2026-12-10 and looked broken. This checker is the gate for that.

```
python3 tools/gen/check_page_layers.py game/snake/index.html      # one page
python3 tools/gen/check_page_layers.py game/ ar/game/ fr/game/    # folders, walked for index.html
python3 tools/gen/check_page_layers.py --all                      # every game page in the tree
```

It prints one JSON object on stdout: `{"checked": N, "passed": N, "warned": N, "failed": [...]}`.
`--quiet` drops the per-page warnings on stderr. `--catalogue tools/gen/catalogue.json` also
fails a page whose slug is not in the catalogue (no rebuild ever touches it). `--require-crumbs`
adds the breadcrumb layer, for a tree that has it.

Exit codes:

- `0` every page checked passed. Publish.
- `1` at least one page failed. Read `failed[]` in the JSON. Do not publish.
- `2` the tool itself could not run: no pages given, a path that does not exist, a file it
  could not read. This is not a page problem, so do not report it as one.

Standard library only, one file, no imports from the rest of the repository: it can check a
single page on its own.
