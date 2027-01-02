## STATION with the controller disconnected

Use [Web #87's disconnected fixture](https://github.com/Alex-Pennington/mARScom-web/pull/87)
with Core 637017c, its unchanged fixture tables and the combined Web build.
Leave the socket absent. The core alone provides the page. Select only
the read-only case below from the test checkout once the page answers.

```sh
GALE_API=47220 GALE_PEER_API=47221 GALE_REAL_MODE=controller-write \
  GALE_CHROME="$GALE_CHROME" npm run test:real -- disconnected-panels.spec.ts
```

One passed in 9.9 seconds. STATION showed the configured readout with the
same station, unset PTT line and disabled engineering readouts as
`keying_settings`. A configured flag is no proof of a running service.
The controller socket stayed absent and its scratch output directory
stayed empty. EMCON was on with zero sent and queued at both checks.
No keying operation or controller probe was requested.

In a disposable Web copy, removing the whole panel from
`src/screens/Station.tsx` lines 180–192 and rebuilding made this test fail
at `disconnected-panels.spec.ts:19` with `station-keying` missing.
The original passed. In the original run `steps` and `ale_calls` returned
errors. BOOK showed the error. Neither `settings-ale` nor
`book-ale-control` was positively exercised.

This walk registers only in controller-write mode. Run it on its own disposable store.
