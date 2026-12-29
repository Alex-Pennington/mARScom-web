// The requests of address-cases.json, the same for the stub core and a real one.
import cases from './address-cases.json' with { type: 'json' };

export type AddressCase = (typeof cases.cases)[number] & { template?: string; routing?: string; line?: string; target?: string };
export const BOOK = cases.book as { name: string; call?: string; ri?: string; kind?: string; members?: string; service: string }[];
export const CASES: AddressCase[] = cases.cases;

/** To fills the routing line and the TO line, as COMPOSE does; PLAIN has the station alone. */
export function checkRequest(c: AddressCase): Record<string, string> & { cmd: string } {
  const req = { cmd: 'compose_check', service: cases.service, template: c.template ?? 'GENADMIN_SIMPLE' };
  if (req.template === 'PLAIN') return { ...req, to_station: c.to, text: '5' };
  return { ...req, routing: c.routing ?? c.to, to: c.line ?? c.to, subj: 'S', remarks: '5' };
}

/** What a reply says of an address: whether it may go, and where. */
export function answer(r: Record<string, unknown>): { ready: boolean; target?: string } {
  return r.ready === true ? { ready: true, target: (r.to_targets as string[])[0] } : { ready: false };
}
