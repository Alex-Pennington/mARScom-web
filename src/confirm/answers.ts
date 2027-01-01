// What the open question answers to now, for the page's key list (frame/key-list.ts, #60). The panel's own judge
// says it: each key is put to the function that judges a keydown on the panel, and nothing is answered.

import type { KeyIn } from '../keys';
import { keysOf } from '../sheet';
import type { KeyLike, TypingStep, Verdict } from './protected';

/** What one keydown on the panel means: a step of the typed check while that lasts, then the answer. */
export type Judged = { typing: TypingStep } | { answer: Verdict };

export interface Answers {
  /** A keyboard y says yes now: the typed check is done and the question is armed. */
  yes: boolean;
  /** n says no now; while a word is to be typed it is a letter of it. */
  no: boolean;
  /** Esc closes the question: nothing is done. */
  escape: boolean;
  /** While a word is to be typed: Enter hands it in (a wrong one is refused). Undefined when none is. */
  enter?: boolean;
  /** The panel lets this key through to the frame. */
  passes: (e: KeyIn) => boolean;
}

/** The text-size keys and radio silence (EMCON on) still work under a question; nothing else leaves the panel. */
export function passesPanel(e: KeyIn): boolean {
  if (e.ctrlKey === true) return ['=', '+', '-', '0'].includes(e.key);
  return e.altKey !== true && e.metaKey !== true && e.shiftKey !== true && e.key === keysOf('fkeys').emcon.key;
}

/** A question whose panel has not said yet: no key answers it. */
export const NO_ANSWERS: Answers = { yes: false, no: false, escape: false, passes: () => false };

/** The answers as `judge` gives them for a key pressed on the keyboard at `now` (the event.timeStamp clock). */
export function answersOf(judge: (e: KeyLike) => Judged, now: number): Answers {
  const says = (key: string) => {
    const j = judge({ key, isTrusted: true, timeStamp: now });
    return 'typing' in j ? j.typing.kind : j.answer;
  };
  const enter = judge({ key: 'Enter', isTrusted: true, timeStamp: now });
  return {
    yes: says('y') === 'yes', no: says('n') === 'no', escape: says('Escape') === 'no', passes: passesPanel,
    ...('typing' in enter ? { enter: enter.typing.kind === 'done' || enter.typing.kind === 'mismatch' } : {}),
  };
}
