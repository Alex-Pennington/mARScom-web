// What the station-unit walks share (units-*.spec.ts). They run on station-units.py: the real core with the real
// station controller, scanner, decoder and tuner service, where only the radio hardware and the air are simulated.
import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { API, PEER, PEER_API, act, fkey, line, open, screenKey, words } from './core';

/** Every file of these walks: only on station-units.py. Anywhere else it is a failure to run, not a pass. */
export function unitsOnly(): void {
  test.skip(process.env.GALE_REAL_MODE !== 'units', 'needs the station programs: run it with e2e-real/station-units.py');
  // The made air runs at its real speed: a call and its recording keep the scanner on one window.
  // This is a limit for waiting. It is not a result: these walks measure no time.
  test.describe.configure({ timeout: 120_000 });
}

export type Row = Record<string, unknown>;
/** A read of this station's core that must succeed. */
export async function core(cmd: string, fields: Record<string, string> = {}, port = API): Promise<Row> {
  const r = await line(port, { cmd, ...fields });
  expect(r.ok, `${cmd}: ${String(r.error ?? '')}`).toBe(true);
  return r;
}

export const at = (page: Page, id: string) => expect(page.getByTestId('screen-id')).toHaveText(id);

/** A Station screen of this station, opened by its keys. */
export async function station(page: Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey(id));
  await at(page, id);
}

/** A Station screen of the other station: a radio head with no scanner and no tuner. */
export async function headStation(page: Page, id: string): Promise<void> {
  // The built page asks for one fixed address. Its socket goes to the core that served the page, as the two-station
  // round trip does it (e2e-roundtrip/station.ts). Nothing in the messages is changed.
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const to = new WebSocket(`${process.env.GALE_PEER_URL!.replace(/^http/, 'ws')}/ws`);
    const early: string[] = [];
    to.onopen = () => { for (const m of early.splice(0)) to.send(m); };
    to.onmessage = (m) => ws.send(String(m.data));
    to.onclose = () => ws.close();
    ws.onMessage((m) => (to.readyState === WebSocket.OPEN ? to.send(m.toString()) : void early.push(m.toString())));
    ws.onClose(() => to.close());
  });
  await page.goto(process.env.GALE_PEER_URL!);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('station')).toHaveText(PEER);
  // Its data disk is not there (station-units.py), so the first screen is NO-DATA. The operator goes on.
  await at(page, 'NO-DATA');
  await page.keyboard.press(act('radio-NO-DATA', 'go-on'));
  await at(page, 'MAIN');
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey(id));
  await at(page, id);
}
export const head = (cmd: string, fields: Record<string, string> = {}) => core(cmd, fields, PEER_API);

/** This station's core started again, as after a power cut. It is in EMCON then, and sends nothing. */
export function restartCore(): void {
  execFileSync('systemctl', ['--user', 'restart', `${process.env.GALE_UNITS}a-core.service`]);
}

/** A key of a screen of sheets/new/radio.json. */
export const press = (page: Page, screen: string, name: string) => page.keyboard.press(act(`radio-${screen}`, name));
export const help = (page: Page) => page.getByTestId('help-line');
/** A number that reads like a dial, or a unit of frequency. */
export const DIAL = /\b\d{3,5}\.\d{1,3}\b|[kM]?Hz\b/;

/** A program of this station stops answering while `body` runs, and goes on after it. */
export async function frozen(program: 'rx' | 'scan' | 'tuner', body: () => Promise<void>): Promise<void> {
  const unit = `${process.env.GALE_UNITS}a-${program}.service`;
  const kill = (s: string) => execFileSync('systemctl', ['--user', 'kill', '-s', s, unit]);
  kill('STOP');
  try {
    await body();
  } finally {
    kill('CONT');
  }
}

/** How long the signals take to come, be recorded and be decoded: the made air runs at its real speed. */
export const DECODE_MS = 200_000;
/** The first recording that is closed, decoded and in the receive log, and the newest one. */
export async function recorded(): Promise<{ capture: Row; lines: Row[] }> {
  let capture: Row | undefined;
  let lines: Row[] = [];
  await expect.poll(async () => {
    const caps = (await core('captures_list')).captures as Row[];
    capture = caps.find((c) => c.open === false && Number(c.payloads) > 0);
    lines = (await core('rx_log')).lines as Row[];
    return capture !== undefined && lines.some((l) => l.result === 'real');
  }, { timeout: DECODE_MS, intervals: [1000], message: 'a recording of the made signal, decoded and checked' }).toBe(true);
  return { capture: capture!, lines };
}
