import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from './MsgList';
import { monthGrid, parseDay, shiftDay } from './Reports';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('MSG-REPORTS', () => {


  it('the day helpers', () => {
    expect(parseDay('2026-02-29')).toBeNull();
    expect(parseDay('2028-02-29')).not.toBeNull();
    expect(shiftDay('2026-01-31', 0, 1)).toBe('2026-02-28');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(monthGrid('2026-11-25')[0]).toEqual([0, 0, 0, 0, 0, 0, 1]); // 1 Nov 2026 is a Sunday
  });
});