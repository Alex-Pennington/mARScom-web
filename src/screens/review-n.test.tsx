import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { frameReducer, initialFrame } from '../state/frame';
import { forgetRemembered } from './msg/MsgList';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('N6: the fingerprint stays on screen after first start, and can be reached again', () => {

  it('when setup ends with a first start done, the frame lands on STATION, not MAIN', () => {
    let s = frameReducer({ ...initialFrame, setup: true, screen: 'first-run' }, { type: 'firstStart', done: { call: 'AAM497', fingerprint: 'AB12', next: 'Send your card.' } });
    s = frameReducer(s, { type: 'setup', on: false });
    expect(s.screen).toBe('STATION');
    expect(frameReducer({ ...initialFrame, setup: true, screen: 'first-run' }, { type: 'setup', on: false }).screen).toBe('MAIN');
  });
});