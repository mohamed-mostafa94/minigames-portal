// 16 Dec 2026: 410 Gone for a game page we retired on purpose.
//
// Two defects made this dead since 15 Dec 18:07 (commit fed9113244), and both are fixed here:
//   1. the set held bare slugs ("solitaire-master") while the code compared the whole pathname
//      ("/game/solitaire-master/"), so no path ever matched and every retired page fell through
//      to the Pages asset layer, which still answers 200 for 27 of them;
//   2. _routes.json routed only 18 of the 34 slugs to this Function, so 16 never got here at all.
// The slug is now taken out of /game/<slug>/, /ar/game/<slug>/ or /fr/game/<slug>/ (trailing
// slash optional) and matched against a literal set. Nothing else reaches the branch, and the
// set plus the routes are generated from removed_slugs.json by tools/gen/gen_gone.py - never
// hand-edited.
const GONE = new Set(["avatar-maker", "boca-moca-freelancer", "burger-restaurant-simulator-3d", "card-pyramid-solitaire-classic", "cartoon-flight", "christmas-block-collapse", "christmas-candy-cane", "christmas-fishing", "crime-detective-spot-differencs", "domino-legend", "draw-to-home-draw-the-line", "emoji-solitaire", "four-colors", "fractal-combat-x", "hair-salon-3d", "jigpic-solitaire", "klondike-classic-1-or-3-cards", "laser-survivor", "meow-captcha", "merge-cooking-game", "midnight-house", "princess-rescue-fruit-connect", "princess-vs-shark", "queen-of-the-maze", "rope-chef", "santa-gift-breaker", "santa-gravity", "santa-run", "santa-vs-zomby-2", "santas-secret-gift", "solitaire-master", "solitaire-the-collection", "speedline-racer", "spider-solitaire", "spin-unlock", "sunleaf", "teleport-blade-ninja-strike", "timber-guy", "underwater", "valiant-knight-save-the-princess", "veg2f874uzu82mvtikks8arw746amvwa", "wizard-santa-jump", "xmas-furious"]);

// The two retired games belong to Puzzle in the registry. These exact sources already
// run through this Function; Cloudflare Pages does not apply _redirects to Function routes.
const PUZZLE_REDIRECTS = new Set(["merge-cooking-game", "princess-vs-shark"]);
const GAME_PATH = /^\/(?:(ar|fr)\/)?game\/([^/]+)\/?$/;

async function previewPage(context) {
  const { pathname } = new URL(context.request.url);
  if (pathname.indexOf('/game/') === -1) return context.next();
  const m = GAME_PATH.exec(pathname);
  if (m) {
    const [, language, rawSlug] = m;
    let slug = rawSlug;
    try { slug = decodeURIComponent(slug); } catch (e) { /* keep the raw segment */ }
    if (PUZZLE_REDIRECTS.has(slug)) {
      return new Response(null, {
        status: 301,
        headers: { location: `${language ? `/${language}` : ''}/category/puzzle/` },
      });
    }
    if (GONE.has(slug)) {
      return new Response('410 Gone', {
        status: 410,
        // Cached at the edge so a repeat visit to a retired page costs no Workers request.
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, s-maxage=86400' },
      });
    }
  }
  return context.next();
}

// Review deployment only. Never serve this branch on a production alias.
const REVIEW_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; frame-src 'self' https://playgama.com https://*.playgama.com https://*.gamepix.com https://*.gamemonetize.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";
const ROBOTS = {"X-Robots-Tag":"noindex, nofollow", "Referrer-Policy":"no-referrer", "Content-Security-Policy":REVIEW_CSP};
export async function onRequest(context) {
  const u = new URL(context.request.url);
  if (u.hostname === 'boxgames.online' || u.hostname === 'boxgames-f0s.pages.dev') return new Response(null, {status:404, headers:ROBOTS});
  if (!['GET','HEAD'].includes(context.request.method) || u.pathname.startsWith('/api/') || /^\/sitemap(?:-[^/]*)?\.xml$/.test(u.pathname)) {
    return new Response(null,{status:404,headers:ROBOTS});
  }
  const before = await previewPage(context);
  const next = new Response(before.body,{status:before.status,statusText:before.statusText,headers:before.headers});
  for (const [k,v] of Object.entries(ROBOTS)) next.headers.set(k,v);
  // The play frame is embedded by our own game page, so it cannot carry frame-ancestors 'none':
  // that header is what stopped the game from opening inside the page. Same-origin only.
  if (u.pathname.startsWith('/play-ext')) next.headers.set('Content-Security-Policy', REVIEW_CSP.replace("frame-ancestors 'none'", "frame-ancestors 'self'"));
  next.headers.set('X-Boxgames-Review','layout-review-1217');
  return next;
}
