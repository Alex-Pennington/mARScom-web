// EMCON off asks first (Alex, 2026-12-28): the question names what waits and which automatic modes are on, and only a
// y to those facts releases. Each start of the station is in EMCON, and the screens say why. Practice acts on the
// practice station only.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { makeApi } from '../core/api';
import { WsTransport, type SocketLike } from '../core/client';
import { StubCore, StubTransport } from '../core/stub';
import type { LinkState } from '../core/types';
import { askEmcon, emconOffLines } from '../screens/settings/acts';
import { forgetRemembered } from '../screens/msg/MsgList';
import { applyScreenRow, keysOf, setLang, setProfile, t } from '../sheet';
import { Confirmer, connLost, KEY_PROBE_ID, waitingKey, type OpenConfirm } from './controller';
import { CONTROLLER_ROUTE } from './gate';
import { withYes } from '../core/yes';
import { askRelease, type Ask } from '../screens/msg/acts';
import { doHold } from '../screens/msg/direct';
import { askRoutingOn } from '../screens/bbs/acts';

// jsdom's keys are never trusted, so no key could answer yes here (see key-list.test.tsx): only that flag is given.
vi.mock('./protected', async (orig) => {
  const real = await orig<typeof import('./protected')>();
  const trusted = (e: import('./protected').KeyLike) => ({
    key: e.key, isTrusted: true, repeat: e.repeat, isComposing: e.isComposing, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, timeStamp: performance.now(),
  });
  return { ...real, judgeKey: (e: import('./protected').KeyLike, at: number) => real.judgeKey(trusted(e), at) };
});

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

/** A station on `modem` (the controller route unless said), out of EMCON, as the send tests want it. */
function sendRig(modem = CONTROLLER_ROUTE, queuedWaitMs?: number) {
  const core = new StubCore();
  core.modem = modem;
  const api = makeApi(new StubTransport(core, 0));
  const notes: string[] = [];
  let last: Promise<void> = Promise.resolve();
  const c = new Confirmer({ api, link: () => 'up', show: () => undefined, say: (x) => notes.push(x), where: () => 'here', queuedWaitMs });
  const ask: Ask = (spec) => { last = c.ask(spec); };
  const ops = () => core.calls.filter((x) => (x.cmd.startsWith('key_') || x.cmd === 'standing_prepare') && x.prepare_id !== KEY_PROBE_ID).map((x) => x.cmd);
  return { core, api, c, ask, asked: () => last, notes, ops };
}
const noop = () => undefined;

/** A message of ours, held, on a rig that is then in EMCON or not. */
async function held(r: ReturnType<typeof sendRig>) {
  r.core.writes = false;
  const q = await withYes(() => r.api.compose_send({ template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' }));
  await doHold(r.api, { training: r.core.training }, { id: String(q.id) }, (x) => r.notes.push(x), noop);
  r.core.writes = true;
  return { id: String(q.id), to: 'AAM492', service: 'mars' };
}

describe('a wait for the core to write always ends, with what is true', () => {
  it.each([
    [CONTROLLER_ROUTE, 'confirm.wait-emcon'],
    ['loopback (practice pair)', 'confirm.wait-emcon-loopback'],
  ])('a release under EMCON on %s: said at once, no question, nothing handed down', async (modem, text) => {
    const r = sendRig(modem);
    const m = await held(r);
    r.core.emcon = true;
    askRelease(r.ask, r.api, m, noop);
    await r.asked();
    expect(r.c.open).toBeNull();
    expect(r.c.busy).toBe(false);
    expect(r.ops()).toEqual([]);
    expect(r.notes.at(-1)).toContain(t(text, { ids: m.id }));
    expect(r.core.outbox.find((x) => x.id === m.id)!.core_state).toBe('queued');
  });
  it('F11 turns EMCON on while a send waits for the core, and the wait then says so', async () => {
    const r = sendRig();
    const m = await held(r);
    r.core.writes = false;
    askRelease(r.ask, r.api, m, noop);
    await waitFor(() => expect(r.c.waitingWrite).toBe(true));
    const waiting = r.asked();
    askEmcon((s) => void r.c.ask(s, { training: false }), r.api, false, noop);
    await waiting;
    expect(r.core.emcon).toBe(true);
    expect(r.notes.at(-1)).toContain(t('confirm.wait-emcon', { ids: m.id }));
    expect(r.ops()).toEqual([]);
    expect(r.c.busy).toBe(false);
  });
  it('a turnaround gap longer than the limit still ends in the y question', async () => {
    const r = sendRig(CONTROLLER_ROUTE, 600);
    const m = await held(r);
    r.core.gapHeldUntil = Date.now() + 1_800;
    askRelease(r.ask, r.api, m, noop);
    await r.asked();
    expect(r.c.open?.written).toEqual([m.id]);
  });
  it('a message the core never writes: the wait ends and names it, with the reason the core gives', async () => {
    const r = sendRig(CONTROLLER_ROUTE, 600);
    const m = await held(r);
    r.core.writes = false;
    askRelease(r.ask, r.api, m, noop);
    await r.asked();
    expect(r.c.open).toBeNull();
    expect(r.c.busy).toBe(false);
    expect(r.notes.at(-1)).toContain(t('confirm.wait-still-queued', { ids: m.id, s: 1, why: '' }));
  });
  it('two messages handed down by one y: the sentence that says so is said once', async () => {
    const r = sendRig();
    const send = () => r.api.compose_send({ template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' });
    r.ask({
      title: 'two sends', gate: 'traffic', lines: [], question: 'Send them?', refused: 'not sent', service: { items: ['mars'], what: 'these messages' },
      write: async () => {
        const a = await send();
        const b = await send();
        return { text: 'queued two', ids: [String(a.id), String(b.id)] };
      },
    });
    await r.asked();
    await r.c.yes(r.c.open!);
    expect(r.core.keyAsked).toHaveLength(2);
    expect(r.notes.at(-1)).toBe(`queued two. ${t('confirm.handed-to-controller')}`);
  });
  it('the App passes F11 to a waiting send: radio silence goes on', async () => {
    const c = new StubCore();
    c.modem = CONTROLLER_ROUTE;
    c.writes = false;
    render(<App transport={new StubTransport(c, 0)} initial={{ screen: 'MSG-COMPOSE' }} />);
    await screen.findByTestId('shown-routing');
    fireEvent.change(screen.getByTestId('f-to_station'), { target: { value: 'AAM491' } });
    fireEvent.change(screen.getByTestId('f-subject'), { target: { value: 'WALK TEST' } });
    fireEvent.change(screen.getByTestId('f-text'), { target: { value: 'ONE LINE' } });
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(screen.getByTestId('help-line').textContent).toContain(t('confirm.write-pending', { ids: c.outbox.at(-1)?.id ?? '-' })));
    fireEvent.keyDown(window, { key: 'F11' });
    await waitFor(() => expect(screen.getByTestId('help-line').textContent).toContain(t('confirm.wait-emcon', { ids: c.outbox.at(-1)!.id })));
    expect(c.emcon).toBe(true);
    expect(screen.queryByTestId('confirm')).toBeNull();
  });
});

// F11 and SETTINGS e while a y is in work (#70): EMCON reaches the core at once, and the screen says what is true.
describe('EMCON goes on while a y is in work', () => {
  beforeEach(() => { cleanup(); applyScreenRow('new:en'); });
  afterEach(() => { cleanup(); forgetRemembered(); setProfile(null); setLang(null); });
  const help = () => screen.getByTestId('help-line').textContent;
  const says = (want: string) => waitFor(() => expect(help()).toContain(want), { timeout: 4000 });

  /** The App on a controller route; each key_confirm waits until `answer` hands it to the core. */
  function station(initial: { screen: string; layer?: 'station' | 'operate' }, prepare: (c: StubCore) => void = () => undefined, emconMs = 0) {
    const core = new StubCore();
    core.modem = CONTROLLER_ROUTE;
    prepare(core);
    const tr = new StubTransport(core, 0);
    const request = tr.request.bind(tr);
    const held: (() => void)[] = [];
    /** An `emcon on` answered `emconMs` late: the screen waits its own time limit for it. */
    const slow = (req: Parameters<typeof request>[0], ms = 5000) => new Promise<Awaited<ReturnType<typeof request>>>((res) => {
      const out = setTimeout(() => res({ ok: false, error: 'no reply', delivery: 'unknown' }), ms);
      void request(req, ms).then((r) => setTimeout(() => { clearTimeout(out); res(r); }, emconMs));
    });
    let stuck = false;
    tr.request = (req, ms) => {
      // A core whose socket is held by a call on the controller: only EMCON is answered.
      if (stuck && req.cmd !== 'emcon') return new Promise(() => undefined);
      if (req.cmd === 'emcon' && emconMs) return slow(req, ms);
      return req.cmd !== 'key_confirm' ? request(req, ms) : new Promise((res) => { held.push(() => void request(req, ms).then(res)); });
    };
    render(<App transport={tr} initial={initial} />);
    const answer = async (n: number) => {
      await waitFor(() => expect(held.length).toBe(n), { timeout: 3000 });
      await act(async () => { held[n - 1]!(); });
    };
    return { core, held, answer, stick: () => { stuck = true; } };
  }
  async function compose() {
    await screen.findByTestId('shown-routing');
    fireEvent.change(screen.getByTestId('f-to_station'), { target: { value: 'AAM491' } });
    fireEvent.change(screen.getByTestId('f-subject'), { target: { value: 'WALK TEST' } });
    fireEvent.change(screen.getByTestId('f-text'), { target: { value: 'ONE LINE' } });
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
  }
  /** The y on the open question, once it is armed. */
  async function yes() {
    const q = await screen.findByTestId('confirm', undefined, { timeout: 4000 });
    await new Promise((r) => setTimeout(r, 450));
    fireEvent.keyDown(q, { key: 'y' });
    await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull());
  }

  it('F11, one message: EMCON at once, the strip says it, the core takes no y after it, and the last line is true', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    await compose();
    await yes();
    await says(t('confirm.working'));
    fireEvent.keyDown(window, { key: 'F11' });
    await says(t('confirm.emcon-during'));
    expect(r.core.emcon).toBe(true);
    expect(r.held).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId('st-emcon').textContent).toBe(t('strip.emcon-on')), { timeout: 5000 });
    await r.answer(1);
    await says('EMCON was switched on after this question');
    expect(help()).toContain(t('confirm.silenced'));
    expect(help()).not.toContain(connLost());
    expect(r.core.keyAsked).toEqual([]);
    expect(r.core.outbox.at(-1)!.core_state).toBe('written');
  }, 20_000);

  it('F11 during a y says at once that EMCON is asked, and waits for a slow core: never "unknown"', async () => {
    const r = station({ screen: 'MSG-COMPOSE' }, () => undefined, 7_000);
    await compose();
    await yes();
    fireEvent.keyDown(window, { key: 'F11' });
    await says(t('confirm.emcon-asked'));
    await waitFor(() => expect(help()).toContain(t('confirm.emcon-during')), { timeout: 10_000 });
    await r.answer(1);
    await says(t('confirm.silenced'));
    expect(r.core.keyAsked).toEqual([]);
  }, 30_000);

  it.each([['during a y', true], ['with nothing in work', false]])('F11 %s sends EMCON at once: no status read and no other answer first', async (_, y) => {
    const r = station({ screen: 'MSG-COMPOSE' });
    await compose();
    if (y) { await yes(); await waitFor(() => expect(r.held.length).toBe(1), { timeout: 3000 }); }
    else { fireEvent.keyDown(window, { key: 'n' }); await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull()); }
    r.stick();
    fireEvent.keyDown(window, { key: 'F11' });
    await waitFor(() => expect(r.core.emcon).toBe(true));
    if (y) await r.answer(1);
  });

  it('F11, a batch: no message of it is keyed after EMCON', async () => {
    const r = station({ screen: 'RESENDS', layer: 'station' }, (c) => c.practiceResends());
    await screen.findByTestId('resends-row-3');
    await waitFor(() => expect(screen.getByTestId('resends-row-0').textContent).toMatch(/MARS$/));
    fireEvent.keyDown(window, { key: 'A' });
    await yes();
    await waitFor(() => expect(r.held).toHaveLength(1));
    fireEvent.keyDown(window, { key: 'F11' });
    await waitFor(() => expect(r.core.emcon).toBe(true));
    await r.answer(1);
    await r.answer(2);
    await says(t('confirm.silenced'));
    expect(help()).toContain('EMCON was switched on after this question');
    expect(r.core.keyAsked).toEqual([]);
  }, 20_000);

  it('SETTINGS e passes at once while a y is in work, with no question', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    await compose();
    await yes();
    fireEvent.keyDown(window, { key: 'F10' });
    fireEvent.keyDown(window, { key: 'F8' });
    fireEvent.keyDown(window, { key: 'x' });
    await waitFor(() => expect(screen.getByTestId('screen-id').textContent).toBe('SETTINGS'));
    await screen.findByTestId('action-e');
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(r.core.emcon).toBe(true));
    expect(screen.queryByTestId('confirm')).toBeNull();
    await says(t('confirm.emcon-during'));
    await r.answer(1);
    await says(t('confirm.silenced'));
    expect(r.core.keyAsked).toEqual([]);
  }, 20_000);

  it('SETTINGS e with nothing in work: its y sends EMCON at once, with no other answer first', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    fireEvent.keyDown(window, { key: 'F10' });
    fireEvent.keyDown(window, { key: 'F8' });
    fireEvent.keyDown(window, { key: 'x' });
    await screen.findByTestId('action-e');
    fireEvent.keyDown(window, { key: 'e' });
    const q = await screen.findByTestId('confirm');
    await new Promise((res) => setTimeout(res, 450));
    r.stick();
    fireEvent.keyDown(q, { key: 'y' });
    await waitFor(() => expect(r.core.emcon).toBe(true));
  }, 20_000);

  it('F11 under an open question turns EMCON on and closes it: nothing keys', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    await compose();
    const q = await screen.findByTestId('confirm', undefined, { timeout: 4000 });
    fireEvent.keyDown(q, { key: 'F11' });
    await waitFor(() => expect(r.core.emcon).toBe(true));
    await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull());
    await says(t('confirm.closed-emcon'));
    expect(r.held).toEqual([]);
    expect(r.core.keyAsked).toEqual([]);
  }, 20_000);

  it('F11 with EMCON on, during a y, starts no release: one question at a time', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    await compose();
    await yes();
    fireEvent.keyDown(window, { key: 'F11' });
    await waitFor(() => expect(screen.getByTestId('st-emcon').textContent).toBe(t('strip.emcon-on')), { timeout: 5000 });
    fireEvent.keyDown(window, { key: 'F11' });
    await says(t('confirm.one-at-a-time'));
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(r.core.calls.filter((c) => c.cmd === 'emcon' && c.on === 'N')).toEqual([]);
    expect(r.core.emcon).toBe(true);
    await r.answer(1);
  }, 20_000);
});

describe('EMCON ON that was asked is never lost, and nothing says more than is known (#70)', () => {
  beforeEach(() => { cleanup(); applyScreenRow('new:en'); });
  afterEach(() => { cleanup(); forgetRemembered(); setProfile(null); setLang(null); });
  type Req = Parameters<StubTransport['request']>[0];
  type Res = Awaited<ReturnType<StubTransport['request']>>;
  type Hook = (req: Req, core: () => Promise<Res>) => Promise<Res> | null;
  const help = () => screen.getByTestId('help-line').textContent!;
  const strip = () => screen.getByTestId('st-emcon').textContent;
  const says = (want: string) => waitFor(() => expect(help()).toContain(want), { timeout: 4000 });
  const pause = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
  const f11 = () => fireEvent.keyDown(window, { key: 'F11' });
  const REFUSAL = 'EMCON was switched on after this question; ask again';
  const NO_ANSWER: Res = { ok: false, error: 'no reply from the core', delivery: 'unknown' };
  const REFUSED: Res = { ok: false, error: 'busy' };
  const failed = (r: Res) => (r.delivery === 'unknown'
    ? t('settings.fail.unknown', { what: t('act.emcon.on.what'), err: 'no reply from the core' })
    : t('settings.fail.error', { refused: t('act.emcon.on.refused'), err: 'busy' }));

  function station(initial: { screen: string; layer?: 'station' | 'operate' }, prepare: (c: StubCore) => void = () => undefined) {
    const core = new StubCore();
    core.modem = CONTROLLER_ROUTE;
    prepare(core);
    const tr = new StubTransport(core, 0);
    const request = tr.request.bind(tr);
    const h: { hook: Hook | null; sent: Req[] } = { hook: null, sent: [] };
    tr.request = (req, ms) => {
      h.sent.push(req);
      return h.hook?.(req, () => request(req, ms)) ?? request(req, ms);
    };
    render(<App transport={tr} initial={initial} />);
    const releases = () => h.sent.filter((r) => r.cmd === 'emcon' && r.on === 'N' && r.confirm === 'Y');
    const ons = () => h.sent.filter((r) => r.cmd === 'emcon' && r.on === 'Y');
    return { core, h, releases, ons };
  }
  /** A request held before the core sees it (or, `done`, after the core has done it) until let go. */
  function hold(done = false) {
    let go: () => void = () => undefined;
    let held = false;
    const take = (core: () => Promise<Res>, answer?: Res) => {
      held = true;
      const early = done ? core() : null;
      return new Promise<Res>((res) => { go = () => void (answer ? Promise.resolve(answer) : early ?? core()).then(res); });
    };
    const waiting = () => waitFor(() => expect(held).toBe(true), { timeout: 4000 });
    const letGo = async () => {
      await waiting();
      await act(async () => { go(); await new Promise((r) => setTimeout(r, 50)); });
    };
    return { take, letGo, waiting };
  }
  async function compose() {
    await screen.findByTestId('shown-routing');
    fireEvent.change(screen.getByTestId('f-to_station'), { target: { value: 'AAM491' } });
    fireEvent.change(screen.getByTestId('f-subject'), { target: { value: 'WALK TEST' } });
    fireEvent.change(screen.getByTestId('f-text'), { target: { value: 'ONE LINE' } });
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
  }
  const question = () => screen.findByTestId('confirm', undefined, { timeout: 4000 });
  /** The open question, once it takes a y. */
  async function armed() {
    const q = await question();
    await new Promise((r) => setTimeout(r, 450));
    return q;
  }
  async function yes() {
    fireEvent.keyDown(await armed(), { key: 'y' });
    await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull());
  }

  it.each([['with no answer', NO_ANSWER], ['refused', REFUSED]])(
    'EMCON ON %s before the y ends: the failure comes first, and the strip keeps the sign until the core tells the state', async (_, answer) => {
      const r = station({ screen: 'MSG-COMPOSE' });
      const y = hold();
      let readable = true;
      r.h.hook = (req, core) => {
        if (req.cmd === 'key_confirm') return y.take(core);
        if (req.cmd === 'emcon') return Promise.resolve(answer);
        if (req.cmd === 'status' && !readable) return Promise.resolve(NO_ANSWER);
        return null;
      };
      await compose();
      await yes();
      await y.waiting();
      readable = false;
      f11();
      await says(failed(answer));
      expect(strip()).toBe(t('strip.emcon-asked'));
      await y.letGo();
      await says(t('confirm.handed-to-controller'));
      expect(help().startsWith(failed(answer))).toBe(true);
      expect(strip()).toBe(t('strip.emcon-asked'));
      readable = true;
      await waitFor(() => expect(strip()).toBe(t('strip.emcon-off')), { timeout: 4000 });
      // With the state told, "no reply, it may be on" is no longer true and is left out; a refusal keeps its reason.
      expect(help().startsWith(answer.delivery === 'unknown' ? `${t('confirm.emcon-not-on')} ` : `${t('confirm.emcon-not-on')} ${failed(answer)}`)).toBe(true);
      expect(help().includes(failed(answer))).toBe(answer.delivery !== 'unknown');
      expect(help()).toContain(t('confirm.handed-to-controller'));
    }, 30_000);

  it('EMCON ON that fails after the y has finished: both are in the line', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    const y = hold();
    const on = hold();
    let readable = true;
    r.h.hook = (req, core) => {
      if (req.cmd === 'key_confirm') return y.take(core);
      if (req.cmd === 'emcon') return on.take(core, REFUSED);
      return req.cmd === 'status' && !readable ? Promise.resolve(NO_ANSWER) : null;
    };
    await compose();
    await yes();
    await y.waiting();
    f11();
    await says(t('confirm.emcon-asked'));
    expect(strip()).toBe(t('strip.emcon-asked'));
    await y.letGo();
    await says(t('confirm.handed-to-controller'));
    expect(help().startsWith(t('confirm.emcon-asked'))).toBe(true);
    // With no status to read, the answer alone must keep both.
    readable = false;
    await on.letGo();
    await says(failed(REFUSED));
    expect(help()).toContain(t('confirm.handed-to-controller'));
    readable = true;
    await says(t('confirm.emcon-not-on'));
    expect(help()).toContain(failed(REFUSED));
    expect(help()).toContain(t('confirm.handed-to-controller'));
  }, 30_000);

  it('EMCON ON with no answer, and the core shows it on: the sign goes, the strip says radio silence is ON', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    r.h.hook = (req, core) => (req.cmd === 'emcon' ? core().then(() => NO_ANSWER) : null);
    await compose();
    await question();
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
  }, 20_000);

  it('F11 under an open question with EMCON ON unanswered: the strip says that it is asked', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    const on = hold();
    r.h.hook = (req, core) => (req.cmd === 'emcon' ? on.take(core) : null);
    await compose();
    fireEvent.keyDown(await question(), { key: 'F11' });
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-asked')), { timeout: 4000 });
    expect(screen.getByTestId('confirm')).toBeTruthy();
    await on.letGo();
    await says(t('confirm.closed-emcon'));
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
  }, 20_000);

  it('EMCON ON that fails under an open question: the line of the y after it says the failure first', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    r.h.hook = (req) => (req.cmd === 'emcon' ? Promise.resolve(NO_ANSWER) : null);
    await compose();
    const q = await armed();
    fireEvent.keyDown(q, { key: 'F11' });
    // The core has told the state (off) before the y, so the sign is down: the y's line still says the failure.
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-off')), { timeout: 4000 });
    await pause(700);
    fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'y' });
    await says(t('confirm.handed-to-controller'));
    expect(help().startsWith(t('confirm.emcon-not-on'))).toBe(true);
    expect(help()).not.toContain(failed(NO_ANSWER));
  }, 20_000);

  it('y on the open question while EMCON ON is unanswered: the core refuses it for EMCON, never "connection lost"', async () => {
    const r = station({ screen: 'MSG-COMPOSE' });
    const on = hold(true);
    r.h.hook = (req, core) => (req.cmd === 'emcon' ? on.take(core) : null);
    await compose();
    const q = await armed();
    fireEvent.keyDown(q, { key: 'F11' });
    fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'y' });
    await says(REFUSAL);
    expect(help().startsWith(t('confirm.emcon-asked'))).toBe(true);
    expect(help()).not.toContain(connLost());
    await on.letGo();
    await says(t('confirm.emcon-after'));
    expect(help()).toContain(REFUSAL);
    expect(r.core.keyAsked).toEqual([]);
  }, 20_000);

  it('F11 during the y of a standing mode: the mode is not turned on, said with the true reason', async () => {
    // On the confirmer itself: the stub core's station has no service that lists ALE, so no screen offers it.
    const core = new StubCore();
    core.modem = CONTROLLER_ROUTE;
    const tr = new StubTransport(core, 0);
    const request = tr.request.bind(tr);
    const y = hold();
    tr.request = (req, ms) => (req.cmd === 'key_confirm' ? y.take(() => request(req, ms)) : request(req, ms));
    const api = makeApi(tr);
    const notes: string[] = [];
    const c = new Confirmer({ api, link: () => 'up', show: () => undefined, say: (text) => notes.push(text), where: () => 'here' });
    let asked: Promise<void> = Promise.resolve();
    const ask: Ask = (s) => { asked = c.ask(s); };
    askRoutingOn(ask, api, () => undefined);
    await asked;
    const done = c.yes(c.open!);
    await y.waiting();
    askEmcon(ask, api, false, () => undefined);
    await waitFor(() => expect(core.emcon).toBe(true));
    await y.letGo();
    await done;
    expect(notes.at(-1)).toContain(t('confirm.refused', { refused: t('bbs-acts.ron-refused'), why: REFUSAL }));
    expect(notes.at(-1)).not.toContain(t('confirm.not-keyed', { error: REFUSAL }));
    expect(notes.at(-1)).not.toContain(connLost());
    expect([...core.standing]).toEqual([]);
  }, 20_000);

  /** A station in EMCON whose release has had its y, with the release request held by `hook`. */
  async function releasing(hook: (k: ReturnType<typeof hold>) => Hook, done = false) {
    const r = station({ screen: 'MAIN' }, (c) => { c.emcon = true; });
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    const k = hold(done);
    r.h.hook = hook(k);
    f11();
    await yes();
    await k.waiting();
    return { ...r, k };
  }
  const isRelease = (req: Req) => req.cmd === 'emcon' && req.confirm === 'Y';

  it.each([['EMCON ON is taken first', false], ['the release is done first', true]])(
    'F11 while the y of a release is in work sends EMCON ON at once, and the station ends in it: %s', async (_, done) => {
      const r = await releasing((k) => (req, core) => (isRelease(req) ? k.take(core) : null), done);
      f11();
      await waitFor(() => expect(r.ons()).toHaveLength(1));
      await says(t('confirm.emcon-asked'));
      await r.k.letGo();
      await says(t('act.emcon.on.done'));
      expect(help()).not.toContain(t('act.emcon.off.done'));
      expect(r.core.emcon).toBe(true);
      expect(r.ons()).toHaveLength(2);
      expect(r.releases()).toHaveLength(1);
      await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    }, 20_000);

  it('while the EMCON ON sent again behind a done release is unanswered, F11 sends ON and asks for no release', async () => {
    let ons = 0;
    // The second EMCON ON is the one sent again after the release's answer: the core has not taken it yet.
    const again = hold();
    const r = await releasing((k) => (req, core) => {
      if (isRelease(req)) return k.take(core);
      return req.cmd === 'emcon' && req.on === 'Y' && ++ons === 2 ? again.take(core) : null;
    }, true);
    f11();
    await waitFor(() => expect(r.ons()).toHaveLength(1));
    await r.k.letGo();
    await waitFor(() => expect(r.ons()).toHaveLength(2));
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    await waitFor(() => expect(r.ons()).toHaveLength(3));
    await pause(200);
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(r.releases()).toHaveLength(1);
    expect(r.core.emcon).toBe(true);
    // A call that never settles would keep its store for the tests after this one (confirm/store.ts sentFor).
    await again.letGo();
  }, 20_000);

  it('a release with no answer and F11 meanwhile: EMCON ON is sent again, and the release never is', async () => {
    const r = await releasing((k) => (req, core) => (isRelease(req) ? k.take(core, NO_ANSWER) : null));
    f11();
    await r.k.letGo();
    await waitFor(() => expect(r.ons()).toHaveLength(2));
    expect(r.releases()).toHaveLength(1);
    expect(r.core.emcon).toBe(true);
  }, 20_000);

  it('F11 after the y of a release and before the release is sent: it is not sent', async () => {
    const r = station({ screen: 'MAIN' }, (c) => { c.emcon = true; });
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    const q = await armed();
    const read = hold();
    let first = true;
    r.h.hook = (req, core) => {
      if (req.cmd !== 'status' || !first) return null;
      first = false;
      return read.take(core);
    };
    fireEvent.keyDown(q, { key: 'y' });
    await read.waiting();
    f11();
    await waitFor(() => expect(r.ons()).toHaveLength(1));
    await read.letGo();
    await says(t('act.emcon.on.done'));
    await pause(200);
    expect(r.releases()).toEqual([]);
    expect(r.core.emcon).toBe(true);
  }, 20_000);

  it('in the practice station, "EMCON is asked" names the practice station', async () => {
    const r = station({ screen: 'MAIN' }, (c) => { c.handle({ cmd: 'training', on: 'Y' }); c.handle({ cmd: 'emcon', on: 'Y' }); });
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on-practice')), { timeout: 4000 });
    const y = hold();
    // The press and the one sent again after the release are held apart, so that each is answered.
    const first = hold();
    const again = hold();
    let ons = 0;
    r.h.hook = (req, core) => {
      if (isRelease(req)) return y.take(core);
      if (req.cmd !== 'emcon' || req.on !== 'Y') return null;
      return (ons++ ? again : first).take(core);
    };
    f11();
    await yes();
    await y.waiting();
    f11();
    await says(t('practice-emcon.asked'));
    expect(strip()).toBe(t('strip.emcon-asked-practice'));
    await y.letGo();
    await first.letGo();
    await again.letGo();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on-practice')), { timeout: 4000 });
  }, 20_000);

  it.each([['key_prepare'], ['key_confirm']])('%s refused because the controller has the message: the result is not known, never "waiting for your y"', async (cmd) => {
    const r = station({ screen: 'MSG-COMPOSE' });
    r.h.hook = (req) => (req.cmd === cmd ? Promise.resolve({ ok: false, error: 'the controller already has X.wav; its SIS answer decides' }) : null);
    await compose();
    if (cmd === 'key_confirm') await yes();
    await waitFor(() => expect(help()).toContain(t('confirm.result-claimed', { id: String(r.core.outbox.at(-1)!.id) })), { timeout: 4000 });
    expect(help()).not.toContain(waitingKey());
  }, 20_000);
});

describe('EMCON ON through the real transport: its two sockets (#70)', () => {
  type Req = Record<string, unknown> & { cmd: string; rid: number };
  let close: () => void = () => undefined;
  beforeEach(() => { cleanup(); applyScreenRow('new:en'); });
  afterEach(() => { cleanup(); close(); forgetRemembered(); });
  const strip = () => screen.getByTestId('st-emcon').textContent;
  const f11 = () => fireEvent.keyDown(window, { key: 'F11' });
  const pause = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

  /** The App on WsTransport, its two sockets served by one stub core. */
  async function sockets(screenName = 'MAIN') {
    // MSG-OUTBOX lists one queued message: otherQuestion cancels it.
    const core = new StubCore();
    core.modem = CONTROLLER_ROUTE;
    const h = {
      /** The second socket is open for the browser and dead in fact. */
      urgentDead: false,
      /** This many of the second sockets, counted from the first, are dead; one opened later is not. */
      deadUrgents: 0,
      /** Holds a request before the core sees it, until its entry in `held` is run. */
      hold: null as null | ((r: Req) => boolean),
      /** The core acts; its reply never comes. */
      lose: null as null | ((r: Req) => boolean),
      held: [] as (() => void)[],
      /** The socket of each EMCON ON the core was given or is held from it, and the store it named. */
      ons: [] as string[],
      stores: [] as string[],
    };
    let normal: SocketLike | null = null;
    let urgents = 0;
    const factory = (url: string): SocketLike => {
      const urgent = url.endsWith('?emcon');
      const nth = urgent ? ++urgents : 0;
      const s: SocketLike = {
        readyState: 0, onopen: null, onclose: null, onerror: null, onmessage: null,
        send(d: string) {
          const r = JSON.parse(d) as Req;
          if (urgent && (h.urgentDead || nth <= h.deadUrgents)) return;
          const { rid, ...req } = r;
          if (r.cmd === 'emcon' && r.on === 'Y') {
            h.ons.push(urgent ? 'urgent' : 'normal');
            h.stores.push(String(r.expect_store));
          }
          const go = () => {
            const x = core.handle(req as never);
            if (!h.lose?.(r)) setTimeout(() => s.onmessage?.({ data: JSON.stringify({ ...x, rid }) }), 1);
          };
          if (h.hold?.(r)) h.held.push(go);
          else setTimeout(go, 1);
        },
        close() { (s as { readyState: number }).readyState = 3; },
      };
      // A normal socket opened after dropNormal stays closed: the link stays down.
      if (!urgent && normal) return s;
      if (!urgent) normal = s;
      setTimeout(() => { (s as { readyState: number }).readyState = 1; s.onopen?.({}); }, 0);
      return s;
    };
    const tr = new WsTransport('ws://x/ws', factory);
    close = () => tr.close();
    await pause(30);
    if (screenName === 'MSG-OUTBOX') {
      core.writes = false;
      await withYes(() => makeApi(new StubTransport(core, 0)).compose_send({ template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' }));
    }
    render(<App transport={tr} initial={{ screen: screenName as never, layer: screenName === 'SETTINGS' ? 'station' : 'operate' }} />);
    const dropNormal = () => act(() => { (normal as unknown as { readyState: number }).readyState = 3; normal!.onclose?.({}); });
    return { core, h, dropNormal };
  }
  /** The open question, once it takes a y. */
  async function armed() {
    const q = await screen.findByTestId('confirm', undefined, { timeout: 5000 });
    await pause(450);
    return q;
  }
  async function compose() {
    await screen.findByTestId('shown-routing', undefined, { timeout: 4000 });
    fireEvent.change(screen.getByTestId('f-to_station'), { target: { value: 'AAM491' } });
    fireEvent.change(screen.getByTestId('f-subject'), { target: { value: 'WALK TEST' } });
    fireEvent.change(screen.getByTestId('f-text'), { target: { value: 'ONE LINE' } });
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
  }

  it('a second socket that is open and dead: F11 still reaches the core at once', async () => {
    const r = await sockets();
    await pause(1500);
    r.h.urgentDead = true;
    f11();
    await waitFor(() => expect(r.core.emcon).toBe(true), { timeout: 2000 });
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
  }, 20_000);

  it('a second socket that is open and dead, a question open: a y after F11 keys nothing', async () => {
    const r = await sockets('MSG-COMPOSE');
    await compose();
    const q = await armed();
    r.h.urgentDead = true;
    fireEvent.keyDown(q, { key: 'F11' });
    await pause(1000);
    if (screen.queryByTestId('confirm')) fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'y' });
    await pause(2000);
    expect(r.core.emcon).toBe(true);
    expect(r.core.keyAsked).toEqual([]);
  }, 20_000);

  it('F11 again during a release y, after the watcher of the first has stopped: the sign does not stay for good', async () => {
    const r = await sockets();
    await pause(1500);
    r.h.lose = (x) => x.cmd === 'emcon' && x.on === 'Y';
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    const q = await armed();
    let slow = true;
    r.h.hold = (x) => slow && x.cmd === 'status';
    fireEvent.keyDown(q, { key: 'y' });
    await pause(100);
    // During the release y, before the release is sent; the first request is still unanswered.
    f11();
    await pause(100);
    slow = false;
    r.h.lose = null;
    await act(async () => { r.h.held.splice(0).forEach((go) => go()); });
    await pause(4000);
    expect(r.core.emcon).toBe(true);
    expect(strip()).toBe(t('strip.emcon-on'));
  }, 20_000);

  it('the normal link down and the second socket up: F11 sends EMCON ON there (#70)', async () => {
    const r = await sockets();
    await pause(1500);
    r.dropNormal();
    await waitFor(() => expect(screen.getByTestId('coredown-band')).toBeTruthy());
    expect(r.core.emcon).toBe(false);
    f11();
    await waitFor(() => expect(r.core.emcon).toBe(true), { timeout: 2000 });
    expect(r.h.ons).toEqual(['urgent']);
    expect(screen.getByTestId('help-line').textContent).toBe(t('act.emcon.on.done'));
  }, 20_000);

  it('a release with the core, the link down, F11 on the second socket: the core does the release late and EMCON stays on', async () => {
    const r = await sockets();
    await pause(1500);
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    const q = await armed();
    r.h.hold = (x) => x.cmd === 'emcon' && x.on === 'N' && x.confirm === 'Y';
    fireEvent.keyDown(q, { key: 'y' });
    await pause(100);
    r.dropNormal();
    await waitFor(() => expect(screen.getByTestId('coredown-band')).toBeTruthy());
    expect(r.h.held).toHaveLength(1);
    r.h.ons.length = 0;
    f11();
    await waitFor(() => expect(r.h.ons).toEqual(['urgent']));
    await pause(300);
    await act(async () => { r.h.held.splice(0).forEach((go) => go()); });
    expect(r.core.emcon).toBe(true);
  }, 20_000);

  it('the link down while the screen still shows EMCON on: F11 sends ON, never a release (#70)', async () => {
    const r = await sockets();
    await pause(1500);
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    r.dropNormal();
    r.h.ons.length = 0;
    f11();
    await waitFor(() => expect(r.h.ons).toEqual(['urgent']));
    expect(screen.queryByTestId('confirm')).toBeNull();
  }, 20_000);

  it('EMCON ON unanswered and the store changes: F11 is sent for the station now shown (#70)', async () => {
    const r = await sockets();
    await pause(1500);
    r.h.hold = (x) => x.cmd === 'emcon' && x.on === 'Y';
    f11();
    await pause(100);
    r.core.handle({ cmd: 'training', on: 'Y' });
    await waitFor(() => expect(screen.queryByTestId('training-band')).toBeTruthy(), { timeout: 4000 });
    await pause(1500);
    r.h.stores.length = 0;
    r.h.hold = null;
    f11();
    await waitFor(() => expect(r.core.practice?.emcon).toBe(true), { timeout: 3000 });
    expect(r.h.stores).toContain('training');
    expect(r.h.stores).not.toContain('real');
  }, 20_000);

  it('a release with no answer in 20 s counts as in work: F11 sends EMCON ON and asks nothing (#70)', async () => {
    const r = await sockets();
    await pause(1500);
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    const q = await armed();
    r.h.lose = (x) => x.cmd === 'emcon' && x.on === 'N';
    // The core keeps the release: it neither does it nor answers it.
    r.h.hold = (x) => x.cmd === 'emcon' && x.on === 'N' && x.confirm === 'Y';
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.keyDown(q, { key: 'y' });
      await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    } finally {
      vi.useRealTimers();
    }
    await pause(1500);
    // The release is held by the core, and the screen has given up on it.
    expect(r.h.held).toHaveLength(1);
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(strip()).toBe(t('strip.emcon-on'));
    r.h.ons.length = 0;
    f11();
    await waitFor(() => expect(r.h.ons.length).toBeGreaterThan(0));
    await pause(500);
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(r.core.emcon).toBe(true);
  }, 30_000);

  it('the link down and a dead second socket: no reply after 20 s, and the next F11 reaches the core on a new one', async () => {
    const r = await sockets();
    await pause(1500);
    r.h.deadUrgents = 1;
    r.dropNormal();
    await waitFor(() => expect(screen.getByTestId('coredown-band')).toBeTruthy());
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    try {
      f11();
      await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    } finally {
      vi.useRealTimers();
    }
    await pause(100);
    expect(r.core.emcon).toBe(false);
    expect(strip()).toBe(t('strip.emcon-asked'));
    const help = screen.getByTestId('help-line').textContent;
    expect(help).toContain(t('core.no-reply-in', { s: 20 }));
    expect(help).not.toContain(t('core.down-not-connected'));
    f11();
    await waitFor(() => expect(r.core.emcon).toBe(true), { timeout: 2000 });
  }, 30_000);

  /** MSG-OUTBOX: ask to cancel a queued message, a question that holds nothing in the core and stays with the link down. */
  async function otherQuestion() {
    await waitFor(() => expect(screen.getByTestId('outbox-row-0')).toBeTruthy(), { timeout: 4000 });
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'x' });
    await screen.findByTestId('confirm', undefined, { timeout: 4000 });
  }

  /** EMCON on, then a release that the core holds and does not answer, until the screen has given up on it. */
  async function unansweredRelease(screenName: string) {
    const r = await sockets(screenName);
    await pause(1500);
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    f11();
    const q = await armed();
    r.h.lose = (x) => x.cmd === 'emcon' && x.on === 'N';
    r.h.hold = (x) => x.cmd === 'emcon' && x.on === 'N' && x.confirm === 'Y';
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.keyDown(q, { key: 'y' });
      await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    } finally {
      vi.useRealTimers();
    }
    await pause(1500);
    r.h.lose = null;
    r.h.ons.length = 0;
    return r;
  }

  it('F11 under another question with the link down sends EMCON ON', async () => {
    const r = await sockets('MSG-OUTBOX');
    await pause(1500);
    f11();
    await waitFor(() => expect(strip()).toBe(t('strip.emcon-on')), { timeout: 4000 });
    await otherQuestion();
    r.dropNormal();
    await waitFor(() => expect(screen.getByTestId('coredown-band')).toBeTruthy());
    expect(screen.getByTestId('confirm')).toBeTruthy();
    r.h.ons.length = 0;
    f11();
    await waitFor(() => expect(r.h.ons).toEqual(['urgent']));
  }, 20_000);

  it('F11 under another question with a release unanswered sends EMCON ON', async () => {
    const r = await unansweredRelease('MSG-OUTBOX');
    await otherQuestion();
    f11();
    await waitFor(() => expect(r.h.ons).toContain('normal'));
    expect(r.core.emcon).toBe(true);
  }, 30_000);

  const eLabel = () => screen.getByTestId('action-e').textContent;
  const onLabel = () => keysOf('radio-SETTINGS')['emcon-on'].label;

  it('SETTINGS e with a release unanswered sends EMCON ON at once, with no read first and no second release', async () => {
    const r = await unansweredRelease('SETTINGS');
    expect(eLabel()).toContain(onLabel());
    // The core takes one request after the other: a read waits behind the held release.
    r.h.hold = (x) => x.cmd === 'status';
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(r.h.ons).toContain('urgent'), { timeout: 2000 });
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(r.core.emcon).toBe(true);
  }, 30_000);

  it('after the held release is answered, and before EMCON ON is, neither e nor F11 asks for the release again', async () => {
    const r = await unansweredRelease('SETTINGS');
    // The core takes one request after the other: reads and EMCON ON wait behind the held release.
    r.h.hold = (x) => x.cmd === 'status' || (x.cmd === 'emcon' && x.on === 'Y');
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(r.h.ons).toContain('normal'), { timeout: 2000 });
    // The release is done and answered; EMCON ON is still with the core, and the page still shows EMCON on.
    await act(async () => { r.h.held.shift()!(); await new Promise((res) => setTimeout(res, 50)); });
    fireEvent.keyDown(window, { key: '=', ctrlKey: true }); // the page is drawn again
    expect(strip()).not.toBe(t('strip.emcon-off'));
    expect(eLabel()).toContain(onLabel());
    r.h.ons.length = 0;
    f11();
    await waitFor(() => expect(r.h.ons).toContain('normal'), { timeout: 2000 });
    expect(screen.queryByTestId('confirm')).toBeNull();
    r.h.hold = null;
    await act(async () => { r.h.held.splice(0).forEach((go) => go()); });
    await waitFor(() => expect(r.core.emcon).toBe(true), { timeout: 4000 });
  }, 30_000);

  it('SETTINGS e with the link down sends EMCON ON on the second socket, as F11 does', async () => {
    const r = await sockets('SETTINGS');
    await pause(1500);
    r.dropNormal();
    await waitFor(() => expect(screen.getByTestId('coredown-band')).toBeTruthy());
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(r.core.emcon).toBe(true), { timeout: 2000 });
    expect(r.h.ons).toEqual(['urgent']);
    expect(screen.queryByTestId('confirm')).toBeNull();
  }, 20_000);

  it('SETTINGS e asks for no release while its label still says EMCON on', async () => {
    const r = await unansweredRelease('SETTINGS');
    // The core does the held release and answers late, and no status read has told the page: the label is the old one.
    r.h.hold = (x) => x.cmd === 'status';
    await act(async () => { r.h.held.shift()!(); await new Promise((res) => setTimeout(res, 20)); });
    expect(eLabel()).toContain(onLabel());
    fireEvent.keyDown(window, { key: 'e' });
    r.h.hold = null;
    await act(async () => { r.h.held.splice(0).forEach((go) => go()); });
    const q = await screen.findByTestId('confirm', undefined, { timeout: 4000 });
    expect(q.textContent).toContain(t('act.emcon.on.ask'));
    expect(q.textContent).not.toContain(t('act.emcon.off.ask'));
  }, 30_000);
});
