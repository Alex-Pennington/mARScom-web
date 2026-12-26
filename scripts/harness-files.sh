#!/bin/bash
# The browser specs of the round trip are files of mARScom-harness. This checkout's own tests (logic.spec.ts,
# e2e/walk.spec.ts, the type check) use them: take them into e2e-roundtrip/ at one named harness commit. The
# assembled suite tree has them from the index and does not run this.
set -euo pipefail
commit=f3913486aaeea7e8577fd8479b8b850491a184d0
cd "$(dirname "$0")/.."
git init -q .harness
git -C .harness fetch -q --depth=1 https://github.com/Alex-Pennington/mARScom-harness.git "$commit"
git -C .harness ls-tree --name-only "$commit" apps/gale-web/e2e-roundtrip/ | while read -r path; do
    git -C .harness cat-file blob "$commit:$path" >"e2e-roundtrip/${path##*/}"
done
rm -rf .harness
# The fetched files and this list are not files of this repository.
printf '*\n!logic.spec.ts\n' >e2e-roundtrip/.gitignore
echo "e2e-roundtrip/: the files of mARScom-harness $commit"
