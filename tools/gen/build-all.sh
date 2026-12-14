#!/bin/sh
# The only way a page reaches production.
#
# Every fix this site has needed twice was fixed once on the built HTML and then undone by
# a rebuild. This script is the rebuild: it runs the passes in the order that makes them
# compose, prints what each one changed, and finishes with the gate (verify.py). A non-zero
# exit means the tree must not ship.
#
#   sh tools/gen/build-all.sh              # run every pass, then the gate
#   sh tools/gen/build-all.sh --verify     # gate only (fast; what CI should run)
#   sh tools/gen/build-all.sh --dry        # passes that support it report only, no writes
#
# Wire it as the Cloudflare Pages build command, so a push that skips it cannot deploy:
#   build command: sh tools/gen/build-all.sh
#   output dir:    /
#
# "changed 0" is not success. A pass that reports zero on a tree it is supposed to touch is
# printed as SUSPECT: either there was nothing to do or the pass is not running.

set -u
cd "$(dirname "$0")/../.." || exit 1
ROOT=$(pwd)
VERIFY_ONLY=0
DRY=0
for a in "$@"; do
  case "$a" in
    --verify) VERIFY_ONLY=1 ;;
    --dry) DRY=1 ;;
  esac
done

MANIFEST=${MANIFEST:-/tmp/build-all-manifest.txt}
: > "$MANIFEST"
FAILED=0
SUSPECT=0

run_pass() {                 # run_pass <name> <zero-is-suspect: yes|no> <command...>
  name=$1; zero=$2; shift 2
  if [ "$DRY" = "1" ] && [ "$name" != "controls" ]; then
    :
  fi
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

if [ "$VERIFY_ONLY" = "0" ]; then
  echo "build-all: $ROOT"
  echo ""

  # 1. Frames first: every later pass rewrites page text, this one rewrites the player box.
  run_pass playerfit   yes python3 tools/gen/player_fit.py --all
  run_pass frames-css  yes python3 tools/gen/apply_fixes.py

  # 2. Listing text, in order: drop repeats, then put the right intro back, then clamp.
  if [ "$DRY" = "1" ]; then
    run_pass dedupe      no  python3 tools/gen/dedupe_catprose.py
    run_pass intros      no  python3 tools/gen/restore_intro.py
    run_pass tag-intro   no  python3 tools/gen/tag_intro_from_body.py
  else
    run_pass dedupe      yes python3 tools/gen/dedupe_catprose.py --apply
    run_pass intros      yes python3 tools/gen/restore_intro.py --apply
    run_pass tag-intro   yes python3 tools/gen/tag_intro_from_body.py --apply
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

  echo ""
fi

# 5. The gate. Nothing ships unless every invariant passes.
echo "gate:"
python3 tools/gen/verify.py || FAILED=1

echo ""
if [ $FAILED -ne 0 ]; then
  echo "build-all: STOP - a pass failed or the gate failed. Do not deploy this tree."
  exit 1
fi
if [ $SUSPECT -ne 0 ]; then
  echo "build-all: gate passed, but a pass reported zero changes. Look at the manifest before deploying."
  echo "manifest: $MANIFEST"
  exit 0
fi
if [ "$VERIFY_ONLY" = "1" ]; then
  echo "build-all --verify: the gate passed (no pass was run)."
else
  echo "build-all: every pass ran and the gate passed."
fi
echo "manifest: $MANIFEST"
exit 0
