// The key list of the open screen (#60): each key that acts now or could act, its fixed name, and whether a press
// does its work now. A device, a test or an agent reads it from the page (KeyList.tsx) and needs no words of the
// screen and no copy of a key table.
//
// No rule is written here. Each key goes through frameKey, as a keypress does, and what frameKey says it is goes
// to the function that decides it: actionBlock (a screen's action), fkeyCommand and the confirmer (the F-keys), the
// frame's reducer (moves: whether the page would change at all) and the question panel (its answers).

import { frameKey, keyName, pressOf, type KeyCtx, type KeyIn } from '../keys';
import { fkeyNames, SCREENS } from '../screens';
import { keysOf, sheet, type KeyId } from '../sheet';
import type { Action } from '../state/context';
import { moves, type FrameState } from '../state/frame';
import type { Answers } from '../confirm/answers';
import { actionBlock, fkeyCommand, type GuardCtx } from './guards';

export interface KeyEntry {
  /** The fixed name, <table>.<action>, the same in each language. */
  id: KeyId;
  /** The key to press, as the frame names it: 'k', 'K', 'F3', 'Shift+F1', 'Ctrl+Enter'. */
  key: string;
  /**
   * A press does the action that `id` names, now. Under a question every key but a few answers No (judgeKey): such a
   * key does not do its own action, so it is false, and Escape has the question's name, not the screen's back.
   */
  ready: boolean;
}

/** The names that no key table holds: an action whose key or words are made as the screen is drawn. */
export const OTHER_NAMES: readonly KeyId[] = [
  // Esc in a field: it leaves the field, and goes back nowhere.
  'frame.leave-field',
  // A question: Esc closes it, and Enter hands in the word it asks to have typed.
  'confirm.cancel',
  'confirm.enter',
  // Text size: HELP's one entry says all three.
  'frame.text-larger',
  'frame.text-smaller',
  'frame.text-normal',
];

/** The actions that a screen gives to the digits 1 to 9: each digit's name ends in it (guide.related-3). */
const NUMBERED: readonly string[] = ['guide.related', 'guide.ask-choice', 'form-edit.next-form'];

/** Whether `id` names an action: an entry of a key table, one of OTHER_NAMES, or one of NUMBERED with its digit. */
export function isKeyName(id: string | undefined): id is KeyId {
  if (!id) return false;
  if ((OTHER_NAMES as readonly string[]).includes(id)) return true;
  if (/-[1-9]$/.test(id) && NUMBERED.includes(id.slice(0, -2))) return true;
  const at = id.indexOf('.');
  const { keys } = sheet();
  const [table, action] = [id.slice(0, at), id.slice(at + 1)];
  return at > 0 && !NUMBERED.includes(id) && Object.hasOwn(keys, table) && Object.hasOwn(keys[table], action);
}

/**
 * Throws for an action with no name, or with the name of an action on another key (a dev build and the tests; App.tsx
 * setActions), so none reaches a station.
 */
export function checkNames(actions: readonly Action[]): void {
  const seen = new Map<string, string>();
  for (const a of actions) {
    if (!isKeyName(a.keyId)) throw new Error(`the action on key '${a.key}' has no name in a key table or in OTHER_NAMES: keyId '${a.keyId}'`);
    if ((seen.get(a.keyId) ?? a.key) !== a.key) throw new Error(`the name '${a.keyId}' is on two keys: '${seen.get(a.keyId)}' and '${a.key}'`);
    seen.set(a.keyId, a.key);
  }
}

export interface KeyListCtx {
  state: FrameState;
  actions: readonly Action[];
  /** What the key handler gives frameKey. */
  key: KeyCtx;
  guard: GuardCtx;
  /** No question can be asked now: one is asked or open, or the link is down (Confirmer.blocked). */
  askBlocked: boolean;
  /** F11 asks for a release now; else it turns EMCON on, with the link up or down (App.tsx). */
  releases: boolean;
  /** GUIDE's outlines are on the screen: Esc clears them first. */
  marks: boolean;
  /** The open question's answers; undefined when none is open. */
  answers?: Answers;
}

/** The frame's own keys on every screen, by the name their key table gives them. */
function commonKeys(c: KeyListCtx): { id: KeyId; key: string }[] {
  return [
    ...fkeyNames(c.state.layer),
    { id: 'radio-HELP-frame.help', key: 'Shift+F1' },
    { id: 'radio-HELP-frame.back', key: 'Escape' },
    { id: 'radio-HELP-frame.guide', key: '?' },
    { id: 'radio-HELP-frame.start', key: 'q' },
    // One entry for each size: frameKey takes Ctrl++ and Ctrl+_ too, as the same keys with Shift.
    { id: 'frame.text-larger', key: 'Ctrl+=' },
    { id: 'frame.text-smaller', key: 'Ctrl+-' },
    { id: 'frame.text-normal', key: 'Ctrl+0' },
    // MAIN's letters, those of the other layer too: frameKey answers them.
    ...(c.state.screen === 'MAIN' ? SCREENS.filter((s) => s.key).map((s): { id: KeyId; key: string } => ({ id: `screens.${s.id}`, key: s.key! })) : []),
  ];
}

function scaled(e: KeyIn, c: KeyListCtx): boolean {
  const cmd = frameKey(e, c.key);
  // Ctrl+0 sets the usual size, and has done so when it is that already; larger and smaller end at a limit.
  return cmd.kind === 'scale' && (cmd.by === 0 || moves(c.state, { type: 'scale', by: cmd.by }));
}

/** Whether a press of `key` does its work now, and the name of that work when it is not `id`. */
function press(id: KeyId, key: string, c: KeyListCtx): KeyEntry {
  const e = pressOf(key);
  const s = c.state;
  const is = (ready: boolean, as: KeyId = id): KeyEntry => ({ id: as, key, ready });
  // Radio silence goes on at every moment, with the link down too; only turning it off waits for the one question.
  if (c.answers) return is(c.answers.passes(e) && (key === keysOf('fkeys').emcon.key ? !c.releases : scaled(e, c)));
  const cmd = frameKey(e, c.key);
  switch (cmd.kind) {
    case 'action':
    case 'close': {
      const a = c.actions.find((x) => x.key === keyName(e));
      return is(a !== undefined && actionBlock(a, c.guard) === null);
    }
    case 'fkey': {
      const f = fkeyCommand(cmd.fkey, c.guard);
      switch (f.kind) {
        case 'none':
        case 'station-only': return is(false);
        case 'emcon': return is(!c.releases || !c.askBlocked);
        case 'open': return is(moves(s, { type: 'open', screen: f.screen }));
        default: return is(moves(s, { type: f.kind }));
      }
    }
    case 'scale': return is(scaled(e, c));
    case 'blur': return is(true, 'frame.leave-field');
    case 'back': return is(c.marks || moves(s, { type: 'back' }));
    case 'main':
    case 'guide': return is(moves(s, { type: cmd.kind }));
    case 'keys': return is(moves(s, { type: 'keys', keysFor: { screen: s.screen, actions: [] } }));
    case 'open': return is(moves(s, { type: 'open', screen: cmd.screen }));
    case 'station-only':
    case 'block':
    case 'none': return is(false);
  }
}

/** The key list: a question's answers, the screen's own keys, then the frame's; one entry for each key. */
export function keyList(c: KeyListCtx): KeyEntry[] {
  const out = new Map<string, KeyEntry>();
  if (c.answers) {
    out.set('y', { id: 'confirm.yes', key: 'y', ready: c.answers.yes });
    out.set('n', { id: 'confirm.no', key: 'n', ready: c.answers.no });
    out.set('Escape', { id: 'confirm.cancel', key: 'Escape', ready: c.answers.escape });
    if (c.answers.enter !== undefined) out.set('Enter', { id: 'confirm.enter', key: 'Enter', ready: c.answers.enter });
  }
  // An F-key is the frame's before it is a screen's (frameKey), so a screen's action on one never runs.
  const own = c.actions.filter((a) => frameKey(pressOf(a.key), { ...c.key, inField: false }).kind !== 'fkey');
  for (const x of [...own.map((a) => ({ id: a.keyId, key: a.key })), ...commonKeys(c)]) {
    if (!out.has(x.key)) out.set(x.key, press(x.id, x.key, c));
  }
  return [...out.values()];
}
