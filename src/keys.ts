// What a keydown means to the frame (spec section 3), as a pure function so it can be tested.
// The confirm panel never reaches here: it takes its own keys (confirm/ConfirmPanel.tsx).

import { screenForLetter, SCREENS, type Layer } from './screens';
import { keyTable } from './screens/msg/keys';

/**
 * The keys that a box, a field or the frame takes, which no screen's action owns: the sheet's `box` table.
 * The handlers read them here, and help texts name them by {key:box.<name>}. `keys` is pressed with Shift.
 */
export const BOX_KEYS = keyTable('box', { down: {}, enter: {}, keys: {}, leave: {}, next: {}, up: {} });

export interface KeyIn {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}

export type KeyCmd =
  | { kind: 'scale'; by: 1 | -1 | 0 }
  | { kind: 'fkey'; fkey: string }
  | { kind: 'block' } // browser navigation: swallowed
  | { kind: 'blur' }
  /** Esc in a box's field: leave the field and close the box, in one key (#28 item 5). */
  | { kind: 'close' }
  | { kind: 'action'; key: string }
  | { kind: 'back' }
  | { kind: 'main' }
  | { kind: 'guide' }
  | { kind: 'keys' }
  | { kind: 'open'; screen: string }
  | { kind: 'station-only'; screen: string }
  | { kind: 'none' };

/**
 * The browser's own DevTools, inspector and view-source shortcuts: Ctrl+Shift+I, J, C, K and M, and
 * Ctrl+U, or Meta in Ctrl's place. The kiosk's policy allows DevTools, because the walk's pipe needs
 * it (docs/gale-kiosk.md, The walk's pipe), and a DevTools window opened by one of these took the
 * keyboard from the screen until the kiosk restarted (measured on Gangleri, 2026-11-29). So gale-web
 * takes them first and drops them. F12 stays gale-web's theme key. Read by key and by physical key,
 * so a keyboard layout does not let one through.
 */
export function isBrowserDevtoolsKey(e: KeyIn & { code?: string }): boolean {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
  const letter = e.key.length === 1 ? e.key.toUpperCase() : '';
  const byCode = /^Key[A-Z]$/.test(e.code ?? '') ? e.code!.slice(3) : '';
  const is = (l: string) => letter === l || byCode === l;
  if (e.shiftKey) return ['I', 'J', 'C', 'K', 'M'].some(is);
  return is('U');
}

/** Drop the browser's DevTools shortcuts before any other key handler sees them (capture phase). */
export function installDevtoolsGuard(target: Window = window): () => void {
  const guard = (e: KeyboardEvent) => {
    if (!isBrowserDevtoolsKey(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  target.addEventListener('keydown', guard, true);
  return () => target.removeEventListener('keydown', guard, true);
}

/** The text size a key asks for (Ctrl with =, +, -, _ or 0), or null: on every screen, in a field and under a question. */
export function textSizeKey(e: KeyIn): 1 | -1 | 0 | null {
  if (!e.ctrlKey || e.altKey || e.metaKey) return null;
  if (e.key === '=' || e.key === '+') return 1;
  if (e.key === '-' || e.key === '_') return -1;
  return e.key === '0' ? 0 : null;
}

/** The frame's name for a key: 'x', 'X', 'Escape', 'Ctrl+Enter'. */
export function keyName(e: KeyIn): string {
  const mods = `${e.ctrlKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.metaKey ? 'Meta+' : ''}`;
  return mods + e.key;
}

/** The press a key's name stands for: keyName's inverse. Shift is named only where the frame asks for it (Shift+F1). */
export function pressOf(name: string): KeyIn {
  const [, ctrl, alt, meta, shift, key] = /^(Ctrl\+)?(Alt\+)?(Meta\+)?(Shift\+)?([^]*)$/.exec(name)!;
  return { key, ctrlKey: !!ctrl, altKey: !!alt, metaKey: !!meta, shiftKey: !!shift };
}

export interface KeyCtx {
  screen: string;
  layer: Layer;
  /** A text field has focus: letters are typing. */
  inField: boolean;
  /** The keys on this screen's action bar. */
  actionKeys: string[];
  /** The bar's Esc closes a box (Action.closesBox): Esc in a field closes it too. */
  escClosesBox?: boolean;
  /** Milliseconds since a question last closed; undefined when none has. */
  sinceQuestionMs?: number;
}

/**
 * After a question closes, a screen letter on MAIN as the first key the frame takes is swallowed
 * for this long, so a second y typed to answer it (a double tap) can't open a screen: y is RX
 * LOG's key (station design v0.2). App.tsx ends the settle at the first key it takes.
 */
export const QUESTION_SETTLE_MS = 500;

export function frameKey(e: KeyIn, c: KeyCtx): KeyCmd {
  const by = textSizeKey(e);
  if (by !== null) return { kind: 'scale', by };
  // Shift+F1: the key reference and the state legend (HELP), from every screen (gale-term's F1 Help).
  if (e.key === BOX_KEYS.keys.key && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) return { kind: 'keys' };
  if (/^F([1-9]|1[0-2])$/.test(e.key)) return { kind: 'fkey', fkey: e.key };
  if (e.key === 'BrowserBack' || e.key === 'BrowserForward') return { kind: 'block' };
  if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home')) return { kind: 'block' };
  if (e.ctrlKey && ['r', 'R', 'w', 'W', 'l', 'L', 'p', 'P', 's', 'S', 'f', 'F'].includes(e.key) && !c.actionKeys.includes(keyName(e))) {
    return { kind: 'block' };
  }
  const name = keyName(e);
  if (c.inField) {
    if (e.key === BOX_KEYS.leave.key) return c.escClosesBox && !e.ctrlKey && !e.altKey && !e.metaKey ? { kind: 'close' } : { kind: 'blur' };
    if ((e.ctrlKey || e.altKey) && c.actionKeys.includes(name)) return { kind: 'action', key: name };
    return { kind: 'none' };
  }
  // MAIN's screen letters are its action keys too: the settle check comes before them.
  if (c.screen === 'MAIN' && !c.escClosesBox && !e.ctrlKey && !e.altKey && !e.metaKey && c.sinceQuestionMs !== undefined && c.sinceQuestionMs < QUESTION_SETTLE_MS
    && SCREENS.some((x) => x.key === e.key)) return { kind: 'block' };
  if (c.actionKeys.includes(name)) return { kind: 'action', key: name };
  if (e.ctrlKey || e.altKey || e.metaKey) return { kind: 'none' };
  if (e.key === BOX_KEYS.leave.key) return { kind: 'back' };
  if (e.key === '?') return { kind: 'guide' };
  if (e.key === 'q') return { kind: 'main' };
  // An open box on MAIN (the decode's details) takes the letters: no screen opens under it.
  if (c.screen === 'MAIN' && e.key.length === 1 && !c.escClosesBox) {
    const id = screenForLetter(e.key, c.layer);
    if (id) return { kind: 'open', screen: id };
    const s = SCREENS.find((x) => x.key === e.key);
    if (s) return { kind: 'station-only', screen: s.id };
  }
  return { kind: 'none' };
}
