// TEMPORARY: every screen's words, in each row, so the base and the head can be compared.
import { act, cleanup, render, screen } from '@testing-library/react';
import { writeFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { App } from './App';
import { StubCore, StubTransport } from './core/stub';
import { SCREENS } from './screens';

const settle = () => act(async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 15)); });

it('dumps', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-05T12:00:00Z') });
  const out: Record<string, string[]> = {};
  for (const row of ['new:en', 'new:ste', 'classic:en']) {
    for (const layer of ['operate', 'station'] as const) {
      for (const s of SCREENS) {
        const core = new StubCore();
        core.settings.op.op['screen-profile'] = row;
        render(<App transport={new StubTransport(core, 0)} initial={{ screen: s.id, layer }} />);
        await settle();
        await settle();
        const lines: string[] = [];
        const walk = (el: Element) => {
          for (const a of ['title', 'placeholder', 'aria-label']) if (el.getAttribute(a)) lines.push(`@${a} ${el.getAttribute(a)}`);
          for (const c of Array.from(el.childNodes)) {
            if (c.nodeType === 3 && c.textContent?.trim()) lines.push(c.textContent.trim());
            else if (c.nodeType === 1) walk(c as Element);
          }
        };
        walk(screen.getByTestId('frame'));
        out[`${row} ${layer} ${s.id}`] = lines;
        cleanup();
      }
    }
  }
  expect(Object.keys(out).length).toBeGreaterThan(100);
  writeFileSync(process.env.DUMP_OUT!, JSON.stringify(out, null, 1));
}, 600_000);
