// MAIN's ALE link line (stage 4; greybeard-ale docs/ale-link.md, "MAIN's link line"). MIL-STD-188-141B
// Appendix A, A.5.5.3.4: the calling station "shall alert its operator that a correct response has been
// received ... [and] enter the linked state with the called station", and the called station "shall enter
// the linked state with the calling station ... [and] alert the operator (and network controller if
// present)". A.5.5.3.5: the link ends (TWAS, or Twa for an idle link) and the station returns to the
// available state. JITC's 141B conformance test procedure: Subtest 35, Protocols, Table C-35.1 steps 5
// (an individual call, both radios observed during and after it) and 6 (the link terminated, both radios
// observed); Table B-1 references 135 (A.5.5.3.4) and 136 (A.5.5.3.5).
//
// MAIN shows the link up and its end (the last call), for a call this station placed and for one it answered, with
// the peer, the channel, the service and the time, and the reason for the end when the core gives one.
// Against the stub core: nothing keys.
import { t as expectedSheetText } from '../../sheet';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { aleView } from '../../core/ale';
import { StubCore, StubTransport } from '../../core/stub';
import { forgetRemembered } from '../msg/MsgList';
import { LINK_WORDS, linkRows } from './link';
import { MAIN_ALE_MS } from '../Main';
import { servicesOf } from '../../core/services';

// The frame has read the station's services before any of these lines is drawn: the lines take each name from it.
servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS' }] });

afterEach(() => {
  cleanup();
  forgetRemembered();
});

const ALE = { radio: 'ft897d', service: 'amateur' };
const PLACED = { claim: 'C-1', to: 'STAB1', placed: '2099-12-31T14:59:58Z', service: 'amateur', channel: 'PRAC-A' };
const texts = (r: Parameters<typeof aleView>[0]) => linkRows(aleView(r)).map((x) => x.text);

const linkPlace = (peer: string, role: 'caller' | 'called', channel: string) => ({
  peer,
  role: expectedSheetText(`main-ale-role.${role}`),
  where: expectedSheetText('main-ale-where', { channel, service: 'ARS' }),
});
const linkUp = (peer: string, role: 'caller' | 'called', channel: string, time: string) =>
  expectedSheetText('main-ale-up', {
    lead: LINK_WORDS.up, ...linkPlace(peer, role, channel), since: expectedSheetText('main-ale-up.since', { time }),
  });
describe("MAIN's live link lines, from ale_calls", () => {
  it('a call this station placed, up', () => {
    expect(texts({ ok: true, ale: ALE, calls: [{ ...PLACED, state: 'linked', since: '2099-12-31T15:00:00Z' }],
      linked: [{ to: 'STAB1', role: 'caller', service: 'amateur', channel: 'PRAC-A', since: '2099-12-31T15:00:00Z' }] }))
      .toEqual([linkUp('STAB1', 'caller', 'PRAC-A', '15:00:00Z')]);
  });

  it('a call to this station it answered, up', () => {
    expect(texts({ ok: true, ale: ALE, calls: [],
      linked: [{ to: 'STAC1', role: 'called', service: 'amateur', channel: 'PRAC-B', since: '2099-12-31T16:00:00Z' }],
      answers: [{ from: 'STAC1', service: 'amateur', channel: 'PRAC-B', result: 'linked', why: '', at: '2099-12-31T16:00:00Z' }] }))
      .toEqual([linkUp('STAC1', 'called', 'PRAC-B', '16:00:00Z')]);
  });

  it('a call still calling says so; an ended call and a refused one are no live line', () => {
    expect(texts({ ok: true, ale: ALE, calls: [{ ...PLACED, state: 'calling' }], linked: [] }))
      .toEqual([expectedSheetText('main-ale-calling', { lead: LINK_WORDS.calling, ...linkPlace('STAB1', 'caller', 'PRAC-A') })]);
    expect(texts({ ok: true, ale: ALE, calls: [{ ...PLACED, state: 'ended', why: 'TWAS sent', at: '2099-12-31T15:02:10Z' }], linked: [] })).toEqual([]);
    expect(texts({ ok: true, ale: ALE, answers: [{ from: 'STAC1', service: 'amateur', channel: '', result: 'refused', why: 'no standing grant', at: '2099-12-31T15:00:00Z' }] })).toEqual([]);
  });
});

describe('MAIN shows the link come up and end (the stub core)', () => {
  // MAIN reads ale_calls every MAIN_ALE_MS: a change shows within two reads.
  const wait = { timeout: MAIN_ALE_MS * 2 + 1000 };
  const main = (core: StubCore) => render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MAIN' }} />);

  it('a call this station placed: up on MAIN, then the last call with its reason', async () => {
    const core = new StubCore();
    let t = Date.parse('2099-12-31T15:00:00Z');
    core.now = () => t;
    core.ale.linkMs = 0;
    const prep = core.ale.handle('ale_call_prepare', (k) => ({ service: 'amateur', to: 'STAB1' } as Record<string, string>)[k] ?? '');
    t += 600;
    const conf = core.ale.handle('ale_call_confirm', (k) => ({ prepare_id: String(prep.prepare_id), confirm: 'Y' } as Record<string, string>)[k] ?? '');
    expect(conf.ok).toBe(true);
    main(core);
    await waitFor(() => expect(screen.getByTestId('main-ale-up').textContent).toBe(linkUp('STAB1', 'caller', 'PRAC-HFL-2', '15:00:00Z')), wait);
    t += 90_000;
    core.ale.handle('ale_call_release', (k) => (k === 'claim' ? String(conf.claim) : ''));
    await waitFor(() => expect(screen.queryByTestId('main-ale-up')).toBeNull(), wait);
    await waitFor(() => expect(screen.getByTestId('main-last-call').textContent).toContain('released'), wait);
    expect(core.ale.sent.map((x) => x.cmd)).toEqual(['claim', 'release']);
  });
});
