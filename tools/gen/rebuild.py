#!/usr/bin/env python3
"""Rebuild the whole site and then re-apply every page-level correction.

b2.py regenerates each page from the B2 template plus catalogue.json, so it wipes
every correction that was ever applied to a rendered page by an exact-string pass.
Those corrections are the reviewer's fixes, and they must be a build step, not a
one-off repair: this script is that step.

    python3 tools/gen/rebuild.py            # b2, then every fix in creation order
    python3 tools/gen/rebuild.py --list     # print the step list, run nothing

Running it twice in a row must leave the tree unchanged: that is the proof that a
rebuild no longer drops the corrections.
"""
import subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
STEPS = [
    "fix_page_shape.py",
    # Our own games lead every list, whatever order a feed refresh left behind.
    "fix_own_first.py",
    # Arrow Maze's own game page, from the writer's copy.
    "build_arrowmiz_page.py",
    "b2.py",
    # The 410 list for games we took down lives in functions/_middleware.js; regenerate
    # it from removed_slugs.json so a new removal is a 410 and not a 404.
    "gen_gone.py",
    # Our own titles: generated, so the shared steps below give them the palette, the
    # colour control, the bottom bar and the language switch like any other page.
    "fix_gm_host.py",
    "add_nav_own.py",
    "build_own_section.py",
    "build_product_pages.py",
    # Structural corrections. Each of these is safe to run on every build: it finds
    # its rule and rewrites it, or reports it is already there.
    "fix_nextup.py",
    "fix_expand.py",
    "fix_fit.py",
    "fix_stage_wide.py",
    "bump_tile_names.py",
    "make_tiles.py",
    "fix_tile_versions.py",
    "fix_search.py",
    "fix_expand_height.py",
    "fix_grid_narrow.py",
    "expand_lean_pages.py",
    "fix_close_btn.py",
    "fix_fs_frame.py",
    "clip_stage.py",
    "fix_reopen.py",
    "fix_rot_gate.py",
    "fix_tile_names.py",
    "fix_expand_back.py",
    "fix_poster_fit.py",
    "fix_stage_orientation.py",
    "fix_embed_encode.py",
    "fix_play_hint.py",
    "fix_cover_swap.py",
    "fix_family_friendly.py",
    "fix_footer_tail.py",
    "fix_footer_legal.py",
    "fix_home_h1.py",
    "fix_home_og.py",
    "fix_2048_own_section.py",
    "fix_tower_crush_block_placement.py",
    "fix_play_label.py",
    "fix_controls_copy.py",
    # The block puzzle is drag-only; its box was copied from a keyboard game.
    "fix_controls_drag.py",
    "fix_player_controls.py",
    "fix_overscroll.py",
    "prefetch_engine.py",
    # Share cards last of the page rewrites: it points every game page's og:image at its
    # 1200x630 card and asserts the set is complete, so a build that leaves a page on a raw
    # screenshot fails here rather than shipping.
    "og_cards.py",
    # Last, because it names the script bundle after its own content: it must see the final
    # assets/site.js that the steps above patch.
    # The tag pages copy the shell of the shelf they sit beside, so they are built last:
    # every footer and header correction above is already in the page they read.
    # The featured row is rewritten late, after every homepage rewrite, so the four cards
    # and their order cannot be dropped by a later step.
    "fix_head_stray_gt.py",
    # Last of all: the featured row, so no later step that rewrites a homepage can drop it.
    "build_tag.py",
    "build_computer.py",
    # The 29 sub-tag pages and the chips row on the shelves: after build_tag.py, so the
    # three hand-written tag pages it writes are the ones the row is added to.
    "build_subtags.py",
    "fix_subtags.py",
    # Last of all: the cards section was deleted by instruction and has come back twice,
    # so a build that reintroduces it fails here instead of shipping.
    # The sitemaps name the pages that exist: regenerate them from the tree before the
    # cards guard reads them, so a removed game cannot linger in a sitemap.
    "fix_footer_cards.py",
    "fix_crumbs.py",
    "fix_crumb_lang.py",
    "fix_footer_cards.py",
    "make_sitemaps.py",
    # reads the sitemap make_sitemaps.py just wrote, so it can only ever list live pages
    "build_static.py",
    "fix_lang_links.py",
    "add_live_slugs.py",
    # The owner's keyword rows: title, h1 and the phrase the opening paragraph carries,
    # on the twelve listing pages. Runs after every other fixer so nothing rewrites it.
    "fix_kw_rows.py",
    # Arabic re-titling catalogue: searched Arabic phrase in title and h1, English name once in
    # the body. Runs after the keyword rows so it owns the pages its file covers.
    "fix_ar_retitle.py",
    # Start the 7.9MB wasm (our own games) and the GamePix player origin (the rest) with the
    # page instead of two documents later.
    # The Arabic h1 carries the English name once, in brackets after the Arabic term.
    # Arabic title tags: the Arabic name leads (table in ar_titles.json).
    # Our own editorial notes that leaked into the articles.
    "fix_content_leaks.py",
    # The reviewed content batches, applied as exact strings on every build.
    "apply_content_batches.py",
    "apply_recut.py",
    # A finished writer file becomes the page article, FAQ and controls, word for word.
    # Runs after the batch patches so a corrected file replaces the old text, and before
    # the FAQ schema step so the JSON-LD is built from the questions now on the page.
    "fix_featured_tiles.py",
    "apply_writer_copy.py",
    "regen_faq_ld.py",
    "fix_ar_titles.py",
    "fix_ar_casing.py",
    "fix_ar_h1_brackets.py",
    # The Arabic h1 leads with an Arabic term, English name in brackets.
    "fix_ar_h1_lead.py",
    # The game keeps its English name in every language, and the title tag is where a search
    # result shows it: runs after every other title writer, before the guards.
    "fix_title_en_name.py",
    "apply_title_corrections.py",
    "fix_load_hints.py",
    # pages whose section is unpublished point at the games list, not at the dead section
    "fix_unpublished_cat_links.py",
    "guard_cards.py",
    # An article paragraph may not repeat a phrase, and no Arabic page may show a paragraph
    # of Latin text: the re-titling step once prepended the English name on every build.
    "fix_ar_article_lead.py",
    "fix_dup_paragraphs.py",
    "name_doubling.py",
    "check_name_doubling.py",
    "check_article_prose.py",
    # Again, last of all: og:image:alt is the page title, and the Arabic title and h1 fixers run
    # after version_assets, so a single early pass leaves the alt text on the old title.
    "og_cards.py",
    # The same, for the pages that are not games: a section, a tag or a static page that shares
    # as the home card or as a raw screenshot.
    "og_page_cards.py",
    # Last of all, after every page-rewriting step: a game page that lost its share card stops the build.
    "fix_share_card.py",
    "check_og.py",
    # A page that exists in one language and not the others stops the build.
    "check_language_parity.py",
    # Domino Legend is the same game as Domino Battle in a red skin; it stays out of the list.
    "remove_domino_legend.py",
    # A catalogue entry is a promise that a page exists. This drops any entry whose
    # game page is not in the tree, the way Domino Legend had to be removed by hand.
    "fix_games_itemlist.py",
    # Mahjong Master 2 has no hint button; the publisher's listing promised one.
    "fix_mahjong_hint_claim.py",
    # The shelf and tag builders copy markup that already carries a tile version, so a tile
    # re-framed after that markup was written stayed pinned to the old file. Run the pointer again
    # after them: it is idempotent and only ever moves a reference to the newest file on disk.
    "fix_tile_versions.py",
    "restore_card_art.py",
    # Every tile a page asks for must exist, or the grid shows the placeholder instead of art.
    "check_tiles.py",
    # The control badge, on every game page in every language, from the allowance file:
    # blocked games gated, touch and keyboard games badged and still playable, the rest bare.
    "fix_badges.py",
    # And the badge it wrote must be the one its control scheme earns.
    "check_applier_idempotent.py",
    "check_duplicate_prose.py",
    "check_badges.py",
    # Every game page must open its own game, on one of the two approved publisher hosts.
    "check_embeds.py",
    # Colours and the theme choice go on last: b2 copies each page from its own shell in the
    # tree, so a page rebuilt today still carries yesterday's palette until this runs.
    # Our rotate cue is a pre-play hint: the rule that re-showed it during play, on top of the
    # publisher's own rotate message, is off. It sits here because it edits the CSS already
    # baked into the committed game pages, and themeify is the last step that rewrites pages.
    "fix_stale_stage.py",
    "fix_frame_ratio.py",
    "add_drawer.py",
    "fix_gbar_menu.py",
    "fix_drawer_labels.py",
    "fix_turn_cue.py",
    "themeify.py",
    # The colour control belongs in the footer, by the owner's decision: the header
    # keeps the wordmark, the languages and the search.
    "fix_theme_blocks.py",
    "fix_theme_footer.py",
    # The cube, left of the wordmark in the same link, and the search field fit that
    # the header has room for now the colour control is in the footer.
    "fix_hdr_mark.py",
    # A tree that lost the theme must not get a build tag: this is the check that
    # would have caught the 20:05 build before it was pushed.
    "fix_old_template.py",
    "fix_pageveil.py",
    "fix_gbar_search.py",
    "fix_stagebar.py",
    "fix_acc2.py",
    # A pack page describes its own game: 155 of them carried the donor's WW2 copy.
    "fix_pack_descriptions.py",
    # Share tags point at each game's own card, not the site logo.
    "fix_og_cards.py",
    "check_theme.py",
    # Two top-level bindings of the same name in one page stop that page's script
    # parsing at all. That is what broke the play wrapper at 21:10 today: the theme
    # bootstrap's var t against the wrapper's own const t, and the frame URL was
    # valid the whole time, so nothing else could see it.
    "check_theme_bindings.py",
    "version_assets.py",
    # A link to a page that is not there is a dead end a visitor finds before we do. This
    # resolves every internal link against the tree; the same script with --live fetches
    # each one from the edge and belongs to the daily open-check.
    # the article breadcrumb named a shelf that is now a 301: repoint it before the link check
    "fix_cards_link.py",
    "check_links.py",
    # Last of all: name the commit in every page. It has to run inside the build, because every
    # page-rewriting step above regenerates the head from the templates, which know nothing about
    # the marker. Cloudflare supplies CF_PAGES_COMMIT_SHA; locally it falls back to HEAD.
    "fix_contact_card.py",
    "fix_first_screen_eager.py",
    "fix_head_weight.py",
    "fix_critical_css.py",
    "fix_lang_switcher.py",
    # The phone header needs a visible language control: one button, a short EN/FR/AR menu,
    # each entry pointing at this same page in that language. Runs after the header fit.
    "fix_header_fit.py",
    "fix_lang_menu.py",
    "fix_search_open.py",
    "fix_arrowmiz_dl.py",
    "fix_arrowmiz_poster.py",
    "fix_players_row.py",
    "fix_day_frame.py",
    "fix_jsonld.py",
    "fix_category.py",
    "fix_kb_list.py",
    "fix_arrowmiz_geom.py",
    "fix_poster_tall.py",
    "fix_asset_refs.py",
    "fix_doubled_asset_ref.py",
    # After the repair, not before it: version_assets names the bundle and fix_asset_refs cleans up
    # the second fingerprint it leaves on some pages, so a check placed between them fails a tree
    # that is about to be repaired.
    "fix_asset_depth.py",
    "check_asset_fingerprints.py",
    "check_asset_refs.py",
    "check_embed_identity.py",
    # A page that reaches the end of a build without the site's chrome ships as a plain wordmark
    # where every other page has the hamburger, the mark and the globe. That happened twice
    # today and nothing complained, so it is a gate now.
    "check_b2_chrome.py",
    "check_gamepix_version.py",
    # the info table sits under the game on every page: it runs after b2 assembles the body
    "add_info_table.py",
    "check_content.py",
    "check_sitemaps.py",
    "stamp_build.py",
    # last, so it inherits the chrome the earlier passes build
    # Last of all: a two-half build drops the row if anything after it rewrites the homepage.
    "fix_shared_path.py",
    "fix_brand_latin.py",
    "fix_tile_frame.py",
    "fix_poster_logo.py",
    "fix_expand_visible.py",
    "fix_density.py",
    "fix_featured_row.py",
    "check_featured_row.py",
    # The bottom bar is one bar now: four items, absolute hrefs, one current item, written
    # from one table. It runs here because every earlier step can re-emit a page shell.
    # The five-item bar on the pages that never had a site shell (arena, the three privacy
    # pages). Runs before fix_bnav so the bar those pages get is the same bar everywhere.
    "add_bottom_bar.py",
    "fix_bnav.py",
    # And the guard: the game pages read out of sitemap-games.xml must carry every asset
    # they name and a four-item bar, or the build fails instead of shipping a 404.
    "check_game_assets.py",
]
# Left out on purpose, and why: fix_expand_copy.py, fix_expand_copy2.py,
# fix_expand_copy3.py and fix_crop_page_refs.py were one-off content patches whose
# old wording no longer exists anywhere b2 writes (b2's own text fixes carry the
# corrected sentences), so they refuse rather than run. They stay in git as history.

def main():
    if "--list" in sys.argv:
        print("\n".join(STEPS))
        return
    for name in STEPS:
        r = subprocess.run([sys.executable, str(ROOT / "tools" / "gen" / name)],
                           capture_output=True, text=True, cwd=str(ROOT))
        tail = [l for l in (r.stdout or "").strip().splitlines() if l.strip()]
        last = tail[-1] if tail else ""
        if r.returncode != 0:
            print("%-26s FAILED rc=%d" % (name, r.returncode))
            print((r.stderr or r.stdout)[-1500:])
            raise SystemExit(1)
        print("%-26s ok  %s" % (name, last[:110]))

if __name__ == "__main__":
    main()
