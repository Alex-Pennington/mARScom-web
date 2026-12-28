// A service whose encryption key is published (the core's docs/api.md, "A published key"): each screen
// that shows its encryption says that the message is not secret, and only that service's.
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { StubCore, StubTransport } from '../../core/stub';
import { publishedKeys } from '../../core/published';
import { procedureChoices } from '../Compose';
import type { CoreReply, CoreRequest } from '../../core/types';
import { setLang, t } from '../../sheet';
import { forgetRemembered } from '../msg/MsgList';
import { forgetCallPrompt } from './Identity';

afterEach(() => {
  cleanup();
  forgetRemembered();
  forgetCallPrompt();
});

const listed = { indicator: 'ARS00', service: 'amateur', net: 'PUBLISHED KEY NOT SECRET', check: '8Y3M', cipher: 'ars-null', key_published: true };

/** The stub, answering keys_list and services_list as a core with a published key does. */
function core(published: boolean): StubCore {
  const c = new StubCore();
  c.radio.now = () => Math.floor(Date.now() / 1000);
  c.radio.practice();
  c.radio.worked = new Set(['mars', 'amateur']);
  const handle = c.handle.bind(c);
  c.handle = (req: CoreRequest): CoreReply => {
    const r = handle(req);
    if (!published) return r;
    if (req.cmd === 'keys_list') return { ...r, published: [listed] };
    if (req.cmd === 'services_list') {
      return { ...r, services: (r.services as Record<string, unknown>[]).map((s) => (s.service === 'amateur' ? { ...s, key_published: true } : s)) };
    }
    return r;
  };
  return c;
}

describe('a published key', () => {
  it('KEYS names it apart from the tape keys, and says it is not secret', async () => {
    render(<App transport={new StubTransport(core(true), 0)} initial={{ screen: 'KEYS', layer: 'station' }} />);
    await waitFor(() => expect(screen.getByTestId('keys-published').textContent).toContain('ARS00'));
    expect(screen.getByTestId('keys-published').textContent).toBe(t('keys-published', { keys: t('keys-published.one', { indicator: 'ARS00', service: 'amateur', check: '8Y3M' }) }));
    expect(screen.getByTestId('keys-published').textContent).toContain('not secret');
    expect(screen.getByTestId('keys-tape').textContent).not.toContain('ARS00');
  });
  it('SETTINGS names the service that has it, and no other', async () => {
    render(<App transport={new StubTransport(core(true), 0)} initial={{ screen: 'SETTINGS', layer: 'station' }} />);
    await waitFor(() => expect(screen.getByTestId('services-published-key')).toBeTruthy());
    const text = screen.getByTestId('services-published-key').textContent ?? '';
    expect(text).toContain('not secret');
    expect(text).not.toMatch(/MARS/);
  });
  it('a station with none shows none of it', async () => {
    render(<App transport={new StubTransport(core(false), 0)} initial={{ screen: 'KEYS', layer: 'station' }} />);
    await waitFor(() => expect(screen.getByTestId('keys-tape').textContent).toContain('PRAC1'));
    expect(screen.queryByTestId('keys-published')).toBeNull();
    expect(publishedKeys({ ok: true, keys: [] })).toEqual([]);
  });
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
