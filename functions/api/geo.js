// Country gate for advertising consent (17 Dec 2026, from Main).
//
// The browser cannot read CF-IPCountry: it is a request header Cloudflare adds at the edge, and
// no JavaScript on the page can see it. So the question "is this visitor in a place where ad
// consent is required" has to be answered by the server, here, and the page asks us.
//
// Fail closed on purpose: a missing, unknown or Tor country code is gated too. A gated visitor
// still gets the site and still gets ads after choosing Accept all; the only cost of failing
// closed is one extra tap. Failing open would mean identifiers written without consent.
//
// no-store matters: a shared cache answering one visitor's country to the next would gate the
// wrong people, and worse, un-gate the right ones.
const GATED = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', // EU
  'IS', 'LI', 'NO',                                                       // EEA
  'GB',                                                                   // UK GDPR
  'XX', 'T1'                                                              // unknown, Tor
]);

export async function onRequest(context) {
  const raw = context.request.headers.get('cf-ipcountry') || '';
  const country = raw.toUpperCase();
  const gated = country === '' || GATED.has(country);
  return new Response(JSON.stringify({ country: country || null, gated: gated }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store, must-revalidate',
      'vary': 'CF-IPCountry'
    }
  });
}
