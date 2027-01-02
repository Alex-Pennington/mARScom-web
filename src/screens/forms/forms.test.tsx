import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from '../msg/MsgList';
import { BUILT_IN_ACTION, formGate, formRequest } from './gates';
import { formRows } from './Forms';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('which question a form gets (gale_term.py:2731-2741, 3277-3300)', () => {
  it('queued-traffic forms take the traffic gate; net_tape only unless send goes as N', () => {
    for (const f of ['BUNDLE_SEND', 'CARD_SEND', 'PARTS_ASK', 'PARTS_REPEAT', 'PARTS_QUEUE']) expect(formGate(f, 'built in', {}).kind, f).toBe('traffic');
    expect(formGate('NET_TAPE', 'built in', { send: 'Y' }).kind).toBe('traffic');
    expect(formGate('NET_TAPE', 'built in', { send: '' }).kind).toBe('traffic');
    expect(formGate('NET_TAPE', 'built in', { send: 'n' }).kind).toBe('plain');
  });
  it('a keymaster acceptance names its station; card_check only unless keymaster goes as N', () => {
    expect(formGate('KEYMASTER', 'built in', { station: 'AAM495', answer: 'ACCEPT' })).toEqual({ kind: 'keymaster', action: 'keymaster_accept', station: 'AAM495' });
    expect(formGate('KEYMASTER', 'built in', { station: 'AAM495', answer: '' }).kind).toBe('keymaster');
    expect(formGate('KEYMASTER', 'built in', { station: 'AAM495', answer: 'REFUSE' }).kind).toBe('refuse');
    expect(formGate('CARD_CHECK', 'built in', { station: 'AAM493', keymaster: 'Y' }).kind).toBe('keymaster');
    expect(formGate('CARD_CHECK', 'built in', { station: 'AAM493', keymaster: '' }).kind).toBe('keymaster');
    expect(formGate('CARD_CHECK', 'built in', { station: 'AAM493', keymaster: 'N' }).kind).toBe('plain');
  });
  it('template changes, plain forms, and fail-closed for any form not built in', () => {
    expect(formGate('FORM_EDIT', 'built in', {}).kind).toBe('template');
    expect(formGate('FORM_RESET', 'built in', {}).kind).toBe('template');
    expect(formGate('BOOK', 'built in', {}).kind).toBe('plain');
    expect(formGate('BOOK', 'edited here', {}).kind).toBe('unknown');
    expect(formGate('BOOK', 'from bundle NCS-A', {}).kind).toBe('unknown');
    expect(formGate('WX_NET', 'built in', {}).kind).toBe('unknown');
    // Every built-in form of 0fb6c5b is named (forms/*.form).
    expect(Object.keys(BUILT_IN_ACTION).sort()).toEqual(['BACKUP', 'BOOK', 'BUNDLE_LOAD', 'BUNDLE_MAKE', 'BUNDLE_SEND', 'CARD_CHECK', 'CARD_LOAD', 'CARD_SAVE', 'CARD_SEND', 'CHANNEL', 'FORM_EDIT', 'FORM_RESET', 'HANDOUT_LOAD', 'KEYMASTER', 'KEY_OPEN', 'NET_TAPE', 'PARTS_ASK', 'PARTS_QUEUE', 'PARTS_REPEAT', 'RESTORE', 'SCHEDULE', 'SETUP']);
  });
  it('a field never overrides the request\'s own names', () => {
    expect(formRequest('BOOK', { name: 'X', cmd: 'purge', form: 'OTHER', expect_store: 'training', rid: '9' })).toEqual({ form: 'BOOK', name: 'X' });
  });
});
describe('FORMS and FORM-EDIT on screen', () => {

  it('formRows sorts by order and leaves SETUP out', () => {
    expect(formRows({ forms: [{ id: 'B', order: 2 }, { id: 'SETUP', order: 0 }, { id: 'A', order: 1 }] }).map((f) => f.id)).toEqual(['A', 'B']);
  });
});