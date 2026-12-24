#!/usr/bin/env bash
# TEMPORARY: (1) a card with a KEY line fails; (2) a changed sheet key changes the help list, no other edit.
set -u
s=$1
card="$s/apps/gale-web/src/core/core-guide/MSG-OUTBOX.page"
echo "== guide coverage, unchanged"; python3 -I "$s/tests/test_guide_coverage.py" GuideCoverage.test_shipped >/dev/null 2>&1; a=$?; echo "exit $a"
cp "$card" "$RUNNER_TEMP/card.bak"; printf 'KEY z A typed key.\n' >> "$card"
echo "== guide coverage, MSG-OUTBOX with a KEY line"; python3 -I "$s/tests/test_guide_coverage.py" GuideCoverage.test_shipped 2>&1 | tail -12; b=${PIPESTATUS[0]}; echo "exit $b"
cp "$RUNNER_TEMP/card.bak" "$card"
cat > "$RUNNER_TEMP/list.test.ts" <<'T'
import { it } from 'vitest';
import { applyScreenRow } from './sheet';
import { pageOf } from './screens/guide/Guide';
it('prints the Out Box keys', () => {
  applyScreenRow('new:en');
  const lines = pageOf({ id: 'MSG-OUTBOX', screens: ['MSG-OUTBOX'], title: 'Out Box', text: 'x' })!.lines;
  console.log(lines.slice(lines.findIndex((l) => l.endsWith(':'))).join('\n'));
});
T
cp "$RUNNER_TEMP/list.test.ts" src/zz-verify-list.test.ts
npx vitest run src/zz-verify-list.test.ts --reporter=verbose --silent=false > "$RUNNER_TEMP/keys.before" 2>&1; c=$?
cp sheets/new/msg.json "$RUNNER_TEMP/msg.bak"
python3 - <<'T'
import json
p = 'sheets/new/msg.json'
d = json.load(open(p))
e = d['keys']['msg-outbox']['hold']
e['key'] = 'j'; e.pop('show', None)
json.dump(d, open(p, 'w'), indent=2)
T
npx vitest run src/zz-verify-list.test.ts --reporter=verbose --silent=false > "$RUNNER_TEMP/keys.after" 2>&1; d=$?
cp "$RUNNER_TEMP/msg.bak" sheets/new/msg.json; rm src/zz-verify-list.test.ts
echo "== help list, then the same after only the sheet changed (hold -> j)"
diff <(grep '^  ' "$RUNNER_TEMP/keys.before") <(grep '^  ' "$RUNNER_TEMP/keys.after"); e=$?
echo "== unchanged sheet:"; grep '^  ' "$RUNNER_TEMP/keys.before"
[ $a = 0 ] && [ $b != 0 ] && [ $c = 0 ] && [ $d = 0 ] && [ $e = 1 ]
