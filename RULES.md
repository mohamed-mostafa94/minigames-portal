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
