// The TX indicator's state (the core's docs/api.md, "tx_state"): is the order to key the transmitter active?
// It reads only. A reading that is old, or one the core cannot give, is "unread", never "off".

import { createContext } from 'react';
import type { CoreReply } from '../core/types';

export type TxState = 'on' | 'off' | 'unread';
export interface TxView {
  state: TxState;
  /** The core's reason for "unread"; empty otherwise, and when the screen itself has no fresh reading. */
  why: string;
}

/** A reading counts for this long from the moment its question went out: four questions (frame/polls.ts). */
export const TX_STALE_MS = 1000;
/** A key order, however short, shows as on at least this long. */
export const TX_MIN_SHOW_MS = 500;
export const TX_UNREAD: TxView = { state: 'unread', why: '' };

export class TxWatch {
  private last: { state: TxState; why: string; at: number } | null = null;
  private instance: unknown;
  private orders: number | null = null;
  private showUntil = 0;

  /** One reply of tx_state: asked at `sentAt`, here at `now`. */
  take(r: CoreReply, sentAt: number, now: number): void {
    const state = r.ok && (r.state === 'on' || r.state === 'off') ? r.state : 'unread';
    const orders = r.ok && typeof r.orders === 'number' ? r.orders : null;
    // More orders than at the last reading of the same controller: a key began, perhaps one already over.
    const another = orders !== null && this.orders !== null && r.instance === this.instance && orders > this.orders;
    if (another || (state === 'on' && this.last?.state !== 'on')) this.showUntil = now + TX_MIN_SHOW_MS;
    if (orders !== null) {
      this.orders = orders;
      this.instance = r.instance;
    }
    this.last = { state, why: state === 'unread' ? String(r.why ?? r.error ?? '') : '', at: sentAt };
  }

  view(now: number): TxView {
    if (!this.last || now - this.last.at > TX_STALE_MS) return TX_UNREAD;
    if (this.last.state === 'off' && now < this.showUntil) return { state: 'on', why: '' };
    return { state: this.last.state, why: this.last.why };
  }
}

/** The one reading of the App, drawn by every indicator on the screen (frame/parts.tsx, TxIndicator). */
export const TxContext = createContext<TxView>(TX_UNREAD);
