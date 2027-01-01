// web#67: a source of our own addresses with no file reads as plain words on MAIN and SETTINGS.
import { afterEach, describe, expect, it } from 'vitest';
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
