// The content check, as every screen shows it. Alex, 2026-11-26: "unverified in this context is
// ambuguious and it takes up a lot of screen space". So no screen shows the word UNVERIFIED. A list
// shows a one-character mark, and only when a check exists: ✓ when the content checked whole,
// ✗ when it is wrong, and nothing when no check was possible. Why there was no check lives in the
// detail view, never in a list.
//
// THE ONE PLACE FOR THE WORDING is now the sheet (check.* in the frame group's text). The objects below
// read it through getters, and the strings and lists through functions, so each word is the current
// profile's at the moment a screen draws it.

import { t } from '../sheet';

/** The marks, one character each. */
export const CHECK_MARK = {
  get whole(): string { return t('check.mark-whole'); },
  get wrong(): string { return t('check.mark-wrong'); },
  get part(): string { return t('check.mark-part'); },
  get other(): string { return t('check.mark-other'); },
};

/**
 * What each mark means, for legends and the detail view. ✓ must not over-claim: the re-encode
 * check rules out gross errors, not a few wrong bytes (docs/integration-plan.md, Byte check).
 */
export const CHECK_WORDS = {
  get whole(): string { return t('check.words-whole'); },
  get wholeNot(): string { return t('check.words-whole-not'); },
  get wholeLimit(): string { return t('check.words-whole-limit'); },
  get wrong(): string { return t('check.words-wrong'); },
  get none(): string { return t('check.words-none'); },
  get part(): string { return t('check.words-part'); },
  get other(): string { return t('check.words-other'); },
};

/** The content check of a live burst, as an in-box row carries it (core docs/api.md, `check`). */
export interface LiveCheck {
  state: string;
  verified?: number;
  bytes?: number;
  why?: string;
}

const LIVE_STATES = ['waiting', 'good', 'wrong', 'part', 'other', 'none', 'no_result'] as const;
type LiveState = (typeof LIVE_STATES)[number];

/** A row's `check`, or null for a row with none. A state this screen does not know reads as no check. */
export function liveCheckOf(row: unknown): LiveCheck | null {
  const c = row && typeof row === 'object' ? (row as { check?: unknown }).check : null;
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  return {
    state: LIVE_STATES.includes(o.state as LiveState) ? String(o.state) : 'none',
    verified: typeof o.verified === 'number' ? o.verified : undefined,
    bytes: typeof o.bytes === 'number' ? o.bytes : undefined,
    why: typeof o.why === 'string' ? o.why : undefined,
  };
}

function markAndWords(state: string): { mark: string; words: string } {
  switch (state) {
    case 'good': return { mark: CHECK_MARK.whole, words: CHECK_WORDS.whole };
    case 'wrong': return { mark: CHECK_MARK.wrong, words: CHECK_WORDS.wrong };
    case 'part': return { mark: CHECK_MARK.part, words: CHECK_WORDS.part };
    case 'other': return { mark: CHECK_MARK.other, words: CHECK_WORDS.other };
    case 'waiting': return { mark: t('check.mark-waiting'), words: t('check.words-waiting') };
    case 'no_result': return { mark: t('check.mark-no-result'), words: t('check.words-no-result') };
    default: return { mark: t('check.mark-none'), words: CHECK_WORDS.none };
  }
}

/** The short mark of a list row: a sign and its words. */
export const liveMark = (state: string): string => t('check.mark-words', markAndWords(state));

/** The full sentence for a check: the open message, MAIN's details and RX LOG's burst view. */
export function checkLine(c: LiveCheck): string {
  const m = markAndWords(c.state);
  switch (c.state) {
    case 'good': return t('check.detail-whole', { ...m, limit: CHECK_WORDS.wholeLimit });
    case 'wrong': return t('check.detail-wrong', m);
    case 'part': return c.verified === undefined || c.bytes === undefined ? t('check.detail-part', m) : t('check.detail-part.count', { ...m, verified: c.verified, bytes: c.bytes, limit: CHECK_WORDS.wholeNot });
    case 'other': return t('check.detail-other', m);
    case 'waiting': return t('check.detail-waiting', m);
    case 'no_result': return t('check.detail-no-result', m);
    default: return noCheckLine(c.why);
  }
}

/** The modem's own phrase for a whole check (content_check.py, and every log line it has written). */
export const WHY_WHOLE = 'content check verified every byte';

/**
 * A log line's why as a screen shows it on one line: that phrase claims more than the check does, so it reads as the
 * good mark with the short limit (MAIN: the words alone), and whatever the controller put after it stays.
 */
export const shownWhy = (why: string, short = false): string => (why.startsWith(WHY_WHOLE)
  ? `${CHECK_WORDS.whole}${short ? '' : `; ${CHECK_WORDS.wholeNot}`}${why.slice(WHY_WHOLE.length)}` : why);

/** The legend of the in box's marks. */
export const liveLegend = (): string => t('check.legend-live', { marks: LIVE_STATES.map(liveMark).join(', ') });

/**
 * What an UNVERIFIED rx_log line's why (content_check.burst_result) says about the check: it ran
 * and verified only a part, it read other bytes, the line was written before it, or there was none.
 */
export function uncheckedState(why: string | null | undefined): 'part' | 'other' | 'before' | 'none' {
  const w = String(why ?? '');
  if (/content check: content (not verifiable|ok)/.test(w)) return 'part';
  if (w.includes('the check decoded other bytes')) return 'other';
  if (w.includes('the content check follows')) return 'before';
  return 'none';
}

/** Why there was no check, one short line each. */
export const NO_CHECK_WHY = {
  /** A modem decode in the in box: the core stores the bytes and compares them with nothing. */
  get decode(): string { return t('check.why-decode'); },
  /** The modem build that decoded the burst writes no check. */
  get build(): string { return t('check.why-build'); },
  /** Too weak a signal to check the content (some blocks not whole). */
  get snr(): string { return t('check.why-snr'); },
  /** Some blocks checked whole, not all. */
  blocks: (whole: number, of: number): string => t('check.why-blocks', { whole, of }),
  /** The mode sends no check data. */
  get mode(): string { return t('check.why-mode'); },
  /** The log line gives no reason. */
  get none(): string { return t('check.why-none'); },
};

/**
 * A modem decode's sender or recipient when the decode holds no message header (the core stores
 * UNKNOWN; coordinator's ruling 2026-11-26): a dim mark in a list, a line in the detail view.
 */
export const NO_HEADER = {
  get mark(): string { return t('check.header-mark'); },
  get detail(): string { return t('check.header-detail'); },
};

/** The in box's word for a modem decode, where a list names what a row is (MAIN's Received). */
export const decodeSource = (): string => t('check.decode-source');

/** What MSG-VIEW says under the no-check line, over a decode's bytes. */
export const decodeBytesNote = (): string => t('check.decode-bytes-note');

/** The legend for the marks, three lines. */
export const checkLegend = (): readonly [string, string, string] => [
  t('check.legend-whole', { mark: CHECK_MARK.whole, words: CHECK_WORDS.whole, note: CHECK_WORDS.wholeNot }),
  t('check.legend-wrong', { mark: CHECK_MARK.wrong, words: CHECK_WORDS.wrong }),
  t('check.legend-none', { words: CHECK_WORDS.none }),
];

/** RX LOG's one-line legend under the list. */
export const checkLegendShort = (): string => t('check.legend-short', {
  whole_mark: CHECK_MARK.whole, whole: CHECK_WORDS.whole, wrong_mark: CHECK_MARK.wrong, wrong: CHECK_WORDS.wrong,
  part_mark: CHECK_MARK.part, part: CHECK_WORDS.part, other_mark: CHECK_MARK.other, other: CHECK_WORDS.other, none: CHECK_WORDS.none,
});

/** The detail view's line for a burst's check: what the mark means, or why there is none. */
export function checkDetail(result: string | undefined, why: string | null | undefined): string {
  if (result === 'real') return checkLine({ state: 'good' });
  if (result === 'content wrong') return checkLine({ state: 'wrong' });
  const state = uncheckedState(why);
  // The check ran, or has not run yet: never "no content check". Its own reason follows.
  if (state === 'before') return String(why);
  if (state !== 'none') return [checkLine({ state }), why].join(' ');
  return noCheckLine(why);
}

/** The detail line for no check. */
export function noCheckLine(why: string | null | undefined): string {
  const w = String(why ?? '').trim();
  return t('check.no-check-line', { prefix: CHECK_WORDS.none, why: w || NO_CHECK_WHY.none });
}

/**
 * The rx_log result words (docs/rx-events.md, frozen) and what a screen makes of them. The
 * three that say a burst decoded (real, UNVERIFIED, content wrong) show as "decoded" and leave
 * the verdict to the mark; the others show as they are.
 */
export const RESULT_UNCHECKED = 'UNVERIFIED';
const DECODED = new Set(['real', RESULT_UNCHECKED, 'content wrong']);

/** The mark for an rx_log line: ✓, ✗, ◐ (checked in part), ≠ (other bytes), or '' (no check). */
export function resultMark(result: string | undefined, why?: string | null): string {
  if (result === RESULT_UNCHECKED) {
    const state = uncheckedState(why);
    return state === 'part' ? CHECK_MARK.part : state === 'other' ? CHECK_MARK.other : '';
  }
  if (result === 'real') return CHECK_MARK.whole;
  if (result === 'content wrong') return CHECK_MARK.wrong;
  return '';
}

/** The word a list shows for an rx_log result; never UNVERIFIED. */
export function resultWord(result: string | undefined): string {
  if (!result) return '';
  return DECODED.has(result) ? t('check.decoded') : result;
}

/** The RX LOG result filter's words: what each step shows. */
export const RESULT_FILTER_WORDS: Record<string, string> = {
  get real(): string { return t('check.mark-words', { mark: CHECK_MARK.whole, words: CHECK_WORDS.whole }); },
  get [RESULT_UNCHECKED](): string { return t('check.filter-none'); },
  get 'content wrong'(): string { return t('check.mark-words', { mark: CHECK_MARK.wrong, words: CHECK_WORDS.wrong }); },
};
