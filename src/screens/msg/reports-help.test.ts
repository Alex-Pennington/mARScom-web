// The day box help of REPORTS. Its Up and Down tokens are the list keys' (the box's own keys stand in Reports.tsx,
// in no key table), so the finished line is pinned here.
import { describe, expect, it } from 'vitest';
import { applyScreenRow, t } from '../../sheet';

describe('reports-day-help', () => {
  it.each(['new:en', 'new:ste'])('names the day box keys (%s)', (row) => {
    applyScreenRow(row);
    const got = t('reports-day-help', { label: 'Day' });
    applyScreenRow('new:en');
    expect(got).toBe('Day: YYYY-MM-DD. Up a day earlier, Down a day later, PageUp/PageDown a month, the wheel a day per notch.');
  });
});
