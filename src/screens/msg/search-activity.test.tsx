import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from './MsgList';
import { activityLine } from './Activity';
import { searchRequest, EMPTY_SEARCH } from './Search';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('MSG-SEARCH', () => {


  it('searchRequest sends only what was filled, the filters in the spec\'s order', () => {
    expect(searchRequest({ ...EMPTY_SEARCH, vals: { ...EMPTY_SEARCH.vals, types: ' SITREP ' }, filters: ['discarded', 'delivered'], expr: ' ' }))
      .toEqual({ sender: undefined, serial: undefined, dtg: undefined, recipient: undefined, types: 'SITREP', filters: 'delivered,discarded', expr: undefined, limit: 200 });
  });
});
describe('MSG-ACTIVITY', () => {


  it('a line in words: time, direction and route on IN/OUT, the id, the text', () => {
    expect(activityLine({ seq: 1, ts: 1795579872, id: 'AAM491-17', text: 'queued  ROUTINE\nfor AAM492', dir: 'out', route: 'R' }, 'io'))
      .toBe('04:11:12Z  OUT  R  AAM491-17  queued ROUTINE for AAM492');
    expect(activityLine({ seq: 1, text: 'x' }, 'app')).toBe('--:--:--Z  x');
  });
});