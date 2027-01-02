import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { isKeyName, OTHER_NAMES } from './frame/key-list';
import { frameKey, keyName, pressOf } from './keys';
import { keysOf, setLang, sheet, SHEETS } from './sheet';


afterEach(() => { cleanup(); setLang(null); });
beforeAll(() => { Element.prototype.scrollIntoView ??= () => undefined; });
describe('the names themselves', () => {
  it('a name is a key table\'s entry with a key, or one of OTHER_NAMES', () => {
    expect(isKeyName('msg-inbox.read')).toBe(true);
    expect(isKeyName('screens.MSG-INBOX')).toBe(true);
    for (const n of OTHER_NAMES) {
      const [table, action] = n.split('.');
      expect(isKeyName(n)).toBe(true);
      expect(SHEETS.new.keys[table]?.[action]).toBeUndefined(); // one name, one place
    }
    for (const n of ['guide.related-1', 'guide.ask-choice-9', 'form-edit.next-form-3']) expect(isKeyName(n)).toBe(true);
    for (const n of ['guide.related', 'guide.related-0', 'form-edit.next-form', 'msg-inbox', 'msg-inbox.nothing', 'toString.length', 'msg-inbox.toString', 'screens.toString', '']) expect(isKeyName(n)).toBe(false);
  });
  it('a language changes no name and no key', () => {
    const keys = (l: string) => { setLang(l); return Object.entries(sheet().keys).flatMap(([t, a]) => Object.keys(a).map((n) => `${t}.${n} ${keysOf(t)[n].key}`)); };
    expect(keys('ste')).toEqual(keys('en'));
  });
  it('pressOf is the press that keyName names, for each key of the key tables (HELP words its own)', () => {
    for (const k of ['Ctrl++', 'Ctrl+-', '+', '-', ' ', 'Alt+t', 'Ctrl+V', ...Object.entries(SHEETS.new.keys).filter(([t]) => t !== 'radio-HELP-frame').flatMap(([, t]) => Object.values(t).map((e) => e.key ?? ''))].filter(Boolean)) expect(keyName(pressOf(k))).toBe(k);
    expect(frameKey(pressOf('Shift+F1'), { screen: 'MAIN', layer: 'operate', inField: false, actionKeys: [] })).toEqual({ kind: 'keys' });
  });
});