import subprocess, re

B = 'https://boxgames-f0s.pages.dev'
home = subprocess.run(['curl', '-s', B + '/'], capture_output=True, text=True).stdout
for s in ['slope', 'connect-4', 'moto-x3m']:
    for m in re.finditer(re.escape('/%s/' % s), home):
        print(s, '::', repr(home[max(0, m.start() - 160):m.start() + 80]))
        print('---')
