# Results for the [screen inventory](screen-coverage.md)

## What ran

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

Use only disposable loopback stores, in an environment with no attached controller. The runs used [index 56583c1](https://github.com/Alex-Pennington/mARScom-index/tree/56583c125dac3bb50f4d99367e8ebb6f2f1b0a26) and its apps pin `97694d325dc38e0a39f3555e7667eb41755f9560`. The assembled tree was `f0c8ecb0250f150f73e081df22f8facfba5267d3`. The build used the following commands in the assembly workspace.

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
