import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from './MsgList';
import { groupLines, messageLines } from './rows';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('rows helpers', () => {
  it('message lines undo the core\'s \\r\\r\\n and drop trailing blank lines', () => {
    expect(messageLines('A\r\r\nB\r\r\n\n\n\n')).toEqual(['A', 'B']);
  });
  it('copy groups takes lines of three or more groups of four, else the text', () => {
    expect(groupLines('VZCZC\nABCD 1234 WXYZ\nHI')).toEqual({ lines: ['ABCD 1234 WXYZ'], groups: true });
    expect(groupLines('ONE\n\nTWO')).toEqual({ lines: ['ONE', 'TWO'], groups: false });
  });
});