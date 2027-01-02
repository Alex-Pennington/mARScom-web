// Choice 6's payload mode step (e2e-roundtrip/payload-air.ts; docs/test-procedure.md, "Choice 6: payload modes on the
// air"). tools/payload_modes_leg.py runs the T3 test once per direction; its result goes in $GALE_RT_OUT/payload-air.json.
//   T3 payload modes: A's and B's kiosks through their relays (GALE_A_RELAY, GALE_B_RELAY). It keys radios: nothing here
//                     starts it, and agent_walk t1 never sets the relays or GALE_RT_PAYLOAD_STEP.
//   The walk's logic is judged by a T3 run on a real core; no test here answers in place of one.
import { join } from 'node:path';
import { createConnection } from 'node:net';
import { expect, test } from '@playwright/test';
import { KioskRelay, RelayUI } from './relay';
import {
  payloadModes, savePayload,
} from './payload-air';
import { lineApi, type Station } from './station';

test.use({ screenshot: 'off', video: 'off', trace: 'off' });

const env = (k: string, d = '') => process.env[k] || d;
const OUT = () => env('GALE_RT_OUT', join('test-results', 'roundtrip'));
const STEP = process.env.GALE_RT_PAYLOAD_STEP === '1';
const W = 60_000;

function selectedModes(selection: string, listed: string[]): string[] {
  const modes = selection.split(',');
  const unlisted = modes.find((mode) => !listed.includes(mode));
  if (unlisted !== undefined) throw new Error(`services_list does not offer payload mode ${unlisted || '(empty)'}`);
  return modes;
}

async function controllerStatus(path: string): Promise<{
  heard?: Record<string, unknown>[];
  radios?: Record<string, unknown>[];
  send_channel?: Record<string, string>;
}> {
  const reply = await new Promise<string>((resolve, reject) => {
    const socket = createConnection(path);
    socket.setEncoding('utf8');
    socket.setTimeout(15_000, () => socket.destroy(new Error('controller status timed out')));
    socket.once('error', reject);
    socket.once('connect', () => socket.write('{"cmd":"status"}\n'));
    let response = '';
    socket.on('data', (chunk) => {
      response += chunk;
      const end = response.indexOf('\n');
      if (end >= 0) {
        socket.destroy();
        resolve(response.slice(0, end));
      }
    });
    socket.once('close', () => reject(new Error('controller closed before replying')));
  });
  return JSON.parse(reply);
}

async function heardByDigest(path: string, service: string, sha: string): Promise<Record<string, unknown> | undefined> {
  const status = await controllerStatus(path);
  return status.heard?.find((row) => row.sha256 === sha && row.service === service && Number(row.delivered) > 0);
}

test('T3 payload modes: A keys each payload mode of its table to B, and B decodes each, byte for byte', async () => {
  test.skip(!STEP || !process.env.GALE_A_RELAY || !process.env.GALE_B_RELAY, 'T3 only: GALE_RT_PAYLOAD_STEP and both relays');
  test.setTimeout(30 * 60_000);
  const node = (n: 'A' | 'B') => ({ name: env(`GALE_${n}`, env(`GALE_${n}_ADDR`)), addr: env(`GALE_${n}_ADDR`), url: env(`GALE_${n}_URL`), api: Number(env(`GALE_${n}_API`)) });
  const [A, B] = [node('A'), node('B')];
  const service = env('GALE_RT_SERVICE');
  const relays = [await KioskRelay.connect(process.env.GALE_A_RELAY!), await KioskRelay.connect(process.env.GALE_B_RELAY!)];
  try {
    const a: Station = { name: A.name, addr: A.addr, ui: new RelayUI(await relays[0].attach(new URL(A.url).origin)), api: lineApi(A.name, A.api) };
    const b: Station = { name: B.name, addr: B.addr, ui: new RelayUI(await relays[1].attach(new URL(B.url).origin)), api: lineApi(B.name, B.api) };
    const list = await a.api.call('services_list');
    const listed = (list.services as { service: string; payload_modes?: string[] }[]).find((r) => r.service === service)?.payload_modes ?? [];
    const modes = selectedModes(env('GALE_RT_PAYLOAD_MODES'), listed);
    const ctl = env('GALE_RT_PAYLOAD_RX_CTL');
    const tx = env('GALE_RT_PAYLOAD_TX_CTL');
    const channel = env('GALE_RT_PAYLOAD_CHANNEL');
    if (!ctl || !tx || !channel) throw new Error('payload modes require the LQA choice and both controller sockets');
    // A schedule or a scanner cue can move a radio during a long walk.
    const checkChannel = async () => {
      const pair = await Promise.all([controllerStatus(tx), controllerStatus(ctl)]);
      if (!pair.every((s) => s.send_channel?.[service] === channel &&
        s.radios?.some((r) => r.transmit && r.service === service && r.radioChannel === channel))) {
        throw new Error('both radios must still be on the LQA choice before sending');
      }
    };
    const r = await payloadModes(a, b, modes, W, join(OUT(), 'payload-air'), undefined,
      (sha) => heardByDigest(ctl, service, sha), checkChannel);
    savePayload(OUT(), 'payload-air', r);
    expect(r.steps.filter((s) => !s.ok).map((s) => s.name)).toEqual([]);
  } finally {
    for (const relay of relays) await relay.close();
  }
});
