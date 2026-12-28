// 27 Dec 2026: real download links for Rocket Car Champion installers (/api/get/<file>).
// Pages refuses a single file over 25 MiB, so each installer sits in downloads/ as 20 MiB parts and is
// streamed here as one file. New build: add the parts under a new version folder and change VER and the sizes.
const VER = '1.0.2', PART = 20971520;
const FILES = {
  'RocketCarChampion.apk': { key: 'apk', size: 66899059, type: 'application/vnd.android.package-archive' },
  'RocketCarChampion-windows.zip': { key: 'win', size: 75156945, type: 'application/zip' },
  'RocketCarChampion-mac.zip': { key: 'mac', size: 100022800, type: 'application/zip' },
};
export async function onRequest({ request, env, params, waitUntil }) {
  const f = Object.hasOwn(FILES, params.file) ? FILES[params.file] : null;
  if (!f) return new Response('Not found', { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const headers = {
    'content-type': f.type, 'content-length': String(f.size), 'cache-control': 'no-store, no-transform',
    'content-disposition': `attachment; filename="${params.file}"`, 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff',
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const part = i => env.ASSETS.fetch(new URL(`/downloads/rocket-car-champion/${VER}/${f.key}.${i}`, request.url));
  const first = await part(0);
  if (!first.ok) return new Response('Not available right now', { status: 503 });
  const { readable, writable } = new FixedLengthStream(f.size);
  waitUntil((async () => {
    try {
      for (let i = 0, n = Math.ceil(f.size / PART); i < n; i++) {
        const r = i ? await part(i) : first;
        if (!r.ok) throw new Error('part ' + i + ' ' + r.status);
        await r.body.pipeTo(writable, { preventClose: true });
      }
      await writable.close();
    } catch (e) { try { await writable.abort(e); } catch {} }      // the visitor closed the page, or a part is missing: the download fails, never a short file
  })());
  return new Response(readable, { headers });
}
