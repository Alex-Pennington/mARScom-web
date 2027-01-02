import { afterEach, describe, expect, it } from 'vitest';
import { stamped } from './api';
import { expectedStore, resetExpected, withExpected } from './expect';


afterEach(() => resetExpected());
describe('expect_store and store_mode (80f5721 docs/api.md, top)', () => {

  it('a change is stamped only inside sentFor; reads never are', async () => {
    expect(stamped({ cmd: 'mark', id: 'x' })).toEqual({ cmd: 'mark', id: 'x' });
    await withExpected(true, async () => {
      expect(expectedStore()).toBe('training');
      expect(stamped({ cmd: 'mark', id: 'x' })).toEqual({ cmd: 'mark', id: 'x', expect_store: 'training' });
      expect(stamped({ cmd: 'scanner_hold', window: 1 })).toMatchObject({ expect_store: 'training' });
      expect(stamped({ cmd: 'get', id: 'x', read: 'Y' })).toMatchObject({ expect_store: 'training' });
      expect(stamped({ cmd: 'get', id: 'x' })).toEqual({ cmd: 'get', id: 'x' });
      expect(stamped({ cmd: 'status' })).toEqual({ cmd: 'status' });
      expect(stamped({ cmd: 'training', on: 'N' })).toEqual({ cmd: 'training', on: 'N' });
    });
    expect(expectedStore()).toBeNull();
  });
});