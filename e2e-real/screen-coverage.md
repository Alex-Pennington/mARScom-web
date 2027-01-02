# Real-core screen walks for [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9)

Baseline [web #83](https://github.com/Alex-Pennington/mARScom-web/pull/83) at
`0a68cb395325dcf777704a295c46945dbabeaf29`. The [first inventory](https://github.com/Alex-Pennington/mARScom-web/blob/fe02d8a/e2e-real/screen-coverage.md) came before any new walks.
For run results, controls and commands, see [screen results](screen-results.md).
This is an inventory of test code, including red tests. A file name means `e2e-real/<name>.spec.ts`. A walk may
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

- **RADIO** means this would control hardware or the conditions for a transmission.
- **EMPTY** means the pair has no recording, decoded row or event to select. No synthetic data was injected.
- **NO UNIT** means the required device, controller or package is absent. Its absence or refusal can still be tested.
- **UNBOUND** means no action on a reachable screen invokes this sheet entry.

| Screen | Open | Actions with a walk | NONE and reason | Other owner |
| --- | --- | --- | --- | --- |
| MAIN | parity | **guide-work** guide / **message-work** received-up, received-down, received-open | EMPTY — decode-close, decode-view / RADIO — trim-off, trim-on | — |
| MSG-INBOX | real | **real** read, doneProcessed / **radio** reply / **selection-work** gotItQsl / **message-work** back, export, find, hideDelivered, mineOnly, new, showDone | — | S gotItReceipt |
| MSG-VIEW | real | **real** gotItQsl, nextTab, tag, setTheTag, back / **selection-work** up, down, pageUp, pageDown, reply / **message-work** close, close2, copyGroups, correct, discard, done, export, previousTab, saveTheCopy | — | S gotItReceipt, sendAgain, sendItAgain, close3 |
| MSG-COMPOSE | parity | **parity** template, urgency / **w4** next-field, back / **message-work** leaveDropIt, more, pasteCopied, procedure, stay, stay2 | — | S send |
| NET | operator-work | **operator-work** back, back-to-nets, check-in, check-out, close, open-by-hand, pick-station-next, pick-station-prev, read-again, read-again-schedule, save, schedule / **record-work** open-slot | — | S call-missing, call-roster |
| DUTY | operator-work | **operator-work** back, close, entry, off, on, read-again, save | — | — |
| MONTHLY | operator-work | **operator-work** back, read, read-field | — | — |
| CHAT | operator-work | **operator-work** back, read-again | — | S send |
| MSG-OUTBOX | real | **real** read, hold, cancel, release / **lookup-work** back, find, new | No outgoing row in the practice store and sending is assigned separately — export | S sendAgain |
| STATION | setup | **setup** done / **station-work** back, change, close, reread, service-call | Would replace a station identity and require restart — set | — |
| MSG-PENDING | real | **real** allDone / **message-work** back, discard, discardAll, done, otherList, read, readAgain | — | — |
| MSG-SEARCH | w2 | **w2** fields, search, read / **lookup-work** back, newSearch | — | — |
| MSG-ACTIVITY | w2 | **w2** clearView, eventsOf, nextTab / **lookup-work** back, down, first, lastTab, newest, pageDown, pageUp, up | — | — |
| MSG-REPORTS | w2 | **w2** station_log, comtrafstat, comtrafsum, export, days / **lookup-work** back, pageDown, pageUp | — | — |
| BBS-SETUP | w3-bbs | **w3-bbs** change, save, purge, count-ask, flip, set-it / **w4** back / **guide-work** again, close | — | — |
| BBS-GUARD | w3-bbs | **w3-bbs** a-add, a-remove, a-tab, g-add, g-tab, save / **guide-work** a-edit, again, back, close, g-edit, g-remove | — | — |
| BBS-ROUTES | S | — | — | S add, again, back, broadcast, close, down, edit, remove, rerun, routing-off, routing-on, save-rule, set-it, up |
| TUNER | station-work | **w3-tuner** ask-again, back | NO UNIT (only Back enabled on this pin) — again, antenna-1, antenna-2, bypass, close, full, memory, recall, store, tune | — |
| RESENDS | Z | — | — | Z again, back, drop, read, send, send-all, when-net, when-now |
| TRAINING | w4 | **w4** again, enter, leave / **station-work** back, reread | — | — |
| CALLS | radio | **station-work** again, all, back, done, filter, stations | EMPTY — details | — |
| HEARD | radio | **station-work** again, back, fav, fav-all | EMPTY — open | — |
| RADIO | radio | **radio** hold, hold-window, release, record / **radio** submit-hold, submit-record / **station-work** again-scanner, back, close | NO UNIT (no receiver table, audio or trim) — again-table, audio-down, audio-next, audio-up, trim, trim-off | — |
| HEALTH | radio | **station-work** again, back | — | — |
| CAPTURES | radio | **parity** play / **station-work** again, back, stop | — | — |
| RX-LOG | station-work | **station-work** again, back | EMPTY (no receiver log or audio) — clear, close, open, play, result, stop, stream | — |
| DETAILS | parity | **station-work** again, back, calls, health, stations | — | — |
| SETTINGS | parity | **selection-work** services, svc-toggle, svc-set / **station-work** steps / **record-work** again, back, book, change, channels, close, find, reset, save, schedule | — | S ale-off, ale-on, emcon-off, emcon-on, follow-on-off, follow-on-on |
| SCHEDULE | record-work | **record-work** add, back, close, edit, remove, reread, save | — | — |
| CHANNELS | record-work | **record-work** add, back, close, edit, reload, remove, reread, save | — | — |
| BOOK | selection-work | **selection-work** add-heard / **record-work** add, back, close, edit, export, import, import-save, remove, reread, save | RADIO (ALE link selection) — pick-ask, pick-close, pick-to | S ale-call, end-link |
| STEPS | station-work | **station-work** back, reread | NO UNIT (no controller or hardware attestation) — clear, make, run-test, service | — |
| FORMS | parity | **parity** fill / **station-work** again, back, close, edit, keep, put-back | — | S keymasters |
| FORM-EDIT | parity | **parity** run / **station-work** back | — | S queue |
| KEYS | parity | **parity** accept, accept-go, check, check-go | — | S again, back, refuse, install, load, open, remove, typing-close, zeroize / Z tape-close, tape-install, tape-load, tape-open, tape-zeroize |
| HELP | parity | **parity** back | — | — |
| NO-DATA | missing-store | **missing-store** back, go-on | — | — |
| guide | w4 | **w4** back, edit, put-back, save-page, open, start / **guide-work** ask-leave, ask-next, ask-send, back-page, close-editor, down, end, new-conversation, next, page-down, page-up, related, step, top, topic-next, topic-prev, up | NO UNIT (help choices require an installed help unit) — ask-choice / NO UNIT (reference PDFs absent from dist) — auxfog, nifog / UNBOUND — training | — |
| first-run | Z | — | — | Z set |
| list navigation | — | **real** undo / **message-work** down, end, home, pageDown, pageUp, up | — | — |
| frame | — | **parity** help / **real** yes / **guide-work** back, colour, guide, layer, start, text-size | — | — |
| function keys | — | **w4** compose, guide, inbox, layer-station / **lookup-work** activity, search, outbox / **guide-work** layer-operate, theme / **message-work** pending / **record-work** main | — | S emcon, routes |
| footer | — | **real** main | — | — |
| question | — | **real** yes, no | — | — |
| fallback | — | **w4** guide | UNBOUND (no registered screen uses the fallback component) — back, main | — |

## Reading the rows

- MSG-OUTBOX **new** is red on this branch. It blocks the final return to the filter and **back**. The same test reaches both on [the leave-dialog repair](https://github.com/Alex-Pennington/mARScom-web/pull/87).
- MSG-INBOX **gotItQsl** records a local acknowledgement only. The receipt action and the retransmit panel (including **close3**) are separate. No outgoing row is required for the reply draft.
- SETTINGS **svc-set** and BOOK **add-heard** exercise the selection and the No path. Both core reads must remain unchanged. CHANNELS **reload**, STEPS, RX-LOG and GUIDE chat use real refusals. CAPTURES **stop** is idle only.
- The frame table describes the HELP list of equivalent shortcuts. Shared actions have the same meaning on screens where they are enabled. **Open** names an entry path, not a separate proof of every alias or every field value.
- Other-owner rows identify the assignment boundary, including the key screens and sender controls. A name in the earlier tests is a source reference only. No run of another owner's work is claimed.
- This evidence covers the disposable pair. A deployed kiosk and controller stand comparison is still needed for audit 9.
