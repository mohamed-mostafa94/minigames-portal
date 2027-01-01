// 27 Dec 2026: real download links for our own games' installers (/api/get/<file>).
// Pages refuses a single file over 25 MiB, so each installer sits in downloads/ as 20 MiB parts and is
// streamed here as one file. New build: add the parts under a new version folder and change the folder and the sizes.
// 29 Dec 2026: Car War: Scrap Kings is cut by what is inside it (web/build_downloads.py in the game's source): every piece in downloads/scrap-kings/p is named
// after its bytes, the systems share most of them, and a new version only adds the pieces that changed. Its lists stand in SKL, [name, size] in order.
// 29 Dec 2026: Car War: Scrap Kings added (up to 229 MB), and a stopped download goes on from where it stopped (Range).
const PART = 20971520, RCC = 'rocket-car-champion/1.0.13';
const SKL = {
  apk: '702553b5133ee89a:2236851 343274fd3b5a514b:20000000 2e137ff09967fda9:4282576 ccd07a244dbe92e1:20000000 2bf87d2f98ad45ac:5366962 ed1890945032a2f6:7902981 bab6f2e2ddd77ea9:10983090 26c0f8b3b674b528:6177188 81391a0a63162541:8535132 c4a83e439b51125e:11138808 d539af23ce1779e1:8360430 9d222e780ff231b1:15867784 4efe5f41f96a8c92:3307075 9382462a6ffe63b0:3491119 fa8dc3182e2ba5aa:3160745 19f80e1ab117a7b1:7815561 9480e4c5b513f933:8555538 da7afbea92e7802a:3826144 d6d38be00270e639:5307816 6cbea649c39ecb9e:3442258 fd5045bad237a072:5076102 6781d02d730a4e12:6270558 e9acd5ba921a2155:6061678 4d31c35a88d26966:8247880 704a16b9b3ed0b4d:3309515 9f9f496ada039ac9:3142277 5b051c7b9edb02e8:10324834 ea634940ddca2927:6677222 5a7133851cc6eda3:4478129 5c6c7e5fdbb0dd8e:16090685 04c79f6872e0bc02:17524436 366c98c7ab456c38:2804107 ceac3341d5026ef0:20000000 c3a24ed8145cad54:2377787 0e93b3055e311c6f:12784556 2e6d3e9609533fdb:15033173 3fb180c0decba643:4269595 a747954fc2fee5c0:7490669 74df1f631d7d72f8:442163',
  win: '6ce20be87257b703:53 68f23d05d6faacd5:20000000 f3302699dbe5cc17:17921212 808063ad91ef9934:3986303 42f8680d139c71af:4461529 7d90fd093b6b6165:12922880 6a422c5bd2d2dc83:19896019 8391759e37e97ae9:9418710 57b72df851931aab:3406902 918f1f8674ca8b8c:11120115 84d739eb27fac274:4464284 9bb9d7e17906e743:6738468 d21d8f1084223d92:3455236 7c603b42ba94a14e:18809602 64ba5e0781a8857b:4006084 c1210f5b52a65649:11150653 c751432e8d3416c7:10685193 a54a4249005f2fe5:3635421 b596c47865f9dda9:4773128 a61a2d99c94c8d05:3847838 b57dd0fd30da4726:58128',
  mac: '0635853efab67840:3988332 42f8680d139c71af:4461529 7d90fd093b6b6165:12922880 6a422c5bd2d2dc83:19896019 8391759e37e97ae9:9418710 57b72df851931aab:3406902 918f1f8674ca8b8c:11120115 84d739eb27fac274:4464284 9bb9d7e17906e743:6738468 d21d8f1084223d92:3455236 7c603b42ba94a14e:18809602 64ba5e0781a8857b:4006084 c1210f5b52a65649:11150653 c751432e8d3416c7:10685193 a54a4249005f2fe5:3635421 b596c47865f9dda9:4773128 a61a2d99c94c8d05:3847838 585c845aaaed8b6a:1288135 e5387515a44aa324:20000000 ad9d6958712ad3c2:20000000 a8de5342c1787464:20000000 8c6f8da87cbef726:130126 00fc314e8128d7ba:728',
  linux: '794e6e8c37a188fa:56 f989e588ed8d4902:20000000 221ba53af4190b44:8264827 45fa33fd59912f09:3986310 42f8680d139c71af:4461529 7d90fd093b6b6165:12922880 6a422c5bd2d2dc83:19896019 8391759e37e97ae9:9418710 57b72df851931aab:3406902 918f1f8674ca8b8c:11120115 84d739eb27fac274:4464284 9bb9d7e17906e743:6738468 d21d8f1084223d92:3455236 7c603b42ba94a14e:18809602 64ba5e0781a8857b:4006084 c1210f5b52a65649:11150653 c751432e8d3416c7:10685193 a54a4249005f2fe5:3635421 b596c47865f9dda9:4773128 a61a2d99c94c8d05:3847838 bab7dc1e3e425730:58130',
};
const APK = 'application/vnd.android.package-archive', ZIP = 'application/zip';
const FILES = {
  // 1 Jan 2027: the Android tile now serves the properly signed 1.0.13 build, not the debug-signed one.
  'RocketCarChampion.apk': { dir: 'rocket-car-champion/1.0.13-vc43', key: 'apk', size: 198295362, type: APK },
  // 1 Jan 2027: the properly signed 1.0.13 installer (198 MB) for direct-URL uploads, e.g. Uptodown.
  'RocketCarChampion-1.0.13.apk': { dir: 'rocket-car-champion/1.0.13-vc43', key: 'apk', size: 198295362, type: APK },

  'RocketCarChampion-windows.zip': { dir: RCC, key: 'win', size: 75346614, type: ZIP },
  'RocketCarChampion-mac.zip': { dir: RCC, key: 'mac', size: 100214022, type: ZIP },
  'CarWarScrapKings.apk': { key: 'apk', list: SKL.apk, type: APK },
  // 1 Jan 2027: signed store builds offered by direct URL for upload portals.
  'ArrowMaze-1.4-vc39.apk': { dir: 'arrow-maze/1.4-vc39', key: 'apk', size: 19971985, type: APK },
  // 1 Jan 2027: same vc142, rebuilt without the Age Signals gate (18,523,339 B, sha256 ad2eac46…d62e8).
  'AlNaji-0.13.12-vc142.apk': { dir: 'alnaji/0.13.12-vc142', key: 'apk', size: 18523339, type: APK },
  'Mushafi-1.4.21-vc202612032.apk': { dir: 'mushafi/1.4.21-vc202612032', key: 'apk', size: 18562761, type: APK },
  'Mushafi-1.4.21-vc202612033.apk': { dir: 'mushafi/1.4.21-vc202612033', key: 'apk', size: 18562761, type: APK },

  // 1 Jan 2027: signed, gate-free builds offered by direct URL for alternative stores.
  'ModernFarm-4.5.1-vc27.apk': { dir: 'modern-farm/4.5.1-vc27', key: 'apk', size: 8503386, type: APK },
  'Towam-3.85.4-vc304.apk': { dir: 'towam/3.85.4-vc304', key: 'apk', size: 12665856, type: APK },
  'Nazim-1.1.17-vc36.apk': { dir: 'nazim/1.1.17-vc36', key: 'apk', size: 15321455, type: APK },
  // 1 Jan 2027: direct build of Towam for users who install it themselves (same package, vc305).
  'Towam-3.85.5-vc305-direct.apk': { dir: 'towam/3.85.5-vc305-direct', key: 'apk', size: 12661760, type: APK },
  // 1 Jan 2027: direct builds for manual installs (no ad initialiser in Arrow Maze, no analytics config in Modern Farm).
  'ArrowMaze-1.4-vc41-direct.apk': { dir: 'arrow-maze/1.4-vc41-direct', key: 'apk', size: 19958616, type: APK },
  'ModernFarm-4.5.4-vc30-direct.apk': { dir: 'modern-farm/4.5.4-vc30-direct', key: 'apk', size: 8503386, type: APK },

  // 1 Jan 2027: newer signed builds for alternative stores. The old CarWarScrapKings.apk stays as it is.
  'CarWar-1.1.0-vc41.apk': { dir: 'car-war/1.1.0-vc41', key: 'apk', size: 342435831, type: APK },
  'Saladin-1.6-vc152.apk': { dir: 'saladin/1.6-vc152', key: 'apk', size: 59823465, type: APK },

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
