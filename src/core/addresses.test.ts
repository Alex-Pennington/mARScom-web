// The core's address rules (core/addresses.ts), at their edges, and the BBS routes and ack-to
// checks that take them. Every value is made up.
import { t, t as expectedSheetText } from '../sheet';
import { describe, expect, it } from 'vitest';
import { isRi, isStationAddress, riProblem, stationList, stationOrRiProblem, stationProblem } from './addresses';
import { checkRule } from '../screens/bbs/BbsRoutes';
import { BBS_FIELDS, parseField } from '../screens/bbs/fields';

const S16 = 'A'.repeat(16);
const S17 = 'A'.repeat(17);

const invalid = (what: string, value: string, rule: string) => t('rule.not-rule', { what, value, rule });
const neither = (what: string) => t('rule.neither', { what, value: S17, station: t('rule.station'), ri: t('rule.ri') });

describe('the station or ALE address: 1-16 of A-Z, 0-9 and -', () => {
  it('16 is an address, 17 is not; 1 is', () => {
    expect(isStationAddress(S16)).toBe(true);
    expect(isStationAddress(S17)).toBe(false);
    expect(isStationAddress('A')).toBe(true);
    expect(isStationAddress('')).toBe(false);
  });
  it('all digits and a leading or trailing - are addresses (the core allows them); lowercase is not', () => {
    for (const v of ['1234', '-AAM491', 'AAM491-', 'AAM-491']) expect(isStationAddress(v), v).toBe(true);
    for (const v of ['aam491', 'AAM 491', 'AAM491/P', 'AAM_491']) expect(isStationAddress(v), v).toBe(false);
    expect(stationProblem('aam491', 'call')).toBe(expectedSheetText('rule.not-capitals', { what: 'call', value: 'aam491' }));
    expect(stationProblem(S17, 'call')).toBe(invalid('call', S17, t('rule.station')));
  });
  it('a list: commas or spaces, each checked, a cap on how many', () => {
    expect(stationList('AAM491, AAM492 AAM493')).toEqual(['AAM491', 'AAM492', 'AAM493']);
    expect(stationList(`AAM491,${S17}`)).toBe(invalid('addresses', S17, t('rule.station')));
    expect(stationList('A,B,C', 'own', 2)).toBe(t('rule.up-to', { what: 'own', max: 2 }));
    expect(stationList('')).toEqual([]);
  });
});

describe('the RI: 3-12 of A-Z, 0-9 and -, a letter, no - at either end', () => {
  it('3 and 12 are RIs; 2 and 13 are not', () => {
    expect(isRi('RUA')).toBe(true);
    expect(isRi('RUEOAAA-1234')).toBe(true);
    expect('RUEOAAA-1234'.length).toBe(12);
    expect(isRi('RU')).toBe(false);
    expect(isRi('RUEOAAA-12345')).toBe(false);
  });
  it('all digits, a leading or trailing -, and lowercase are not RIs', () => {
    for (const v of ['1234', '-RUEO', 'RUEO-', 'rueo']) expect(isRi(v), v).toBe(false);
    expect(isRi('R-1')).toBe(true);
    expect(riProblem('1234')).toBe(invalid('RI', '1234', t('rule.ri')));
    expect(riProblem('rueo')).toBe(expectedSheetText('rule.not-capitals', { what: 'RI', value: 'rueo' }));
  });
  it('the guard list takes either', () => {
    expect(stationOrRiProblem('AAM491')).toBeNull();
    expect(stationOrRiProblem(S16)).toBeNull();
    expect(stationOrRiProblem(S17)).toBe(neither('call or RI'));
  });
});

describe('every place gale-web checks an address takes the core\'s rules', () => {
  it('BBS routes and ack-to: 16 taken, 17 refused', () => {
    const base = { id: null, match: 'X', route: 'r', ale: '', key: '', sched: '', compress: false, mark_processed: true };
    expect(checkRule({ ...base, ale: S16 }, []).ok).toBe(true);
    expect(checkRule({ ...base, ale: S17 }, [])).toMatchObject({ ok: false, why: invalid(t('bbs-routes.noun-ale'), S17, t('rule.station')) });
    const ackTo = BBS_FIELDS.find((f) => f.key === 'ack_to')!;
    expect(parseField(ackTo, S16)).toMatchObject({ ok: true });
    expect(parseField(ackTo, S17)).toMatchObject({ ok: false });
  });
});
