// RESENDS, Parts asked for again (spec gale-term-mm-bbs-screens.md v1.2, RESENDS; gale-term
// draw_resends as built; docs/api.md parts_queue). A Station screen (spec section 8).
//
// The pooled resend queue: one row per request a station sent for parts of a long tape or
// bundle, open ones first. Line 3 is the core's summary. Below the list: the requests whose
// signature can't be checked (unchecked.ts); they are not rows and nothing sends them. They are
// selected after the rows, and d drops one after the same question.
// Enter opens the message the row is about. s sends
// the selected row, A every eligible row, d drops the selected row: each asks one question,
// keyboard y only (acts.ts). w picks when a send goes: now, or at the next net slot. The list
// is read again after every act (one send can clear other rows: pooling), on g, and when the
// core's counters or EMCON move. The selection is the operator's, by request id.
//
// Services (greybeard-ale roadmap #18, stage 1; the core's docs/api.md, "Services"): a resend goes
// in the service of the station that asked: its address book entry's, else the operator's pick in
// the Service box above the list (shown when the station sends in more than one service), else
// the one service the station sends in (compose/service.ts). The list names each row's service,
// the question names it, and parts_queue_send carries it.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useActions, useFrame, type Action } from '../../state/context';
import css from '../../frame/frame.module.css';
import { moveActions, refreshKey, selectionGone } from '../msg/common';
import { MsgList, useRemembered, type Column } from '../msg/MsgList';
import type { CoreReply } from '../../core/types';
import { askDrop, askResend, askResendAll, DROPPABLE, emconNow, QUEUE_READ, type ResendRow, type ServiceOf, type When } from './acts';
import { choiceText, sendable, serviceChoice } from '../compose/service';
import { listsRead, useServiceLists } from '../compose/lists';
import { keyDef } from '../bbs/keydef';
import { fmt, layoutOf, t, tt } from '../../sheet';
import { shownService } from '../../core/services';
import { emconOf } from '../../core/emcon';
import { dropRow, selectionOf, uncheckedLines, uncheckedMore, uncheckedRows } from './unchecked';

/** Row states, plain words first and the core's word second. */
const RESEND_STATES = ['WAIT', 'HELD-EMCON', 'FLAGGED', 'HELD-NET', 'SENT', 'DROPPED'];

export function resendStateText(s: string | undefined, training = false): string {
  const k = String(s ?? '?').toUpperCase();
  const tag = k === 'HELD-EMCON' && training ? `${k}-practice` : k;
  return RESEND_STATES.includes(k) ? t('resends.state-text', { word: t(`resends.state.${tag}`), state: k }) : k;
}

/** How long ago a station asked: 45s, 12m, 3h, 2d (gale-term age_text). */
export function ageText(v: unknown): string {
  const s = Number(v);
  if (!Number.isFinite(s) || s < 0) return t('bbs-value.none');
  return s >= 86400 ? fmt('resends-age-d', { n: Math.floor(s / 86400) }) : s >= 3600 ? fmt('resends-age-h', { n: Math.floor(s / 3600) }) : s >= 60 ? fmt('resends-age-m', { n: Math.floor(s / 60) }) : fmt('resends-age-s', { n: Math.floor(s) });
}

type Shown = ResendRow & { id: string };

/** The list's columns, by id: what each shows. Which, and in what order, is the sheet's layout (resends.columns). */
const CELLS: Record<string, Pick<Column<Shown>, 'cell' | 'right'>> = {
  message: { cell: (r) => r.title || `${r.kind ?? ''} ${r.tag ?? ''}` },
  station: { cell: (r) => r.station ?? t('resends.unknown') },
  parts: { cell: (r) => r.parts ?? '' },
  asked: { cell: (r) => ageText(r.age_s), right: true },
  state: { cell: (r) => resendStateText(r.state) },
  request: { cell: (r) => r.request },
};

export function Resends() {
  const { api, ask, dispatch, state, say, questionOpen } = useFrame();
  const [selId, setSelId] = useRemembered<string | null>('resends.sel', null);
  const [when, setWhen] = useRemembered<When>('resends.when', { when: 'NOW', net: '' });
  const [q, setQ] = useState<CoreReply | null>(null);
  const [rows, setRows] = useState<Shown[] | null>(null);
  const [error, setError] = useState('');
  /** The operator's pick, for stations the address book does not hold. */
  const [picked, setPicked] = useState('');
  const lists = useServiceLists(api);
  const live = useRef(true);
  const netRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await api.parts_queue(QUEUE_READ);
    if (!live.current) return;
    if (!r.ok) {
      setError(t('resends.unread', { why: String(r.error ?? t('bbs.no-reply')) }));
      setRows((old) => old ?? []);
      return;
    }
    setError('');
    setQ(r);
    const got = Array.isArray(r.rows) ? (r.rows as ResendRow[]).filter((x) => x && typeof x.request === 'string' && x.request) : [];
    setRows(got.map((x) => ({ ...x, id: x.request })));
  }, [api]);

  const st = state.status;
  const key = `${refreshKey(state)}|${String(emconOf(st))}`;
  useEffect(() => {
    live.current = true;
    void load();
    return () => {
      live.current = false;
    };
  }, [load, key]);

  const shown = rows ?? [];
  const unchecked = uncheckedRows(q);
  const { ids, sel, row: cur, unproven } = selectionOf(shown, unchecked, selId);
  const select = (i: number) => setSelId(ids[i] ?? null);
  const pickedLine = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    pickedLine.current?.scrollIntoView?.({ block: 'nearest' });
  }, [unproven?.request]);
  useEffect(() => {
    if (rows !== null && selectionGone(selId, ids.map((id) => ({ id })))) setSelId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, selId]);
  const after = () => void load();
  const none = () => say(t('resends.pick-request'), true);
  const open = (i: number) => {
    const x = shown[i];
    if (!x) return;
    if (x.message) dispatch({ type: 'open', screen: 'MSG-VIEW', msg: x.message });
    else say(t('resends.no-message', { request: x.request }), true);
  };
  const emconOn = when.when === 'NOW' && (q?.emcon === true || emconOf(st) === true);
  // The service a resend to a station goes in: its request message's, which its address book entry
  // may not contradict; else that entry's, else the pick, else the one service this station sends in.
  // Never assumed.
  const read = listsRead(lists);
  const canSend = sendable(lists.services ?? []);
  const serviceOf: ServiceOf = (station, came) => {
    if (!listsRead(lists)) return { why: t('resends.loading') };
    const c = serviceChoice(station, came || picked, lists.book, lists.services);
    const notHeld = lists.book === null ? t('resends.book-unread') : t('resends.not-held', { station: station || t('resends.unknown') });
    if (c.kind === 'mixed') return { why: t('resends.mixed', { station, services: c.services.map(shownService).join(', ') }) };
    if (c.kind === 'none') return { why: t(c.canPick ? 'resends.none-pick' : 'resends.none-no-service', { notHeld }) };
    if (!came) return { service: c.service, text: choiceText(c, lists.services, notHeld) };
    if (c.service !== came) return { why: t('resends-acts.two-services', { stations: station, services: [came, c.service].map(shownService).join(', ') }) };
    return { service: came, text: t('resends-acts.service-of-message', { name: lists.services.find((x) => x.service === came)?.name ?? came }) };
  };
  /** A row's service as the list shows it. */
  const serviceCell = (r: Shown): string => {
    if (!listsRead(lists)) return t('resends.cell-loading');
    const c = serviceChoice(String(r.station ?? ''), picked, lists.book, lists.services);
    if (c.kind === 'mixed') return t('resends.cell-mixed');
    if (c.kind === 'none') return t(c.canPick ? 'resends.cell-pick' : 'resends.unknown');
    const name = lists.services.find((x) => x.service === c.service)?.name ?? c.service;
    return c.kind === 'pick' ? t('resends.cell-picked', { name }) : name;
  };
  const stateCell = (r: Shown): string => resendStateText(r.state, state.training);
  const cellOf: Record<string, Pick<Column<Shown>, 'cell' | 'right'>> = { ...CELLS, state: { cell: stateCell }, service: { cell: serviceCell } };
  const columns: Column<Shown>[] = layoutOf('resends.columns').map((c) => ({ head: t(`resends.col.${c}`), ...cellOf[c] }));

  const actions: Action[] = [
    { ...keyDef('resends', 'read'), run: () => (cur ? open(sel) : unproven ? say(t('resends.no-message', { request: unproven.request }), true) : none()) },
    {
      ...keyDef('resends', 'send'), changes: true,
      run: () => {
        if (unproven) return say(t('resends.unchecked.no-send', { request: unproven.request }), true);
        if (!cur) return none();
        if (!['WAIT', 'HELD-EMCON', 'FLAGGED'].includes(String(cur.state))) return say(t('resends.nothing-to-send', { request: cur.request, state: resendStateText(cur.state, state.training) }), true);
        if (emconOn) return say(t('resends-acts.not-sent', { why: emconNow(state.training) }), true);
        askResend(ask, api, cur, when, after, serviceOf);
      },
    },
    {
      ...keyDef('resends', 'send-all'), changes: true,
      run: () => (emconOn ? say(t('resends-acts.not-sent', { why: emconNow(state.training) }), true) : askResendAll(ask, api, when, after, serviceOf)),
    },
    {
      ...keyDef('resends', 'drop'), changes: true,
      run: () => {
        if (unproven) return askDrop(ask, api, dropRow(unproven), after);
        if (!cur) return none();
        if (!(DROPPABLE as readonly string[]).includes(String(cur.state))) return say(t('resends.nothing-to-drop', { request: cur.request, state: resendStateText(cur.state, state.training) }), true);
        askDrop(ask, api, cur, after);
      },
    },
    {
      ...keyDef('resends', when.when === 'NOW' ? 'when-now' : 'when-net'),
      run: () => {
        const next: When = when.when === 'NOW' ? { when: 'NET', net: when.net } : { when: 'NOW', net: when.net };
        setWhen(next);
        say(next.when === 'NOW' ? t('resends.sends-now') : t('resends.sends-held', { net: next.net || t('resends.next-to-sit') }));
      },
    },
    { ...keyDef('resends', 'again'), run: after },
    { ...keyDef('resends', 'back'), run: () => dispatch({ type: 'back' }) },
    ...moveActions(sel, ids.length, select),
  ];
  useActions(actions);

  return (
    <section className={state.link === 'up' ? css.screen : `${css.screen} ${css.stale}`} data-testid="screen-RESENDS">
      <h1 data-testid="resends-title" className={css.h1} {...tt('resends-title')} />
      <div className={css.bar} data-testid="resends-summary">
        <span data-testid="resends-summary-text" data-text-id={q?.summary ? 'core' : undefined}>{String(q?.summary ?? t('resends-summary-text'))}</span>
        {(q?.emcon === true || emconOf(st) === true) && <span data-testid="resends-emcon" className={css.errorText} {...tt(state.training ? 'resends-emcon-practice' : 'resends-emcon')} />}
      </div>
      <div className={css.bar}>
        <span data-testid="resends-when" {...tt(when.when === 'NOW' ? 'resends-when.now' : 'resends-when.net')} />
        {when.when === 'NET' && (
          <label data-text-id="resends-net-label" data-testid="resends-net-label">
            {t('resends-net-label')}{' '}
            <input ref={netRef} className={css.filter} data-testid="resends-net" value={when.net} placeholder={t('resends-net.placeholder')} spellCheck={false} autoComplete="off"
              onChange={(e) => setWhen({ when: 'NET', net: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())} />
          </label>
        )}
        {read && canSend.length > 1 && (
          <label data-text-id="resends-service-label" data-testid="resends-service-label">
            {t('resends-service-label')}{' '}
            <select className={css.filter} data-testid="resends-service" value={picked} onChange={(e) => setPicked(e.target.value)}
              onFocus={() => dispatch({ type: 'hover', help: t('resends-service.help') })}>
              <option value="" {...tt('resends-service.pick')} />
              {canSend.map((x) => <option key={x.service} value={x.service}>{x.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {error && <p className={css.errorText} data-testid="list-error">{error}</p>}
      {rows === null ? <p data-testid="resends-reading" className={css.dim} {...tt('resends-reading')} /> : (
        <MsgList testid="resends" rows={shown} columns={columns} sel={sel < shown.length ? sel : -1} onSelect={select} onOpen={open} empty={t(unchecked.length ? 'resends.empty-unchecked' : 'resends.empty')} />
      )}
      {unchecked.length > 0 && (
        <div data-testid="resends-unchecked">
          <p className={css.errorText} data-testid="resends-unchecked-head" {...tt('resends.unchecked.head')} />
          {unchecked.map((x) => {
            const [asks, why] = uncheckedLines(x);
            const on = x.request === unproven?.request;
            return (
              <p key={x.request} ref={on ? pickedLine : undefined} data-testid="resends-unchecked-row" data-id={x.request}
                className={on ? css.selRow : undefined} data-selected={on ? 'true' : 'false'} onClick={() => !questionOpen && setSelId(x.request)}>
                <span data-testid="resends-unchecked-asks" {...asks} /> <span data-testid="resends-unchecked-why" {...why} />
              </p>
            );
          })}
          {uncheckedMore(q) > 0 && <p data-testid="resends-unchecked-more" {...tt('resends.unchecked.more', { n: uncheckedMore(q) })} />}
        </div>
      )}
    </section>
  );
}
