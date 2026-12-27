// MAIN's ALE link line (stage 4; greybeard-ale docs/ale-link.md, "MAIN's link line"): the operator is
// alerted on the start screen when an ALE link comes up and when it ends (the last call), for a call this station
// placed and for one it answered. MIL-STD-188-141B Appendix A, A.5.5.3.4: the calling station "shall
// alert its operator that a correct response has been received ... [and] enter the linked state",
// and the called station "shall enter the linked state with the calling station ... [and] alert the
// operator". A.5.5.3.5 ends the link (TWAS, or Twa for an idle link) and returns the station to the
// available state. JITC's 141B conformance test procedure checks both in Subtest 35, Protocols
// (Table C-35.1 steps 5 and 6; requirements matrix references 135 and 136).
//
// Read from the core's ale_calls only, as BOOK reads it (core/ale.ts aleView): `linked` for each link
// now, `calls` for a call placed here (calling, waiting, or ended or failed at `at`), and `answers` for
// a call to this station that was answered and then ended (released or failed at `at`). Pure, so the
// tests read it without a screen. Labels and addresses only: the core sends no frequency.

import { clockText, type AleView } from '../../core/ale';
import { t } from '../../sheet';
import { shownService } from '../../core/services';

export type LinkTone = 'up' | 'calling' | 'ended' | 'none';

export interface LinkRow {
  text: string;
  tone: LinkTone;
  testid: 'main-ale-up' | 'main-ale-calling' | 'main-last-call';
}

/** The words that open each line: T1 and the ALE leg read MAIN's text by them (tools/agent_walk.py). Read from the sheet on use. */
export const LINK_WORDS = {
  get up() { return t('main-ale-up.lead'); },
  get calling() { return t('main-ale-calling.lead'); },
};

/** Who placed the call, as BOOK says it: a call placed here (caller), or a call to this station it answered (called). */
export const roleWords = (role: string): string => t(role === 'called' ? 'main-ale-role.called' : 'main-ale-role.caller');

const where = (channel: string, service: string): string => t('main-ale-where', { channel: channel || t('compose-unknown'), service: shownService(service) || t('compose-unknown') });

/**
 * The live lines, from ale_calls: each link now ("ALE link up: <peer> (this station called) on <channel>
 * (<service>) since <time>") and each call placed here still calling or waiting.
 */
export function linkRows(v: AleView): LinkRow[] {
  const rows: LinkRow[] = v.linked.map((l) => ({
    text: t('main-ale-up', { lead: LINK_WORDS.up, peer: l.to, role: roleWords(l.role), where: where(l.channel, l.service), since: l.since ? t('main-ale-up.since', { time: clockText(l.since) }) : '' }),
    tone: 'up', testid: 'main-ale-up',
  }));
  for (const c of v.calls) {
    if (c.state === 'calling') rows.push({ text: t('main-ale-calling', { lead: LINK_WORDS.calling, peer: c.to, role: roleWords('caller'), where: where(c.channel, c.service) }), tone: 'calling', testid: 'main-ale-calling' });
    if (c.state === 'waiting') rows.push({ text: t('main-ale-calling.waiting', { lead: LINK_WORDS.calling, peer: c.to, role: roleWords('caller'), why: c.why ? t('main-ale-why', { why: c.why }) : '' }), tone: 'calling', testid: 'main-ale-calling' });
  }
  return rows;
}

interface LastCall { peer: string; role: string; channel: string; service: string; at: string; why: string; order: string }

/**
 * The newest call that is neither calling nor waiting, placed here (calls) or to this station (answers), by its time: a
 * call placed here by the time of its end, else the time it was placed; an answer by its time. null when there is none.
 */
export function newestCall(v: AleView): LastCall | null {
  const all: LastCall[] = [
    ...v.calls.filter((c) => c.state !== 'calling' && c.state !== 'waiting').map((c) => ({
      peer: c.to, role: 'caller', channel: c.channel, service: c.service, at: c.at || c.placed, why: c.why, order: c.at || c.placed,
    })),
    ...v.answers.map((x) => ({ peer: x.from, role: 'called', channel: x.channel, service: x.service, at: x.at, why: x.why, order: x.at })),
  ];
  // ISO 8601 UTC from the one controller: text order is time order. A row with no time sorts last.
  return all.reduce<LastCall | null>((best, e) => (best === null || e.order > best.order ? e : best), null);
}

/**
 * The Call panel's lines (the link is on the status strip too: PLAN.md, Phase 5, MAIN B): the live lines, and, with none calling, "Last call: <peer> (<role>) on <channel> (<service>) at <time>:
 * <why>" or "Last call: none". Live rows use linked.to, the
 * controller's mapped station label, even when the call used a different service address.
 */
export function callRows(v: AleView): LinkRow[] {
  if (!v.ok) return [{ text: t('main-last-call.why', { why: v.why }), tone: 'none', testid: 'main-last-call' }];
  const rows = linkRows(v);
  if (rows.some((r) => r.tone === 'calling')) return rows;
  const last = newestCall(v);
  if (last) {
    return [...rows, {
      text: t('main-last-call', {
        peer: last.peer, role: roleWords(last.role), where: where(last.channel, last.service),
        at: last.at ? t('main-ale-end.at', { time: clockText(last.at) }) : '', why: last.why ? t('main-ale-why', { why: last.why }) : '',
      }),
      tone: 'ended', testid: 'main-last-call',
    }];
  }
  if (rows.length) return rows;
  return [{ text: v.none ? t('main-last-call.no-control', { why: v.none }) : t('main-last-call.none'), tone: 'none', testid: 'main-last-call' }];
}
