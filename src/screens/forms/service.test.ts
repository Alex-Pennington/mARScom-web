import { describe, expect, it } from 'vitest';
import { boxService, withService } from './gates';

// A form with a Service box of its own (PARTS_REPEAT): the question and form_submit use one value.
describe('the service of a traffic form', () => {
  const req = (more: Record<string, string>) => ({ form: 'PARTS_REPEAT', id: 'AAM492-7', ...more });

  it('an empty box counts as absent: the settled service goes', () => {
    expect(withService(req({ service: '' }), {}, 'mars')).toEqual({ service: 'mars', sent: req({ service: 'mars' }) });
    expect(withService(req({ service: '  ' }), {}, undefined)).toEqual({ service: undefined, sent: req({}) });
  });
  it('a filled box is the service named and sent, whatever the screen settled', () => {
    expect(withService(req({ service: 'mars' }), {}, 'amateur')).toEqual({ service: 'mars', sent: req({ service: 'mars' }) });
  });
  it("the form's fixed value goes first, as the core reads it", () => {
    expect(boxService({ service: 'amateur' }, { service: 'MARS' })).toBe('mars');
    expect(boxService({ service: '' }, {})).toBe('');
  });
});
