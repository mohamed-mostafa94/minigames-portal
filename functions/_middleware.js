// Pages middleware: pages we took down on purpose answer 410 Gone, not 404.
// The list is tools/gen/removed_slugs.json: the pack games nobody ever saw run.
const GONE = new Set(["2048-cube", "4-games-for-2-player", "alex-meets-ally-autumn", "alien-blocks-online-game", "arkanoid-vs-jack", "avatar-maker", "battle-space", "battle-space-legacy", "blocks-arcade", "blocky-squirrel", "boca-moca-freelancer", "bolts-and-nuts", "brick-breack-2025", "brick-frenzy", "brick-out-candy-online", "bubble-up-endless", "card-pyramid-solitaire-classic", "card-sequence", "cartoon-pimple-pop", "cat-drop", "construction-simulator", "dinosaurs-vs-asteroids", "domino-legend", "don-t-spill-the-water", "escape-the-temple", "escape-tunnle-room", "fail-run-online", "fast-finders-io", "fireball-vs-ice-cream", "fireboy-and-watergirl-online", "fish-evolution1", "flip-bird-online-game", "fly-arcade", "flying-triangle", "four-colors", "fruit-merge-pro", "galaxy-wars", "goods-sort-puzzle", "grow-a-garden-obby", "hero-vs-traps", "hexa-stack-sort", "hoop-sort-fever", "hop-ball", "jump-up-arcade", "jumpy-noob", "knight-bridge", "landmine-cube", "magic-15-puzzle", "magic-circle-online", "merge-shapes", "mini-train-io", "ninja-vs-pirate", "noob-baby-vs-pro-baby", "noob-vs-bacon-jumping", "nuts-and-bolts-screw-puzzle", "off-the-track", "one-odd-out", "portal-slingshot", "pothole-party", "princess-vs-shark", "pro-obunga-vs-noob-and-hacker", "pyramid-solitaire-classic", "rocket-balance", "rogue-survivors", "room-sort-floor-plan", "rootbeer-floater", "santa-gravity", "santa-runner-online", "save-the-earth-with-slaps", "save-the-galaxy-online-game", "sheep-vs-wolf", "sky-color-online-game", "snake-io-war", "snaklaus", "snowboard-game-party", "solitaire-golf", "solitaire-tripeaks-harvest", "solitaire-zero-21", "spacer-miner-endless-battle", "spider-solitaire", "stickman-hook-online", "stickman-party-electric", "sudoku-online", "the-squared", "the-tribal-warrior-of-fortune", "the-visitor", "tiled-farm-swipe-and-solve", "tob-vs-kov", "tob-vs-kov-2", "vik-the-climber", "water-sort-color-puzzle-game"]);

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  const m = pathname.match(/^(?:\/(?:ar|fr))?\/game\/([^\/]+)\/?$/);
  if (m && GONE.has(m[1])) {
    return new Response("410 Gone: this game was taken down.\n", {
      status: 410,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=600" },
    });
  }
  return context.next();
}
