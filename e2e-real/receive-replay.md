# Raw receive and burst history on the disposable core

On 2027-01-02 [receive-replay.spec.ts](receive-replay.spec.ts) checked
eight additional elements on Core 637017c and the original integration
page. One recording was decoded twice to exercise a real repeated
evaluation of the same burst. The decoder and checker produced four
events. The core displayed one unverified raw copy of the 116 bytes.
A successful check of the recorded bytes does not identify their sender.

## Reproduction

1. Use the replay-only tools, service tables from the Core tests and the
   original page in [the audit setup](audit9-proof.md). Build the existing
   file-only test programs as in Station `tests/rt_stand.py` L1099–1112
   and `e2e-real/station-units-results.md` at Web 07d129f. The receiver
   needs `m110a_rx`, `reencode_check.py` and `modem_tx_wav` together.
2. Use the `burst` file helper in Web 021d12a `e2e-real/station-units.py`
   with its own TEXT and 600S mode. Follow the [recording
   procedure](replay-evidence.md) with that WAV as the only signal, starting
   two seconds into a 12-second file at level −30. Use one window,
   dwell 15, the NET record label, default service mars and one cycle
   starting at the current Unix time. Wait for the engine to close the file.
3. Set the event environment as in `station-units.py` L275–277 with a
   nonexistent store and a new scratch modem-rx fallback. Run
   `python3 -I "$STATION/tools/modem_verdict.py" "$WAV"` twice on the same
   closed recording. Retain both actual decode and check pairs unchanged.
4. For each browser run give the real file reader an empty captures
   directory, empty DB and empty executable search path. Use the test
   station identity from `e2e-real/core.ts`, the file mode in
   `first-start-receipt.md`, no controller socket and both fixture services.
   Omit the two service filters in that example. Put the event output under the scratch Gale directory as `modem-rx`.
   After the web listener starts, copy the scanner outputs to captures,
   publishing the verdict listing last. A first launch deliberately ignores
   listings that predate startup. EMCON stays on. The test checks that sent
   and queued counts stay zero.
5. With the same Chromium and local API settings as the pair, run
   `GALE_REAL_MODE=archive-fixture ./node_modules/.bin/playwright test -c playwright.real.config.ts receive-replay`.
   One worker, no retries, no skips. Strict TypeScript also passed.

## Verification

The initial setup restricted the services and failed the shared startup
helper on the call box. Both fresh runs below use the complete fixture set.
For the negative control a disposable copy rendered only the first two
burst lines and suppressed the unverified banner. It used the same core
and input files.

### Fresh runs

```text
✓  1 [chromium] › e2e-real/receive-replay.spec.ts:18:3 › RX LOG shows both decoder passes newest first and opens the burst in event order
✓  2 [chromium] › e2e-real/receive-replay.spec.ts:47:3 › INBOX and VIEW preserve the no-header warning on the raw scanner copy
2 passed
```

### Second run

```text
✓  1 [chromium] › e2e-real/receive-replay.spec.ts:18:3 › RX LOG shows both decoder passes newest first and opens the burst in event order
✓  2 [chromium] › e2e-real/receive-replay.spec.ts:47:3 › INBOX and VIEW preserve the no-header warning on the raw scanner copy
2 passed
```

### Broken page

```text
✘  1 [chromium] › e2e-real/receive-replay.spec.ts:18:3 › RX LOG shows both decoder passes newest first and opens the burst in event order
✘  2 [chromium] › e2e-real/receive-replay.spec.ts:47:3 › INBOX and VIEW preserve the no-header warning on the raw scanner copy
Locator: getByTestId('rxlog-burst-line-2').getByTestId('rxlog-burst-cell-event')
Expected: "decoded"
Locator: getByTestId('view-unverified')
Expected pattern: /[^]*? 116 bytes\./
2 failed
```
