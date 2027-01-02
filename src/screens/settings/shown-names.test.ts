// SETTINGS shows a service by its table's name, never by the core's id (web#79). Pure functions: no core.
import { describe, expect, it } from 'vitest';
import type { ConfirmSpec } from '../../confirm/controller';
import type { Api } from '../../core/api';
import { servicesOf } from '../../core/services';
import { t } from '../../sheet';
import { askSet } from './acts';
import { valueText, type Setting } from './rows';

describe('the services row', () => {
  it('shows each service by its name; the id stays for a table with no other name, and other rows are not changed', () => {
    servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS' }, { service: 'mars', display_name: 'MARS' }] });
    expect(valueText({ key: 'services', value: 'mars amateur', unit: '' })).toBe('mars ARS');
    expect(valueText({ key: 'services', value: 'mars, amateur', unit: '' })).toBe('mars, ARS');
    expect(valueText({ key: 'note', value: 'amateur radio', unit: '' })).toBe('amateur radio');
  });

  it('names the services on both sides of the set question, also with an added service', () => {
    servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS' }, { service: 'mars', display_name: 'MARS' }, { service: 'alpha', display_name: 'XYZ' }] });
    const row: Setting = {
      id: 'services', key: 'services', group: 'station', label: 'Services', type: 'text', choices: [], unit: '', locked: false, gate: 'none',
      guide: '', value: 'mars amateur', why: '', applies: 'now', source: '', def: '', pendingRestart: false, help: '', warning: '', call: '',
    } as Setting;
    let spec: ConfirmSpec | undefined;
    askSet((x) => { spec = x; }, {} as Api, row, 'mars amateur alpha', () => {}, () => {});
    expect((spec!.lines as () => string[])()[0]).toBe(t('act.set.becomes', { label: 'Services', now: 'mars ARS', next: 'mars ARS XYZ' }));
  });
});
