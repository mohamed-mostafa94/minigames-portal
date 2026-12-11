import subprocess, sys
OWN = ['2048', 'snake', 'alnaji', 'arrowmiz', 'block-puzzle-2026', 'snake-2026',
       'box-games-sudoku', 'box-games-jawahir']
total = safe = 0
for L in ('', 'ar/', 'fr/'):
    args = ['tools/gen/model.py', '--unify', L + 'game/2048/index.html'] + \
           ['%sgame/%s/index.html' % (L, s) for s in OWN]
    r = subprocess.run([sys.executable] + args, capture_output=True, text=True)
    for line in r.stdout.strip().splitlines():
        total += 1
        if line.rstrip().endswith('SAFE'):
            safe += 1
        else:
            print(line)
    if r.stderr.strip():
        print('ERR', r.stderr.strip()[-300:])
print('SAFE %d / %d' % (safe, total))
