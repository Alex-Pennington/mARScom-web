// The stub core refuses what the real core refuses: each address of address-cases.json. The same list is asked of a
// real core in e2e-real/addresses.spec.ts.
import { describe, expect, it } from 'vitest';
import { answer, BOOK, CASES, checkRequest } from './address-cases';
import { StubCore } from './stub';

describe("the stub core's addresses are the real core's", () => {
  const core = new StubCore();
  for (const entry of BOOK) expect(core.handle({ cmd: 'book_put', ...entry }).ok).toBe(true);
  for (const c of CASES) {
    it(`${c.template ?? 'GENADMIN_SIMPLE'} to "${c.to}"${c.line ? `, TO line "${c.line}"` : ''}: ${c.ready ? 'goes' : 'refused'}`, () => {
      expect(answer(core.handle(checkRequest(c)))).toEqual(c.ready ? { ready: true, target: c.target } : { ready: false });
    });
  }
});
