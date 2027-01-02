// SETTINGS shows a service by its table's name, never by the core's id (web#79). Pure functions: no core.
import { describe, expect, it } from 'vitest';
import { servicesOf } from '../../core/services';
import { valueText } from './rows';

describe('the services row', () => {
  it('shows each service by its name; the id stays for a table with no other name, and other rows are not changed', () => {
    servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS' }, { service: 'mars', display_name: 'MARS' }] });
    expect(valueText({ key: 'services', value: 'mars amateur', unit: '' })).toBe('mars, ARS');
    expect(valueText({ key: 'services', value: 'mars, amateur', unit: '' })).toBe('mars, ARS');
    expect(valueText({ key: 'note', value: 'amateur radio', unit: '' })).toBe('amateur radio');
  });
});
