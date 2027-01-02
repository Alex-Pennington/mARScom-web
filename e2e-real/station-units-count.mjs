// Counts, by element name, how many of the 305 elements the units-*.spec.ts walks ask for.
//   node e2e-real/station-units-count.mjs
// An element counts when a walk names it in getByTestId(), or in a constant that getByTestId() takes, and an
// assertion or a click uses it. toHaveCount(0) alone does not count: it says that the element is not there.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const list = readFileSync(join(here, 'station-units-305.txt'), 'utf8').split('\n').filter(Boolean);
const table = readFileSync(join(here, 'station-units.md'), 'utf8');
const files = readdirSync(here).filter((f) => /^units-.*\.spec\.ts$/.test(f)).sort();
const found = new Map();
for (const f of files) {
  const text = readFileSync(join(here, f), 'utf8');
  const named = new Map([...text.matchAll(/^const (\w+) = '([\w-]+)';$/gm)].map((m) => [m[1], m[2]]));
  for (const line of text.split('\n')) {
    if (/\.toHaveCount\(0/.test(line)) continue;
    for (const m of line.matchAll(/getByTestId\((?:'([\w-]+)'|(\w+))\)/g)) {
      const id = m[1] ?? named.get(m[2]);
      if (id) found.set(id, (found.get(id) ?? new Set()).add(f.replace('.spec.ts', '')));
    }
  }
}
// The elements of this work: those that its table names, in its second column.
const part = table.split('## The elements of these screens')[1].split('\n## ')[0];
const rows = part.split('\n').filter((l) => /^\| [A-Z]/.test(l) && !l.startsWith('| Screen')).map((l) => l.split('|').map((c) => c.trim()));
const mine = rows.flatMap((r) => r[2].split(', ').map((id) => ({ id, screen: r[1], said: r[3] })));
const wrong = mine.filter((m) => !list.includes(m.id)).map((m) => m.id);
if (wrong.length) throw new Error(`not one of the 305: ${wrong.join(', ')}`);
if (new Set(mine.map((m) => m.id)).size !== mine.length) throw new Error('an element is in the table twice');
const covered = mine.filter((m) => found.has(m.id));
const open = mine.filter((m) => !found.has(m.id));
for (const m of covered) console.log(`${m.screen.padEnd(9)} ${m.id.padEnd(24)} ${[...found.get(m.id)].join(', ')}`);
for (const m of open) console.log(`${m.screen.padEnd(9)} ${m.id.padEnd(24)} OPEN: ${m.said}`);
const also = list.filter((id) => found.has(id) && !mine.some((m) => m.id === id));
console.log(`\nOf the 305: ${list.length}. In the table: ${mine.length}. Covered: ${covered.length}. Open: ${open.length}.`);
console.log(`Also asked for, but owned by another list: ${also.length}${also.length ? ` (${also.join(', ')})` : ''}.`);
console.log(`Of the 305 not asked for here: ${list.length - covered.length - also.length}.`);
