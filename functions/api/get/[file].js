// 27 Dec 2026: real download links for our own games' installers (/api/get/<file>).
// Pages refuses a single file over 25 MiB, so each installer sits in downloads/ as 20 MiB parts and is
// streamed here as one file. New build: add the parts under a new version folder and change the folder and the sizes.
// 29 Dec 2026: Car War: Scrap Kings is cut by what is inside it (web/build_downloads.py in the game's source): every piece in downloads/scrap-kings/p is named
// after its bytes, the systems share most of them, and a new version only adds the pieces that changed. Its lists stand in SKL, [name, size] in order.
// 29 Dec 2026: Car War: Scrap Kings added (up to 229 MB), and a stopped download goes on from where it stopped (Range).
const PART = 20971520, RCC = 'rocket-car-champion/1.0.6';
const SKL = {
  apk: '702553b5133ee89a:2236851 343274fd3b5a514b:20000000 2e137ff09967fda9:4282576 ccd07a244dbe92e1:20000000 2bf87d2f98ad45ac:5366962 8f1f1881f730516e:4729847 cf9b86d9fe9f0ef6:3594311 2111794d5da8b3c6:6895261 e1c42aa5a1602447:3504300 a09a717744599aa2:5393590 7623b865f81309a8:5798068 2f6da8eca92eba7a:9393534 6a66815c4b0d404d:4822024 b7c231f52454e856:4228895 b05f827dd28fc4d0:4278577 9a93674239b96bd5:4832512 c2a71989ee9b8f52:4686830 a55b402300f4c98b:10813011 2841c00a6c27e868:5983422 cf5c96200a648ec1:13659113 d6d38be00270e639:5307816 696c66d2153ca616:3948163 007a362babc30683:3573730 526aa84c05044c3d:9219091 27f4274f583d9191:4789866 e9acd5ba921a2155:6061678 12a4417973c562ee:3597820 87c75f7991f1dc11:12469254 451bb69bd88dd94e:16015716 a5408886173575a9:6169051 ceac3341d5026ef0:20000000 c3a24ed8145cad54:2377787 e8b06bc2712f178a:11259504 adad6c266e026ce0:19770402 51e9c28dc54d1d48:4270618 e0c9fa6b9cd984dc:7566186',
  win: 'b2a453669ebf308d:53 abd8317f2ad7a34b:20000000 dd335da6fca86183:17953024 6a697e7e09bca908:3670524 223807a6dd88b46a:5161167 8298587d0e73c2c7:14301699 043d61f0f3c77a5a:3950684 bf7fe9a508fa5faf:15228636 5be764eec0ebaf15:6144721 d9874637ee464998:19809323 9fe9e81c283cb420:13007975 ecf0ce202bba0de7:5755315 cf6b53ece6f73dbf:7243874 8c0981df78395daf:4586001 e7df9eb0d6a8af43:14597015 10e188bbd89f7e03:7151656 f32b12641a0d2331:3408624 c7d01a0cda2103a5:4334064 1578bab1b29ba8ed:5963455 a55f57abcb135410:3949938',
  mac: '07da822bc29d3f8b:3672554 223807a6dd88b46a:5161167 8298587d0e73c2c7:14301699 043d61f0f3c77a5a:3950684 bf7fe9a508fa5faf:15228636 5be764eec0ebaf15:6144721 d9874637ee464998:19809323 9fe9e81c283cb420:13007975 ecf0ce202bba0de7:5755315 cf6b53ece6f73dbf:7243874 8c0981df78395daf:4586001 e7df9eb0d6a8af43:14597015 10e188bbd89f7e03:7151656 f32b12641a0d2331:3408624 c7d01a0cda2103a5:4334064 1578bab1b29ba8ed:5963455 53c545f3295a8073:5529929 e5387515a44aa324:20000000 b953a30212f896c9:20000000 757ccae9183b5a03:20000000 5e5d4f02f9ccbb61:130126 6b50eb2e20cc8f9b:728',
  linux: '3b1fa0acc3eed43f:56 f989e588ed8d4902:20000000 3795613e2aa1d55a:8264827 f14f7ac50bbee02a:3670525 223807a6dd88b46a:5161167 8298587d0e73c2c7:14301699 043d61f0f3c77a5a:3950684 bf7fe9a508fa5faf:15228636 5be764eec0ebaf15:6144721 d9874637ee464998:19809323 9fe9e81c283cb420:13007975 ecf0ce202bba0de7:5755315 cf6b53ece6f73dbf:7243874 8c0981df78395daf:4586001 e7df9eb0d6a8af43:14597015 10e188bbd89f7e03:7151656 f32b12641a0d2331:3408624 c7d01a0cda2103a5:4334064 1578bab1b29ba8ed:5963455 2d1722f99b803d25:3949941',
};
const APK = 'application/vnd.android.package-archive', ZIP = 'application/zip';
const FILES = {
  'RocketCarChampion.apk': { dir: RCC, key: 'apk', size: 93544431, type: APK },
  'RocketCarChampion-windows.zip': { dir: RCC, key: 'win', size: 75881369, type: ZIP },
  'RocketCarChampion-mac.zip': { dir: RCC, key: 'mac', size: 100749302, type: ZIP },
  'CarWarScrapKings.apk': { key: 'apk', list: SKL.apk, type: APK },
  'CarWarScrapKings-windows.zip': { key: 'win', list: SKL.win, type: ZIP },
  'CarWarScrapKings-mac.zip': { key: 'mac', list: SKL.mac, type: ZIP },
  'CarWarScrapKings-linux.zip': { key: 'linux', list: SKL.linux, type: ZIP },
};
// the pieces of a file: [address, first byte, size]
function pieces(f) {
  const P = []; let at = 0;
  if (f.list) for (const q of f.list.split(' ')) { const [h, n] = q.split(':'); P.push([`/downloads/scrap-kings/p/${h}.bin`, at, Number(n)]); at += Number(n); }
  else for (let i = 0; at < f.size; i++) { const n = Math.min(PART, f.size - at); P.push([`/downloads/${f.dir}/${f.key}.${i}`, at, n]); at += n; }
  return P;
}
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
  const P = pieces(f), size = P.reduce((a, q) => a + q[2], 0);
  const etag = f.list ? `"scrap-kings-${f.key}-${P[P.length - 1][0].slice(-20, -4)}-${size}"` : `"${f.dir.replace('/', '-')}-${f.key}-${f.size}"`, same = request.headers.get('if-range');
  const r = same && same !== etag ? null : range(request.headers.get('range'), size);
  const headers = {
    'content-type': f.type, 'cache-control': 'no-store, no-transform', 'accept-ranges': 'bytes', etag,
    'content-disposition': `attachment; filename="${params.file}"`, 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff',
  };
  if (r === false) return new Response(null, { status: 416, headers: { ...headers, 'content-range': `bytes */${size}` } });
  const [from, to] = r || [0, size - 1], length = to - from + 1, status = r ? 206 : 200;
  headers['content-length'] = String(length);
  if (r) headers['content-range'] = `bytes ${from}-${to}/${size}`;
  if (request.method === 'HEAD') return new Response(null, { status, headers });
  const part = i => env.ASSETS.fetch(new URL(P[i][0], request.url));
  const i0 = P.findIndex(q => from < q[1] + q[2]), i1 = P.findIndex(q => to < q[1] + q[2]), first = await part(i0);
  if (!first.ok) return new Response('Not available right now', { status: 503 });
  const { readable, writable } = new FixedLengthStream(length);
  waitUntil((async () => {
    try {
      for (let i = i0; i <= i1; i++) {
        const p = i === i0 ? first : await part(i);
        if (!p.ok) throw new Error('part ' + i + ' ' + p.status);
        const [, a0, n] = P[i], skip = i === i0 ? from - a0 : 0, end = Math.min(to + 1 - a0, n);
        if (!skip && end === n) { await p.body.pipeTo(writable, { preventClose: true }); continue; }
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
