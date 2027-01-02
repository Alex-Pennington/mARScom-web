import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { checkSource } from '../core/calls.guard';
import { countsText } from '../frame/parts';
import { outStateText } from './msg/rows';
import { t } from '../sheet';


afterEach(() => {
  cleanup();
});
describe('gale-key: write, then prepare by msg_id, then one y that keys', () => {

  it('the guard: a screen never makes a key call, only confirm/controller.ts', () => {
    const src = (call: string) => `import type { Api } from '../core/api';\nexport function f(api: Api) { void api.${call}; }\n`;
    for (const c of ["key_prepare({ msg_id: 'X' })", "key_confirm({ prepare_id: 'X', confirm: 'Y' })", "key_cancel('X')"]) {
      expect(checkSource('src/screens/planted.tsx', src(c)).map((v) => v.what), c).toEqual([expect.stringMatching(/changes something/)]);
    }
  });
});
describe('appliance-core 18d33ed: written, nets, book CSV', () => {

  it('written reads "waiting for the key", never sent; status counts it', () => {
    expect(outStateText({ id: 'X', core_state: 'written' })).toBe(t('out-state', { word: t('out-state-written'), state: 'WRITTEN' }));
    const baseCounts = [
      t('strip.counts-in', { n: 1 }), t('strip.counts-acked', { n: 0 }), t('strip.counts-no-ack', { n: 0 }),
    ];
    expect(countsText({ received: 1, acked: 0, unacked: 0, written: 2 })).toBe([...baseCounts, t('strip.counts-written', { n: 2 })].join(t('strip.counts-sep')));
    expect(countsText({ received: 1 })).toBe(baseCounts.join(t('strip.counts-sep')));
  });
});