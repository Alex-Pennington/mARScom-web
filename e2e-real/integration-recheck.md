# VIEW Undo and GUIDE after the 2 January integration

**Undo passed on the revised page. Both guide PDFs reached the browser. Reading them inline remains unverified.** These are offline checks for [audit #9](https://github.com/Alex-Pennington/mARScom-audit/issues/9). The ledger count stays at 60 open.

## What ran

The [suite pins](https://github.com/Alex-Pennington/mARScom/blob/3736a3fd35c77abbffa16faa1633b7b2231ff70f/station-pins.txt) match the merged Web, Apps, Network and Contracts trees by Git tree comparison. The baseline was [Web 11c5a3c](https://github.com/Alex-Pennington/mARScom-web/commit/11c5a3c8033748478f4962a3575d473baeb46d02), identical to 24335c9. The real core was assembled from Apps f0517d1, Network ba89ed1 and Contracts 4e10f45 with `assemble.py` and built with CMake 3.31.10, Release with C++ flags `-O0 -DNDEBUG`. The core used the assembled test services, a fresh home, database and Gale directory for each run, and [the loopback settings](audit9-proof.md#core-modes-and-commands). No controller, radio, external help service or installed station was involved.

Each page used `npm ci --no-audit --no-fund` and `npm run build`. Both offline build checks passed with six files. Chromium 158.0.8127.0 headless shell, one Playwright worker, pair mode, no retries.

## Undo

Both trees used [the same four cases](https://github.com/Alex-Pennington/mARScom-web/blob/ec9b3996defea57e399832c35ed9798325ea1752/e2e-real/view-undo.spec.ts). Only the second page applied the [draft #96](https://github.com/Alex-Pennington/mARScom-web/pull/96) changes to `src/screens/msg/View.tsx`. Use two lines of patch context to retain the new imports on main. The added and removed lines match the draft exactly. The original test file has SHA-256 `e103c7ea0a6249471567f64af660447709ff62a8d482e0a7b7bb644064fe5f35` on both pages.

```sh
# In two disposable Web 11c5a3c checkouts with the draft objects fetched
git show ec9b399:e2e-real/view-undo.spec.ts > e2e-real/view-undo.spec.ts
# Only in the second checkout, before building
git diff -U2 244a32c ec9b399 -- src/screens/msg/View.tsx | git apply
# On each built page, served by a new pair as above
npm run test:real -- --reporter=list,json --retries=0 view-undo.spec.ts
# On the revised page with another new pair
npm run test:real -- --reporter=list,json --retries=0 view-undo.spec.ts message-work.spec.ts:86
```

| Case | Merged page at 13:13 UTC | Revised page at 13:14 UTC |
| --- | --- | --- |
| Immediate | Round 1 sent the correction without the restoring write. | Both runs completed all 48 rounds. |
| Resume | The held save completed without a restoring write. | Both restored the stored copy and preserved the tag. |
| Switch | The help line still offered Undo for the preceding message. | Both reopened the second message and verified both records. |
| Disconnect | The help line reported a lost connection instead of clearing the Undo offer. | Both recovered, reopened and verified the saved copy and tag. |

Result lines from the three runs, in order. The second fresh run also exercised the existing VIEW export and Undo walk. No targeted case skipped or retried.

```text
✘  1 [chromium] › e2e-real/view-undo.spec.ts:79:1 › VIEW immediate Undo restores the copy and keeps the earlier tag for 48 rounds (5.8s)
✘  2 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: resume (6.2s)
✘  3 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: switch (7.0s)
✘  4 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: disconnect (6.4s)
4 failed

✓  1 [chromium] › e2e-real/view-undo.spec.ts:79:1 › VIEW immediate Undo restores the copy and keeps the earlier tag for 48 rounds (9.5s)
✓  2 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: resume (1.6s)
✓  3 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: switch (1.8s)
✓  4 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: disconnect (3.9s)
4 passed (19.0s)

✓  1 [chromium] › e2e-real/message-work.spec.ts:86:1 › VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo (2.1s)
✓  2 [chromium] › e2e-real/view-undo.spec.ts:79:1 › VIEW immediate Undo restores the copy and keeps the earlier tag for 48 rounds (9.3s)
✓  3 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: resume (1.7s)
✓  4 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: switch (1.7s)
✓  5 [chromium] › e2e-real/view-undo.spec.ts:139:3 › VIEW Undo with a pending save reply: disconnect (3.9s)
5 passed (24.1s)

Tests  194 passed (194)
```

The last line is from `npm test -- calls.guard.test` on the revised tree. The project build and strict standalone typecheck of the Undo spec passed. The held reply covers correction only. The disconnect case loses a reply after commit. Rejection by the core is untested.

## GUIDE

[Station stage 5](https://github.com/Alex-Pennington/mARScom-station/blob/30f1ea189ecad1af7d3e91c7a913d7767fdcea44/scripts/install.sh#L1081-L1095) now copies the two PDFs into `references/`. [The core MIME table](https://github.com/Alex-Pennington/mARScom-apps/blob/f0517d165a24afcfcd6d14ff638586a3c535c1ad/appliance/src/web_server.cpp#L125-L141) includes PDF. I reproduced the file copies in scratch with the baseline Web build. I did not run the installer.

In each root start at MAIN, press F1, f, Escape, a, Escape. Check the requested path, iframe title and response for each document. Capture the reader at a 1280 × 1024 viewport and verify that both Escapes return to the MAIN card.

| Web root | NIFOG and AUXFOG | Operator observation in this browser |
| --- | --- | --- |
| Bare `dist/` | Both 404, text/plain. [Missing-file walk](guide-missing.spec.ts) passed. | Both captures reproduce [the existing nearly invisible error](guide-missing.png) byte for byte. |
| Copy of `dist/` plus the two files from `docs/references/cisa/` | Both 200, application/pdf. Separate reads from the same core matched [both published hashes](https://github.com/Alex-Pennington/mARScom-web/blob/11c5a3c8033748478f4962a3575d473baeb46d02/docs/references/cisa/README.md). | Both frames stayed dark. Both returned to MAIN. The check for zero downloads failed. |

```text
inline viewer false
nifog 200 application/pdf sha256 OK downloads 1
auxfog 200 application/pdf sha256 OK downloads 2
```

The test observed two download events with saving disabled. Chromium reported `navigator.pdfViewerEnabled === false`. Both installed reader captures were byte-identical, SHA-256 `3eb9acf3f43e870059790fe32b0f352b6cec1f1a3d56b31f3dafbff92407998e`.

![Reader area for both installed PDFs in the headless shell without a PDF viewer](guide-no-viewer.png)

This browser cannot establish whether the kiosk displays either guide. The remaining observation is to verify legible pages for both keys in a PDF-capable kiosk and confirm Escape returns to the same card. The six open GUIDE help responses are separate from these field guides.

## Wider pair run

At 13:15 UTC I ran the merged Web checkout plus the two #96 changes on a new pair, using `npm run test:real -- --reporter=list,json --retries=0` without a file filter. The JSON report contains all four Undo titles, each passing once. This was a local pair run. No controller or setup phase ran. A passing T1 with the actual `report-real-pair.json` and two clean audit runs remain outstanding.

**106 collected, 71 passed, 8 failed, 27 skipped.** The eight failures came from the inherited Web tests below. Each was checked again on a fresh pair in one of four groups. No test was changed. The separate checks leave the original failures in the count.

| Case in merged Web | First run | Separate check |
| --- | --- | --- |
| GUIDE, `guide-work.spec.ts:53` | Expected the old help-unit refusal at L69. [The new core](https://github.com/Alex-Pennington/mARScom-apps/blob/f0517d165a24afcfcd6d14ff638586a3c535c1ad/appliance/src/api_help.cpp#L117-L121) reports Ask is absent or stopped. | Same mismatch |
| DUTY, `operator-work.spec.ts:13` | Timed out waiting for `station_log` after Read Again. | Same timeout |
| SCHEDULE, `record-work.spec.ts:85` | The test could not click the matching NET schedule row at L126. | Passed |
| CHANNELS, `record-work.spec.ts:146` | No matching `channels_list` reply within five seconds. | Passed |
| SETTINGS, `record-work.spec.ts:197` | No matching `settings_list` reply within five seconds. | Passed |
| STEPS, `station-work.spec.ts:47` | The refusal matched. The subsequent wait for `roundtrip_status` timed out. | Same timeout |
| DETAILS, `station-work.spec.ts:76` | No matching `heard_stations` reply within five seconds. | Same timeout |
| BBS-ROUTES, `w3-bbs.spec.ts:186` | After Undo the next move said the rule was already first at L225. | Passed |

The [observer](https://github.com/Alex-Pennington/mARScom-web/blob/11c5a3c8033748478f4962a3575d473baeb46d02/e2e-real/replies.ts#L28-L35) only matches requests sent after its checkpoint. An in-flight read can [suppress a second request](https://github.com/Alex-Pennington/mARScom-web/blob/11c5a3c8033748478f4962a3575d473baeb46d02/src/screens/rxlog/poll.ts#L18-L34). The timeouts alone cannot establish which requests the core received.

The same pair command with these arguments reproduced the separate checks, one new pair per line.

```text
guide-work.spec.ts:53 operator-work.spec.ts:13 record-work.spec.ts:85
record-work.spec.ts:146 record-work.spec.ts:197 station-work.spec.ts:47
station-work.spec.ts:76
w3-bbs.spec.ts:186
```
