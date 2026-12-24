// The language a guide page was served in (Contracts v1/guide.md): what GUIDE says under its heading.
import type { CoreReply } from '../../core/types';

/**
 * `stale`: the English page is newer than the STE card, and the English one is served. `fallback`: STE was asked
 * for and the page is English. A server older than these members sends none and serves English: `stale` reads
 * false, and `fallback` reads true when the client asked for STE, by the request or by the profile.
 */
export function servedNote(reply: CoreReply | null, askedSte: boolean): 'stale' | 'fallback' | null {
  if (!reply?.ok || !reply.page) return null;
  if (reply.stale === true) return 'stale';
  return (reply.fallback === undefined ? askedSte : reply.fallback === true) ? 'fallback' : null;
}
