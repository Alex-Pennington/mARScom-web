// Radio silence while Practice traffic is on (Alex, 2026-12-24: F11 stays for the practice copy, and the screen
// says clearly that the real station is not silenced). The core answers `emcon` and `status` from the practice
// station then, and only training_status `real` speaks for the real one (docs/api.md, Training).

import type { CoreReply } from '../../core/types';
import { profile } from '../../sheet';

/** Say radio silence as the practice copy's. Only the new profile has the words. */
export const practiceWords = (training: boolean): boolean => training && profile() === 'new';

/** The real station's radio silence from a training_status reply; null when the reply does not say. */
export function realEmconOf(r: CoreReply): boolean | null {
  const real = r.ok && r.real && typeof r.real === 'object' ? (r.real as { emcon?: unknown }).emcon : undefined;
  return typeof real === 'boolean' ? real : null;
}
