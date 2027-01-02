// A core that does not answer, and the old "EMCON on did not work" line (web#78). The reducer alone: no core.
import { describe, expect, it } from 'vitest';
import type { Status } from '../core/types';
import { frameReducer, initialFrame, type FrameAction, type FrameState } from './frame';

const run = (...actions: FrameAction[]): FrameState => actions.reduce(frameReducer, { ...initialFrame, link: 'up' as const });
const status = (fields: Record<string, unknown>): FrameAction => ({ type: 'status', status: { ok: true, ...fields } as unknown as Status });
const refusal = (of: 'real' | 'practice', rest = ''): FrameAction => ({ type: 'note', text: `not on ${rest}`, error: true, emcon: { of, rest } });

describe('the core does not answer', () => {
  it('is told until the core answers, and a change of the link starts afresh', () => {
    expect(run({ type: 'noAnswer', on: true }).noAnswer).toBe(true);
    expect(run({ type: 'noAnswer', on: true }, { type: 'noAnswer', on: false }).noAnswer).toBe(false);
    expect(run({ type: 'noAnswer', on: true }, { type: 'link', link: 'down' }).noAnswer).toBe(false);
  });
});

describe('an old "not turned on" line', () => {
  it('goes when a status says EMCON is on, and only then', () => {
    expect(run(refusal('real'), status({ emcon: false })).note?.text).toContain('not on');
    expect(run(refusal('real'), status({ emcon: true })).note).toBeNull();
    expect(run(refusal('real'), { type: 'status', status: { ok: false, emcon: true } as unknown as Status }).note?.text).toContain('not on');
  });
  it('is judged for its own station, practice or real', () => {
    expect(run(refusal('practice'), status({ emcon: true, practice_emcon: false })).note?.text).toContain('not on');
    expect(run(refusal('practice'), status({ emcon: false, practice_emcon: true })).note).toBeNull();
  });
  it('leaves the rest of the line, and every other line', () => {
    expect(run(refusal('real', 'queued 1'), status({ emcon: true })).note).toEqual({ text: 'queued 1', error: true });
    expect(run({ type: 'note', text: 'no reply', error: true }, status({ emcon: true })).note?.text).toBe('no reply');
  });
});
