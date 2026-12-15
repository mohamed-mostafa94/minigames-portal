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
