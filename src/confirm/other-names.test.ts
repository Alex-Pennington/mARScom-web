import { t as expectedSheetText } from '../sheet';
import { describe, expect, it } from 'vitest';
import { namesIn, otherLines } from './other-names';


describe('whose names a send is checked against', () => {

  it('the question leads with the names found, by service, and says what could not be read', () => {
    const names = new Map([['PRAC-NCS', { kind: 'call' as const, service: 'mars' }], ['PRACTICE NET', { kind: 'net' as const, service: 'mars' }]]);
    const found = namesIn('hello prac-ncs see you at the  practice   net', names);
    expect(found.map((x) => x.name)).toEqual(['PRAC-NCS', 'PRACTICE NET']);
    expect(namesIn('PRAC-NCSX XPRAC-NCS', names)).toEqual([]);
    const l = otherLines(found, ['the net schedule'], 'ARS', () => 'MARS');
    expect(l[0]).toBe(expectedSheetText('others.found', { send: 'ARS', names: [
      expectedSheetText('others.found-name', { name: 'PRAC-NCS', service: 'MARS', kind: expectedSheetText('others.kind-call') }),
      expectedSheetText('others.found-name', { name: 'PRACTICE NET', service: 'MARS', kind: expectedSheetText('others.kind-net') }),
    ].join(', ') }));
    expect(l.at(-1)).toBe(expectedSheetText('others.not-checked', { what: 'the net schedule' }));
    expect(otherLines([], [], 'x', (k) => k)).toEqual([]);
  });
});