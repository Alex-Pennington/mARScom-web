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

59 of the 305 belong to these eight screens. [station-units-count.mjs](station-units-count.mjs) counts them by name.
A walk asks for 57. 56 are seen in a green walk here. Results: [station-units-results.md](station-units-results.md).

| Screen | Element | Test, or the reason why none can reach it |
| --- | --- | --- |
| TUNER | screen-TUNER, tuner-body, tuner-channel, panel-tune | units-tuner |
| TUNER | tuner-not-fitted | units-tuner, at station B |
| RADIO | screen-RADIO, radio-state, radio-plan, radio-window, radio-channels, radio-hold, radio-radios, radio-audio, radio-incoming | units-radio |
| RADIO | radio-eng-decoder, radio-eng-visits | units-radio, with the engineering setting on |
| RADIO | radio-stale | units-radio, the scanner stops answering |
| RADIO | radio-audio-error | units-radio, the controller stops answering |
| RADIO | radio-radios-why | units-radio, the controller stops answering. Red here, green with the repair in draft 94 |
| RADIO | radio-no-scanner, radio-store | units-radio, at station B: no scanner, and its data disk is not there |
| RADIO | radio-not-served | NONE. Only for a core that does not know the scanner call. This core knows it |
| RADIO | radio-receivers | NONE. Only for a core that does not send the table of radios. This core always sends it |
| HEARD | heard-source | units-heard |
| CALLS | calls-detail, calls-detail-title, calls-filter, calls-incoming | units-heard |
| CAPTURES | screen-CAPTURES, captures-list, captures-folder, captures-folders, captures-playing | units-captures |
| CAPTURES | captures-no-source | units-captures, the core starts again while the controller does not answer |
| RX-LOG | screen-RX-LOG, rxlog-title, rxlog-filters, rxlog-stream, rxlog-result, rxlog-count, rxlog-list, rxlog-mark | units-rxlog |
| RX-LOG | rxlog-burst, rxlog-burst-title, rxlog-burst-detail, rxlog-burst-capture, rxlog-burst-play | units-rxlog |
| RX-LOG | rxlog-absent | units-rxlog, at station B |
| STEPS | screen-STEPS, steps, steps-next, roundtrip, rt-unit | units-steps |
| STEPS | steps-head, steps-note | units-steps, at station B |
| STEPS | steps-why | units-steps, the controller stops answering |
| TRAINING | training-state, training-real | units-training |
| TRAINING | training-old | units-training, at station B: a core of an earlier release filled its practice store |

Draft 84 leaves some receiver parts of MAIN and HEALTH open because its pair has no receiver. units-main asks for them too:
main-decode, main-decode-view, main-decode-close, main-received-heard, main-trim, inc-call, inc-detail, inc-scanning and
health-no-scanner. They are counted by themselves. Not reached: inc-noradio (only the start script of a real receiver
writes that state), health-radio (only for a core without the table of radios), health-gps (no time receiver here),
main-ale-up (needs a link, and that is a transmission).

## Actions of these screens that no walk takes

| Screen | Action | Why |
| --- | --- | --- |
| TUNER | recall | The key is pressed. The screen always answers that it does not know the channel's value, so nothing is recalled |
| TUNER | ask-again | Only for a core without the tuner calls |
| STEPS | make, for first on air and ALE ANSWER | The first keys the radio. The second lets the station answer calls by itself |
