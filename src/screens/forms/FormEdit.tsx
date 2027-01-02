// FORM-EDIT: one form, drawn from what form_get returns (docs/api.md "Forms"; gale-term needs no
// code per form, and neither does this). Every field is typed or picked here, in the browser: a
// block of text (a bundle, a card, a template) goes in a box on the screen, in place of the file
// gale-term opens in an editor. Leaving a field runs form_check (a read) and the core's problems
// show beside their fields. Ctrl+Enter asks one question (screens/forms/gates.ts): the core's
// check again inside the question, then a keyboard y, then form_submit, which runs the form's call
// at once. Its result shows below; a block of text in it is shown by its size, never drawn.
// `?` opens the core's own page for the form (FORM-<ID>).
//
// Services (greybeard-ale roadmap #18, stage 1; the core's docs/api.md, "Services"): a form asked
// with the traffic gate goes in one service, and form_submit carries it. It is the address book's
// for the stations the form names (gates.ts formDestinations), else the operator's pick from the
// services the core lists, else the one service this station sends in (compose/service.ts). The
// screen shows it under the fields, with the pick when one is needed, and the question names it.

import { useEffect, useRef, useState } from 'react';
import { useActions, useFrame, type Action } from '../../state/context';
import { fieldSecret } from '../../core/secrets';
import { hasPath } from '../../frame/radio-state';
import type { CoreReply } from '../../core/types';
import css from '../../frame/frame.module.css';
import { typedOnly } from '../keys/fingerprint';
import { askSubmit, boxService, formDestinations, formGate, formRequest, needsService, openItems, outboxIds, problemsText, type FormAction, type FormField } from './gates';
import { choiceText, sendable, serviceChoice, type ServiceRow } from '../compose/service';
import { listsRead, useServiceLists } from '../compose/lists';
import { hidePaths } from '../../core/paths';
import { keyDef } from '../bbs/keydef';
import { t, tt } from '../../sheet';
import { serviceKey, shownService } from '../../core/services';

/** form_submit's result, scalars only: a block of text (bundle, backup, card) by its size. */
export const BLOB_KEYS = ['text', 'backup', 'card', 'message', 'sealed', 'handouts'];

export function resultLines(r: CoreReply | null): string[] {
  const res = r?.result;
  if (!res || typeof res !== 'object') return [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(res as Record<string, unknown>)) {
    if (k === 'ok' || k === 'store_mode' || k === 'training') continue;
    // The CNSA 2.0 label shows once, in the core's words (`compliance`); its bool says the same.
    if (k === 'cnsa2_compliant' && 'compliance' in (res as Record<string, unknown>)) continue;
    if (BLOB_KEYS.includes(k)) {
      out.push(typeof v === 'string' ? t('form-edit.blob-chars', { k, n: v.length }) : Array.isArray(v) ? t('form-edit.blob-items', { k, n: v.length }) : t('form-edit.blob-hidden', { k }));
    } else if (typeof v === 'string' && hasPath(v)) out.push(t('form-edit.result-line', { k, v: hidePaths(v) }));
    else if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) out.push(t('form-edit.result-line', { k, v: String(v) }));
    else if (Array.isArray(v)) out.push(t('form-edit.result-items', { k, n: v.length }));
  }
  return out;
}

/** The value each field starts with: what the station holds, else the template's default. Never a secret's. */
export function startValues(fields: readonly FormField[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) out[f.key] = fieldSecret(f, fields) ? '' : String(f.value ?? f.default ?? '');
  return out;
}

export function FormEdit() {
  const { api, ask, dispatch, say, state } = useFrame();
  const form = state.form ?? '';
  const [reply, setReply] = useState<CoreReply | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [problems, setProblems] = useState<{ field: string; problem: string }[]>([]);
  const [ready, setReady] = useState<boolean | null>(null);
  const [result, setResult] = useState<CoreReply | null>(null);
  /** The operator's pick, for stations the address book does not hold. */
  const [picked, setPicked] = useState('');
  const lists = useServiceLists(api);
  const live = useRef(true);
  const first = useRef<HTMLElement | null>(null);

  useEffect(() => {
    live.current = true;
    api.form_get({ form }).then((r) => {
      if (!live.current) return;
      setReply(r);
      if (r.ok) setValues(startValues(Array.isArray(r.fields) ? (r.fields as FormField[]) : []));
    });
    return () => {
      live.current = false;
    };
  }, [api, form]);
  useEffect(() => {
    if (reply?.ok) first.current?.focus();
  }, [reply]);

  const fields: FormField[] = reply?.ok && Array.isArray(reply.fields) ? (reply.fields as FormField[]) : [];
  const fixed: Record<string, string> = {};
  if (reply?.ok && Array.isArray(reply.fixed)) for (const x of reply.fixed as { key: string; value: string }[]) fixed[String(x.key)] = String(x.value);
  const origin = String(reply?.origin ?? '');
  const title = String(reply?.title ?? form);
  const formActions: FormAction[] | null = reply?.ok && Array.isArray(reply.actions) ? (reply.actions as FormAction[]).filter((a) => a && typeof a.cmd === 'string') : null;
  const gate = formGate(form, origin, values, fixed, formActions);
  // A form asked with the traffic gate goes in one service: the address book's for the stations it
  // names, else the pick, else the one service this station sends in. A bundle to make or load transmits
  // nothing and is of one service too: the pick, else the one service that is on.
  const traffic = gate.kind === 'traffic' || gate.kind === 'unknown';
  const serviced = needsService(gate);
  const bundle = serviced && !traffic;
  const dest = formDestinations(fields, values, fixed);
  // The part a parts_request asks about: its service is read from the message.
  const partField = gate.action === 'parts_request' ? fields.find((f) => f.source === '@parts_waiting') : undefined;
  const partId = partField ? (values[partField.key] ?? '').trim() : '';
  const [part, setPart] = useState({ id: '', service: '' });
  useEffect(() => {
    if (!partId) return;
    let on = true;
    void api.get({ id: partId }).then((r) => {
      const got = r.ok && Array.isArray(r.messages) ? (r.messages[0] as Record<string, unknown> | undefined) : undefined;
      if (on) setPart({ id: partId, service: serviceKey(got?.service) || serviceKey(got?.world) });
    });
    return () => { on = false; };
  }, [api, partId]);
  const partService = partId && part.id === partId ? part.service : '';
  const read = listsRead(lists);
  // A Service box the form has, once filled, is the one value shown and sent: no second pick.
  const box = serviced ? boxService(values, fixed) : '';
  // A bundle is no send: every service that is on may have one, a service that only receives too.
  const usable = bundle ? (list: readonly ServiceRow[]) => list.filter((x) => x.worked) : sendable;
  const listed = serviced && read && !box ? serviceChoice(dest, picked, lists.book, lists.services, usable) : null;
  // A parts_request goes in the service of the part, so that is the one shown, asked and sent.
  const choice = listed && partService ? { kind: 'part' as const, service: partService } : listed;
  const notHeld = lists.book === null ? t('form-edit.book-unread') : dest ? t(dest.includes(' ') ? 'form-edit.not-held-pl' : 'form-edit.not-held', { dest }) : t('form-edit.names-none');
  const serviceText = box ? shownService(box)
    : !read ? t('form-edit.service-reading')
    : !choice ? ''
    : choice.kind === 'mixed' ? t('form-edit.service-mixed', { services: choice.services.map(shownService).join(', ') })
    : choice.kind === 'none' ? t('form-edit.service-none', { notHeld, rest: t(!choice.canPick ? (bundle ? 'form-edit.bundle-no-list' : 'form-edit.service-no-list') : bundle ? 'form-edit.bundle-pick' : 'form-edit.service-pick') })
    : choice.kind === 'part' ? t('form-edit.service-part', { name: shownService(choice.service) })
    : choiceText(choice, lists.services ?? [], notHeld);
  const canSend = usable(lists.services ?? []);
  const pickShown = serviced && read && canSend.length > 1 && !!choice && choice.kind !== 'book' && choice.kind !== 'mixed' && choice.kind !== 'part';

  const check = async () => {
    if (!reply?.ok) return;
    const r = await api.form_check(formRequest(form, values));
    if (!live.current || !r.ok) return;
    setProblems(Array.isArray(r.problems) ? (r.problems as { field: string; problem: string }[]) : []);
    setReady(r.ready === true);
  };
  const submit = () => {
    if (!reply?.ok) return say(t('form-edit.unread', { rest: reply ? t('form-edit.unread-why', { why: hidePaths(reply.error ?? t('bbs.no-reply')) }) : t('form-edit.unread-yet') }), true);
    // The service, before any question: one send is one service, and none is ever assumed.
    if (serviced && !box) {
      if (!read) return say(t('form-edit.loading'), true);
      if (choice?.kind === 'mixed') return say(t('form-edit.mixed', { services: choice.services.map(shownService).join(', ') }), true);
      if (!choice || choice.kind === 'none') return say(t('form-edit.none', { notHeld, rest: t(!choice?.canPick ? (bundle ? 'form-edit.bundle-no-list' : 'form-edit.service-no-list') : bundle ? 'form-edit.bundle-none-pick' : 'form-edit.none-pick') }), true);
    }
    const settled = choice && choice.kind !== 'mixed' && choice.kind !== 'none' ? choice.service : undefined;
    askSubmit(ask, api, {
      form, title, origin, fields, values, fixed, actions: formActions,
      service: box || settled, serviceText: settled ? serviceText : undefined,
      messageKey: fields.find((f) => f.source === '@msg_bundles')?.key,
      partKey: fields.find((f) => f.source === '@parts_waiting')?.key,
      refuse: (t) => say(t, true),
      after: (r) => {
        if (!live.current) return;
        setResult(r);
        if (r.ok) {
          // Secrets go as soon as they are used, as the core wipes them.
          setValues((v) => {
            const next = { ...v };
            for (const f of fields) if (fieldSecret(f, fields)) next[f.key] = '';
            return next;
          });
        } else if (Array.isArray(r.problems)) setProblems(r.problems as { field: string; problem: string }[]);
      },
    });
  };
  const nextForms = result?.ok && Array.isArray(result.next_forms) ? (result.next_forms as unknown[]).map(String).slice(0, 9) : [];
  const actions: Action[] = [
    { ...keyDef('form-edit', gate.kind === 'traffic' || gate.kind === 'unknown' ? 'queue' : 'run'), changes: true, run: submit },
    ...nextForms.map((id, i): Action => ({ key: String(i + 1), keyId: `form-edit.next-form-${i + 1}`, label: t('form-edit.next-label', { id }), help: t('form-edit.next-help', { id }), run: () => dispatch({ type: 'open', screen: 'FORM-EDIT', form: id }) })),
    { ...keyDef('form-edit', 'back'), run: () => dispatch({ type: 'back' }) },
  ];
  useActions(actions);

  const set = (k: string, v: string) => setValues({ ...values, [k]: v });
  const problemOf = (k: string) => problems.find((p) => p.field === k);
  const hover = (f: FormField) => () => dispatch({ type: 'hover', help: f.help ? t('form-edit.field-help', { label: f.label, help: f.help }) : f.label });

  const input = (f: FormField, i: number) => {
    const id = `ff-${f.key}`;
    // The station's value: shown, never entered.
    if (f.shown) {
      return values[f.key]
        ? <span id={id} data-testid={id} className={css.stationValue} data-text-id="core">{values[f.key]}</span>
        : <span id={id} data-testid={id} className={css.stationValue} {...tt('ff-shown.not-known')} />;
    }
    const secret = fieldSecret(f, fields);
    const common = {
      id, 'data-testid': id, onFocus: hover(f), onBlur: () => void check(),
      ref: i === 0 ? (el: HTMLElement | null) => { first.current = el; } : undefined,
      // A fingerprint is typed as read: never pasted or dropped in (review N5).
      ...(f.check === 'fingerprint' ? typedOnly(say) : {}),
    };
    const choices = Array.isArray(f.choices) ? f.choices : f.kind === 'yesno' ? [{ value: 'Y', label: t('form-edit.yes') }, { value: 'N', label: t('form-edit.no') }] : [];
    if ((f.kind === 'choice' || f.kind === 'yesno') && f.multi) {
      const cur = new Set((values[f.key] ?? '').split(/\s+/).filter(Boolean));
      return (
        <select {...common} multiple className={css.input} value={[...cur]}
          onChange={(e) => set(f.key, [...e.target.selectedOptions].map((o) => o.value).join(' '))}>
          {choices.map((c) => <option key={c.value} value={c.value}>{c.label || c.value}</option>)}
        </select>
      );
    }
    if (f.kind === 'choice' || f.kind === 'yesno') {
      return (
        <select {...common} className={css.input} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)}>
          {!f.required && <option value="" {...tt('form-edit.none-option')} />}
          {f.required && !(values[f.key] ?? '') && <option value="" {...tt('form-edit.pick-option')} />}
          {choices.map((c) => <option key={c.value} value={c.value}>{c.label || c.value}</option>)}
        </select>
      );
    }
    if (f.kind === 'textblock') {
      return <textarea {...common} className={secret ? `${css.textarea} ${css.secret}` : css.textarea} rows={8} spellCheck={false}
        value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />;
    }
    return <input {...common} type={secret ? 'password' : 'text'} className={css.input} autoComplete="off" spellCheck={false}
      maxLength={f.max && f.max > 0 ? f.max : undefined}
      placeholder={secret && f.has_value ? t('form-edit.held-placeholder') : f.kind === 'time' ? f.mask : undefined}
      value={values[f.key] ?? ''} onChange={(e) => set(f.key, f.upper ? e.target.value.toUpperCase() : e.target.value)} />;
  };

  const res = resultLines(result);
  // What the reply leaves open or refused stands first, and the title does not say done.
  const open = result ? openItems(result, fields) : [];
  // Written and not keyed: never "done", nothing is on the air.
  const left = result ? outboxIds(result) : { ids: [], held: false };
  return (
    <section className={state.link === 'up' ? css.screen : `${css.screen} ${css.stale}`} data-testid="screen-FORM-EDIT" data-form={form}>
      <h1 data-testid="form-title" className={css.h1} {...tt('form-title', { title, form })} />
      {reply === null && <p data-testid="form-reading" className={css.dim} {...tt('form-reading')} />}
      {reply && !reply.ok && <p data-testid="form-error" className={css.errorText} {...tt('form-error', { why: hidePaths(reply.error ?? t('bbs.no-reply')) })} />}
      {reply?.ok && <p data-testid="form-summary" className={css.dim} data-text-id="core">{String(reply.summary ?? '')}</p>}
      {reply?.ok && (
        <p className={gate.kind === 'traffic' || gate.kind === 'unknown' ? css.errorText : css.dim} data-testid="form-gate" data-gate={gate.kind} {...(gate.kind === 'traffic' ? tt('form-gate.traffic', { action: gate.action })
            : gate.kind === 'unknown' ? tt('form-gate.unknown', { origin: origin || t('form-gate.not-built-in') })
              : gate.kind === 'keymaster' ? tt('form-gate.keymaster', { action: gate.action })
                : tt('form-gate.plain', { action: gate.action }))} />
      )}
      <div className={css.form}>
        {fields.map((f, i) => (
          <div data-testid="form-field" key={f.key}>
            <label data-testid="form-field-label" className={css.fieldLabel} htmlFor={`ff-${f.key}`} {...tt('form-field-label', { label: f.label, required: f.required ? t('form-field-label.required') : '', suffix: f.suffix ? t('form-field-label.suffix', { suffix: f.suffix }) : '' })} />
            {input(f, i)}
            {problemOf(f.key) && <div className={css.issue} data-testid={`fp-${f.key}`} data-text-id="core">{hidePaths(problemOf(f.key)!.problem)}</div>}
          </div>
        ))}
      </div>
      {reply?.ok && serviced && (
        <div className={css.bar}>
          <span data-testid="form-service" {...tt('form-service', { text: serviceText })} />
          {pickShown && (
            <label data-text-id={bundle ? 'form-service-label.bundle' : 'form-service-label'} data-testid="form-service-label" className={css.fieldLabel}>{t(bundle ? 'form-service-label.bundle' : 'form-service-label')}{' '}
              <select className={css.input} data-testid="ff-service" value={picked} onChange={(e) => setPicked(e.target.value)}
                onFocus={() => dispatch({ type: 'hover', help: t(bundle ? 'ff-service.bundle-help' : 'ff-service.help') })}>
                <option value="" {...tt('ff-service.pick')} />
                {canSend.map((x) => <option key={x.service} value={x.service}>{x.name}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      {Object.keys(fixed).length > 0 && (
        <table className={css.shown} data-testid="form-fixed"><caption data-testid="form-fixed-caption" {...tt('form-fixed-caption')} /><tbody>
          {Object.entries(fixed).map(([k, v]) => <tr key={k}><th data-testid="form-fixed-key" data-text-id="core">{k}</th><td data-testid="form-fixed-value" data-text-id="core">{v}</td></tr>)}
        </tbody></table>
      )}
      {problems.filter((p) => !p.field || !fields.some((f) => f.key === p.field)).map((p, i) => <p data-testid="form-problem" data-text-id="core" key={i} className={css.errorText}>{hidePaths(p.problem)}</p>)}
      {ready !== null && <p className={ready ? css.dim : css.errorText} data-testid="form-ready" {...(ready ? tt('form-ready.ready') : tt('form-ready.not-ready', { problems: problems.length ? t('form-ready.problems', { list: problemsText({ ok: true, problems }) }) : '' }))} />}
      {result && (
        <div className={css.panel} data-testid="form-result">
          <div data-testid="form-result-title" className={css.panelTitle} {...(!result.ok ? tt('form-result-title.not-run') : open.length ? tt('form-result-title.open', { action: String(result.action ?? '') }) : left.ids.length ? tt('form-result-title.written', { action: String(result.action ?? '') }) : tt('form-result-title.done', { action: String(result.action ?? '') }))} />
          {open.map((l, i) => <div data-testid="form-result-line" key={`open-${i}`} className={css.errorText}>{l}</div>)}
          {left.ids.length > 0 && <div data-testid="form-result-line" key="outbox" {...tt(left.held ? 'forms-open.held' : 'forms-open.written', { ids: left.ids.join(', ') })} />}
          {res.map((l, i) => <div data-testid="form-result-line" key={i}>{l}</div>)}
          {nextForms.length > 0 && <div data-testid="form-result-next" className={css.dim} {...tt('form-result-next', { list: nextForms.map((id, i) => `${i + 1} ${id}`).join('  ') })} />}
        </div>
      )}
    </section>
  );
}
