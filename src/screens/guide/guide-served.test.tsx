// GUIDE says under its heading when the page is not the Simplified Technical English one that was asked for.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { StubCore, StubTransport } from '../../core/stub';
import { applyScreenRow, lang, setLang, setProfile, t } from '../../sheet';
import { forgetRemembered } from '../msg/MsgList';

const FALLBACK: Record<string, string> = { tag: 'guide-served.fallback', words: 'This page is not available in Simplified Technical English. This is the English page.' };
const STALE = 'The English page is newer than the Simplified Technical English text. This is the English page.';

describe.each(['en', 'ste'])('guide language line, new:%s', (row) => {
  afterEach(() => {
    cleanup();
    forgetRemembered();
    setProfile(null);
    setLang(null);
  });

  async function open(change: (core: StubCore) => void) {
    applyScreenRow(`new:${row}`);
    const core = new StubCore();
    core.settings.op.op['screen-profile'] = `new:${row}`;
    change(core);
    render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MSG-INBOX' }} />);
    await waitFor(() => expect(lang()).toBe(row));
    fireEvent.keyDown(window, { key: '?' });
    await screen.findByTestId('guide-page');
  }
  const line = () => screen.queryByTestId('guide-served')?.textContent ?? null;
  const older = (core: StubCore) => {
    const real = core.handle.bind(core);
    core.handle = (req) => {
      const r = { ...real(req) } as Record<string, unknown>;
      if (req.cmd.startsWith('guide_')) for (const m of ['language', 'fallback', 'stale']) delete r[m];
      return r as ReturnType<typeof real>;
    };
  };

  it('a page served as asked: no line', async () => {
    await open(() => undefined);
    expect(line()).toBeNull();
  });

  it('a page edited on the box: the English page is newer', async () => {
    await open((core) => void core.handle({ cmd: 'guide_page_put', text: 'PAGE MSG-INBOX\nTITLE Practice heading\nSCREENS MSG-INBOX\nBEGIN_TEXT\nPractice body.\nEND\n' }));
    expect(line()).toBe(row === 'ste' ? STALE : null);
    if (row === 'ste') expect(line()).toBe(t('guide-served.stale'));
  });

  it('an older server: the line shows only when STE was asked for', async () => {
    await open(older);
    expect(line()).toBe(row === 'ste' ? FALLBACK.words : null);
    if (row === 'ste') expect(line()).toBe(t(FALLBACK.tag));
  });
});
