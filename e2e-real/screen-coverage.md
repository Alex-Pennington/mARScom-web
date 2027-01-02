# Real-core screen walks for [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9)

Baseline [web #83](https://github.com/Alex-Pennington/mARScom-web/pull/83) at
`0a68cb395325dcf777704a295c46945dbabeaf29`. This is a source inventory, before
adding the new walks. A file name means `e2e-real/<name>.spec.ts`. A walk may
require the stand or a fresh store. Presence in the tree says nothing about
the result on this pin. **NONE** means no identified real-core proof for that
action. Where several keys reach the same action the name is listed once.
Open includes the initial read, via the screen key, menu or the parent list.

The screen IDs come from `src/screens.ts` and `src/screens/index.tsx`.
Actions use the literal names in `sheets/new/*.json`, so they can be checked
regardless of language. Shared rows apply where the corresponding key is
enabled. The screen menu is covered by the Open column. Global shortcuts,
selection, confirmation and the fallback component have separate rows.
The comparison includes the deletions in `git diff --name-status 2f77f11...0a68cb3`.

- **S** belongs to the separate sending, resending, radio silence, routing and key-loading work.
- **Z** belongs to startup, key tape and resend queue work.
- Existing proofs under those assignments remain with their owners.
  Other constraints include no hardware, on-air operations or changes to transmission.

| Screen | Open | Actions with a walk | NONE | Other owner |
| --- | --- | --- | --- | --- |
| MAIN | parity | — | decode-close, decode-view, guide, received-down, received-open, received-up, trim-off, trim-on | — |
| MSG-INBOX | real | **real** read, doneProcessed / **radio** reply | back, export, find, hideDelivered, mineOnly, new, showDone | S gotItQsl, gotItReceipt |
| MSG-VIEW | real | **real** gotItQsl, nextTab, tag, setTheTag, back | close, close2, close3, copyGroups, correct, discard, done, down, export, pageDown, pageUp, previousTab, reply, saveTheCopy, up | S gotItReceipt, sendAgain, sendItAgain |
| MSG-COMPOSE | parity | **parity** template, urgency / **w4** next-field, back | leaveDropIt, more, pasteCopied, procedure, stay, stay2 | S send |
| NET | NONE | — | back, back-to-nets, check-in, check-out, close, open-by-hand, open-slot, pick-station-next, pick-station-prev, read-again, read-again-schedule, save, schedule | S call-missing, call-roster |
| DUTY | NONE | — | back, close, entry, off, on, read-again, save | — |
| MONTHLY | NONE | — | back, read, read-field | — |
| CHAT | NONE | — | back, read-again | S send |
| MSG-OUTBOX | real | **real** read, hold, cancel, release | back, export, find, new | S sendAgain |
| STATION | setup | **setup** done | back, change, close, reread, service-call, set | — |
| MSG-PENDING | real | **real** allDone | back, discard, discardAll, done, otherList, read, readAgain | — |
| MSG-SEARCH | w2 | **w2** fields, search, read | back, newSearch | — |
| MSG-ACTIVITY | w2 | **w2** clearView, eventsOf, nextTab | back, down, first, lastTab, newest, pageDown, pageUp, up | — |
| MSG-REPORTS | w2 | **w2** station_log, comtrafstat, comtrafsum, export, days | back, pageDown, pageUp | — |
| BBS-SETUP | w3-bbs | **w3-bbs** change, save, purge, count-ask, flip, set-it / **w4** back | again, close | — |
| BBS-GUARD | w3-bbs | **w3-bbs** a-add, a-remove, a-tab, g-add, g-tab, save | a-edit, again, back, close, g-edit, g-remove | — |
| BBS-ROUTES | S | — | — | S add, again, back, broadcast, close, down, edit, remove, rerun, routing-off, routing-on, save-rule, set-it, up |
| TUNER | w3-tuner | **w3-tuner** ask-again, back | again, antenna-1, antenna-2, bypass, close, full, memory, recall, store, tune | — |
| RESENDS | Z | — | — | Z again, back, drop, read, send, send-all, when-net, when-now |
| TRAINING | w4 | **w4** again, enter, leave | back, reread | — |
| CALLS | radio | — | again, all, back, details, done, filter, stations | — |
| HEARD | radio | — | again, back, fav, fav-all, open | — |
| RADIO | radio | **radio** hold, hold-window, release, record | again-scanner, again-table, audio-down, audio-next, audio-up, back, close, submit-hold, submit-record, trim, trim-off | — |
| HEALTH | radio | — | again, back | — |
| CAPTURES | radio | **parity** play | again, back, stop | — |
| RX-LOG | NONE | — | again, back, clear, close, open, play, result, stop, stream | — |
| DETAILS | parity | — | again, back, calls, health, stations | — |
| SETTINGS | parity | — | again, back, book, change, channels, close, find, reset, save, schedule, services, steps, svc-set, svc-toggle | S ale-off, ale-on, emcon-off, emcon-on, follow-on-off, follow-on-on |
| SCHEDULE | NONE | — | add, back, close, edit, remove, reread, save | — |
| CHANNELS | NONE | — | add, back, close, edit, reload, remove, reread, save | — |
| BOOK | NONE | — | add, add-heard, back, close, edit, export, import, import-save, pick-ask, pick-close, pick-to, remove, reread, save | S ale-call, end-link |
| STEPS | NONE | — | back, clear, make, reread, run-test, service | — |
| FORMS | parity | **parity** fill | again, back, close, edit, keep, keymasters, put-back | — |
| FORM-EDIT | parity | **parity** run | back | S queue |
| KEYS | parity | **parity** accept, accept-go, check, check-go | again, back, refuse | S install, load, open, remove, typing-close, zeroize / Z tape-close, tape-install, tape-load, tape-open, tape-zeroize |
| HELP | parity | **parity** back | — | — |
| NO-DATA | NONE | — | back, go-on | — |
| guide | w4 | **w4** back, edit, put-back, save-page, open, start | ask-choice, ask-leave, ask-next, ask-send, auxfog, back-page, close-editor, down, end, new-conversation, next, nifog, page-down, page-up, related, step, top, topic-next, topic-prev, training, up | — |
| first-run | Z | — | — | Z set |
| list navigation | — | **real** undo | down, end, home, pageDown, pageUp, up | — |
| frame | — | **parity** help | back, colour, guide, layer, start, text-size, yes | — |
| function keys | — | **w4** compose, guide, inbox, layer-station | activity, layer-operate, main, outbox, pending, search, theme | S emcon, routes |
| footer | — | **real** main | — | — |
| question | — | **real** yes, no | — | — |
| fallback | — | **w4** guide | back, main | — |

## Additional controls and limits

- Compose fields, payload mode, templates and reference log have only partial coverage in
  `parity`, `real` and `w4`. The unsaved draft, copy, cancel and edit paths need their own checks.
- The service identity prompt, settings search, service choices, book import and
  selection, channel and schedule fields and step controls need checks beyond the initial read.
- Inbox filters, pending selection, report ranges, search fields, tag and correction
  dialogs, record editors and guide questions need checks of their entered values and outcomes.
- The status strip and idle state have a walk in `parity`. Theme, compact layout,
  text size, labels, help overlays, key lists and focus are view concerns. A UI assertion
  alone cannot prove storage.
- A disposable loopback run measures what this web build renders and what this core
  returns or stores. It cannot establish deployed kiosk and stand parity.
