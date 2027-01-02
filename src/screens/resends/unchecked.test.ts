// The lines RESENDS shows for a request whose signature can't be checked (unchecked.ts). The
// reply's shape is the core's docs/api.md, parts_queue unchecked_rows.
import { describe, expect, it } from 'vitest';
import { dropRow, selectionOf, stationText, uncheckedLines, uncheckedMore, uncheckedRows, type UncheckedRow } from './unchecked';

const row: UncheckedRow = { request: 'R1', station: 'STA-B', signer: 'STA-C', kind: 'tape', tag: 'ABCDEFGH', parts: '2 4', why: 'no_card', reason: 'r' };
const ids = (x: UncheckedRow) => uncheckedLines(x).map((l) => l['data-text-id']);

describe('uncheckedRows', () => {
  it('is empty with an older core, which gives no list', () => {
    expect(uncheckedRows(null)).toEqual([]);
    expect(uncheckedRows({ ok: true, rows: [] })).toEqual([]);
  });
  it('takes the rows that name a request', () => {
    expect(uncheckedRows({ ok: true, unchecked_rows: [row, { station: 'STA-D' }] })).toEqual([row]);
  });
});

describe('stationText', () => {
  it('says that a name with no proof is not proven', () => {
    expect(stationText({ request: 'R1', station: 'STA-B', name_unproven: true })).toContain('not proven');
    expect(stationText({ request: 'R1', station: 'STA-B', name_unproven: false })).toBe('STA-B');
    expect(stationText({ request: 'R1', station: 'STA-B' })).toBe('STA-B');
  });
});

describe('uncheckedLines', () => {
  it('says who says it asks, for what, and that the name is not proven', () => {
    const words = uncheckedLines(row)[0].children;
    for (const part of ['STA-B', 'tape', 'ABCDEFGH', '2 4', 'not proven']) expect(words).toContain(part);
  });
  it('names the station whose card is needed: the one on the signature line', () => {
    const line = uncheckedLines(row)[1];
    expect(line['data-text-id']).toBe('resends.unchecked.no-card');
    expect(line.children).toContain('STA-C');
  });
  it('does not tell the operator to throw the card away for a bad signature', () => {
    const words = uncheckedLines({ ...row, why: 'bad_signature' })[1].children;
    for (const part of ['false or damaged', 'Keep the card', 'Tell STA-C to ask again', 'only when STA-C says by voice', 'check the new card by voice']) expect(words).toContain(part);
    expect(words).not.toContain('replace = Y');
  });
  it('tells a bad, a damaged, a missing signature and another reason apart', () => {
    expect(ids({ ...row, why: 'bad_signature' })[1]).toBe('resends.unchecked.bad');
    expect(ids({ ...row, why: 'bad_signature', signer: '' })[1]).toBe('resends.unchecked.damaged');
    expect(ids({ ...row, why: 'not_signed', signer: '' })[1]).toBe('resends.unchecked.unsigned');
    expect(uncheckedLines({ ...row, why: 'no_message', reason: 'gone from the store' })[1].children).toContain('gone from the store');
  });
});

describe('uncheckedMore', () => {
  it('is the number the core gives, 0 with none and with an older core', () => {
    expect(uncheckedMore({ ok: true, unchecked_more: 3 })).toBe(3);
    expect(uncheckedMore({ ok: true, unchecked_more: 0 })).toBe(0);
    expect(uncheckedMore({ ok: true })).toBe(0);
    expect(uncheckedMore(null)).toBe(0);
  });
});

describe('selectionOf', () => {
  const queue = [{ id: 'Q1' }];
  it('selects the unchecked requests after the queue rows, never as a row that can be sent', () => {
    expect(selectionOf(queue, [row], 'Q1')).toEqual({ ids: ['Q1', 'R1'], sel: 0, row: queue[0], unproven: undefined });
    expect(selectionOf(queue, [row], 'R1')).toEqual({ ids: ['Q1', 'R1'], sel: 1, row: undefined, unproven: row });
    expect(selectionOf([], [row], 'R1').unproven).toBe(row);
    expect(selectionOf(queue, [row], null).sel).toBe(-1);
    expect(selectionOf(queue, [row], 'gone').sel).toBe(-1);
  });
  it('gives the drop question the request and what it says, with no state that could send it', () => {
    expect(dropRow(row)).toEqual({ request: 'R1', station: 'STA-B', kind: 'tape', tag: 'ABCDEFGH', parts: '2 4' });
  });
});
