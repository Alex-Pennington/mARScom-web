// EMCON (radio silence) as the core tells it (docs/api.md, "emcon"). Each start of the core is in EMCON, and a
// release has two steps: `on=N` answers with a question (`prepare_id`, `confirm`) and changes nothing; the same
// call with that prepare_id and `confirm=Y` releases, or asks again with `changed` when the facts moved. `ok` is
// true in every one of these replies: only `emcon` says whether EMCON is on.
//
// In Practice traffic `emcon` and `emcon_cause` are the real station's (gale-key reads `emcon` before each key) and
// `practice_emcon` is the practice station's own, which is what F11 and the screens act on then.

import type { CoreReply } from './types';
import { modeWords, shownService } from './services';
import { safeText } from '../screens/rxlog/rx';
import { t } from '../sheet';

/** Is the station that answers (the practice station in training) in EMCON? null when the reply does not say. */
export function emconOf(r: CoreReply | null | undefined): boolean | null {
  const v = r?.training === true ? r.practice_emcon : r?.emcon;
  return typeof v === 'boolean' ? v : null;
}

/** EMCON is on because the station started again. The practice station starts out of EMCON, so never in training. */
export const emconByRestart = (r: CoreReply | null | undefined): boolean =>
  r?.training !== true && emconOf(r) === true && r?.emcon_cause === 'restart';

export interface EmconQuestion {
  prepareId: string;
  /** The facts moved after the y: this is the question again. */
  changed: boolean;
  /** What waits and what sends by itself, in words. */
  lines: string[];
}

/** Automatic senders that are no standing mode, so services.ts has no words for them. */
const OTHER_MODES: Record<string, string> = { acks: 'act.emcon.off.mode-acks', timed_sends: 'act.emcon.off.mode-timed' };

function modeText(m: unknown): string {
  const { mode, source, service } = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
  const id = String(mode ?? '');
  const words = Object.hasOwn(OTHER_MODES, id) ? t(OTHER_MODES[id]) : modeWords(id);
  return source === 'grant' && service ? t('keying.grant', { mode: words, service: shownService(safeText(service)) }) : words;
}

/** The question in an `emcon on=N` reply; null when the reply holds none, or one with a count missing. */
export function emconQuestion(r: CoreReply): EmconQuestion | null {
  const c = r.confirm as Record<string, unknown> | undefined;
  if (!r.ok || emconOf(r) !== true || typeof r.prepare_id !== 'string' || !r.prepare_id || !c || typeof c !== 'object') return null;
  const { waiting, queued, written, answers, timed, automatic } = c;
  if (![waiting, queued, written, answers, timed].every((n) => typeof n === 'number') || !Array.isArray(automatic)) return null;
  return {
    prepareId: r.prepare_id,
    changed: r.changed === true,
    lines: [
      waiting ? t('act.emcon.off.waiting', { n: Number(waiting), queued: Number(queued), written: Number(written) }) : t('act.emcon.off.none-wait'),
      ...(answers ? [t('act.emcon.off.answers', { n: Number(answers) })] : []),
      ...(timed ? [t('act.emcon.off.timed', { n: Number(timed) })] : []),
      automatic.length ? t('act.emcon.off.modes', { modes: automatic.map(modeText).join(', ') }) : t('act.emcon.off.no-modes'),
    ],
  };
}
