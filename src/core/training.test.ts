// W4: every reply says which store answered it (core/training.ts), in the real core's shapes
// (api_server.cpp mark_training; the training calls answer `on` from the real station).
import { describe, expect, it } from 'vitest';
import { trainingOf } from './training';

describe('trainingOf: which store answered', () => {
  it('a reply the practice station gave says training: true; the real station gives no flag', () => {
    expect(trainingOf('list', { ok: true, training: true })).toBe(true);
    expect(trainingOf('list', { ok: false, error: 'x', training: true })).toBe(true);
    expect(trainingOf('list', { ok: true })).toBe(false);
    expect(trainingOf('bbs_get', { ok: false, error: 'no' })).toBe(false);
    expect(trainingOf('guide_help', { ok: true, training: false })).toBe(false);
  });
  it('the training calls say `on`, answered by the real station; a refusal tells nothing', () => {
    expect(trainingOf('training', { ok: true, on: true })).toBe(true);
    expect(trainingOf('training_status', { ok: true, on: false })).toBe(false);
    expect(trainingOf('training', { ok: false, error: "training didn't reload: x" })).toBeNull();
    expect(trainingOf('training_status', { ok: true })).toBeNull();
  });
  it('a reply the client made (not sent, no reply) tells nothing', () => {
    expect(trainingOf('list', { ok: false, error: 'core down', delivery: 'not-sent' })).toBeNull();
    expect(trainingOf('status', { ok: false, error: 'no reply', delivery: 'unknown' })).toBeNull();
  });
  it('setup mode has no practice station', () => {
    expect(trainingOf('status', { ok: true, setup_needed: true })).toBe(false);
  });
});
