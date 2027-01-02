# Screen evidence for [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9)

**Still open.** Use [audit9.tsv](audit9.tsv) for the individual decisions, [page-comparison.md](page-comparison.md) for the two builds, the GUIDE failure and the three physical kiosk observations. No installed station was accessed.

## Recount

In a clean checkout of this draft run `node e2e-real/audit9-count.mjs --open`. Only Node is required. The input is the 305 literal and 180 remaining names from [the published inventory](https://github.com/Alex-Pennington/mARScom-audit/issues/9#issuecomment-8298413651). Changing the set or its order, adding a duplicate, or omitting a required source fails validation. Exit 1 after printing totals means open rows remain.

| Inventory | Proved | Gone | Cannot happen at these pins | Needs hardware | Open |
| --- | ---: | ---: | ---: | ---: | ---: |
| Literal, 305 | 210 | 0 | 4 | 0 | 91 |
| Other, 180 | 139 | 3 | 10 | 0 | 28 |
| All, 485 | 349 | 3 | 14 | 0 | 119 |

The ledger identifies a walk by Web commit and `file.spec.ts:case-line`. The evidence column gives the lookup or core comparison. Read the cited version, including when the current branch has an older file. Most proofs are from the combined Web tree below. The 30 credited unit cases are from the owners' published results at 4fad4a3, 452bc09 and 83e7551, not independent stand runs here. One element can appear in several walks but counts once. A negative assertion is not positive evidence that an element appeared.

The previous 208 proved and three retired names left 274. Of those, the initial assignment split was 174 here, 64 with [#90](https://github.com/Alex-Pennington/mARScom-web/pull/90) including its [#92](https://github.com/Alex-Pennington/mARScom-web/pull/92) repair, and 36 with [the sending owner](https://github.com/Alex-Pennington/mARScom-web/tree/3814903/e2e-real). The remaining 119 split 46, 37 and 36 respectively. The #90 controller-stale warning is open again because b77bf6f reports an intermittent failure. The sending suite had no verified passing receipt here. No other owner's walk was rewritten.

The unproved conditions include controller and scanner replies, real receive and recording data, earlier-release behavior, and answers from the configured help service. The loopback pair cannot supply all of them. An absent fixture or unrun test is insufficient to declare a physical device mandatory. In particular the GPS simulator covers the connected, no-fix state. No live help provider, radio or station was used.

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
