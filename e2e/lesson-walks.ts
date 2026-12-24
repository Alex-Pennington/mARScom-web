import { after, langUnderTest, firstSentence, formatPattern, formatTail, lead, literal, pattern, spaced, term, upTo, words, wordsInDefaultLang } from './sheet';
import { STD, type TaskWalk } from './task-walk';

export async function firstStart(w: TaskWalk) {
  await w.focus('setup-f-call');
  await w.begin('first start, before the core can supply a language');
  await w.read('setup-enter-hint', wordsInDefaultLang('setup-enter-hint'));
  await w.type('aam497', { id: 'call' });
  await w.press('Enter', { id: 'check-call' });
  await w.read('confirm-question', wordsInDefaultLang('setup-ask.ask'));
  await w.confirm('set-call');
  await w.waitFor(`document.documentElement.lang === ${JSON.stringify(langUnderTest())}`, 15000);
  await w.read('station-fingerprint-label', pattern('station-fingerprint-label'));
  await w.read('station-fingerprint', /\S+/);
  await w.act('station', 'done', { id: 'main' });
  await w.read('layer', pattern('layer.operate'));
  await w.act('main', 'guide', { id: 'guide' });
  await w.read('guide-next', pattern('guide-next.screen', { screen: /.+/ }));
  await w.act('guide', 'topic-next', { id: 'first-start' });
  await w.read('guide-step-SETUP', pattern('guide-steps.done'));
  for (const step of ['CARD', 'KEYMASTER', 'CHANNELS', 'SCHEDULE', 'KEYS', 'FIRST']) {
    await w.act('guide', 'down', { id: 'review-' + step.toLowerCase() });
    await w.waitFor(`document.querySelector('[data-testid="guide-step-${step}"][aria-selected="true"]')`);
    await w.read('guide-step-' + step, pattern('guide-steps.open'));
    if (step === 'CHANNELS') {
      await w.act('guide', 'open', { id: 'channel-guide' });
      await w.read('guide-opened', pattern('guide-opened', { id: 'FORM-BUNDLE_LOAD' }));
      await w.act('guide', 'back-page', { id: 'back-to-steps' });
      // Opening a page resets selection to the first row.
      for (const row of ['card', 'keymaster', 'channels']) {
        await w.act('guide', 'down', { id: 'return-' + row });
      }
    }
  }
  await w.act('guide', 'back', { id: 'close-guide' });
  await w.act('fkeys', 'layer-station', { id: 'station-setup' });
  await w.act('screens', 'SETTINGS', { id: 'settings' });
  await w.act('radio-SETTINGS', 'channels', { id: 'channels' });
  await w.read('channels-title', pattern('channels-title'));
  await w.act('fkeys', 'main', { id: 'return-main' });
  await w.act('screens', 'SETTINGS', { id: 'reopen-settings' });
  await w.act('radio-SETTINGS', 'schedule', { id: 'schedule' });
  await w.read('schedule-title', pattern('schedule-title'));
  await w.act('fkeys', 'main', { id: 'leave-schedule' });
  await w.act('screens', 'KEYS', { id: 'open-keys' });
  await w.read('keys-now', pattern('keys-now', { keys: /.+/ }));
  await w.act('fkeys', 'main', { id: 'leave-keys' });
  await w.act('fkeys', 'layer-operate', { id: 'operate' });
  await draft(w);
  await w.act('compose', 'send', { id: 'send' });
  await w.read('confirm', pattern('gate.wav-queued'));
  await w.confirm('confirm-send');
  await w.read('help-line', pattern('compose-note-queued'));
  await w.end();
  w.note('The checklist is reviewed on the stub. Card exchange and trust require a keymaster. T09 covers the practice tape load.');
}

export async function practice(w: TaskWalk, real = false) {
  await w.begin();
  await w.act('fkeys', 'layer-station', { id: 'station-setup' });
  await w.act('screens', 'TRAINING', { id: 'training' });
  await w.read('training-on', pattern('training-on.off'));
  await w.act('training', 'enter', { id: 'enter' });
  await w.read('confirm', pattern('training-ask.on.ask'));
  await w.confirm('start-practice');
  if (real) await w.waitFor(`document.querySelector('[data-testid="training"]')`, 35000);
  await w.read('training', pattern('training'));
  await w.read('training-on', pattern('training-on.on'));
  await w.act('fkeys', 'inbox', { id: 'samples' });
  await w.read('inbox-row-0', pattern('in-state'));
  await w.act('fkeys', 'compose', { id: 'draft' });
  await w.focus('f-to_station');
  await w.read('training', pattern('training'));
  await w.act('compose', 'back', { id: 'leave-draft' });
  await w.act('fkeys', 'main', { id: 'main' });
  await w.act('screens', 'TRAINING', { id: 'return-training' });
  await w.act('training', 'again', { id: 'reload' });
  await w.read('confirm', pattern('training-reload.ask'));
  await w.confirm('confirm-reload');
  if (real) await w.waitFor(`document.querySelector('[data-testid="help-line"][data-text-id="training-reload.done"]')`, 35000);
  await w.read('help-line', pattern('training-reload.done'));
  await w.act('training', 'leave', { id: 'leave' });
  await w.read('confirm', pattern('training-ask.off.ask'));
  await w.confirm('stop-practice');
  await w.read('training-on', pattern('training-on.off'));
  await w.waitFor(`!document.querySelector('[data-testid="training"]')`);
  await w.act('fkeys', 'inbox', { id: 'station-inbox' });
  // The station's own inbox can be empty. Never depend on its traffic.
  if (real) await w.waitFor(`document.querySelector('[data-testid="screen-MSG-INBOX"]')`);
  else await w.read('inbox-row-0', pattern('in-state'));
  await w.end();
}

export async function ask(w: TaskWalk) {
  await w.begin();
  await w.act('main', 'guide', { id: 'guide' });
  await w.act('guide', 'topic-prev', { id: 'ask' });
  await w.focus('guide-ask-input');
  await w.type('How do I change modes?', { id: 'question' });
  await w.press('Enter', { id: 'submit' });
  await w.read('guide-ask-choice-2', /2\s+.+/);
  await w.read('guide-ask-pick', pattern('guide-ask.pick'));
  await w.press('2', { id: 'choose' });
  await w.waitFor(`document.querySelectorAll('[data-testid="guide-ask-turn"]').length === 2`);
  await w.read('guide-ask-more', pattern('guide-ask.more'));
  await w.act('guide', 'ask-next', { id: 'ask-more' });
  await w.focus('guide-ask-input');
  await w.type('And then?', { id: 'follow-up' });
  await w.press('Enter', { id: 'submit-follow-up' });
  await w.waitFor(`document.querySelectorAll('[data-testid="guide-ask-answer"]').length === 3`);
  await w.act('guide', 'new-conversation', { id: 'start-over' });
  await w.focus('guide-ask-input');
  await w.press('Escape', { id: 'leave-box' });
  await w.act('guide', 'ask-next', { id: 'return-box' });
  await w.focus('guide-ask-input');
  await w.type('What is on this screen?', { id: 'screen-question' });
  await w.press('Enter', { id: 'submit-screen' });
  await w.read('guide-ask-marks', pattern('guide-ask.marks'));
  await w.read('guide-ask-answer', /.+/);
  await w.act('guide', 'back', { id: 'show-outline' });
  await w.waitFor(`document.querySelector('[data-testid="help-outline-1"]')`);
  await w.press('Escape', { id: 'clear-outline' });
  await w.waitFor(`!document.querySelector('[data-testid="help-marks"]')`);
  await w.end();
}

export async function readMessage(w: TaskWalk) {
  await w.begin();
  await w.read('main-received', new RegExp(literal(words('main-received-title')) + pattern('main-received-title.count', { n: /\d+/ }).source), { note: 'MAIN lists the newest received, one line each, with no key' });
  await w.act('screens', 'MSG-INBOX', { id: 'inbox' });
  await w.read('inbox-row-0', words('in-state', { word: words('in-state-NEW'), state: 'NEW' }));
  await w.act('msg-list', 'down', { id: 'select-message', note: 'nothing is selected until the member selects' });
  await w.read('inbox-row-0', pattern('in-state', { word: words('in-state-NEW') }));
  await w.act('msg-inbox', 'read', { id: 'read-message' });
  await w.read('view-state', words('in-state', { word: words('in-state-READ'), state: 'READ' }), { note: 'opening it marks it read' });
  await w.read('view-pane', /SUBJ\/.+?\/\//, { standards: [STD.am6IGenadmin, STD.am6JSchematic, STD.acp127Format] });
  await w.read('view-pane', /GENTEXT\/.+?\/\//);
  await w.read('view-pane', 'NNNN', { standards: [STD.am6JTable1, STD.acp127Eom] });
  await w.end();
}

async function draft(w: TaskWalk) {
  await w.act('fkeys', 'compose', { id: 'compose' });
  await w.focus('f-to_station');
  await w.type('AAM492', { id: 'address', note: 'To' });
  await w.press('Tab', { id: 'focus-subject' });
  await w.type('NET CHECK-IN', { id: 'subject', note: 'Subject', standards: [STD.am6IGenadmin] });
  await w.press('Tab', { id: 'focus-body' });
  await w.type('ALL WELL HERE', { id: 'body', note: 'Text', standards: [STD.am6IGenadmin] });
  // The form and the service first (compose_form, book_list, services_list): a send before they
  // come is "still loading", which a loaded host can hit. The service is shown, never asked.
  await w.waitFor(`document.querySelector('[data-testid="shown-routing"]')`);
  await w.waitFor(`document.querySelector('[data-testid="shown"][data-lists="read"]')`);
}

export async function sendMessage(w: TaskWalk, prof: string) {
  await w.begin();
  // MAIN's hint, as the sheet joins it: its first sentence says how to send.
  const hint = ['send', 'compose-key', 'or', 'compose-fkey', 'received'].map((k) => words(`main-hint-operate.${k}`)).join('');
  await w.read('screen-MAIN', firstSentence(hint));

  await draft(w);
  // The service, shown, never asked: the only one the station works (the service name is the core's). The new profile
  // folds that row under "N more, filled in" (E15); the send's question names the service, so the walk does not open it.
  const onlyService = upTo(words('compose-service-only', { name: 'MARS', why: '' }), ';');
  const folded = prof === 'new';
  if (folded) await w.waitFor(`!document.querySelector('[data-testid="shown-service"]')`);
  await w.waitFor(`document.querySelector('[data-testid="f-prec"] option:checked')?.textContent.includes(${JSON.stringify(words('prec-R'))})`);
  await w.read('f-prec', words('prec-R'), { note: 'the urgency is filled in: routine unless changed', standards: [STD.am6JTable1, STD.acp127Prec] });
  await w.read('shown-dtg', new RegExp(term('shown-dtg-value')), { note: 'filled in by the core, never typed', standards: [STD.am6JTable1, STD.acp127Dtg] });
  if (!folded) await w.read('shown-service', onlyService);
  else await w.read('shown-more', pattern('shown-more-label', { n: /\d+/ }), { note: 'the rows the standards do not set are folded: the send question names the service' });
  await w.act('compose', 'send', { id: 'send' });
  await w.entry('confirm-line', 'gate.wav-queued');
  await w.waitFor(`!document.querySelector('[data-testid="confirm"] [data-text-id="gate.will-key"]') &&
    !document.querySelector('[data-testid="confirm"]').textContent.includes(${JSON.stringify(lead('gate.will-key').trim())})`);
  await w.read('confirm', words('gate.wav-queued'), { standards: [STD.am6JPlaindress] });
  await w.confirm('confirm-send');
  await w.read('help-line', pattern('compose-note-queued'));
  await w.entry('st-queued', 'strip.waiting');
  await w.read('st-queued', pattern('strip.waiting', { n: /\d+/ }));
  await w.end();
  w.note('The send is queued as audio for the outbox; the stub keys nothing. Whether it went is task c.');
}

export async function receipt(w: TaskWalk) {
  await w.begin();
  await w.read('st-counts', pattern('strip.counts-receipted', { n: /[1-9]\d*/ }), { note: 'the status strip counts receipts back; it does not say for which message' });
  await w.act('screens', 'MSG-OUTBOX', { id: 'outbox' });
  await w.read('screen-MSG-OUTBOX', pattern('outbox-counts.receipted', { n: /[1-9]\d*/ }));
  await w.read('outbox', pattern('delivery-next_hop_receipted'), { row: true });
  // The new profile's Arrived? keeps the three facts apart (frame ACK, delivery, station receipt); classic has
  // one Station receipt column and a line in MSG-VIEW's head (arrived.on, the sheet's switch).
  if (words('arrived.on')) {
    const by = pattern('receipt-by', { by: /\S+/, when: /\S+/ });
    await w.read('outbox', by, { standards: [STD.am6JAcp131, STD.acp131Qsl], note: 'Arrived? names the three marks apart: Frame ACK, Delivery, Station receipt (QSL); the last names the addressee', row: true });
    await w.act('msg-list', 'down', { id: 'select-message' });
    await w.act('msg-outbox', 'read', { id: 'read-message' });
    await w.read('view-arrived', by, { standards: [STD.am6JAcp131, STD.acp131Qsl] });
  } else {
    await w.read('outbox', pattern('receipt-from', { by: /\S+/ }), { standards: [STD.am6JAcp131, STD.acp131Qsl], note: 'the State column says "Next hop receipted"; the receipt column names the addressee', row: true });
    await w.act('msg-list', 'down', { id: 'select-message' });
    await w.act('msg-outbox', 'read', { id: 'read-message' });
    await w.read('screen-MSG-VIEW', pattern('receipt-from', { by: /\S+/ }), { standards: [STD.am6JAcp131, STD.acp131Qsl] });
  }
  await w.end();
  w.note('Started from a message sent before the walk (?receipts=1), as an operator checks one sent earlier. The OUTBOX row answers it with one key (o); the last two keys open the message for the receipt\'s own row id.');
}

export async function link(w: TaskWalk, prof: string) {
  await w.begin();
  if (prof === 'new') {
    // MAIN B (PLAN.md Phase 7): the link is on the strip only, read from the station controller's ale_calls
    // (Task 3.1: status.link and ale_calls disagree; the UI shows ale_calls). The Call panel shows the last call.
    await w.entry('st-link', 'strip.no-link');
    await w.read('st-link', words('strip.no-link'), { note: 'status strip, from the station controller\'s ale_calls (parts.tsx st-link): the one place that answers "linked"', standards: [STD.s141bAck, STD.s141bEnd] });
    await w.read('main-last-call', words('main-last-call.none'), { note: 'MAIN\'s Call panel, from ale_calls (main/link.ts callRows)' });
    await w.read('main-call', words('main-call-stage'));
    await w.read('main-incoming', spaced(upTo(words('inc-call.answer'), ' (')));
    await w.end();
    w.note('Read with no key, on MAIN. One place answers: the status strip reads "no link" from ale_calls. The Call panel gives the last call ("Last call: none"), not the link. The stub\'s status.link names AAM492 linked, and the strip does not read it.');
    w.note('Seeing the link needs no link control. MAIN says where one is made: the Call panel points to the Station book, where l places a call and r ends it (main-call-stage), and the Incoming panel says Answer and Decline are not available, as the core has no command for them (inc-call.answer, and HELP\'s help-no-keying). So no step here is recorded "not available".');
    w.notDeterminable('Whether status.link and ale_calls disagree on a real core with a scanner running: T1 has no scanner (Task 3.1). The strip shows the station controller\'s view either way.');
    return;
  }
  await w.entry('st-link', 'strip.linked');
  await w.read('st-link', pattern('strip.linked', { stations: /.+/ }), { note: 'status strip, from the core\'s status.link (parts.tsx st-link)' });
  await w.read('main-ale', words('main-ale-none.lead'), { note: 'MAIN\'s Call panel, from ale_calls (main/link.ts)', standards: [STD.s141bAck, STD.s141bEnd] });
  await w.read('main-call', words('main-call-stage'));
  await w.read('main-incoming', spaced(upTo(words('inc-call.answer'), ' (')));
  await w.end();
  w.note('Read with no key, on MAIN. Two places answer and on the stub they disagree: the status strip reads "linked AAM492" and the Call panel reads "ALE link: none".');
  w.note('Seeing the link needs no link control. MAIN says where one is made: the Call panel points to the Station book, where l places a call and r ends it (main-call-stage), and the Incoming panel says Answer and Decline are not available, as the core has no command for them (inc-call.answer, and HELP\'s help-no-keying). So no step here is recorded "not available".');
  w.notDeterminable('Whether status.link and ale_calls disagree on a real core: on the stub they are separate fixtures. A real core\'s status and ale_calls during a link would answer it (the T1 ALE case reads both).');
}

export async function silence(w: TaskWalk) {
  await w.begin();
  await w.entry('st-emcon', 'strip.emcon-off');
  await w.read('st-emcon', words('strip.emcon-off'));
  await w.act('fkeys', 'layer-station', { id: 'station-setup', note: 'SETTINGS is in the Station setup layer only' });
  await w.entry('layer', 'layer.station');
  await w.read('layer', words('layer.station'));
  await w.act('screens', 'SETTINGS', { id: 'settings' });
  await w.read('settings-emcon', words('settings-emcon.before') + words('settings-emcon.off'));
  await w.act('radio-SETTINGS', 'emcon-on', { id: 'emcon-on' });
  await w.entry('confirm-question', 'act.emcon.on.ask');
  await w.read('confirm', words('act.emcon.on.ask'), { standards: [STD.acp167Emcon] });
  await w.entry('confirm-line', 'act.emcon.on.l2');
  await w.read('confirm', pattern('act.emcon.on.l2'));
  await w.confirm('confirm-emcon');
  await w.entry('help-line', 'act.emcon.on.done');
  await w.read('help-line', words('act.emcon.on.done'));
  await w.read('settings-emcon', words('settings-emcon.before') + words('settings-emcon.on'));
  await w.entry('st-emcon', 'strip.emcon-on');
  await w.read('st-emcon', words('strip.emcon-on'), { note: 'the status strip shows it on every screen' });
  await w.end();
}

export async function heard(w: TaskWalk, prof: string) {
  await w.begin();
  if (prof === 'new') {
    // Last heard as a time (Task 1.12): HH:MMZ today, DD HH:MMZ before; the age is the hover text.
    const today = formatPattern('radio-heard-today', { hh: /\d{2}/, mm: /\d{2}/ });
    await w.read('main-contacts', today, { note: 'MAIN\'s Contacts panel lists stations heard, with the time each was last heard, with no key' });
    await w.act('fkeys', 'layer-station', { id: 'station-setup', note: 'HEARD is in the Station setup layer only' });
    await w.act('screens', 'HEARD', { id: 'heard' });
    await w.read('heard-list', today, { row: true });

    await w.end();
    w.note('HEARD gives "Last heard" as a time: HH:MMZ for today (UTC), DD HH:MMZ before that, and the age as the hover text. A station heard today shows a time with no day.');
    return;
  }
  await w.read('main-contacts', formatPattern('radio-ago-min', { n: /\d+/ }), { note: 'MAIN\'s Contacts panel lists stations heard, with how long ago, with no key' });
  await w.act('fkeys', 'layer-station', { id: 'station-setup', note: 'HEARD is in the Station setup layer only' });
  await w.act('screens', 'HEARD', { id: 'heard' });
  await w.read('heard-list', new RegExp(literal(formatTail('radio-ago-min'))), { row: true });

  await w.end();
  w.note('No column says "today": HEARD gives "Last heard" as an age (N min ago, N h ago) and "Last day" as a count. The member works out "today" from the age.');
}

export async function loadKey(w: TaskWalk) {
  await w.begin();
  await w.act('fkeys', 'layer-station', { id: 'station-setup', note: 'KEYS is in the Station setup layer only' });
  await w.act('screens', 'KEYS', { id: 'open-keys' });
  await w.read('keys-now', pattern('keys-now', { keys: /.+/ }));
  await w.read('keys-tape', pattern('keys-tape', { held: /.+/ }));
  const held = await w.text('keys-tape');
  const inUse = await w.text('keys-now');
  await w.act('keys', 'load', { id: 'load-tape' });
  await w.focus('f-tape');
  // A made-up tape, pasted: the box masks it (settings.spec.ts KEYS).
  await w.type('TAPE PRACX\nKEY 00 MADEUPKEYMATERIALQX7', { id: 'paste-tape', masked: true, note: 'the key tape, pasted into a masked box' });
  await w.act('keys', 'tape-load', { id: 'tape-load' });
  await w.entry('confirm-typed', 'confirm.typed-ask');
  await w.read('confirm', words('act.keys.load.type', { word: 'LOAD' }));
  await w.type('LOAD', { id: 'type-word' });
  await w.press('Enter', { id: 'accept-word' });
  await w.confirm('confirm-load');
  // The core's summary of the load is the slot: "tape ... added" is the core's words.
  await w.read('help-line', pattern('act.keys.loaded', { tape: /.+/ }));
  await w.waitFor(`document.querySelector('[data-testid="keys-tape"]')?.innerText !== ${JSON.stringify(held)}`);
  await w.read('keys-tape', pattern('keys-tape', { held: /.+/ }), { note: 'the loaded key is listed as held' });
  await w.entry('keys-now', 'keys-now');
  await w.waitFor(`document.querySelector('[data-testid="keys-now"]')?.innerText === ${JSON.stringify(inUse)}`);
  await w.read('keys-now', pattern('keys-now', { keys: /.+/ }), { note: 'the key in use is still the one that was in use before' });
  await w.stop('KEYS after the load: the loaded key PRACX01 shows under the keys held, and the keys in use still name PRAC1. KEYS offers no key that puts a held key into use.');
  w.note('Replace: KEYS offers Z (Zeroize: a key or a whole tape, its indicator typed again, then y). It was not walked: wiping the key in use is not a routine step, and the load above already stops short of confirming the key in use.');
  w.notDeterminable('Whether a real core lists a just-loaded key in "Keys now". The stub\'s rally_status answers a fixed keys_now (src/core/stub-forms.ts:280). The core lists its keyring\'s keys for sending (phoenix_nest_mars src/appliance-core/src/api_server.cpp, rally_status), which depends on the tape\'s dates. A load on a real core with a tape current today would answer it.');
}

export async function setting(w: TaskWalk, prof: string) {
  await w.begin();
  await w.act('fkeys', 'layer-station', { id: 'station-setup', note: 'SETTINGS is in the Station setup layer only' });
  await w.act('screens', 'SETTINGS', { id: 'settings' });
  // The new profile finds a row by its label with /; classic goes down the rows.
  if (prof === 'new') {
    await w.act('radio-SETTINGS', 'find', { id: 'find-setting', note: 'Find: a box that shows only the settings whose label holds what is typed (E12)' });
    await w.type('Tries', { id: 'search' });
    await w.press('Enter', { id: 'finish-find', note: 'leaves the box and keeps what was typed' });
  }
  await w.read('settings-rows', pattern('setting-col.setting'));
  await w.seekRow('settings-rows', 'Tries before a message fails');
  await w.read('settings-rows', pattern('settings.range.between', { min: /\d+/, max: /\d+/ }), { row: 'selected' });
  await w.act('radio-SETTINGS', 'change', { id: 'edit-setting' });
  await w.focus('f-setting');
  await w.waitFor(`document.activeElement.value === '3'`);
  await w.press('Backspace', { id: 'clear-value', note: 'the box opens holding the value now, with the cursor after it' });
  await w.type('5', { id: 'new-value' });
  await w.act('radio-SETTINGS', 'save', { id: 'save' });
  await w.entry('confirm-question', 'act.set.ask');
  await w.read('confirm', words('act.set.ask'));
  await w.confirm('confirm-save');
  // The result joins the setting's new value and when it takes effect ("; " between, acts.ts).
  const saved = pattern('act.set.is', { label: /.+/, value: '5' });
  const when = literal(upTo(words('act.set.restart'), ':'));
  await w.read('help-line', new RegExp(`${saved.source}; ${when}`), { note: 'saved, and when it takes effect: at the next start' });
  await w.read('settings-rows', new RegExp(`5${literal(words('setting-col.next-start'))}`), { note: 'the row shows the new value and when it takes effect', row: true });
  // The screen's own line on when settings take effect: the clause after its first colon.
  await w.read('screen-SETTINGS', upTo(after(words('settings-hint'), ': '), '.'), { note: 'the screen\'s own line on when settings take effect' });
  await w.end();
  // The new profile says it one way in both places (PLAN Task 1.10); classic keeps today's two wordings.
  if (!upTo(words('act.set.restart'), ':').includes(words('setting-col.next-start').trim().replace(/^\(|\)$/g, ''))) {
    w.note(`When it takes effect is said twice, in two wordings: the help line "${upTo(words('act.set.restart'), ':')}" (until the next message replaces it) and the row "${words('setting-col.next-start').trim()}".`);
  }
}
