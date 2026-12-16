#!/usr/bin/env python3
"""Watch production for 5xx while a Cloudflare Pages deployment rolls out.

Why (measured 15 Dec 2026, Main 18:45): a site-wide change here is ~1962 HTML files
(en/ar/fr). Pages uploads them in the `deploy` stage, and during that stage the edge
can answer 500 for pages whose new files are not on that colo yet. Measured window:
deploy stage 16:38:53 -> 16:39:32Z, 5xx seen 16:39 -> 16:41Z on 16 game pages, all
back to 200 by themselves. Nothing was wrong with the code.

The rule from that: a wide deploy is not allowed to start without this watch running.
It polls a sample of pages every 10s from before the push until the deployment is
live and quiet, and it never lets a 5xx pass unnoticed.

Usage
  python3 tools/gen/deploy_watch.py                 # watch the default sample, 6 minutes
  python3 tools/gen/deploy_watch.py --minutes 10
  python3 tools/gen/deploy_watch.py --expect-block 'data-fx="fs-screen"'   # wait for the new build
Exit
  0  no 5xx in the whole window (and, with --expect-block, the new build was seen)
  3  5xx seen - stop and roll back
  4  the new build never appeared in the window
"""
import argparse
import datetime as dt
import sys
import time
import urllib.error
import urllib.request

BASE = 'https://boxgames.online'
SAMPLE = [
    '/',
    '/game/2048/',
    '/game/car-smash-simulator-crash--tune/',
    '/game/1-zombie-survival/',
    '/game/3d-chess--arcane-edition/',
    '/game/alien-blocks-online-game/',
    '/game/age-of-heroes/',
    '/ar/game/2048/',
    '/fr/game/2048/',
    '/game/',
]
UA = {'User-Agent': 'boxgames-deploy-watch/1.0'}


def probe(path, want_block=None):
    url = BASE + path
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
            body = r.read(200000).decode('utf-8', 'replace') if want_block else ''
            return r.status, body
    except urllib.error.HTTPError as e:
        return e.code, ''
    except Exception:
        return 0, ''            # network hiccup, not a verdict on the site


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--minutes', type=float, default=6.0)
    ap.add_argument('--expect-block', default='', help='HTML marker that must appear once the new build is live')
    ap.add_argument('--expect-path', default='/game/car-smash-simulator-crash--tune/')
    a = ap.parse_args()

    end = time.time() + a.minutes * 60
    seen_block = not a.expect_block
    fivexx, rounds = [], 0
    while time.time() < end:
        rounds += 1
        codes = []
        for p in SAMPLE:
            st, _ = probe(p)
            codes.append(st)
            if 500 <= st < 600:
                fivexx.append((dt.datetime.now().strftime('%H:%M:%S'), p, st))
                print('5xx  %s %s %s' % (dt.datetime.now().strftime('%H:%M:%S'), st, p))
        if a.expect_block and not seen_block:
            st, body = probe(a.expect_path, a.expect_block)
            if a.expect_block in body:
                seen_block = True
                print('%s NEW BUILD LIVE (%d rounds)' % (dt.datetime.now().strftime('%H:%M:%S'), rounds))
        print('%s round %d: %s' % (dt.datetime.now().strftime('%H:%M:%S'), rounds, ' '.join(str(c) for c in codes)))
        time.sleep(10)

    print('--- %d rounds, 5xx hits: %d, new build seen: %s' % (rounds, len(fivexx), seen_block))
    if fivexx:
        for row in fivexx[:20]:
            print('  %s %s %s' % row)
        return 3
    if not seen_block:
        print('the new build never appeared within the window')
        return 4
    return 0


if __name__ == '__main__':
    sys.exit(main())
