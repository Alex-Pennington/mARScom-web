// web#67: a source of our own addresses with no file reads as plain words on MAIN and SETTINGS.
import { afterEach, describe, expect, it } from 'vitest';
import amateur from '../../../plans/services/amateur.json';
import { servicesOf } from '../../core/services';
import { setLang } from '../../sheet';
import { ownAddressesText } from './panels';

afterEach(() => setLang(null));

describe('own addresses, no file', () => {
  it.each(['en', 'ste'])('%s: says none is set, and not "no file"', (l) => {
    setLang(l);
    const line = ownAddressesText([{ service: null, file: false, addresses: [] }]);
    expect(line).toContain('station none set');
    expect(line).not.toMatch(/no file/);
  });
});

describe('own addresses, the name of a service', () => {
  it.each(['en', 'ste'])('%s: the name that the station table gives, never the id (web#67)', (l) => {
    setLang(l);
    expect(amateur.display_name.toLowerCase()).not.toBe('amateur');
    servicesOf({ ok: true, services: [{ service: 'amateur', display_name: amateur.display_name }] });
    const line = ownAddressesText([{ service: 'amateur', file: true, addresses: ['QQ9AAA1'] }]);
    expect(line).toContain(`${amateur.display_name} QQ9AAA1`);
    expect(line).not.toContain('amateur');
  });
});
