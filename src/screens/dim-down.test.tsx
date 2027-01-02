import { t as expectedSheetText } from '../sheet';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SCREENS as DEFS } from '../screens';


afterEach(cleanup);
describe('stage 3 polish: help says what is true', () => {
  it('CHANNELS help names no frequency screen; RADIO help has no plan order', () => {
    const ch = DEFS.find((d) => d.id === 'CHANNELS')!.help;
    expect(ch).not.toMatch(/the one screen that shows frequencies/i);
    expect(ch).not.toMatch(/designators, frequencies/i);
    expect(DEFS.find((d) => d.id === 'RADIO')!.help).not.toMatch(/plan/i);
  });
});
describe('#9: CAPTURES help', () => {
  it('says playback is there, not that there is none', () => {
    const help = DEFS.find((d) => d.id === 'CAPTURES')!.help;
    expect(help).toContain(expectedSheetText('screen-CAPTURES.help'));
    expect(help).not.toMatch(/no playback/i);
  });
});