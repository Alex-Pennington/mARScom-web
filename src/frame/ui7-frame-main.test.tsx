import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Action } from '../state/context';
import { forgetRemembered } from '../screens/msg/MsgList';
import { screenDef } from '../screens';
import { plainName, railShownOn } from './parts';
import { withBarEnd } from './bar-end';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('Frame A: the rail on MAIN only', () => {

  it('the sheet names MAIN as the one screen with a rail', () => {
    expect(railShownOn('MAIN')).toBe(true);
    expect(railShownOn('MSG-INBOX')).toBe(false);
  });

  it('withBarEnd adds the entry once, off MAIN and off first start, and never over a screen\'s own key', () => {
    const own: Action = { keyId: 'main.guide', key: 'a', label: 'A', help: 'a', run: () => undefined };
    const go = () => undefined;
    expect(withBarEnd([own], 'MAIN', false, go)).toEqual([own]);
    expect(withBarEnd([own], 'MSG-INBOX', true, go)).toEqual([own]);
    expect(withBarEnd([own], 'MSG-INBOX', false, go).map((a) => a.key)).toEqual(['a', 'q']);
    expect(withBarEnd([own, { ...own, key: 'q' }], 'MSG-INBOX', false, go).map((a) => a.key)).toEqual(['a', 'q']);
  });
});
describe('Title bar A: the code first and dim, then the plain name bright and bold', () => {


  it('the plain name is the label without its code in parentheses, as MAIN\'s bar writes it', () => {
    for (const id of ['MAIN', 'MSG-INBOX', 'MSG-OUTBOX', 'SETTINGS']) {
      expect(plainName(screenDef(id).label)).toBe(screenDef(id).label.replace(/\s*\(.*\)$/, ''));
      expect(plainName(screenDef(id).label)).not.toMatch(/\(/);
    }
  });
});