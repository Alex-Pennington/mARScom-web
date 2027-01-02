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

## Element ledger

[Audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9) lists 485 IDs in two blocks against Web `f12f132`. **172 tested, 3 gone, 310 open.** The order below matches the issue. Cases run against the assembled appliance core in a browser. A positive lookup, direct interaction or checked child scoped by the ID counts. An absence-only assertion, an unchecked string, a keyboard shortcut without a button lookup and a red test do not count. The original 32 cases at `c791f29` covered 28 literal and 7 other IDs by this rule. The separate missing-store run is required for `nodata-why` and the closed local help endpoint for `guide-ask-not-reachable`.

The linked line identifies the lookup, and the case line identifies the Playwright test. The MAIN navigation helper clicks each named button and checks the destination. Guide entry checks use a loop over three explicit pages. Pending label checks observe the rendered element before a fast reply removes it. The PDF checks verify frame URLs only. No reference documents are installed. Reserved items stay in the count until verified in a passing test or shown to be gone.

### Literal IDs

108 tested, 0 gone, **197 open**.

| ID | State | Evidence or reason |
| --- | --- | --- |
| `activity-q` | tested | [lookup-work L114](lookup-work.spec.ts#L114), case L76 |
| `alias-pane` | tested | [guide-work L138](guide-work.spec.ts#L138), case L87 |
| `atab-io` | tested | [lookup-work L105](lookup-work.spec.ts#L105), case L76 |
| `atab-msg` | tested | [lookup-work L106](lookup-work.spec.ts#L106), case L76 |
| `bbs-changed` | tested | [retention L36](retention.spec.ts#L36), case L7 |
| `bbs-error` | open | The pair serves bbs_get successfully. A failed read is needed for this error line. |
| `bbs-standing` | tested | [retention L17](retention.spec.ts#L17), case L7 |
| `blind-note` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `book` | tested | [record-work L46](record-work.spec.ts#L46), case L27 |
| `book-ale-answer` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `book-ale-call` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `book-ale-control` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `book-ale-pick` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `book-ale-why` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `book-auto` | tested | [selection-work L43](selection-work.spec.ts#L43), case L13 |
| `book-auto-unavailable` | open | The real settings table contains the automatic addition setting. |
| `book-edit` | tested | [record-work L38](record-work.spec.ts#L38), case L27 |
| `book-not-messages` | open | No entry marked unsuitable for messaging in this disposable book. |
| `book-to` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `call-inactive` | tested | [frame-panels L29](frame-panels.spec.ts#L29), case L9 |
| `call-prompt` | tested | [frame-panels L86](frame-panels.spec.ts#L86), case L72 |
| `calls-detail` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `calls-detail-title` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `calls-filter` | tested | [station-work L97](station-work.spec.ts#L97), case L78 |
| `calls-incoming` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `captures-folder` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-folders` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-list` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-no-source` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-playing` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `channels-edit` | tested | [record-work L166](record-work.spec.ts#L166), case L157 |
| `channels-edit-ant-note` | tested | [record-work L170](record-work.spec.ts#L170), case L157 |
| `channels-record` | tested | [record-work L197](record-work.spec.ts#L197), case L157 |
| `check-mark` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `clock` | tested | [frame-panels L19](frame-panels.spec.ts#L19), case L9 |
| `compose-dual` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-error` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-leave` | tested | [message-work L179](message-work.spec.ts#L179), case L143 |
| `compose-leave-title` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-leave-typed` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-payload-mode-label` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-send-voice-clip` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `compose-title` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `confirm-line` | open | Separate confirmation work. Checking the surrounding question is insufficient. |
| `confirm-no` | open | Separate confirmation work. Checking the surrounding question is insufficient. |
| `confirm-question` | open | Separate confirmation work. Checking the surrounding question is insufficient. |
| `confirm-title` | open | Separate confirmation work. Checking the surrounding question is insufficient. |
| `contact` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `coredown-band` | open | No disconnect after the healthy WebSocket opens in these walks. |
| `decode-tag` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `details-calls` | open | Station details and health tables need their own checks against the real snapshot. |
| `details-gps` | open | No receiver counters or GPS source. Equipment inputs are assigned separately. |
| `details-health` | open | Station details and health tables need their own checks against the real snapshot. |
| `details-lqa` | open | Station details and health tables need their own checks against the real snapshot. |
| `f-ant_rx` | tested | [record-work L168](record-work.spec.ts#L168), case L157 |
| `f-ant_tx` | tested | [record-work L169](record-work.spec.ts#L169), case L157 |
| `f-broadcast` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-correct` | tested | [message-work L125](message-work.spec.ts#L125), case L95 |
| `f-how` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-label` | tested | [record-work L167](record-work.spec.ts#L167), case L157 |
| `f-payload-mode` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `f-procedure` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `f-rule-key` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-service` | tested | [record-work L37](record-work.spec.ts#L37), case L27 |
| `f-setting` | tested | [record-work L235](record-work.spec.ts#L235), case L216 |
| `f-tag` | tested | [message-work L119](message-work.spec.ts#L119), case L95 |
| `f-tape` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-tx-de` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-tx-key` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `f-use` | tested | [record-work L171](record-work.spec.ts#L171), case L157 |
| `ff-service` | open | This picker is conditional on a traffic form. The template test opens BOOK. |
| `filter` | tested | [message-work L76](message-work.spec.ts#L76), case L45 |
| `form-result` | open | The template walk opens a form without running the action. |
| `form-service` | open | This picker is conditional on a traffic form. The template test opens BOOK. |
| `guide-ask-answer` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-ask-choices` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-ask-error` | tested | [guide-work L80](guide-work.spec.ts#L80), case L63 |
| `guide-ask-help` | tested | [guide-panels L199](guide-panels.spec.ts#L199), case L173 |
| `guide-ask-input` | tested | [guide-work L68](guide-work.spec.ts#L68), case L63 |
| `guide-ask-marks` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-ask-not-reachable` | tested | [guide-panels L200](guide-panels.spec.ts#L200), case L173 |
| `guide-ask-pick` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-ask-prompt` | tested | [guide-panels L178](guide-panels.spec.ts#L178), case L173 |
| `guide-ask-question` | tested | [guide-panels L195](guide-panels.spec.ts#L195), case L173 |
| `guide-ask-turn` | tested | [guide-panels L193](guide-panels.spec.ts#L193), case L173 |
| `guide-ask-turn-a` | tested | [guide-panels L198](guide-panels.spec.ts#L198), case L173 |
| `guide-ask-turns` | tested | [guide-panels L192](guide-panels.spec.ts#L192), case L173 |
| `guide-ask-waiting` | tested | [guide-panels L187](guide-panels.spec.ts#L187), case L173 |
| `guide-ask-you` | tested | [guide-panels L196](guide-panels.spec.ts#L196), case L173 |
| `guide-contents` | tested | [guide-work L39](guide-work.spec.ts#L39), case L7 |
| `guide-document` | tested | [guide-panels L66](guide-panels.spec.ts#L66), case L27 |
| `guide-editor` | tested | [guide-panels L54](guide-panels.spec.ts#L54), case L27 |
| `guide-error` | tested | [guide-panels L128](guide-panels.spec.ts#L128), case L102 |
| `guide-not-found` | tested | [guide-panels L121](guide-panels.spec.ts#L121), case L102 |
| `guide-opened` | tested | [guide-panels L44](guide-panels.spec.ts#L44), case L27 |
| `guide-reading` | tested | [guide-panels L31](guide-panels.spec.ts#L31), case L27 |
| `guide-see` | tested | [guide-panels L38](guide-panels.spec.ts#L38), case L27 |
| `guide-served` | tested | [guide-panels L152](guide-panels.spec.ts#L152), case L140 |
| `guide-steps` | tested | [guide-work L30](guide-work.spec.ts#L30), case L7 |
| `health-check` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-clock` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-engine` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-gps` | open | No receiver counters or GPS source. Equipment inputs are assigned separately. |
| `health-no-scanner` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-radio` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-radios` | open | Station details and health tables need their own checks against the real snapshot. |
| `health-scanlog` | open | Station details and health tables need their own checks against the real snapshot. |
| `heard-source` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `help-frame` | tested | [guide-panels L233](guide-panels.spec.ts#L233), case L223 |
| `help-from` | tested | [guide-panels L229](guide-panels.spec.ts#L229), case L223 |
| `help-own` | tested | [guide-panels L230](guide-panels.spec.ts#L230), case L223 |
| `help-states` | tested | [guide-panels L239](guide-panels.spec.ts#L239), case L223 |
| `inbox` | tested | [message-work L51](message-work.spec.ts#L51), case L45 |
| `inbox-check-legend` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `inc-call` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `inc-detail` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `inc-noradio` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `inc-own` | tested | [frame-panels L26](frame-panels.spec.ts#L26), case L9 |
| `inc-scanning` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `key-list` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `keys-cipher` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `keys-now` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `keys-published` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `keys-rally` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `keys-tape` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `listen-only` | tested | [frame-panels L86](frame-panels.spec.ts#L86), case L72 |
| `main-ale-up` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `main-call` | tested | [frame-panels L28](frame-panels.spec.ts#L28), case L9 |
| `main-contacts` | tested | [frame-panels L27](frame-panels.spec.ts#L27), case L9 |
| `main-decode` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-decode-close` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-decode-view` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-last-call` | tested | [frame-panels L30](frame-panels.spec.ts#L30), case L9 |
| `main-received` | tested | [message-work L31](message-work.spec.ts#L31), case L26 |
| `main-received-heard` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-rx` | tested | [frame-panels L25](frame-panels.spec.ts#L25), case L9 |
| `main-rx-none` | tested | [frame-panels L25](frame-panels.spec.ts#L25), case L9 |
| `main-services` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `main-signal` | tested | [frame-panels L31](frame-panels.spec.ts#L31), case L9 |
| `main-title` | tested | [frame-panels L20](frame-panels.spec.ts#L20), case L9 |
| `main-trim` | open | No trim offer from the controller-free pair. |
| `main-tx-indicator` | tested | [frame-panels L24](frame-panels.spec.ts#L24), case L9 |
| `more` | open | The selected practice list does not prove a further page is available. |
| `msg-list-group` | open | Separate OUTBOX work. The existing real-core return from the untouched draft is red. |
| `msg-list-head` | tested | [message-work L56](message-work.spec.ts#L56), case L45 |
| `no-header` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `nodata-why` | tested | [missing-store L30](missing-store.spec.ts#L30), case L10 |
| `outbox-counts` | open | Separate OUTBOX work. The existing real-core return from the untouched draft is red. |
| `outbox-state-help` | open | Separate OUTBOX work. The existing real-core return from the untouched draft is red. |
| `own-error` | open | The fixture has no rejected station identity on read. |
| `panel-bbs-edit` | tested | [retention L30](retention.spec.ts#L30), case L7 |
| `panel-purge` | tested | [retention L25](retention.spec.ts#L25), case L7 |
| `panel-tag` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `panel-transmit` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `panel-tune` | open | No fitted tuner. Unit panel assertions are assigned separately. |
| `pending-counts-format-errors` | open | Separate PENDING work. Existing row selection does not check this element. |
| `pending-counts-needs-action` | open | Separate PENDING work. Existing row selection does not check this element. |
| `preview` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `r-per` | tested | [lookup-work L137](lookup-work.spec.ts#L137), case L119 |
| `radio-audio` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-audio-error` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-channels` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-eng-decoder` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-eng-visits` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-hold` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-incoming` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-no-scanner` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-not-served` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-plan` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radios` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radios-why` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-receivers` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-stale` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-state` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-store` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-window` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `reference-log` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `reference-log-row` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `reference-old` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `report-error` | tested | [lookup-work L134](lookup-work.spec.ts#L134), case L119 |
| `report-note` | tested | [lookup-work L126](lookup-work.spec.ts#L126), case L119 |
| `report-title` | tested | [lookup-work L141](lookup-work.spec.ts#L141), case L119 |
| `resends-net` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-service` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-summary` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-when` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `roundtrip` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `routes-standing` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `routes-why-not` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `rt-unit` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `rule-service` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `rxlog-absent` | tested | [station-work L70](station-work.spec.ts#L70), case L65 |
| `rxlog-burst` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-burst-capture` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-burst-detail` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-burst-play` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-burst-title` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-count` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-filters` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-list` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-mark` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-result` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-stream` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-title` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `s-dtg` | tested | [lookup-work L32](lookup-work.spec.ts#L32), case L23 |
| `s-f-delivered` | tested | [lookup-work L33](lookup-work.spec.ts#L33), case L23 |
| `s-f-processed` | tested | [lookup-work L35](lookup-work.spec.ts#L35), case L23 |
| `s-f-unprocessed` | tested | [lookup-work L34](lookup-work.spec.ts#L34), case L23 |
| `s-serial` | tested | [lookup-work L31](lookup-work.spec.ts#L31), case L23 |
| `screen-BBS-SETUP` | tested | [retention L15](retention.spec.ts#L15), case L7 |
| `screen-CAPTURES` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `screen-DETAILS` | open | Station details and health tables need their own checks against the real snapshot. |
| `screen-HEALTH` | open | Station details and health tables need their own checks against the real snapshot. |
| `screen-MSG-COMPOSE` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `screen-MSG-OUTBOX` | open | Separate OUTBOX work. The existing real-core return from the untouched draft is red. |
| `screen-MSG-PENDING` | open | Separate PENDING work. Existing row selection does not check this element. |
| `screen-MSG-VIEW` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `screen-RADIO` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `screen-RX-LOG` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `screen-SETTINGS` | tested | [frame-panels L94](frame-panels.spec.ts#L94), case L72 |
| `screen-STEPS` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `screen-TUNER` | open | No fitted tuner. Unit panel assertions are assigned separately. |
| `screen-label` | tested | [frame-panels L18](frame-panels.spec.ts#L18), case L9 |
| `search` | tested | [lookup-work L64](lookup-work.spec.ts#L64), case L23 |
| `service-pick` | tested | [selection-work L27](selection-work.spec.ts#L27), case L13 |
| `service-state` | tested | [frame-panels L100](frame-panels.spec.ts#L100), case L72 |
| `services-published-key` | open | No published station key on this fixture. Key material is assigned separately. |
| `setting-edit` | tested | [record-work L234](record-work.spec.ts#L234), case L216 |
| `settings-ale` | open | No station controller or active ALE session. Calls and station control are out of scope. |
| `settings-emcon` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `settings-emcon-real` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `settings-emcon-restart` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `settings-filter` | tested | [record-work L226](record-work.spec.ts#L226), case L216 |
| `settings-find-none` | tested | [frame-panels L105](frame-panels.spec.ts#L105), case L72 |
| `settings-fixed-title` | open | Station details and health tables need their own checks against the real snapshot. |
| `settings-keying` | tested | [frame-panels L95](frame-panels.spec.ts#L95), case L72 |
| `settings-rows` | tested | [record-work L230](record-work.spec.ts#L230), case L216 |
| `settings-services` | tested | [selection-work L23](selection-work.spec.ts#L23), case L13 |
| `settings-table` | open | Station details and health tables need their own checks against the real snapshot. |
| `settings-why` | open | settings_list succeeds on this pair, so no refusal reason appears. |
| `shown-caption` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-class` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-dtg` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-key` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-more` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-more-label` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-more-value` | tested | [message-work L163](message-work.spec.ts#L163), case L143 |
| `shown-service` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-service-label` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-service-value` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `sig-sinad` | tested | [frame-panels L32](frame-panels.spec.ts#L32), case L9 |
| `sig-sync` | tested | [frame-panels L33](frame-panels.spec.ts#L33), case L9 |
| `st-counts` | tested | [frame-panels L37](frame-panels.spec.ts#L37), case L9 |
| `st-failed` | tested | [frame-panels L36](frame-panels.spec.ts#L36), case L9 |
| `st-gale-key` | open | The pair reports no keying service. Only the missing-unit explanation is drawn. |
| `st-link` | tested | [frame-panels L38](frame-panels.spec.ts#L38), case L9 |
| `st-net` | open | The net walk does not assert the active net counter. |
| `st-queued` | tested | [frame-panels L35](frame-panels.spec.ts#L35), case L9 |
| `st-scanner` | tested | [frame-panels L39](frame-panels.spec.ts#L39), case L9 |
| `st-services` | tested | [frame-panels L101](frame-panels.spec.ts#L101), case L72 |
| `station-call-locked` | open | The fixture station setting is editable. No lock reason is supplied. |
| `station-fresh` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `station-keying` | open | The pair reports no keying service. Only the missing-unit explanation is drawn. |
| `station-keying-how` | tested | [frame-panels L82](frame-panels.spec.ts#L82), case L72 |
| `station-keying-words` | tested | [frame-panels L82](frame-panels.spec.ts#L82), case L72 |
| `station-next` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `station-rows` | tested | [station-work L23](station-work.spec.ts#L23), case L15 |
| `station-service-call` | tested | [frame-panels L78](frame-panels.spec.ts#L78), case L72 |
| `status-strip` | tested | [frame-panels L34](frame-panels.spec.ts#L34), case L9 |
| `steps` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `steps-head` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `steps-next` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `steps-note` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `steps-why` | tested | [station-work L55](station-work.spec.ts#L55), case L47 |
| `title-bar` | tested | [frame-panels L16](frame-panels.spec.ts#L16), case L9 |
| `tpl-panel` | tested | [station-work L214](station-work.spec.ts#L214), case L192 |
| `training-old` | open | Training panel inputs are assigned separately. The store switch in setup is insufficient evidence. |
| `training-real` | open | Training panel inputs are assigned separately. The store switch in setup is insufficient evidence. |
| `training-state` | open | Training panel inputs are assigned separately. The store switch in setup is insufficient evidence. |
| `tuner-body` | open | No fitted tuner. Unit panel assertions are assigned separately. |
| `tuner-channel` | open | No fitted tuner. Unit panel assertions are assigned separately. |
| `tuner-not-fitted` | tested | [station-work L170](station-work.spec.ts#L170), case L163 |
| `tx-indicator` | tested | [frame-panels L22](frame-panels.spec.ts#L22), case L9 |
| `tx-sends` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `view-arrived` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-arrived-title` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-check` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-error` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-from` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-head` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-head-dtg` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-head-prec` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-head-prec-label` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-head-record` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-heading` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-ack` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-ack-label` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-delivery` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-delivery-label` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-receipt` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-mark-receipt-label` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-receipt-for` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-to` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-unverified` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `view-voice` | open | Separate message view work. The current selection and edit tests do not check this element. |

### Other IDs

64 tested, 3 gone, **113 open**.

| ID | State | Evidence or reason |
| --- | --- | --- |
| `action-/` | tested | [message-work L73](message-work.spec.ts#L73), case L45 |
| `action-2` | tested | [frame-panels L60](frame-panels.spec.ts#L60), case L54 |
| `action-A` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `action-D` | open | The letter is reused. No passing case here verifies that particular button. |
| `action-Delete` | tested | [guide-work L157](guide-work.spec.ts#L157), case L87 |
| `action-E` | tested | [station-work L209](station-work.spec.ts#L209), case L192 |
| `action-Enter` | tested | [message-work L85](message-work.spec.ts#L85), case L45 |
| `action-Escape` | tested | [guide-work L151](guide-work.spec.ts#L151), case L87 |
| `action-K` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `action-P` | tested | [retention L24](retention.spec.ts#L24), case L7 |
| `action-R` | open | Training panel inputs are assigned separately. The store switch in setup is insufficient evidence. |
| `action-X` | open | The letter is reused. No passing case here verifies that particular button. |
| `action-a` | tested | [frame-panels L64](frame-panels.spec.ts#L64), case L54 |
| `action-d` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `action-e` | tested | [message-work L82](message-work.spec.ts#L82), case L45 |
| `action-g` | tested | [frame-panels L67](frame-panels.spec.ts#L67), case L54 |
| `action-h` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `action-l` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `action-m` | tested | [frame-panels L58](frame-panels.spec.ts#L58), case L54 |
| `action-q` | open | Back is exercised, but the alternate Start button has no passing lookup. |
| `action-r` | tested | [frame-panels L65](frame-panels.spec.ts#L65), case L54 |
| `action-s` | tested | [frame-panels L63](frame-panels.spec.ts#L63), case L54 |
| `action-t` | tested | [frame-panels L68](frame-panels.spec.ts#L68), case L54 |
| `action-u` | open | Undo runs by keyboard. No assertion on its button. |
| `action-v` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `action-w` | tested | [frame-panels L66](frame-panels.spec.ts#L66), case L54 |
| `action-x` | tested | [frame-panels L69](frame-panels.spec.ts#L69), case L54 |
| `action-y` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `alias-empty` | tested | [guide-work L138](guide-work.spec.ts#L138), case L87 |
| `bbs-row-accept` | tested | [retention L20](retention.spec.ts#L20), case L7 |
| `bbs-row-ack` | tested | [retention L21](retention.spec.ts#L21), case L7 |
| `bbs-val-accept` | tested | [retention L20](retention.spec.ts#L20), case L7 |
| `bbs-val-ack` | tested | [retention L21](retention.spec.ts#L21), case L7 |
| `bbs-val-machine_mode` | tested | [retention L18](retention.spec.ts#L18), case L7 |
| `bbs-val-purge_days` | tested | [retention L22](retention.spec.ts#L22), case L7 |
| `bbs-val-zee_multi` | tested | [retention L19](retention.spec.ts#L19), case L7 |
| `book-row-0` | tested | [record-work L60](record-work.spec.ts#L60), case L27 |
| `book-row-1` | open | The edit and restore walk never verifies this additional indexed row. |
| `calls-list-empty` | tested | [station-work L95](station-work.spec.ts#L95), case L78 |
| `calls-list-row-0` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `calls-list-row-1` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `calls-list-row-2` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `captures-list-row-0` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-list-row-1` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `captures-list-row-3` | open | Reserved capture inputs and playback. No recorded source on the ordinary pair. |
| `channels-row-0` | tested | [record-work L196](record-work.spec.ts#L196), case L157 |
| `channels-row-2` | open | The edit and restore walk never verifies this additional indexed row. |
| `channels-row-3` | open | The edit and restore walk never verifies this additional indexed row. |
| `channels-row-4` | open | The edit and restore walk never verifies this additional indexed row. |
| `errors-row-0` | tested | [message-work L211](message-work.spec.ts#L211), case L188 |
| `f-call` | tested | [record-work L36](record-work.spec.ts#L36), case L27 |
| `f-minutes` | tested | [record-work L120](record-work.spec.ts#L120), case L89 |
| `f-more-area` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `f-more-calls` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `f-more-svc_text` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `f-ri` | tested | [record-work L39](record-work.spec.ts#L39), case L27 |
| `f-time` | tested | [record-work L98](record-work.spec.ts#L98), case L89 |
| `ff-ant_rx` | open | Generated by a form field key in FormEdit.tsx. No matching field in the BOOK template walk. |
| `ff-ant_tx` | open | Generated by a form field key in FormEdit.tsx. No matching field in the BOOK template walk. |
| `ff-fingerprint` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `ff-passphrase` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `ff-text` | open | Generated by a form field key in FormEdit.tsx. No matching field in the BOOK template walk. |
| `fkey-F1` | open | Keyboard navigation alone does not exercise the function row button. |
| `fkey-F10` | tested | [frame-panels L50](frame-panels.spec.ts#L50), case L9 |
| `fkey-F11` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `fkey-F12` | open | Keyboard navigation alone does not exercise the function row button. |
| `fkey-F3` | tested | [frame-panels L59](frame-panels.spec.ts#L59), case L54 |
| `fkey-F4` | open | Keyboard navigation alone does not exercise the function row button. |
| `fkey-F5` | open | Keyboard navigation alone does not exercise the function row button. |
| `fkey-F6` | tested | [frame-panels L62](frame-panels.spec.ts#L62), case L54 |
| `fkey-F8` | tested | [frame-panels L41](frame-panels.spec.ts#L41), case L9 |
| `fkey-F9` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `forms-list-row-0` | tested | [station-work L206](station-work.spec.ts#L206), case L192 |
| `guard-row-1` | open | The edit and restore walk never verifies this additional indexed row. |
| `guide-ask-choice-1` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-ask-choice-3` | open | No answering help service on the pair. The two refusal paths cannot prove an answer or choices. |
| `guide-entry-FORM-KEY_OPEN` | tested | [guide-panels L90](guide-panels.spec.ts#L90), case L27 |
| `guide-entry-MSG-INBOX` | tested | [guide-panels L90](guide-panels.spec.ts#L90), case L27 |
| `guide-entry-TYPE-FREE_FORM` | tested | [guide-panels L90](guide-panels.spec.ts#L90), case L27 |
| `guide-see-EMCON` | tested | [guide-panels L41](guide-panels.spec.ts#L41), case L27 |
| `guide-step-KEYS` | tested | [guide-panels L83](guide-panels.spec.ts#L83), case L27 |
| `guide-step-SETUP` | tested | [guide-panels L82](guide-panels.spec.ts#L82), case L27 |
| `guide-steps-cell-done` | tested | [guide-panels L81](guide-panels.spec.ts#L81), case L27 |
| `guide-topic-ask` | tested | [guide-work L67](guide-work.spec.ts#L67), case L63 |
| `guide-topic-screen` | tested | [guide-panels L37](guide-panels.spec.ts#L37), case L27 |
| `heard-list-row-0` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `heard-list-row-1` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `heard-list-row-4` | open | Separate controller history work. No corresponding call or heard station in the empty pair. |
| `inbox-row-1` | tested | [message-work L101](message-work.spec.ts#L101), case L95 |
| `inbox-row-2` | tested | [message-work L54](message-work.spec.ts#L54), case L45 |
| `inbox-row-3` | tested | [message-work L55](message-work.spec.ts#L55), case L45 |
| `issue-more-area` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `issue-subject` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `issue-text` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `issue-to_station` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `keying-world` | gone | Station.tsx keyingLines emits only ptt_line, engineering_readouts, station and updated_at. |
| `keys-list-row-0` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `list-head-1` | open | Separate PENDING work. Existing row selection does not check this element. |
| `main-decode-channel` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-decode-modem` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `main-rx-draws857` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `main-rx-ft897` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `main-rx-ft897d` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `main-rx-rsp2` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `main-rx-rtl-two` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `main-world` | gone | Explicitly retired in src/testid.test.ts (GONE_ON_PURPOSE) and absent from the generated sites. |
| `outbox-empty` | open | The OUTBOX walk reaches the empty list but fails on compose-leave after Back, so the case earns no credit. |
| `outbox-row-0` | open | The practice store has no outgoing items. Creating one by sending is separate work. |
| `outbox-row-1` | open | The practice store has no outgoing items. Creating one by sending is separate work. |
| `r-day-14` | tested | [lookup-work L128](lookup-work.spec.ts#L128), case L119 |
| `r-day-3` | tested | [lookup-work L131](lookup-work.spec.ts#L131), case L119 |
| `radio-audio-ft897d-card` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-audio-rsp2-card` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-audio-rsp2-why` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-alpha` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-draws857-channel` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-draws857-name` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-ft897d` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-ft897d-channel` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-ft897d-name` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-rsp2` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-rsp2-channel` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-rsp2-mode` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-radio-rsp2-name` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-receiver-ft897d` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-receiver-rsp2-label` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-receiver-rsp2-state` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `radio-receiver-rsp2-why` | open | Separate radio panel work. The controller-free pair provides no fitted radios. |
| `rail-BBS-SETUP` | tested | [retention L14](retention.spec.ts#L14), case L7 |
| `rail-DETAILS` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `rail-MSG-COMPOSE` | tested | [frame-panels L56](frame-panels.spec.ts#L56), case L54 |
| `rail-MSG-INBOX` | tested | [frame-panels L57](frame-panels.spec.ts#L57), case L54 |
| `rail-RADIO` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `rail-TUNER` | open | Shortcut on a separately owned equipment or status panel. No proven button lookup here. |
| `recv-AMD` | open | No matching receive, decode or check record in these walks. The practice list exercises MSG rows. |
| `recv-MSG` | tested | [message-work L33](message-work.spec.ts#L33), case L26 |
| `resends-empty` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-row-0` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-row-1` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-row-2` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `resends-row-3` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `rt-last` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `rt-last-text` | open | The core refuses steps without a station controller. Unit panels are assigned separately. |
| `rxlog-burst-line-0` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-burst-line-2` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-list-empty` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-list-row-0` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-list-row-1` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `rxlog-list-row-2` | open | Reserved receive input work. No receiver has written a log on this pair. |
| `schedule-row-0` | tested | [record-work L112](record-work.spec.ts#L112), case L89 |
| `schedule-row-1` | open | The edit and restore walk never verifies this additional indexed row. |
| `screen-DEV-CONFIRM` | gone | No DEV-CONFIRM screen in src/screens.ts or src/screens/index.tsx. Placeholder renders only registered IDs. |
| `search-empty` | tested | [lookup-work L39](lookup-work.spec.ts#L39), case L23 |
| `search-row-2` | tested | [lookup-work L63](lookup-work.spec.ts#L63), case L23 |
| `services-rows-row-0` | tested | [frame-panels L96](frame-panels.spec.ts#L96), case L72 |
| `services-rows-row-1` | tested | [frame-panels L97](frame-panels.spec.ts#L97), case L72 |
| `set-favourite_count` | open | Station details and health tables need their own checks against the real snapshot. |
| `set-own_addresses` | open | Station details and health tables need their own checks against the real snapshot. |
| `set-plan_labels` | open | Station details and health tables need their own checks against the real snapshot. |
| `set-route` | open | Station details and health tables need their own checks against the real snapshot. |
| `set-send_queue` | open | Station details and health tables need their own checks against the real snapshot. |
| `set-stale` | open | Station details and health tables need their own checks against the real snapshot. |
| `setup-f-net_word` | open | Reserved for send, resend, silence, routing, key, startup or start-screen service work. |
| `shown-area` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-country` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-net_flag` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-net_word` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-originator` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-remarks` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-subj` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-to` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `shown-to_station` | open | Separate COMPOSE work. No positive assertion for this field in a passing walk here. |
| `st-gaps` | open | No receiver counters or GPS source. Equipment inputs are assigned separately. |
| `st-gps` | open | No receiver counters or GPS source. Equipment inputs are assigned separately. |
| `st-health` | tested | [frame-panels L40](frame-panels.spec.ts#L40), case L9 |
| `st-overloads` | open | No receiver counters or GPS source. Equipment inputs are assigned separately. |
| `station-rows-row-0` | tested | [frame-panels L81](frame-panels.spec.ts#L81), case L72 |
| `tab-TEXT` | open | Separate message view work. The current selection and edit tests do not check this element. |
| `toggle-D` | tested | [message-work L68](message-work.spec.ts#L68), case L45 |
| `toggle-P` | tested | [message-work L69](message-work.spec.ts#L69), case L45 |
