import { describe, expect, it } from 'vitest';
import { dtgText } from './rows';

// Task 1.6 (ui-review PLAN.md, E14): a DTG the UI writes itself, from created_at, when the core sends
// none. The UI writes DDHHMMZ MON YY, the core's form and ACP 167(I)'s (PDF p.89).
describe('dtgText', () => {
  const at = Date.UTC(2026, 11, 5, 4, 7) / 1000; // 05 Dec 2026 04:07Z

  it('the core\'s DTG wins whenever it is sent', () => {
    expect(dtgText({ dtg: '3290411', created_at: at })).toBe('3290411');
  });

  it('a created_at gives DDHHMMZ MON YY', () => {
    expect(dtgText({ created_at: at })).toBe('050407Z DEC 26');
    expect(dtgText({ created_at: Date.UTC(2027, 0, 31, 23, 59) / 1000 })).toBe('312359Z JAN 27');
  });

  it('no DTG and no created_at: a dash', () => {
    expect(dtgText({})).toBe('-');
  });
});
