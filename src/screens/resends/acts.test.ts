import { describe, expect, it } from 'vitest';
import { servicesOf } from '../../core/services';
import { t } from '../../sheet';
import { bookAddrs } from '../compose/service';
import { cameInOf, failedSends, goesTo, sendsFor, serviceOfStation, settleStations, snapshot, within, type ResendRow, type ServiceOf } from './acts';

// The service and destination rules as pure functions of one parts_queue reply and the get replies.
describe('RESENDS: one pooled send to ALL', () => {
  const row = (request: string, station: string): ResendRow => ({ request, station, kind: 'TAPE', tag: 'T1', parts: '2', state: 'WAIT' });
  const X = row('AAA-1', 'AAA');
  const Z = row('BBB-1', 'BBB');
  const items = [{ kind: 'tape', tag: 'T1', part: 2, to: 'ALL', asked_by: ['BBB', 'AAA'] }];
  const q = { ok: true, rows: [X, Z], items };
  const came = (x: string, z: string) => new Map([
    ['AAA-1', cameInOf({ ok: true, messages: [{ service: x }] }, 'AAA-1')],
    ['BBB-1', cameInOf({ ok: true, messages: [{ service: z }] }, 'BBB-1')],
  ]);
  const byMessage: ServiceOf = (_station, c) => ({ service: c ?? 'mars', text: `text of ${c ?? 'mars'}` });

  it('settles the service of every station that asked and names them all', () => {
    expect(settleStations([X], q, came('MARS', 'mars'), byMessage)).toEqual({ service: 'mars', text: 'text of mars' });
    expect(goesTo(items)).toEqual([t('resends-acts.goes-all', { stations: 'AAA, BBB' })]);
  });

  it('refuses two services on one part, also from one row', () => {
    servicesOf({ ok: true, services: [{ service: 'mars', display_name: 'MARS' }, { service: 'amateur', display_name: 'ARS' }] });
    expect(settleStations([X], q, came('mars', 'amateur'), byMessage)).toEqual({
      why: t('resends-acts.two-services', { stations: 'AAA, BBB', services: 'mars, ARS' }), request: 'AAA-1',
    });
  });

  it('says that the book differs when one request is in another service than the station\'s book entry', () => {
    const services = servicesOf({ ok: true, services: [{ service: 'mars', display_name: 'MARS' }, { service: 'amateur', display_name: 'ARS' }] });
    const book = bookAddrs({ ok: true, entries: [{ name: 'a', call: 'AAA', service: 'mars' }] });
    const one = { ok: true, rows: [X], items: [{ ...items[0], asked_by: ['AAA'] }] };
    const cameOf = new Map([['AAA-1', cameInOf({ ok: true, messages: [{ service: 'amateur' }] }, 'AAA-1')]]);
    expect(settleStations([X], one, cameOf, serviceOfStation({ book, services }, ''))).toEqual({
      why: t('resends-acts.book-differs', { station: 'AAA', asked: 'ARS', book: 'mars' }), request: 'AAA-1',
    });
  });

  it('keeps "two services" for one station with two requests in two services', () => {
    const services = servicesOf({ ok: true, services: [{ service: 'mars', display_name: 'MARS' }, { service: 'amateur', display_name: 'ARS' }] });
    const book = bookAddrs({ ok: true, entries: [{ name: 'a', call: 'AAA', service: 'mars' }] });
    const Y = row('AAA-2', 'AAA');
    const both = { ok: true, rows: [X, Y], items: [{ ...items[0], asked_by: ['AAA'] }] };
    const cameOf = new Map([
      ['AAA-1', cameInOf({ ok: true, messages: [{ service: 'mars' }] }, 'AAA-1')],
      ['AAA-2', cameInOf({ ok: true, messages: [{ service: 'amateur' }] }, 'AAA-2')],
    ]);
    expect(settleStations([X], both, cameOf, serviceOfStation({ book, services }, ''))).toEqual({
      why: t('resends-acts.two-services', { stations: 'AAA', services: 'mars, ARS' }), request: 'AAA-1',
    });
  });

  it('refuses when a request message cannot be read', () => {
    const map = came('mars', 'mars').set('BBB-1', cameInOf({ ok: false, error: 'no message with that id' }, 'BBB-1'));
    expect(settleStations([X], q, map, byMessage)).toEqual({
      why: t('resends-acts.request-unread', { request: 'BBB-1', why: 'no message with that id' }), request: 'BBB-1',
    });
  });

  it('sees a queue that changed between the question and the y', () => {
    const asked = snapshot([X], { ok: true, rows: [X], items: [{ ...items[0], to: 'AAA', asked_by: ['AAA'] }] });
    expect(within([X], { ok: true, rows: [X], items: [{ ...items[0], to: 'AAA', asked_by: ['AAA'] }] }, asked)).toBe(true);
    expect(within([X], q, asked)).toBe(false);
  });
});

describe('RESENDS A: exactly the rows it names', () => {


  it('counts pooled sends once: two stations asking for one part is one send', () => {
    const rows: ResendRow[] = [
      { request: 'a', kind: 'tape', tag: 'T', station: 'S1', parts: '2' },
      { request: 'b', kind: 'tape', tag: 'T', station: 'S2', parts: '2 5' },
    ];
    const items = [
      { kind: 'tape', tag: 'T', part: 2, to: 'ALL', asked_by: ['S1', 'S2'] },
      { kind: 'tape', tag: 'T', part: 5, to: 'S2', asked_by: ['S2'] },
      { kind: 'tape', tag: 'T', part: 7, to: 'S3', asked_by: ['S3'] },
      { kind: 'bundle', tag: 'T', part: 2, to: 'S1', asked_by: ['S1'] },
    ];
    expect(sendsFor(rows, items)).toHaveLength(2);
  });
});

describe('what a taken parts_queue_send did not send', () => {
  it('gives each entry of failed its own line, with the reason', () => {
    const why = ['PRAC1 part 2: not in that service', 'PRAC1 part 3: not found'];
    expect(failedSends({ ok: true, sends: 0, failed: why }, 'R1')).toEqual(why.map((w) => t('resends-acts.failed-item', { request: 'R1', why: w })));
  });
  it('is empty when nothing failed', () => {
    expect(failedSends({ ok: true, sends: 1, failed: [] }, 'R1')).toEqual([]);
    expect(failedSends({ ok: true, sends: 1 }, 'R1')).toEqual([]);
  });
});
