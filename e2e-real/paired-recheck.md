# Audit 9 · paired browser runs on 2 January 2027

**99 passed twice on the combined page.** Both passes used the same test files and
the same JavaScript. Each group started a real Core 637017c pair with a new home,
database, Gale directory and service copy. One browser worker ran each group.
There were zero retries, skips or unexpected results in these selections.

| Pass | Group | UTC start | Runner result |
| --- | --- | --- | --- |
| 1 | 1 | 08:13:34 | `32 passed (1.7m)` |
| 1 | 2 | 08:15:21 | `67 passed (2.4m)` |
| 2 | 1 | 08:17:50 | `32 passed (1.7m)` |
| 2 | 2 | 08:19:35 | `67 passed (2.2m)` |

I matched file and full case title against the [previous 110-case run](audit9-proof.md).
The new selection includes every one of the 97 cases that ran then, including
the failed BOOK case. It adds the missing-file GUIDE check and the immediate
Undo check. The two groups have no case in common. The original VIEW and
revised BOOK cases both passed in sequence with the other walks.

This is a cross-draft run. The old run skipped 13 cases under its fixture guards.
Those cases, later dedicated fixtures and separate owners' suites are outside
these totals. Two complete suite passes, the installed guide check and independent
review remain outstanding. The GUIDE check here expects a clean root with both
files absent. It says nothing about installed PDFs. The ledger stays at 60 open.

## Reproduce the selection

Follow [the original build](audit9-proof.md#rebuild-the-tested-integration) in a
disposable directory with the following changes before building.

1. Keep the f12f132 base and shared helpers, the 952b7c8 additions and the
   12047af Compose and test ID changes. In 952b7c8 `record-work.spec.ts`
   replace only the BOOK test with [the block at 0e2b6ed](https://github.com/Alex-Pennington/mARScom-web/blob/0e2b6ed0005359a6bca628a23c0bc057572b8c21/e2e-real/record-work.spec.ts#L27).
   This selects the exact row by ID and checks the name on that same row.
2. Take `audit-navigation.spec.ts`, `audit-status.spec.ts`, `forms-ledger.spec.ts`
   and `guide-missing.spec.ts` from 0e2b6ed. Take only `src/screens/msg/View.tsx`
   and `e2e-real/view-undo.spec.ts` from [draft 96 at e46612d](https://github.com/Alex-Pennington/mARScom-web/commit/e46612d1fe27ac6ee1214076dbe35318fbbb0747).
3. Build the page and use the [pair settings](audit9-proof.md#core-modes-and-commands)
   with `--rx-service mars` and `--controller-socket none`. Keep startup silence.
   Set `GALE_RESTART_FIXTURE=1` and `GALE_REAL_MODE=pair`. Use the documented
   local ports and browser. Start a fresh pair before each of the two commands,
   stop it afterwards and repeat both commands on new stores.

```sh
./node_modules/.bin/playwright test -c playwright.real.config.ts --reporter=list,json \
  addresses.spec.ts:23 local.spec.ts:6 parity.spec.ts:46 parity.spec.ts:63 \
  parity.spec.ts:118 parity.spec.ts:147 parity.spec.ts:160 parity.spec.ts:176 \
  parity.spec.ts:195 radio.spec.ts:59 radio.spec.ts:99 radio.spec.ts:117 \
  radio.spec.ts:137 real.spec.ts:32 real.spec.ts:175 real.spec.ts:321 real.spec.ts:364 \
  real.spec.ts:391 w2.spec.ts:62 w2.spec.ts:84 w2.spec.ts:100 w3-bbs.spec.ts:45 \
  w3-bbs.spec.ts:92 w3-bbs.spec.ts:141 w3-bbs.spec.ts:152 w3-bbs.spec.ts:186 \
  w4.spec.ts:31 w4.spec.ts:74 w4.spec.ts:105 w4.spec.ts:197 w4.spec.ts:223 \
  w4.spec.ts:257

./node_modules/.bin/playwright test -c playwright.real.config.ts --reporter=list,json \
  detail-panels.spec.ts form-fields.spec.ts frame-panels.spec.ts guide-panels.spec.ts \
  guide-work.spec.ts list-panels.spec.ts lookup-work.spec.ts message-work.spec.ts \
  missing-store.spec.ts operator-work.spec.ts record-work.spec.ts retention.spec.ts \
  selection-work.spec.ts station-work.spec.ts compose-leave.spec.ts \
  audit-navigation.spec.ts audit-status.spec.ts forms-ledger.spec.ts \
  guide-missing.spec.ts view-undo.spec.ts
```

A second local build of the same source matched all six served files.
The offline check passed on both the ordinary and deliberately broken builds.

| Input | SHA-256 |
| --- | --- |
| Core executable | `383f45e7a00ec46f4247c7be10acb93b2428e142629974744dcc2b4e572db55b` |
| Ordinary JavaScript | `c72709da865237ec17fd6e300f162138bf08513e406f8a05c9feac1d61d8ed61` |
| Broken JavaScript | `ec505f0277fb486d166d2d0011fd52d972a3576cc4b2655583e3feb39259863b` |

## Follow-up result lines

The first group and second group use separate stores. These lines come from the
second group each time. The [original sequence test](follow-up.md) also put an
earlier BOOK record on the same store.

```text
Pass 1
✓  26 [chromium] › e2e-real/guide-missing.spec.ts:8:1 › GUIDE without installed references shows the core error for both keys (1.6s)
✓  44 [chromium] › e2e-real/message-work.spec.ts:96:1 › VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo (1.8s)
✓  52 [chromium] › e2e-real/record-work.spec.ts:27:1 › BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row (5.3s)
✓  67 [chromium] › e2e-real/view-undo.spec.ts:6:1 › VIEW immediate Undo restores the copy and leaves the earlier tag alone (4.7s)
Pass 2
✓  26 [chromium] › e2e-real/guide-missing.spec.ts:8:1 › GUIDE without installed references shows the core error for both keys (1.2s)
✓  44 [chromium] › e2e-real/message-work.spec.ts:96:1 › VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo (2.5s)
✓  52 [chromium] › e2e-real/record-work.spec.ts:27:1 › BOOK adds, cancels an edit, changes a note, exports, removes and imports the same CSV row (4.3s)
✓  67 [chromium] › e2e-real/view-undo.spec.ts:6:1 › VIEW immediate Undo restores the copy and leaves the earlier tag alone (3.0s)
```

## Additional controls for the auditor

All 15 failed at the intended assertion on the broken copy. Repeating the same selection on a new pair with the ordinary rebuild passed 15/15. Each block shows both original passes, the failure and the restored result, in that order.

The [original index](audit9-proofs.md) has 126 entries whose earlier failure
logs lacked a recorded revision. They map to 15 distinct cases. The new controls
below use those six unchanged test files at [952b7c8](https://github.com/Alex-Pennington/mARScom-web/tree/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real)
on the combined page above. They supplement the earlier records. The earlier
revisions remain unknown. Each control checks a case, which can cover several elements.

I used one disposable copy of the source with the display changes listed below.
The core, fixtures and tests were identical. Rebuild with `vite build`, serve
only the copy to a fresh pair and run the following selection. Each assertion
must fail at its intended display change. A startup error would invalidate it.

```sh
./node_modules/.bin/playwright test -c playwright.real.config.ts --reporter=list,json \
  detail-panels.spec.ts form-fields.spec.ts frame-panels.spec.ts guide-panels.spec.ts \
  list-panels.spec.ts retention.spec.ts
```

### control-019

[Original run-019](audit9-proofs.md#run-019) · 19 ledger entries · [Failing assertion at line 19](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L19)

Suppress the empty calls explanation in Details.

```text
✓  11 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons (1.2s)
✓  11 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons (1.3s)
✘   1 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons (6.4s)
✓   1 [chromium] › e2e-real/detail-panels.spec.ts:8:1 › DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons (1.6s)
```

### control-064

[Original run-064](audit9-proofs.md#run-064) · 4 ledger entries · [Failing assertion at line 67](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/detail-panels.spec.ts#L67)

Keep the document theme set to `night` in App.

```text
✓  12 [chromium] › e2e-real/detail-panels.spec.ts:59:1 › MAIN guide and theme buttons perform the actions shown on the function row (1.0s)
✓  12 [chromium] › e2e-real/detail-panels.spec.ts:59:1 › MAIN guide and theme buttons perform the actions shown on the function row (1.4s)
✘   2 [chromium] › e2e-real/detail-panels.spec.ts:59:1 › MAIN guide and theme buttons perform the actions shown on the function row (6.0s)
✓   2 [chromium] › e2e-real/detail-panels.spec.ts:59:1 › MAIN guide and theme buttons perform the actions shown on the function row (2.0s)
```

### control-069

[Original run-069](audit9-proofs.md#run-069) · 2 ledger entries · [Failing assertion at line 33](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/form-fields.spec.ts#L33)

Render the receive antenna as an empty span in FormEdit.

```text
✓  13 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text (1.1s)
✓  13 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text (987ms)
✘   3 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text (6.1s)
✓   3 [chromium] › e2e-real/form-fields.spec.ts:24:1 › CHANNEL displays both antenna values from the current station form as read-only text (1.6s)
```

### control-071

[Original run-071](audit9-proofs.md#run-071) · 1 ledger entry · [Failing assertion at line 45](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/form-fields.spec.ts#L45)

Set the displayed value of the FormEdit text area to `(lost)`.

```text
✓  14 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit (972ms)
✓  14 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit (1.1s)
✘   4 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit (6.0s)
✓   4 [chromium] › e2e-real/form-fields.spec.ts:39:1 › FORM_EDIT opens the initial template text without applying an edit (1.7s)
```

### control-010

[Original run-010](audit9-proofs.md#run-010) · 24 ledger entries · [Failing assertion at line 19](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L19)

Blank the UTC clock in the title bar.

```text
✓  23 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers (1.2s)
✓  23 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers (1.0s)
✘   5 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers (5.9s)
✓   5 [chromium] › e2e-real/frame-panels.spec.ts:9:1 › MAIN mirrors core counts, receive availability and idle state in both layers (1.6s)
```

### control-062

[Original run-062](audit9-proofs.md#run-062) · 14 ledger entries · [Failing assertion at line 56](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L56)

Omit the keyboard shortcut text in the navigation rail.

```text
✓  24 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return (3.5s)
✓  24 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return (2.9s)
✘   6 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return (5.8s)
✓   6 [chromium] › e2e-real/frame-panels.spec.ts:54:1 › MAIN rail, function row and action bar open their own destinations and return (3.4s)
```

### control-011

[Original run-011](audit9-proofs.md#run-011) · 13 ledger entries · [Failing assertion at line 79](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/frame-panels.spec.ts#L79)

Leave the listen-only service label empty in Station.

```text
✓  25 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit (1.2s)
✓  25 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit (791ms)
✘   7 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit (5.8s)
✓   7 [chromium] › e2e-real/frame-panels.spec.ts:72:1 › STATION and SETTINGS report core identities, two service states and the missing keying unit (1.0s)
```

### control-029

[Original run-029](audit9-proofs.md#run-029) · 13 ledger entries · [Failing assertion at line 45](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L45)

Omit the opened-page notice in Guide.

```text
✓  27 [chromium] › e2e-real/guide-panels.spec.ts:28:1 › GUIDE opens the selected card, renders the core index and closes reference frames (3.2s)
✓  27 [chromium] › e2e-real/guide-panels.spec.ts:28:1 › GUIDE opens the selected card, renders the core index and closes reference frames (2.9s)
✘   8 [chromium] › e2e-real/guide-panels.spec.ts:28:1 › GUIDE opens the selected card, renders the core index and closes reference frames (6.4s)
✓   8 [chromium] › e2e-real/guide-panels.spec.ts:28:1 › GUIDE opens the selected card, renders the core index and closes reference frames (2.5s)
```

### control-030

[Original run-030](audit9-proofs.md#run-030) · 2 ledger entries · [Failing assertion at line 122](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L122)

Blank the missing screen mapping explanation in Guide.

```text
✓  28 [chromium] › e2e-real/guide-panels.spec.ts:103:1 › GUIDE distinguishes a missing screen mapping from an absent linked page (1.3s)
✓  28 [chromium] › e2e-real/guide-panels.spec.ts:103:1 › GUIDE distinguishes a missing screen mapping from an absent linked page (1.4s)
✘   9 [chromium] › e2e-real/guide-panels.spec.ts:103:1 › GUIDE distinguishes a missing screen mapping from an absent linked page (5.8s)
✓   9 [chromium] › e2e-real/guide-panels.spec.ts:103:1 › GUIDE distinguishes a missing screen mapping from an absent linked page (1.2s)
```

### control-031

[Original run-031](audit9-proofs.md#run-031) · 1 ledger entry · [Failing assertion at line 160](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L160)

Omit the fallback language notice in Guide.

```text
✓  29 [chromium] › e2e-real/guide-panels.spec.ts:141:1 › GUIDE labels an English fallback only when the core reports it (996ms)
✓  29 [chromium] › e2e-real/guide-panels.spec.ts:141:1 › GUIDE labels an English fallback only when the core reports it (1.1s)
✘  10 [chromium] › e2e-real/guide-panels.spec.ts:141:1 › GUIDE labels an English fallback only when the core reports it (6.1s)
✓  10 [chromium] › e2e-real/guide-panels.spec.ts:141:1 › GUIDE labels an English fallback only when the core reports it (1.9s)
```

### control-026

[Original run-026](audit9-proofs.md#run-026) · 8 ledger entries · [Failing assertion at line 179](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L179)

Blank the question prompt in Guide.

```text
✓  30 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer (1.2s)
✓  30 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer (1.3s)
✘  11 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer (5.8s)
✓  11 [chromium] › e2e-real/guide-panels.spec.ts:174:1 › GUIDE Ask keeps the question and labels the actual help failure without inventing an answer (1.2s)
```

### control-033

[Original run-033](audit9-proofs.md#run-033) · 4 ledger entries · [Failing assertion at line 230](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/guide-panels.spec.ts#L230)

Remove the originating screen label in Help.

```text
✓  31 [chromium] › e2e-real/guide-panels.spec.ts:224:1 › HELP separates current actions from frame keys and preserves the original screen (742ms)
✓  31 [chromium] › e2e-real/guide-panels.spec.ts:224:1 › HELP separates current actions from frame keys and preserves the original screen (791ms)
✘  12 [chromium] › e2e-real/guide-panels.spec.ts:224:1 › HELP separates current actions from frame keys and preserves the original screen (5.9s)
✓  12 [chromium] › e2e-real/guide-panels.spec.ts:224:1 › HELP separates current actions from frame keys and preserves the original screen (815ms)
```

### control-008

[Original run-008](audit9-proofs.md#run-008) · 6 ledger entries · [Failing assertion at line 46](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L46)

Blank the unavailable ALE explanation in Book.

```text
✓  36 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows (1.6s)
✓  36 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows (1.1s)
✘  13 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows (6.3s)
✓  13 [chromium] › e2e-real/list-panels.spec.ts:9:1 › SETTINGS preserves the order and identities of multiple book, schedule and channel rows (1.8s)
```

### control-072

[Original run-072](audit9-proofs.md#run-072) · 1 ledger entry · [Failing assertion at line 76](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/list-panels.spec.ts#L76)

Render only the first row of the BBS guard list.

```text
✓  37 [chromium] › e2e-real/list-panels.spec.ts:66:1 › BBS guard list marks the second real row selected without editing it (1.4s)
✓  37 [chromium] › e2e-real/list-panels.spec.ts:66:1 › BBS guard list marks the second real row selected without editing it (1.0s)
✘  14 [chromium] › e2e-real/list-panels.spec.ts:66:1 › BBS guard list marks the second real row selected without editing it (5.9s)
✓  14 [chromium] › e2e-real/list-panels.spec.ts:66:1 › BBS guard list marks the second real row selected without editing it (1.2s)
```

### control-003

[Original run-003](audit9-proofs.md#run-003) · 14 ledger entries · [Failing assertion at line 23](https://github.com/Alex-Pennington/mARScom-web/blob/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real/retention.spec.ts#L23)

Omit the displayed purge-day value in BBS setup.

```text
✓  56 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge (2.7s)
✓  56 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge (1.6s)
✘  15 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge (6.0s)
✓  15 [chromium] › e2e-real/retention.spec.ts:7:1 › BBS reads the core choices and cancels local retention changes without applying a purge (2.0s)
```

## Local runner log fingerprints

SHA-256 covers each original list log, including runner warnings. The result lines above are excerpts.

| Run | Log | SHA-256 |
| --- | --- | --- |
| First group, pass 1 | `replay1-0.log` | `890332eabe02497989a089bd0c40bccfcf250305e20658a069539ff1a069dc8a` |
| Second group, pass 1 | `replay1-1.log` | `51b5805828d3a77446a09ea66a9351a685dcd71be1801cbe50f0bd15524b75d0` |
| First group, pass 2 | `replay2-0.log` | `34f63abb23c30a4439a92e01e2d528d9188f91c020dde4997d44636e7b0390c8` |
| Second group, pass 2 | `replay2-1.log` | `6d35eaedb11279c48acfad6e010d8b4a047adf4777b871335dcbd1c3cddd01da` |
| Broken page | `pinned-red.log` | `4dfd48633c15b3dcf1aa942ef4aa168d7c46b657ab988f8a82f622fb21e22b4d` |
| Restored page | `pinned-restored.log` | `bcc09fb6c3cbe4c782f162dd76a6dc8f67c3d44d3d228abc13a6df4025967a31` |
