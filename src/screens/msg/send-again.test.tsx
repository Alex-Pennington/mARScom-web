// MSG-VIEW T (key a), the To field of "send again": our own message goes to the recipient of its
// row, a received message to its sender. The field, the question and the request name one address.
// The core keeps one row for each station (a collective fans out; api_server.cpp compose_send).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { StubCore, StubTransport } from '../../core/stub';
import { t as sheetText } from '../../sheet';
import { forgetRemembered } from './MsgList';

afterEach(() => {
  cleanup();
  forgetRemembered();
});

// The full set runs under load: each wait ends on its event, and the limit is only for a screen that never gets there.
const WAIT = { timeout: 10_000 };
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const calls = (core: StubCore, cmd: string) => core.calls.filter((c) => c.cmd === cmd);
const field = () => screen.getByTestId('f-tx-to') as HTMLInputElement;

/** compose_send to `to`, then the row's recipient set to `rowTo`: the id of the row. */
function own(core: StubCore, to: string, rowTo = to): string {
  core.handle({ cmd: 'compose_send', template: 'GENADMIN_SIMPLE', service: 'mars', routing: to, to, subj: 'S', remarks: 'T' });
  const row = core.outbox[0];
  row.to = rowTo;
  return row.id;
}

async function openSendAgain(core: StubCore, id: string) {
  render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MSG-VIEW', msg: id }} />);
  await screen.findByTestId('view-head', {}, WAIT);
  await waitFor(() => expect(screen.getByTestId('station').textContent).toBe(core.station), WAIT);
  key('a');
  await screen.findByTestId('panel-transmit', {}, WAIT);
}

/** Ctrl+Enter: the question and the requests name `to`. */
async function asksAndSends(core: StubCore, id: string, to: string) {
  fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true });
  // The first request is read as soon as it is there: a wrong station fails here, and is not waited for.
  await waitFor(() => expect(calls(core, 'retransmit_prepare')).toHaveLength(1), WAIT);
  expect(calls(core, 'retransmit_prepare')[0].to).toBe(to);
  await waitFor(() => expect(calls(core, 'retransmit')).toHaveLength(1), WAIT);
  expect(calls(core, 'retransmit')[0].to).toBe(to);
  expect(calls(core, 'retransmit_prepare').map((c) => c.to)).toEqual([to]);
  await waitFor(() => expect(screen.getByTestId('confirm').textContent).toContain(sheetText('ask-retransmit.title', { id, to })), WAIT);
}

describe('send again: the To field', { timeout: 60_000 }, () => {
  it('own message to one station: its recipient', async () => {
    const core = new StubCore();
    const id = own(core, 'AAM492');
    await openSendAgain(core, id);
    expect(field().value).toBe('AAM492');
    await asksAndSends(core, id, 'AAM492');
  });

  it('own message to ALL: ALL', async () => {
    const core = new StubCore();
    const id = own(core, 'AAM492', 'ALL');
    await openSendAgain(core, id);
    expect(field().value).toBe('ALL');
    await asksAndSends(core, id, 'ALL');
  });

  it('own message to several stations: the station of the row that is open', async () => {
    const core = new StubCore();
    own(core, 'AAM492');
    const second = own(core, 'AAM492', 'AAM494');
    await openSendAgain(core, second);
    expect(field().value).toBe('AAM494');
    await asksAndSends(core, second, 'AAM494');
  });

  it('own message with no recipient in the row: the field is empty and the operator types it', async () => {
    const core = new StubCore();
    const id = own(core, 'AAM492', '');
    await openSendAgain(core, id);
    expect(field().value).toBe('');
    fireEvent.keyDown(field(), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(screen.getByTestId('help-line').textContent).toContain(sheetText('ask-retransmit.no-recipient')), WAIT);
    expect(calls(core, 'retransmit_prepare')).toHaveLength(0);
    expect(calls(core, 'retransmit')).toHaveLength(0);
  });

  it('own message: the operator can change the field', async () => {
    const core = new StubCore();
    const id = own(core, 'AAM492');
    await openSendAgain(core, id);
    fireEvent.change(field(), { target: { value: 'aam495' } });
    await asksAndSends(core, id, 'AAM495');
  });

  it('a received message: its sender', async () => {
    const core = new StubCore();
    await openSendAgain(core, 'AAM493-7');
    expect(field().value).toBe('AAM493');
    await asksAndSends(core, 'AAM493-7', 'AAM493');
  });
});
