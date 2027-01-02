// The day box help of REPORTS: its keys come from the key table (box.up, box.down, msg-reports.pageUp and pageDown),
// and the finished line is pinned here.
import { describe, expect, it } from 'vitest';
import { applyScreenRow, t } from '../../sheet';
import { dayStep } from './Reports';

describe('reports-day-help', () => {
  it.each(['new:en', 'new:ste'])('names the day box keys (%s)', (row) => {
    applyScreenRow(row);
    const got = t('reports-day-help', { label: 'Day' });
    applyScreenRow('new:en');
    expect(got).toBe('Day: YYYY-MM-DD. Up a day earlier, Down a day later, PageUp/PageDown a month, the wheel a day per notch.');
  });
});

describe('the keys of a day box', () => {
  it('are the four that moved the day before the key table held them, and no other', () => {
    expect(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].map(dayStep)).toEqual([[-1, 0], [1, 0], [0, -1], [0, 1]]);
    expect(['Enter', 'ArrowLeft', 'ArrowRight', 'Tab'].map(dayStep)).toEqual([undefined, undefined, undefined, undefined]);
  });
});
