import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from '../msg/MsgList';
import { forgetCallPrompt } from './Identity';
import { t } from '../../sheet';


afterEach(() => {
  cleanup();
  forgetRemembered();
  forgetCallPrompt();
});
describe('KEYS: which key is in use (E5)', () => {

  it('says "in use"', async () => {
    expect(t('keys-now', { keys: 'X' })).toMatch(/^In use now/);
    expect(t('keys-tape', { held: 'X' })).toMatch(/in use or not/);
    expect(t('keys-rally', { station: 'S', fingerprint: 'F', keys: 1, cards: 2 })).toContain('keys in use 1');

  });
});
describe('SETTINGS (E11, E12)', () => {

  it('the screen help no longer points below, and DETAILS says it holds the table', () => {
    expect(t('screen-SETTINGS.help')).not.toMatch(/Below/);
    expect(t('screen-SETTINGS.help')).toContain('/ finds');
    expect(t('screen-DETAILS.help')).toContain('what this box runs with');

  });
});