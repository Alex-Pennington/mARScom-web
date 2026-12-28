// The first send journey's body match (first-send-body.ts), with no station: each form, and near misses.
import { expect, test } from '@playwright/test';
import { isFirstSend } from './first-send-body';

/** A message as the core makes it, with `text` as its text part; its calls made up. */
const message = (...text: string[]) =>
  ['VZCZC     UU', 'RR QQ9BBB', 'DE QQ9AAA #0004 3261200', 'ZNR UUUUU', 'R 221200Z NOV 2026', 'FM QQ9AAA', 'TO QQ9BBB', 'BT',
    ...text, 'BT', '[DIGEST:62BAC978B530B8826ED6F218A8C31AE8]', '', 'NNNN'].join('\r\r\n');

test('first send body: the GENADMIN form and the free text form', () => {
  expect(isFirstSend(message('UNCLAS', 'MSGID/GENADMIN/QQ9AAA/4//', 'SUBJ/s//', 'GENTEXT/REMARKS/5//'))).toBe(true);
  expect(isFirstSend(message('UNCLAS', 'S', '5'))).toBe(true);
});

test('first send body: near misses are not the message', () => {
  for (const text of [
    ['UNCLAS', '5', 'S'],
    ['UNCLAS', 'S'],
    ['UNCLAS', '5'],
    ['UNCLAS', 'S 5'],
    ['UNCLAS', 'S', '', '5'],
    ['UNCLAS', 'S', '55'],
    ['UNCLAS', 'SS', '5'],
    ['UNCLAS', 's', '5'],
    ['UNCLAS', 'ROUTINE', 'S', '5'],
    ['UNCLAS', 'S', '5', 'ROUTINE'],
    // A line of one form with a line of the other is neither.
    ['UNCLAS', 'SUBJ/s//', '5'],
    ['UNCLAS', 'S', 'GENTEXT/REMARKS/5//'],
  ]) expect(isFirstSend(message(...text)), text.join('|')).toBe(false);
  // The two lines outside the text part do not count.
  expect(isFirstSend('S\r\r\n5\r\r\n' + message('UNCLAS', 'ROUTINE'))).toBe(false);
  expect(isFirstSend(message('UNCLAS', 'ROUTINE') + '\r\r\nS\r\r\n5')).toBe(false);
  expect(isFirstSend('')).toBe(false);
});
