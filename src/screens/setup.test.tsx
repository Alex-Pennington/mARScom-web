import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { actionRefusal } from '../frame/guards';


afterEach(cleanup);
describe('setupNote and the guard', () => {

  it('in first start only the SETUP screen\'s keys act', () => {
    const c = { questionOpen: false, layer: 'operate' as const, link: 'up' as const, setup: true };
    expect(actionRefusal({ ...c, screen: 'first-run' }, true)).toBeNull();
    expect(actionRefusal({ ...c, screen: 'first-run', link: 'down' }, true)).toMatch(/core is down/);
    expect(actionRefusal({ ...c, screen: 'MAIN' }, false)).toMatch(/first start/);
  });
});