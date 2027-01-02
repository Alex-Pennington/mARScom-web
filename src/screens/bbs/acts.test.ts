import { describe, expect, it } from 'vitest';
import { bbsChanges } from './acts';


describe('bbsChanges', () => {
  it('only fields that differ, never a fixed one', () => {
    expect(bbsChanges({ purge_days: 30, machine_mode: false }, { purge_days: 30, machine_mode: true, machine_call: 'X' })).toEqual({ machine_mode: true });
  });
});