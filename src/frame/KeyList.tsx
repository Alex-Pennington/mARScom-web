// The key list on the page (#60), for a device, a test or an agent; the operator never sees it:
//
//   <div data-testid="key-list" data-screen-id="MSG-INBOX" hidden>
//     <i data-key-id="msg-inbox.gotItQsl" data-key="k" data-key-ready="true"></i> ...
//
// It is not drawn, takes no focus, is hidden from a screen reader, holds no words and no value of the station, and
// lies outside <main>, so GUIDE's Ask never sends it (frame/screen-snapshot.ts). The list is kept in its own store:
// a change of it draws this element and nothing else, so it can start no render of the frame or the screen.

import { useSyncExternalStore } from 'react';
import type { KeyEntry } from './key-list';

interface Shown { screen: string; keys: readonly KeyEntry[] }

export class KeyListStore {
  private shown: Shown = { screen: '', keys: [] };
  private readonly listeners = new Set<() => void>();
  private failed = false;

  /** Show this list. The same list again changes nothing. */
  put(screen: string, keys: readonly KeyEntry[]): void {
    const old = this.shown;
    if (old.screen === screen && old.keys.length === keys.length
      && old.keys.every((k, i) => k.id === keys[i].id && k.key === keys[i].key && k.ready === keys[i].ready)) return;
    this.shown = { screen, keys };
    this.listeners.forEach((l) => l());
  }

  /**
   * The list could not be worked out: show none for this screen ("no keys known"), never the last one, and say why
   * on the console, once. A dev build and the tests raise it too, on a turn of its own, so that it stops nothing here.
   */
  fail(screen: string, why: unknown): void {
    if (!this.failed) {
      this.failed = true;
      console.error('key list: not worked out, so none is shown', why);
      if (import.meta.env.DEV) this.raise(why);
    }
    this.put(screen, []);
  }

  raise(why: unknown): void {
    setTimeout(() => { throw why; }, 0);
  }

  readonly get = (): Shown => this.shown;

  readonly subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
}

export function KeyList({ store }: { store: KeyListStore }) {
  const { screen, keys } = useSyncExternalStore(store.subscribe, store.get);
  return (
    <div hidden aria-hidden="true" data-testid="key-list" data-screen-id={screen}>
      {keys.map((k) => <i key={k.key} data-key-id={k.id} data-key={k.key} data-key-ready={k.ready} />)}
    </div>
  );
}
