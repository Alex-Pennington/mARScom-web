// The names of the page's key list (#60): every screen, in each layer, first start and the panels that open from
// a key, gives each of its keys a name that a key table (or OTHER_NAMES) holds, the same in each language.
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { App } from './App';
import { StubCore, StubTransport } from './core/stub';
import { isKeyName, OTHER_NAMES } from './frame/key-list';
import { frameKey, keyName, pressOf } from './keys';
import { SCREENS, type Layer } from './screens';
import { keysOf, setLang, sheet, SHEETS } from './sheet';
import type { FrameState } from './state/frame';

afterEach(() => { cleanup(); setLang(null); });
beforeAll(() => { Element.prototype.scrollIntoView ??= () => undefined; });

const settle = () => act(async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 10)); });
const names = () => Array.from(screen.getByTestId('key-list').querySelectorAll('[data-key]')).map((e) => [e.getAttribute('data-key'), e.getAttribute('data-key-id'), e.getAttribute('data-key-ready')].join(' '));

async function show(lang: string, initial: Partial<FrameState>, fresh = false): Promise<string[]> {
  setLang(lang);
  const core = new StubCore();
  core.settings.op.op['screen-profile'] = `new:${lang}`;
  core.setupNeeded = fresh;
  render(<App transport={new StubTransport(core, 0)} initial={initial} />);
  await settle();
  const out = names();
  // What the bar draws is in the list: a key drawn and not named would be a gap.
  const listed = new Set(out.map((x) => x.replace(/ [^ ]+ (true|false)$/, '')));
  for (const b of Array.from(document.querySelectorAll('[data-testid^="action-"]:not([data-testid="action-bar"])'))) expect(listed).toContain(b.getAttribute('data-testid')!.slice('action-'.length));
  cleanup();
  return out;
}

describe('each key of each screen has its name, the same in en and ste', () => {
  for (const layer of ['operate', 'station'] as Layer[]) {
    it(`${layer} layer`, async () => {
      for (const s of SCREENS) {
        const en = await show('en', { screen: s.id, layer });
        expect(en.length, s.id).toBeGreaterThan(20);
        for (const row of en) expect(isKeyName(row.split(' ').at(-2)!), `${s.id}: ${row}`).toBe(true);
        expect(await show('ste', { screen: s.id, layer }), s.id).toEqual(en);
      }
    }, 300_000);
  }
  it('first start', async () => {
    const en = await show('en', {}, true);
    expect(en).toContain('Ctrl+Enter setup.set true');
    expect(await show('ste', {}, true)).toEqual(en);
  }, 60_000);
  it('the screens whose keys were built without a key table entry', async () => {
    expect(await show('en', { screen: 'MAIN' })).toEqual(expect.arrayContaining(['m screens.MSG-INBOX true', '? main.guide true', 'b screens.BBS-SETUP false']));
    expect(await show('en', { screen: 'MSG-REPORTS', layer: 'station' })).toEqual(expect.arrayContaining(['1 msg-reports.station_log true', '2 msg-reports.comtrafstat true', '3 msg-reports.comtrafsum true']));
    expect(await show('en', { screen: 'guide', guideFor: 'MAIN' })).toEqual(expect.arrayContaining([expect.stringMatching(/^1 guide\.(related|ask-choice) true$/)]));
  }, 60_000);
});

describe('the names themselves', () => {
  it('a name is a key table\'s entry with a key, or one of OTHER_NAMES', () => {
    expect(isKeyName('msg-inbox.read')).toBe(true);
    expect(isKeyName('screens.MSG-INBOX')).toBe(true);
    for (const n of OTHER_NAMES) {
      const [table, action] = n.split('.');
      expect(isKeyName(n)).toBe(true);
      expect(SHEETS.new.keys[table]?.[action]).toBeUndefined(); // one name, one place
    }
    for (const n of ['msg-inbox', 'msg-inbox.nothing', 'toString.length', 'msg-inbox.toString', 'screens.toString', '']) expect(isKeyName(n)).toBe(false);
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
