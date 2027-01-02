// Only Confirmer.yes opens the keyboard y (core/yes.ts): no other source calls withYes.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('a send call made without a keyboard y is refused at the send (api.ts sendGate)', () => {
  it('only Confirmer.yes opens a y (a source check)', () => {
    const SRC = join(__dirname, '..');
    const users: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && /withYes\s*\(/.test(readFileSync(p, 'utf8'))) users.push(relative(SRC, p));
      }
    };
    walk(SRC);
    expect(users.sort()).toEqual(['confirm/controller.ts']);
  });
});
