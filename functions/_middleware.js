// 15 Dec 2026: the 19 removed game pages kept being served from the Pages asset layer after a
// full zone purge, a narrow cache-bypass rule and a fresh deployment. A Function is answered
// before a static asset, so these exact paths answer 410 Gone here. Literal paths only - no
// pattern, no wildcard: the 5000 healthy pages must never reach this file's branch.
const GONE = new Set(["avatar-maker", "boca-moca-freelancer", "burger-restaurant-simulator-3d", "card-pyramid-solitaire-classic", "cartoon-flight", "crime-detective-spot-differencs", "domino-legend", "draw-to-home-draw-the-line", "emoji-solitaire", "four-colors", "fractal-combat-x", "hair-salon-3d", "jigpic-solitaire", "klondike-classic-1-or-3-cards", "laser-survivor", "meow-captcha", "merge-cooking-game", "midnight-house", "princess-rescue-fruit-connect", "princess-vs-shark", "queen-of-the-maze", "rope-chef", "santa-vs-zomby-2", "solitaire-master", "solitaire-the-collection", "spider-solitaire", "spin-unlock", "sunleaf", "teleport-blade-ninja-strike", "timber-guy", "underwater", "valiant-knight-save-the-princess", "veg2f874uzu82mvtikks8arw746amvwa", "xmas-furious"]);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (GONE.has(url.pathname)) {
    return new Response("410 Gone", {
      status: 410,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return context.next();
}
