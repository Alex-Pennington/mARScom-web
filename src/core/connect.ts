// Which core gale-web talks to: the WebSocket at ws://127.0.0.1:4101/ws.

import { CORE_WS_URL, WsTransport } from './client';
import type { Transport } from './types';

export async function connectCore(): Promise<Transport> {
  return new WsTransport(CORE_WS_URL);
}
