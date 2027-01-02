# Scanner replay and station walk evidence

On 2027-01-02 the count moved from 117 to **68 open**. The
[ledger](audit9.tsv) gives a case and lookup line for every credited ID.
This is a union of tested revisions. The full suite still needs two clean
runs on one revision.

| Evidence | Additional classifications |
| --- | ---: |
| Station owner, 15 passing cases | 40 proved |
| This draft, four independent replay cases | 8 proved |
| SDRplay event source | 1 needs hardware |

## Station owner

[Results at 07d129f](https://github.com/Alex-Pennington/mARScom-web/blob/07d129f/e2e-real/station-units-results.md)
report 33 passes, six failures and no skips on 021d12a. For each of the
40 IDs, the cited line in the tested spec names the ID, the case matches
one passing entry in the owner's negative-control table, and the spec is
unchanged at the report revision. This includes 36 of that owner's remaining
IDs and four additional row or detail IDs from this draft's list.
No controller run was repeated here. The six failures still stand on that
build. Coverage across drafts does not establish a working integrated release.

## Offline replay on the original integration page

Use the [verification page and fresh pair](audit9-proof.md#core-modes-and-commands)
with Core 637017c. Use [word-replay.spec.ts](word-replay.spec.ts) from fd31380.
For both modes copy the assembled Station test services from
`tests/fixtures/test-services/plans/services` instead of the two default services.
Replace the pair's receive-service argument with `--terminal-dir "$scratch/gale"`.
Keep the controller socket disabled. Launch one new pair per run. No station
services, radio devices or live inputs are needed.

Build the existing scanner tools from the same assembled Station source.

```sh
cmake -S "$STATION" -B "$BUILD" -DGALE_REPLAY_ONLY=ON -DCMAKE_BUILD_TYPE=Release
cmake --build "$BUILD" --target ale-scan ale-engine ale-link
```

Use the existing file-only test inputs and tools. Do not edit the scanner
output or insert rows into a database.

1. Use the offline `ale_call` helper from [station-units.py at 021d12a](https://github.com/Alex-Pennington/mARScom-web/blob/021d12a/e2e-real/station-units.py#L67).
   Use its fictitious other-station pair, a 3000 ms scan and AMD text
   `UNIT TEST`. The helper returns a local WAV. Use the rate, center,
   signal channel and T0 constants of Station `tests/local_replay_test.py`.
2. With `tests/make_iq.py`, place that WAV at offsets 10, 40 and 70 seconds
   at level −30 in a 100-second file. Use the local replay plan with just
   the signal channel, dwell 2. Run the same file replay command as the
   Station test, adding `--default-service afmars`. Save standard output
   as `$scratch/gale/afmars/words/words.jsonl`. The scanner decoded 63
   words. The core grouped them into three calls.
3. For recordings use the record plan in `tests/capture_continuity_test.py`
   with the same single window, dwell 110, recording label NET. Use one
   local `ale-engine` listener on loopback, one thread, output under
   `$scratch/gale/captures`. Connect the scanner to it for four file
   replays with one cycle each, starting at T0 plus 0, 300, 600 and 900
   seconds. Let the engine close all four recordings before opening the pair.
4. For the separate gap case use an empty directory and a 30-second replay
   file with one copy at 16 seconds, dwell 35 and no engine. Use service
   amars, one cycle, current Unix time for T0 and `--replay-live`. Pause
   only the disposable scanner process two seconds into replay for 12 seconds,
   then resume it. This exceeds the ten-second queue bound in
   `src/replay_live.h`. Save its standard output as
   `$scratch/gale/amars/words/words.jsonl`. Run within the hour. The core
   and display agreed on 21 gap-marked words in this run. The test compares
   the actual count, with no assumed performance or latency.

| Command with fresh stores | First | Second | Disposable page control |
| --- | --- | --- | --- |
| `GALE_REAL_MODE=audit-replay npm run test:real -- word-replay.spec.ts` | 3/3 | 3/3 | 3 failed after suppressing AMD and old labels and corrupting capture row identity |
| `GALE_REAL_MODE=audit-gap npm run test:real -- word-replay.spec.ts` | 1/1 | 1/1 | 1 failed without the gap counter |

No retries or skips. The first mode checks MAIN and CALLS order, old
reference rows in a blank read-only context and selection of the second
and fourth recordings. The second cross-checks the health count against
the word feed and follows the strip to DETAILS. Strict TypeScript passed.
The integration page ID checks passed 26/26. The direct draft remains
24/26 with the two inherited failures listed in the original report.

## Why the overload counter is different

`st-overloads` counts ADC overloads and timeline restarts, not skipped
replay samples. Web `src/frame/radio-state.ts` L177–180 separates the counters.
Core `station_view.cpp` L3283–3284 matches two log signatures. In the pinned
scanner only `src/sdrplay_source.cpp` L285–288 and L325–333 emit them, from
the SDRplay device callback and sample counter. Station CMake L48–63 excludes
that source in replay-only builds. A genuine RSP2 event or a recording of
its scanner log is required. No such hardware was accessed.
