// The words of Practice traffic: what the operator does there does not go on the air, and the real station can
// still transmit by itself. Its radio silence help and the status strip name the practice copy.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { StubCore, StubTransport } from '../../core/stub';
import { applyScreenRow, keyWords, keysOf, lang as shownLang, setLang, setProfile, t } from '../../sheet';
import type { FrameState } from '../../state/frame';
import { forgetRemembered } from '../msg/MsgList';

const REAL = 'If the real station is not in radio silence (EMCON), it can still transmit by itself.';
const NOAIR: Record<string, string> = {
  en: 'Nothing that you do in practice goes on the air',
  ste: 'What you do in practice does not go on the air',
};
const FALSE_WORDS = /nothing is sent|sends nothing|nothing keys|keys nothing|where nothing goes/i;

describe.each(['en', 'ste'])('Practice traffic words, new:%s', (lang) => {
  beforeEach(() => { applyScreenRow(`new:${lang}`); });
  afterEach(() => {
    cleanup();
    forgetRemembered();
    setProfile(null);
    setLang(null);
  });

  const text = (id: string) => screen.queryByTestId(id)?.textContent ?? null;
  const shows = (id: string, want: string) => waitFor(() => expect(text(id)).toBe(want), { timeout: 3000 });
  const helpOf = (id: string) => {
    fireEvent.mouseEnter(screen.getByTestId(id));
    const s = text('help-line') ?? '';
    fireEvent.mouseLeave(screen.getByTestId(id));
    return s;
  };
  const truthful = (s: string | null) => {
    expect(s).toContain(NOAIR[lang]);
    expect(s).toContain(REAL);
    expect(s).not.toMatch(FALSE_WORDS);
  };

  function setup(initial: Partial<FrameState> = {}) {
    const core = new StubCore();
    core.settings.op.op['screen-profile'] = `new:${lang}`;
    render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MAIN', ...initial }} />);
    return core;
  }
  async function practise(core: StubCore) {
    // The stub's practice copy has its own settings: give it the row too, so the language holds.
    await waitFor(() => expect(shownLang()).toBe(lang));
    act(() => void core.handle({ cmd: 'training', on: 'Y' }));
    core.practice!.settings.op.op['screen-profile'] = `new:${lang}`;
    await waitFor(() => expect(screen.queryByTestId('training-band')).not.toBeNull(), { timeout: 3000 });
  }

  it('the TRAINING screen, its key help and its enter question are true', async () => {
    setup({ layer: 'station', screen: 'TRAINING' });
    await waitFor(() => expect(screen.queryByTestId('training-state')).not.toBeNull(), { timeout: 3000 });
    truthful(text('help-line'));
    truthful(helpOf('action-t'));
    fireEvent.keyDown(window, { key: 't' });
    const q = await screen.findByTestId('confirm');
    truthful(q.textContent);
  });

  it('the TRAINING screen is true while Practice traffic is on', async () => {
    const core = setup({ layer: 'station', screen: 'TRAINING' });
    await practise(core);
    fireEvent.keyDown(window, { key: 'g' });
    await waitFor(() => expect(text('training-on')).toContain('ON'), { timeout: 3000 });
    truthful(text('training-on'));
  });

  it('the status strip names the practice copy in both states', async () => {
    const core = setup();
    await practise(core);
    await shows('st-emcon', 'practice EMCON off');
    expect(helpOf('st-emcon')).toBe(t('strip.emcon.help-practice'));
    expect(t('strip.emcon.help-practice')).toContain('practice copy');
    core.practice!.emcon = true;
    await shows('st-emcon', t('strip.emcon-on-practice'));
    expect(helpOf('st-emcon')).toBe(t('strip.emcon.help-practice'));
  });

  it('F11 and e help name the practice copy while Practice traffic is on', async () => {
    const core = setup({ layer: 'station', screen: 'SETTINGS' });
    await practise(core);
    await waitFor(() => expect(screen.queryByTestId('action-e')).not.toBeNull(), { timeout: 3000 });
    expect(helpOf('fkey-F11')).toBe(t('practice-help.f11'));
    expect(helpOf('fkey-F11')).toContain('F11');
    expect(helpOf('action-e')).toBe(t('practice-help.emcon-on'));
    core.practice!.emcon = true;
    await shows('st-emcon', t('strip.emcon-on-practice'));
    await waitFor(() => expect(helpOf('action-e')).toBe(t('practice-help.emcon-off')), { timeout: 3000 });
  });

  it('outside Practice traffic the strip and the F11 and e help do not change', async () => {
    setup({ layer: 'station', screen: 'SETTINGS' });
    await shows('st-emcon', t('strip.emcon-off'));
    await waitFor(() => expect(screen.queryByTestId('action-e')).not.toBeNull(), { timeout: 3000 });
    expect(helpOf('st-emcon')).toBe(t('strip.emcon.help'));
    expect(helpOf('fkey-F11')).toBe(keysOf('fkeys').emcon.help);
    expect(helpOf('action-e')).toBe(keyWords('radio-SETTINGS', 'emcon-on').help);
  });
});
