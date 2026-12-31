import { describe, expect, it } from 'vitest';
import { ARM_MS, judgeClick, judgeKey, judgeTyping, type KeyLike } from './protected';

const OPENED = 1000;
const key = (k: string, more: Partial<KeyLike> = {}): KeyLike => ({ key: k, isTrusted: true, timeStamp: OPENED + ARM_MS + 50, ...more });

describe('judgeKey: only a trusted keyboard y, after the panel is armed, says yes', () => {
  it('a trusted y after the arm time is yes', () => {
    expect(judgeKey(key('y'), OPENED)).toBe('yes');
    expect(judgeKey(key('Y'), OPENED)).toBe('yes');
  });
  it('a synthetic y (isTrusted false) never says yes: it flashes press y', () => {
    expect(judgeKey(key('y', { isTrusted: false }), OPENED)).toBe('press-y');
  });
  it('a y typed ahead, inside the arm window, is dropped', () => {
    expect(judgeKey(key('y', { timeStamp: OPENED + 10 }), OPENED)).toBe('early');
    expect(judgeKey(key('y', { timeStamp: OPENED - 5 }), OPENED)).toBe('early');
  });
  it('an autorepeat y (key held from before) is ignored', () => {
    expect(judgeKey(key('y', { repeat: true }), OPENED)).toBe('ignore');
  });
  it('y with Ctrl, Alt or Meta, or inside a composition, is not yes', () => {
    expect(judgeKey(key('y', { ctrlKey: true }), OPENED)).toBe('ignore');
    expect(judgeKey(key('y', { altKey: true }), OPENED)).toBe('ignore');
    expect(judgeKey(key('y', { metaKey: true }), OPENED)).toBe('ignore');
    expect(judgeKey(key('y', { isComposing: true }), OPENED)).toBe('ignore');
  });
  it('Enter, Esc, n, space and any other key answer No', () => {
    for (const k of ['Enter', 'Escape', 'n', 'N', ' ', 'x', 'q', 'ArrowDown', 'F5']) expect(judgeKey(key(k), OPENED)).toBe('no');
  });
  it('modifier keys alone and Tab leave the panel open', () => {
    for (const k of ['Shift', 'Control', 'Alt', 'Meta', 'Tab']) expect(judgeKey(key(k), OPENED)).toBe('ignore');
  });
  it('a click on Yes flashes; a click on No answers No', () => {
    expect(judgeClick('yes')).toBe('press-y');
    expect(judgeClick('no')).toBe('no');
  });
});

describe('the arm time is pinned (M2b)', () => {
  it('ARM_MS is 300', () => {
    expect(ARM_MS).toBe(300);
  });
  it('299 ms after opening is early, 300 ms is yes', () => {
    expect(judgeKey(key('y', { timeStamp: OPENED + 299 }), OPENED)).toBe('early');
    expect(judgeKey(key('y', { timeStamp: OPENED + 300 }), OPENED)).toBe('yes');
  });
});

describe('judgeTyping: the typed check takes the asked text in either case', () => {
  const type = (text: string, expect: string) => {
    let buffer = '';
    for (const ch of text) {
      const step = judgeTyping(key(ch), buffer, expect);
      if (step.kind !== 'typing') throw new Error(`key ${ch}: ${step.kind}`);
      buffer = step.buffer;
    }
    return judgeTyping(key('Enter'), buffer, expect);
  };
  it('a value with lower-case letters passes when it is typed (a setting whose value is yes)', () => {
    expect(type('yes', 'yes').kind).toBe('done');
    expect(type('YES', 'yes').kind).toBe('done');
    expect(type('both', 'both').kind).toBe('done');
  });
  it('an upper-case word passes typed in either case', () => {
    expect(type('reset', 'RESET').kind).toBe('done');
    expect(type('RESET', 'RESET').kind).toBe('done');
  });
  it('a different text does not pass', () => {
    expect(type('yess', 'yes').kind).toBe('mismatch');
    expect(type('ye', 'yes').kind).toBe('mismatch');
    expect(type('', 'yes').kind).toBe('mismatch');
  });
});
