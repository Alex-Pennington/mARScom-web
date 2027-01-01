// EMCON off asks first (Alex, 2026-12-28): the question names what waits and which automatic modes are on, and only a
// y to those facts releases. Each start of the station is in EMCON, and the screens say why. Practice acts on the
// practice station only.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { makeApi } from '../core/api';
import { StubCore, StubTransport } from '../core/stub';
import type { LinkState } from '../core/types';
import { askEmcon, emconOffLines } from '../screens/settings/acts';
import { forgetRemembered } from '../screens/msg/MsgList';
import { applyScreenRow, setLang, setProfile, t } from '../sheet';
import { Confirmer, connLost, KEY_PROBE_ID, type OpenConfirm } from './controller';
import { CONTROLLER_ROUTE } from './gate';
import { withYes } from '../core/yes';
import { askRelease, type Ask } from '../screens/msg/acts';
import { doHold } from '../screens/msg/direct';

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
