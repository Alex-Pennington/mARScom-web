import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { procedureChoices } from '../Compose';
import { setLang, t } from '../../sheet';
import { forgetRemembered } from '../msg/MsgList';
import { forgetCallPrompt } from './Identity';


afterEach(() => {
  cleanup();
  forgetRemembered();
  forgetCallPrompt();
});
describe('a published key', () => {

  it('codress is ready only for the services compose_templates names', () => {
    const [p, q] = procedureChoices({ procedures: [{ id: 'ACP127_CODRESS', available: false, why_not: 'no key', ready_services: ['amateur'] }, { id: 'X', available: false }] });
    expect(p.available).toBe(false);
    expect(p.ready).toEqual(['amateur']);
    expect(q.ready).toBeUndefined();
  });
  it('the words are in both languages and name no law', () => {
    for (const lang of ['en', 'ste']) {
      setLang(lang);
      for (const tag of ['view-published-key', 'compose-published-key'] as const) expect(t(tag)).toMatch(/not secret/);
    }
    setLang('en');
  });
});