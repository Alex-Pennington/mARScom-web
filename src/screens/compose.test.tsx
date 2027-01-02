import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setProfile } from '../sheet';
import { memberMap, type FormField } from './Compose';


afterEach(() => {
  cleanup();
  setProfile(null);
});
describe('memberMap and buildRequest', () => {


  it('a template with only the over-the-air station fills that from To', () => {
    const f: FormField[] = [{ key: 'to_station', label: 'To', kind: 'call' }, { key: 'subject', label: 'Subject', kind: 'text' }, { key: 'text', label: 'Text', kind: 'lines' }];
    expect(memberMap(f)).toEqual({ to: ['to_station'], subject: 'subject', text: 'text' });
  });
});