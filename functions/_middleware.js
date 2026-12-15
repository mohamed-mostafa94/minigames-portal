// Pages middleware: pages we took down on purpose answer 410 Gone, not 404.
// The list is tools/gen/removed_slugs.json: the pack games nobody ever saw run.
const GONE = new Set(["avatar-maker", "boca-moca-freelancer", "burger-restaurant-simulator-3d", "card-pyramid-solitaire-classic", "cartoon-flight", "cold-iron-last-extraction", "crime-detective-spot-differencs", "domino-legend", "draw-to-home-draw-the-line", "emoji-solitaire", "four-colors", "fractal-combat-x", "hair-salon-3d", "help-me-brain-tricky-story", "jigpic-solitaire", "klondike-classic-1-or-3-cards", "laser-survivor", "meow-captcha", "merge-cooking-game", "midnight-house", "princess-rescue-fruit-connect", "princess-vs-shark", "queen-of-the-maze", "roll-rush-ice-cream-tycoon", "rope-chef", "solitaire-master", "solitaire-the-collection", "spider-solitaire", "spin-unlock", "sunleaf", "teleport-blade-ninja-strike", "underwater", "valiant-knight-save-the-princess", "veg2f874uzu82mvtikks8arw746amvwa"]);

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
