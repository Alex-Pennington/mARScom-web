import { PowerLine } from './frame/PowerLine';
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { changeInWork, makeApi } from './core/api';
import { BUILD_LOOK_MS, loadedFor, loadOnce, MINE, newBuild } from './core/build';
import { emconOf } from './core/emcon';
import { TrainingWatch } from './core/training';
import type { Power, Transport } from './core/types';
import { FrameContext, type Action, type FrameCtx, type Keypress } from './state/context';
import { frameReducer, initialFrame, type FrameAction, type FrameState } from './state/frame';
import { Confirmer, type ConfirmSpec, type EmconRefusal, type OpenConfirm } from './confirm/controller';
import { Question } from './confirm/ConfirmPanel';
import { withBarEnd } from './frame/bar-end';
import { ActionBar, FKeyBar, HelpLine, KeyRail, StatusStrip, TitleBar } from './frame/parts';
import { askEmcon } from './screens/settings/acts';
import { realEmconOf } from './screens/settings/practice';
import { Screen } from './screens/index';
import { HelpMarks, clearMarks, marksWaiting, subscribeMarks } from './frame/help-marks';
import { checkNames, keyList } from './frame/key-list';
import { KeyList, KeyListStore } from './frame/KeyList';
import { NO_ANSWERS, passesPanel, type Answers } from './confirm/answers';
import { rememberScreen } from './frame/screen-snapshot';
import { BOX_KEYS, frameKey, installDevtoolsGuard, QUESTION_SETTLE_MS, textSizeKey, type KeyCtx } from './keys';
import { coreScreenId, screenDef } from './screens';
import { actionBlock, fkeyCommand, type GuardCtx } from './frame/guards';
import css from './frame/frame.module.css';
import { radioState } from './frame/radio-state';
import { unknownCmd } from './screens/rxlog/rx';
import { RX_BACKOFF_MS } from './screens/rxlog/poll';

import { HEALTH_POLL_MS, SCANNER_POLL_MS, SERVICES_POLL_MS, STATUS_POLL_MS, TX_POLL_MS } from './frame/polls';
import { TxContext, TxWatch, TX_UNREAD, type TxView } from './frame/tx';
import { applyLook, applyScreenRow, lang, SCREEN_PROFILE_KEY, t, tt } from './sheet';
import { settingValue } from './core/scanner';

export { STATUS_POLL_MS };

/** How often the screen-profile row is read again, so a change of profile or language shows without a restart. */
export const SCREEN_ROW_POLL_MS = 10_000;
/** How often the real station's radio silence is read while Practice traffic is on. */
export const REAL_EMCON_POLL_MS = 5_000;

/** Frame actions that change the screen or layer: none of them acts under an open question. */
const NAVIGATION = new Set<FrameAction['type']>(['open', 'back', 'main', 'guide', 'layer', 'keys']);

function isField(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable;
}

export function App({ transport, initial }: { transport: Transport; initial?: Partial<FrameState> }) {
  const [state, rawDispatch] = useReducer(frameReducer, { ...initialFrame, ...initial, link: transport.state });
  // W4: every reply says which store answered it (core/training.ts); the frame follows the last.
  const api = useMemo(() => makeApi(new TrainingWatch(transport, (on) => rawDispatch({ type: 'training', on }))), [transport]);
  const [confirm, setConfirm] = useState<OpenConfirm | null>(null);
  const [actions, setActionsState] = useState<Action[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  // The screen's latest actions, with their latest closures. Only setActions writes it: the
  // `actions` state is deduplicated on keys and labels, so it can hold an older array with stale
  // closures, and React may run this body for a state update and bail out without re-rendering
  // the screen, so copying the state here would put stale closures back (W1 finding).
  const actionsRef = useRef(actions);

  // Works out the page's key list again (frame/KeyList.tsx), at each change that decides a key; set below.
  const refreshKeys = useRef<() => void>(() => undefined);

  const say = useCallback((text: string, error?: boolean, detail?: string, emcon?: EmconRefusal) =>
    rawDispatch({ type: 'note', text, error, ...(detail ? { detail } : {}), ...(emcon ? { emcon } : {}) }), []);

  const confirmer = useMemo(
    () => new Confirmer({
      api,
      link: () => transport.state,
      show: setConfirm,
      say,
      changed: () => refreshKeys.current(),
      working: (on) => rawDispatch({ type: 'working', on }),
      sign: (of) => rawDispatch({ type: 'emconSign', of }),
      releasing: (on) => rawDispatch({ type: 'releasing', on }),
      releaseHeld: () => !!transport.releaseUnanswered?.(),
      read: (status) => rawDispatch({ type: 'status', status }),
      where: () => `${stateRef.current.screen}|${stateRef.current.layer}|${stateRef.current.inst}|${stateRef.current.setup}`,
    }),
    [api, transport, say],
  );

  // Under an open question nothing changes the screen: the rail, counters, F-keys and right
  // click all go through this dispatch.
  const dispatch = useCallback((a: FrameAction) => {
    if (confirmer.open && NAVIGATION.has(a.type)) return;
    // GUIDE replaces the screen: what the screen shows is taken first, for Ask (frame/screen-snapshot.ts).
    const s = stateRef.current;
    if (a.type === 'guide' && s.screen !== 'guide') rememberScreen(s.screen, document.querySelector('main'), coreScreenId(s.screen, s.form));
    rawDispatch(a);
  }, [confirmer]);

  // What the action bar shows. setActions sets state only when the bar would change: a screen
  // writes its actions on every render, from a layout effect (review N8), and a setState there
  // that changes nothing still makes React render App, hand the screen a new context, and so
  // round again (W1: "Maximum update depth exceeded" in the browser).
  const shownRef = useRef<Action[]>(actions);
  const setActions = useCallback((raw: Action[]) => {
    // The sheet's bar-end entries (q Start) after the screen's own, off MAIN (frame/bar-end.ts).
    const a = withBarEnd(raw, stateRef.current.screen, stateRef.current.setup, () => rawDispatch({ type: 'main' }));
    if (import.meta.env.DEV) checkNames(a);
    actionsRef.current = a;
    refreshKeys.current();
    const old = shownRef.current;
    const same = old.length === a.length && old.every((x, i) => x.key === a[i].key && x.label === a[i].label && x.help === a[i].help && x.show === a[i].show && x.bar === a[i].bar && x.unavailable === a[i].unavailable);
    if (same) return;
    shownRef.current = a;
    setActionsState(a);
  }, []);

  // EMCON on (spec.silence) where its question cannot work (the link down, a release the core still holds, which the
  // question's reads wait behind) goes as F11 sends it: at once, on the second socket too.
  const ask = useCallback((spec: ConfirmSpec) => {
    const atOnce = !!spec.silence && (transport.state !== 'up' || !!transport.releaseUnanswered?.());
    void confirmer.ask(spec, atOnce ? spec.silence : undefined);
  }, [confirmer, transport]);

  // When the last question closed (keys.ts QUESTION_SETTLE_MS): a screen letter on MAIN as the first
  // key after it, such as a double-tapped y, is swallowed rather than opening a screen.
  const questionClosedAt = useRef<number | null>(null);
  const hadQuestion = useRef(false);
  if (hadQuestion.current && confirm === null) questionClosedAt.current = performance.now();
  hadQuestion.current = confirm !== null;

  const [power, setPower] = useState<Power>();
  // Link state, first start and the status poll.
  // Subscribe, then take the state as it is now: the real core's socket can open between the
  // first render (which read transport.state) and this effect, and that 'up' would be lost,
  // leaving the screen on "core: connecting" (W1 finding against appliance-core 76390b1).
  useEffect(() => {
    const off = transport.onState((link) => rawDispatch({ type: 'link', link }));
    rawDispatch({ type: 'link', link: transport.state });
    return off;
  }, [transport]);
  // After an update the browser can still run the old page (web#69): looked at each time the connection comes up,
  // the first time too, and, while it stays up, in steps of BUILD_LOOK_MS and when the page comes to the front. It
  // loads itself only where nothing can be lost; nothing is keyed or sent by a load.
  const told = useRef('');
  const typed = useRef(false);
  useEffect(() => {
    const on = () => { typed.current = true; };
    window.addEventListener('input', on, true);
    return () => window.removeEventListener('input', on, true);
  }, []);
  useEffect(() => {
    if (state.link !== 'up' || !MINE || !transport.servedBuild) return;
    let live = true;
    // `open`: a look of a page that stayed open. A page-only update can come at any time, so such a look loads only
    // in EMCON: a loading page takes no key, and F11 must never be dead while the station can transmit.
    const look = async (open: boolean) => {
      const served = await transport.servedBuild!();
      if (!live) return;
      let hold = false;
      if (open && served && served !== MINE) {
        const st = await api.status();
        if (!live) return;
        // `emcon` is the real station's, emconOf the practice one's in training: both must be on.
        hold = !(st.ok && st.emcon === true && emconOf(st) === true) || changeInWork();
      }
      // Read after the last wait: what was typed or asked meanwhile counts.
      const s = stateRef.current;
      const busy = hold || typed.current || confirmer.busy || confirmer.acting || s.working || s.releasing || s.emconSign !== null
        || confirmer.onBehindRelease || !!transport.releaseUnanswered?.();
      const what = newBuild({ mine: MINE, served, busy, loadedFor: loadedFor() });
      if (what === 'none' || (what === 'load' && loadOnce(served))) return;
      // A page that stayed open says it one time for a build, and never over another line, a question or a y in work:
      // the next look says it then.
      if (open && (told.current === served || s.note !== null || s.working || confirmer.busy)) return;
      told.current = served;
      say(t('note.new-build'), true);
    };
    const front = () => { if (document.visibilityState === 'visible') void look(true); };
    void look(false);
    const step = setInterval(() => void look(true), BUILD_LOOK_MS);
    document.addEventListener('visibilitychange', front);
    return () => {
      live = false;
      clearInterval(step);
      document.removeEventListener('visibilitychange', front);
    };
  }, [api, transport, confirmer, say, state.link]);
  useEffect(() => {
    let live = true;
    const poll = async () => {
      if (transport.state !== 'up') return;
      const st = await api.status();
      if (!live) return;
      // No reply within the request's time limit (core/client.ts REQUEST_TIMEOUT_MS) on a link that still looks
      // open: the core does not answer. Any reply takes it back; a request not sent says nothing.
      if (st.delivery !== 'not-sent') rawDispatch({ type: 'noAnswer', on: st.delivery === 'unknown' });
      if (st.setup_needed === true) rawDispatch({ type: 'setup', on: true });
      else if (st.ok) {
        rawDispatch({ type: 'setup', on: false });
        rawDispatch({ type: 'status', status: st });
      }
    };
    const first = async () => {
      if (transport.state !== 'up') return;
      const s = await api.setup_status();
      // A box past setup answers setup_status ok with setup_needed false (api.md, First start).
      if (live && s.ok && s.setup_needed === true) rawDispatch({ type: 'setup', on: true });
      await poll();
    };
    // Keep the UPS read independent of WebSocket availability and status latency.
    const readPower = async () => {
      const next = await transport.powerStatus?.();
      if (live) setPower(old => next ?? (old && { state: 'unknown' }));
    };
    if (transport.powerStatus) void readPower();
    const ups = transport.powerStatus && setInterval(readPower, 2000);
    void first();
    const t = setInterval(() => void poll(), STATUS_POLL_MS);
    return () => {
      live = false;
      clearInterval(t);
      clearInterval(ups);
    };
  }, [api, transport, state.link]);

  // The TX indicator, on every screen: tx_state, a read. One in flight at a time; the view is read again on
  // every tick, so that a core that stops answering turns "unread", never stays on "off".
  const [tx, setTx] = useState<TxView>(TX_UNREAD);
  useEffect(() => {
    const watch = new TxWatch();
    let live = true;
    let busy = false;
    const show = () => {
      const next = transport.state === 'up' ? watch.view(Date.now()) : TX_UNREAD;
      if (live) setTx((old) => (old.state === next.state && old.why === next.why ? old : next));
    };
    const tick = async () => {
      show();
      if (busy || transport.state !== 'up') return;
      busy = true;
      try {
        const sent = Date.now();
        const r = await api.tx_state();
        watch.take(r, sent, Date.now());
        show();
      } catch {
        // No reading: the last one goes stale and the view turns unread.
      } finally {
        busy = false;
      }
    };
    void tick();
    const id = setInterval(() => void tick(), TX_POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [api, transport, state.link]);

  // The radio side on every screen (gale-term's header state and status line): scanner_status,
  // station_health and services_list (core/services.ts), reads only. One read of each in flight
  // at a time.
  useEffect(() => {
    if (state.setup) return;
    let live = true;
    const busy = { scanner: false, health: false, services: false, receivers: false, tuner: false };
    // A core without the call is asked again only every RX_BACKOFF_MS (rxlog/poll.ts), as RADIO and MAIN ask.
    const missing: Record<string, number> = {};
    const read = async (which: 'scanner' | 'health' | 'services' | 'receivers' | 'tuner') => {
      if (transport.state !== 'up' || busy[which]) return;
      if (missing[which] !== undefined && Date.now() - missing[which] < RX_BACKOFF_MS) return;
      busy[which] = true;
      try {
        const r = which === 'scanner' ? await api.scanner_status()
          : which === 'health' ? await api.station_health()
            : which === 'services' ? await api.services_list()
              : which === 'receivers' ? await api.receivers_status() : await api.tuner_status();
        if (which === 'receivers' || which === 'tuner') {
          if (unknownCmd(r)) missing[which] = Date.now();
          else delete missing[which];
        }
        if (live) rawDispatch({ type: 'radio', [which]: r });
      } finally {
        busy[which] = false;
      }
    };
    void read('scanner');
    void read('health');
    void read('services');
    void read('receivers');
    void read('tuner');
    const a = setInterval(() => void read('scanner'), SCANNER_POLL_MS);
    const b = setInterval(() => void read('health'), HEALTH_POLL_MS);
    const c = setInterval(() => void read('services'), SERVICES_POLL_MS);
    // What is fitted (the radio table, the tuner) changes with the box, not the minute: as often as health.
    const d = setInterval(() => void read('receivers'), HEALTH_POLL_MS);
    const e = setInterval(() => void read('tuner'), HEALTH_POLL_MS);
    return () => {
      live = false;
      clearInterval(a);
      clearInterval(b);
      clearInterval(c);
      clearInterval(d);
      clearInterval(e);
    };
  }, [api, transport, state.link, state.setup]);

  // Practice traffic: the strip and F11 are the practice copy's, so the real station's radio silence is read
  // from training_status, which the real station always answers. The band and Station setup say it.
  useEffect(() => {
    if (!state.training || state.link !== 'up') {
      rawDispatch({ type: 'realEmcon', on: null });
      return;
    }
    let live = true;
    const read = async () => {
      const r = await api.training_status();
      if (live) rawDispatch({ type: 'realEmcon', on: realEmconOf(r) });
    };
    void read();
    const id = setInterval(() => void read(), REAL_EMCON_POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [api, state.training, state.link]);

  // No data (gale-term's draw_data_error, gale_term.py:8054-8068): when the store drive goes
  // unmounted, the full-screen NO-DATA form opens, from the start screen only, so nothing the
  // operator is typing elsewhere is lost; every other screen shows the band below the title.
  const noData = radioState(state.radio.scanner, state.radio.health).noData;
  const hadNoData = useRef(false);
  useEffect(() => {
    if (noData && !hadNoData.current && stateRef.current.screen === 'MAIN' && !confirmer.open) dispatch({ type: 'open', screen: 'NO-DATA' });
    hadNoData.current = noData !== null;
  }, [noData, dispatch, confirmer]);

  // The core's screen-profile row names the profile and the language the screens draw (#166, Task 4.1). main.tsx
  // read it before the first paint; here it is read again, and a change draws the frame afresh in the new words.
  const [sheetKey, setSheetKey] = useState(0);
  useEffect(() => {
    let live = true;
    const read = async () => {
      if (transport.state !== 'up') return;
      try {
        const r = await api.settings_list();
        if (!live || !r.ok) return;
        const v = settingValue(r, SCREEN_PROFILE_KEY);
        if (v !== undefined && applyScreenRow(v)) setSheetKey((k) => k + 1);
      } catch {
        // a core that does not answer settings_list leaves the screens as they are
      }
    };
    void read();
    const id = setInterval(() => void read(), SCREEN_ROW_POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [api, transport, state.link]);

  // Theme and text size on the root element; the theme's colours and font are the sheet's look.
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.lang = lang();
    applyLook(state.theme);
    document.documentElement.style.setProperty('--scale', String(state.scale / 100));
  }, [state.theme, state.scale, sheetKey]);

  const guardCtx = useCallback((): GuardCtx => {
    const s = stateRef.current;
    return { questionOpen: confirmer.open !== null, screen: s.screen, layer: s.layer, link: transport.state, setup: s.setup };
  }, [confirmer, transport]);

  // What frameKey reads for a key pressed on `target` now.
  const keyCtx = useCallback((target: EventTarget | null): KeyCtx => {
    const s = stateRef.current;
    return {
      screen: s.screen, layer: s.layer, inField: isField(target), actionKeys: actionsRef.current.map((a) => a.key),
      escClosesBox: actionsRef.current.some((a) => a.key === BOX_KEYS.leave.key && a.closesBox),
      sinceQuestionMs: questionClosedAt.current === null ? undefined : performance.now() - questionClosedAt.current,
    };
  }, []);

  // The key list, from the functions a keypress goes through. It writes only its own store, so it renders neither
  // App nor the screen: setActions calls it on every render of the screen (see the comment above setActions).
  const keyStore = useMemo(() => new KeyListStore(), []);
  // How to ask the panel, and the question it is of: a question whose panel is not drawn yet answers nothing.
  const answersRef = useRef<{ of: OpenConfirm | null; ask: () => Answers }>({ of: null, ask: () => NO_ANSWERS });
  /** Whether a field had the focus when the list was last worked out. */
  const sawField = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>();
  // All the work of the list is inside this one try. It runs in setActions, in the key handler and inside the
  // Confirmer's own steps (`changed`, the panel), and a fault of the list must never stop any of those.
  refreshKeys.current = () => {
    const { screen } = stateRef.current;
    try {
      const key = keyCtx(document.activeElement);
      sawField.current = key.inField;
      const a = answersRef.current.of === confirmer.open ? answersRef.current.ask() : NO_ANSWERS;
      keyStore.put(screen, keyList({
        state: stateRef.current, actions: actionsRef.current, key, guard: guardCtx(), askBlocked: confirmer.blocked !== null, releases: f11Releases(), marks: marksWaiting(screen),
        ...(confirmer.open ? { answers: { ...a, yes: a.yes && !confirmer.down } } : {}),
      }));
      // A letter on MAIN is swallowed for a moment after a question: the list is worked out again when that ends.
      clearTimeout(settleTimer.current);
      const since = key.sinceQuestionMs;
      if (since !== undefined && since < QUESTION_SETTLE_MS) settleTimer.current = setTimeout(() => refreshKeys.current(), QUESTION_SETTLE_MS - since + 1);
    } catch (e) {
      keyStore.fail(screen, e);
    }
  };
  const onReady = useCallback((answers: () => Answers) => {
    answersRef.current = { of: confirmer.open, ask: answers };
    refreshKeys.current();
  }, [confirmer]);
  // Every render of the frame: the screen, the layer, the link, first start, a question opened or closed.
  useLayoutEffect(() => refreshKeys.current());
  useEffect(() => {
    let live = true;
    const again = () => { if (live) refreshKeys.current(); };
    // Focus that goes to another element is told once, as it arrives there.
    const left = (e: FocusEvent) => { if (!e.relatedTarget) setTimeout(again, 0); };
    document.addEventListener('focusin', again);
    document.addEventListener('focusout', left);
    const offMarks = subscribeMarks(again);
    // A focused field that is taken off the page may tell nobody: look again when the page changes.
    const watch = new MutationObserver(() => {
      if (live && isField(document.activeElement) !== sawField.current) again();
    });
    watch.observe(document.body, { subtree: true, childList: true, attributeFilter: ['disabled'] });
    return () => {
      live = false;
      document.removeEventListener('focusin', again);
      document.removeEventListener('focusout', left);
      offMarks();
      watch.disconnect();
      clearTimeout(settleTimer.current);
    };
  }, []);

  const runAction = useCallback((a: Action) => {
    const block = actionBlock(a, guardCtx());
    if (block) {
      // Under an open question the panel holds the line; say nothing over it.
      if (!confirmer.open) rawDispatch({ type: 'note', text: 'unavailable' in block ? t('note.unavailable', { label: a.label, why: block.unavailable }) : block.refused, error: true });
      return;
    }
    // The keypress: the frame's word now, as the key is taken (W4 re-check: confirm/store.ts).
    const k: Keypress = Object.freeze({ training: stateRef.current.training });
    a.run(k);
  }, [guardCtx, confirmer]);

  // F11 (and SETTINGS e) asks for a release only where EMCON is told on and nothing can still change that. Else it turns EMCON on:
  // also with the link down, and while a release is in work or the core has not answered it.
  const f11Releases = useCallback(() => {
    const s = stateRef.current;
    return emconOf(s.status) === true && !s.releasing && !transport.releaseUnanswered?.() && !confirmer.onBehindRelease && transport.state === 'up';
  }, [transport, confirmer]);

  const onFKey = useCallback((fkey: string, fromKeyboard = false) => {
    const cmd = fkeyCommand(fkey, guardCtx());
    // Radio silence goes on at every moment (confirm/controller.ts ask). Under an open question F11 only turns it on.
    if (cmd.kind === 'emcon' && confirmer.open && f11Releases()) return;
    if (fromKeyboard && stateRef.current.note) rawDispatch({ type: 'clearNote' });
    switch (cmd.kind) {
      case 'none': return;
      case 'emcon': {
        const { training } = stateRef.current;
        const on = f11Releases();
        const ask = (spec: ConfirmSpec) => void confirmer.ask(spec, on ? undefined : { training });
        return askEmcon(ask, api, on, () => {
          void api.status().then((st) => { if (st.ok) rawDispatch({ type: 'status', status: st }); });
        }, training);
      }
      case 'theme': return dispatch({ type: 'theme' });
      case 'guide': return dispatch({ type: 'guide' });
      case 'layer': return dispatch({ type: 'layer' });
      case 'main': return dispatch({ type: 'main' });
      case 'open': return dispatch({ type: 'open', screen: cmd.screen });
      case 'station-only':
        return dispatch({ type: 'note', text: t('note.station-only', { what: cmd.fkey }), error: false });
    }
  }, [guardCtx, dispatch, api, confirmer, f11Releases]);

  // gale-key (api.md 270063f): a y dialog belongs to the WebSocket that opened it, and the core
  // drops it when that connection closes. The link leaving 'up' (down, or reconnecting) closes an
  // open question that holds one: "connection lost, open it again". Nothing is retried.
  useEffect(() => {
    if (state.link !== 'up') confirmer.connectionLost();
  }, [state.link, confirmer]);

  // First start closes any question, asked or asking (S2).
  useEffect(() => {
    if (state.setup) confirmer.cancel(t('confirm.closed-first-start'));
  }, [state.setup, confirmer]);

  // W4: training flipped, so another store answers. A question asked about the old one is
  // closed (the screen shows afresh as well, and its reads go to the store now in use). An act
  // already running after its y is left to finish and say what it did: the training act is one.
  const wasTraining = useRef(state.training);
  useEffect(() => {
    if (wasTraining.current === state.training) return;
    wasTraining.current = state.training;
    confirmer.storeChanged(state.training);
  }, [state.training, confirmer]);

  // The browser's DevTools shortcuts, dropped before any other handler, the confirm panel's
  // included (keys.ts isBrowserDevtoolsKey).
  useEffect(() => installDevtoolsGuard(window), []);

  // Every key the frame takes. The confirm panel handles its own and stops them first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmer.open) {
        // The text-size keys still work under a question (the panel lets them through).
        const by = textSizeKey(e);
        if (by !== null) {
          e.preventDefault();
          rawDispatch({ type: 'scale', by });
          return;
        }
        // Radio silence goes on at every moment (the panel lets that key through).
        if (passesPanel(e)) {
          e.preventDefault();
          onFKey(e.key, true);
          return;
        }
        // Focus has left the panel (it refocuses itself): nothing but Esc counts here.
        e.preventDefault();
        if (e.key === 'Escape') confirmer.no();
        document.querySelector<HTMLElement>('[data-testid="confirm"]')?.focus();
        return;
      }
      const s = stateRef.current;
      const cmd = frameKey(e, keyCtx(e.target));
      if (cmd.kind === 'none') return;
      // Only the first key the frame takes after a question closes can be a double-tapped yes:
      // that one key, if it is a screen letter on MAIN, is swallowed (keys.ts QUESTION_SETTLE_MS);
      // any key taken ends the settle, so q, an F-key or Esc then a letter work at once.
      if (questionClosedAt.current !== null) {
        questionClosedAt.current = null;
        refreshKeys.current();
      }
      e.preventDefault();
      if (cmd.kind === 'fkey') return onFKey(cmd.fkey, true);
      if (s.note && cmd.kind !== 'scale') rawDispatch({ type: 'clearNote' });
      switch (cmd.kind) {
        case 'scale': return rawDispatch({ type: 'scale', by: cmd.by });
        case 'block': return;
        case 'blur': return (e.target as HTMLElement).blur();
        case 'close': {
          (e.target as HTMLElement).blur();
          const a = actionsRef.current.find((x) => x.key === BOX_KEYS.leave.key);
          if (a) runAction(a);
          return;
        }
        case 'action': {
          const a = actionsRef.current.find((x) => x.key === cmd.key);
          if (a) runAction(a);
          return;
        }
        // Esc first clears GUIDE's outlines on the screen showing them (frame/help-marks.tsx), then goes back.
        case 'back': return marksWaiting(s.screen) && clearMarks() ? undefined : dispatch({ type: 'back' });
        case 'main': return dispatch({ type: 'main' });
        case 'guide': return dispatch({ type: 'guide' });
        case 'keys': return dispatch({ type: 'keys', keysFor: { screen: s.screen === 'HELP' ? (s.keysFor?.screen ?? 'MAIN') : s.screen, actions: s.screen === 'HELP' ? (s.keysFor?.actions ?? []) : actionsRef.current.map((x) => ({ key: x.show ?? x.key, label: x.label })) } });
        case 'open': return dispatch({ type: 'open', screen: cmd.screen });
        case 'station-only':
          return dispatch({ type: 'note', text: t('note.station-only', { what: screenDef(cmd.screen).label }) });
      }
    };
    // Right click anywhere is Esc (back), or No under a question; the browser's own context
    // menu never shows.
    const onContext = (e: MouseEvent) => {
      e.preventDefault();
      if (confirmer.open) return confirmer.no();
      if (marksWaiting(stateRef.current.screen) && clearMarks()) return;
      dispatch({ type: 'back' });
    };
    // Ctrl+wheel would zoom the page: text size has its own keys.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('contextmenu', onContext);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('contextmenu', onContext);
      window.removeEventListener('wheel', onWheel);
    };
  }, [confirmer, dispatch, keyCtx, onFKey, runAction]);

  // A click runs the action as the screen declared it last (its closure holds the latest values).
  const shownActions = actions.map((a) => ({
    ...a,
    run: () => {
      const cur = actionsRef.current.find((x) => x.key === a.key);
      if (cur) runAction(cur);
    },
  }));
  const runKey = useCallback((key: string) => {
    const a = actionsRef.current.find((x) => x.key === key);
    if (a) runAction(a);
  }, [runAction]);
  // This showing's keypress: made when the screen is shown (state.inst), not on every render.
  const shown = useMemo<Keypress>(() => Object.freeze({ training: stateRef.current.training }), [state.inst]);
  const ctx: FrameCtx = { state, dispatch, api, ask, emconReleases: f11Releases, setActions, say, runKey, questionOpen: confirm !== null, shown };

  return (
    <FrameContext.Provider value={ctx}>
      <TxContext.Provider value={tx}>
      <div key={sheetKey} className={css.frame} data-testid="frame" data-link={state.link}>
        {state.link === 'down' && (
          // The counter on the strip can sit off the right edge at 1280 px; this band cannot.
          // Not dismissable: it goes when the link comes back.
          <div className={css.coreDownBand} data-testid="coredown-band" role="alert" {...tt('band.core-down')} />
        )}
        <TitleBar />
        <PowerLine power={power} health={state.screen === 'HEALTH'} />
        {state.training && <div className={css.trainingBand} data-testid="training-band" {...tt(state.realEmcon ? 'band.training-silent' : 'band.training')} />}
        {noData && !state.setup && (
          <button type="button" className={css.noDataBand} data-testid="nodata-band" disabled={confirm !== null}
            onClick={() => dispatch({ type: 'open', screen: 'NO-DATA' })} {...tt('band.no-data', { why: noData })} />
        )}
        <div className={css.main}>
          <KeyRail />
          <main className={css.screenWrap}>
            <Screen key={state.inst} id={state.screen} />
          </main>
          <HelpMarks screen={state.screen} />
        </div>
        {confirm ? (
          <Question
            confirm={confirm}
            onReady={onReady}
            onAnswer={(v) => (v === 'yes' ? void confirmer.yes(confirm) : confirmer.no())}
          />
        ) : (
          <>
            <ActionBar actions={shownActions} />
            <HelpLine />
          </>
        )}
        <StatusStrip />
        <FKeyBar onFKey={onFKey} />
        <KeyList store={keyStore} />
      </div>
      </TxContext.Provider>
    </FrameContext.Provider>
  );
}
