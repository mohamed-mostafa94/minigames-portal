# Known-bad files

Files that are in the repo, are wrong, and must not be used. Nothing here is deleted: an asset is
kept so a page that still points at it is visible instead of silently 404-ing. The point of the
register is that a wrong file never gets picked up by name as if it were the good one.

When you add an entry: give the path, the evidence that it is bad (bytes, hash, and what you saw),
what to use instead, and the date it was found.

---

## `assets/icons/2048-240.webp` — the broken 2048 icon (found 16 Dec 2026)

**Do not use this file.** Use `assets/icons/2048-240.v14.webp` (or `.v13.webp`, the same bytes).

| | broken | good |
|---|---|---|
| path | `assets/icons/2048-240.webp` | `assets/icons/2048-240.v13.webp` = `.v14.webp` |
| size | 4,628 bytes | 4,930 bytes |
| md5 | `4cf3f9c7da5736368b392e4968d12f75` | `855586697855dc2a2b7261db8ed8d834` |
| git blob | `fda8c23ae7e83f0a87eb77d4f12d3ab73a01f8b1` | `fa20748ae510fe3972d1a04476ccce674d2f3324` |
| pixels | RGB, **no alpha channel at all** — every pixel opaque, background `rgb(62,46,133)` (purple) | RGBA, transparent background, corner pixel `(0,0,0,0)` |

The purple box is what a reader sees instead of the icon: with no alpha the transparent tile becomes
an opaque square.

**How it was caught:** building the `2048-240.v14.webp` change on 16 Dec 2026, the patch could not
carry the binary, so the file was copied by name. Copying `2048-240.webp` produced
`git hash-object` = `fda8c23a…`, but the patch's index line expected `fa20748ae5…`. The hashes did
not match, the copy was wrong, and the right source turned out to be `2048-240.v13.webp`. Without
that comparison the deploy would have shipped the broken icon under a fresh name — the exact failure
the new name was meant to fix.

**Where it is referenced:** nowhere in the live site. Checked every `.html` file outside the build
output (`dist/`, `tmpcopy/`): zero references. The 2048 game pages point at `2048-240.v14.webp`, and
the home card points at `2048-240.v12.webp` (RGBA, healthy, kept on purpose — Main, 16 Dec 2026: the
colour difference between v12 and v14 is not visible and the home page is not worth the risk).

**Same trap elsewhere:** any plain `/assets/` name can be the old broken build of a versioned file.
Before copying a plain name as the source of a new version, compare `git hash-object` against the
hash the change expects.

---

## A redirect rule that points a build tree at `/` breaks the iframe that frames it (16 Dec 2026)

**What happened.** Three rules added on 16 Dec 2026 01:59 (commit `8ffa35562d`) sent the Godot build
trees to the home page:

    /from-box-games/jawahir/build-v1/*      / 301
    /from-box-games/owned-sudoku/build-v1/* / 301
    /from-box-games/snake-classic/build/*   / 301

`/game/box-games-jawahir/` and `/game/box-games-sudoku/` frame exactly those paths. A 301 does not
fail the frame - it loads the home page **inside** it. The game never started, and what a reader saw
looked like a broken game, not a redirect. Removed in `927160bd3d`.

**The rule.** Before a `_redirects` rule closes a path, check whether an iframe, a poster, a
stylesheet or a fetch points at it. A path that only exists to be framed is a path visitors must be
able to load. The redirect that hides an internal tree also hides the working game.

**And the corollary for measuring:** a missing file and a redirected file look the same in a browser
(a page appears either way). The measurement that separates them is the status code, not the render.

## A local server is not the site, so a local failure is not proof the build is broken (16 Dec 2026)

The same morning, the same outage was first diagnosed as "the build folders are missing
`index.wasm`". The reasoning was sound and the local reproduction worked: copy `shared/index.wasm`
next to the `.pck` and the game boots. But `from-box-games/jawahir/build-v1/index.html` already
rewrites its own wasm request to `/shared/index.wasm.br`, and a local `python3 -m http.server` has no
`/shared/` - so the local run could only ever fail, and adding the file locally could only ever
"fix" it. On the live host the same URL answers `200`, `application/wasm`, `content-encoding: br`.

**The rule.** "The file is missing" is a claim about the server, so check it on the server. A local
run proves what a local run does. When a local reproduction and the live host disagree, the live
host is the evidence and the local environment is the suspect.
