import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from '../msg/MsgList';
import { captureRows, nameTime, sourceText } from './Captures';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('walk defect 16: CAPTURES Source', () => {

  it('sourceText: any non-empty name; "-" for none', () => {
    expect(sourceText('ft897d')).toBe('ft897d');
    expect(sourceText('draws857')).toBe('draws857');
    expect(sourceText(null)).toBe('-');
    expect(sourceText('')).toBe('-');
  });
});
describe('CAPTURES', () => {

  it('the name gives only its leading time stamp', () => {
    expect(nameTime('20261125T182647Z_ANYTHING')).toBe(Date.UTC(2026, 10, 25, 18, 26, 47) / 1000);
    expect(nameTime('garbage')).toBeNull();
    const rows = captureRows({ captures: [{ name: '20261125T182647Z_ANYTHING', size: 1, open: true }] });
    expect(rows[0]).not.toHaveProperty('name');
    expect(JSON.stringify(rows)).not.toMatch(/ANYTHING/);
  });
});