#!/bin/sh
# The only way a page reaches production.
#
# Every fix this site has needed twice was fixed once on the built HTML and then undone by a
# rebuild - or made one step bigger by a step that appended instead of replacing. So this
# script is not "the recommended path", it is the path: it runs the passes in order, prints
# what each one changed, runs the whole thing a SECOND time to prove the build is a build, and
# finishes with the gate. Any non-zero exit means the tree must not ship.
#
#   sh tools/gen/build-all.sh              # passes, idempotency test, gate
#   sh tools/gen/build-all.sh --verify     # gate only (fast; what CI should run)
#   sh tools/gen/build-all.sh --dry        # report only, no writes
#   sh tools/gen/build-all.sh --once       # skip the second run (faster, weaker)
#
# Wire it as the Cloudflare Pages build command, so a push that skips it cannot deploy:
#   build command: sh tools/gen/build-all.sh
#
# "changed 0" on the SECOND run is success. "changed 0" on the first run is SUSPECT: either
# there was nothing to do or the pass is not running.

set -u
cd "$(dirname "$0")/../.." || exit 1
ROOT=$(pwd)
VERIFY_ONLY=0
DRY=0
ONCE=0
for a in "$@"; do
  case "$a" in
    --verify) VERIFY_ONLY=1 ;;
    --dry) DRY=1 ;;
    --once) ONCE=1 ;;
  esac
done

MANIFEST=${MANIFEST:-/tmp/build-all-manifest.txt}
: > "$MANIFEST"
FAILED=0
SUSPECT=0

run_pass() {                 # run_pass <name> <zero-is-suspect: yes|no> <command...>
  name=$1; zero=$2; shift 2
  out=$("$@" 2>&1)
  rc=$?
  last=$(printf '%s\n' "$out" | tail -1)
  status=ok
  [ $rc -ne 0 ] && { status=FAILED; FAILED=1; }
  printf '%-14s %-7s %s\n' "$name" "$status" "$last"
  printf '%s\t%s\t%s\n' "$name" "$status" "$last" >> "$MANIFEST"
  if [ $rc -ne 0 ]; then
    printf '%s\n' "$out" | tail -15
  elif [ "$zero" = "yes" ]; then
    case "$last" in
      *" 0 page"*|*" 0 file"*|*": 0 "*) printf '%-14s %-7s %s\n' "$name" "SUSPECT" "reported zero changes - check it actually ran"; SUSPECT=1 ;;
    esac
  fi
}

passes() {
  # 1. Frames first: later passes rewrite text, this one rewrites the player box.
  run_pass playerfit   yes python3 tools/gen/player_fit.py --all
  run_pass frames-css  yes python3 tools/gen/apply_fixes.py

  # 2. Listing prose. apply_list_page_bodies removes every old prose section before it writes
  #    the new one; before that fix it removed one and added one, so each run added a copy.
  if [ "$DRY" = "1" ]; then
    run_pass intros      no  python3 tools/gen/restore_intro.py

    run_pass art-prose   no  python3 tools/gen/strip_art_prose.py --check
    run_pass dedupe      no  python3 tools/gen/dedupe_catprose.py
  else
    # apply_list_page_bodies.py is a one-time migration, not a build pass: it takes whatever
    # paragraph currently opens the page as its lead, and tag_intro_from_body then moves a
    # different one there, so the two trade the first paragraph on every run. Run it by hand
    # when a page needs its body rebuilt; it is out of the build until it has a fixed point.
    run_pass intros      yes python3 tools/gen/restore_intro.py --apply
    # tag_intro_from_body.py is a migration too: it moves "the first paragraph of the body" to
    # the top, and after that run the first paragraph of the body is a different one, so it
    # moves a different sentence up on every build. Out of the build until the tag intro has a
    # fixed source instead of "whichever paragraph is first today".
    run_pass art-prose   no  python3 tools/gen/strip_art_prose.py
    # dedupe is the last prose pass on purpose: whatever the passes above repeat, this takes
    # out before the gate sees it (Main, 14 Dec 2026 10:47)
    run_pass dedupe      yes python3 tools/gen/dedupe_catprose.py --apply
    # a sentence repeated inside two paragraphs is the same harm one level down
    run_pass sentences   yes python3 tools/gen/dedupe_sentences.py
  fi
  run_pass readmore    yes python3 tools/gen/apply_readmore.py

  # 3. Game pages: one how-to section, then the publisher's own Controls text.
  run_pass howto       no  python3 tools/gen/merge_howto.py
  run_pass controls    no  python3 tools/gen/controls_from_source.py --all

  # 4. Robots from the block - the step whose absence let a noindex page serve index,follow.
  if [ "$DRY" = "1" ]; then
    run_pass robots      no  python3 tools/gen/apply_robots.py --check
  else
    run_pass robots      no  python3 tools/gen/apply_robots.py
  fi

  # 5. Card URLs carry their own content. /assets/*.webp is immutable for a year, so a
  #    replaced card at a fixed path is invisible to every browser that already saw it
  #    (Mohamed, 20 Dec 2026: three new cards, no visible change). Stamping the URL with
  #    the file's sha1 makes a new file a new URL, and an unchanged file keeps its own.
  #    Idempotent by construction: the stamp is the file's hash, not a counter.
  #    A language page takes <slug>-<lang>.webp when that cover exists (Saladin has an
  #    Arabic cover and an English one), so the swap runs before the stamp, not after.
  run_pass lang-cards  no  python3 tools/gen/apply_lang_cards.py
  run_pass cards       no  python3 tools/gen/stamp_card_versions.py

  # 6. PlayGama in front of the third-party catalogue (Mohamed, 20 Dec 2026: the ads deal
  #    rides on it). Order only: the owner's own games keep the lead they already have,
  #    every tile that was on a page stays on it, and no game page is opened by this pass.
  run_pass playgama     no  python3 tools/gen/prioritize_playgama.py

  # 7. The front page is the owner's eight and then PlayGama, to the same 146 tiles it already
  #    carried, each shelf keeping its own category so a heading never lies about what is under
  #    it. Runs after the order pass: it rewrites shelf contents from the registry, not from
  #    whatever the last pass left behind.
  run_pass home-fill    no  python3 tools/gen/home_playgama_fill.py
}

if [ "$VERIFY_ONLY" = "0" ]; then
  echo "build-all: $ROOT"
  echo ""
  echo "run 1:"
  passes

  if [ "$DRY" = "0" ] && [ "$ONCE" = "0" ]; then
    echo ""
    echo "run 2 (idempotency: the same tree, no edits in between):"
    find . -name index.html -not -path './.git/*' -exec md5sum {} + | sort -k2 > /tmp/build-all-pass1.md5
    passes
    md5sum -c /tmp/build-all-pass1.md5 2>/dev/null | grep -v ': OK$' > /tmp/build-all-pass2.diff
    if [ -s /tmp/build-all-pass2.diff ]; then
      echo ""
      echo "IDEMPOTENCY FAILED: a second run with no edits changed the tree."
      echo "A build that is not a build grows the same defect on every deploy."
      head -10 /tmp/build-all-pass2.diff
      echo "  ... $(wc -l < /tmp/build-all-pass2.diff) file(s) changed on the second run"
      FAILED=1
    else
      echo "idempotency: the second run changed nothing."
    fi
  fi
  echo ""
fi

echo "gate:"
python3 tools/gen/verify.py || FAILED=1

echo ""
if [ $FAILED -ne 0 ]; then
  echo "build-all: STOP - a pass failed, the build is not idempotent, or the gate failed. Do not deploy this tree."
  exit 1
fi
if [ $SUSPECT -ne 0 ]; then
  echo "build-all: gate passed, but a pass reported zero changes on run 1. Read the manifest before deploying."
  echo "manifest: $MANIFEST"
  exit 0
fi
if [ "$VERIFY_ONLY" = "1" ]; then
  echo "build-all --verify: the gate passed (no pass was run)."
else
  echo "build-all: every pass ran, the build is idempotent, and the gate passed."
fi
echo "manifest: $MANIFEST"
exit 0
