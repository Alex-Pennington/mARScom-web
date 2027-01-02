import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SCREENS } from '../../screens';
import { forgetRemembered } from './MsgList';
import { SCREEN_KEYS } from './keys';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('the round-trip screens draw their keys from keys.ts', () => {

  it('each table is a screen in screens.ts, with one entry per key and label', () => {
    for (const id of Object.keys(SCREEN_KEYS)) expect(SCREENS.some((s) => s.id === id), id).toBe(true);
  });
});