import { describe, expect, it } from 'vitest';
import { madePage, textPageId } from './acts';


describe('the page text', () => {
  it('names its page on the PAGE line; FORM- and TYPE- pages are made, not written', () => {
    expect(textPageId('; a note\nPAGE msg-inbox\nTITLE x\n')).toBe('MSG-INBOX');
    expect(textPageId('TITLE x\n')).toBe('');
    expect(madePage('FORM-SETUP')).toBe(true);
    expect(madePage('type-free_form')).toBe(true);
    expect(madePage('MSG-INBOX')).toBe(false);
  });
});