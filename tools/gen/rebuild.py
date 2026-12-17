#!/usr/bin/env python3
"""Build the site from the tree it is in.

This replaces the old rebuild, which regenerated every page from a content commit named in
b2.py. That commit (1d6ea839) was never pushed and exists nowhere: the repository could not
rebuild itself at all, and a rebuild replaced the tree with a four-day-old page shape. b2.py
is retired and is not run by anything.

The steps below are the retired pipeline's, filtered by measurement rather than by name: each
of the 156 old steps was run against this tree on its own and its diff read. A step whose
diff only rewrote text already present was left out - the tree already has that behaviour and
re-running it would rewrite 1,500 pages for nothing. A step whose diff added something that
was not there is kept, because that is a fix this tree is missing.

    python3 tools/gen/rebuild.py            # run the pipeline
    python3 tools/gen/rebuild.py --list     # print the step list, run nothing

EXCLUDED ON PURPOSE

    fix_footer_legal.py   On about/index.html it deletes the Contact link, and on the Arabic
                          pages it writes the brand back as "Box Games", undoing the Arabic
                          wordmark. Do not put it back without fixing those two things.

    fix_brand_latin.py    It rewrites the brand to Latin on every Arabic page (measured: 509
                          pages), which is the opposite of the owner's instruction that the
                          Arabic interface says its brand in Arabic. Excluded for that reason.

    fix_genre_and_tiles.py
                          Nothing runs it, and its third step must not be run: it sets the
                          /games/ chip from the number of game directories (491), which counts
                          pages /games/ does not link to (wiggly-whirl), while
                          fix_game_counts.py counts the listing's own cards (490). Two numbers
                          for one thing is the bug that step would reintroduce. Its genre step
                          is superseded by fix_genre_categories.py. Remove it in the next
                          cleanup; do not run it before that.

Acceptance: running it twice leaves the tree byte-identical.
"""
import subprocess
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
STEPS = [
    # Main, 16 Dec 2026: a catalogue row missing name or title stopped three repair steps with
    # KeyError. The gap is data, so it is caught first and named, before anything is written.
    "check_catalogue_fields.py",
    # The model: one canonical skeleton per language, named-field rows, drawer counts from
    # catalogue.json, and a gate that refuses any page that would lose a word.
    "unify_all.py",
    # The language switcher is a content field now, but the step stays as a guard: unifying on
    # one canonical page is exactly the mistake that pointed 1,404 switchers at 2048.
    "fix_lang_switcher.py",
    "add_bottom_bar.py",
    "fix_bnav.py",
    # The steps whose effect this tree is missing, in their original order.
    "fix_own_first.py",
    "build_arrowmiz_page.py",
    "build_own_section.py",
    "build_product_pages.py",
    "make_tiles.py",
    "fix_home_og.py",
    "og_cards.py",
    "build_tag.py",
    "build_computer.py",
    "fix_lang_links.py",
    "add_live_slugs.py",
    "fix_kw_rows.py",
    "fix_ar_retitle.py",
    "apply_writer_copy.py",
    "fix_ar_titles.py",
    "fix_title_en_name.py",
    "fix_load_hints.py",
    "og_cards.py",
    "fix_share_card.py",
    "themeify.py",
    "fix_theme_blocks.py",
    "fix_theme_footer.py",
    "fix_hdr_mark.py",
    "fix_cards_link.py",
    "fix_head_weight.py",
    "fix_critical_css.py",
    "fix_arrowmiz_poster.py",
    "fix_day_frame.py",
    "add_info_table.py",
    "add_crumbs.py",
    "add_table_facts.py",
    "dedupe_facts_strip.py",
    "fix_card_icons.py",
    "restore_card_art_live.py",
    "fix_listing_chrome.py",
    # Last, so it validates what every other step produced: a block that is not
    # JSON is structured data Google never reads.
    "dedupe_home_cards.py",
    # The peer's visitor rating control. Their step, run here so a rebuild keeps it
    # instead of regenerating it away; it only inserts a placeholder and a script tag.
    "add_ratings.py",
    "remove_rating_widget.py",
    # Player controls inside the frame, the mute button wired, a two-column desktop stage.
    "fix_player_ux.py",
    # A game the allowance file marks desktop says so before the frame loads: a fixed line
    # above the stage and a coarse-pointer gate on the poster button. Inert where absent.
    "fix_kb_gate.py",
    # The owned-game page is its own template: no duplicate fact table, working icons.
    "fix_own_template.py",
    "fix_ld_json.py",
    # A game the catalogue puts in two categories says so in its structured data: genre is the
    # list of the site's own category labels, read from the catalogue, so a game added to a
    # second shelf comes out right without an edit.
    "fix_genre_categories.py",
    # No page claims a Google Play build unless it links to one.
    "drop_play_claim.py",
    # A game page nobody links to is a dead page: the tile files the cards point at, then the
    # card itself on every listing and in the search index, then the numbers over the grids.
    # add_games.py is retired: it looked for the old icard markup and crashed on every run.
    "new_game_tiles.py",
    "add_listing_cards.py",
    # Main, 17 Dec 2026: the home grid order lived in a script that ran once, by hand, on the
    # English page only, so the three languages held three different orders. Wired here, and
    # push.sh refuses a tree whose home order disagrees with reorder_home.py.
    "reorder_home.py",
    # A card is a claim that a game is live: this takes the card off any row the registry does
    # not call published (rejected, removed, held). Non-fatal on purpose - Main, 17 Dec 2026:
    # a generator must never block a push.
    "fix_unpublished_cards.py",
    "fix_game_counts.py",
    # The number in a category heading is counted from that page's own grid, in words, three
    # languages. It went stale on five of six categories by 16 Dec 2026 because it was typed by
    # hand; this step keeps it true after every batch of cards.
    "category_counts.py",
    # One card per game per grid: a duplicate card inflates every count taken from the page.
    "card_dup_guard.py",
    # A card whose icon 404s is a game with no picture: the icon is a condition of publishing.
    "icon_gate.py",
    # The PC-only badge and the noscript fallback links are both generated facts: the class
    # comes from control-allowance.tsv, the href has to be absolute to work from a shelf URL.
    "fix_kb_badge.py",
    "fix_noscript_hrefs.py",
    # Links that go nowhere: similar-game cards for games the catalogue no longer holds,
    # language-prefixed /shared and asset paths, and icon extensions the file does not have.
    "fix_dead_links.py",
    # A page without the palette block renders the dark fallback in both themes.
    "fix_theme_vars.py",
    # The chip fade is the page colour, and a card shows the icon the listing shows.
    "fix_chip_fade.py",
    "fix_icon_version_match.py",
    # The page shape is one shape: header 50, one footer column, a chip bar on the game
    # pages, and the Cards link. Last, so a page the build just created comes out in it
    # instead of waiting for a second hand pass.
    "unify_a.py",
    # One <main> container on every page: the hook shared styling hangs on.
    "unify_main.py",
    # The poster's own logo. add_poster_logo.py inserted it once but is not in this list, so
    # 267 pages a later step rebuilt came back without it. This fills the gap every build.
    "restore_poster_logo.py",
    # unify_all bakes the canonical page's <body> fields into every page, so data-ar and
    # data-fr end up pointing at 2048 on 1,401 pages. fix_lang_switcher repairs the visible
    # switcher, the hreflang links and the canonical, but not these two attributes. This runs
    # last so the attributes are correct whatever any earlier step rewrote.
    "fix_i18n_data.py",
    # unify_all also bakes the canonical page's stage style, so --posr says 1600/1200 on a
    # page whose poster file is 800x500 and the frame crops it. This reads the real poster
    # and corrects a --posr that is already there; it never adds one.
    "fix_poster_ratio.py",
    # Main, 14 Dec 2026: the game's name above its information table on every game page, and a
    # place for the game's own video under the game - a place that exists only where a video
    # exists, so a page without one is not touched at all. Both are idempotent.
    "fix_title_before_table.py",
    "add_video_slot.py",
    # Main, 16 Dec 2026: a ?v= that is not the hash of the file it points at serves visitors the
    # copy the edge cached under that URL. 10,350 of 12,347 refs were stale, which is how a fixed
    # page kept looking unfixed. The fingerprints are generated here, last, and the gate below
    # fails the build if any ref still disagrees with its file.
    # Main, 16 Dec 2026: the build may not publish a page with less text than the one it
    # replaces, and may not move a frozen title. Checked against HEAD, last, before the
    # fingerprints are stamped.
    # Pages whose source is thinner than the live page are left untouched and named, then the
    # gate below proves nothing thinner is left to publish.
    # Main, 16 Dec 2026: every game page shows a real screenshot of the game. Two pages went
    # live without one because add_figures.py never ran for them.
    # Main, 16 Dec 2026: the exclusion lists must hold for the whole tree, not only for the
    # pages the build happens to touch. A held or excluded slug that is indexable fails here.
    # Main, 16 Dec 2026: the keyboard gate is one block injected everywhere it is needed, not
    # a hand copy on every keyboard-only page.
    # Main, 16 Dec 2026: the pre-push half of the image check. A page that names an asset the
    # tree does not have fails here; whether the live host serves it is scan_images_live.py.
    # Main, 16 Dec 2026: a page may only say what its own source file says. A new game shipped
    # with the donor shell's FAQ and JSON-LD; this refuses it, for the pages this build touched.
    # Main, 16 Dec 2026: the stage orientation and the poster var come from the game, not the shell.
    "fix_stage_orientation.py",
    "check_page_facts.py --changed",
    "check_page_from_source.py --changed",
    "check_asset_refs.py",
    "keyboard_gate.py",
    "check_exclusions_indexable.py",
    "check_game_figures.py",
    "restore_thin_pages.py",
    "check_content_loss.py",
    "version_assets.py",
    "check_asset_fingerprints.py",
    # Main, 17 Dec 2026: the sitemap is a generated fact like the counts and the fingerprints, not
    # a hand step. It stayed a hand step, which is how moto-x3m fell out of it and the SKIP that
    # justified the omission outlived its own measurement. Last, because it reads every page's own
    # robots meta and has to see the final pages. prune_sitemap refuses a sitemap that advertises
    # a noindex page, so a content mistake stops the build here instead of shipping.
    "make_sitemaps.py",
    "prune_sitemap.py",
]


NON_FATAL = {"fix_unpublished_cards.py"}


def main():
    if "--list" in sys.argv:
        print("\n".join(STEPS))
        return
    for name in STEPS:
        argv = [sys.executable, str(ROOT / "tools" / "gen" / name)]
        if name in ("unify_all.py", "unify_a.py", "restore_poster_logo.py", "unify_main.py", "fix_i18n_data.py"):
            argv.append("--apply")
        r = subprocess.run(argv, capture_output=True, text=True, cwd=str(ROOT))
        tail = [l for l in (r.stdout or "").strip().splitlines() if l.strip()]
        last = tail[-1] if tail else ""
        if r.returncode != 0:
            if name in NON_FATAL:
                print("%-26s WARN rc=%d (does not block the push)" % (name, r.returncode))
                continue
            print("%-26s FAILED rc=%d" % (name, r.returncode))
            print((r.stderr or r.stdout)[-1200:])
            raise SystemExit(1)
        print("%-26s ok  %s" % (name, last[:100]))


if __name__ == "__main__":
    main()
