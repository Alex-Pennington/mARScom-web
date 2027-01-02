import { t as expectedSheetText } from '../../sheet';
import { t } from '../../sheet';
import { cleanup, } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from '../msg/MsgList';
import { forgetCallPrompt } from './Identity';
import { hostWhy, settingOf, valueProblem } from './rows';

afterEach(() => {
  cleanup();
  forgetRemembered();
  forgetCallPrompt();
});
describe('rows.ts: settings_list rows as gale-web reads them', () => {

  it('a class or gate it cannot read errs safe: locked, and confirm', () => {
    expect(settingOf({ key: 'x', class: 'Operator', gate: 'maybe' })).toMatchObject({ locked: true, gate: 'confirm' });
    expect(settingOf({ key: 'x', class: 'operator', gate: 'none' })).toMatchObject({ locked: false, gate: 'none' });
    expect(settingOf({ label: 'no key' })).toBeNull();
  });
  it('every core text goes through safeText: a path is not drawn', () => {
    const s = settingOf({ key: 'k', class: 'operator', gate: 'none', label: 'L', value: 'v', why: '/srv/x/y' })!;
    expect(s.why).not.toMatch(/\/srv/);
  });
  it('a row that names or carries a frequency is dropped, alone or joined with its unit (review blocker 1)', () => {
    const row = (o: Record<string, unknown>) => settingOf({ key: 'k', label: 'L', class: 'operator', gate: 'none', type: 'text', value: 'x', ...o });
    // Made-up values only.
    for (const o of [
      { key: 'dial_hz' }, { key: 'freq' }, { key: 'net_dial' }, { label: 'Calling 1.111 MHz' }, { label: 'Net freq' }, { unit: 'kHz', value: '1111' },
      { unit: 'MHz', value: '11' }, { value: '1111111' }, { value: '11.1111' }, { value: '1111.111' }, { value: '1111 kHz' },
      { type: 'choice', choices: ['1111 kHz', 'off'], value: 'off' }, { type: 'int', min: 1, max: 1111111 },
    ]) expect(row(o), JSON.stringify(o)).toBeNull();
    for (const o of [{ value: '72', unit: 'h' }, { value: '4100' }, { value: '1440', unit: 'min' }]) expect(row(o), JSON.stringify(o)).not.toBeNull();
  });
  it('host plumbing is locked in gale-web whatever the core says; the least gates hold (review 2, 3)', () => {
    for (const key of ['store-root', 'store_root', 'link', 'link-socket', 'tx-cmd', 's5066-port', 'api-port', 'web-port', 's5066-peers', 'db-dir', 'keying-file']) {
      const s = settingOf({ key, label: 'X', class: 'operator', gate: 'none', type: 'text', value: 'v' })!;
      expect(s.locked, key).toBe(true);
      expect(valueProblem(s, 'w'), key).toBe(`locked: ${hostWhy()}`);
    }
    // The core's host-plumbing groups, whatever the key.
    for (const group of ['Paths', 'Ports', 'Link', 'Programs']) expect(settingOf({ key: 'anything', group, label: 'X', class: 'operator', gate: 'none' })!.locked, group).toBe(true);
    // Each service's host override (--SERVICE-own-address, --SERVICE-words) is host plumbing too.
    for (const key of ['alpha-own-address', 'bravo-words']) expect(settingOf({ key, label: 'X', class: 'operator', gate: 'none' })!.locked, key).toBe(true);
    for (const key of ['tx-mode', 'ptt-line', 'station', 'expire-h', 'parts-hold-h', 'ptt_line', 'expire_h']) {
      expect(settingOf({ key, label: 'X', class: 'operator', gate: 'none' })!.gate, key).toBe('confirm');
      expect(settingOf({ key, label: 'X', class: 'operator', gate: 'traffic' })!.gate, key).toBe('traffic');
    }
    expect(settingOf({ key: 'max-attempts', label: 'X', class: 'operator', gate: 'none' })!.gate).toBe('none');
  });
  it('valueProblem: range, choices, on/off, and a locked row is never sendable', () => {
    const int = settingOf({ key: 'e', type: 'int', min: 1, max: 720, unit: 'h', class: 'operator', gate: 'confirm' })!;
    expect(valueProblem(int, '0')).toBe('at least 1');
    expect(valueProblem(int, '721')).toBe('at most 720');
    expect(valueProblem(int, '4.5')).toBe(expectedSheetText('settings.range.int'));
    expect(valueProblem(int, '72')).toBeNull();
    const b = settingOf({ key: 'b', type: 'bool', class: 'operator', gate: 'none' })!;
    expect(b.choices).toEqual(['yes', 'no']);
    expect(valueProblem(b, 'on')).toBe('one of yes, no');
    expect(valueProblem(b, 'yes')).toBeNull();
    const a = settingOf({ key: 'service-calls', type: 'action', call: 'identity_set', class: 'operator', gate: 'none', label: 'Service calls' })!;
    expect(valueProblem(a, 'X')).toBe(t('settings.problem.action', { label: 'Service calls', call: 'identity_set' }));
    const l = settingOf({ key: 'c', type: 'text', class: 'locked', why: 'set once' })!;
    expect(valueProblem(l, 'X')).toBe('locked: set once');
  });
});