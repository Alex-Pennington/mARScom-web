# Screen evidence for [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9)

**60 open.** [Auditor’s index](audit9-proofs.md) covers the [original 399](https://github.com/Alex-Pennington/mARScom-web/blob/46f92b751192d11920a4ae78621c9e72c179d711/e2e-real/audit9-proofs.md) plus eight later [receive checks](receive-replay.md). The reviewer chooses the sample. Independent review and two clean full-suite runs are outstanding. See [scanner and owner evidence](replay-evidence.md) for the preceding count. Read the [follow-up evidence](follow-up.md) for BOOK, VIEW, GUIDE and the two additional classifications. Use [audit9.tsv](audit9.tsv) for the individual decisions, [page-comparison.md](page-comparison.md) for the two builds, the GUIDE failure and the three physical kiosk observations. No installed station was accessed.

[After integration](integration-recheck.md), the four Undo cases failed on the merged page and passed twice with the draft fix on the merged core. The scratch appliance copy served both GUIDE PDFs. Inline rendering still requires a PDF-capable browser.

The [combined BOOK and VIEW runs](paired-recheck.md) passed 99/99 twice on fresh pairs. The same report adds pinned controls for 15 cases covering 126 entries.

## Recount

In a clean checkout of this draft run `node e2e-real/audit9-count.mjs --open`. Only Node is required. The input is the 305 literal and 180 remaining names from [the published inventory](https://github.com/Alex-Pennington/mARScom-audit/issues/9#issuecomment-8298413651). Changing the set or its order, adding a duplicate, or omitting a required source fails validation. Exit 1 after printing totals means open rows remain.

| Inventory | Proved | Gone | Cannot happen at these pins | Needs hardware | Open |
| --- | ---: | ---: | ---: | ---: | ---: |
| Literal, 305 | 253 | 0 | 4 | 0 | 48 |
| Other, 180 | 154 | 3 | 10 | 1 | 12 |
| All, 485 | 407 | 3 | 14 | 1 | 60 |

The ledger identifies a walk by Web commit and `file.spec.ts:case-line`. The evidence column gives the lookup or core comparison. Read the cited version, including when the current branch has an older file. Most proofs are from the combined Web tree below. The 30 credited unit cases are from the owners' published results at 4fad4a3, 452bc09 and 83e7551, not independent stand runs here. One element can appear in several walks but counts once. A negative assertion is not positive evidence that an element appeared.

The previous 208 proved and three retired names left 274. Of those, the initial assignment split was 174 here, 64 with [#90](https://github.com/Alex-Pennington/mARScom-web/pull/90) including its [#92](https://github.com/Alex-Pennington/mARScom-web/pull/92) repair, and 36 with [the sending owner](https://github.com/Alex-Pennington/mARScom-web/tree/425482f1a668205da159e6ffc418389a45176958/e2e-real). The remaining 60 split 24, 0 and 36 respectively. These are counts by inventory element across drafts. Six cases in the station owner’s combined suite failed. The controller warning is credited only on the separately tested [#94](https://github.com/Alex-Pennington/mARScom-web/pull/94). The sending suite had no verified passing receipt here. No other owner's walk was rewritten.

The unproved conditions include controller and scanner replies, additional receive and decoder states, and answers from the configured help service. The loopback pair cannot supply all of them. An absent fixture or unrun test is insufficient to declare a physical device mandatory. In particular the GPS simulator covers the connected, no-fix state. No live help provider, radio or station was used.

### Sending evidence still needed for 36 rows

The [ledger](audit9.tsv) cites the case start and lookup line at [Web 425482f](https://github.com/Alex-Pennington/mARScom-web/commit/425482f1a668205da159e6ffc418389a45176958). Playwright listed 13 tests across six files. Twelve cover these 36 rows, including four stand cases for `form-result`, `f-procedure`, `keys-published` and `view-check`. The extra COMPOSE case checks classification. All six files are identical at [ab5aeec](https://github.com/Alex-Pennington/mARScom-web/commit/ab5aeeccac3b4da35dd6ac20d10b3a309aebf815).

This was collection only. All 36 remain open pending the owner's passing real-core results and corresponding failures on a deliberately broken page. Match the run revision and case title to the row. Two cases need particular care.

- **`keys-published`** — [KEYS names each published key that the core lists, with its service](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/keys.spec.ts#L142-L152) fails on an empty list or a blank indicator. It compares the full displayed line with the core's indicators, services and checks. The earlier L82 assertion can pass with no panel.
- **`view-arrived`** — [VIEW: a receipted message shows its three marks, and the receipt names the message](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/view.spec.ts#L53-L73) verifies the core's delivery state at L63, panel visibility at L65 and delivery text inside that panel at L68. L37 in the preceding test checks absence.

| File under `e2e-real/` | Case start lines | Rows | What to check in the run |
| --- | --- | ---: | --- |
| [compose.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/compose.spec.ts#L7-L36) | 7 | 6 | Both service and fold rows appear by name. The fold label matches the increase in row count. |
| [forms.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/forms.spec.ts#L20-L68) | 20, 35 | 3 | Service selection updates the page. The controller case checks the displayed part count for `form-result`. |
| [keys.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/keys.spec.ts#L35-L172) | 51, 89, 142, 155 | 8 | The two stand cases select `f-procedure` and check `keys-published` respectively. The keymaster case now starts at L155. |
| [outbox.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/outbox.spec.ts#L20-L43) | 20 | 4 | Answering No dismisses the question and leaves the core record held. |
| [pending.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/pending.spec.ts#L12-L31) | 12 | 1 | The helper reads `format-errors` before and after the count falls. |
| [view.spec.ts](https://github.com/Alex-Pennington/mARScom-web/blob/425482f1a668205da159e6ffc418389a45176958/e2e-real/view.spec.ts#L17-L84) | 17, 53, 75 | 14 | Use the receipt case for `view-arrived` and `view-receipt-for`. The stand case reads `view-check` at L84. |

**Matching later sending logs.** The [owner's first pair run](https://github.com/Alex-Pennington/mARScom-web/commit/be8c764d67433708cb13cabc718c532395fbecb6) reports six of eight cases passing. The next revision moves the COMPOSE service check below the fold and opens the selected message with Read. At [fed7a8b](https://github.com/Alex-Pennington/mARScom-web/blob/fed7a8bcbb910b294176ce9925ea0cf7cb0e901f/e2e-real/compose.spec.ts#L29-L36), service lookups are L34–35. The [receipt case](https://github.com/Alex-Pennington/mARScom-web/blob/fed7a8bcbb910b294176ce9925ea0cf7cb0e901f/e2e-real/view.spec.ts#L58-L78) now checks visibility and delivery text at L70 and L73. This path does not exercise double-click. Match by case title across these revisions. The aggregate result gives no individual credit.

To reproduce collection on Web 425482f with dependencies installed, run

```sh
./node_modules/.bin/playwright test -c playwright.real.config.ts --list --reporter=list '^.*e2e-real/(compose|view|keys|pending|outbox|forms)\.spec\.ts$'
```

### Evidence still needed for the 24 here

| Count | Conditions still open |
| ---: | --- |
| 5 | BOOK’s controller and call rows, the active link on MAIN and the applicable SETTINGS answer row. The two read-only panels require successful controller responses. No link was initiated. |
| 6 | An available GUIDE service answering with actual text, valid highlights and numbered choices including the first and third. Refusal and unreachable tests do not supply these results. |
| 3 | An active receive check for the inbox mark and legend, and a genuine voice reception for VIEW. Recorded bursts do not have the live check. Core 637017c `src/core.cpp` L2100–2106 and `src/gale_key.cpp` L381–388 distinguish the two inputs. |
| 8 | Specific RADIO controller rows and audio cells. The station owner checked names and channels in a different set of rows. No coverage is inferred from nearby cells. |
| 2 | A round-trip unit with actual last-result text. The unit heading alone does not show the result. |

These remain open. The local controller fixture could not open its Unix socket. No live station, external help service or physical equipment was used.

### Existing T1 checks for two open rows

Playwright listed both cases on a clean Web f12f132 checkout. The files below identify the evidence to look for in an existing offline stand run. Neither case ran here. Both rows stay open pending matching results and review of the broken-page controls. Record the Web, core and stand revisions with each result. A suite total alone cannot show that a conditional case ran.

- **`radio-audio-rsp2-card`** — [Station's audio check](https://github.com/Alex-Pennington/mARScom-station/blob/54a42801dd7ecc4c943fe3ece5f80933d76dc095/tests/rt_audio.py#L92-L94) verifies the RSP2 has no sound card and supplies a reason. [The browser case](https://github.com/Alex-Pennington/mARScom-web/blob/f12f132ad2a5d4d25adec03132b7015c81e4465a/e2e-roundtrip/audio.spec.ts#L26-L40) checks for a dash in that exact card cell. Match the RSP2 step and the screen step with `playwright-audio.log` and [the same run’s `audio/audio.json`](https://github.com/Alex-Pennington/mARScom-station/blob/54a42801dd7ecc4c943fe3ece5f80933d76dc095/tests/rt_audio.py#L135-L142). The [launcher](https://github.com/Alex-Pennington/mARScom-web/blob/f12f132ad2a5d4d25adec03132b7015c81e4465a/operator/tools/agent_walk.py#L2953-L2960) can omit this phase. The browser case makes no assertion on `radio-audio-rsp2-why`.
- **`view-voice`** — [The local voice case](https://github.com/Alex-Pennington/mARScom-web/blob/f12f132ad2a5d4d25adec03132b7015c81e4465a/e2e-roundtrip/voice.spec.ts#L72-L102) requires a plan. [The walk](https://github.com/Alex-Pennington/mARScom-web/blob/f12f132ad2a5d4d25adec03132b7015c81e4465a/e2e-roundtrip/voice.ts#L319-L328) waits for the receiving core to supply audio and then [checks the message ID and profile in VIEW](https://github.com/Alex-Pennington/mARScom-web/blob/f12f132ad2a5d4d25adec03132b7015c81e4465a/e2e-roundtrip/voice.ts#L261-L273). Match the executed case in `voice-kiosk.json` to the successful direction, profile and open-message step in [`roundtrip/voice-t1.json`](https://github.com/Alex-Pennington/mARScom-apps/blob/7ed132f7fc7ff035d1ec9312f5bf41b8a5803a9d/voice/tests/voice_stand_test.py#L93-L114). A decoder-only result leaves the panel unchecked.

This command lists both cases on Web f12f132 without launching a stand or browser.

```sh
./node_modules/.bin/playwright test -c playwright.roundtrip.config.ts --list --reporter=list audio.spec.ts voice.spec.ts -g '^.*T1 (audio|voice):'
```

## Unreachable branches to review, left unchanged

| IDs | Source and condition |
| --- | --- |
| `health-radio` | Web Health.tsx L158 needs a missing radio table. The core always writes a table, even if empty. |
| `radio-not-served` | Radio.tsx L191 requires an unknown scanner command. The pinned core recognizes it even without a scanner. |
| `radio-receivers`, `radio-receiver-ft897d`, `radio-receiver-rsp2-label`, `radio-receiver-rsp2-state`, `radio-receiver-rsp2-why` | Radio.tsx L204–212 requires receiver rows without the radios array. The response always includes that array. |
| `station-call-locked` | Station.tsx L155 tests the lock flag. The station call is an operator setting outside the host plumbing groups. |
| `setup-f-net_word` | Setup.tsx L76–91 draws the built-in form. Its only field is call. |
| `shown-subj`, `shown-remarks`, `shown-area` | Compose.tsx L103–137 and L333–345 render these as entry fields and remove them from the summary. |
| `shown-net_flag`, `shown-net_word` | Compose.tsx L407 builds the summary from the pinned form definitions, which contain neither key. |

The last two groups and the SETUP case are unreachable expansions of a pattern. The renderer itself is still used. The three retired names, `main-world`, `keying-world` and `screen-DEV-CONFIRM`, are listed separately with their source locations in the ledger.

## Rebuild the tested integration

The requested branch starts on frozen #87. Its base predates the final #84 cases. Use an empty verification directory and Web history containing the referenced commits. The suite index and actual serving paths are in the page comparison. #84 9384fa8 records the runs of test revision 952b7c8. The existing integration helpers and baseline cases remain at Web f12f132. The only file replacements from #87 were Compose.tsx and testid.gen.ts. No other implementation changes were applied.

```sh
git archive f12f132 | tar -x -C "$work"
git archive 952b7c8 $(git diff --name-only --diff-filter=A f12f132 952b7c8 -- e2e-real) | tar -x -C "$work"
git archive 12047af src/screens/Compose.tsx src/testid.gen.ts e2e-real/compose-after-write.spec.ts e2e-real/compose-leave.spec.ts | tar -x -C "$work"
git archive 03250d7 $(git diff --name-only --diff-filter=A 12047af 03250d7 -- e2e-real) | tar -x -C "$work"
cd "$work"
npm ci --offline --no-audit --no-fund
npm run build
npm test -- src/testid.test.ts
./node_modules/.bin/tsc --noEmit --target es2022 --lib es2022,dom,dom.iterable --module esnext --moduleResolution bundler --jsx react-jsx --strict --skipLibCheck --resolveJsonModule --types node,vite/client e2e-real/{audit-navigation,audit-status,disconnected-panels,first-start-panels,fixture-services,forms-ledger,gps-fixture,receive-only,resend-rows,status-strip,view-reload}.spec.ts
```

The combined page's JS SHA-256 was `a3b09472f48903e6726ed0d936726de98e6c051011e9d7a9c3c2844ecc1eecfd`. This includes the #87 repair. The page comparison builds the original pin twice without that repair. Strict TypeScript passed for the added cases. The integration test-ID check passed 26/26. The direct #87-based checkout differs, with obsolete language tags and four incomplete dynamic ID lookups in inherited guide-work and message-work files. Those files are outside the new-file scope.

## Core, modes and commands

Use only disposable scratch homes with empty database and Gale directories. Copy the Core 637017c test service tables into each scratch directory. Use the executable, Chromium and Playwright versions in the comparison. Supply the synthetic pair names from e2e-real/core.ts. On every ordinary run launch a new pair in that directory and stop it afterward. The executable serves the built files itself.

```sh
HOME="$scratch/home" "$CORE" --loopback-pair "$ME,$PEER" --loopback-bps 0 \
  --db-dir "$scratch/db" --gale-dir "$scratch/gale" --services-dir "$scratch/services" \
  --services-unlocked --controller-socket none --rx-service mars \
  --api-port 47110 --web-port 4101 --web-root "$work/dist"
```

In the verification directory set `GALE_API=47110 GALE_PEER_API=47111 GALE_REAL_MODE=pair` and `GALE_CHROME` to the offline browser. The three restart checks need the startup silence still on. Set `GALE_RESTART_FIXTURE=1` for those runs. The normal T1 launcher releases it before the browser opens. Do not use that flag with an already released pair.

Each additional mode below has its own startup conditions. Its cases register only with those conditions selected, so a default pair report alone cannot be taken as a run of those cases. Counting below includes the extra tuner variant as a separate execution.

| Walk group | Reproduce on a fresh core | Cases |
| --- | --- | ---: |
| Navigation, connection, forms | `GALE_RESTART_FIXTURE=1 npm run test:real -- audit-navigation audit-status forms-ledger` | 16 |
| Signed request order | On the disposable W2 loopback only, run `npm run test:real -- w2.spec.ts:62`, then `GALE_RESEND_ROWS=1 npm run test:real -- resend-rows`. No resend is approved. | 1 |
| Practice store replaced | Dedicated empty pair, `GALE_FRESH_PRACTICE=1 npm run test:real -- view-reload`. This test replaces its own temporary practice data. | 1 |
| Receive-only inputs | Use the two files in receive-only/ for `--radio-table` and `--favourites`, and create an empty gale/modem-rx. Run `GALE_RECEIVE_ONLY=1 npm run test:real -- receive-only`. | 3 |
| Service warnings | Station 9512012 tests/fixtures/test-services/plans/services as the tables. As a non-root owner point `--afmars-own-address` at an empty unreadable file (mode 000) in the scratch. Run `GALE_FIXTURE_SERVICES=1 npm run test:real -- fixture-services`. | 3 |
| No GPS fix | [Station simulator and real reader](gps-receipt.md) | 3 |
| First start | [Fresh without a configured station](first-start-receipt.md) | 1 |
| Disconnected STATION | [Absent controller socket](disconnected-receipt.md) | 1 |
| Disconnected MAIN | [No tuner configured, then a configured socket with no service](strip-receipt.md) | 2 |

The dedicated pairs were also checked with no explicit receive service. Use the normal pair for these except where the row specifies another launch. The original #84 missing-store and unreachable-help variants retain their own commands in [screen-results.md at 9384fa8](https://github.com/Alex-Pennington/mARScom-web/blob/9384fa8/e2e-real/screen-results.md).

## Deliberately broken copies

Only the disposable page changed. All core calls went to the same executable. Each case first passed on the unchanged page. The targeted assertion then failed in the modified copy. Use a separate build or copy of the served files for each group and restore the clean root before repeating.

| Walk, identified by source line | Deliberate change and first failed check |
| --- | --- |
| audit-navigation L14, 34, 58, 82, 100 | Blank worked names (21), route refusal (43), queue summary (65), hide the discard-all action (94), remove the non-message address warning (115). |
| audit-status L15, 29, 61 | Blank the restart warning (21), reverse the real silence reading in practice (40), blank the connection warning (83). Only the actual browser socket is closed to exercise reconnect. |
| forms-ledger, eight cases | Change the compose title, key label, fingerprint masking, payload label, confirmation question, precedence heading, selected key row ID and arrival heading respectively. A separate incorrect retransmission explanation also failed its assertion. |
| view-reload L11 and resend-rows L11 | Replace the missing-message reason (43) and reverse the displayed queue while leaving the reply in its original order (50). |
| receive-only L10, 32, 51 | Remove contacts (19), omit just one of the two similar receiver names (42), blank the available-empty log wording (59). |
| fixture-services L14, 27, 41 | Remove identity error (22), published-key notice (36) and the compose reference panes (50). |
| gps-fixture, first-start-panels, disconnected-panels and status-strip | See the four linked receipts. Each document names the changed renderer, observed row and failure location. |

## Results and remaining failures

On 2027-01-02 the clean integration rebuild reproduced all six files byte for byte. No automated retry was enabled. Browser reports list each attempt separately. The new specs contain 30 distinct cases. Running the extra tuner variant makes 31 executions per complete set of dedicated fixtures. Both sets passed 31/31, zero skips and zero retries. The table groups cases by the fixture they require, across separate Playwright invocations.

| Fresh pair selection | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Before this draft, receive service omitted | 78 | 3 | 13 |
| With this draft, receive service omitted | 94 | 3 | 13 |
| With the T1 receive service, unfiltered | 96 | 1 | 13 |
| Separate stores for the two compatible groups, first pass | 96 | 1 | 0 |
| Same two groups, second pass | 97 | 0 | 0 |

The corrected unfiltered command was `GALE_RESTART_FIXTURE=1 npm run test:real -- --reporter=list,json`. The controller stand and the real kiosk were never used. A pair cannot satisfy the suite-wide no-skip requirement. Eleven skips were tagged for a controller, including the separate write fixture. The others are setup.spec.ts, which requires a new unconfigured core, and w3-tuner.spec.ts, which requires an earlier core without the tuner API. The latter skips as soon as this core answers successfully. No existing rule or test was changed.

**What failed and why**

1. The initial command lacked T1's `--rx-service mars`. Incoming messages had no service. Reply stayed in INBOX with a missing-service explanation (radio.spec.ts L152). The BBS routing dry run matched zero messages (w3-bbs.spec.ts L229). Both reproduced separately. Both passed unchanged when started with that argument, including in the corrected unfiltered run.
2. BOOK succeeded alone and failed after local.spec.ts L6. This two-case sequence reproduced the full-run failure. The earlier case stores the peer in the address book. After adding a second entry the operator sees the peer first. The new entry is in the store. The inherited record-work.spec.ts L60 assumes the new entry sorts first. Select the row by its saved name for review in the owning draft.
3. On the first split run, message-work.spec.ts L130 saw the corrected practice copy remain in the store after immediate Undo. Two fresh standalone repeats passed, as did the second split run. In a third run of the 65-case group, Undo left the processed flag set instead (L140). The three earlier lookups in that walk are credited to the passing run, not to either failure. The read on L128 can see the saved value before the browser has installed the corresponding Undo handler (View.tsx L191, L303, L317 and direct.ts L138). This is a possible timing explanation. The cause is unconfirmed.
4. The [mapped GUIDE check](page-comparison.md#guide-difference-reproduced-offline) fails at guide-panels.spec.ts L72. The operator sees an empty reader when the two files are installed. The regular checks on clean builds accept the missing-file response.

**How the two compatible groups were selected**

The 97 case identities match every case executed in the corrected 110-case inventory, including its BOOK failure. These commands use two new pairs per pass to keep the local peer out of the BOOK fixture. Start the pair with the receive service as above. Run each command on a separate empty store. No skipped result is credited as a pass.

```sh
export GALE_RESTART_FIXTURE=1
npm run test:real -- addresses.spec.ts:23 local.spec.ts:6 parity.spec.ts:46 parity.spec.ts:63 \
  parity.spec.ts:118 parity.spec.ts:147 parity.spec.ts:160 parity.spec.ts:176 parity.spec.ts:195 \
  radio.spec.ts:59 radio.spec.ts:99 radio.spec.ts:117 radio.spec.ts:137 real.spec.ts:32 \
  real.spec.ts:175 real.spec.ts:321 real.spec.ts:364 real.spec.ts:391 w2.spec.ts:62 w2.spec.ts:84 \
  w2.spec.ts:100 w3-bbs.spec.ts:45 w3-bbs.spec.ts:92 w3-bbs.spec.ts:141 w3-bbs.spec.ts:152 \
  w3-bbs.spec.ts:186 w4.spec.ts:31 w4.spec.ts:74 w4.spec.ts:105 w4.spec.ts:197 w4.spec.ts:223 \
  w4.spec.ts:257

npm run test:real -- detail-panels form-fields frame-panels guide-panels guide-work list-panels \
  lookup-work message-work missing-store operator-work record-work retention selection-work \
  station-work compose-leave audit-navigation audit-status forms-ledger
```

The 32 inherited pair cases ran 32/32 twice. The 65-case group ran 64/65, 65/65 and 64/65. Both failures were in the same inherited VIEW case at the separate Undo assertions above. The direct test-ID check on the untouched 12047af checkout and on this stacked draft returned the same 24 passed and two failed. Only the combined integration checkout with the final #84 tests returned all 26 passing.


The disconnected #87 local-write fixture ran compose-after-write.spec.ts twice, 1/1 each. The #84 absent-store and closed help-port checks each passed 1/1 twice alongside those runs. No physical equipment was involved.

### Scope of the screen freeze

This draft changes only e2e-real/, including the BOOK walk. The results above describe the original suite before the follow-up. No screen text, application source, test runner or station installation changed in this draft. The controlled failures used discarded page copies.
