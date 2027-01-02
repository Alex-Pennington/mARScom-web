import { expect, type Page } from '@playwright/test';
import { API, line } from './core';

type Frame = Record<string, unknown>;

// Passive observation only. Match requests and replies by rid on the SAME socket.
// Take a fresh checkpoint before the action, so a previous read cannot satisfy it.
export function observe(page: Page) {
  const calls: { request: Frame; reply?: Frame }[] = [];
  page.on('websocket', (socket) => {
    if (!socket.url().endsWith('/ws')) return;
    const pending = new Map<string, typeof calls[number]>();
    socket.on('framesent', ({ payload }) => {
      const request = JSON.parse(payload.toString()) as Frame;
      const call = { request };
      pending.set(String(request.rid), call);
      calls.push(call);
    });
    socket.on('framereceived', ({ payload }) => {
      const reply = JSON.parse(payload.toString()) as Frame;
      const rid = String(reply.rid);
      const call = pending.get(rid);
      if (!call) return;
      call.reply = reply;
      pending.delete(rid);
    });
  });
  return () => {
    const first = calls.length;
    return async (cmd: string, fields: Frame = {}, ok = true) => {
      const match = () => calls.slice(first).find(({ request }) => request.cmd === cmd &&
        Object.entries(fields).every(([k, v]) => String(request[k]) === String(v)));
      await expect.poll(() => match()?.reply?.ok, { message: `core reply to ${cmd} ${JSON.stringify(fields)}` }).toBe(ok);
      return match()!.reply!;
    };
  };
}

export async function read(cmd: string, fields: Record<string, string> = {}) {
  const reply = await line(API, { cmd, ...fields });
  expect(reply.ok, `${cmd} ${String(reply.error ?? '')}`).toBe(true);
  return reply;
}
