import { describe, expect, it } from 'vitest';
import { contactTitle } from '../main/panels';
import { heardText } from './common';

// Task 1.12 (ui-review PLAN.md, E20): last heard as a time, HH:MMZ for today (UTC) and
// DD HH:MMZ before that, with the age as the hover text.
describe('last heard', () => {
  const now = Date.UTC(2026, 11, 5, 12, 0) / 1000; // 05 Dec 2026 12:00Z

  it('today as HH:MMZ, before today as DD HH:MMZ, the age as the hover', () => {
    expect(heardText(now - 900, now)).toEqual({ text: '11:45Z', hover: '15 min ago' });
    expect(heardText(Date.UTC(2026, 11, 5, 0, 1) / 1000, now)).toEqual({ text: '00:01Z', hover: '12 h ago' });
    expect(heardText(Date.UTC(2026, 11, 4, 23, 59) / 1000, now)).toEqual({ text: '04 23:59Z', hover: '12 h ago' });
    expect(heardText(null, now)).toEqual({ text: '-' });
  });

  it('MAIN Contacts: the hover adds the age', () => {
    const c = { address: 'AAM493', favourite: false, name: '', last: now - 900, score: null, sinad: 14.1 };
    expect(contactTitle(c, now)).toMatch(/; 15 min ago$/);
    expect(contactTitle({ ...c, last: null }, now)).not.toContain(';');
  });
});
