import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from '../msg/MsgList';
import { clampPercent } from './audio';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('RADIO: sound cards and levels', () => {


  it('a level stays between 0 and 100', () => {
    expect([clampPercent(-3), clampPercent(104), clampPercent(49.6)]).toEqual([0, 100, 50]);
  });
});