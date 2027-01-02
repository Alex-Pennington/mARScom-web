# Results of the station units walks

**No timing result.** Alex ruled that timing tests from a cloud computer are not admissible. These walks ran on one. They
show what the screen and the core say. Time limits in them are limits for waiting only. Durations are left out.

Ran on commit `021d12a`, on a fresh station, with the page built from it. Programs: the published release that the index
pins at `56583c1` (the assembled station matches its receipt).

| Run | Result |
| --- | --- |
| All `units-*` walks | **33 passed, 6 failed, none skipped** |

Each of the 6 is red because of a fault of the program. They stay red here.

| Red walk | What made it green in a throw-away or repair build |
| --- | --- |
| TUNER says that an order was done; TUNER stores the relays | the repair in draft 92 |
| TUNER refuses a memory and a full tune, and gives the reason | the same change also in the check before a tune (throw-away only) |
| RADIO does not show the last state of the radios | the repair in draft 94 |
| RADIO says that the trim is on | the controller reports its own trim (throw-away copy of `scan_driver.py`) |
| STEPS asks before the round-trip test | the route check taken out of that question (throw-away only) |

## Seen red with the function switched off

`node e2e-real/station-units-red.mjs COPY SERVED`. Each walk below was green on the whole page and red with this change.

| File | Walk | Switched off |
| --- | --- | --- |
| units-tuner | TUNER shows the unit | `api.tuner_antenna({ port }) -> api.tuner_status()` |
| units-tuner | TUNER opens the choice | `: setChoosing(true) -> : undefined` |
| units-tuner | TUNER says so when | `setLastError(c.ok ? '' : c.why) -> setLastError('')` |
| units-tuner | TUNER at the radio head | `{!fit.fitted && <p -> {false && <p` |
| units-radio | RADIO shows the scanner | `useCallback(() => api.scanner_status() -> useCallback(() => api.status()` |
| units-radio | RADIO holds the window | `api.scanner_hold( -> api.scanner_status(` |
| units-radio | RADIO records a named | `api.scanner_record( -> api.scanner_status(` |
| units-radio | RADIO offers a trim | `api.scanner_trim( -> api.scanner_status(` |
| units-radio | RADIO moves the picked | `api.audio_set( -> api.audio_status(` |
| units-radio | RADIO names the station | `{inc && ( -> {false && (` |
| units-radio | RADIO shows the decoder | `= 'engineering_readouts' -> = 'switched_off'` |
| units-radio | RADIO keeps the last | `{fit.fitted && shown?.scanner_stale === true && -> {false &&` |
| units-radio | RADIO at the radio head | `{store && <p -> {false && <p` |
| units-heard | HEARD lists | `remember('calls.station', s.address); -> (nothing)` |
| units-heard | CALLS opens the details | `setDetail(!detail) -> undefined` |
| units-heard | CALLS says INCOMING | `{inc && ( -> {false && (` |
| units-captures | CAPTURES lists | `{folders.length > 0 && ( -> {false && (` |
| units-captures | CAPTURES plays | `api.capture_audio({ id: c.audio, from_s: from, max_s: CHUNK_S }) -> api.captures_list(1)` |
| units-captures | CAPTURES says why | `{note && <p -> {false && <p` |
| units-rxlog | RX-LOG lists | `setStream(nextChoice(streams, stream)) -> undefined` |
| units-rxlog | RX-LOG opens a burst | `let from = roundS(begin) -> let from = roundS(0)` |
| units-rxlog | RX-LOG at the radio head | `{!avail.ok && <p -> {false && <p` |
| units-steps | STEPS shows each step | `act('steps', 'service', pickService) -> act('steps', 'service', () => undefined)` |
| units-steps | STEPS confirms the dummy load | `ask(stepSpec(r.step, service, after)); -> (nothing)` |
| units-steps | STEPS says why | `{!view.ok && <p -> {false && <p` |
| units-steps | STEPS at the radio head | `{view.ok && view.note && <p -> {false && <p` |
| units-training | TRAINING shows the station | `api.training({ on }) -> api.training_status()` |
| units-training | TRAINING says so when | `st.samples_old === true -> false` |
| units-main | MAIN opens the details | `setPopupId(r.id) -> undefined` |
| units-main | MAIN shows the call | `if (rs.word === 'Incoming') { -> if (rs.word === null) {` |
| units-main | MAIN offers the trim | `{trim && <p data-testid="main-trim" -> {false && <p data-testid="main-trim"` |
| units-main | HEALTH at the radio head | `{!scan.fitted && <tr -> {false && <tr` |
| units-radio | RADIO says that the sound cards | `{audio.reply && !audio.reply.ok && !notServed(audio.reply) && ( -> {false && (` |

## Run it again

Use a computer with no radio, as an ordinary user, where systemd runs. Assemble the release with `prepare-suite.sh` of the
index. Build the core, the stand programs (`tests/rt_stand.py build DIR`), `ale-scan` and `ale-engine` with
`-DGALE_REPLAY_ONLY=ON`, and `m110a_rx`, `m110d_rx` and `modem_tx_wav` with the two `reencode_*.py` files beside them. Then:

```sh
npm ci && npm run build
python3 -I e2e-real/station-units.py --station S --core C/appliance-core --stand-bin DIR/bin --scan-bin SCAN \
  --rx-bin RX/bin --web "$PWD/dist" --out NEW_FOLDER --earlier-core OLD/appliance-core OLD_TEST_SERVICES \
  -- npx playwright test -c playwright.real.config.ts units-
```

`OLD` is the core of the base `f1e2d40`. Only the walk for `training-old` needs it.
Without this station the walks skip themselves and say why. A skip is not a pass.
