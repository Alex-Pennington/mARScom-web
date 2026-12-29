// The addresses of src/core/address-cases.json asked of a real core: the answers the stub core is held to
// (src/core/stub-addresses.test.ts). compose_check only reads; the book entries are removed at the end. Nothing is
// sent.
import { expect, test } from '@playwright/test';
import { answer, BOOK, CASES, checkRequest } from '../src/core/address-cases';
import { API, line } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

const added: string[] = [];
test.beforeAll(async () => {
  for (const entry of BOOK) {
    expect((await line(API, { cmd: 'book_get', name: entry.name })).ok, `${entry.name} is in the book already`).toBe(false);
    const put = await line(API, { cmd: 'book_put', ...entry });
    expect(put.ok, `${entry.name}: ${String(put.error)}`).toBe(true);
    added.push(entry.name);
  }
});
test.afterAll(async () => {
  for (const name of added) await line(API, { cmd: 'book_remove', name });
});

test('the real core answers each address as the stub core does', async () => {
  const got = [];
  for (const c of CASES) got.push({ ...c, ...answer(await line(API, checkRequest(c))) });
  expect(got).toEqual(CASES);
});
