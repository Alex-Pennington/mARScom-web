# Results for the [screen inventory](screen-coverage.md)

## Element checks on the integration set

This draft targets `integ/c14-0101`. Web #83 is already integrated at the pin below.

The [element ledger](screen-coverage.md#element-ledger) is ordered exactly like [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9). Its 485 IDs, one per line including the final newline, have SHA256 `6a3e093379e83d999284b09937fcfcb41ef63c97f60b3e5f5bcebb8d1b788128`. The counts below are by ID. Multiple assertions or walks on the same element earn one entry.

| Audit block | Tested | Retired | Open |
| --- | ---: | ---: | ---: |
| 305 literal | 122 | 0 | 183 |
| 180 other | 84 | 3 | 93 |
| All 485 | 206 | 3 | **276** |

The 32 walks at `c791f29` accounted for 28 literal and seven other IDs. The first pass counted neither absence-only GUIDE assertion nor the failing OUTBOX walk. Later GUIDE checks positively locate the editor and a conversation turn. Help without a configured unit and help with a closed local endpoint both return real failures. Neither proves what a successful answer or choice list would look like. Both offline reference links return HTTP 404. Their tests check the frame path, title, response and return to the original page.

The three retired IDs have source evidence in the ledger. Conditional elements stay open. In particular, on this pair `health-no-scanner` is hidden because no reply explicitly declares the scanner unfitted and no fitted-radio list declares that none scan. `health-radio` is the old single-row fallback, hidden whenever the core supplies a radio table, even an empty one. The actual visible rows and both absences are asserted.

### Build and commands

The [suite index](https://github.com/Alex-Pennington/mARScom/tree/98b9e4af3b9232cc4c8df9ad9d37b78d3bdec612) pins apps `7ed132f7fc7ff035d1ec9312f5bf41b8a5803a9d` and Web `f12f132ad2a5d4d25adec03132b7015c81e4465a`. The assembled P tree was `637017c07a5432c77846fdc124ae89999e46cd9a`. The appliance-core executable SHA256 was `383f45e7a00ec46f4247c7be10acb93b2428e142629974744dcc2b4e572db55b`. The client built at the Web pin with `npm run build`, including the offline check, has JS SHA256 `833efd6cc2f54b657f7f06797619a3f3beea9cf98c557836bccd8368a7a03c30`. It matches the earlier original build. All IDs are assessed against that client.

Use the integration tree with the changes from this draft applied, including the integration version of `e2e-real/core.ts`. The pair, environment and shutdown commands under [Reproduce](#reproduce) below apply with this executable, its own fixture services and that client. Run each of the last three commands on a separate fresh pair. Keep Chromium pointed at the client served by that core. Nothing needs a station, controller, device or network service.

```sh
npm test -- src/testid.test.ts
./node_modules/.bin/tsc --noEmit --target es2022 --lib es2022,dom,dom.iterable --module esnext --moduleResolution bundler --jsx react-jsx --strict --skipLibCheck --resolveJsonModule --types node,vite/client e2e-real/{detail-panels,form-fields,frame-panels,guide-panels,guide-work,list-panels,lookup-work,message-work,missing-store,operator-work,record-work,retention,selection-work,station-work}.spec.ts
npm run test:real -- --output="$scratch/results" detail-panels form-fields frame-panels guide-panels guide-work list-panels lookup-work message-work missing-store operator-work record-work retention selection-work station-work
# Add --store-root "$scratch/absent" when starting the second pair.
GALE_EXPECT_MISSING_STORE=1 npm run test:real -- --output="$scratch/results" missing-store
# Add --help-unit alpha-99 --help-runner 127.0.0.1:47799 when starting the third pair.
# Use a closed loopback port and leave the help unit stopped.
GALE_EXPECT_UNREACHABLE_HELP=1 npm run test:real -- --output="$scratch/results" guide-panels -g 'GUIDE Ask'
```

### Walk results

The final integration test tree came from `git merge-tree --write-tree f12f132 952b7c8` and was `3b8ffa6c55f6228aa89eac582621228f6770dc4c`. All 528 tracked files matched the tree used for testing. This is a local tree calculation only. The browser checks use the existing one-worker Playwright configuration. No assertion timeout was lengthened.

| Test revision | Ordinary controller-free pair | Reason for each red |
| --- | --- | --- |
| `9756d6f` | 39 of 41 passed | GUIDE stayed on START after Next. OUTBOX asked to discard an untouched draft. |
| `9571aef` | 44 of 45 passed | OUTBOX only. GUIDE passed with its initial reply and Next action checked. |
| `fb5e513` | 43 of 45 passed | OUTBOX and SETTINGS. BOOK still reported that it was reading when the add-heard key ran. |
| `952b7c8` on `f12f132` | **46 of 47 passed** in 114.2 seconds | OUTBOX only. No skips or flaky cases. |

Both variants of the final test tree passed on separate pairs. The missing-store case passed in 2.6 seconds and the unreachable-help case in 2.5 seconds. The 206 credited entries were checked against the results from these three runs.

The focused rerun after the BOOK and generated ID fixes passed all eight selected cases. The eight covered GUIDE navigation, GUIDE cards, BBS, message view, compose, settings selection and the two new read-only form walks. The CHANNEL form shows both antenna values as text from `form_get`. FORM_EDIT opens its template text area. Neither test enters values or submits a form.

The first GUIDE failure expected FORM-CARD_SAVE and got START. The walk now checks the reopened `guide_start` reply and waits for the Next button before pressing the same key. It checks a fresh `guide_get` for that page as well as the original final screen and page. The BOOK row first draws with a placeholder. Pressing the key then yielded no confirmation. The revised walk requires the real `settings_list` entry and its editable hint, then checks the same No path, focus, dismissal and unchanged persisted values. Neither change increases a timeout. Both quick-key observations remain visible here.

The ordinary integration run keeps the OUTBOX regression red. Both the outgoing list and the queue match the core before opening the draft. The destination, subject and text are empty. Back still raises `compose-leave` for a classification change. The test expects zero dialogs and sees one. No ID is credited through this failing case.

On the separate [leave-dialog correction](https://github.com/Alex-Pennington/mARScom-web/pull/87) at `8a5b70b`, the full `fb5e513` selection passed 45 of 45 in 172.5 seconds, with no skips or flaky cases. The corrected client SHA256 was `a3b09472f48903e6726ed0d936726de98e6c051011e9d7a9c3c2844ecc1eecfd`. Rebuilding with the generated references refreshed at `12047af` produced the same bytes. This result uses the 45-test selection before `form-fields` was added. It is excluded from the inventory count against the original client.

### Integration check with the separate repair

With the same pinned core and fixture services, apply the 17 changed files from `952b7c8` on Web `f12f132`, then the four files from [#87 at 12047af](https://github.com/Alex-Pennington/mARScom-web/commit/12047af47b4fbf4611d30809e9f769681068f6ac). All 529 files other than the coverage document matched the corresponding Git blobs. The test and app sources matched exactly. `npm run build` passed the six-file offline check and produced the client digest above. `npm test -- src/testid.test.ts` passed 26/26. Use fresh local stores for each selection.

| Selection | Observed |
| --- | --- |
| Same 14-file command above, ordinary pair | **47/47 passed** in 140.4 s |
| `npm run test:real -- compose-leave lookup-work -g 'COMPOSE\|OUTBOX'`, ordinary pair | 3/3 passed in 13.1 s, including the repeated OUTBOX walk |
| `GALE_REAL_MODE=controller-write npm run test:real -- compose-after-write`, [disconnected local controller fixture](https://github.com/Alex-Pennington/mARScom-web/pull/87) | 1/1 passed in 7.5 s |

There were no skips or retries. The form reset case matches the accepted message ID to the outbox, checks the core's default classification, checks three blank fields and returns to MAIN without a discard dialog. No keying was confirmed. Peer delivery, the installed kiosk and the controller stand remain untested.

The primary ledger remains at **276 open** on the original client. Two additional IDs have positive evidence specifically with the separate repair. [outbox-empty](lookup-work.spec.ts#L170) is now in a passing case, and [compose-leave-typed](https://github.com/Alex-Pennington/mARScom-web/blob/12047af47b4fbf4611d30809e9f769681068f6ac/e2e-real/compose-leave.spec.ts#L34) shows the label of the deliberately cleared default. Counting both changes together gives 208 exercised, 3 gone and **274 open**. This keeps the original regression and owner split visible.

Running the generated-ID tests on the old topic branch alone also flagged 16 obsolete development confirmation translations. Its generated-ID test also read six string prefixes as complete IDs. Integration already removed the obsolete translations. Six dynamically composed IDs now use the existing `tid` validator on the complete value. The targeted TypeScript check passed. All 26 `src/testid.test.ts` checks passed on the unmodified integration pin and on that tree with this draft applied.

The 32 earlier cases and their first counter-proofs are documented below. The missing store and unreachable help paths require the two separate variants.

### Additional counter-proofs

As in the earlier controls below, copy the pinned client to scratch for each group. Change only its built JS and use the same real pair and tests. The deliberately broken copies remain outside the branch. The browser communicates directly with the real core throughout.

| Files | Changes to the private JS copy | Result |
| --- | --- | --- |
| `frame-panels retention` | Prefix the four literal data-testid values `main-signal`, `rail-entry-key`, `station-keying-how`, `panel-purge` with `bad-` | Four failures at signal, rail key, keying explanation and purge days |
| `guide-panels` | Change the editor page, missing screen and HELP origin to OTHER, render the stale label for English fallback and the question label for the help speaker | Five failures on editor title, missing screen, fallback, speaker and HELP origin |
| `detail-panels list-panels operator-work -g 'DETAILS and\|MAIN guide\|SETTINGS preserves\|BBS guard\|NET opens'` | Prefix the rendered `details-health`, function row `fkey-` prefix and the `book`, `guard` and `st-net` component IDs with `bad-` | Five failures on details-health, fkey-F12, book-row-1, guard-row-1 and st-net |
| `form-fields` | Prefix the computed form field ID `ff-` with `bad-` | Two failures at ff-ant_rx and ff-text |

For the GUIDE counter-proofs, replace each left-hand fragment once in the pinned JS. The edits affect only displayed labels.

| Original | Replacement |
| --- | --- |
| `x("guide-editor-title",{id:D.id})` | `x("guide-editor-title",{id:"OTHER"})` |
| `x("guide-not-found.screen",{core:d,` | `x("guide-not-found.screen",{core:"OTHER",` |
| ``x(`guide-served.${ye}`)`` | `x("guide-served.stale")` |
| `"data-testid":"guide-ask-help",...x("guide-ask.help")` | `"data-testid":"guide-ask-help",...x("guide-ask.you")` |
| `x("help-from",{screen:Zn(s).label})` | `x("help-from",{screen:"OTHER"})` |

## Earlier action inventory runs

The first inventory at `fe02d8a` preceded the test changes. The [test inventory](screen-coverage.md) covers 39 screen IDs (including first run) plus six shared rows. The 46 key tables in `sheets/new/*.json` contain 418 entries, including 30 screen shortcuts. Each name appears in its row or as an Open target. The inventory distinguishes existing walks, actions assigned elsewhere and the reason for each remaining gap.

| Test revision | Build served | Selection | Result |
| --- | --- | --- | --- |
| `9750df5` | Original | All eight files together on an ordinary pair | **31 passed, 1 failed** (OUTBOX), no skips |
| `e943453` | Original | Seven `*-work` files together | 29 passed, OUTBOX and DETAILS failed |
| `e943453` | [#87](https://github.com/Alex-Pennington/mARScom-web/pull/87) | Same seven files together | 30 passed, STEPS failed |
| `9750df5` | Both | `station-work` after waiting for initial reads | 8 passed on each build |
| `9750df5` | Original | `missing-store` alone on ordinary and absent-store pairs | 1 passed each |
| `04890e8` | Original | `compose-leave` | 2 failed as expected |
| `04890e8` | #87 | `compose-leave lookup-work -g 'COMPOSE\|OUTBOX'` | 3 passed |

DETAILS and STEPS attempted a second read while the first was still in flight. The follow-up now requires the opening replies before checking the separate refresh. The ordinary pair also has an assertion for MAIN without a missing-store warning. The harness rejects an unassigned skip. Other test files are unchanged from `e943453`.

Each test consults a real reply or reads back stored state. `replies.ts` observes the browser's actual frames. It correlates the request and reply by socket and request ID after a checkpoint. `read` uses the existing line API helper. Local edits check the original value where appropriate. A refused operation is a pass only when the test expects and checks that refusal.

## Reproduce

Use only disposable loopback stores, in an environment with no attached controller. The runs used [index 56583c1](https://github.com/Alex-Pennington/mARScom/tree/56583c125dac3bb50f4d99367e8ebb6f2f1b0a26) and its apps pin `97694d325dc38e0a39f3555e7667eb41755f9560`. The assembled tree was `f0c8ecb0250f150f73e081df22f8facfba5267d3`. The build used the following commands in the assembly workspace.

```sh
cmake -S pair/station-core/P/src/appliance-core -B build -DCMAKE_BUILD_TYPE=Debug -DCMAKE_CXX_FLAGS_DEBUG=-O0
make -C build -j4 appliance-core
sha256sum build/appliance-core
export CORE="$PWD/build/appliance-core"
export SERVICES="$PWD/pair/station-core/P/src/appliance-core/tests/fixtures/services"
```

The executable SHA256 here was `037142094c83b03e9bbb413611f825177283ecf5e21fceeb6e7f5edfca1976e7`. Use a clean copy of the fixture services for each experiment. In the web checkout, with `GALE_CHROME` pointing at the local Chromium executable if needed, run the following commands.

```sh
npm ci --prefer-offline --ignore-scripts --fetch-retries=0 --no-fund --no-audit
npm run build
./node_modules/.bin/tsc --noEmit --target es2022 --lib es2022,dom,dom.iterable --module esnext --moduleResolution bundler --jsx react-jsx --strict --skipLibCheck --resolveJsonModule --types node,vite/client e2e-real/{guide-work,lookup-work,message-work,operator-work,record-work,selection-work,station-work,missing-store}.spec.ts
```

Build, offline checks and the targeted strict TypeScript check passed. The original bundle was built on #83 at `b232198` with the same shipped source as the inventory base `0a68cb3`. Its JS SHA256 was `833efd6cc2f54b657f7f06797619a3f3beea9cf98c557836bccd8368a7a03c30`. The JS built at `04890e86c3af828a7a57ace82044ce6bec91bd5b` had SHA256 `a9ba9c833958dbee8e755b2fd96883931fcb953325e6554e962ed7ee1e87b8e5`.

Use the existing pair defaults in `e2e-real/core.ts`. Run each selection on a new scratch pair. Leave the fixed web port free between runs. Point `WEBROOT` at the relevant checkout's built `dist`. For the missing-store walk with an absent store only, append `--store-root "$scratch/absent"` to the core command and leave that path absent.

```sh
scratch=$(mktemp -d)
mkdir "$scratch/db" "$scratch/gale" "$scratch/home"
cp -R "$SERVICES" "$scratch/services"
export GALE_API=47110 GALE_PEER_API=47111 GALE_REAL_MODE=pair
WEBROOT="$PWD/dist"
HOME="$scratch/home" "$CORE" --loopback-pair AAM491,AAM492 \
  --db-dir "$scratch/db" --gale-dir "$scratch/gale" \
  --services-dir "$scratch/services" --services-unlocked --controller-socket none \
  --api-port "$GALE_API" --web-port 4101 --web-root "$WEBROOT" --loopback-bps 0 \
  >"$scratch/core.log" 2>&1 &
core=$!
```

Wait for both API ports in `core.log`. Choose one line below for the corresponding table row. Use the #87 checkout for the last two. The existing Playwright configuration runs one worker. Training is global to this core.

```sh
npm run test:real -- --output="$scratch/results" guide-work lookup-work message-work operator-work record-work selection-work station-work missing-store
npm run test:real -- --output="$scratch/results" guide-work lookup-work message-work operator-work record-work selection-work station-work
npm run test:real -- --output="$scratch/results" station-work
npm run test:real -- --output="$scratch/results" missing-store
GALE_EXPECT_MISSING_STORE=1 npm run test:real -- --output="$scratch/results" missing-store
npm run test:real -- --output="$scratch/results" compose-leave
npm run test:real -- --output="$scratch/results" compose-leave lookup-work -g 'COMPOSE|OUTBOX'
```

After each run, use `kill -TERM "$core"` then `wait "$core"`. The normal training walks switch back before shutdown.

## Faults found

1. Original OUTBOX walk at `e943453`, also reproducible with `npm run test:real -- lookup-work -g OUTBOX`. New → Back on an untouched message reports “Typed here: Classification”. Clearing a prefilled classification also loses the edit without asking. The red assertion is intact. [#87](https://github.com/Alex-Pennington/mARScom-web/pull/87) compares with the same defaults used to initialize the form.
2. On the pinned core a separate shutdown probe returned 139 twice in two fresh repeats after the first observation. With a fresh ordinary pair above and no browser open, send the following one-line requests to the first API port in order, one new connection each. Read one reply and close the connection before the next. All seven calls succeeded. Stop the pair with the commands above while training remains on. Two shorter probes with training, training status and list exited cleanly. No core change is proposed here.

```jsonl
{"cmd":"training","on":"Y"}
{"cmd":"list","dir":"in"}
{"cmd":"list","dir":"out"}
{"cmd":"net_list"}
{"cmd":"station_log"}
{"cmd":"duty_status"}
{"cmd":"status"}
```

3. In the first combined run on `57f984e`, NET → SCHEDULE immediately on opening NET could return to the closed exercise as its initial net list arrived. Both builds showed it in the same seven-file command above, before adding `selection-work`. The repaired checkout also included `compose-leave`. The screen keys the detail pane by selected net. This changes on initial load if there is prior history. The current SCHEDULE walk first waits for that net and roster before opening the schedule. The risk of losing a rapid key during the initial read remains open. The earlier DUTY, NET and CHANNELS checks could also request refresh with a post-save read still outstanding. The tests now require the updated rows before asking for and checking a separate fresh reply.

## Counter-proofs

For each row below the original built web assets were copied to scratch with `cp -R dist "$scratch/broken"`. In the copied `assets/index-*.js` only, replace each left-hand literal once with its right-hand literal. Use a new copy per row. Serve the copy as `WEBROOT` and run `npm run test:real -- --output="$scratch/results" FILE` with the named selector. The tests and core remain unchanged. For the absent store variant set `GALE_EXPECT_MISSING_STORE=1` and append the store flag as above. The table gives 33 observed failures across 32 tests during development, including both store states. No mutated assets are shipped.

| FILE | Revision | Tests that failed with the break | Change in the served copy |
| --- | --- | --- | --- |
| `operator-work` | `4871a5f` | 4 — Duty unchanged, refused month ignored, link format missing, member missing | `s("duty_on",d)` → `s("duty_status")`<br>`s("report_monthly",{month:d})` → `s("report_monthly",{})`<br>`s("link_format",{station:d.station})` → `s("status")`<br>`s("net_checkin",d)` → `s("net_status",{net:d.net})` |
| `message-work` | `06d8ba6` | 5 — Missing read mark, wrong filter, missing tag, wrong compose fields, unchanged pending list | `s("get",d)` → `s("get",{id:d.id})`<br>`s("list",d)` → `s("list",{...d,mine:"N"})`<br>`s("tag",d)` → `s("get",{id:d.id})`<br>`s("compose_form",d)` → `s("status")`<br>`s("mark",d)` → `s("get",{id:d.id})` |
| `record-work` | `cd76dc0` | 4 — Book, schedule, channel and setting writes absent on direct reads | `s("book_put",d)` → `s("book_list")`<br>`s("sched_put",d)` → `s("sched_list")`<br>`s("channel_put",d)` → `s("channels_list")`<br>`s("settings_set",d)` → `s("settings_list")` |
| `station-work` | `e26ff44` | 8 — Wrong station card, absent refusal, missing receiver reason, no feed, missing capture state, wrong form state, wrong training state, missing tuner read | `s("steps",void 0,H_)` → `s("status")`<br>`s("rx_log",d)` → `s("status")`<br>`s("word_feed",d)` → `s("status")`<br>`s("captures_list",{limit:d})` → `s("status")`<br>`s("station_card")` → `s("status")`<br>`s("form_template_put",d)` → `s("status")`<br>`s("training_status")` → `s("status")`<br>`u("tuner_status")` → `s("status")` |
| `missing-store` (absent) | `9750df5` | 1 — Store reason absent | `mounted===!1` → `mounted===!0` |
| `missing-store` (ordinary) | `9750df5` | 1 — Spurious missing-store warning blocks normal start | `if(s&&s.mounted===!1){const o=String(s.why` → `if(!s)return t("rstate.store-not-mounted");if(s&&s.mounted===!1){const o=String(s.why` |
| `lookup-work` | `181a43f` | 4 — Search, stream, report and queue requests absent, including a distinct failure before the OUTBOX leave fault | `s("search",d)` → `s("list",{})`<br>`s("log",d)` → `s("log",{...d,stream:"app"})`<br>`s("report",d)` → `s("status")`<br>`s("queue",{limit:d})` → `s("list",{dir:"out"})` |
| `guide-work selection-work` | `9750df5` | 6 — No index, missing help refusal, guard write absent, theme unchanged, selection unchanged, no reply draft | `s("guide_list")` → `s("status")`<br>`s("help_ask",g?` → `s("status",g?`<br>`s("guard_set",{items:d})` → `s("guard_list")`<br>`case"theme":return N({type:"theme"})` → `case"theme":return void 0`<br>`"svc-toggle"),run:()=>X(H)` → `"svc-toggle"),run:()=>void 0`<br>`s("reply_draft",{id:d})` → `s("status")` |

## Limits

Only the named selections were run. No tests of the separately assigned actions, full controller stand, deployed kiosk, attached hardware or live network were run. The first inventory identifies existing tests by their source only. See the matrix for each remaining unexercised action. The changes for the screen inventory and its walks are under `e2e-real` only. The separate leave-dialog draft has its own two regression tests.
