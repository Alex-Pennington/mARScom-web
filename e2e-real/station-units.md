# Station units: screens that need a unit, a recording or a heard station

Work for [audit 9](https://github.com/Alex-Pennington/mARScom-audit/issues/9), on top of draft 84. The list of 305 elements
is the last comment of that issue, kept here as [station-units-305.txt](station-units-305.txt).

## What is real and what is simulated

[station-units.py](station-units.py) starts the two-station stand of the station repository (`tests/rt_stand.py`) and adds
the scanner, the decoder and the tuner service to station A. Every program is the real one. Simulated are only:

| Simulated | By |
| --- | --- |
| The receiver | `ale-scan --replay-live` with made I/Q (`tests/make_iq.py`) |
| The signals in it | `ale-link` makes the calls, `m110a_tx_file` makes the data burst |
| The tuner | `ldg_tuner.py serve --simulate` |
| The radios, their sound card and the air between the stations | the stand's own simulators |

A recording comes from the real scanner and decoder. The receive log lines and "every byte verified" come from the real
decoder and its check. Station A is a station with a scanner and a tuner. Station B is a radio head with neither.

## The elements of these screens

60 of the 305 belong to these eight screens. "Red" is the reason in the last part.

| Screen | Element | Test, or the reason why none can reach it |
| --- | --- | --- |
| TUNER | screen-TUNER, tuner-body, tuner-channel | units-tuner |
| TUNER | panel-tune | units-tuner |
| TUNER | tuner-not-fitted | units-tuner, at station B |
| RADIO | screen-RADIO, radio-state, radio-plan, radio-window, radio-channels, radio-hold, radio-radios, radio-audio, radio-incoming | units-radio |
| RADIO | radio-eng-decoder, radio-eng-visits | units-radio, with the engineering setting on |
| RADIO | radio-no-scanner | units-radio, at station B |
| RADIO | radio-stale | units-radio, the scanner stops answering |
| RADIO | radio-radios-why, radio-audio-error | units-radio, the controller stops answering |
| RADIO | radio-not-served | NONE: only for a core that does not know the scanner call. This core knows it |
| RADIO | radio-receivers | NONE: only for a core that does not send the table of radios. This core sends it |
| RADIO | radio-store | NONE yet: needs a station whose data store is not mounted. That is the separate missing-store start of draft 84 |
| HEARD | heard-source | units-heard |
| CALLS | calls-detail, calls-detail-title, calls-filter, calls-incoming | units-heard |
| CAPTURES | screen-CAPTURES, captures-list, captures-folder, captures-folders, captures-playing | units-captures |
| CAPTURES | captures-no-source | units-captures, if the core can lose the name of the radio |
| RX-LOG | screen-RX-LOG, rxlog-title, rxlog-filters, rxlog-stream, rxlog-result, rxlog-count, rxlog-list, rxlog-mark | units-rxlog |
| RX-LOG | rxlog-burst, rxlog-burst-title, rxlog-burst-detail, rxlog-burst-capture, rxlog-burst-play | units-rxlog |
| RX-LOG | rxlog-absent | units-rxlog, at station B |
| STEPS | screen-STEPS, steps, steps-next | units-steps |
| STEPS | steps-head, steps-note | units-steps, at station B |
| STEPS | steps-why | units-steps, the controller stops answering |
| STEPS | roundtrip, rt-unit | needs a computer whose system manager knows the round-trip service |
| TRAINING | training-state, training-real | units-training |
| TRAINING | training-old | needs a practice store that an earlier release filled |
