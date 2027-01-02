## GPS without a fix

Web 667733f, appliance-core 637017c0 and Station 9512012. The tests use the disconnected GPS simulator in Station's `tests/test_gps_pps_host.py` and the production host reader. They exercise the real pair's parsed health reports. No physical port or clock setting is involved.

1. Start each walk group in its own fresh loopback pair directory with an empty `gps/` under the scratch `--gale-dir`. Use the core's two fixture service tables, no controller and the built Web files.
2. Start `tests/sim_gps_pps_device.py`'s `SimDevice(host_offset_ms=5.0, ppm=2000.0, gps=False).start()` from the Station checkout. Verify that its path matches the simulator's own open slave PTY. Give only that path to `tools/gps_pps.py --port "$PTY" --out-dir "$GALE_DIR/gps" --duration 100 --quiet`. Keep both processes active throughout the walk. Wait for the reader's status to show the connected simulator and no fix.
3. Run `GALE_REAL_MODE=pair GALE_GPS_FIXTURE=1 npm run test:real -- gps-fixture.spec.ts` with the pair's usual API and browser environment. Stop the pair and reader, close the simulator and discard the scratch directory on exit.
4. In a separate Web build, suppress the GPS strip item in `frame/radio-state.ts` and the two GPS rows in `screens/parity/Details.tsx` and `screens/radio/Health.tsx`. Repeat with a fresh simulator and pair. Finally run the unchanged build on a third fresh pair.

The first and last runs passed all three cases. The control failed at precisely lines 24, 32 and 44. No tests skipped. Both the line API and page reported a fresh connected GPS without a fix. The test verifies no-fix presentation only.
