## MAIN status strip and F8 rail

Use Core 637017c and the same combined build on the
[disconnected #87 fixture](https://github.com/Alex-Pennington/mARScom-web/pull/87).
Keep both sockets absent. Use a fresh scratch directory each run and
select only this spec. Both checks stay on MAIN. F8 switches layers.

| Core launch | Test selection | Result |
| --- | --- | --- |
| Unchanged #87 launch | `GALE_API=47220 GALE_REAL_MODE=controller-write GALE_MISSING_TUNER=0 npm run test:real -- status-strip.spec.ts` | 1/1 passed in 6.0 s |
| As above, adding `--tuner-socket "$scratch/no-tuner.sock"` with no process at that path | `GALE_API=47220 GALE_REAL_MODE=controller-write GALE_MISSING_TUNER=1 npm run test:real -- status-strip.spec.ts` | 1/1 passed in 5.7 s |

Both displayed “Keying: not answering” for the core's own status.
With no tuner configured the read succeeded with `fitted=false` and
the entry was absent. The unavailable socket produced a failed
`tuner_status` with `code=no-tuner`. Web `src/frame/fit.ts:109–117`
keeps the rail item when a read fails. The enabled button showed **l**
and “Antenna tuner (TUNER)”. No tuner screen was opened. No controller,
tuner or simulator was started. EMCON was on and sent and queued were
zero at both ends of each walk.

Two separate rebuilt copies of `src/frame/parts.tsx` passed the offline
check. Removing the counter at lines 361–363 made the first run fail at
`status-strip.spec.ts:19`. Excluding TUNER unconditionally from the rail
at line 140 made the second run fail at line 28. Strict TypeScript passed.
The final registration is limited to the disconnected fixture.
