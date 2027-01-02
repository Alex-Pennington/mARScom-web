// One row per element in the published order of mARScom-audit #9, comment 8298413651.
// Only reads the checked-in ledger. An open row is never a passing verdict.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';

const raw = readFileSync(new URL('audit9.tsv', import.meta.url), 'utf8');
const [header, ...lines] = raw.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
assert.equal(header, 'element\tclass\tsource\tevidence');
const classes = ['PROVED', 'GONE', 'CANNOT HAPPEN', 'NEEDS HARDWARE', 'OPEN'];
const ledger = new Map();
for (const row of lines) {
  const fields = row.split('\t');
  const [id, status, source, evidence] = fields;
  assert.equal(fields.length, 4, id);
  assert(!ledger.has(id), 'Duplicate element ' + id);
  assert(classes.includes(status) && source.trim() && evidence.trim(), 'Invalid row ' + id);
  if (status === 'PROVED') {
    assert(/\.spec\.ts:\d+/.test(source) && /\b[0-9a-f]{7,40}\b/.test(source), 'Missing walk or revision ' + id);
  }
  if (status === 'GONE' || status === 'CANNOT HAPPEN') {
    assert(/:\d+/.test(source), 'Missing source location ' + id);
  }
  ledger.set(id, status);
}
assert.equal(ledger.size, 485);
const names = [...ledger.keys()].join('\n') + '\n';
assert.equal(createHash('sha256').update(names).digest('hex'),
  '6a3e093379e83d999284b09937fcfcb41ef63c97f60b3e5f5bcebb8d1b788128',
  'Element names or order changed since the published 305 + 180 list');
const states = [...ledger.values()];
for (const [name, rows] of [['literal', states.slice(0, 305)], ['other', states.slice(305)], ['all', states]]) {
  console.log(name, rows.length, ...classes.map(k => k + '=' + rows.filter(v => v === k).length));
}
if (process.argv.includes('--open')) {
  for (const [id, status] of ledger) if (status === 'OPEN') console.log(id);
}
if (states.includes('OPEN')) process.exitCode = 1;
