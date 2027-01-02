// The WebSocket client for the core (spec section 5). The core serves the same JSON as
// its line API on 4100, one object per text frame. The client adds "rid" to each request
// and matches the reply by the echoed rid. A frame without rid is a push: none exist yet,
// so it is handed to onPush listeners and otherwise ignored.

import { buildOfHtml } from './build';
import { scrub, scrubReply } from './secrets';
import { t } from '../sheet';
import type { CoreReply, CoreRequest, LinkState, Power, Transport } from './types';

export const CORE_WS_URL = 'ws://127.0.0.1:4101/ws';
/** gale-term waits 5 s on a call (MM_TIMEOUT_S): search, report and re-run read the whole store. */
export const REQUEST_TIMEOUT_MS = 5000;
/** Spec section 5: reconnect every 2 s while down. */
export const RECONNECT_MS = 2000;

export interface SocketLike {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
}

export type SocketFactory = (url: string) => SocketLike;

const OPEN = 1;
const CONNECTING = 0;

/**
 * The second socket's address: the core takes the calls of one socket one after the other, so EMCON on has a socket
 * of its own, which carries nothing else and never waits behind a poll (mARScom-web#70). The core reads the path
 * before the query, so this is its one WebSocket.
 */
export const URGENT_QUERY = '?emcon';

const isEmconOn = (r: CoreRequest): boolean => r.cmd === 'emcon' && r.on === 'Y';
const isRelease = (r: CoreRequest): boolean => r.cmd === 'emcon' && r.on === 'N' && r.confirm === 'Y';

/** The echoed rid, as a number or a string of digits; anything else is a push. */
export function ridOf(rid: unknown): number | null {
  if (typeof rid === 'number' && Number.isSafeInteger(rid) && rid > 0) return rid;
  if (typeof rid === 'string' && /^[1-9][0-9]{0,14}$/.test(rid)) return Number(rid);
  return null;
}

interface Pending {
  /** The request's cmd: the one call allowed a frequency is scrubbed by its own rule (secrets.ts). */
  cmd: string;
  resolve: (r: CoreReply) => void;
  timer: ReturnType<typeof setTimeout>;
  /** The socket it went out on. */
  sock: SocketLike;
}

/**
 * The first reply the core itself gave. With none from either, `a`, but never "not sent" when `b` went out: the core
 * may have done it.
 */
function faster(a: Promise<CoreReply>, b: Promise<CoreReply>): Promise<CoreReply> {
  return new Promise((resolve) => {
    let none = 0;
    const take = (r: CoreReply) => {
      if (r.delivery === undefined) resolve(r);
      else if (++none === 2) void Promise.all([a, b]).then(([x, y]) => resolve(x.delivery === 'not-sent' && y.delivery === 'unknown' ? y : x));
    };
    void a.then(take);
    void b.then(take);
  });
}

export class WsTransport implements Transport {
  private sock: SocketLike | null = null;
  /** The second socket, for EMCON on alone. */
  private urgent: SocketLike | null = null;
  private urgentRetry: ReturnType<typeof setTimeout> | null = null;
  /** Releases of EMCON on the normal socket that the core has not answered: an EMCON on must also go behind them. */
  private releases = new Set<number>();
  private nextRid = 1;
  private pending = new Map<number, Pending>();
  private listeners = new Set<(s: LinkState) => void>();
  private pushListeners = new Set<(frame: unknown) => void>();
  private retry: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private _state: LinkState = 'connecting';

  constructor(
    private readonly url: string = CORE_WS_URL,
    private readonly factory: SocketFactory = (u) => new WebSocket(u) as unknown as SocketLike,
    private readonly reconnectMs: number = RECONNECT_MS,
  ) {
    this.connect();
    this.connectUrgent();
  }

  // The core serves the UPS separately from its WebSocket status reply (docs/gale-power.md).
  async powerStatus(): Promise<Power | undefined> {
    try {
      const response = await fetch('/power/status.json', { cache: 'no-store', signal: AbortSignal.timeout(1800) });
      if (!response.ok) return undefined;
      const block = await response.json();
      return typeof block?.state === 'string' ? block : undefined;
    } catch {
      return undefined;
    }
  }

  // The build the station serves now (core/build.ts): its own index.html, never the browser's copy. '' when not read.
  async servedBuild(): Promise<string> {
    try {
      const response = await fetch('index.html', { cache: 'no-store', mode: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(5000) });
      return response.ok ? buildOfHtml(await response.text()) : '';
    } catch {
      return '';
    }
  }

  releaseUnanswered(): boolean {
    return this.releases.size > 0;
  }

  get state(): LinkState {
    return this._state;
  }

  onState(listener: (s: LinkState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onPush(listener: (frame: unknown) => void): () => void {
    this.pushListeners.add(listener);
    return () => this.pushListeners.delete(listener);
  }

  request(req: CoreRequest, timeoutMs: number = REQUEST_TIMEOUT_MS): Promise<CoreReply> {
    if (isEmconOn(req)) return this.emconOn(req, timeoutMs);
    return this.normal(req, timeoutMs);
  }

  private normal(req: CoreRequest, timeoutMs: number): Promise<CoreReply> {
    if (!this.sock || this.sock.readyState !== OPEN || this._state !== 'up') {
      return Promise.resolve({ ok: false, error: t('core.down-not-connected'), delivery: 'not-sent' });
    }
    return this.sendOn(this.sock, req, timeoutMs);
  }

  /**
   * EMCON on always goes on the normal socket, and also at once on its own socket when that one is open: an open socket
   * can be dead, so it never carries the request alone. The first reply the core gives counts; two requests do no harm.
   * A socket that is not open is opened again; nothing waits for it. With a release still unanswered on the normal
   * socket, the reply from there counts: it is behind the release, so the core ends in EMCON whatever it takes first.
   */
  private emconOn(req: CoreRequest, timeoutMs: number): Promise<CoreReply> {
    const own = this.urgent;
    const behind = this.releases.size > 0;
    const usual = this.normal(req, timeoutMs);
    if (!own || own.readyState !== OPEN) {
      if (!own || own.readyState !== CONNECTING) this.connectUrgent();
      return usual;
    }
    const second = this.sendOn(own, req, timeoutMs);
    return behind ? usual : faster(usual, second);
  }

  private sendOn(sock: SocketLike, req: CoreRequest, timeoutMs: number): Promise<CoreReply> {
    const rid = this.nextRid++;
    return new Promise<CoreReply>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(rid);
        resolve({ ok: false, error: t('core.no-reply-in', { s: Math.round(timeoutMs / 1000) }), delivery: 'unknown' });
        // The second socket can be open and dead, and with the link down it is the only way: a new one for the next
        // EMCON on. The one given is not sent again: a release asked since would be undone by it.
        if (sock === this.urgent) this.connectUrgent();
      }, timeoutMs);
      this.pending.set(rid, { cmd: req.cmd, resolve, timer, sock });
      try {
        sock.send(JSON.stringify({ ...req, rid }));
        if (isRelease(req)) this.releases.add(rid);
      } catch {
        clearTimeout(timer);
        this.pending.delete(rid);
        resolve({ ok: false, error: t('core.down-send-failed'), delivery: 'not-sent' });
      }
    });
  }

  close(): void {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    if (this.urgentRetry) clearTimeout(this.urgentRetry);
    this.sock?.close();
    this.urgent?.close();
    this.failAll('closed');
  }

  private connectUrgent(): void {
    if (this.closed) return;
    if (this.urgentRetry) clearTimeout(this.urgentRetry);
    this.urgentRetry = null;
    let sock: SocketLike;
    try {
      sock = this.factory(this.url + URGENT_QUERY);
    } catch {
      this.urgentLost(null);
      return;
    }
    const old = this.urgent;
    this.urgent = sock;
    old?.close();
    sock.onmessage = (ev) => this.frame(ev.data);
    sock.onerror = () => undefined;
    sock.onclose = () => {
      if (this.urgent === sock) this.urgentLost(sock);
      else this.failAll(t('core.down-connection-lost'), sock);
    };
  }

  private urgentLost(sock: SocketLike | null): void {
    this.urgent = null;
    if (sock) this.failAll(t('core.down-connection-lost'), sock);
    if (!this.closed && !this.urgentRetry) {
      this.urgentRetry = setTimeout(() => {
        this.urgentRetry = null;
        this.connectUrgent();
      }, this.reconnectMs);
    }
  }

  private setState(s: LinkState): void {
    if (s === this._state) return;
    this._state = s;
    for (const l of this.listeners) l(s);
  }

  private connect(): void {
    if (this.closed) return;
    let sock: SocketLike;
    try {
      sock = this.factory(this.url);
    } catch {
      this.lost();
      return;
    }
    this.sock = sock;
    sock.onopen = () => this.setState('up');
    sock.onmessage = (ev) => this.frame(ev.data);
    sock.onerror = () => undefined; // onclose follows and does the work
    sock.onclose = () => {
      if (this.sock === sock) this.lost();
    };
  }

  private lost(): void {
    const sock = this.sock;
    this.sock = null;
    this.releases.clear();
    if (sock) this.failAll(t('core.down-connection-lost'), sock);
    this.setState('down');
    if (!this.closed && !this.retry) {
      this.retry = setTimeout(() => {
        this.retry = null;
        this.connect();
      }, this.reconnectMs);
    }
  }

  /** Every request on `sock`, or every one with none given, ends as unknown. */
  private failAll(why: string, sock?: SocketLike): void {
    for (const [rid, p] of this.pending) {
      if (sock && p.sock !== sock) continue;
      clearTimeout(p.timer);
      p.resolve({ ok: false, error: why, delivery: 'unknown' });
      this.pending.delete(rid);
    }
  }

  private frame(data: unknown): void {
    if (typeof data !== 'string') return;
    let obj: unknown;
    try {
      obj = JSON.parse(data);
    } catch {
      return;
    }
    if (!obj || typeof obj !== 'object') return;
    const rid = ridOf((obj as { rid?: unknown }).rid);
    if (rid === null) {
      for (const l of this.pushListeners) l(scrub(obj));
      return;
    }
    this.releases.delete(rid); // a release the core has answered, late or not
    const p = this.pending.get(rid);
    if (!p) return; // late reply after its timeout: dropped
    clearTimeout(p.timer);
    this.pending.delete(rid);
    const reply = scrubReply(p.cmd, obj) as CoreReply & { rid?: number };
    delete reply.rid;
    delete reply.delivery; // the client's word, never the core's
    if (typeof reply.ok !== 'boolean') reply.ok = false;
    p.resolve(reply);
  }
}
