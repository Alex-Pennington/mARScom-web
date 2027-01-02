// gale-web against the core's contract (src/core/core-api.json, a copy of appliance-core's
// api/core-api.json). T0: nothing here needs a core, a browser or a station.
//  - the generated types are not stale (scripts/core-api.mjs check);
//  - every call gale-web may make is a command the core answers (also a tsc error: api.ts);
//  - the read lists in calls.ts are the contract's, not a second copy;
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { CORE_CALLS } from './api';
import { READ_ONLY, READ_ONLY_UNLESS } from './calls';
import { CONTRACT, CONTRACT_COMMANDS } from './core-api.gen';
import { conform } from './contract';

describe('the core contract', () => {
  it('core-api.gen.ts is generated from core-api.json as it stands', () => {
    execFileSync(process.execPath, ['scripts/core-api.mjs', 'check'], { cwd: process.cwd(), stdio: 'pipe', env: { ...process.env, GALE_CORE_DIR: '' } });
  });

  it('every call gale-web may make is one the core answers', () => {
    const known = new Set<string>(CONTRACT_COMMANDS);
    expect(CORE_CALLS.filter((c) => !known.has(c))).toEqual([]);
  });

  it("calls.ts reads are the contract's reads, and its read-unless fields are the contract's change_when", () => {
    const reads = CORE_CALLS.filter((c) => CONTRACT[c].class === 'read' && !CONTRACT[c].change_when);
    expect(CORE_CALLS.filter((c) => (READ_ONLY as readonly string[]).includes(c)).sort()).toEqual([...reads].sort());
    const unless = Object.fromEntries(CORE_CALLS.filter((c) => CONTRACT[c].change_when).map((c) => [c, CONTRACT[c].change_when!.join(',')]));
    expect(READ_ONLY_UNLESS).toEqual(unless);
  });

  it('the checker refuses run 5: reception inside messages[0]', () => {
    const m = { id: 'X-1', direction: 'in', from: 'A', to: 'B', prec: 'R', precedence: 'ROUTINE', state: 'received', attempts: 0, sends: 0,
      service: 's', world: 's', created_at: 1, updated_at: 1, body: '', receipt_for: '' };
    expect(conform('get', { ok: true, store_mode: 'real', messages: [{ ...m, reception: { report: 'none' } }] })).toContain(
      'get.messages[0].reception: a field the contract does not declare');
    expect(conform('get', { ok: true, store_mode: 'real', messages: [m], reception: { report: 'none' } })).toEqual([]);
  });

  it("takes a capture's reception with no service: null, as the core writes it (choice 6, 2026-12-09)", () => {
    const m = { id: 'DEC-1', direction: 'in', from: 'UNKNOWN', to: 'UNKNOWN', prec: 'R', precedence: 'ROUTINE', state: 'unverified',
      attempts: 0, sends: 0, service: '', world: '', created_at: 1, updated_at: 1, body: '', receipt_for: '' };
    const reception = { report: 'capture', service: null, channel: null, radio: 'rsp2', waveform: '110A', mode: '600S', rate_bps: 600,
      interleave: 'S', quality_db: 14.4, start_utc: '2026-12-09T09:13:04.189Z', end_utc: '2026-12-09T09:13:11.689Z' };
    expect(conform('get', { ok: true, store_mode: 'real', messages: [m], reception })).toEqual([]);
    expect(conform('get', { ok: true, store_mode: 'real', messages: [m], reception: { ...reception, service: 7 } })
      .some((e) => e.startsWith('get.reception.service:'))).toBe(true);
  });
});
