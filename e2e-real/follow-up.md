# Audit 9 follow-up on 2027-01-02

**117 of 485 open at this checkpoint.** See the [later count](audit9-proof.md). Two additional rows now have evidence. The complete
suite has yet to pass twice. The prior full-run failures remain in
[the first report](audit9-proof.md).

## Reproduce the returned walks

Use a fresh disposable pair with the original Core 637017c, browser and
service fixtures in [the pair setup](audit9-proof.md#core-modes-and-commands).
One worker, no retries. Keep the launch and stop steps separate for each
command. Use this draft's tests against the built page. For the older
integration inventory, copy the BOOK test block only from 0e2b6ed into
952b7c8's record-work file, retaining the later checks on other screens.

* **BOOK** — `npm run test:real -- local.spec.ts:6 record-work.spec.ts:27`.
  The first case leaves an entry sorted before DESK. The old row-zero check
  failed at L60. The new walk selects the exact record ID and checks both the
  displayed name and revised note against the record checked via the core.
  The sequence passed 2/2 on both the combined inventory and this draft.
  With the whole record-work file the combined run passed 5/5. No page edit.
* **GUIDE** — [Steps, image and proposal](page-comparison.md#guide-difference-reproduced-offline).
  The two clean page roots gave the same nearly invisible reader error.
* **VIEW** — `GALE_UNDO_TRIALS=30 npm run test:real -- view-immediate.spec.ts`.
  This opt-in measurement repeats the steps from 952b7c8 message-work.spec.ts
  L96. Each case opens a new browser context. Cases share the pair and
  reset the practice record through the core. The line API observes the
  stored result before each Undo. The observer records event order without
  logging message content. It does not change replies or delay them.

| Page | Failures / walks | What stayed in the store |
| --- | ---: | --- |
| Original integration from the first report | 2/30 | Trial 2 correction, trial 5 discard |
| Same build with only View.tsx from e46612d | 0/30 | Neither |
| Standalone [draft #96](https://github.com/Alex-Pennington/mARScom-web/pull/96) at e46612d | 0/30 | Neither |

The correction failure ended that case early. Before the change there was
one correction failure in 30 attempts, zero processed failures in 29 and
one discard failure in 29. Trial 2 sent the correction, read the new copy
back through the line API, pressed Undo, observed the correction reply and
then sent a tag change. There was no request to restore the copy. Trial 5
read back the discard before Undo and saw no restoring mark. This is a
functional result, with no inference about station latency.

To repeat the matched build, replace only `src/screens/msg/View.tsx`
with the version in e46612d and rebuild with `npm run build`. The JS SHA-256
was `c72709da865237ec17fd6e300f162138bf08513e406f8a05c9feac1d61d8ed61`.
The shorter regression in #96 failed on 244a32c before the repair and
passed eight immediate Save/Undo cycles with it.
On the matched build the combined five-case run passed 5/5. It included
the two BOOK sequence cases, the original VIEW walk, the new Undo regression
and the clean-root GUIDE check.

## Evidence for the two additional rows

**inc-noradio** — The installed launcher's no-library path produces a
reason the core reads from the scratch home. In a fresh, empty pair home,
before launching the pair, use the following with Station 54a4280.
This extracts only the file writer and missing-library branch. It omits
ownership changes, service notification, indefinite waiting and all scanner
startup. The empty bin directory makes the library check fail before any
service lookup. No receiver or controller is involved.

```sh
(
  set -u
  L="$scratch/gale"
  G="$scratch/empty"
  LOG="$L/ale-scan.log"
  mkdir "$G" || exit 1
  launch="$STATION/image/mkosi.extra/opt/greybeard-ale/libexec/ale-scan-launch"
  source <(sed -n '46,52p;56,57p;59,60p;62,64p;67p;87,90p' "$launch")
  test -s "$L/radio.json"
)
```

Use Bash with absolute paths. Start the same pair with that Gale directory.
Run `GALE_REAL_MODE=no-radio npm run test:real -- no-radio.spec.ts`.
Two fresh pairs passed. The scanner reported no scanner. Station health
reported no radio and MAIN displayed the matching reason. Renaming the
warning ID on a throwaway build failed at the visible-row check, L14.

**radio-radios-why** — The [owner's draft #94](https://github.com/Alex-Pennington/mARScom-web/pull/94)
reports two failing walks before the change and two passing with it.
At fe79632, units-radio.spec.ts L169–178 asserts the warning is absent,
appears while the controller stops answering, and clears after recovery.
This credits the owner's result only on that draft. It supplies no evidence
for the separate missing-disk case at L180 or for bench timing.
