// The classic profile is removed; new is the one layout. Every input that can still say "classic" (the core's stored
// screen-profile row, the stub's ?profile= parameter and VITE_GALE_PROFILE) shows the new layout, with no error, and
// the operator's other settings stay.
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { connectCore } from './core/connect';
import { StubCore, StubTransport } from './core/stub';
import { forgetRemembered } from './screens/msg/MsgList';
import { applyScreenRow, lang, profile, PROFILES, screenRow, setLang, setProfile, stubScreenRow, t } from './sheet';

afterEach(() => {
  cleanup();
  forgetRemembered();
  setProfile(null);
  setLang(null);
  vi.unstubAllEnvs();
});

/** Each stored value and the language it shows. */
const STORED = [['classic:en', 'en'], ['classic', 'en'], ['classic:ste', 'ste'], ['classic:xx', 'en'], ['CLASSIC:EN', 'en']] as const;

describe('a setting that says classic gives the new layout', () => {
  it('new is the one profile', () => {
    expect(PROFILES).toEqual(['new']);
  });

  it.each(STORED)('the row %s is new, in %s', (row, l) => {
    expect(screenRow(row)).toMatchObject({ profile: 'new', lang: l });
    applyScreenRow(row);
    expect([profile(), lang()]).toEqual(['new', l]);
  });

  it.each(STORED)('the core row %s: MAIN and SETTINGS draw, the language stays and no setting is written', async (row, l) => {
    for (const s of ['MAIN', 'SETTINGS'] as const) {
      const core = new StubCore();
      core.settings.op.op['screen-profile'] = row;
      core.settings.op.op['raw-rx-log'] = 'off';
      render(<App transport={new StubTransport(core, 0)} initial={{ screen: s, layer: s === 'MAIN' ? 'operate' : 'station' }} />);
      await screen.findByTestId(`screen-${s}`);
      await waitFor(() => expect(document.documentElement.lang).toBe(l));
      if (s === 'SETTINGS') await screen.findByTestId('settings-rows');
      else expect(screen.getByTestId('rail')).toBeTruthy();
      expect(screen.getByTestId('st-link').textContent).not.toBe('');
      expect(core.calls.filter((c) => c.cmd === 'settings_set' || c.cmd === 'settings_reset')).toEqual([]);
      expect(core.settings.op.op).toMatchObject({ 'screen-profile': row, 'raw-rx-log': 'off' });
      cleanup();
      forgetRemembered();
    }
  });

  it("the stub's ?profile=classic names no profile; a language beside it stays", () => {
    expect(stubScreenRow('?stub=1&profile=classic')).toBeNull();
    expect(stubScreenRow('?stub=1&profile=classic&lang=ste')).toBe('new:ste');
    expect(stubScreenRow('?stub=1&profile=head,classic')).toBeNull();
  });

  it.each([['?stub=1&profile=classic', '', '', 'new:en'], ['?stub=1&profile=classic&lang=ste', '', '', 'new:ste'],
    ['?stub=1', 'classic', '', 'new:en'], ['?stub=1', 'classic', 'ste', 'new:ste']])('the stub core at %s with VITE_GALE_PROFILE "%s" and VITE_GALE_LANG "%s" has the row %s', async (search, p, l, want) => {
    vi.stubEnv('VITE_GALE_PROFILE', p);
    vi.stubEnv('VITE_GALE_LANG', l);
    const transport = await connectCore(search) as StubTransport;
    const core = (window as unknown as { __galeStub: { core: StubCore } }).__galeStub.core;
    expect(core.settings.op.value('screen-profile')).toBe(want);
    expect(transport).toBeTruthy();
    applyScreenRow(want);
    expect(t('state-word', { word: 'IDLE' })).toBe('* IDLE');
  });
});
