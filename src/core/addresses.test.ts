// The core's address rules (core/addresses.ts), at their edges, and every place gale-web checks an
// address taking them: setup, forms, identity_set, own addresses, the book, compose, retransmit and
// the BBS guard, alias, routes and ack-to. Every value is made up.
import { t, t as expectedSheetText } from '../sheet';
import { withYes } from './yes';
import { describe, expect, it } from 'vitest';
import { servicesOf } from './services';
import { callRule, isCallAddress, isRi, isStationAddress, riProblem, stationList, stationOrRiList, stationOrRiProblem, stationProblem } from './addresses';
import { makeApi } from './api';
import { StubCore, StubTransport } from './stub';
import { callsOf } from '../screens/settings/acts';
import { entryOf } from '../screens/settings/Book';
import { settingOf, valueProblem } from '../screens/settings/rows';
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
  const api = () => {
    const core = new StubCore();
    return { core, api: makeApi(new StubTransport(core, 0)) };
  };
  it('first start (the stub core, form SETUP): the new call rule, 3 to 12', async () => {
    const { core, api: a } = api();
    core.setupNeeded = true;
    for (const [call, say] of [[S16.slice(0, 13), /at most 12/], ['A1', /3 to 12/], ['1234', /3 to 12/], ['AB1-', /3 to 12/]] as const) {
      expect((await a.form_check({ form: 'SETUP', call })).problems).toEqual([{ field: 'call', problem: expect.stringMatching(say) }]);
    }
    expect((await a.form_check({ form: 'SETUP', call: 'AAM491' })).problems).toEqual([]);
  });
  it('a form\'s station field (the stub core, form BOOK): 1 and 16 taken, 17 refused', async () => {
    const { api: a } = api();
    const chk = async (v: string) => (await a.form_check({ form: 'BOOK', name: 'X', call: v })).problems as { field: string }[];
    expect((await chk(S17)).some((p) => p.field === 'call')).toBe(true);
    expect((await chk(S16)).some((p) => p.field === 'call')).toBe(false);
    expect((await chk('A')).some((p) => p.field === 'call')).toBe(false);
  });
  it("identity_set and the call prompt take identity_set's own rule: 1-15 of A-Z, 0-9 and @, case-folded, duplicates dropped, 32 at most", async () => {
    const { api: a } = api();
    const A15 = 'A'.repeat(15);
    expect(callsOf(`n0call ${A15} N0CALL N0CALL@`)).toEqual(['N0CALL', A15, 'N0CALL@']);
    expect(callsOf(S16)).toBe(invalid(t('act.ident.what-bare'), S16, callRule()));
    expect(callsOf(S16, 'Practice')).toBe(invalid(t('act.ident.what', { name: 'Practice' }), S16, callRule()));
    expect(callsOf('N0-CALL')).toBe(invalid(t('act.ident.what-bare'), 'N0-CALL', callRule()));
    expect(callsOf(Array.from({ length: 33 }, (_, i) => `N${i}CALL`).join(' '))).toBe(t('rule.up-to', { what: t('act.ident.what-bare'), max: 32 }));
    expect(isCallAddress('1234')).toBe(true);
    expect((await a.identity_set('amateur', S16)).ok).toBe(false);
    expect((await a.identity_set('amateur', 'n0call N0CALL')).addresses).toEqual(['N0CALL']);
    expect((await a.identity_set('amateur', `N0CALL,${A15}`)).ok).toBe(true);
  });
  it('the station call (SETTINGS, the core\'s `station` row, type call), in gale-web and the stub core', async () => {
    const { api: a } = api();
    const call = settingOf({ key: 'station', type: 'call', class: 'operator', gate: 'confirm' })!;
    // A changed call takes the core's rule; the call the station already has stays, up to 16.
    const words = (v: string) => invalid(t('settings.station-call'), v, t('rule.station-call'));
    for (const good of ['ABC', 'N0-CALL', S16.slice(0, 12)]) expect(valueProblem(call, good)).toBeNull();
    for (const bad of [S17, S16, S16.slice(0, 13), 'AB', '1234', '-AB1', 'AB1-', 'ALL']) expect(valueProblem(call, bad)).toBe(words(bad));
    for (const kept of [S16, 'AB']) expect(valueProblem({ ...call, value: kept }, kept)).toBeNull();
    expect(valueProblem({ ...call, value: 'AB' }, 'CD')).toBe(words('CD'));
    const set = (value: string) => withYes(() => a.settings_set({ key: 'station', value, confirm: 'Y' }));
    const rule = 'station: a station call: 3 to 12 of A-Z, 0-9 and -, with at least one letter, no - first or last, not ALL';
    for (const bad of [S17, S16.slice(0, 13), 'AB', '1234', '-AB1', 'AB1-', 'ALL']) expect((await set(bad)).error).toBe(rule);
    expect((await set(S16.slice(0, 12))).ok).toBe(true);
  });
  it('the stub core: a station call that it already has stays valid', async () => {
    const { core, api: a } = api();
    core.settings.op.op.station = 'AB';
    expect((await withYes(() => a.settings_set({ key: 'station', value: 'ab', confirm: 'Y' }))).ok).toBe(true);
  });
  it("the book: its own rule, the core's book_put (2 to 12), in gale-web and the stub core", async () => {
    const { api: a } = api();
    const svc = servicesOf(await a.services_list());
    expect(entryOf({ name: 'X', call: S16.slice(0, 12), service: 'mars' }, svc)).toMatchObject({ call: S16.slice(0, 12) });
    expect(entryOf({ name: 'X', call: S16.slice(0, 13), service: 'mars' }, svc)).toBe(t('book-problem.call', { call: S16.slice(0, 13) }));
    expect((await a.book_put({ name: 'X', call: S16.slice(0, 13), service: 'mars' })).ok).toBe(false);
    expect((await a.book_put({ name: 'X', call: S16.slice(0, 12), service: 'mars' })).ok).toBe(true);
  });
  it('compose (the stub core\'s compose_check): the routing line takes what the core takes, an RI of 3 to 12', async () => {
    const { api: a } = api();
    const issue = async (routing: string) => ((await a.compose_check({ template: 'GENADMIN_SIMPLE', prec: 'R', routing, to: 'AAM492', subj: 'X', remarks: 'X' })).issues as { field: string; text: string }[]).find((i) => i.field === 'routing')?.text;
    expect(await issue(`AAM492 ${S17}`)).toBe(`Addressees (heading line): "${S17}" isn't a call sign or routing indicator.`);
    expect(await issue('AAM492 AB')).toContain('"AB"');
    expect(await issue('AAM492 RUEOAAA')).toBeUndefined();
    expect(stationOrRiList('AAM492, RUEO')).toEqual(['AAM492', 'RUEO']);
  });
  it('BBS routes and ack-to: 16 taken, 17 refused', () => {
    const base = { id: null, match: 'X', route: 'r', ale: '', key: '', sched: '', compress: false, mark_processed: true };
    expect(checkRule({ ...base, ale: S16 }, []).ok).toBe(true);
    expect(checkRule({ ...base, ale: S17 }, [])).toMatchObject({ ok: false, why: invalid(t('bbs-routes.noun-ale'), S17, t('rule.station')) });
    const ackTo = BBS_FIELDS.find((f) => f.key === 'ack_to')!;
    expect(parseField(ackTo, S16)).toMatchObject({ ok: true });
    expect(parseField(ackTo, S17)).toMatchObject({ ok: false });
  });
});
