// web#67: the EMCON release question names a standing mode's service by its table's name, never by the
// core's id. Pure functions: no core.
import { describe, expect, it } from 'vitest';
import { emconQuestion } from './emcon';
import { servicesOf } from './services';

describe('the EMCON release question', () => {
  it("names a grant's service by the table's name", () => {
    servicesOf({ ok: true, services: [{ service: 'amateur', display_name: 'ARS' }] });
    const q = emconQuestion({
      ok: true, emcon: true, prepare_id: '1',
      confirm: { waiting: 0, queued: 0, written: 0, answers: 0, timed: 0, automatic: [{ mode: 'routing', source: 'grant', service: 'amateur' }] },
    });
    const line = q!.lines.join(' ');
    expect(line).toContain('(ARS)');
    expect(line).not.toContain('amateur');
  });
});
