# Does T1 serve the appliance page?

**Update after integration.** [The new stage 5 copy and browser comparison](integration-recheck.md#guide) found both PDFs in the scratch appliance root. The server returned the right files with the correct content type. This browser has no inline PDF viewer. The comparison below records the earlier builds.

**Both clean builds served the same six files.** Six walks passed on each.
On both builds the two reference files are absent. Both keys open a reader
that appears empty. [Steps and image](#guide-difference-reproduced-offline).

This is the offline comparison for [audit #9](https://github.com/Alex-Pennington/mARScom-audit/issues/9).
It tests the page on a real loopback core. The physical kiosk and the
controller stand remain unverified.

## What was compared

On 2027-01-02 the source list was [mARScom 98b9e4a](https://github.com/Alex-Pennington/mARScom/tree/98b9e4af3b9232cc4c8df9ad9d37b78d3bdec612).
Web was `f12f132`, Apps `7ed132f`, Station `54a4280` and Harness `108ba2c`.
The assembled station tree was `cd513b3e6f46918a73dfbb8b70fbfa8cde721787`.
Paths below refer to that assembly unless identified as Web or Core.

| | Appliance | T1 |
| --- | --- | --- |
| Build | `scripts/install.sh` stages 5–6. In a clean Web archive run `npm ci --no-audit --no-fund --maxsockets=3 --fetch-retries=0`, then `npm run build`. Copy `dist` into an empty directory as for `~/.local/share/marscom-install/web`. | In a clean archive of the assembled `apps/gale-web`, run `npm ci --no-audit --no-fund` then `npm run build`. Use `dist` in place as in `tools/agent_walk.py` lines 2576–77, 5705. |
| Start | Web `kiosk/gale-kiosk-launch` opens `file:///opt/gale/kiosk/wait.html`. Its script polls the core and replaces the page on any HTTP answer. | `playwright.real.config.ts` and `e2e-real/core.ts` go directly to the core. Stand mode selects A on port 4101. |
| Display | Cage and Chromium in Wayland kiosk mode use the display, persistent profile and managed policy. The launcher sets no pixel size. | The real-core Playwright project uses a fresh 1280 × 720 viewport. Separate stand Chrome walks request a 1280 × 1024 **window** in `tools/agent_walk.py` lines 7113–15. |
| Core | The installed configuration selects `link = controller`, port 4101 and the copied root. Stored settings and service availability can change the screen. | T1 pair and controller phases both point at the built root. The latter uses a simulated stand with its own service data and controller, per `tests/rt_stand.py` lines 88–93, 709–16. |

The assembly has 440 files under `apps/gale-web`. Of those, 438 match Web
exactly. Only `e2e-roundtrip/{roundtrip.spec,station}.ts` differ. Another
71 paths in the Web archive are operator, integration, verification,
documentation, license or test files outside that subtree. Both installs
used the offline cache, Node 24.24.0 and npm 11.21.3. A separate kiosk
installer (`scripts/install_gale_kiosk.sh` lines 574–82) defaults to Node
22.23.5 when building from the assembly, as does the map with a pinned
runtime. No independent build with that runtime was available.

## File and browser checks

Both offline checks passed. From each output directory,
`find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum` produced
byte-identical lists. SHA-256 of either list was
`ab29c6f3e7812b39f85cce8c5d043e34811eed1c36ec09beaea80b85989ca85f`.
The package lock hash was
`2e93d3ae8cb7f407b5ec5671b49e6089bb4b570e425a5f2a1908f3b3679e5174`.
GET / matched the index. All six HTTP bodies matched disk in both runs.

```text
7e6b2818edbd8f6a01ae80641cc8f16a51080d08fb4e532be3a0b6f74adb07da  ./OFL.txt
ea576f38d05cc44cca48c45314984beb8cc1d2b886f58e1dce99f15dc344eb1d  ./assets/IBMPlexMono-Bold-DlFXw90w.woff2
ba204497f16b6d334cee9d1e963a831b73e3a56e1d6300a8489d18df7214b350  ./assets/IBMPlexMono-Regular-Du0PCiXT.woff2
179513c75f2c103d6bcc8a246cf25d34be9416be063758b9fad5879bcc50c14a  ./assets/index-CAZ0aeCd.css
833efd6cc2f54b657f7f06797619a3f3beea9cf98c557836bccd8368a7a03c30  ./assets/index-CE1-FYSn.js
41d847b2972a7e6c17b727f99faca6fc695d87a3c1f8a23df986b66e8706d668  ./index.html
```

For the startup check, Chromium 158.0.8127.0 loaded Web's local wait
page with an empty scratch state file for the appliance and opened the
stand root directly. Both reached `http://127.0.0.1:4101/` and opened
`ws://127.0.0.1:4101/ws` and `/ws?emcon`. At 1280 × 720 and 1280 × 1024
CSS pixels, scale 1, each document fit the viewport. The same text appeared
at both sizes in both builds. MAIN showed “Start”, “connected”, “TX ORDER ?”,
“F1 Guide”, “F8 Station setup” and “F12 Theme”. Both started in amber.
The core returned `screen-profile=new:en` before and after every run.
Web `src/main.tsx` reads this setting before paint with a timeout and
`src/App.tsx` refreshes it. A different saved language or a late settings
reply can change the words even with matching JavaScript.

## Repeating the walks

Use [Web #84 at 952b7c8](https://github.com/Alex-Pennington/mARScom-web/tree/952b7c8132ec1095a345336e36cbab8068bcdab2/e2e-real)
as the test checkout, separate from the pages. Use one disposable
`--loopback-pair` at a time, with the two fixture defaults from
`e2e-real/core.ts`, fresh home, database and Gale directories, a copy of
Core's `tests/fixtures/services`, `--services-unlocked --controller-socket none
--api-port 47110 --web-port 4101 --loopback-bps 0` and each absolute
`--web-root` in turn. The same real Core `637017c` executable served both
(SHA-256 `383f45e7a00ec46f4247c7be10acb93b2428e142629974744dcc2b4e572db55b`).
EMCON stayed on. Both ends reported zero sent and queued before and after.
With Playwright 1.65.1 and GALE_CHROME pointing to the local Chromium,
run each command against fresh stores.

```sh
export GALE_REAL_MODE=pair GALE_API=47110 GALE_PEER_API=47111
npm run test:real -- frame-panels detail-panels
npm run test:real -- guide-panels.spec.ts:28
```

| Existing walk | Appliance | T1 root |
| --- | --- | --- |
| MAIN counters, idle state and F8 layers | Pass | Pass |
| Rail, function row and action destinations, F10 returns | Pass | Pass |
| STATION identities, service states and SETTINGS | Pass | Pass |
| DETAILS and HEALTH against core replies | Pass | Pass |
| Theme, contextual Guide and empty Undo | Pass | Pass |
| GUIDE index, frame requests and return | Pass, both 404 | Pass, both 404 |

No skips or retries. These walks enter at / on the 1280 × 720 project.
The local wait page and taller viewport checks above were separate.

## GUIDE difference reproduced offline

Use the unmodified core, a fresh pair and the clean web root without
`references/`. Run `npm run test:real -- guide-missing.spec.ts` with the pair
settings in [the evidence](audit9-proof.md). The walk uses Chromium at
1280 × 1024, with downloads disabled.

1. From MAIN press F1, then **f** for NIFOG. The reader fills the page.
2. Press Escape. The same MAIN guide card returns.
3. Press **a** for AUXFOG. The same dark reader appears. Escape returns again.

Both choices are offered. Both references return HTTP 404 and `text/plain`.
The reader contains “404 Not Found” in black in the upper left on a
background of RGB (11, 9, 6). It is effectively blank. An HTTP or DOM
check alone misses the problem. The passing walk documents a defect.

![The reader shows almost black 404 text against the dark background](guide-missing.png)

This is the complete reader from the offline browser, without the surrounding
station frame. Both keys gave byte-identical PNGs on the appliance and T1
roots and on the integration page. SHA-256
`704787e7469f7741fa75c0cd4bafd8c0b39d3c6a98220efa6cc304f83fdfae7d`.
The walk failed when a discarded build pointed **f** at a different file.

**Proposal for review only.** Check availability before opening the frame.
On a missing file keep the current guide card and show a high-contrast
explanation using the existing error presentation. Review any wording
separately before changing the page. No screen change is included.

For the separate map-only case, Apps 7ed132f `appliance/src/web_server.cpp` L125–140 serves installed PDFs as `application/octet-stream` because the type table lacks PDF.

## Still to observe on a real kiosk

For an authorized operator during normal use, without changing settings
or recording station identifiers.

1. On normal startup, observe whether the wait page clears to MAIN. Record the installed build, screen profile, Chromium version and effective display size if available. Compare the six labels above after “connected” settles.
2. From MAIN press F8, check the station heading and last visible action, press F8 again, then F3 and F10. Check that the inbox opens and MAIN regains focus, with the whole function row visible.
3. From MAIN press F1, **f**, Escape, **a**, Escape. For each document distinguish a readable first page, 404, blank reader or policy notice. Verify that Escape returns to the same card.
