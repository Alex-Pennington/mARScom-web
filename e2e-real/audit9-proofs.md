# Audit 9 proof index

The first 399 entries are unchanged from [the requested sample population](https://github.com/Alex-Pennington/mARScom-web/blob/46f92b751192d11920a4ae78621c9e72c179d711/e2e-real/audit9-proofs.md).
Eight [receive checks](receive-replay.md) from a6cf214 follow them in the same table, for 407 total.
The independent auditor chooses the sample. No review verdict is recorded here.

Find an element by name. Its test link opens the exact declaration at the listed
Web revision. Both log columns lead to the paired evidence. A case can check
several elements. A failure establishes that the case detected the deliberate
breakage or original defect. It does not prove that each assertion was separately
disabled. The [ledger](audit9.tsv) identifies the individual checks.

| Evidence available | Elements | Reading the links |
| --- | ---: | --- |
| Playwright excerpts, matching case and source location | 129 | Pass and fail refer to the same test entry. |
| Playwright excerpts, earlier negative control | 81 | The failure source is linked separately. |
| Playwright excerpts, negative revision unpinned | 126 | The title and file match. The original run did not record a revision. |
| Station owner reports | 71 | These link to published results. Raw runner logs were unavailable here. |

For the station rows, [the owner’s control table](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L24)
describes the changed function and the observed result on 021d12a.
Two RADIO controls marked **successor** concern a later split or extended
case. The pass revision is the one in the inventory. Draft #94 reports the
separate stale-row regression. These are owner reports across revisions.
No independent stand run or full release pass is implied.

[New controls for all 15 cases with unpinned failure logs](paired-recheck.md#additional-controls-for-the-auditor) cover 126 entries. The original logs and counts below are unchanged.

## Elements

| Element | Test name | Commit | Passing log | Broken-page log |
| --- | --- | --- | --- | --- |
| `activity-q` | [ACTIVITY follows the core stream, scrolls and clears only the displayed events](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L76) | `952b7c8` | [Pass 001](#run-001) | [Fail 001 · earlier](#run-001) |
| `alias-pane` | [BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L93) | `952b7c8` | [Pass 002](#run-002) | [Fail 002 · earlier](#run-002) |
| `atab-io` | [ACTIVITY follows the core stream, scrolls and clears only the displayed events](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L76) | `952b7c8` | [Pass 001](#run-001) | [Fail 001 · earlier](#run-001) |
| `atab-msg` | [ACTIVITY follows the core stream, scrolls and clears only the displayed events](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L76) | `952b7c8` | [Pass 001](#run-001) | [Fail 001 · earlier](#run-001) |
| `bbs-changed` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-error` | [Link loss warns the operator and navigation fails closed until a real reply returns](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L61) | `03250d7` | [Pass 004](#run-004) | [Fail 004](#run-004) |
| `bbs-standing` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `blind-note` | [COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L137) | `03250d7` | [Pass 005](#run-005) | [Fail 005](#run-005) |
| `book` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `book-ale-pick` | [BOOK distinguishes an ALE-only entry and cancels destination selection before a call](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L100) | `b6c3bd4` | [Pass 007](#run-007) | [Fail 007](#run-007) |
| `book-ale-why` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `book-auto` | [SETTINGS rechecks services before asking and keeps both selections unchanged on No](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/selection-work.spec.ts#L14) | `952b7c8` | [Pass 009](#run-009) | [Fail 009 · earlier](#run-009) |
| `book-auto-unavailable` | [Link loss warns the operator and navigation fails closed until a real reply returns](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L61) | `03250d7` | [Pass 004](#run-004) | [Fail 004](#run-004) |
| `book-edit` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `book-not-messages` | [BOOK distinguishes an ALE-only entry and cancels destination selection before a call](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L100) | `b6c3bd4` | [Pass 007](#run-007) | [Fail 007](#run-007) |
| `book-to` | [BOOK distinguishes an ALE-only entry and cancels destination selection before a call](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L100) | `b6c3bd4` | [Pass 007](#run-007) | [Fail 007](#run-007) |
| `call-inactive` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `call-prompt` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `calls-detail` | [CALLS opens the details of a call with the text that was sent in it, and closes them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-heard.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L43) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L43) |
| `calls-detail-title` | [CALLS opens the details of a call with the text that was sent in it, and closes them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-heard.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L43) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L43) |
| `calls-filter` | [DETAILS leads to real calls, favourite filters and health without inventing contacts](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L78) | `952b7c8` | [Pass 012](#run-012) | [Fail 012 · earlier](#run-012) |
| `calls-incoming` | [CALLS says INCOMING when a station calls this one](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-heard.spec.ts#L61) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L44) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L44) |
| `captures-folder` | [CAPTURES lists the recordings with why, channel and decoded bursts, and the folders it read](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) |
| `captures-folders` | [CAPTURES lists the recordings with why, channel and decoded bursts, and the folders it read](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) |
| `captures-list` | [CAPTURES lists the recordings with why, channel and decoded bursts, and the folders it read](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) |
| `captures-no-source` | [CAPTURES says why it can not name the radio when the core started again and the controller does not answer](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L57) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L47) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L47) |
| `captures-playing` | [CAPTURES plays the picked recording with its real sound, and stops it](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L34) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L46) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L46) |
| `channels-edit` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `channels-edit-ant-note` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `channels-record` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `clock` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `compose-error` | [COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L137) | `03250d7` | [Pass 005](#run-005) | [Fail 005](#run-005) |
| `compose-leave` | [COMPOSE copies real message groups, keeps a draft twice and drops it without queuing](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L144) | `952b7c8` | [Pass 014](#run-014) | [Fail 014 · earlier](#run-014) |
| `compose-leave-title` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `compose-leave-typed` | [COMPOSE still asks after the operator clears a nonempty default and keeps the edit on No](https://github.com/Alex-Pennington/mARScom-web/blob/12047af47b4fbf4611d30809e9f769681068f6ac/e2e-real/compose-leave.spec.ts#L28) | `12047af` | [Pass 016](#run-016) | [Fail 016 · earlier](#run-016) |
| `compose-payload-mode-label` | [COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L137) | `03250d7` | [Pass 005](#run-005) | [Fail 005](#run-005) |
| `compose-send-voice-clip` | [COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L137) | `03250d7` | [Pass 005](#run-005) | [Fail 005](#run-005) |
| `compose-title` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `confirm-line` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `confirm-question` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `contact` | [MAIN and HEARD list unheard favourites in file order with no word log](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L10) | `b6c3bd4` | [Pass 018](#run-018) | [Fail 018](#run-018) |
| `coredown-band` | [Link loss warns the operator and navigation fails closed until a real reply returns](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L61) | `03250d7` | [Pass 004](#run-004) | [Fail 004](#run-004) |
| `details-calls` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `details-gps` | [DETAILS distinguishes no fix from a missing GPS](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/gps-fixture.spec.ts#L27) | `03250d7` | [Pass 020](#run-020) | [Fail 020](#run-020) |
| `details-health` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `details-lqa` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `f-ant_rx` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `f-ant_tx` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `f-broadcast` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `f-correct` | [VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L96) | `952b7c8` | [Pass 022](#run-022) | [Fail 022 · earlier](#run-022) |
| `f-label` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `f-payload-mode` | [COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L137) | `03250d7` | [Pass 005](#run-005) | [Fail 005](#run-005) |
| `f-rule-key` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `f-service` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `f-setting` | [SETTINGS filters by the core label, changes book additions, then restores the default](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L216) | `952b7c8` | [Pass 023](#run-023) | [Fail 023 · earlier](#run-023) |
| `f-tag` | [VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L96) | `952b7c8` | [Pass 022](#run-022) | [Fail 022 · earlier](#run-022) |
| `f-use` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `filter` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `guide-ask-error` | [GUIDE shows the real missing help-unit refusal, then clears the conversation](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L69) | `952b7c8` | [Pass 025](#run-025) | [Fail 025 · earlier](#run-025) |
| `guide-ask-help` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-input` | [GUIDE shows the real missing help-unit refusal, then clears the conversation](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L69) | `952b7c8` | [Pass 025](#run-025) | [Fail 025 · earlier](#run-025) |
| `guide-ask-not-reachable` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 027](#run-027) | [Fail 027](#run-027) |
| `guide-ask-prompt` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-question` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-turn` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-turn-a` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-turns` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-waiting` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-ask-you` | [GUIDE Ask keeps the question and labels the actual help failure without inventing an answer](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L174) | `952b7c8` | [Pass 026](#run-026) | [Fail 026 · unpinned](#run-026) |
| `guide-contents` | [GUIDE navigates the core index and keeps a cancelled page edit out of storage](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L8) | `952b7c8` | [Pass 028](#run-028) | [Fail 028 · earlier](#run-028) |
| `guide-document` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-editor` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-error` | [GUIDE distinguishes a missing screen mapping from an absent linked page](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L103) | `952b7c8` | [Pass 030](#run-030) | [Fail 030 · unpinned](#run-030) |
| `guide-not-found` | [GUIDE distinguishes a missing screen mapping from an absent linked page](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L103) | `952b7c8` | [Pass 030](#run-030) | [Fail 030 · unpinned](#run-030) |
| `guide-opened` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-reading` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-see` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-served` | [GUIDE labels an English fallback only when the core reports it](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L141) | `952b7c8` | [Pass 031](#run-031) | [Fail 031 · unpinned](#run-031) |
| `guide-steps` | [GUIDE navigates the core index and keeps a cancelled page edit out of storage](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L8) | `952b7c8` | [Pass 028](#run-028) | [Fail 028 · earlier](#run-028) |
| `health-check` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `health-clock` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `health-engine` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `health-gps` | [HEALTH reads the same GPS state on opening from DETAILS](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/gps-fixture.spec.ts#L35) | `03250d7` | [Pass 032](#run-032) | [Fail 032](#run-032) |
| `health-no-scanner` | [HEALTH at the radio head says that no scanner is fitted](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L61) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L60) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L60) |
| `health-radios` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `health-scanlog` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `heard-source` | [HEARD lists the stations heard, with where the list comes from, and Enter opens the calls of the picked one](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-heard.spec.ts#L19) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L42) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L42) |
| `help-frame` | [HELP separates current actions from frame keys and preserves the original screen](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L224) | `952b7c8` | [Pass 033](#run-033) | [Fail 033 · unpinned](#run-033) |
| `help-from` | [HELP separates current actions from frame keys and preserves the original screen](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L224) | `952b7c8` | [Pass 033](#run-033) | [Fail 033 · unpinned](#run-033) |
| `help-own` | [HELP separates current actions from frame keys and preserves the original screen](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L224) | `952b7c8` | [Pass 033](#run-033) | [Fail 033 · unpinned](#run-033) |
| `help-states` | [HELP separates current actions from frame keys and preserves the original screen](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L224) | `952b7c8` | [Pass 033](#run-033) | [Fail 033 · unpinned](#run-033) |
| `inbox` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `inc-call` | [MAIN shows the call to this station, then the scan, and the newest line of each receiver](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L36) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) |
| `inc-detail` | [MAIN shows the call to this station, then the scan, and the newest line of each receiver](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L36) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) |
| `inc-noradio` | [MAIN explains why the launcher has no radio](https://github.com/Alex-Pennington/mARScom-web/blob/0e2b6ed0005359a6bca628a23c0bc057572b8c21/e2e-real/no-radio.spec.ts#L5) | `0e2b6ed` | [Pass 034](#run-034) | [Fail 034](#run-034) |
| `inc-own` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `inc-scanning` | [MAIN shows the call to this station, then the scan, and the newest line of each receiver](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L36) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L58) |
| `key-list` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `listen-only` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `main-call` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-contacts` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-decode` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-decode-close` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-decode-view` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-last-call` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-received` | [MAIN moves between real received rows and opens the selected message](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L27) | `952b7c8` | [Pass 035](#run-035) | [Fail 035 · earlier](#run-035) |
| `main-received-heard` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-rx` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-rx-none` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-services` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `main-signal` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-title` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `main-trim` | [MAIN offers the trim of a scan over 15 s](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L50) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L59) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L59) |
| `main-tx-indicator` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `more` | [Practice reports real silence separately and shows more only for a truncated inbox](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L29) | `03250d7` | [Pass 037](#run-037) | [Fail 037](#run-037) |
| `msg-list-group` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `msg-list-head` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `nodata-why` | [NO-DATA follows the actual store state and never displays the root path](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/missing-store.spec.ts#L10) | `952b7c8` | [Pass 039](#run-039) | [Fail 039 · earlier](#run-039) |
| `own-error` | [MAIN distinguishes an unreadable identity from a missing identity](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/fixture-services.spec.ts#L14) | `b6c3bd4` | [Pass 040](#run-040) | [Fail 040](#run-040) |
| `panel-bbs-edit` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `panel-purge` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `panel-tag` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 041](#run-041) | [Fail 041](#run-041) |
| `panel-tune` | [TUNER opens the choice of tune and closes it again with nothing sent](https://github.com/Alex-Pennington/mARScom-web/blob/83e75513e2a6c04a117eb633e239b2f0dc9d0893/e2e-real/units-tuner.spec.ts#L91) | `83e7551` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/pull/92) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L30) |
| `pending-counts-needs-action` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `r-per` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `radio-audio` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-audio-error` | [RADIO says so when the station controller stops answering, for the radios and for the sound cards](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L159) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner successor](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L61) |
| `radio-channels` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-eng-decoder` | [RADIO shows the decoder and the visits only with the engineering readouts on](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L134) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L39) |
| `radio-eng-visits` | [RADIO shows the decoder and the visits only with the engineering readouts on](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L134) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L39) |
| `radio-hold` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-incoming` | [RADIO names the station that calls this one](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L125) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L38) |
| `radio-no-scanner` | [RADIO at the radio head: no scanner, only the table of radios](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L172) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner successor](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L41) |
| `radio-plan` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radios` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radios-why` | [RADIO does not show the last state of the radios as the state now when the controller stops answering](https://github.com/Alex-Pennington/mARScom-web/blob/fe796324fa2355a24da2dc2a453dbf952a32a50e/e2e-real/units-radio.spec.ts#L169) | `fe79632` | [Owner pass ×2](https://github.com/Alex-Pennington/mARScom-web/pull/94) | [Owner failure ×2](https://github.com/Alex-Pennington/mARScom-web/pull/94) |
| `radio-stale` | [RADIO keeps the last state, and says so, when the scanner stops answering](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L147) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L40) |
| `radio-state` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-store` | [RADIO at the radio head: no data disk, no scanner, only the table of radios](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-radio.spec.ts#L180) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L41) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L41) |
| `radio-window` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `reference-log` | [COMPOSE shows every worked service log read-only while the recipient is blank](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/fixture-services.spec.ts#L41) | `b6c3bd4` | [Pass 043](#run-043) | [Fail 043](#run-043) |
| `reference-log-row` | [COMPOSE marks each replayed reference old using the worked service threshold](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L42) | `fd31380` | [Pass 044](#run-044) | [Fail 044](#run-044) |
| `reference-old` | [COMPOSE marks each replayed reference old using the worked service threshold](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L42) | `fd31380` | [Pass 044](#run-044) | [Fail 044](#run-044) |
| `report-error` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `report-note` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `report-title` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `resends-net` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `resends-service` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `resends-summary` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `resends-when` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `roundtrip` | [STEPS confirms the dummy load with its typed answer and y, and clears it again](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L69) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L52) |
| `routes-standing` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `routes-why-not` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `rt-unit` | [STEPS confirms the dummy load with its typed answer and y, and clears it again](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L69) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L52) |
| `rule-service` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `rxlog-absent` | [RX-LOG uses the core reason for a missing receiver log after refresh](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L65) | `952b7c8` | [Pass 046](#run-046) | [Fail 046 · earlier](#run-046) |
| `rxlog-burst` | [RX-LOG opens a burst with its lines and its recording, and plays it from the burst](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) |
| `rxlog-burst-capture` | [RX-LOG opens a burst with its lines and its recording, and plays it from the burst](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) |
| `rxlog-burst-detail` | [RX-LOG opens a burst with its lines and its recording, and plays it from the burst](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) |
| `rxlog-burst-play` | [RX-LOG opens a burst with its lines and its recording, and plays it from the burst](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) |
| `rxlog-burst-title` | [RX-LOG opens a burst with its lines and its recording, and plays it from the burst](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L42) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L49) |
| `rxlog-count` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-filters` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-list` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-mark` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-result` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-stream` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `rxlog-title` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `s-dtg` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `s-f-delivered` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `s-f-processed` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `s-f-unprocessed` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `s-serial` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `screen-BBS-SETUP` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `screen-CAPTURES` | [CAPTURES lists the recordings with why, channel and decoded bursts, and the folders it read](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L45) |
| `screen-DETAILS` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `screen-HEALTH` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `screen-MSG-COMPOSE` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `screen-MSG-OUTBOX` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `screen-MSG-PENDING` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `screen-MSG-VIEW` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 041](#run-041) | [Fail 041](#run-041) |
| `screen-RADIO` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `screen-RX-LOG` | [RX-LOG lists the decoder lines and steps its filters](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-rxlog.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L48) |
| `screen-SETTINGS` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `screen-STEPS` | [STEPS shows each step from the controller, and v picks the next service](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L31) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L51) |
| `screen-TUNER` | [TUNER shows the unit, its channel and its relays, and 1, 2 and b move the real relays](https://github.com/Alex-Pennington/mARScom-web/blob/83e75513e2a6c04a117eb633e239b2f0dc9d0893/e2e-real/units-tuner.spec.ts#L24) | `83e7551` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/pull/92) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L29) |
| `screen-label` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `search` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `service-pick` | [SETTINGS rechecks services before asking and keeps both selections unchanged on No](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/selection-work.spec.ts#L14) | `952b7c8` | [Pass 009](#run-009) | [Fail 009 · earlier](#run-009) |
| `service-state` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `services-published-key` | [SETTINGS names only worked services with the published-key notice](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/fixture-services.spec.ts#L27) | `b6c3bd4` | [Pass 048](#run-048) | [Fail 048](#run-048) |
| `setting-edit` | [SETTINGS filters by the core label, changes book additions, then restores the default](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L216) | `952b7c8` | [Pass 023](#run-023) | [Fail 023 · earlier](#run-023) |
| `settings-emcon` | [SETTINGS reports restart silence and F11 cancellation preserves the core state](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L15) | `03250d7` | [Pass 049](#run-049) | [Fail 049](#run-049) |
| `settings-emcon-real` | [Practice reports real silence separately and shows more only for a truncated inbox](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L29) | `03250d7` | [Pass 037](#run-037) | [Fail 037](#run-037) |
| `settings-emcon-restart` | [SETTINGS reports restart silence and F11 cancellation preserves the core state](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L15) | `03250d7` | [Pass 049](#run-049) | [Fail 049](#run-049) |
| `settings-filter` | [SETTINGS filters by the core label, changes book additions, then restores the default](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L216) | `952b7c8` | [Pass 023](#run-023) | [Fail 023 · earlier](#run-023) |
| `settings-find-none` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `settings-fixed-title` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `settings-keying` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `settings-rows` | [SETTINGS filters by the core label, changes book additions, then restores the default](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L216) | `952b7c8` | [Pass 023](#run-023) | [Fail 023 · earlier](#run-023) |
| `settings-services` | [SETTINGS rechecks services before asking and keeps both selections unchanged on No](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/selection-work.spec.ts#L14) | `952b7c8` | [Pass 009](#run-009) | [Fail 009 · earlier](#run-009) |
| `settings-table` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `settings-why` | [Link loss warns the operator and navigation fails closed until a real reply returns](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L61) | `03250d7` | [Pass 004](#run-004) | [Fail 004](#run-004) |
| `shown-caption` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `shown-class` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `shown-dtg` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `shown-key` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `shown-more-value` | [COMPOSE copies real message groups, keeps a draft twice and drops it without queuing](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L144) | `952b7c8` | [Pass 014](#run-014) | [Fail 014 · earlier](#run-014) |
| `shown-service-label` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `sig-sinad` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `sig-sync` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-counts` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-failed` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-gale-key` | [MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/status-strip.spec.ts#L10) | `03250d7` | [Pass 051](#run-051) | [Fail 051](#run-051) |
| `st-link` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-net` | [NET opens an exercise, checks a member in and out and closes the same net](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/operator-work.spec.ts#L104) | `952b7c8` | [Pass 052](#run-052) | [Fail 052 · earlier](#run-052) |
| `st-queued` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-scanner` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `st-services` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `station-fresh` | [first start shows the saved station and the next step returned by SETUP](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/first-start-panels.spec.ts#L9) | `b6c3bd4` | [Pass 053](#run-053) | [Fail 053](#run-053) |
| `station-keying` | [STATION shows the configured keying rows while controller reads fail in SETTINGS and BOOK](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/disconnected-panels.spec.ts#L9) | `b6c3bd4` | [Pass 054](#run-054) | [Fail 054](#run-054) |
| `station-keying-how` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `station-keying-words` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `station-next` | [first start shows the saved station and the next step returned by SETUP](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/first-start-panels.spec.ts#L9) | `b6c3bd4` | [Pass 055](#run-055) | [Fail 055](#run-055) |
| `station-rows` | [STATION checks the opened card and closes the call editors without changing identity](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L15) | `952b7c8` | [Pass 056](#run-056) | [Fail 056 · earlier](#run-056) |
| `station-service-call` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `status-strip` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `steps` | [STEPS shows each step from the controller, and v picks the next service](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L31) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L51) |
| `steps-head` | [STEPS at the radio head: its own gate, its note, and no service key](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L117) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L54) |
| `steps-next` | [STEPS shows each step from the controller, and v picks the next service](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L31) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L51) |
| `steps-note` | [STEPS at the radio head: its own gate, its note, and no service key](https://github.com/Alex-Pennington/mARScom-web/blob/452bc09f943d5a1021ff98190a61cd64061e00b0/e2e-real/units-steps.spec.ts#L117) | `452bc09` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/452bc09f943d5a1021ff98190a61cd64061e00b0) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L54) |
| `steps-why` | [STEPS rereads the actual refusal on a pair with no controller](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L47) | `952b7c8` | [Pass 057](#run-057) | [Fail 057 · earlier](#run-057) |
| `title-bar` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `tpl-panel` | [FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L192) | `952b7c8` | [Pass 058](#run-058) | [Fail 058 · earlier](#run-058) |
| `training-old` | [TRAINING says so when an earlier release filled the practice store](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-training.spec.ts#L33) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L56) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L56) |
| `training-real` | [TRAINING shows the station traffic outside, and goes on and off after y](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-training.spec.ts#L13) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L55) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L55) |
| `training-state` | [TRAINING shows the station traffic outside, and goes on and off after y](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-training.spec.ts#L13) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L55) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L55) |
| `tuner-body` | [TUNER shows the unit, its channel and its relays, and 1, 2 and b move the real relays](https://github.com/Alex-Pennington/mARScom-web/blob/83e75513e2a6c04a117eb633e239b2f0dc9d0893/e2e-real/units-tuner.spec.ts#L24) | `83e7551` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/pull/92) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L29) |
| `tuner-channel` | [TUNER shows the unit, its channel and its relays, and 1, 2 and b move the real relays](https://github.com/Alex-Pennington/mARScom-web/blob/83e75513e2a6c04a117eb633e239b2f0dc9d0893/e2e-real/units-tuner.spec.ts#L24) | `83e7551` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/pull/92) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L29) |
| `tuner-not-fitted` | [TUNER distinguishes a supported call with no fitted unit from an unknown command](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L163) | `952b7c8` | [Pass 059](#run-059) | [Fail 059 · earlier](#run-059) |
| `tx-indicator` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `tx-sends` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 060](#run-060) | [Fail 060](#run-060) |
| `view-arrived-title` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `view-error` | [VIEW names the missing practice record when the store reloads before opening](https://github.com/Alex-Pennington/mARScom-web/blob/5bfb1565ff1c16c211205161d5666db148bd10e6/e2e-real/view-reload.spec.ts#L11) | `5bfb156` | [Pass 061](#run-061) | [Fail 061](#run-061) |
| `view-from` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 041](#run-041) | [Fail 041](#run-041) |
| `view-head-prec-label` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 041](#run-041) | [Fail 041](#run-041) |
| `view-mark-ack-label` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `view-mark-delivery-label` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `view-mark-receipt` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `view-mark-receipt-label` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `action-/` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `action-2` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-A` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `action-D` | [INBOX and PENDING switch the actions between two real pending lists without applying them](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L82) | `b6c3bd4` | [Pass 063](#run-063) | [Fail 063](#run-063) |
| `action-Delete` | [BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L93) | `952b7c8` | [Pass 002](#run-002) | [Fail 002 · earlier](#run-002) |
| `action-E` | [FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L192) | `952b7c8` | [Pass 058](#run-058) | [Fail 058 · earlier](#run-058) |
| `action-Enter` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `action-Escape` | [BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L93) | `952b7c8` | [Pass 002](#run-002) | [Fail 002 · earlier](#run-002) |
| `action-K` | [INBOX and PENDING switch the actions between two real pending lists without applying them](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L82) | `b6c3bd4` | [Pass 063](#run-063) | [Fail 063](#run-063) |
| `action-P` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `action-R` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `action-X` | [INBOX and PENDING switch the actions between two real pending lists without applying them](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L82) | `b6c3bd4` | [Pass 063](#run-063) | [Fail 063](#run-063) |
| `action-a` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-d` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `action-e` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `action-g` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-h` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `action-l` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `action-m` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-q` | [MAIN guide and theme buttons perform the actions shown on the function row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L59) | `952b7c8` | [Pass 064](#run-064) | [Fail 064 · unpinned](#run-064) |
| `action-r` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-s` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-t` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-u` | [MAIN guide and theme buttons perform the actions shown on the function row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L59) | `952b7c8` | [Pass 064](#run-064) | [Fail 064 · unpinned](#run-064) |
| `action-v` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `action-w` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-x` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `action-y` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `alias-empty` | [BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L93) | `952b7c8` | [Pass 002](#run-002) | [Fail 002 · earlier](#run-002) |
| `bbs-row-accept` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-row-ack` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-val-accept` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-val-ack` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-val-machine_mode` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-val-purge_days` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `bbs-val-zee_multi` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `book-row-0` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `book-row-1` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `calls-list-empty` | [DETAILS leads to real calls, favourite filters and health without inventing contacts](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L78) | `952b7c8` | [Pass 012](#run-012) | [Fail 012 · earlier](#run-012) |
| `calls-list-row-0` | [HEARD lists the stations heard, with where the list comes from, and Enter opens the calls of the picked one](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-heard.spec.ts#L19) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L42) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L42) |
| `calls-list-row-1` | [MAIN and CALLS identify the three scanner calls in core order](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L19) | `fd31380` | [Pass 065](#run-065) | [Fail 065](#run-065) |
| `calls-list-row-2` | [MAIN and CALLS identify the three scanner calls in core order](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L19) | `fd31380` | [Pass 065](#run-065) | [Fail 065](#run-065) |
| `captures-list-row-0` | [CAPTURES plays the picked recording with its real sound, and stops it](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-captures.spec.ts#L34) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L46) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L46) |
| `captures-list-row-1` | [CAPTURES keeps the second and fourth recordings in core order](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L67) | `fd31380` | [Pass 066](#run-066) | [Fail 066](#run-066) |
| `captures-list-row-3` | [CAPTURES keeps the second and fourth recordings in core order](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L67) | `fd31380` | [Pass 066](#run-066) | [Fail 066](#run-066) |
| `channels-row-0` | [CHANNELS edits a hand-entered designator and preserves it on a refused reload](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L157) | `952b7c8` | [Pass 013](#run-013) | [Fail 013 · earlier](#run-013) |
| `channels-row-2` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `channels-row-3` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `channels-row-4` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `errors-row-0` | [PENDING marks one row, switches lists and discards exactly the errors confirmed](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L189) | `952b7c8` | [Pass 067](#run-067) | [Fail 067 · earlier](#run-067) |
| `f-call` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `f-minutes` | [SCHEDULE stores only the confirmed manual slot, opens that net by hand and removes the slot](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L89) | `952b7c8` | [Pass 068](#run-068) | [Fail 068 · earlier](#run-068) |
| `f-more-area` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `f-more-calls` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `f-more-svc_text` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `f-ri` | [BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L27) | `952b7c8` | [Pass 006](#run-006) | [Fail 006 · earlier](#run-006) |
| `f-time` | [SCHEDULE stores only the confirmed manual slot, opens that net by hand and removes the slot](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L89) | `952b7c8` | [Pass 068](#run-068) | [Fail 068 · earlier](#run-068) |
| `ff-ant_rx` | [CHANNEL displays both antenna values from the current station form as read-only text](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/form-fields.spec.ts#L24) | `952b7c8` | [Pass 069](#run-069) | [Fail 069 · unpinned](#run-069) |
| `ff-ant_tx` | [CHANNEL displays both antenna values from the current station form as read-only text](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/form-fields.spec.ts#L24) | `952b7c8` | [Pass 069](#run-069) | [Fail 069 · unpinned](#run-069) |
| `ff-fingerprint` | [FORMS distinguishes a public fingerprint from a masked passphrase without entering either](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L108) | `03250d7` | [Pass 070](#run-070) | [Fail 070](#run-070) |
| `ff-passphrase` | [FORMS distinguishes a public fingerprint from a masked passphrase without entering either](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L108) | `03250d7` | [Pass 070](#run-070) | [Fail 070](#run-070) |
| `ff-text` | [FORM_EDIT opens the initial template text without applying an edit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/form-fields.spec.ts#L39) | `952b7c8` | [Pass 071](#run-071) | [Fail 071 · unpinned](#run-071) |
| `fkey-F1` | [MAIN guide and theme buttons perform the actions shown on the function row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L59) | `952b7c8` | [Pass 064](#run-064) | [Fail 064 · unpinned](#run-064) |
| `fkey-F10` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `fkey-F11` | [SETTINGS reports restart silence and F11 cancellation preserves the core state](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/audit-status.spec.ts#L15) | `03250d7` | [Pass 049](#run-049) | [Fail 049](#run-049) |
| `fkey-F12` | [MAIN guide and theme buttons perform the actions shown on the function row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L59) | `952b7c8` | [Pass 064](#run-064) | [Fail 064 · unpinned](#run-064) |
| `fkey-F3` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `fkey-F4` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `fkey-F5` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `fkey-F6` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `fkey-F8` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `fkey-F9` | [ROUTES shows the refusal and discards both incomplete editors](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L34) | `b6c3bd4` | [Pass 021](#run-021) | [Fail 021](#run-021) |
| `forms-list-row-0` | [FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/station-work.spec.ts#L192) | `952b7c8` | [Pass 058](#run-058) | [Fail 058 · earlier](#run-058) |
| `guard-row-1` | [BBS guard list marks the second real row selected without editing it](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L66) | `952b7c8` | [Pass 072](#run-072) | [Fail 072 · unpinned](#run-072) |
| `guide-entry-FORM-KEY_OPEN` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-entry-MSG-INBOX` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-entry-TYPE-FREE_FORM` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-see-EMCON` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-step-KEYS` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-step-SETUP` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-steps-cell-done` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `guide-topic-ask` | [GUIDE shows the real missing help-unit refusal, then clears the conversation](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-work.spec.ts#L69) | `952b7c8` | [Pass 025](#run-025) | [Fail 025 · earlier](#run-025) |
| `guide-topic-screen` | [GUIDE opens the selected card, renders the core index and closes reference frames](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L28) | `952b7c8` | [Pass 029](#run-029) | [Fail 029 · unpinned](#run-029) |
| `heard-list-row-0` | [MAIN and HEARD list unheard favourites in file order with no word log](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L10) | `b6c3bd4` | [Pass 018](#run-018) | [Fail 018](#run-018) |
| `heard-list-row-1` | [MAIN and HEARD list unheard favourites in file order with no word log](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L10) | `b6c3bd4` | [Pass 018](#run-018) | [Fail 018](#run-018) |
| `heard-list-row-4` | [MAIN and HEARD list unheard favourites in file order with no word log](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L10) | `b6c3bd4` | [Pass 018](#run-018) | [Fail 018](#run-018) |
| `inbox-row-1` | [VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L96) | `952b7c8` | [Pass 022](#run-022) | [Fail 022 · earlier](#run-022) |
| `inbox-row-2` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `inbox-row-3` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `issue-more-area` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `issue-subject` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `issue-text` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `issue-to_station` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `keys-list-row-0` | [KEYS shows the practice station already accepted by the core](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L254) | `03250d7` | [Pass 073](#run-073) | [Fail 073](#run-073) |
| `list-head-1` | [PENDING identifies the batch and keeps every pending record on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L188) | `03250d7` | [Pass 017](#run-017) | [Fail 017](#run-017) |
| `main-decode-channel` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-decode-modem` | [MAIN opens the details of a modem decode, closes them, and opens the message from them](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a95832b963fbc6e698322baf3f825372d3/e2e-real/units-main.spec.ts#L14) | `021d12a` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L57) |
| `main-rx-draws857` | [MAIN separates overlapping receive-only names when no decoder is writing](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L32) | `b6c3bd4` | [Pass 074](#run-074) | [Fail 074](#run-074) |
| `main-rx-ft897` | [MAIN separates overlapping receive-only names when no decoder is writing](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L32) | `b6c3bd4` | [Pass 074](#run-074) | [Fail 074](#run-074) |
| `main-rx-ft897d` | [MAIN separates overlapping receive-only names when no decoder is writing](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L32) | `b6c3bd4` | [Pass 074](#run-074) | [Fail 074](#run-074) |
| `main-rx-rsp2` | [MAIN separates overlapping receive-only names when no decoder is writing](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L32) | `b6c3bd4` | [Pass 074](#run-074) | [Fail 074](#run-074) |
| `main-rx-rtl-two` | [MAIN separates overlapping receive-only names when no decoder is writing](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L32) | `b6c3bd4` | [Pass 074](#run-074) | [Fail 074](#run-074) |
| `outbox-empty` | [OUTBOX reads both real lists before filtering and opening an empty draft](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L155) | `952b7c8` | [Pass 075](#run-075) | [Fail 075 · earlier](#run-075) |
| `outbox-row-0` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `outbox-row-1` | [OUTBOX distinguishes arrival marks on two held practice messages](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L273) | `03250d7` | [Pass 038](#run-038) | [Fail 038](#run-038) |
| `r-day-14` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `r-day-3` | [REPORTS draws each page the core returned and scrolls in both directions](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L119) | `952b7c8` | [Pass 042](#run-042) | [Fail 042 · earlier](#run-042) |
| `radio-audio-ft897d-card` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radio-ft897d-channel` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radio-ft897d-name` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radio-rsp2-channel` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `radio-radio-rsp2-name` | [RADIO shows the scanner at work, the radios and the sound card, with channels by name only](https://github.com/Alex-Pennington/mARScom-web/blob/4fad4a3d3117ca3b268fb8d79a398b18790396d5/e2e-real/units-radio.spec.ts#L12) | `4fad4a3` | [Owner report](https://github.com/Alex-Pennington/mARScom-web/commit/4fad4a3d3117ca3b268fb8d79a398b18790396d5) | [Owner control](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f96f72b6fcb243524cad8c8bbb69f4104d/e2e-real/station-units-results.md#L33) |
| `rail-BBS-SETUP` | [BBS reads the core choices and cancels local retention changes without applying a purge](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L7) | `952b7c8` | [Pass 003](#run-003) | [Fail 003 · unpinned](#run-003) |
| `rail-DETAILS` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `rail-MSG-COMPOSE` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `rail-MSG-INBOX` | [MAIN rail, function row and action bar open their own destinations and return](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L54) | `952b7c8` | [Pass 062](#run-062) | [Fail 062 · unpinned](#run-062) |
| `rail-RADIO` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `rail-TUNER` | [MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/status-strip.spec.ts#L10) | `03250d7` | [Pass 076](#run-076) | [Fail 076](#run-076) |
| `recv-AMD` | [MAIN and CALLS identify the three scanner calls in core order](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L19) | `fd31380` | [Pass 065](#run-065) | [Fail 065](#run-065) |
| `recv-MSG` | [MAIN moves between real received rows and opens the selected message](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L27) | `952b7c8` | [Pass 035](#run-035) | [Fail 035 · earlier](#run-035) |
| `resends-empty` | [RESENDS shows the empty queue, service choices and unsaved NET selection](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L58) | `b6c3bd4` | [Pass 045](#run-045) | [Fail 045](#run-045) |
| `resends-row-0` | [RESENDS preserves the four request ids in core order without sending again](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/resend-rows.spec.ts#L11) | `b6c3bd4` | [Pass 077](#run-077) | [Fail 077](#run-077) |
| `resends-row-1` | [RESENDS preserves the four request ids in core order without sending again](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/resend-rows.spec.ts#L11) | `b6c3bd4` | [Pass 077](#run-077) | [Fail 077](#run-077) |
| `resends-row-2` | [RESENDS preserves the four request ids in core order without sending again](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/resend-rows.spec.ts#L11) | `b6c3bd4` | [Pass 077](#run-077) | [Fail 077](#run-077) |
| `resends-row-3` | [RESENDS preserves the four request ids in core order without sending again](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/resend-rows.spec.ts#L11) | `b6c3bd4` | [Pass 077](#run-077) | [Fail 077](#run-077) |
| `rxlog-list-empty` | [RX-LOG shows an available empty log without an absent-source warning](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/receive-only.spec.ts#L51) | `b6c3bd4` | [Pass 078](#run-078) | [Fail 078](#run-078) |
| `schedule-row-0` | [SCHEDULE stores only the confirmed manual slot, opens that net by hand and removes the slot](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/record-work.spec.ts#L89) | `952b7c8` | [Pass 068](#run-068) | [Fail 068 · earlier](#run-068) |
| `schedule-row-1` | [SETTINGS preserves the order and identities of multiple book, schedule and channel rows](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L9) | `952b7c8` | [Pass 008](#run-008) | [Fail 008 · unpinned](#run-008) |
| `search-empty` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `search-row-2` | [SEARCH clears the expression, runs a different field search and opens its exact result](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/lookup-work.spec.ts#L23) | `952b7c8` | [Pass 047](#run-047) | [Fail 047 · earlier](#run-047) |
| `services-rows-row-0` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `services-rows-row-1` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `set-favourite_count` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `set-own_addresses` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `set-plan_labels` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `set-route` | [MAIN offers the worked services and opens the station tools from the action bar](https://github.com/Alex-Pennington/mARScom-web/blob/b6c3bd4f8122e21f4d266e8082ca6e2ef6e3662e/e2e-real/audit-navigation.spec.ts#L14) | `b6c3bd4` | [Pass 036](#run-036) | [Fail 036](#run-036) |
| `set-send_queue` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `set-stale` | [DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L8) | `952b7c8` | [Pass 019](#run-019) | [Fail 019 · unpinned](#run-019) |
| `shown-country` | [COMPOSE changes between area, service and plain forms without stale fields](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L70) | `03250d7` | [Pass 050](#run-050) | [Fail 050](#run-050) |
| `shown-originator` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `shown-to` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `shown-to_station` | [COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L38) | `03250d7` | [Pass 015](#run-015) | [Fail 015](#run-015) |
| `st-gaps` | [status strip reports the real scanner gap count from the last hour](https://github.com/Alex-Pennington/mARScom-web/blob/fd31380bbf3db65f818c00886bd653ac2d69e1a5/e2e-real/word-replay.spec.ts#L90) | `fd31380` | [Pass 079](#run-079) | [Fail 079](#run-079) |
| `st-gps` | [The status strip reports a connected GPS without a fix](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/gps-fixture.spec.ts#L22) | `03250d7` | [Pass 080](#run-080) | [Fail 080](#run-080) |
| `st-health` | [MAIN mirrors core counts, receive availability and idle state in both layers](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L9) | `952b7c8` | [Pass 010](#run-010) | [Fail 010 · unpinned](#run-010) |
| `station-rows-row-0` | [STATION and SETTINGS report core identities, two service states and the missing keying unit](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L72) | `952b7c8` | [Pass 011](#run-011) | [Fail 011 · unpinned](#run-011) |
| `tab-TEXT` | [VIEW opens the selected received text and dismisses the tag editor unchanged](https://github.com/Alex-Pennington/mARScom-web/blob/03250d7bbb0d938be55f67109c359682c398e3ae/e2e-real/forms-ledger.spec.ts#L216) | `03250d7` | [Pass 041](#run-041) | [Fail 041](#run-041) |
| `toggle-D` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `toggle-P` | [INBOX follows core filters, keeps selection by id and exports only the chosen row](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/message-work.spec.ts#L46) | `952b7c8` | [Pass 024](#run-024) | [Fail 024 · earlier](#run-024) |
| `decode-tag` | [INBOX and VIEW preserve the no-header warning on the raw scanner copy](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L47) | `a6cf214` | [Pass 081](#run-081) | [Fail 081](#run-081) |
| `no-header` | [INBOX and VIEW preserve the no-header warning on the raw scanner copy](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L47) | `a6cf214` | [Pass 081](#run-081) | [Fail 081](#run-081) |
| `view-unverified` | [INBOX and VIEW preserve the no-header warning on the raw scanner copy](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L47) | `a6cf214` | [Pass 081](#run-081) | [Fail 081](#run-081) |
| `rxlog-burst-line-0` | [RX LOG shows both decoder passes newest first and opens the burst in event order](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L18) | `a6cf214` | [Pass 082](#run-082) | [Fail 082](#run-082) |
| `rxlog-burst-line-2` | [RX LOG shows both decoder passes newest first and opens the burst in event order](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L18) | `a6cf214` | [Pass 082](#run-082) | [Fail 082](#run-082) |
| `rxlog-list-row-0` | [RX LOG shows both decoder passes newest first and opens the burst in event order](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L18) | `a6cf214` | [Pass 082](#run-082) | [Fail 082](#run-082) |
| `rxlog-list-row-1` | [RX LOG shows both decoder passes newest first and opens the burst in event order](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L18) | `a6cf214` | [Pass 082](#run-082) | [Fail 082](#run-082) |
| `rxlog-list-row-2` | [RX LOG shows both decoder passes newest first and opens the burst in event order](https://github.com/Alex-Pennington/mARScom-web/blob/a6cf2146166d1d66b3b918b489b7ea4f72a2d959/e2e-real/receive-replay.spec.ts#L18) | `a6cf214` | [Pass 082](#run-082) | [Fail 082](#run-082) |

## Paired log excerpts

The following are the original Chromium result lines with elapsed times and
leading indentation removed. Each entry preserves the original test location,
title, outcome and source log line number. The [fingerprints](#original-log-fingerprints)
refer to the unabridged logs retained offline. Raw page content, record data,
local paths and browser traces are excluded. A log pair can cover multiple IDs.

### run-001

**Pass** · `part-b/final47.log:30`

```text
✓  20 [chromium] › e2e-real/lookup-work.spec.ts:76:1 › ACTIVITY follows the core stream, scrolls and clears only the displayed events
```

**Broken page** · `part-b/lookup-broken.log:14`

```text
✘  2 [chromium] › e2e-real/lookup-work.spec.ts:59:1 › ACTIVITY follows the core stream, scrolls and clears only the displayed events
```

Earlier failure source [`181a43f`](https://github.com/Alex-Pennington/mARScom-web/blob/181a43f5498736c2c081993c25f52ce527f4e42e/e2e-real/lookup-work.spec.ts#L59).

### run-002

**Pass** · `part-b/final47.log:25`

```text
✓  15 [chromium] › e2e-real/guide-work.spec.ts:93:1 › BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename
```

**Broken page** · `part-b/last-broken.log:17`

```text
✘  3 [chromium] › e2e-real/guide-work.spec.ts:87:1 › BBS-SETUP cancels an edit and BBS-GUARD puts the guard list back after a rename
```

Earlier failure source [`9750df5`](https://github.com/Alex-Pennington/mARScom-web/blob/9750df50647f6b12e6ee2cb23e1e6ecca5f5e387/e2e-real/guide-work.spec.ts#L87).

### run-003

**Pass** · `part-b/final47.log:49`

```text
✓  37 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge
```

**Broken page** · `part-b/frame-neg.log:20`

```text
✘  4 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-003).

### run-004

**Pass** · `audit9/added-pass2.log:18`

```text
✓   8 [chromium] › e2e-real/audit-status.spec.ts:61:1 › Link loss warns the operator and navigation fails closed until a real reply returns
```

**Broken page** · `audit9/rednav.log:32`

```text
✘  8 [chromium] › e2e-real/audit-status.spec.ts:61:1 › Link loss warns the operator and navigation fails closed until a real reply returns
```

### run-005

**Pass** · `audit9/forms-final.log:14`

```text
✓  4 [chromium] › e2e-real/forms-ledger.spec.ts:137:1 › COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal
```

**Broken page** · `audit9/form-red-a.log:20`

```text
✘  4 [chromium] › e2e-real/forms-ledger.spec.ts:137:1 › COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal
```

### run-006

**Pass** · `part-b/final47.log:45`

```text
✓  33 [chromium] › e2e-real/record-work.spec.ts:27:1 › BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row
```

**Broken page** · `part-b/records-broken.log:11`

```text
✘  1 [chromium] › e2e-real/record-work.spec.ts:27:1 › BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row
```

Earlier failure source [`cd76dc0`](https://github.com/Alex-Pennington/mARScom-web/blob/cd76dc05cf18f93e2c07dc1028918573116ef5ca/e2e-real/record-work.spec.ts#L27).

### run-007

**Pass** · `audit9/added-pass2.log:15`

```text
✓   5 [chromium] › e2e-real/audit-navigation.spec.ts:100:1 › BOOK distinguishes an ALE-only entry and cancels destination selection before a call
```

**Broken page** · `audit9/rednav.log:23`

```text
✘  5 [chromium] › e2e-real/audit-navigation.spec.ts:100:1 › BOOK distinguishes an ALE-only entry and cancels destination selection before a call
```

### run-008

**Pass** · `part-b/final47.log:27`

```text
✓  17 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows
```

**Broken page** · `part-b/extra5-neg.log:17`

```text
✘  3 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-008).

### run-009

**Pass** · `part-b/final47.log:50`

```text
✓  38 [chromium] › e2e-real/selection-work.spec.ts:14:1 › SETTINGS rechecks services before asking and keeps both selections unchanged on No
```

**Broken page** · `part-b/last-broken.log:23`

```text
✘  5 [chromium] › e2e-real/selection-work.spec.ts:13:1 › SETTINGS rechecks services before asking and keeps both selections unchanged on No
```

Earlier failure source [`9750df5`](https://github.com/Alex-Pennington/mARScom-web/blob/9750df50647f6b12e6ee2cb23e1e6ecca5f5e387/e2e-real/selection-work.spec.ts#L13).

### run-010

**Pass** · `part-b/final47.log:15`

```text
✓   5 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers
```

**Broken page** · `part-b/frame-neg.log:11`

```text
✘  1 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-010).

### run-011

**Pass** · `part-b/final47.log:17`

```text
✓   7 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit
```

**Broken page** · `part-b/frame-neg.log:17`

```text
✘  3 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-011).

### run-012

**Pass** · `part-b/final47.log:55`

```text
✓  43 [chromium] › e2e-real/station-work.spec.ts:78:1 › DETAILS leads to real calls, favourite filters and health without inventing contacts
```

**Broken page** · `part-b/station-broken.log:20`

```text
✘  4 [chromium] › e2e-real/station-work.spec.ts:76:1 › DETAILS leads to real calls, favourite filters and health without inventing contacts
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L76).

### run-013

**Pass** · `part-b/final47.log:47`

```text
✓  35 [chromium] › e2e-real/record-work.spec.ts:157:1 › CHANNELS edits a hand-entered designator and preserves it on a refused reload
```

**Broken page** · `part-b/records-broken.log:17`

```text
✘  3 [chromium] › e2e-real/record-work.spec.ts:146:1 › CHANNELS edits a hand-entered designator and preserves it on a refused reload
```

Earlier failure source [`cd76dc0`](https://github.com/Alex-Pennington/mARScom-web/blob/cd76dc05cf18f93e2c07dc1028918573116ef5ca/e2e-real/record-work.spec.ts#L146).

### run-014

**Pass** · `part-b/final47.log:38`

```text
✓  26 [chromium] › e2e-real/message-work.spec.ts:144:1 › COMPOSE copies real message groups, keeps a draft twice and drops it without queuing
```

**Broken page** · `part-b/msg-broken.log:20`

```text
✘  4 [chromium] › e2e-real/message-work.spec.ts:134:1 › COMPOSE copies real message groups, keeps a draft twice and drops it without queuing
```

Earlier failure source [`06d8ba6`](https://github.com/Alex-Pennington/mARScom-web/blob/06d8ba62347baba6b36af58a6d33ebde9daa3970/e2e-real/message-work.spec.ts#L134).

### run-015

**Pass** · `audit9/forms-final.log:11`

```text
✓  1 [chromium] › e2e-real/forms-ledger.spec.ts:38:1 › COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No
```

**Broken page** · `audit9/form-red-a.log:11`

```text
✘  1 [chromium] › e2e-real/forms-ledger.spec.ts:38:1 › COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No
```

### run-016

**Pass** · `part-b/focused87.log:12`

```text
✓  2 [chromium] › e2e-real/compose-leave.spec.ts:28:1 › COMPOSE still asks after the operator clears a nonempty default and keeps the edit on No
```

**Broken page** · `part-b/unfixed.log:14`

```text
✘  2 [chromium] › e2e-real/compose-leave.spec.ts:28:1 › COMPOSE still asks after the operator clears a nonempty default and keeps the edit on No
```

Earlier failure source [`04890e8`](https://github.com/Alex-Pennington/mARScom-web/blob/04890e86c3af828a7a57ace82044ce6bec91bd5b/e2e-real/compose-leave.spec.ts#L28). The passing page includes the Compose change in 12047af.

### run-017

**Pass** · `audit9/forms-final.log:15`

```text
✓  5 [chromium] › e2e-real/forms-ledger.spec.ts:188:3 › practice samples › PENDING identifies the batch and keeps every pending record on No
```

**Broken page** · `audit9/form-red-a.log:23`

```text
✘  5 [chromium] › e2e-real/forms-ledger.spec.ts:188:3 › practice samples › PENDING identifies the batch and keeps every pending record on No
```

### run-018

**Pass** · `audit9/units-work/receiver-v2.log:11`

```text
✓  1 [chromium] › e2e-real/receive-only.spec.ts:10:3 › MAIN and HEARD list unheard favourites in file order with no word log
```

**Broken page** · `audit9/units-work/negative-check.log:11`

```text
✘  1 [chromium] › e2e-real/receive-only.spec.ts:10:1 › MAIN and HEARD list unheard favourites in file order with no word log
```

### run-019

**Pass** · `part-b/final47.log:11`

```text
✓   1 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons
```

**Broken page** · `part-b/extra5-neg.log:11`

```text
✘  1 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-019).

### run-020

**Pass** · `audit9/units-work/gps-second.log:12`

```text
✓  2 [chromium] › e2e-real/gps-fixture.spec.ts:27:3 › DETAILS distinguishes no fix from a missing GPS
```

**Broken page** · `audit9/units-work/gps-red.log:14`

```text
✘  2 [chromium] › e2e-real/gps-fixture.spec.ts:27:3 › DETAILS distinguishes no fix from a missing GPS
```

### run-021

**Pass** · `audit9/added-pass2.log:12`

```text
✓   2 [chromium] › e2e-real/audit-navigation.spec.ts:34:1 › ROUTES shows the refusal and discards both incomplete editors
```

**Broken page** · `audit9/rednav.log:14`

```text
✘  2 [chromium] › e2e-real/audit-navigation.spec.ts:34:1 › ROUTES shows the refusal and discards both incomplete editors
```

### run-022

**Pass** · `part-b/final47.log:37`

```text
✓  25 [chromium] › e2e-real/message-work.spec.ts:96:1 › VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo
```

**Broken page** · `part-b/msg-broken.log:17`

```text
✘  3 [chromium] › e2e-real/message-work.spec.ts:86:1 › VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo
```

Earlier failure source [`06d8ba6`](https://github.com/Alex-Pennington/mARScom-web/blob/06d8ba62347baba6b36af58a6d33ebde9daa3970/e2e-real/message-work.spec.ts#L86).

### run-023

**Pass** · `part-b/final47.log:48`

```text
✓  36 [chromium] › e2e-real/record-work.spec.ts:216:1 › SETTINGS filters by the core label, changes book additions, then restores the default
```

**Broken page** · `part-b/records-broken.log:20`

```text
✘  4 [chromium] › e2e-real/record-work.spec.ts:197:1 › SETTINGS filters by the core label, changes book additions, then restores the default
```

Earlier failure source [`cd76dc0`](https://github.com/Alex-Pennington/mARScom-web/blob/cd76dc05cf18f93e2c07dc1028918573116ef5ca/e2e-real/record-work.spec.ts#L197).

### run-024

**Pass** · `part-b/final47.log:36`

```text
✓  24 [chromium] › e2e-real/message-work.spec.ts:46:1 › INBOX follows core filters, keeps selection by id and exports only the chosen row
```

**Broken page** · `part-b/msg-broken.log:14`

```text
✘  2 [chromium] › e2e-real/message-work.spec.ts:44:1 › INBOX follows core filters, keeps selection by id and exports only the chosen row
```

Earlier failure source [`06d8ba6`](https://github.com/Alex-Pennington/mARScom-web/blob/06d8ba62347baba6b36af58a6d33ebde9daa3970/e2e-real/message-work.spec.ts#L44).

### run-025

**Pass** · `part-b/final47.log:24`

```text
✓  14 [chromium] › e2e-real/guide-work.spec.ts:69:1 › GUIDE shows the real missing help-unit refusal, then clears the conversation
```

**Broken page** · `part-b/last-broken.log:14`

```text
✘  2 [chromium] › e2e-real/guide-work.spec.ts:63:1 › GUIDE shows the real missing help-unit refusal, then clears the conversation
```

Earlier failure source [`9750df5`](https://github.com/Alex-Pennington/mARScom-web/blob/9750df50647f6b12e6ee2cb23e1e6ecca5f5e387/e2e-real/guide-work.spec.ts#L63).

### run-026

**Pass** · `part-b/final47.log:21`

```text
✓  11 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer
```

**Broken page** · `part-guide/logs/mutations.log:20`

```text
✘  4 [chromium] › e2e-real/guide-panels.spec.ts:173:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-026).

### run-027

**Pass** · `proofCases.log:13`

```text
✓  3 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer
```

**Broken page** · `proofCasesRed.log:17`

```text
✘  3 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer
```

Closed help port in both runs. The broken copy omitted the unreachable-help message.

### run-028

**Pass** · `part-b/final47.log:23`

```text
✓  13 [chromium] › e2e-real/guide-work.spec.ts:8:1 › GUIDE navigates the core index and keeps a cancelled page edit out of storage
```

**Broken page** · `part-b/last-broken.log:11`

```text
✘  1 [chromium] › e2e-real/guide-work.spec.ts:7:1 › GUIDE navigates the core index and keeps a cancelled page edit out of storage
```

Earlier failure source [`9750df5`](https://github.com/Alex-Pennington/mARScom-web/blob/9750df50647f6b12e6ee2cb23e1e6ecca5f5e387/e2e-real/guide-work.spec.ts#L7).

### run-029

**Pass** · `part-b/final47.log:18`

```text
✓   8 [chromium] › e2e-real/guide-panels.spec.ts:28:1 › GUIDE opens the selected card, renders the core index and closes reference frames
```

**Broken page** · `part-guide/logs/mutations.log:11`

```text
✘  1 [chromium] › e2e-real/guide-panels.spec.ts:27:1 › GUIDE opens the selected card, renders the core index and closes reference frames
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-029).

### run-030

**Pass** · `part-b/final47.log:19`

```text
✓   9 [chromium] › e2e-real/guide-panels.spec.ts:103:1 › GUIDE distinguishes a missing screen mapping from an absent linked page
```

**Broken page** · `part-guide/logs/mutations.log:14`

```text
✘  2 [chromium] › e2e-real/guide-panels.spec.ts:102:1 › GUIDE distinguishes a missing screen mapping from an absent linked page
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-030).

### run-031

**Pass** · `part-b/final47.log:20`

```text
✓  10 [chromium] › e2e-real/guide-panels.spec.ts:141:1 › GUIDE labels an English fallback only when the core reports it
```

**Broken page** · `part-guide/logs/mutations.log:17`

```text
✘  3 [chromium] › e2e-real/guide-panels.spec.ts:140:1 › GUIDE labels an English fallback only when the core reports it
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-031).

### run-032

**Pass** · `audit9/units-work/gps-second.log:13`

```text
✓  3 [chromium] › e2e-real/gps-fixture.spec.ts:35:3 › HEALTH reads the same GPS state on opening from DETAILS
```

**Broken page** · `audit9/units-work/gps-red.log:17`

```text
✘  3 [chromium] › e2e-real/gps-fixture.spec.ts:35:3 › HEALTH reads the same GPS state on opening from DETAILS
```

### run-033

**Pass** · `part-b/final47.log:22`

```text
✓  12 [chromium] › e2e-real/guide-panels.spec.ts:224:1 › HELP separates current actions from frame keys and preserves the original screen
```

**Broken page** · `part-guide/logs/mutations.log:23`

```text
✘  5 [chromium] › e2e-real/guide-panels.spec.ts:223:1 › HELP separates current actions from frame keys and preserves the original screen
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-033).

### run-034

**Pass** · `warning2.log:11`

```text
✓  1 [chromium] › e2e-real/no-radio.spec.ts:5:48 › MAIN explains why the launcher has no radio
```

**Broken page** · `warning-red.log:11`

```text
✘  1 [chromium] › e2e-real/no-radio.spec.ts:5:48 › MAIN explains why the launcher has no radio
```

### run-035

**Pass** · `part-b/final47.log:35`

```text
✓  23 [chromium] › e2e-real/message-work.spec.ts:27:1 › MAIN moves between real received rows and opens the selected message
```

**Broken page** · `part-b/msg-broken.log:11`

```text
✘  1 [chromium] › e2e-real/message-work.spec.ts:26:1 › MAIN moves between real received rows and opens the selected message
```

Earlier failure source [`06d8ba6`](https://github.com/Alex-Pennington/mARScom-web/blob/06d8ba62347baba6b36af58a6d33ebde9daa3970/e2e-real/message-work.spec.ts#L26).

### run-036

**Pass** · `audit9/added-pass2.log:11`

```text
✓   1 [chromium] › e2e-real/audit-navigation.spec.ts:14:1 › MAIN offers the worked services and opens the station tools from the action bar
```

**Broken page** · `audit9/rednav.log:11`

```text
✘  1 [chromium] › e2e-real/audit-navigation.spec.ts:14:1 › MAIN offers the worked services and opens the station tools from the action bar
```

### run-037

**Pass** · `audit9/added-pass2.log:17`

```text
✓   7 [chromium] › e2e-real/audit-status.spec.ts:29:47 › Practice reports real silence separately and shows more only for a truncated inbox
```

**Broken page** · `audit9/rednav.log:29`

```text
✘  7 [chromium] › e2e-real/audit-status.spec.ts:29:1 › Practice reports real silence separately and shows more only for a truncated inbox
```

### run-038

**Pass** · `proofCases.log:12`

```text
✓  2 [chromium] › e2e-real/forms-ledger.spec.ts:273:49 › practice samples › OUTBOX distinguishes arrival marks on two held practice messages
```

**Broken page** · `proofCasesRed.log:14`

```text
✘  2 [chromium] › e2e-real/forms-ledger.spec.ts:273:49 › practice samples › OUTBOX distinguishes arrival marks on two held practice messages
```

The broken copy blanked the arrival title.

### run-039

**Pass** · `part-b/nodata-proof.log:11`

```text
✓  1 [chromium] › e2e-real/missing-store.spec.ts:10:1 › NO-DATA follows the actual store state and never displays the root path
```

**Broken page** · `part-b/missing-broken.log:11`

```text
✘  1 [chromium] › e2e-real/missing-store.spec.ts:10:1 › NO-DATA follows the actual store state and never displays the root path
```

Earlier failure source [`9750df5`](https://github.com/Alex-Pennington/mARScom-web/blob/9750df50647f6b12e6ee2cb23e1e6ecca5f5e387/e2e-real/missing-store.spec.ts#L10). Absent-store mode on both pages.

### run-040

**Pass** · `audit9/units-work/service-v2.log:11`

```text
✓  1 [chromium] › e2e-real/fixture-services.spec.ts:14:3 › MAIN distinguishes an unreadable identity from a missing identity
```

**Broken page** · `audit9/units-work/service-neg.log:11`

```text
✘  1 [chromium] › e2e-real/fixture-services.spec.ts:14:1 › MAIN distinguishes an unreadable identity from a missing identity
```

### run-041

**Pass** · `audit9/forms-final.log:16`

```text
✓  6 [chromium] › e2e-real/forms-ledger.spec.ts:216:3 › practice samples › VIEW opens the selected received text and dismisses the tag editor unchanged
```

**Broken page** · `audit9/form-red-a.log:26`

```text
✘  6 [chromium] › e2e-real/forms-ledger.spec.ts:216:3 › practice samples › VIEW opens the selected received text and dismisses the tag editor unchanged
```

### run-042

**Pass** · `part-b/final47.log:31`

```text
✓  21 [chromium] › e2e-real/lookup-work.spec.ts:119:1 › REPORTS draws each page the core returned and scrolls in both directions
```

**Broken page** · `part-b/lookup-broken.log:17`

```text
✘  3 [chromium] › e2e-real/lookup-work.spec.ts:96:1 › REPORTS draws each page the core returned and scrolls in both directions
```

Earlier failure source [`181a43f`](https://github.com/Alex-Pennington/mARScom-web/blob/181a43f5498736c2c081993c25f52ce527f4e42e/e2e-real/lookup-work.spec.ts#L96).

### run-043

**Pass** · `audit9/units-work/service-v2.log:13`

```text
✓  3 [chromium] › e2e-real/fixture-services.spec.ts:41:3 › COMPOSE shows every worked service log read-only while the recipient is blank
```

**Broken page** · `audit9/units-work/service-neg.log:17`

```text
✘  3 [chromium] › e2e-real/fixture-services.spec.ts:41:1 › COMPOSE shows every worked service log read-only while the recipient is blank
```

### run-044

**Pass** · `allrep2.log:12`

```text
✓  2 [chromium] › e2e-real/word-replay.spec.ts:42:3 › COMPOSE marks each replayed reference old using the worked service threshold
```

**Broken page** · `allrepred.log:14`

```text
✘  2 [chromium] › e2e-real/word-replay.spec.ts:42:3 › COMPOSE marks each replayed reference old using the worked service threshold
```

See [scanner inputs and deliberate changes](replay-evidence.md).

### run-045

**Pass** · `audit9/added-pass2.log:13`

```text
✓   3 [chromium] › e2e-real/audit-navigation.spec.ts:58:1 › RESENDS shows the empty queue, service choices and unsaved NET selection
```

**Broken page** · `audit9/rednav.log:17`

```text
✘  3 [chromium] › e2e-real/audit-navigation.spec.ts:58:1 › RESENDS shows the empty queue, service choices and unsaved NET selection
```

### run-046

**Pass** · `part-b/final47.log:54`

```text
✓  42 [chromium] › e2e-real/station-work.spec.ts:65:1 › RX-LOG uses the core reason for a missing receiver log after refresh
```

**Broken page** · `part-b/station-broken.log:17`

```text
✘  3 [chromium] › e2e-real/station-work.spec.ts:63:1 › RX-LOG uses the core reason for a missing receiver log after refresh
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L63).

### run-047

**Pass** · `part-b/final47.log:29`

```text
✓  19 [chromium] › e2e-real/lookup-work.spec.ts:23:1 › SEARCH clears the expression, runs a different field search and opens its exact result
```

**Broken page** · `part-b/lookup-broken.log:11`

```text
✘  1 [chromium] › e2e-real/lookup-work.spec.ts:23:1 › SEARCH clears the expression, runs a different field search and opens its exact result
```

Earlier failure source [`181a43f`](https://github.com/Alex-Pennington/mARScom-web/blob/181a43f5498736c2c081993c25f52ce527f4e42e/e2e-real/lookup-work.spec.ts#L23).

### run-048

**Pass** · `audit9/units-work/service-v2.log:12`

```text
✓  2 [chromium] › e2e-real/fixture-services.spec.ts:27:3 › SETTINGS names only worked services with the published-key notice
```

**Broken page** · `audit9/units-work/service-neg.log:14`

```text
✘  2 [chromium] › e2e-real/fixture-services.spec.ts:27:1 › SETTINGS names only worked services with the published-key notice
```

### run-049

**Pass** · `audit9/added-pass2.log:16`

```text
✓   6 [chromium] › e2e-real/audit-status.spec.ts:15:47 › SETTINGS reports restart silence and F11 cancellation preserves the core state
```

**Broken page** · `audit9/rednav.log:26`

```text
✘  6 [chromium] › e2e-real/audit-status.spec.ts:15:1 › SETTINGS reports restart silence and F11 cancellation preserves the core state
```

### run-050

**Pass** · `audit9/forms-final.log:12`

```text
✓  2 [chromium] › e2e-real/forms-ledger.spec.ts:70:1 › COMPOSE changes between area, service and plain forms without stale fields
```

**Broken page** · `audit9/form-red-a.log:14`

```text
✘  2 [chromium] › e2e-real/forms-ledger.spec.ts:70:1 › COMPOSE changes between area, service and plain forms without stale fields
```

### run-051

**Pass** · `audit9/strip1-v2.log:11`

```text
✓  1 [chromium] › e2e-real/status-strip.spec.ts:10:56 › MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one
```

**Broken page** · `audit9/page/indicator-tQmVxk/out.log:11`

```text
✘  1 [chromium] › e2e-real/status-strip.spec.ts:10:1 › MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one
```

### run-052

**Pass** · `part-b/final47.log:44`

```text
✓  32 [chromium] › e2e-real/operator-work.spec.ts:104:1 › NET opens an exercise, checks a member in and out and closes the same net
```

**Broken page** · `part-b/ops-broken.log:20`

```text
✘  4 [chromium] › e2e-real/operator-work.spec.ts:103:1 › NET opens an exercise, checks a member in and out and closes the same net
```

Earlier failure source [`4871a5f`](https://github.com/Alex-Pennington/mARScom-web/blob/4871a5f0bde3ad0b04babbd093eefda26343d364/e2e-real/operator-work.spec.ts#L103).

### run-053

**Pass** · `audit9/fresh-v2.log:11`

```text
✓  1 [chromium] › e2e-real/first-start-panels.spec.ts:9:45 › first start shows the saved station and the next step returned by SETUP
```

**Broken page** · `audit9/page/fresh-zSV8Tj/out.log:11`

```text
✘  1 [chromium] › e2e-real/first-start-panels.spec.ts:9:1 › first start shows the saved station and the next step returned by SETUP
```

### run-054

**Pass** · `audit9/ctrl-v2.log:11`

```text
✓  1 [chromium] › e2e-real/disconnected-panels.spec.ts:9:56 › STATION shows the configured keying rows while controller reads fail in SETTINGS and BOOK
```

**Broken page** · `audit9/page/disconnected-4eaxdk/out.log:11`

```text
✘  1 [chromium] › e2e-real/disconnected-panels.spec.ts:9:1 › STATION shows the configured keying rows while controller reads fail in SETTINGS and BOOK
```

### run-055

**Pass** · `audit9/fresh-v2.log:11`

```text
✓  1 [chromium] › e2e-real/first-start-panels.spec.ts:9:45 › first start shows the saved station and the next step returned by SETUP
```

**Broken page** · `audit9/page/fresh-amEmsr/out.log:11`

```text
✘  1 [chromium] › e2e-real/first-start-panels.spec.ts:9:1 › first start shows the saved station and the next step returned by SETUP
```

### run-056

**Pass** · `part-b/final47.log:52`

```text
✓  40 [chromium] › e2e-real/station-work.spec.ts:15:1 › STATION checks the opened card and closes the call editors without changing identity
```

**Broken page** · `part-b/station-broken.log:11`

```text
✘  1 [chromium] › e2e-real/station-work.spec.ts:15:1 › STATION checks the opened card and closes the call editors without changing identity
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L15).

### run-057

**Pass** · `part-b/final47.log:53`

```text
✓  41 [chromium] › e2e-real/station-work.spec.ts:47:1 › STEPS rereads the actual refusal on a pair with no controller
```

**Broken page** · `part-b/station-broken.log:14`

```text
✘  2 [chromium] › e2e-real/station-work.spec.ts:47:1 › STEPS rereads the actual refusal on a pair with no controller
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L47).

### run-058

**Pass** · `part-b/final47.log:59`

```text
✓  47 [chromium] › e2e-real/station-work.spec.ts:192:1 › FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original
```

**Broken page** · `part-b/station-broken.log:32`

```text
✘  8 [chromium] › e2e-real/station-work.spec.ts:181:1 › FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L181).

### run-059

**Pass** · `part-b/final47.log:57`

```text
✓  45 [chromium] › e2e-real/station-work.spec.ts:163:1 › TUNER distinguishes a supported call with no fitted unit from an unknown command
```

**Broken page** · `part-b/station-broken.log:26`

```text
✘  6 [chromium] › e2e-real/station-work.spec.ts:152:1 › TUNER distinguishes a supported call with no fitted unit from an unknown command
```

Earlier failure source [`e26ff44`](https://github.com/Alex-Pennington/mARScom-web/blob/e26ff44df535e80078b010e3915e54909fef121a/e2e-real/station-work.spec.ts#L152).

### run-060

**Pass** · `audit9/forms-final.log:16`

```text
✓  6 [chromium] › e2e-real/forms-ledger.spec.ts:216:3 › practice samples › VIEW opens the selected received text and dismisses the tag editor unchanged
```

**Broken page** · `audit9/form-red-tx.log:11`

```text
✘  1 [chromium] › e2e-real/forms-ledger.spec.ts:216:3 › practice samples › VIEW opens the selected received text and dismisses the tag editor unchanged
```

### run-061

**Pass** · `audit9/practice-v2.log:11`

```text
✓  1 [chromium] › e2e-real/view-reload.spec.ts:11:3 › VIEW names the missing practice record when the store reloads before opening
```

**Broken page** · `audit9/forms-stale-red.log:11`

```text
✘  1 [chromium] › e2e-real/view-reload.spec.ts:11:1 › VIEW names the missing practice record when the store reloads before opening
```

### run-062

**Pass** · `part-b/final47.log:16`

```text
✓   6 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return
```

**Broken page** · `part-b/frame-neg.log:14`

```text
✘  2 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-062).

### run-063

**Pass** · `audit9/added-pass2.log:14`

```text
✓   4 [chromium] › e2e-real/audit-navigation.spec.ts:82:1 › INBOX and PENDING switch the actions between two real pending lists without applying them
```

**Broken page** · `audit9/rednav.log:20`

```text
✘  4 [chromium] › e2e-real/audit-navigation.spec.ts:82:1 › INBOX and PENDING switch the actions between two real pending lists without applying them
```

### run-064

**Pass** · `part-b/final47.log:12`

```text
✓   2 [chromium] › e2e-real/detail-panels.spec.ts:59:1 › MAIN guide and theme buttons perform the actions shown on the function row
```

**Broken page** · `part-b/extra5-neg.log:14`

```text
✘  2 [chromium] › e2e-real/detail-panels.spec.ts:54:1 › MAIN guide and theme buttons perform the actions shown on the function row
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-064).

### run-065

**Pass** · `allrep2.log:11`

```text
✓  1 [chromium] › e2e-real/word-replay.spec.ts:19:3 › MAIN and CALLS identify the three scanner calls in core order
```

**Broken page** · `allrepred.log:11`

```text
✘  1 [chromium] › e2e-real/word-replay.spec.ts:19:3 › MAIN and CALLS identify the three scanner calls in core order
```

See [scanner inputs and deliberate changes](replay-evidence.md).

### run-066

**Pass** · `allrep2.log:13`

```text
✓  3 [chromium] › e2e-real/word-replay.spec.ts:67:3 › CAPTURES keeps the second and fourth recordings in core order
```

**Broken page** · `allrepred.log:17`

```text
✘  3 [chromium] › e2e-real/word-replay.spec.ts:67:3 › CAPTURES keeps the second and fourth recordings in core order
```

See [scanner inputs and deliberate changes](replay-evidence.md).

### run-067

**Pass** · `part-b/final47.log:39`

```text
✓  27 [chromium] › e2e-real/message-work.spec.ts:189:1 › PENDING marks one row, switches lists and discards exactly the errors confirmed
```

**Broken page** · `part-b/msg-broken.log:23`

```text
✘  5 [chromium] › e2e-real/message-work.spec.ts:179:1 › PENDING marks one row, switches lists and discards exactly the errors confirmed
```

Earlier failure source [`06d8ba6`](https://github.com/Alex-Pennington/mARScom-web/blob/06d8ba62347baba6b36af58a6d33ebde9daa3970/e2e-real/message-work.spec.ts#L179).

### run-068

**Pass** · `part-b/final47.log:46`

```text
✓  34 [chromium] › e2e-real/record-work.spec.ts:89:1 › SCHEDULE stores only the confirmed manual slot, opens that net by hand and removes the slot
```

**Broken page** · `part-b/records-broken.log:14`

```text
✘  2 [chromium] › e2e-real/record-work.spec.ts:85:1 › SCHEDULE stores only the confirmed manual slot, opens that net by hand and removes the slot
```

Earlier failure source [`cd76dc0`](https://github.com/Alex-Pennington/mARScom-web/blob/cd76dc05cf18f93e2c07dc1028918573116ef5ca/e2e-real/record-work.spec.ts#L85).

### run-069

**Pass** · `part-b/final47.log:13`

```text
✓   3 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text
```

**Broken page** · `part-b/forms-neg.log:11`

```text
✘  1 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-069).

### run-070

**Pass** · `audit9/forms-final.log:13`

```text
✓  3 [chromium] › e2e-real/forms-ledger.spec.ts:108:1 › FORMS distinguishes a public fingerprint from a masked passphrase without entering either
```

**Broken page** · `audit9/form-red-a.log:17`

```text
✘  3 [chromium] › e2e-real/forms-ledger.spec.ts:108:1 › FORMS distinguishes a public fingerprint from a masked passphrase without entering either
```

### run-071

**Pass** · `part-b/final47.log:14`

```text
✓   4 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit
```

**Broken page** · `part-b/forms-neg.log:14`

```text
✘  2 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-071).

### run-072

**Pass** · `part-b/final47.log:28`

```text
✓  18 [chromium] › e2e-real/list-panels.spec.ts:66:1 › BBS guard list marks the second real row selected without editing it
```

**Broken page** · `part-b/extra5-neg.log:20`

```text
✘  4 [chromium] › e2e-real/list-panels.spec.ts:63:1 › BBS guard list marks the second real row selected without editing it
```

The failure log identifies the case and line. Its revision is unrecorded. [Pinned rerun](paired-recheck.md#control-072).

### run-073

**Pass** · `proofCases.log:11`

```text
✓  1 [chromium] › e2e-real/forms-ledger.spec.ts:254:3 › practice samples › KEYS shows the practice station already accepted by the core
```

**Broken page** · `proofCasesRed.log:11`

```text
✘  1 [chromium] › e2e-real/forms-ledger.spec.ts:254:3 › practice samples › KEYS shows the practice station already accepted by the core
```

The broken copy omitted accepted rows.

### run-074

**Pass** · `audit9/units-work/receiver-v2.log:12`

```text
✓  2 [chromium] › e2e-real/receive-only.spec.ts:32:3 › MAIN separates overlapping receive-only names when no decoder is writing
```

**Broken page** · `audit9/units-work/negative-check.log:14`

```text
✘  2 [chromium] › e2e-real/receive-only.spec.ts:32:1 › MAIN separates overlapping receive-only names when no decoder is writing
```

### run-075

**Pass** · `part-b/repaired47.log:32`

```text
✓  22 [chromium] › e2e-real/lookup-work.spec.ts:155:1 › OUTBOX reads both real lists before filtering and opening an empty draft
```

**Broken page** · `part-b/lookup-broken.log:20`

```text
✘  4 [chromium] › e2e-real/lookup-work.spec.ts:121:1 › OUTBOX reads both real lists before filtering and opening an empty draft
```

Earlier failure source [`181a43f`](https://github.com/Alex-Pennington/mARScom-web/blob/181a43f5498736c2c081993c25f52ce527f4e42e/e2e-real/lookup-work.spec.ts#L121). The passing page includes the Compose change in 12047af.

### run-076

**Pass** · `audit9/strip1-v2.log:11`

```text
✓  1 [chromium] › e2e-real/status-strip.spec.ts:10:56 › MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one
```

**Broken page** · `audit9/page/indicator-1AgmJR/out.log:11`

```text
✘  1 [chromium] › e2e-real/status-strip.spec.ts:10:1 › MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one
```

### run-077

**Pass** · `audit9/requests-v2.log:11`

```text
✓  1 [chromium] › e2e-real/resend-rows.spec.ts:11:3 › RESENDS preserves the four request ids in core order without sending again
```

**Broken page** · `audit9/queueNegative.log:11`

```text
✘  1 [chromium] › e2e-real/resend-rows.spec.ts:11:1 › RESENDS preserves the four request ids in core order without sending again
```

### run-078

**Pass** · `audit9/units-work/receiver-v2.log:13`

```text
✓  3 [chromium] › e2e-real/receive-only.spec.ts:51:3 › RX-LOG shows an available empty log without an absent-source warning
```

**Broken page** · `audit9/units-work/negative-check.log:17`

```text
✘  3 [chromium] › e2e-real/receive-only.spec.ts:51:1 › RX-LOG shows an available empty log without an absent-source warning
```

### run-079

**Pass** · `gap2.log:11`

```text
✓  1 [chromium] › e2e-real/word-replay.spec.ts:90:3 › status strip reports the real scanner gap count from the last hour
```

**Broken page** · `gapred.log:11`

```text
✘  1 [chromium] › e2e-real/word-replay.spec.ts:90:3 › status strip reports the real scanner gap count from the last hour
```

See [scanner inputs and deliberate changes](replay-evidence.md).

### run-080

**Pass** · `audit9/units-work/gps-second.log:11`

```text
✓  1 [chromium] › e2e-real/gps-fixture.spec.ts:22:3 › The status strip reports a connected GPS without a fix
```

**Broken page** · `audit9/units-work/gps-red.log:11`

```text
✘  1 [chromium] › e2e-real/gps-fixture.spec.ts:22:3 › The status strip reports a connected GPS without a fix
```

### run-081

**Pass** · `audit9/receive32/local3.log:7`

```text
✓  2 [chromium] › e2e-real/receive-replay.spec.ts:47:3 › INBOX and VIEW preserve the no-header warning on the raw scanner copy
```

**Broken page** · `audit9/receive32/negative.log:9`

```text
✘  2 [chromium] › e2e-real/receive-replay.spec.ts:47:3 › INBOX and VIEW preserve the no-header warning on the raw scanner copy
```

See [both fresh runs and changed renderers](receive-replay.md#verification).

### run-082

**Pass** · `audit9/receive32/local3.log:6`

```text
✓  1 [chromium] › e2e-real/receive-replay.spec.ts:18:3 › RX LOG shows both decoder passes newest first and opens the burst in event order
```

**Broken page** · `audit9/receive32/negative.log:6`

```text
✘  1 [chromium] › e2e-real/receive-replay.spec.ts:18:3 › RX LOG shows both decoder passes newest first and opens the burst in event order
```

See [both fresh runs and changed renderers](receive-replay.md#verification).

## Original log fingerprints

SHA-256 of each full local log before excerpting. A matching digest verifies a copy of that log.

```text
feda067cffda5c4693d23e6e1ea723538221f473fdb78d6fd569c0fe6a0b2537  allrep2.log
77e2c48bed33f46c9e0e49d3c823e6db09047da3c0a71566a16a9d640a39dbb2  allrepred.log
40237a654f1fff9b69d0fb1f0948c56dc85a17c209256f7211ad97f9a8658d7a  audit9/added-pass2.log
62b9cc2f8a14260e7420b320f4e5d42e248f23890253da4d4adbea50bdc2cee7  audit9/ctrl-v2.log
134bb1ac25980ec7fe27858739a0c4a11d5926dc594cda611e2186874e5c96f0  audit9/form-red-a.log
3eceb9d4afc1770736166060cf2d7e8d47f6629fca7cf74d27d533a4fdfe4390  audit9/form-red-tx.log
c51c5ea801583623b6a44866334d5d84bc10a7aab01c7876b97590443f1289a9  audit9/forms-final.log
68ff19efa122ab4865e6d99aeff7f393c12e38667016c15fa242d064482da3d6  audit9/forms-stale-red.log
fc959845096f2c7eff571f09ee693c348704fbbf7d5fd81df05699e22520bed1  audit9/fresh-v2.log
47b90fa2a055971ef95334808edfa3c6ee6dd54c0f534fbffccb3365ad616f78  audit9/page/disconnected-4eaxdk/out.log
e8dd796baa37fc2e12722aa2ef52c19bc719b575b7a8b276579d918b15650e64  audit9/page/fresh-amEmsr/out.log
e3ad83b0a0d45cb1c098089ef2e168a3e0a6de60865da558359db35ccd7999a9  audit9/page/fresh-zSV8Tj/out.log
2060112e44aae5a5296b1d1eea96937724ab0dee04946b63034286e6afa4f380  audit9/page/indicator-1AgmJR/out.log
bf18fcc63c2396e5725e1c618282b439d1e644ff1cb7c7a7a4aa30a410835462  audit9/page/indicator-tQmVxk/out.log
f3bd3687d257a369eca11a0b932578720bb9420c6544268f3a08c6d79cb61a86  audit9/practice-v2.log
59f52df520ed2015fe53de7f66b52b588bee45f4aa337f9d99059556cb91a85e  audit9/queueNegative.log
c91252e3811fd68a37addae97bca2df855bceef582f10c5853c52b770defd57a  audit9/receive32/local3.log
8d3cd0ec4bd3d14566814ed1d22062a033e8cf98dedadf460ca4720f372ba714  audit9/receive32/negative.log
d0645f213090877aca34429ebe9d83c6946f2591699e0758bf996d81193e0f00  audit9/rednav.log
783bb141d56466eac5f64723405a6d9620ee53b8bd91cd9c56f326815c53c1b4  audit9/requests-v2.log
fe90df9a8fcb375138e9ca7182be46bf1dab537d1f4a1671067f69198a546536  audit9/strip1-v2.log
7f9c9efc6edf8d20c9f560548d707ba6c51241eb453cb9f3b3527ea8f2c0d852  audit9/units-work/gps-red.log
47b8ec0a8bd1fabd2a297398b31c404e66ff1d85593ffbf9c18b98b78c746bf5  audit9/units-work/gps-second.log
2635988327336a9a842ee82570398c7a6bf7cc21d3fc20bfe01fa039fd7dfc64  audit9/units-work/negative-check.log
cd2f42b8f51cf696dc83fdc339b7472bc6173595113f02d7442b791bf60add51  audit9/units-work/receiver-v2.log
e92a99804a918f25d6f0ee2708331e1bd0ca1f27bcdcd3b2bd5f6b16a1bc6a46  audit9/units-work/service-neg.log
dc7a8fbe1aa47b674ba8fe052f8b13c150441ad90ad6fed9df6b9a134245ef74  audit9/units-work/service-v2.log
622018a102fdb9b00079befef03c9d6f3ef7a7ecfe3e80fe3573b86e841fdd70  gap2.log
8969b9946534cf220629218c334394ae481973a599cf0e1b5f3cb22ea4cece06  gapred.log
35383454264e8e6e183b7a2c67291e73094c1af7b2651c95548317c75f758521  part-b/extra5-neg.log
b9a502f72cdbae106b71465959f087f5ade58931481cbe66b30ce6acb97ead64  part-b/final47.log
9c652a1a011f4355c788299f0ea1271f76be757eab9fa09f903e8923d3e7686e  part-b/focused87.log
3a51b099f1aa6ae443644f0418852d749d8d7837940aa1de21626780d371c43e  part-b/forms-neg.log
d96f358472d9a7da8f0951dc177552d59dd107a148806c86f88808211ae1d997  part-b/frame-neg.log
771b020a901b1d24698b19c06bcf7bcdc7e9f5c4c63f19e6400fc5687fdff9cc  part-b/last-broken.log
17f15767aec31804227a1761bf307b0b3b8e2efeb52f324b695d65b2728c73c0  part-b/lookup-broken.log
a134dee1878412b8c26453f7a006ce1594bb77e1b4ec80695f6d3630ab1a6696  part-b/missing-broken.log
d39338d7db7a9235ee2375c25508df4e77593ca5479f0c9eb6dc8e2d7acf7461  part-b/msg-broken.log
308cea4205b3f56ee08c758458f16bd8efc83490ebc5d973a4d24f750e4fd157  part-b/nodata-proof.log
2e83894166fa8368cae06c24252ccde6d2349543ac03f2888a12585a1b0168ed  part-b/ops-broken.log
147b7af5112c047940ad46c4369ffb0bada5c17fce543ba118e4e342a42443d9  part-b/records-broken.log
29f6dd0e7de34df25d7c33e9093cff6254caf5decfb102ef2f9732433b0f3242  part-b/repaired47.log
593fde8636e4a789711ee9e1a32108db16cb38c06f3a9247b9ab24311b591c24  part-b/station-broken.log
2af7b39fa9dacddd12d9bad72f8a192dd3ca2c3df69d92cf17f85d0eaf849b98  part-b/unfixed.log
b8b95bef7bc4970a5dd75f54108b776649bc6828d8cbfca59696c017ed400b53  part-guide/logs/mutations.log
5effb19030335e7791b58e8966995506856d289ac91fe91e7e080b51badb2e99  proofCases.log
601cdb6c042f2f7ac8206405c54141f69c951f60842296859ae08d4f7bf64b5a  proofCasesRed.log
e1ca650ee0f5c71f7587f5c6b2cd36b376011cbe5f9d107a7fc6f041bd33261f  warning-red.log
d4a50dfe5355424f50fd3c9d20794300964473be7784b8afcdab595410721284  warning2.log
```
