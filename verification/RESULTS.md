# Phase 7 verification

Linux, Node 24.22.3, npm 11, Chromium 156, Playwright 1.65.1. The assembled Phase 6 appliance executable had SHA-256 c85319cfaa820798496556214142316d0bd69217ce16d3a534f3e4f850e71db7. Browser tests ran locally with synthetic stations and no radio.

| Check | Observed |
| --- | --- |
| Contracts | 7 contract tests passed. API, generated bindings, 47 guide files, layer checks, controller, scanner and SIS checks passed. |
| Archive | 117 Phase 1 profiles matched on archive recheck. The Phase 6 evidence matched all 418 outcomes in 17 profiles. |
| Production | TypeScript and offline scan passed. All six [SHA-256 values](assets.sha256) matched the independently built Phase 6 site. Vite warns about the 1.40 MB JavaScript chunk. |
| Screen audits | Generated IDs current. Four inherited white-on-magenta contrast exceptions remain at 3.70 to 1 against the 4.5 to 1 AA target. |
| Vitest | 1,646 of 1,648 passed with three workers. Both affected files passed serially, 36 of 36, including inbox navigation and tuner relays. |
| Stub and offline Chromium | 161 of 166 passed initially. All nine tuner and guide cases passed after correcting the simulator and manual paths, covering the five failures. |
| Operator | Terminal 316 passed and 14 skipped, message tools 47 passed and two skipped, sheet 13 passed. Run from the staged station with the Phase 6 codec tools. |
| Roundtrip | 68 passed and 18 skipped. Includes two-way delivery and receipts, status strip, emulated kiosk relay and failure capture. Controller, audio and external stand configurations were unavailable. |
| Fresh host | Setup, reconnect, fingerprint and queue check passed. The dummy transmitter produces no audio. |
| Classic host | 25 passed, nine failed and two skipped on the 36-case run. The read-only radio case passed on retry and the practice-store walk passed after updating its fixture and navigation. The additional controller-refusal case passed separately. Seven positive flows remain blocked. The two skips cover fresh setup (run separately) and the obsolete no-tuner API case. |

## Remaining integration failures

Seven historical cases require a positive confirmation without a controller. They cover CARD_SEND, first send, send again from inbox, release from outbox, resends, enabling BBS machine mode and enabling routing. The host refused each before confirmation. The separate controller-free test verified no compose_send frame, unchanged queue and unchanged peer inbox on refusal. Positive paths still need a controller stand. The historical suite retains its assertions and returns failure here.

## Timing evidence

[Browser steps](browser-times.csv) compare a single successful two-way Playwright walk per build. Each used a fresh host and the same test code. Both builds use line API sends and receipts. The measured times include browser waits and polling. These observations establish a starting point for repeated browser audits. They do not measure RF latency or justify a regression threshold.

See [the index](https://github.com/Alex-Pennington/mARScom/blob/main/history/phases/PHASE7.md) for the reproduction commands. Playwright reports and diagnostics stay under test-results locally.
