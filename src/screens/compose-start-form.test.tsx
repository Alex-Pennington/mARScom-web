// MSG-COMPOSE's start form by the kind of service (compose_templates `services` and `service_procedures`).
// The core here answers as the real one does: the templates' own `procedure` is the station's (16L), and
// a service without the MARS rules (messages.module "ars" or null) has no general admin message, its own
// usual procedure for free text and the service message, and no 16L one.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { StubCore, StubTransport } from '../core/stub';
import { setProfile, t } from '../sheet';

afterEach(() => {
  cleanup();
  setProfile(null);
});

const ACP = ['ACP127_PLAINDRESS', 'ACP126_PLAINDRESS', 'ACP126_SIMPLE'];
const MARS = ['16L_P2P_FULL', ...ACP];

type Fields = ReturnType<StubCore['formFields']>;

/** The service message's fields as the core gives them in a procedure. */
function serviceFields(c: StubCore, procedure: string): Fields {
  const acp126 = procedure.startsWith('ACP126');
  const keep = acp126 ? ['prec', 'from', 'to', 'channel', 'to_station', 'wrap'] : ['prec', 'routing', 'originator', 'from', 'to', 'info', 'channel', 'to_station', 'wrap'];
  const lines = (key: string, label: string) => ({ key, label, kind: 'lines', required: true, default: '', hint: label, example: 'QRU' });
  return [
    ...c.formFields().filter((f) => keep.includes(f.key)),
    ...(acp126 ? [{ key: 'calls', label: 'Stations called', kind: 'stations', required: true, default: '', hint: 'Who you are calling.', example: 'AAM492' }] : []),
    lines('refs', 'Messages referred to'),
    lines('svc_text', 'What you need to say'),
  ];
}

/** A station whose core has the templates of both rules; `ars` is the service without the MARS rules. */
function station(worked: ('mars' | 'amateur')[]) {
  const c = new StubCore();
  c.radio.worked = new Set(worked);
  c.settings.book.push({ name: 'PRACTICE HAM', kind: 'station', call: 'PRAC-HAM', ri: '', ale: 'PRACHAM', note: '', source: 'local', service: 'amateur', members: [] });
  const plain = 'amateur';
  // The core's amateur table lists no formats of its own, so each the service's rules have is allowed.
  const services = c.services.bind(c);
  c.services = () => services().map((x) => (x.service === plain ? { ...x, formats: [...ACP, 'PLAIN'] } : x));
  const handle = c.handle.bind(c);
  const mars = worked.includes('mars') ? ['mars'] : [];
  const own = (usual: string, procs: string[], service: string) => ({ service, procedure: usual, procedures: procs });
  const template = (id: string, title: string, plainToo: boolean) => ({
    id, title, summary: title, procedure: '16L_P2P_FULL', prec: 'R', procedures: MARS,
    services: [...mars, ...(plainToo ? [plain] : [])],
    service_procedures: [...mars.map((s) => own('16L_P2P_FULL', MARS, s)), ...(plainToo ? [own('ACP127_PLAINDRESS', ACP, plain)] : [])],
  });
  /** What the screen asked of the core: its compose_send is not the one that fills the stub's outbox below. */
  const seen: (typeof c.calls)[number][] = [];
  c.handle = (req) => {
    seen.push(req);
    // The stub knows no service message: any send leaves one free text message in its outbox, for the y question.
    if (req.cmd === 'compose_send') {
      return handle({ cmd: 'compose_send', template: 'FREE_FORM', procedure: 'ACP127_PLAINDRESS', service: req.service, routing: 'PRAC-HAM', to: 'PRAC-HAM', originator: 'N0CALL', from: 'N0CALL', text: 'QRU' });
    }
    const r = handle(req);
    const sv = String(req.service ?? '');
    if (req.cmd === 'compose_templates') {
      return {
        ok: true,
        procedures: MARS.map((id) => ({ id, title: id, summary: id, available: true, services: id === '16L_P2P_FULL' ? mars : [...mars, plain] })),
        // The service message stands before free text, as in the core's list.
        templates: [template('GENADMIN_SIMPLE', 'General admin message', false), template('SVC', 'Service message', true), template('FREE_FORM', 'Free text', true)],
      };
    }
    const id = String(req.template ?? '');
    const procedure = String(req.procedure ?? (sv === plain ? 'ACP127_PLAINDRESS' : '16L_P2P_FULL'));
    if (req.cmd === 'compose_form') {
      if (id === 'GENADMIN_SIMPLE' && sv === plain) return { ok: false, error: `There is no template called "${id}".` };
      const fields = id === 'SVC' ? serviceFields(c, procedure) : id === 'FREE_FORM' ? c.freeFormFields() : c.formFields();
      return { ok: true, template: id, title: id, procedure, fields };
    }
    if (req.cmd === 'compose_check') return { ok: true, ready: true, procedure, issues: [], preview: 'PREVIEW', to_station: 'PRAC-HAM', prec: 'R', to_targets: ['PRAC-HAM'] };
    return r;
  };
  render(<App transport={new StubTransport(c, 0)} initial={{ screen: 'MSG-COMPOSE' }} />);
  return { seen };
}

const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const value = (id: string) => (screen.getByTestId(id) as HTMLSelectElement).value;
const last = (c: ReturnType<typeof station>, cmd: string) => c.seen.filter((x) => x.cmd === cmd).at(-1);
const shown = () => screen.getByTestId('screen-MSG-COMPOSE').textContent + (screen.queryByTestId('help-line')?.textContent ?? '');

describe('MSG-COMPOSE: a new message starts in the form of its service', () => {
  it('a station whose only service lacks the general admin message (module ars or null): free text before To, in its own procedure, no 16L', async () => {
    const c = station(['amateur']);
    await waitFor(() => expect(value('f-template')).toBe('FREE_FORM'));
    await waitFor(() => expect(value('f-procedure')).toBe('ACP127_PLAINDRESS'));
    await waitFor(() => expect(last(c, 'compose_form')).toMatchObject({ template: 'FREE_FORM', service: 'amateur' }));
    expect(shown()).not.toContain('16L');
    // Only To, Subject and Text are typed, and the message goes.
    type('f-to_station', 'PRAC-HAM');
    type('f-subject', 'NET CHECK-IN');
    type('f-text', 'ALL WELL HERE');
    fireEvent.blur(screen.getByTestId('f-text'));
    await waitFor(() => expect(last(c, 'compose_check')).toMatchObject({ template: 'FREE_FORM', service: 'amateur', text: 'NET CHECK-IN\nALL WELL HERE' }));
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
    await screen.findByTestId('confirm');
    expect(last(c, 'compose_send')).toMatchObject({ template: 'FREE_FORM', service: 'amateur' });
    expect(last(c, 'compose_send')).not.toHaveProperty('procedure');
    expect(shown()).not.toContain('16L');
  });

  it('with both kinds of service: a To of the service without the MARS rules turns the form to free text, not to the service message', async () => {
    station(['mars', 'amateur']);
    await waitFor(() => expect(value('f-template')).toBe('GENADMIN_SIMPLE'));
    type('f-to_station', 'PRAC-HAM');
    await waitFor(() => expect(value('f-template')).toBe('FREE_FORM'));
    await waitFor(() => expect(value('f-procedure')).toBe('ACP127_PLAINDRESS'));
    expect(shown()).not.toContain('16L');
  });

  it('a service with the MARS rules keeps its start form and its procedure', async () => {
    const c = station(['mars']);
    await screen.findByTestId('shown-routing');
    type('f-to_station', 'PRAC-TWO');
    await waitFor(() => expect(last(c, 'compose_form')).toMatchObject({ service: 'mars' }));
    expect(value('f-template')).toBe('GENADMIN_SIMPLE');
    expect(value('f-procedure')).toBe('16L_P2P_FULL');
    // Before To named it, the form was the one for no service, as before.
    expect(c.seen.filter((x) => x.cmd === 'compose_form')[0]).not.toHaveProperty('service');
  });

  it.each(['ACP127_PLAINDRESS', 'ACP126_PLAINDRESS'])('the service message goes from the screen in %s, checked and sent in its service', async (procedure) => {
    const c = station(['amateur']);
    await waitFor(() => expect(value('f-template')).toBe('FREE_FORM'));
    type('f-template', 'SVC');
    await waitFor(() => expect(last(c, 'compose_form')).toMatchObject({ template: 'SVC' }));
    await waitFor(() => expect(value('f-procedure')).toBe('ACP127_PLAINDRESS'));
    if (procedure !== 'ACP127_PLAINDRESS') type('f-procedure', procedure);
    if (procedure === 'ACP126_PLAINDRESS') {
      // The ACP 126 form also asks the stations called.
      await screen.findByTestId('f-more-calls');
      type('f-more-calls', 'PRAC-HAM');
    }
    await screen.findByTestId('f-more-svc_text');
    type('f-to_station', 'PRAC-HAM');
    // Text fills the messages referred to, the form's first field of several lines.
    type('f-text', '147 060426Z NOV 2026');
    type('f-more-svc_text', 'PLEASE SEND AGAIN');
    fireEvent.blur(screen.getByTestId('f-more-svc_text'));
    const sent = { template: 'SVC', service: 'amateur', refs: '147 060426Z NOV 2026', svc_text: 'PLEASE SEND AGAIN', to: 'PRAC-HAM' };
    await waitFor(() => expect(last(c, 'compose_check')).toMatchObject(sent));
    fireEvent.keyDown(screen.getByTestId('f-text'), { key: 'Enter', ctrlKey: true });
    const q = await screen.findByTestId('confirm');
    expect(q.textContent).toContain(t('compose-proc-name', { title: procedure, id: procedure }));
    expect(last(c, 'compose_send')).toMatchObject(sent);
    expect(last(c, 'compose_send')!.procedure ?? 'ACP127_PLAINDRESS').toBe(procedure);
    expect(c.seen.filter((x) => x.cmd === 'compose_check' || x.cmd === 'compose_send').every((x) => x.service === 'amateur')).toBe(true);
    expect(shown()).not.toContain('16L');
  });
});
