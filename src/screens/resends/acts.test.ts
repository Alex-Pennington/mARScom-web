import { describe, expect, it } from 'vitest';
import { sendsFor, type ResendRow } from './acts';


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