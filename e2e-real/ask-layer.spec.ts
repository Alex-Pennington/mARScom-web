// The question that GUIDE's Ask sends names the layer the operator is in (mARScom#108, point 4), on
// the real page and the real core.
//
// The far side, the Ask that the user installs himself (mARScom-ask), is not a program of the suite.
// Here it is a small listener that records each question the core posts to it and answers with no
// lines; it decides nothing, and every check below is on what the real core sent it. The core posts
// to its help runner (apps appliance/src/api_help.cpp help_ask: settings help-runner, locked in
// appliance.conf, default 127.0.0.1:7381, POST /ask; the body is help_ask.cpp build_question). The
// listener takes that default address, where an installed Ask listens; GALE_ASK_PORT names another
// port for a core started with --help-runner 127.0.0.1:<port>. A port already taken (an Ask that
// is really installed on this host) fails the test with the reason.
//
// What is checked: the first line of screen.lines is "Top of the screen: " and the word that the
// top bar's layer badge shows (data-testid="layer", data-text-id layer.operate or layer.station;
// web src/frame/parts.tsx), once in each layer (web src/frame/screen-snapshot.ts withLayer, used by
// src/screens/guide/Guide.tsx send). The word is read from the page, not written here. The prefix
// is the literal of withLayer: the snapshot carries no tag or id of the layer, only that line.
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { act, AIR_MS, fkey, open } from './core';

const PORT = Number(process.env.GALE_ASK_PORT ?? 7381);
type Asked = { question: string; screen: { id: string; lines: string[] } };

/** The listener in place of the user's Ask: it records what it is asked. */
async function listener(): Promise<{ asked: Asked[]; close: () => Promise<void> }> {
  const asked: Asked[] = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d.toString()));
    req.on('end', () => {
      if (req.method === 'POST' && req.url === '/ask') asked.push(JSON.parse(body) as Asked);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'answered', lines: [] }));
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', (e) => reject(new Error(`the listener in place of Ask cannot take 127.0.0.1:${PORT}: ${String(e)}`)));
    server.listen(PORT, '127.0.0.1', resolve);
  });
  expect((server.address() as AddressInfo).port).toBe(PORT);
  return { asked, close: () => new Promise<void>((r) => server.close(() => r())) };
}

/** In GUIDE, the Ask topic (the last topic: one to the left of the first), the question, Enter. */
async function ask(page: Page, question: string): Promise<void> {
  await page.keyboard.press(act('guide', 'topic-prev'));
  const field = page.getByTestId('guide-ask-input');
  await expect(field).toBeFocused();
  await page.keyboard.type(question);
  await page.keyboard.press(act('guide', 'ask-send'));
  await expect(page.getByTestId('guide-ask-question-text').last()).toHaveText(question);
}

test('Ask: the question starts with the layer the operator is in', async ({ page }) => {
  const ear = await listener();
  try {
    await open(page);
    const badge = page.getByTestId('layer');

    // Operate: the layer the page opens in.
    await expect(badge).toHaveAttribute('data-text-id', 'layer.operate');
    const operate = (await badge.textContent())!;
    await page.keyboard.press(fkey('guide'));
    await expect(page.getByTestId('guide-page').or(page.getByTestId('guide-ask-input')).first()).toBeVisible();
    await ask(page, 'WHICH KEY OPENS THE STATION BOOK');
    await expect.poll(() => ear.asked.length, { timeout: AIR_MS }).toBe(1);
    console.log(`[operate] ASKED: ${JSON.stringify(ear.asked[0].screen.lines.slice(0, 3))}`);
    expect(ear.asked[0].question).toBe('WHICH KEY OPENS THE STATION BOOK');
    expect(ear.asked[0].screen.lines[0]).toBe(`Top of the screen: ${operate}`);

    // Station setup: the layer key, then GUIDE again.
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await expect(badge).toHaveAttribute('data-text-id', 'layer.station');
    const station = (await badge.textContent())!;
    expect(station).not.toBe(operate);
    await page.keyboard.press(act('main', 'guide'));
    await expect(page.getByTestId('guide-page').or(page.getByTestId('guide-ask-input')).first()).toBeVisible();
    await ask(page, 'WHICH KEY OPENS THE STATION BOOK');
    await expect.poll(() => ear.asked.length, { timeout: AIR_MS }).toBe(2);
    console.log(`[station] ASKED: ${JSON.stringify(ear.asked[1].screen.lines.slice(0, 3))}`);
    expect(ear.asked[1].screen.lines[0]).toBe(`Top of the screen: ${station}`);
    // Only the first line names the layer: the rest is the screen as it was.
    expect(ear.asked[1].screen.lines.slice(1).some((l) => l.startsWith('Top of the screen:'))).toBe(false);
  } finally {
    await ear.close();
  }
});
