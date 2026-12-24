// GUIDE's Keys block: the keys of the page's screen, from the sheet of the row in use and in its words,
// as the action bar draws them. No KEY line of a card is shown (mARScom-web#12).
// src/screen-keys.json names the key tables each screen takes its actions from ('*': the whole table).
// operator/tests/test_guide_coverage.py holds it to the sheets.

import map from '../../screen-keys.json';
import { AUDIO_STEP } from '../radio/audio';
import { HOLD_DEFAULT_S } from '../radio/direct';
import { screenDef } from '../../screens';
import { fill, keysOf } from '../../sheet';

const SCREEN_KEYS = map as Record<string, Record<string, string[] | '*'>>;

export interface KeyRow { key: string; what: string }

/**
 * The first of `ids` the map holds: a screen id, or a page id (GW-BOOK is BOOK's). First start is the
 * card FIRST-RUN. Undefined when no screen's keys go with the page (a form or a message-type page).
 */
export function keyScreen(ids: string[]): string | undefined {
  return ids.map((id) => (id === 'first-run' ? 'FIRST-RUN' : id.replace(/^GW-/, ''))).find((id) => Object.hasOwn(SCREEN_KEYS, id));
}

/**
 * The rows of a screen's Keys block, one per action: the shown key, then its label and help. A slot of the
 * sheet's words is filled with the value the screen itself uses; help with a slot only the screen can fill
 * (TRIM's) is left out.
 */
export function keyRows(screen: string, slots: Record<string, string | number> = {}): KeyRow[] {
  const values = { n: AUDIO_STEP, s: HOLD_DEFAULT_S, ...slots };
  const rows: KeyRow[] = [];
  const seen = new Set<string>();
  for (const [table, names] of Object.entries(SCREEN_KEYS[screen] ?? {})) {
    const entries = keysOf(table);
    for (const name of names === '*' ? Object.keys(entries) : names) {
      const e = entries[name];
      if (!e) continue;
      const key = e.show ?? e.key ?? e.fkey ?? '';
      // The screens table has no words of its own: the screen's label says where its letter goes.
      const label = table === 'screens' ? screenDef(name).label : fill(e.label ?? '', values);
      let help = fill(e.help ?? '', values);
      if (help === label || /\{\w+\}/.test(help)) help = '';
      const what = label && help ? `${label}: ${help}` : label || help;
      const id = `${key}\n${what}`;
      if (!seen.has(id)) rows.push({ key, what });
      seen.add(id);
    }
  }
  return rows;
}

/**
 * A page's lines around its Keys block: what goes above the sheet's rows and what below (Example, See also).
 * `coreKeys` says the card still has KEY lines, which the core lays out as a Keys block: it is taken out.
 */
export function splitLines(lines: string[], page: { example: string; see: string[]; coreKeys: boolean }): { head: string[]; tail: string[] } {
  let at = page.example ? lines.lastIndexOf('Example:') : -1;
  if (at < 0 && page.see.length) for (let i = lines.length - 1; i >= 0 && at < 0; i--) if (lines[i].startsWith('See also: ')) at = i;
  const end = at < 0 ? lines.length : lines[at - 1] === '' ? at - 1 : at;
  let head = lines.slice(0, end);
  const k = page.coreKeys ? head.lastIndexOf('Keys:') : -1;
  if (k >= 0) head = head.slice(0, head[k - 1] === '' ? k - 1 : k);
  return { head, tail: lines.slice(end) };
}
