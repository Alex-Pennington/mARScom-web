## First start on one disposable real core

The standalone check runs only in `fresh` mode, against an empty store
with no configured station. Use the combined Web build and Core 637017c
with the same local test tables and fresh startup mode as T1. Use a new
private, empty scratch directory every time. Do not reuse a configured
station or a pair. With `CORE`, `DIST`, `SERVICES`, `GALE_CHROME` and
`scratch` set to absolute paths for the local test inputs, start the core
in the scratch directory.

```sh
mkdir -m 700 home db gale captures empty-bin
cp -R "$SERVICES" services
HOME="$scratch/home" PATH="$scratch/empty-bin" "$CORE" \
  --db-dir "$scratch/db" --gale-dir "$scratch/gale" \
  --services-dir "$scratch/services" --services-unlocked \
  --services mars --rx-service mars --tx-mode 600S --captures "$scratch/captures" \
  --controller-socket none --api-port 47110 --web-port 4101 --web-root "$DIST"
```

The isolated process requires the T1 mode argument and captures directory
to restart after SETUP. Its executable search path is empty. No controller,
transmitter program or hardware is used. Once the SETUP page answers, run
just this spec from the test checkout and stop the disposable process.

```sh
GALE_REAL_MODE=fresh GALE_API=47110 GALE_CHROME="$GALE_CHROME" \
  npm run test:real -- first-start-panels.spec.ts
```

The test saves one synthetic call, waits for the real core to restart,
checks the confirmation and next step against the reply and stops on
STATION. EMCON remains on with zero sent and queued. SETUP offered only
`call`. The station call row had class `operator` and the first-start
branch hid the keying panel. Keep `setup-f-net_word`, `station-call-locked`
and `station-keying` outside the positive count.

| Selection | Result |
| --- | --- |
| Fresh, original build | 1/1 passed, repeated on an independent empty store |
| Pair mode has no first-start fixture. The registration is limited to fresh mode. | Separate command above |
| Fresh, remove the entire `station-fresh` paragraph in a disposable copy of `src/screens/Station.tsx` and rebuild | Failed at line 35, station confirmation missing |
| Fresh, restore that paragraph, remove only `station-next` and rebuild | Failed at line 38, next step missing |

Both negative builds passed the offline file check. The original build
was unchanged. The strict TypeScript check for this spec passed. This
is separate evidence from the regular T1 fresh walk. Its script explicitly
names `setup.spec.ts` for fresh mode and treats new skips during the pair
phase as failures.
