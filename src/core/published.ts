// The published keys of keys_list (the core's docs/api.md, "A published key"): a key that is part of
// the program and that each person can read. It is listed apart from the keys of a tape, and every
// screen that shows it says that the message is not secret.
import type { CoreReply } from './types';
import { safeText } from '../screens/rxlog/rx';

export interface PublishedKey { indicator: string; net: string; service: string; check: string }

export function publishedKeys(r: CoreReply | null): PublishedKey[] {
  if (!r?.ok || !Array.isArray(r.published)) return [];
  return (r.published as Record<string, unknown>[])
    .filter((k) => k && typeof k.indicator === 'string' && k.indicator !== '')
    .map((k) => ({ indicator: safeText(k.indicator), net: safeText(k.net), service: safeText(k.service), check: safeText(k.check) }));
}
