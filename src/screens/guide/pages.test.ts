// The stub's guide pages are the core's own, copied to src/core/core-guide by
// scripts/core-guide.mjs (Alex, 2026-12-06: "Delete, stub reads core"). gale-web holds no guide
// page of its own: a screen the core has no page for gets found: false and the MAIN page, as the
// core's guide_help does.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { StubCore } from '../../core/stub';
import { describe, expect, it } from 'vitest';
import { CORE_PAGES, parsePage, StubGuide } from '../../core/stub-guide';
import groups from '../../guide-features.json';
import { fillKeys, SHEETS } from '../../sheet';

const ctx = { training: false, callSet: true, sentOwn: false };
const core = Object.keys(CORE_PAGES).map((p) => p.replace(/^.*\//, '').replace(/\.page$/, '')).sort();

describe('the core\'s own guide pages (src/core/core-guide, a copy of the core\'s guide/)', () => {
  it('the copy holds the core\'s pages, and the check script takes it', () => {
    for (const id of ['MAIN', 'START', 'MSG-INBOX', 'MSG-COMPOSE', 'RADIO', 'CAPTURES', 'GW-BOOK', 'GW-CHANNELS', 'GW-SCHEDULE', 'GW-STATION']) expect(core, id).toContain(id);
    execFileSync(process.execPath, ['scripts/core-guide.mjs', 'check'], { cwd: process.cwd(), stdio: 'pipe', env: { ...process.env, GALE_CORE_DIR: '' } });
  });
  it('each parses with the stub\'s parser, under its own file name', () => {
    for (const [path, text] of Object.entries(CORE_PAGES)) {
      const p = parsePage(text);
      expect('error' in p ? p.error : '', path).toBe('');
      if (!('error' in p)) expect(p.id, path).toBe(path.replace(/^.*\//, '').replace(/\.page$/, ''));
    }
  });
  it('the stub serves each one as built in, word for word, and no other page', () => {
    const g = new StubGuide();
    for (const id of core) {
      const r = g.handle({ cmd: 'guide_page_get', id }, ctx);
      expect(r.origin, id).toBe('built in');
      expect(r.text, id).toBe(CORE_PAGES[`./core-guide/${id}.page`]);
    }
    const listed = (g.handle({ cmd: 'guide_list' }, ctx).pages as { id: string }[]).map((p) => p.id).filter((id) => !/^(FORM|TYPE)-/.test(id));
    expect(listed).toEqual(core);
  });
  it('new:ste serves the STE screen text and lists every translated page', () => {
    const station = new StubCore();
    station.settings.op.op['screen-profile'] = 'new:ste';
    const source = readFileSync('src/core/core-guide/ste/MAIN.page', 'utf8');
    const body = source.split('BEGIN_TEXT\n')[1].split('\nEND')[0];
    expect(station.handle({ cmd: 'guide_help', screen: 'MAIN' })).toMatchObject({
      language: 'ste', fallback: false, stale: false, page: { text: body },
    });
    const list = station.handle({ cmd: 'guide_list' }).pages as { id: string; language: string }[];
    expect(list.filter(p => p.language === 'ste').map(p => p.id)).toEqual(core);
    expect(station.handle({ cmd: 'guide_start' })).toMatchObject({ language: 'ste' });
    expect(station.handle({ cmd: 'guide_get', id: 'MAIN', language: 'en' })).toMatchObject({ language: 'en', fallback: false, stale: false });
    expect(station.handle({ cmd: 'guide_get', id: 'MAIN', language: 'fr' })).toMatchObject({ ok: false });
  });

  it('marks missing translations and stale translations on edited English pages', () => {
    const row = { ...ctx, screenProfile: 'new:ste' };
    const request = { cmd: 'guide_help', screen: 'MAIN' };
    const english = new StubGuide().handle(request, ctx).page;
    expect(new StubGuide({}).handle(request, row)).toMatchObject({
      language: 'en', fallback: true, stale: false, page: english,
    });
    const guide = new StubGuide();
    const text = CORE_PAGES['./core-guide/MAIN.page'].replace(/^TITLE .+$/m, 'TITLE Changed');
    expect(guide.handle({ cmd: 'guide_page_put', text }, row).result).toBe('replaced');
    expect(guide.handle(request, row)).toMatchObject({
      language: 'en', fallback: true, stale: true, page: { title: 'Changed' },
    });
  });

  it('resolves the stage 8 pages and their related links', () => {
    const g = new StubGuide();
    for (const screen of ['CHAT', 'CISA-FOG', 'CONFIRM', 'DUTY', 'FIRST-RUN', 'FKEYS', 'FORM-EDIT', 'FORMS',
      'GUIDE', 'HELP', 'MONTHLY', 'MSG-LIST', 'NET', 'NO-DATA', 'RX-LOG']) {
      const id = screen === 'FORM-EDIT' ? 'GW-FORM-EDIT' : screen;
      const r = g.handle({ cmd: 'guide_help', screen }, ctx);
      expect(r.found, screen).toBe(true);
      const page = r.page as { id: string; see: string[] };
      expect(page.id, screen).toBe(id);
      for (const link of page.see) expect(g.handle({ cmd: 'guide_get', id: link }, ctx).found, link).toBe(true);
    }
  });
  it('SETTINGS, DETAILS and KEYS have a page of their own (UI review Phase 7)', () => {
    const g = new StubGuide();
    for (const screen of ['SETTINGS', 'DETAILS', 'KEYS']) {
      const r = g.handle({ cmd: 'guide_help', screen }, ctx);
      expect(r.found, screen).toBe(true);
      expect((r.page as { id: string }).id, screen).toBe(screen);
    }
  });
  it('a screen the core has no page for: found false, and the core\'s MAIN page', () => {
    const g = new StubGuide();
    for (const screen of ['UNKNOWN-SCREEN']) {
      const r = g.handle({ cmd: 'guide_help', screen }, ctx);
      expect(r.found, screen).toBe(false);
      expect(r.asked, screen).toBe(screen);
      expect((r.page as { id: string }).id, screen).toBe('MAIN');
    }
  });
});

// A card types a key by its name. The cards are generated in mARScom-tutorials from {key:table.action}
// and {press:Name}; no screen fills either, so none may reach a card, and each typed name must still be
// a key of the card's screens.
const STE_CARDS: Record<string, string> = import.meta.glob('../../core/core-guide/ste/*.page', { query: '?raw', import: 'default', eager: true });
const cards = [...Object.entries(CORE_PAGES), ...Object.entries(STE_CARDS)].map(([path, text]) => ({ name: path.replace(/^.*core-guide\//, ''), text }));

// The shapes of a typed key in card words (mARScom-tutorials tools/cardlib.py TYPED).
const TYPED = [
  /\b(?:Ctrl|Control|Alt|Shift)(?:\+[A-Za-z0-9=-]+)+/g,
  /\bF(?:1[0-2]|[1-9])\b/g,
  /\b(?:Esc|Escape|Tab|Backspace|Del|Page Up|Page Down|Up|Down|Left|Right|Home|End|Space|Arrow\w+|Page(?:Up|Down))\b(?!\+)/g,
  /\bEnter\b(?!\s+(?:the|your|a|an|each|its|only)\b)/g,
  /(?:(?<=[Pp]ress )|(?<=[Pp]ush ))(?!a$)\S(?![\w'])/g,
  /(?<=[Tt]he )\S(?= key\b)/g,
  /(?<![\w'\-.=+{])(?<!\d )(?<!Annex )(?<!= )[b-hj-zB-HJ-Z](?![\w'\-=+})])(?!\.\w)/g,
  /(?<!\S)[?/](?=[\s,.;:]|$)/g,
  /\ba(?= (?:retries|sends|to send)\b)|^\d(?= (?:opens|gives)\b)|^A(?= plays\b)/g,
];
const typedKeys = (line: string): string[] => TYPED.flatMap((rx) => [...line.matchAll(rx)].map((m) => m[0]));
const keycap = (name: string) => name.replace(/^Arrow(?=.)/, '').replace(/^Page(?=Up$|Down$)/, 'Page ').replace(/^Escape$/, 'Esc');

// Keys that no key table binds: a field, a list or the confirm panel takes them.
const UNSHEETED: Record<string, string[]> = {
  CONFIRM: ['Enter'], 'FIRST-RUN': ['Enter', 'Esc'], FORMS: ['Down', 'Up'], GUIDE: ['1'], 'GUIDE-ASK': ['1', '9'],
  MAIN: ['Down'], 'MSG-LIST': ['Down'], NET: ['Down', 'Up', 'j'], SETTINGS: ['Enter', 'Esc'],
};

function keysOfCard(id: string): Set<string> {
  const page = (i: string) => {
    const p = parsePage(CORE_PAGES[`./core-guide/${i}.page`] ?? '');
    return 'error' in p ? null : p;
  };
  const own = page(id)!;
  const ids = new Set([id, ...own.screens, ...own.see, ...own.see.flatMap((s) => page(s)?.screens ?? [])]);
  const keys = SHEETS.new.keys;
  // The rail's letters (screens) are almost the whole alphabet, so they count only for the card that names one.
  const tables = new Set(['fkeys', 'confirm', 'bar-end', ...(id === 'TUNER' ? ['screens'] : []), ...groups.filter((g) => g.pages.some((p) => ids.has(p))).map((g) => g.table)]);
  const named = [...tables].flatMap((t) => Object.values(keys[t] ?? {}).flatMap((e) => (e.key ? [keycap(e.show ?? e.key)] : [])));
  // ? is the frame's own guide key on each screen (src/keys.ts frameKey).
  return new Set([...named, '?', ...(UNSHEETED[id] ?? [])]);
}

describe('keys in the cards', () => {
  it('the sheet names the guide topic keys as the keyboard does, and refuses a key that is not there', () => {
    expect(fillKeys('{key:guide.topic-prev} {key:guide.topic-next}', SHEETS.new.keys)).toBe('Left Right');
    expect(() => fillKeys('{key:guide.no-such-key}', SHEETS.new.keys)).toThrow('names no key');
  });
  it('no card shows a raw {key: or {press: token', () => {
    expect(cards.length).toBe(Object.keys(CORE_PAGES).length * 2);
    expect(cards.filter((c) => /\{\s*(?:key|press)\b/.test(c.text)).map((c) => c.name)).toEqual([]);
  });
  it('each key name typed in a card is a key that its screens have', () => {
    const bad: string[] = [];
    let found = 0;
    for (const { name, text } of cards) {
      const id = name.replace(/^ste\//, '').replace(/\.page$/, '');
      const have = keysOfCard(id);
      const body = text.split('BEGIN_TEXT\n')[1] ?? '';
      for (const line of body.split('\n')) {
        for (const key of typedKeys(line)) {
          found++;
          if (!have.has(key)) bad.push(`${name}: ${key} in "${line}"`);
        }
      }
    }
    expect(found).toBeGreaterThan(300);
    expect(bad).toEqual([]);
  });
});
