# Writer copy on hold

A finished article that is not ready to publish, kept here so `tools/gen/apply_writer_copy.py`
cannot pick it up: that step reads `tools/gen/writer/*.md` only, so a file in this directory is
inert on every build.

snake-2026.md: written and measured (EN 1,439 / AR 1,466 / FR 1,465 words in the article block)
against `/game/snake-2026/`, held because `/game/snake/` and `/game/snake-2026/` are the same game
on two different builds and one of those URLs may be redirected. If `/game/snake-2026/` stays,
move the file back into `tools/gen/writer/` and run
`python3 tools/gen/apply_writer_copy.py --only snake-2026`. Its screenshots are already in
`assets/play/snake-2026-1..3.webp` and the article references them.
