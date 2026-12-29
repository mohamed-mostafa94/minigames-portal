// 27 Dec 2026: real download links for our own games' installers (/api/get/<file>).
// Pages refuses a single file over 25 MiB, so each installer sits in downloads/ as 20 MiB parts and is
// streamed here as one file. New build: add the parts under a new version folder and change the folder and the sizes.
// 29 Dec 2026: Linux added; the 0.7.1 Android and Linux files, Windows and Mac stay on the 0.7.0 ones (same game, same online rooms).
// 29 Dec 2026: Car War: Scrap Kings added (up to 229 MB), and a stopped download goes on from where it stopped (Range).
const PART = 20971520, RCC = 'rocket-car-champion/1.0.4', SK = 'scrap-kings/0.7.0', SK1 = 'scrap-kings/0.7.1';
const APK = 'application/vnd.android.package-archive', ZIP = 'application/zip';
const FILES = {
  'RocketCarChampion.apk': { dir: RCC, key: 'apk', size: 93527912, type: APK },
  'RocketCarChampion-windows.zip': { dir: RCC, key: 'win', size: 75866972, type: ZIP },
  'RocketCarChampion-mac.zip': { dir: RCC, key: 'mac', size: 100733272, type: ZIP },
  'CarWarScrapKings.apk': { dir: SK1, key: 'apk', size: 256081432, type: APK },
  'CarWarScrapKings-windows.zip': { dir: SK, key: 'win', size: 175160968, type: ZIP },
  'CarWarScrapKings-mac.zip': { dir: SK, key: 'mac', size: 199472049, type: ZIP },
  'CarWarScrapKings-linux.zip': { dir: SK1, key: 'linux', size: 165453207, type: ZIP },
};
// "bytes=a-b", "bytes=a-" or "bytes=-n" -> [first, last]; null: the whole file; false: outside the file
function range(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || '');
  if (!m || (!m[1] && !m[2])) return null;
  const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), b = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return a > b || a >= size ? false : [a, b];
}
export async function onRequest({ request, env, params, waitUntil }) {
  const f = Object.hasOwn(FILES, params.file) ? FILES[params.file] : null;
  if (!f) return new Response('Not found', { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const etag = `"${f.dir.replace('/', '-')}-${f.key}-${f.size}"`, same = request.headers.get('if-range');
  const r = same && same !== etag ? null : range(request.headers.get('range'), f.size);
  const headers = {
    'content-type': f.type, 'cache-control': 'no-store, no-transform', 'accept-ranges': 'bytes', etag,
    'content-disposition': `attachment; filename="${params.file}"`, 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff',
  };
  if (r === false) return new Response(null, { status: 416, headers: { ...headers, 'content-range': `bytes */${f.size}` } });
  const [from, to] = r || [0, f.size - 1], length = to - from + 1, status = r ? 206 : 200;
  headers['content-length'] = String(length);
  if (r) headers['content-range'] = `bytes ${from}-${to}/${f.size}`;
  if (request.method === 'HEAD') return new Response(null, { status, headers });
  const part = i => env.ASSETS.fetch(new URL(`/downloads/${f.dir}/${f.key}.${i}`, request.url));
  const i0 = Math.floor(from / PART), i1 = Math.floor(to / PART), first = await part(i0);
  if (!first.ok) return new Response('Not available right now', { status: 503 });
  const { readable, writable } = new FixedLengthStream(length);
  waitUntil((async () => {
    try {
      for (let i = i0; i <= i1; i++) {
        const p = i === i0 ? first : await part(i);
        if (!p.ok) throw new Error('part ' + i + ' ' + p.status);
        const skip = i === i0 ? from - i0 * PART : 0, end = Math.min(to + 1 - i * PART, PART);
        if (!skip && end === Math.min(PART, f.size - i * PART)) { await p.body.pipeTo(writable, { preventClose: true }); continue; }
        const w = writable.getWriter(), rd = p.body.getReader();   // the first or the last part, cut to what was asked for
        for (let at = 0; at < end;) {
          const { done, value } = await rd.read();
          if (done) break;
          const a = Math.max(0, skip - at), b = Math.min(value.length, end - at);
          if (b > a) await w.write(value.subarray(a, b));
          at += value.length;
        }
        rd.cancel().catch(() => {}); w.releaseLock();
      }
      await writable.close();
    } catch (e) { try { await writable.abort(e); } catch {} }      // the visitor closed the page, or a part is missing: the download fails, never a short file
  })());
  return new Response(readable, { status, headers });
}
