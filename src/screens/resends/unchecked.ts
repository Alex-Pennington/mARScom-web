// RESENDS: the requests for parts whose signature the core can't check (parts_queue
// unchecked_rows; the core's docs/api.md). Each is shown, none can be sent: the name on it is
// not proven. It can be selected after the queue's rows and dropped. An older core gives no
// such list.

import type { CoreReply } from '../../core/types';
import { t, tt, type TextProps } from '../../sheet';
import type { ResendRow } from './acts';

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

/** How many more there are than the list holds (parts_queue unchecked_more). */
export function uncheckedMore(q: CoreReply | null): number {
  const n = Number(q?.unchecked_more);
  return n > 0 ? n : 0;
}

/**
 * The selection over the queue's rows and then the unchecked requests: the ids in that order, the
 * place of the picked one (-1: none), and which of the two it is. An unchecked request is never a
 * queue row, so nothing can send it.
 */
export function selectionOf<T extends { id: string }>(rows: T[], unchecked: UncheckedRow[], selId: string | null): { ids: string[]; sel: number; row?: T; unproven?: UncheckedRow } {
  const ids = [...rows.map((x) => x.id), ...unchecked.map((x) => x.request)];
  const sel = selId === null ? -1 : ids.indexOf(selId);
  return { ids, sel, row: sel >= 0 ? rows[sel] : undefined, unproven: sel >= rows.length ? unchecked[sel - rows.length] : undefined };
}

/** An unchecked request as the drop question takes a row. */
export function dropRow(x: UncheckedRow): ResendRow {
  return { request: x.request, station: x.station, kind: x.kind, tag: x.tag, parts: x.parts };
}

/** A queue row's station as the list shows it: a name with no proof says so. */
export function stationText(r: ResendRow): string {
  const station = r.station ?? t('resends.unknown');
  return r.name_unproven === true ? t('resends.name-unproven', { station }) : station;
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
