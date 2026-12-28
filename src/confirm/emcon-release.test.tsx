// EMCON off asks first (Alex, 2026-12-28): the question names what waits and which automatic modes are on, and only a
// y to those facts releases. Each start of the station is in EMCON, and the screens say why. Practice acts on the
// practice station only.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { makeApi } from '../core/api';
import { StubCore, StubTransport } from '../core/stub';
import type { LinkState } from '../core/types';
import { askEmcon, emconOffLines } from '../screens/settings/acts';
import { forgetRemembered } from '../screens/msg/MsgList';
import { applyScreenRow, setLang, setProfile, t } from '../sheet';
import { Confirmer, connLost, type OpenConfirm } from './controller';

function rig({ practice = false } = {}) {
  const core = new StubCore();
  core.start();
  if (practice) {
    core.handle({ cmd: 'training', on: 'Y' });
    core.handle({ cmd: 'emcon', on: 'Y' });
    core.calls.length = 0;
  }
  let link: LinkState = 'up';
  let where = 'MAIN';
  const notes: { text: string; error?: boolean }[] = [];
  const api = makeApi(new StubTransport(core, 0));
  const c = new Confirmer({ api, link: () => link, show: () => undefined, say: (text, error) => notes.push({ text, error }), where: () => where });
  const calls = () => [...core.calls, ...(core.practice?.calls ?? [])].filter((x) => x.cmd === 'emcon' && x.on === 'N');
  return {
    core, c, notes, calls,
    ask: async () => { askEmcon((s) => void c.ask(s), api, true, () => undefined, practice); await waitFor(() => expect(c.open ?? notes.at(-1)).toBeTruthy()); return c.open as OpenConfirm; },
    setLink: (l: LinkState) => { link = l; },
    setWhere: (w: string) => { where = w; },
  };
}
const queue = (core: StubCore, n: number, state = 'queued') => {
  for (let i = 0; i < n; i++) core.outbox.push({ ...core.outbox[0], id: `AAM491-9${state[0]}${i}`, core_state: state });
};
/** The stub's own rows are not traffic that waits. */
const empty = (core: StubCore) => { for (const m of core.outbox) if (m.core_state === 'queued' || m.core_state === 'written') m.core_state = 'sent'; };

describe('EMCON off asks first', () => {
  it('names the messages that wait and the automatic modes that are on; the y releases with that prepare_id', async () => {
    const r = rig();
    empty(r.core); queue(r.core, 2); queue(r.core, 1, 'written');
    r.core.bbs.machine_mode = true; r.core.bbs.ack = 'auto'; r.core.bbs.routing = true;
    r.core.emconAnswers = 4; r.core.emconTimed = 5;
    const q = await r.ask();
    expect(q.lines).toEqual([...emconOffLines(), t('act.emcon.off.waiting', { n: 3, queued: 2, written: 1 }), t('act.emcon.off.answers', { n: 4 }),
      t('act.emcon.off.timed', { n: 5 }), t('act.emcon.off.modes', { modes: [t('mode.machine'), t('mode.auto_qsl'), t('mode.routing')].join(', ') })]);
    expect(q.spec.question).toBe(t('act.emcon.off.ask'));
    expect(r.core.emcon).toBe(true);
    expect(r.calls()).toHaveLength(1);
    await r.c.yes(q);
    expect(r.core.emcon).toBe(false);
    expect(r.calls()[1]).toMatchObject({ prepare_id: q.emconId, confirm: 'Y' });
    expect(r.notes.at(-1)?.text).toBe(t('act.emcon.off.done'));
  });

  it('a standing grant is named with its service', async () => {
    const r = rig();
    r.core.standing.add('ale');
    expect((await r.ask()).lines.at(-1)).toBe(t('act.emcon.off.modes', { modes: t('keying.grant', { mode: t('mode.ale'), service: 'mars' }) }));
  });

  it('still asks, and says so, when nothing waits and no mode is on', async () => {
    const r = rig();
    empty(r.core);
    expect((await r.ask()).lines).toEqual([...emconOffLines(), t('act.emcon.off.none-wait'), t('act.emcon.off.no-modes')]);
    expect(r.core.emcon).toBe(true);
  });

  it('a no keeps EMCON on and sends nothing', async () => {
    const r = rig();
    await r.ask();
    r.c.no();
    expect(r.core.emcon).toBe(true);
    expect(r.calls()).toHaveLength(1);
    expect(r.core.calls.filter((x) => x.cmd === 'key_cancel')).toHaveLength(0);
  });

  it('asks again with the new facts when they changed before the y, and each y answers only its own question', async () => {
    const r = rig();
    empty(r.core);
    const q = await r.ask();
    queue(r.core, 1);
    await r.c.yes(q);
    expect(r.core.emcon).toBe(true);
    const again = r.c.open!;
    expect(again.seq).not.toBe(q.seq);
    expect(again.lines).toEqual([t('act.emcon.off.changed'), ...emconOffLines(), t('act.emcon.off.waiting', { n: 1, queued: 1, written: 0 }), t('act.emcon.off.no-modes')]);
    expect(r.notes).toEqual([]); // never "off" while it is on
    await r.c.yes(q); // the old question answers nothing
    expect(r.core.emcon).toBe(true);
    await r.c.yes(again);
    expect(r.core.emcon).toBe(false);
  });

  it('is not asked again on another screen: EMCON stays on and the line says why', async () => {
    const r = rig();
    empty(r.core);
    const q = await r.ask();
    queue(r.core, 1);
    const done = r.c.yes(q);
    r.setWhere('MSG-INBOX');
    await done;
    expect(r.c.open).toBeNull();
    expect(r.core.emcon).toBe(true);
    expect(r.notes.at(-1)).toEqual({ text: t('confirm.refused', { refused: t('act.emcon.off.refused'), why: t('confirm.why-screen-changed') }), error: true });
  });

  it('a connection lost between the question and the y closes the question, and EMCON stays on', async () => {
    const r = rig();
    const q = await r.ask();
    r.setLink('down');
    r.c.connectionLost();
    expect(r.c.open).toBeNull();
    expect(r.notes.at(-1)).toEqual({ text: connLost(), error: true });
    r.setLink('up');
    await r.c.yes(q);
    expect(r.core.emcon).toBe(true);
    expect(r.calls()).toHaveLength(1);
  });

  it('a core that says ok but gives no facts releases nothing, and the screen does not say it is off', async () => {
    const r = rig();
    const h = r.core.handle.bind(r.core);
    r.core.handle = (req) => (req.cmd === 'emcon' ? { ok: true, emcon: true, prepare_id: 'x' } : h(req));
    await r.ask();
    expect(r.c.open).toBeNull();
    expect(r.notes.at(-1)).toEqual({ text: t('confirm.refused', { refused: t('act.emcon.off.refused'), why: t('act.emcon.off.no-facts') }), error: true });
  });

  it('in practice it releases the practice station only, and warns that the real one does not change', async () => {
    const r = rig({ practice: true });
    expect(r.core.practice!.emcon).toBe(true);
    const q = await r.ask();
    expect(q.lines[0]).toBe(t('practice-emcon.ask-off'));
    expect(q.lines).toContain(t('act.emcon.off.no-modes'));
    expect(q.spec.question).toBe(t('practice-emcon.question-off'));
    await r.c.yes(q);
    expect(r.core.practice!.emcon).toBe(false);
    expect(r.core.emcon).toBe(true);
    expect(r.notes.at(-1)?.text).toBe(t('practice-emcon.off-done-silent'));
  });
});

describe.each(['en', 'ste'])('the screens after a start of the station, new:%s', (lang) => {
  beforeEach(() => { applyScreenRow(`new:${lang}`); });
  afterEach(() => { cleanup(); forgetRemembered(); setProfile(null); setLang(null); });
  const text = (id: string) => screen.queryByTestId(id)?.textContent ?? null;
  const shows = (id: string, want: string) => waitFor(() => expect(text(id)).toBe(want), { timeout: 3000 });
  function app(at: string) {
    const core = new StubCore();
    core.settings.op.op['screen-profile'] = `new:${lang}`;
    core.start();
    render(<App transport={new StubTransport(core, 0)} initial={{ screen: at, layer: at === 'SETTINGS' ? 'station' : 'operate' }} />);
    return core;
  }

  it('the strip and SETTINGS say EMCON is on because the station started again; nothing opens by itself', async () => {
    const core = app('SETTINGS');
    await shows('st-emcon', t('strip.emcon-on-restart'));
    expect(text('settings-emcon-restart')).toBe(t('settings-emcon-restart'));
    await new Promise((r) => setTimeout(r, 1200));
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(core.calls.filter((c) => c.cmd === 'emcon')).toEqual([]);
    // Turned on by the operator, it says no such thing.
    act(() => { core.emcon = false; });
    await shows('st-emcon', t('strip.emcon-off'));
    act(() => void core.handle({ cmd: 'emcon', on: 'Y' }));
    await shows('st-emcon', t('strip.emcon-on'));
    expect(screen.queryByTestId('settings-emcon-restart')).toBeNull();
  });

  it('F11 asks, and Esc keeps EMCON on', async () => {
    const core = app('MAIN');
    await shows('st-emcon', t('strip.emcon-on-restart'));
    fireEvent.keyDown(window, { key: 'F11' });
    const q = await screen.findByTestId('confirm');
    expect(q.textContent).toContain(t('act.emcon.off.no-modes'));
    fireEvent.keyDown(q, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull());
    expect(core.emcon).toBe(true);
    expect(core.calls.filter((c) => c.cmd === 'emcon' && c.confirm)).toEqual([]);
  });

  it('in practice the strip shows the practice station, and F11 there turns its own EMCON on, not off the real one', async () => {
    const core = app('MAIN');
    act(() => void core.handle({ cmd: 'training', on: 'Y' }));
    await shows('st-emcon', t('strip.emcon-off-practice'));
    await shows('training-band', t('band.training-silent'));
    fireEvent.keyDown(window, { key: 'F11' });
    await shows('st-emcon', t('strip.emcon-on-practice'));
    expect(core.practice!.emcon).toBe(true);
    expect(core.emcon).toBe(true);
  });
});
