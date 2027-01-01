// Radio silence in Practice traffic (Alex, 2026-12-24): the practice copy goes silent, the real station does
// not, and every place that says so names the practice copy. Outside Practice traffic the words are as before.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import type { ConfirmSpec } from '../../confirm/controller';
import { makeApi } from '../../core/api';
import { StubCore, StubTransport } from '../../core/stub';
import { applyScreenRow, setLang, setProfile, t } from '../../sheet';
import type { FrameState } from '../../state/frame';
import { forgetRemembered } from '../msg/MsgList';
import { emconNow } from '../resends/acts';
import { resendStateText } from '../resends/Resends';
import { askEmcon, emconOnLines } from './acts';

describe.each(['en', 'ste'])('radio silence, new:%s', (lang) => {
  beforeEach(() => { applyScreenRow(`new:${lang}`); });
  afterEach(() => {
    cleanup();
    forgetRemembered();
    setProfile(null);
    setLang(null);
  });

  const text = (id: string) => screen.queryByTestId(id)?.textContent ?? null;
  const shows = (id: string, want: string) => waitFor(() => expect(text(id)).toBe(want), { timeout: 3000 });
  const f11 = () => fireEvent.keyDown(window, { key: 'F11' });

  function setup(initial: Partial<FrameState> = {}, realSilent = false) {
    const core = new StubCore();
    core.settings.op.op['screen-profile'] = `new:${lang}`;
    core.emcon = realSilent;
    render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MAIN', ...initial }} />);
    return core;
  }
  async function practise(core: StubCore) {
    act(() => void core.handle({ cmd: 'training', on: 'Y' }));
    await waitFor(() => expect(screen.queryByTestId('training-band')).not.toBeNull(), { timeout: 3000 });
    await shows('st-emcon', t('strip.emcon-off-practice'));
  }

  it('F11 in practice warns that the real station is not silent, and the warning stays', async () => {
    const core = setup();
    await practise(core);
    await shows('training-band', t('band.training'));
    f11();
    await shows('help-line', t('practice-emcon.done-off'));
    expect(text('help-line')).toContain('F11');
    await shows('st-emcon', t('strip.emcon-on-practice'));
    expect(core.practice!.emcon).toBe(true);
    expect(core.emcon).toBe(false);
    await new Promise((r) => setTimeout(r, 2500)); // past a status read
    expect(text('help-line')).toBe(t('practice-emcon.done-off'));
    // F11 again asks, and says practice only.
    f11();
    const q = await screen.findByTestId('confirm');
    expect(q.textContent).toContain(t('practice-emcon.question-off'));
    expect(q.textContent).toContain(t('practice-emcon.ask-off'));
  }, 15_000);

  it('Station setup says the practice copy is silent and gives the real station its own line', async () => {
    const core = setup({ layer: 'station', screen: 'SETTINGS' });
    await practise(core);
    f11();
    await waitFor(() => expect(text('settings-emcon')).toBe(t('settings-emcon.before') + t('settings-emcon.on') + t('practice-emcon.settings-after')), { timeout: 3000 });
    await shows('settings-emcon-real', t('practice-emcon.settings-real') + t('settings-emcon.off'));
  });

  it('with the real station already silent, it says so and never sends the operator to F11', async () => {
    const core = setup({ layer: 'station', screen: 'SETTINGS' }, true);
    await practise(core);
    await shows('training-band', t('band.training-silent'));
    await shows('settings-emcon-real', t('practice-emcon.settings-real') + t('settings-emcon.on'));
    f11();
    await shows('help-line', t('practice-emcon.done-silent'));
    expect(text('help-line')).not.toContain('F11');
  });

  it('the questions and the lines after them say practice only', async () => {
    const core = new StubCore();
    const api = makeApi(new StubTransport(core, 0));
    await api.training({ on: true });
    const asked: ConfirmSpec[] = [];
    const lines = (s: ConfirmSpec) => (s.lines as () => string[])();
    askEmcon((s) => asked.push(s), api, false, () => undefined, true);
    expect(asked[0].question).toBe(t('practice-emcon.question-on'));
    expect(lines(asked[0])).toEqual([t('practice-emcon.ask-on'), ...emconOnLines()]);
    askEmcon((s) => asked.push(s), api, true, () => undefined, true);
    expect(asked[1].question).toBe(t('practice-emcon.question-off'));
    expect(lines(asked[1])).toEqual([t('practice-emcon.ask-off')]);
    const off = async () => asked[1].emcon!.result(await api.emcon(false));
    expect(await off()).toEqual({ text: t('practice-emcon.off-done') });
    core.emcon = true;
    expect(await off()).toEqual({ text: t('practice-emcon.off-done-silent') });
  });

  it('when the real station cannot be read, it claims nothing about it', async () => {
    const core = new StubCore();
    const api = makeApi(new StubTransport(core, 0));
    await api.training({ on: true });
    const h = core.handle.bind(core);
    core.handle = (req) => (req.cmd === 'training_status' ? { ok: false, error: 'no answer' } : h(req));
    const asked: ConfirmSpec[] = [];
    askEmcon((s) => asked.push(s), api, false, () => undefined, true);
    expect(await asked[0].act!()).toEqual({ text: t('practice-emcon.done-unknown'), error: true, on: 'practice' });
  });

  it('Waiting to send says the practice copy holds its messages', async () => {
    const core = setup({ screen: 'MSG-OUTBOX' });
    await practise(core);
    core.practice!.emcon = true;
    await shows('outbox-emcon', t('outbox-emcon-practice'));
  });

  it('RESENDS says the practice copy holds its sends', async () => {
    const core = setup({ layer: 'station', screen: 'RESENDS' });
    await practise(core);
    core.practice!.emcon = true;
    await shows('resends-emcon', t('resends-emcon-practice'));
    expect(resendStateText('HELD-EMCON', true)).toContain(t('resends.state.HELD-EMCON-practice'));
    expect(emconNow(true)).toBe(t('resends-acts.emcon-now-practice'));
    expect(resendStateText('HELD-EMCON')).toContain(t('resends.state.HELD-EMCON'));
    expect(emconNow()).toBe(t('resends-acts.emcon-now'));
  });

  it('outside Practice traffic nothing changes', async () => {
    const core = setup({ layer: 'station', screen: 'SETTINGS' });
    await shows('st-emcon', t('strip.emcon-off'));
    f11();
    await shows('help-line', t('act.emcon.on.done'));
    await shows('st-emcon', t('strip.emcon-on'));
    await waitFor(() => expect(text('settings-emcon')).toBe(t('settings-emcon.before') + t('settings-emcon.on') + t('settings-emcon.after.off')));
    expect(screen.queryByTestId('settings-emcon-real')).toBeNull();
    expect(screen.queryByTestId('training-band')).toBeNull();
    expect(core.emcon).toBe(true);
    expect(core.calls.filter((c) => c.cmd === 'training_status')).toEqual([]);
    f11();
    const q = await screen.findByTestId('confirm');
    expect(q.textContent).toContain(t('act.emcon.off.ask'));
    expect(q.textContent).not.toContain(t('practice-emcon.ask-off'));
  });
});
