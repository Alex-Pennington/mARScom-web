// The client's reading of the guide reply members: the cases of Contracts v1/guide-vectors.json.
import { describe, expect, it } from 'vitest';
import { servedNote } from './served';

const page = { id: 'MAIN' };
const profileSte = (profile: string, language?: string) => (language ?? profile.split(':')[1]) === 'ste';

describe('guide reply members', () => {
  it.each([
    ['older-server-asked-ste', 'new:en', 'ste', 'fallback'],
    ['older-server-profile-ste', 'new:ste', undefined, 'fallback'],
    ['older-server-asked-en', 'new:en', undefined, null],
  ] as const)('absent: %s', (_name, profile, language, want) => {
    expect(servedNote({ ok: true, page }, profileSte(profile, language))).toBe(want);
  });

  it.each([
    ['embedded-en', { language: 'en', fallback: false, stale: false }, null],
    ['embedded-ste', { language: 'ste', fallback: false, stale: false }, null],
    ['fallback-no-ste-card', { language: 'en', fallback: true, stale: false }, 'fallback'],
    ['fallback-stale-mark', { language: 'en', fallback: true, stale: true }, 'stale'],
  ] as const)('served: %s', (_name, members, want) => {
    expect(servedNote({ ok: true, page, ...members }, true)).toBe(want);
  });

  it('a reply with no page, or one that failed, says nothing', () => {
    expect(servedNote({ ok: true, fallback: true }, true)).toBeNull();
    expect(servedNote({ ok: false, page, fallback: true }, true)).toBeNull();
    expect(servedNote(null, true)).toBeNull();
  });
});
