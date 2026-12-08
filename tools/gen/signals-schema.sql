-- boxgames.online signals: the store behind the star rating and like/dislike on game pages.
--
-- Run this once against the D1 database that is bound to the Pages project as DB:
--   npx wrangler d1 execute boxgames-signals --remote --file tools/gen/signals-schema.sql
--
-- One row per vote. The primary key is (game, visitor, kind): a visitor has at most one star and one
-- reaction per game, and every write is an atomic upsert, so concurrent votes cannot lose each other.
-- kind 'star' carries 1..5, kind 'react' carries 1 for a like and -1 for a dislike.

CREATE TABLE IF NOT EXISTS vote (
  game    TEXT    NOT NULL,
  visitor TEXT    NOT NULL,
  kind    TEXT    NOT NULL CHECK (kind IN ('star', 'react')),
  value   INTEGER NOT NULL,
  ts      INTEGER NOT NULL,
  PRIMARY KEY (game, visitor, kind)
);

CREATE INDEX IF NOT EXISTS vote_game_kind ON vote (game, kind);
