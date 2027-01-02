// RETRANSMIT's From and the words for our own message (web#79). Pure functions: no core.
import { describe, expect, it } from 'vitest';
import type { ConfirmSpec } from '../../confirm/controller';
import type { Api } from '../../core/api';
import { servicesOf } from '../../core/services';
import { t } from '../../sheet';
import { askRetransmit, retransmitFrom, sendsText } from './acts';

const list = servicesOf({ ok: true, services: [
  { service: 'mars', display_name: 'MARS', identity: false },
  { service: 'amateur', display_name: 'ARS', identity: true, addresses: ['TESTZ'] },
  { service: 'shares', display_name: 'SHARES', identity: true, addresses: [] },
] });

describe('RETRANSMIT proposes From', () => {
  it("as this station's address in the message's service", () => {
    expect(retransmitFrom(list, { service: 'amateur' }, 'AAM491')).toBe('TESTZ');
    expect(retransmitFrom(list, { world: 'amateur' }, 'AAM491')).toBe('TESTZ');
    expect(retransmitFrom(list, { service: 'mars' }, 'AAM491')).toBe('AAM491');
    expect(retransmitFrom(list, {}, 'AAM491')).toBe('AAM491');
  });
  it('without the "@" of an identity file, and as the station\'s call in Practice traffic', () => {
    const at = servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS', identity: true, addresses: ['TESTZ@'] }] });
    expect(retransmitFrom(at, { service: 'amateur' }, 'AAM491')).toBe('TESTZ');
    expect(retransmitFrom(at, { service: 'amateur' }, 'AAM491', true)).toBe('AAM491');
  });
  it("and never as the station's call for a service that has its own identity and no address", () => {
    expect(retransmitFrom(list, { service: 'shares' }, 'AAM491')).toBe('');
  });
});

describe('our own message', () => {
  it('is not said to be as received', () => {
    expect(sendsText(false, true)).toBe(t('view-sends.own'));
    expect(sendsText(true, true)).toBe(t('view-sends.own-corrected'));
    expect(sendsText(false)).toBe(t('view-sends.received'));
    expect(t('view-sends.own')).not.toContain('received');
  });
});

describe('the RETRANSMIT question', () => {
  // The question only: no core is called before the y.
  const question = (own: boolean) => {
    const asked: ConfirmSpec[] = [];
    askRetransmit((spec) => asked.push(spec), {} as Api, { id: 'm1' }, { to: 'TESTB', de: '', ale: '', key: '', compress: false, lines: '' }, () => {}, false, own);
    const lines = asked[0].lines;
    return typeof lines === 'function' ? lines('') : lines;
  };
  it('says "as written" for our own message, not "as received"', () => {
    expect(question(true)).toContain(t('view-sends.own'));
    expect(question(true)).not.toContain(t('view-sends.received'));
    expect(question(false)).toContain(t('view-sends.received'));
  });
});
