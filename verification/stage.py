"""Stage Web only in a remote-free Phase 6 verification pair."""
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
web = Path(__file__).resolve().parents[1]
g, p = root/'pair/G', root/'pair/P'
target = g/'apps/gale-web'


def git(base, *args):
    return subprocess.check_output(['git', '-C', base, *args], text=True).strip()


def check(ok, reason):
    if not ok:
        sys.exit(reason)


check(not git(g, 'remote') and not git(p, 'remote'), 'Use a disposable pair without remotes')
check(git(p, 'write-tree') == 'c5d4ff63ad983d0954de90bc8e0e8f97f8bc5511', 'Wrong Apps tree')
check(git(g, 'rev-parse', 'HEAD') == '9e790b613d5d88330b50681082e6b70f83ca57d8', 'Wrong Greybeard pin')
files = git(target, 'ls-files').splitlines()
check(len(files) == 455, 'Unexpected web file set')
adapted = {
    'vite.config.ts', 'e2e-real/parity.spec.ts', 'e2e-real/radio.spec.ts',
    'e2e-real/real.spec.ts', 'e2e-real/setup.spec.ts', 'e2e-real/w2.spec.ts',
    'e2e-real/w3-bbs.spec.ts', 'e2e-real/w4.spec.ts',
    'scripts/core-api.mjs', 'scripts/core-guide.mjs', 'scripts/check-offline.test.mjs',
    'e2e/task-walk.ts', 'e2e/tuner-sim.ts', 'e2e-roundtrip/payload-air.spec.ts',
    'e2e-roundtrip/roundtrip.spec.ts', 'src/sheet.test.ts', '.gitignore',
    'playwright.config.ts', 'playwright.real.config.ts', 'README.md', 'package.json',
}
for name in files:
    check((web/name).is_file(), f'Missing {name}')
    if name not in adapted:
        check((target/name).read_bytes() == (web/name).read_bytes(), f'Unexpected drift in {name}')
check(len([x for x in (web/'operator').rglob('*') if x.is_file() and '__pycache__' not in x.parts]) == 44, 'Incomplete operator overlay')
for path in (g/'docs/references/cisa').glob('*'):
    check(path.read_bytes() == (web/'docs/references/cisa'/path.name).read_bytes(), f'Field guide drift in {path}')
for path in (web/'operator').rglob('*'):
    if path.is_file() and '__pycache__' not in path.parts:
        dest = g/path.relative_to(web/'operator')
        check(dest.read_bytes() == path.read_bytes(), f'Operator drift in {dest}')
        shutil.copy2(path, dest)
for name in files + ['e2e-real/local.spec.ts', 'tests/make_test_lang.py', 'plans/services/amateur.json']:
    dest = target/name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(web/name, dest)
shutil.copytree(web/'docs/ui-review', target/'docs/ui-review', dirs_exist_ok=True)
shutil.copytree(web/'docs/references/cisa', target/'docs/references/cisa', dirs_exist_ok=True)
subprocess.run([sys.executable, '-B', root/'mARScom-contracts/check.py', g, p], check=True)
print('Verified Web source, operator overlay and assembled contracts')
