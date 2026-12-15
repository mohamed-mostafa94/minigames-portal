# Rules

## An asset whose bytes change takes a new name

`/assets/` is served from the CDN, and the CDN does not go back to the origin for a filename it has
already cached. Rebuilding `fish-rain-l.webp` in place shipped nothing: the deploy landed, the file in
the repo was right, and the live site kept serving the old bytes and the old measurement (15 Dec 2026,
14 posters).

So: a file under `/assets/` whose content changes gets a version in its name (`-l-v2.webp`, `-v3`, ...)
and every page that points at it is updated in the same commit. A new path cannot be served from a
cache that has never seen it. Purging the CDN is a per-case exception from the owner, not the routine
fix.

The same thing happened to three icons on 15 Dec 2026 and cost two deploys: `curve-free-kick`,
`neo-traffic-rider-championship` and `stronghold-saladin-online` were rebuilt in place, the deploy
landed, and the plain URL still served the 1652-byte grey placeholder while `?v=` served the new
6992-byte file. The header says why: `cache-control: public, max-age=31536000, immutable`. The three
now live at `-120.v2.webp` and the rails point there. A query string is a measurement trick, never a
fix: a visitor never types one.

## How a publish-spacing audit is measured (Main, 15 Dec 2026 09:02)

The floor is **14 minutes between two posts in the same language**, and **11 minutes between two
posts of different languages**. The audit reads the published posts of the Cairo day and compares
every consecutive pair, in publish-time order:

```
GET /wp-json/wp/v2/posts?status=publish&after=<Cairo midnight, ISO>&per_page=100&_fields=id,date,link,slug,meta
```

- `date` is the post's publish time (site time, no offset). Sort ascending and walk the list once.
- A post's language is `meta._kh_lang`; when that is absent, fall back to the slug (`/en/` and `/fr/`
  prefixes, everything else Arabic).
- For each consecutive pair: `gap = (t2 - t1)` in minutes. `gap < floor` is a violation, and the
  report names both post ids, both times, the languages and the gap in minutes.
- `kh_spacing_audit.py` is gone; this REST walk is the reference. Never infer the gap from the
  `modified` time or from the slot a desk reserved - only the actual publish time counts.

A violation caused by the publish hook delaying one post onto the next one is a hook defect, not a
desk error: if it repeats more than once in a week, report it as a hook problem.

## Violence and shooter games publish (Mohamed, through Main, 15 Dec 2026)

The content rules have no violence clause, and that was a real question rather than an oversight to
settle quietly. Mohamed's ruling: a game is not held for being a shooter or for showing violence.
`chicago-mayhem` (a crime shooter whose own copy pays a rising bounty for killing gunmen) and
`cold-iron-last-extraction` (source category "shooting", tags Gun/Sniper/War) both publish like any
other game. Do not hold a game on a violence reading that no rule states; ask instead.

The same day, the pink-garment stick figure in `help-me-brain-tricky-story` was ruled not to be a
female character, so the women-in-art rule does not reach it. Both rulings are recorded in
`tools/gen/noindex_hold.json` under `released_by_decision`.
