import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../sheet';
import { sendTitle } from './text';

// The heading of the question before the y (web#67: it read `send "" to NEXT`).
describe('the heading of a send', () => {
  afterEach(() => setLang(null));

  for (const lang of ['en', 'ste']) {
    it(`${lang}: a message with no subject is titled in words, never with empty quotes`, () => {
      setLang(lang);
      expect(sendTitle('', 'NEXT')).toBe('send a message with no subject to NEXT');
      expect(sendTitle('', 'NEXT', 'AAM492-3')).toBe('Reply to AAM492-3: send a message with no subject to NEXT');
      expect(sendTitle('NET', 'NEXT')).toContain('"NET"');
    });
  }
});
