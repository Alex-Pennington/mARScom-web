// RESENDS: the requests for parts whose signature the core can't check (parts_queue
// unchecked_rows; the core's docs/api.md). Each is shown, none can be sent: the name on it is
// not proven. An older core gives no such list.

import type { CoreReply } from '../../core/types';
import { tt, type TextProps } from '../../sheet';

export interface UncheckedRow {
  request: string;
  station?: string;
  signer?: string;
  kind?: string;
  tag?: string;
  parts?: string;
  why?: string;
  reason?: string;
}

export function uncheckedRows(q: CoreReply | null): UncheckedRow[] {
  return Array.isArray(q?.unchecked_rows) ? (q.unchecked_rows as UncheckedRow[]).filter((x) => x && typeof x.request === 'string' && x.request) : [];
}

/** Why the request waits, and what to do about it. */
function waits(x: UncheckedRow): TextProps {
  const station = x.station ?? '';
  const signer = x.signer || station;
  if (x.why === 'no_card') return tt('resends.unchecked.no-card', { signer });
  if (x.why === 'bad_signature') return x.signer ? tt('resends.unchecked.bad', { signer }) : tt('resends.unchecked.damaged', { station });
  if (x.why === 'not_signed') return tt('resends.unchecked.unsigned', { station });
  return tt('resends.unchecked.other', { reason: x.reason ?? '' });
}

/** One request's two sentences: who says it asks and for what, then why it waits. */
export function uncheckedLines(x: UncheckedRow): [TextProps, TextProps] {
  return [tt('resends.unchecked.asks', { station: x.station ?? '', kind: x.kind ?? '', tag: x.tag ?? '', parts: x.parts ?? '' }), waits(x)];
}
