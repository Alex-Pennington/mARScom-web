import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guideLines } from '../src/guide-page.mjs';
import groups from '../src/guide-features.json' with { type: 'json' };

// Also runnable in a checkout without frontend dependencies.
const { test } = process.env.VITEST ? await import('vitest') : await import('node:test');
const root = process.env.VITEST ? process.cwd() : fileURLToPath(new URL('../', import.meta.url));
function files(dir) {
  const path = join(root, dir);
  return readdirSync(path, { withFileTypes: true }).filter(f => f.isFile()).map(f => f.name).sort()
    .map(name => readFileSync(join(path, name), 'utf8'));
}
function load(dir, section) {
  return Object.assign({}, ...files(dir).map(source => JSON.parse(source)[section]));
}

const additions = {
  guide: { related: '1-9', 'ask-send': 'Enter', 'ask-leave': 'Escape', 'ask-choice': '1-9', step: 'Enter', training: 't' },
  compose: { 'next-field': 'Tab' },
  'msg-monthly': { 'read-field': 'Enter' },
};

// The digests pin the words of the working screens. Since 84f54fba they also hold the dummy-load clear
// action (#7) and the texts that now take their key from the sheet (#12). Removing the classic profile took out the
// entries only its switches drew. They also hold the channel table's ports: shown, never set here. Chat no
// longer refuses a line for its contents, so the text of that refusal left the language sheets.
// NET's j is drawn on the bar as j/k, so that k is shown too.
// The TX indicator added its words (tx.on, tx.off, tx.unread and their help); no other entry changed.
// The published key added its words (the tags with `published` in their names); no other entry changed.
// EMCON off names what waits: the act.emcon.off words, practice-emcon.question-off and the words with `restart`.
// A refused key check gives the core's reason and no update: confirm.no-key-calls-answered (#49).
// The content check of a live burst added its words (the entries with `check`, `rxlog-quality` and
// `heard` in their names) and reworded the check's sentences; no key entry changed.
// The first start's call help says the rule of a new call (mARScom-apps#57); no other entry changed.
// The GUIDE topic keys show as Left and Right, the names on the keyboard; no words changed.
// A book entry whose call messages do not take says why (`book-not-messages`, `act.book.service-no-messages`).
// A y in work, a y with no answer, EMCON during a y and an EMCON ON not confirmed added their words (mARScom-web#70);
// no other entry changed.
// The help of a failed message no longer says that it did not go; no other entry changed.
// The practice count, own addresses with no file, the send title with no subject, a log line's whole check and the
// count of a part check changed their words; no key entry changed.
// Key helps and screen helps name keys by their {key:table.action} token (web#36); the shown words did not change.
// The help of an unacked message names the real key of "Send again", and why a setting is locked says "this
// screen", not "the kiosk". The controller's keying line and a y that keyed nothing say that a station has no
// transmitter (web#67). The `box` key table holds the keys that a box, a field or the frame takes (web#36).
// RESENDS names where a resend goes and why it refuses: five added entries; no key entry changed.
// A request message that cannot be read has its own refusal: one added entry; no key entry changed.
// RESENDS lists the requests whose signature can't be checked: added entries only; no key entry changed.
// A request asked for again is a plain WAIT row: the entries for a flagged request left the language sheets.
// Unchecked requests: the drop and the refusal say that the name is not proven, a count of the ones not
// shown, and a bad signature no longer advises a new card; no key entry changed.
// The bundle forms name and choose the service of the bundle: seven added entries; one RESENDS entry moved into order.
// A form reply that leaves something open or refused no longer says done: its words are added, one old entry is gone.
// A core that does not answer added its words
// (web#78); no key entry changed.
// Our own message has its own words for its text, not "as received" (web#79).
// A form result names the OUTBOX and claims no y and no time. Twelve STE entries say what the English says;
// no key label changed.
// Help texts outside key and screen helps name their keys by token too (web#36). MSG-VIEW's tab keys show as
// Left and Right, as MSG-ACTIVITY's do.
// The help and hint texts name their keys by token too (web#36); the shown words did not change.
// The day box help names its month keys, and the tick box help names no key (web#36).
// The day box help says Up and Down again; a request that differs from the Station book and a bundle form with
// no service have their own words.
// The box table holds Up and Down for the day box, and its help names them by token (web#36).
test('only the eight off-bar references differ from the pinned working sheets', () => {
  for (const [dir, digest] of Object.entries({
    'sheets/new': '9a313bdd104238658b2959735d7238d7f31566462b1fedbdc81ce594af064f0c',
    'lang/en/new': '75d2c144e7a8050a837bc9bffd5c48acb5dd1ea05c59cab59ea3eff88e4226d5',
    'lang/ste/new': '4f80c0ad6355b779536607f1378780ef50054e4e49aa688380689d315dc938e5',
  })) {
    const hash = createHash('sha256');
    for (const source of files(dir)) {
      const data = JSON.parse(source);
      for (const [table, actions] of Object.entries(additions)) {
        if (!data.keys?.[table]) continue;
        for (const [name, key] of Object.entries(actions)) {
          const entry = data.keys[table][name];
          assert.ok(entry.label && entry.help);
          if (dir === 'sheets/new') {
            assert.equal(entry.bar, false);
            assert.equal(entry.key, key);
          }
          delete data.keys[table][name];
        }
      }
      hash.update(JSON.stringify(data, null, 2) + '\n');
    }
    assert.equal(hash.digest('hex'), digest, dir);
  }
});

// Read the language files independently of the app's row selector.
function expectedSheet(lang) {
  const keys = load('sheets/new', 'keys');
  const text = load('lang/' + lang + '/new', 'text');
  const words = load('lang/' + lang + '/new', 'keys');
  for (const [table, entries] of Object.entries(words)) {
    for (const [name, entry] of Object.entries(entries)) Object.assign(keys[table][name], entry);
  }
  // {key:table.action}, filled as sheet.ts fillKeys() fills it.
  const fill = s => s.replace(/\{key:([\w-]+)\.([\w-]+)\}/g, (_, table, name) => keys[table][name].show ?? keys[table][name].key);
  for (const entries of Object.values(keys)) {
    for (const entry of Object.values(entries)) if (entry.help) entry.help = fill(entry.help);
  }
  return { keys, text: Object.fromEntries(Object.entries(text).map(([tag, s]) => [tag, fill(s)])) };
}

// Check screen pages independently of guide-features.json. Most screens
// bind a whole table named after the screen. Lists share only some actions.
function screenBinds(screen, table, name) {
  if (table === 'msg-list') return name === 'undo'
    ? ['MSG-INBOX', 'MSG-PENDING', 'MSG-VIEW'].includes(screen)
    : ['MSG-INBOX', 'MSG-OUTBOX', 'MSG-PENDING', 'MSG-SEARCH'].includes(screen);
  if (screen === 'GUIDE') return table === 'guide' && !['step', 'training'].includes(name);
  if (screen === 'MAIN' && table === 'bar-end') return true;
  if (screen === 'HELP' && table === 'radio-HELP-frame') return true;
  const special = { 'FIRST-RUN': 'setup', MONTHLY: 'msg-monthly', 'MSG-COMPOSE': 'compose' };
  return table === (special[screen] ?? screen.toLowerCase()) || table === 'radio-' + screen;
}

const keycaps = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'Page Up', PageDown: 'Page Down' };
const same = (a, b) => a.toLowerCase().replace(/\.$/, '') === b.toLowerCase().replace(/\.$/, '');
const slots = { title: 'Sample step', n: 5, s: 600 };
for (const lang of ['en', 'ste']) test('new:' + lang + ' every page has exactly its bound keys and words', async () => {
  const { keys, text } = expectedSheet(lang);
  let render = page => guideLines(page, { keys, text }, slots);
  if (process.env.VITEST) {
    const { applyScreenRow } = await import('../src/sheet');
    const { pageOf } = await import('../src/screens/guide/Guide');
    applyScreenRow('new:' + lang);
    render = page => pageOf(page, slots.title).lines;
  }
  for (const source of files('src/core/core-guide' + (lang === 'ste' ? '/ste' : ''))) {
    const id = source.match(/^PAGE (\S+)/m)[1];
    const screen = /^KIND screen$/m.test(source) ? id.replace(/^GW-/, '') : null;
    const screens = source.match(/^SCREENS (.+)/m)?.[1].split(/\s+/) ?? [];
    const page = { id, screens, title: 'Heading', text: 'Body', example: 'Sample', see: ['MAIN'],
      lines: ['TRAINING: warning', 'Keys:', 'stale'], keys: [{ key: 'stale' }] };
    const lines = render(page);
    assert.deepEqual(lines.slice(0, 7), ['TRAINING: warning', 'Heading', '=======', '', 'Body', '', 'Keys:'], id);
    assert.deepEqual(lines.slice(-5), ['', 'Example:', 'Sample', '', 'See also: MAIN'], id);
    const expected = [];
    for (const [table, entries] of Object.entries(keys)) {
      for (const [name, entry] of Object.entries(entries)) {
        if (!entry.key) continue;
        if (table === 'screens') {
          if (id !== 'MAIN') continue;
          expected.push([entry.key, text['screen-' + name], text['screen-' + name + '.help']]);
        } else {
          const bound = screen ? screenBinds(screen, table, name) : table === 'fkeys' ? id === 'FKEYS'
            : groups.some(g => g.table === table && g.actions.includes(name) && g.pages.includes(id));
          if (!bound) continue;
          const help = entry.help?.replace('{n}', '5').replace('{s}', '600').replace('{title}', slots.title)
            .replace('{help}', text[name === 'trim-off' ? 'radio.trim.help.off' : 'radio.trim.help.on']
              .replace('{names}', text['settings-services-title']));
          const shown = entry.show || entry.key;
          expected.push([keycaps[shown] ?? shown, entry.label, help && entry.label && same(entry.label, help) ? '' : help]);
        }
      }
    }
    assert.ok(expected.length, id);
    const width = Math.max(...expected.map(([key]) => key.length));
    const rows = expected.map(([key, label, help]) => '  ' + key.padEnd(width + 2) + [label, help].filter(Boolean).join(' — '));
    assert.deepEqual(lines.slice(7, -5).sort(), rows.sort(), id);
    for (const row of lines.slice(7, -5)) {
      assert.doesNotMatch(row, /^ +(Arrow|PageUp|PageDown)/, id);
      const [, label, help] = /^ +\S.*?  +(.*?) — (.*)$/.exec(row) ?? [];
      assert.ok(!help || !same(label, help), id + ': ' + row);
    }
  }
});

test('generated pages keep the core layout', () => {
  const page = { id: 'MAIN', lines: ['Original'] };
  for (const id of ['TYPE-SAMPLE', 'FORM-SETUP']) {
    assert.deepEqual(guideLines({ ...page, id }, expectedSheet('en'), slots), page.lines);
  }
});
