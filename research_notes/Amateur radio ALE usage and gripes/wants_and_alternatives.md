# What amateur radio operators want from HF ALE and from the tools that compete with it (as of 2026)

Reading notes for the report writer:

- Quotes below were retrieved through a page-summarising fetch tool. It returns short excerpts, sometimes truncated, and I could not open the pages myself to check wording character by character. Treat each quote as "as relayed by the fetch tool" and re-check any that will be published prominently.
- Coverage is uneven. Reddit, QRZ, eHam, groups.io (HFLINK, js8call, VarAC), AR15.com, the RadioReference KiwiSDR thread and the KiwiSDR forum could not be read (403/402 errors, empty pages, or not returned by search). The evidence base is therefore blogs, project pages, HFLINK's own pages, one vendor forum and one club mailing list. The forum "gripes and wants" layer the brief asked for is thin, and I say so in each Gaps section.
- Items marked (search summary) come from a search-engine summary of a page I could not open, and are paraphrase, not quotation.

## Desired uses expressed by hams for ALE or an ALE-like system

### Takeaway
The uses with direct evidence are selective calling of a station or group, short texting, voice link-up, emergency/relief standby, and "grid-down group comms" with no schedules or infrastructure. Family comms, HF-to-SMS/email gateways, served-agency interop (SHARES, FEMA, CAP, COMEX) and position reporting as a user want are either only asserted by HFLINK itself or not found at all.

### Cited Findings
- HFLINK states the core value proposition as: "ALE Automatic Link Establishment is a direct radio-to-radio calling system, that requires no infrastructure, no internet, no schedules." (page undated; channel list on it is dated 15 December 2006, copyright 2007) — [HFLINK ALE page](http://hflink.com/ale_automatic_link_establishment_selcall_hflink.html)
- HFLINK lists the content types a link is for: "ALE is a versatile system for connecting operators for voice, data, text, instant messaging, CW, or image QSOs." — [HFLINK ALE page](http://hflink.com/ale_automatic_link_establishment_selcall_hflink.html)
- Calling model described by HFLINK: "With the capability to call up a specific station, a group of stations, a net... or just CQ". Net addresses: "HFL = CQ, ALL AMATEUR RADIO ALE STATIONS" and "HAM = EMERGENCY/RELIEF NET ONLY, AMATEUR:NGO/GOV." — [HFLINK ALE page](http://hflink.com/ale_automatic_link_establishment_selcall_hflink.html)
- HFLINK defines report types that imply position and status reporting uses: "GPR = GEO POSITION REPORTS" and "RPT = STATION STATUS REPORTS"; texting standard: "Short text messaging standard = AMD". — [HFLINK ALE page](http://hflink.com/ale_automatic_link_establishment_selcall_hflink.html)
- HFLINK home page lists the uses as "Link up with fellow operators for texting.", "Link up for SSB voice QSOs." and "HF Emergency/ Disaster Relief communications (EMCOMM)."; it describes ALE as "a digital selective calling method." — [hflink.com](https://hflink.com/)
- HFLINK's interoperability exercises pair ALE with Selcall: "The focus of operation during this exercise is ALE (Automatic Link Establishment) and SELCALL (HF Selective Calling)." (HFIE 2018, started 12 October 2018) — [hflink.com](https://hflink.com/)
- 60 m: HFLINK says "Ham operators participate using ALE, especially on the USA 5 MHz ALE simplex frequency 5371.5 kHz USB." and lists X60INT at 5371.5 kHz USB in its Armed Forces Day table (13 May 2017 test). A 2026 headline on the same page reads "USA Adds Low Power ITU 60m VFO Band with 100Watt 5 MHz Channels". — [hflink.com](https://hflink.com/). The older HFLINK page conflicts: "USA does not yet allow it on 5MHz." (2006–2007 era) — [HFLINK ALE page](http://hflink.com/ale_automatic_link_establishment_selcall_hflink.html)
- Growing interest in plain selective calling in 2018, per the HFLINK coordinator Bonnie Crystal KQ6XA: "We are seeing a lot of recent interest in selective calling." (October 2018, relayed in a 14 November 2018 blog post) — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- HFLINK self-reported scale after HFIE-2018: about 5000 registered ALE and Selcall callsigns globally and a roughly 350 percent increase (search summary; self-reported advocacy figure) — [HFLINK HFIE 2018 article share](https://groups.io/g/hflink/topic/hfie_2018_article_share_with/27753226)
- Brian Lloyd WB6RQN on why linking matters more than owning a station: "just having an HF station on-the-air, or even in a go-box, doesn't make you part of an effective communications solution." (HFIE-2018) — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- Participant Max Haselbach HB9ZEI on the social experience of HFIE-2018: "I met a lot of very helpful operators." — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- Off-grid blogger Julian OH8STN wanted ALE for "robust grid-down, group comms" (18 August 2017) — [OH8STN: Getting started with HF ALE](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Placer County ARES frames ALE as "Essential for disaster relief and off-grid communication where reliable links are needed immediately." (page footer © 2026) — [Placer County ARES ALE page](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Placer County ARES on agency relevance (search summary): ALE "is not ubiquitous in Amateur Radio" but is seeing increased use among agencies ARES serves. The page itself names no agency; it refers to equipment "in common use among the Federal and State agencies who ARES serve." — [Placer County ARES ALE page](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Long unattended scanning is a real usage pattern: WayneHarris, December 2025: "does a Flex Radio support ION2G ALE? I scan on my IC-7300 for hours on end. Days really." — [FlexRadio community thread "MARS"](https://community.flexradio.com/discussion/8032899/mars)
- A persistent-presence want from the preparedness side (not ALE-specific): an extended emergency would create "a real need to have a nearly full time radio presence." (18 August 2024; solar-powered Raspberry Pi station checked by VNC) — [Alpha India 05 Substack](https://alphaindia05.substack.com/p/off-grid-persistent-presence-radio)
- ARRL has in the past publicly requested ALE-capable amateurs for relief work (headline "ALE operators needed to support disaster relief flights in the Caribbean"; page not opened, date not confirmed) — [ARRL news](https://www.arrl.org/news/ale-operators-needed-to-support-disaster-relief-flights-in-the-caribbean)

### Inferences
- The uses hams actually articulate cluster around three ideas: "call a specific person or group without a schedule", "leave the radio listening unattended for long periods", and "be ready for grid-down". Best-band selection is presented by advocates as the mechanism, not as the thing users ask for by name.
- The 2018 uptick in Selcall interest and the HamRing app suggest the "my radio rings when a friend calls" use is wanted in a simpler form than full ALE.
- The WayneHarris quote and the Substack post both point to an "always-on monitor that I check occasionally" operating style, which implies a heard/missed-call history is more important than a live operating position.

### Gaps
- No user quote found asking for family comms, HF-to-SMS/email gateways from ALE, or mobile ALE. HFLINK's HF-to-SMS/"HFN pilot station" service was not described on the pages retrieved.
- No source retrieved on ham participation in SHARES, FEMA, CAP, Red Cross or MARS COMEX exercises, or on 60 m interoperability channel use beyond HFLINK's own statement.
- The two HFLINK pages conflict on US 5 MHz data/ALE legality because they are roughly 20 years apart; the current FCC position should be confirmed from a primary source.
- Reddit, QRZ, eHam and the HFLINK groups.io archive could not be read (groups.io returned HTTP 402), so the volume and tone of rank-and-file demand is unmeasured.

## What hams praise in competing and adjacent tools, and which are compared with ALE

### Takeaway
JS8Call and VarAC are praised for presence (heartbeats/beacons), store-and-forward messaging, relay through third stations, group addressing, alerting and live link metrics; one prominent off-grid author explicitly likens JS8Call's network features to "a single band ALE". I found no source calling any tool "what ALE should have been".

### Cited Findings
- JS8Call compared with ALE by OH8STN: its network features are "in some way similar to a single band ALE." (17 March 2019) — [OH8STN: Unorthodox Emergency communications with JS8Call](https://oh8stn.org/?p=6150)
- JS8Call presence: "JS8Call stations can send out beacons at set intervals, announcing themselves to the network." — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call relay: "two stations who can't hear one another, use a third station both can hear, to send messages to one another."; "Your network just became bigger!" — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call store-and-forward: "In the case a station is not on the network now, we can leave a message with a station on the network." — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call groups: "Directed group messaging – In this mode, our messaging is directed to a group of stations specified." — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call summary praise: "Robust text messaging in near real-time or delayed" and "Not reliant on infrastructure."; it "runs quite comfortably on a Raspberry Pi." and "does have a documented API, allowing all sorts of additional functionalities to be added." — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call drawback named by the same author: "It lacks a offline mapping functionality to plot stations locally on a map." — [OH8STN](https://oh8stn.org/?p=6150)
- Winlink criticised for the real-time job: "an excellent tool for moving data," but it "fails as a real-time tactical information tool." — [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call project positioning (2026 site, version 4.0.1 listed as not yet released): "Heartbeat and grid monitoring to discover active stations."; "Groups messaging, ideal for preparedness and regional nets."; "Directed and relayed messages, including store-and-forward."; "JS8Call is used daily by operators involved in EMCOMM, preparedness networks."; "Designed for preparedness, field operations, and real-world reliability."; also APRS-IS gateway integration and decoding down to –24 dB SNR. — [js8call.com](https://js8call.com/)
- JS8Call user sentiment, RileyC, 26 August 2022: "I like js8call, it does keyboard to keyboard chat with a Ft8 type transmission." and on activity: "40m is about the only place you'll find people." — [Valley Hams thread](https://groups.google.com/g/valleyhams/c/1I8DN_WpiSc)
- JS8Call weakness: dependence on clock sync. After days off-grid the author saw "increasingly significant time drift which required correction." and warns "the efficacy that JS8CALL enjoys will be depreciated accordingly" if operators lack synced time. (18 August 2024) — [Alpha India 05 Substack](https://alphaindia05.substack.com/p/off-grid-persistent-presence-radio)
- JS8Call heartbeat congestion is a managed concern: an IARU Region 1 activity guideline asks for heartbeats only every 30 minutes (search summary) — [IARU R1 JS8Call activity period](https://www.iaru-r1.org/about-us/committees-and-working-groups/emcomm/exercises-tests-and-meetings/hf-js8call-activity-period/)
- VarAC beacons: "Beacons, let other stations know you are on frequency and reachable." (page dated 05.08.2026, "Last updated: August 2026") — [hamradio.my VarAC article](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC ping: "Ping, check link validity before committing to a QSO." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC broadcast: "Send a message to an individual or a group in one transmission, propagate through digipeater chains for wider reach." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC alert tags: "Agreed-upon keywords trigger visual and sound alerts across the entire EmComm chain with a single transmission." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC VMail: "VarAC's VMail system is a hybrid of live chat and store-and-forward mail."; relay stations send "relay notifications that alert you when a VMail is waiting at another station." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC link metrics: "Realtime metrics, SNR, retries, throughput, so you can watch link quality as it happens." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC chat feel: an "Is typing" indicator "just like a phone messenger." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC emcomm framing: "VarAC has a dedicated EmComm mode that reconfigures the application for emergency communications."; "Path finder. If you cannot reach a station directly, VarAC helps locate intermediaries who can relay your message."; weekly net check-ins include "GPS positions that populate a live map." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC versus JS8Call in the same article: "JS8Call is the closest peer, a keyboard-to-keyboard chat mode built on the JS8 waveform."; JS8Call "runs natively on Linux, which VarAC does not." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- Winlink criticised as centralised: "Single backbone on Amazon AWS, single point of failure," — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- VarAC versus VARA Chat, David Tanks, 26 August 2022: "VARA Chat looks like a basic program, while VarAC has some bells and whistles." — [Valley Hams thread](https://groups.google.com/g/valleyhams/c/1I8DN_WpiSc)
- Low local activity kills adoption, Darrell Little, 26 August 2022: "We tested out VARA Chat once but there are limited users locally." — [Valley Hams thread](https://groups.google.com/g/valleyhams/c/1I8DN_WpiSc)
- VarAC beacons also carry a VMail-waiting alert when a beacon is heard (search summary of a Hawaii club slide deck) — [VarAC presentation](https://docs.google.com/presentation/d/1jcLcQPMg8_UbpPcZKJHEVQsGKXQ1eWTx/htmlpresent)
- Selcall: the HamRing Selcall app developer Devin Butterfield K6DRS pitches it as "HamRing is focused on an intuitive user interface and easy set-up." (2018) — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- Selcall and manufacturers: the same post says "amateur radio equipment manufacturers have traditionally been slow to advance their technology" in selective calling (article author's statement, not a user's) — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)

### Inferences
- The praised feature set is consistent across JS8Call and VarAC: who is reachable right now, how well, leave a message if they are not, relay if I cannot hear them, and alert me when something is for me. A ham ALE screen will be measured against that list rather than against other ALE controllers.
- 2G ALE already has rough equivalents for several of these (sounding as a beacon, LQA as the SNR heard list, AMD as short text, net/all/any calls as group addressing), but none of the sources present them to hams in those terms. Naming and presentation is likely a larger gap than protocol capability.
- JS8Call's single-band limitation ("single band ALE") and its clock-sync dependence are the two weaknesses where ALE has a natural answer: multi-band channel selection, and no need for a shared time reference in 2G.
- Store-and-forward and relay are things ALE does not natively offer the way JS8Call and VarAC do; users coming from those tools will notice the absence.

### Gaps
- No retrieved source describes any tool as "what ALE should have been". The only explicit ALE comparison found is OH8STN's "single band ALE" remark.
- Nothing retrieved on user praise for Winlink/VARA/Pat channel selection with propagation prediction, PSKReporter maps, WSPR, HF APRS, Codan/Barrett CCIR 493 Selcall in ham use, or D-STAR/DMR-style calling as a model.
- JS8Call @ALLCALL, inbox and heard-list praise in users' own words was not captured; the JS8Call groups.io list was not read.
- The gadgeteer.co.za VarAC-versus-JS8Call review returned "Page Not Found"; its claims appear only via search summary and were not used as quotes.
- An AR15.com thread reportedly argues ALE "works" but not well given how hams actually operate, and raises similar automatic-operation concerns about JS8Call; the page returned HTTP 403 so wording and date are unverified — [AR15.com HF SELCAL & ALE](https://www.ar15.com/forums/Outdoors/HF-SELCAL-and-ALE-/22-696702/)

## What hams say they would need in order to try ALE

### Takeaway
The documented barriers are Windows-only software, download and membership gating, confusing documentation, rig quirks while scanning (relay clicking, tuner speed), and the need for a broadband antenna. Requests for a phone interface, live map, spotter, logging integration or award incentives were not found in any source.

### Cited Findings
- Platform barrier, OH8STN, 18 August 2017: "the Windows only software PCALE, was an obvious obstacle & deal-breaker for some time." — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Distribution and gating barrier: download links "unfortunately point to groups.yahoo.com."; "A yahoo account is needed to access the group, and you'll need to be approved to the group." — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Onboarding barrier: "Getting started with ale can be a frustrating affair."; "There's almost too much information on the net, much of it redundant." — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Fit-for-purpose doubt from the same author: "ALE for ham radio, is like a battleship for rabbit hunting." — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Reporting tool also Windows-only: ALE^Stat is described as a Windows-only tool for reporting heard ALE activity (paraphrase) — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- The openALE author states the gating complaint outright: "Most existing ALE software is either commercial, licensed, or gated behind organizational membership." — [openALE on GitHub](https://github.com/dl3hc/openALE)
- Existing-rig expectation is met by current practice: "Many amateur operators run computer software like ION2G connected to popular modern transceivers." — [Placer County ARES](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- ION2G rig profile quality: "users have reported mixed results or limitations with some generic profiles." — [Placer County ARES](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Relay noise while scanning on an IC-705: "you will hear audible physical relay clicks" — [Placer County ARES](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Same class of complaint on FlexRadio, with a workaround: Rick N0VT says setting RF gain to "0" on every frequency "eliminates the relay chatter during scanning."; a separate thread attributes the clicking to preamp gain changes across band segments (search summary) — [FlexRadio "MARS" thread](https://community.flexradio.com/discussion/8032899/mars); [FlexRadio ION2G relay clicking thread](https://community.flexradio.com/discussion/8030394/ion2g-ale-and-relay-clicking-in-6000-series-radios)
- Conflicting rig-support information confuses users: Rick N0VT, December 2025: "Your Flex will NOT work with ALE. It definitely does not like scanning across various bands the way your ICOM will."; contradicted in the same thread by Flexed, December 2025: "ION2G does work with FlexRadio." and by Rick N0VT's own July post that his 6600 works with ION2G — [FlexRadio "MARS" thread](https://community.flexradio.com/discussion/8032899/mars)
- Antenna barrier: "A multi-band antenna presents inter-dependencies in the tuning of each band."; "some auto-tuners do not specify the maximum time to tune."; the recommended broadband folded dipoles "have an un-fair bad reputation in Amateur Radio." — [Placer County ARES](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Cost and platform sensitivity in adjacent tools: VARA is "Proprietary, Windows only, requires $75 license for full functionality." (later updated to $69; page last updated 2026-11-07) — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- VarAC on Linux, Raspberry Pi and macOS relies on "community-supported Wine installations," — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)

### Inferences
- "Runs on what I already have, without joining anything" is the entry ticket: existing rig over CAT, no extra hardware, no membership approval, and not Windows-only. Every barrier quote maps to one of these.
- A first-run experience that hides channel files, net addresses and sounding policy behind sensible defaults would address the "frustrating affair" and "too much information" complaints directly.
- Scanning side-effects (relay clicks, preamp switching, tuner time) are the hardware gripe most likely to surface in a ham ALE screen's support queue; a scan-rate or band-grouping control and per-rig guidance would be expected.
- Because the rig-support discussion is contradictory even among owners, a published, tested rig compatibility list would carry real weight.

### Gaps
- No user statement found asking for a web or phone interface, phone alerts, a live map of ALE stations, an activity spotter, ADIF/QRZ/LoTW logging, or contest/award incentives in connection with ALE. These remain designer hypotheses, not documented wants.
- No ALE-specific reports for the FT-991A or Xiegu G90 were found; the IC-7300, IC-705 and FlexRadio 6000/8000 series are the only rigs evidenced.
- No source found for the complaint that ALE sounding causes QRM or draws hostility on the ham bands; a targeted search returned nothing relevant.

## Recent open-source and SDR projects for modern ham ALE and HF linking (2020–2026)

### Takeaway
One open 2G ALE controller aimed at hams exists (openALE: C++, hamlib, built-in web GUI with a mobile view), but it is early-stage with almost no visible community. The momentum in open HF data is in VARA alternatives and messaging (FreeDATA, Mercury, Aether HF, Modem73), not in ALE.

### Cited Findings
- openALE implements MIL-STD-188-141B 2G ALE (8-FSK modem, Golay FEC, link state machine), with LQA including "auto-sounding, auto-relink", an optional propagation-aware ranking factor, hamlib CAT/PTT, a WebSocket bridge, a browser UI served by the binary itself (desktop and `--mobile` views, `--remote` for LAN access, default port 8765), a passive receive-only `ale_monitor`, and HFLINK GPR position reports. MIT licence. — [openALE on GitHub](https://github.com/dl3hc/openALE)
- openALE status: self-described "Early development status"; implemented are scanning, sounding, individual calling, linking, LQA and AMD messaging; not implemented are AQC-ALE, group and broadcast calls, DTM/DBM messages and the FS-1052 ARQ modem. 137 commits, 7 stars, 2 forks at time of reading (a search summary showed zero stars earlier). — [openALE on GitHub](https://github.com/dl3hc/openALE)
- gr-ale is a GNU Radio 2G ALE decoder derived from LinuxALE; it notes "incomplete support of ALE protocol features, currently only sounding and call establishment are decoded" (search summary) — [gr-ale on GitHub](https://github.com/gat3way/gr-ale)
- LinuxALE on SourceForge is a sound-card MIL-STD-188-141A decoder whose maintainers were reported unresponsive (search summary) — [LinuxALE wiki](https://sourceforge.net/p/linuxale/wiki/Home)
- KiwiSDR includes ALE among built-in decoders ("ALE CW DRM FAX FSK FT8 HFDL IBP NAVTEX/DSC SSTV TDoA WSPR", search summary); a RadioReference post reports the developer asked users which features they wanted in the 2G ALE extension (search summary; thread unreadable) — [KiwiSDR on GitHub](https://github.com/jks-prv/KiwiSDR); [RadioReference: ALE decoding via Kiwi SDRs](https://forums.radioreference.com/threads/ale-decoding-via-kiwi-sdrs.427219)
- FreeDATA is a GPL-3.0 multi-platform application for files and messages over codec2 HF modems with a server-client architecture and REST API (search summary) — [FreeDATA on GitHub](https://github.com/DJ2LS/FreeDATA)
- FreeDATA on real HF channels, March 2024: a 7 hour, 1.44 Mbyte file transfer over an 800 km path was reported (search summary) — [FreeDV update, March 2024](https://freedv.org/?m=202403)
- Mercury: "Mercury has been officially released" (note dated 2026-05-07); described as an "Open source project (not specifically for use in Amateur Radio)" — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- Aether HF: "An open-source HF data modem for amateur radio, built to do the job VARA HF does." with "a headless core that runs on a Raspberry Pi gateway as happily as on a Windows desktop." — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- Modem73: "MODEM73 is an open source software modem that works with any HF, VHF, or UHF radio capable of 2400 Hz of bandwidth." — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- The same guide notes "xara" as an independent implementation of VARA for Linux, and that ARDOP development was "largely abandoned as VARA HF was developed." — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- The Zero Retries HF data guide (last updated 2026-11-07) does not cover ALE at all. — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- JS8Call itself has moved to a community fork, "JS8Call-Improved" (search summary) — [JS8Call-Improved user guide](https://js8call.com/JS8Call-improved/d6/d14/md_docs_2user__guide_2JS8Call__User__Guide.html)

### Inferences
- An amateur ALE product with a browser UI would have one visible open-source peer (openALE), which has made the same architectural choices: hamlib, web UI served by the daemon, mobile view, receive-only monitor mode. That is weak but real evidence these are the expected choices in 2026.
- ALE's absence from the most current survey of ham HF data suggests ALE is not on the radar of the open-source digital community; awareness, not competition, is the obstacle.
- Open-source energy is directed at replacing the proprietary, Windows-only VARA. A product that is closed or membership-gated would run against that current.

### Gaps
- Community reception of openALE, FreeDATA, Mercury and Aether HF could not be established; no forum reviews were retrieved.
- Nothing found on "ALE for JS8", Rattlegram/Ribbit use on HF beyond a directory description, Raspberry Pi ALE appliances, or SDR receivers that decode all ALE channels in parallel rather than scanning. Whether the KiwiSDR ALE extension monitors several channels at once is unconfirmed.
- No TAPR DCC, HamSCI or Hamvention talk on amateur HF linking from 2020–2026 was located.
- openALE commit dates were not visible, so how recent its activity is remains unknown.

## UI expectations of today's hams for digital-mode software

### Takeaway
Direct evidence is limited to feature lists and a few praise quotes: presence and heard lists, live link metrics, messenger-style chat, keyword alerts, maps, hamlib rig control and a browser or mobile view are the documented reference points. I found no user discussion of dark mode, touch or large-font layouts, UTC display or logging conventions.

### Cited Findings
- Messenger-like chat is a selling point: VarAC's "Is typing" indicator is described as "just like a phone messenger." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- Live link metrics on screen: "Realtime metrics, SNR, retries, throughput, so you can watch link quality as it happens." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- Audio and visual alerting on keywords: "Agreed-upon keywords trigger visual and sound alerts across the entire EmComm chain with a single transmission." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/)
- Maps are expected and missed when absent: VarAC net check-ins "populate a live map."; JS8Call "lacks a offline mapping functionality to plot stations locally on a map." — [hamradio.my](https://hamradio.my/varac-hf-digital-chat-emcomm/); [OH8STN](https://oh8stn.org/?p=6150)
- JS8Call-Improved advertises a "clean, modernized layout", "Enhanced logging and message history.", customisable message templates and a callsign directory with lookup tools. — [js8call.com](https://js8call.com/)
- An API is valued: JS8Call "does have a documented API, allowing all sorts of additional functionalities to be added."; VarAC "has an Application Programming Interface (API)". — [OH8STN](https://oh8stn.org/?p=6150); [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data)
- Ease of use as a headline claim: "HamRing is focused on an intuitive user interface and easy set-up." — [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- Remote and headless operation in practice: an off-grid operator runs a Raspberry Pi station and will "periodically VNC into the Pi with the laptop." (18 August 2024) — [Alpha India 05 Substack](https://alphaindia05.substack.com/p/off-grid-persistent-presence-radio)
- Browser and mobile UI plus hamlib as the stated design of the one open ham ALE controller: built-in web UI with desktop and mobile views; hamlib is "a required dependency, without which openALE cannot control a transceiver." — [openALE on GitHub](https://github.com/dl3hc/openALE)
- Cross-platform is treated as a listed virtue: JS8Call "Cross-platform: Windows, macOS, Linux"; Linux builds for x86_64 and ARM64. — [Zero Retries HF data guide](https://www.zeroretries.org/p/hf-data); [js8call.com](https://js8call.com/)

### Inferences
- VNC into a Pi is a workaround for the lack of a native browser interface. A web-served operator screen removes that step, which is a concrete advantage for the always-on monitoring style.
- The expected screen grammar, taken from JS8Call and VarAC, is: a heard/activity list with signal quality and age, a conversation pane, a one-action call or message to a listed station, an alert mechanism, and a map. An ALE screen without a heard list and an obvious way to call a station from it would feel unfamiliar.
- A missing offline map was notable enough for an off-grid author to list as a drawback, so map tiles that work without internet matter to the preparedness segment.

### Gaps
- No sourced user statements on waterfall expectations, dark mode, large-font or touch displays, UTC time display, ADIF logging or multi-radio support via flrig. These are widely assumed norms from WSJT-X-style software, but I retrieved no evidence for them here.
- The JS8Call site did not mention dark mode, waterfall, PSKReporter, ADIF or hamlib in the text retrieved, so even feature-list confirmation is missing for those items.

## Demographics and segments, and what each wants

### Takeaway
Evidence supports four segments: emcomm/ARES volunteers, preparedness and off-grid operators, MARS-affiliated hams who also run ALE on their ham rigs, and open-source digital experimenters. Utility listeners who only decode are evidenced only indirectly, and ex-military operators not at all.

### Cited Findings
- Emcomm volunteers: an ARES group maintains an ALE reference page and frames ALE as "Essential for disaster relief and off-grid communication where reliable links are needed immediately."; it points to HFLINK for "emergency interoperability." — [Placer County ARES](https://sites.google.com/view/placercountyares/technical-reference/ale-radio)
- Preparedness and off-grid operators: OH8STN wanted ALE for "robust grid-down, group comms"; JS8Call's site says it is "used daily by operators involved in EMCOMM, preparedness networks." and is "ideal for preparedness and regional nets." — [OH8STN](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start); [js8call.com](https://js8call.com/)
- Preparedness operators run low-power, solar, unattended stations: Raspberry Pi base station on a small battery bank with a 60 W panel, checked remotely. — [Alpha India 05 Substack](https://alphaindia05.substack.com/p/off-grid-persistent-presence-radio)
- MARS-affiliated hams: the FlexRadio thread titled "MARS" mixes ham ION2G ALE scanning ("I scan on my IC-7300 for hours on end. Days really.") with MARS radio modification questions; transmit unlocking is "tied to your S/N and free from Flex with proof of MARS membership." WayneHarris had heard that getting MARS software working on Flex radios "is a real struggle."; Rick N0VT replied it "is not a big deal." (December 2025) — [FlexRadio "MARS" thread](https://community.flexradio.com/discussion/8032899/mars)
- Digital and open-source experimenters: openALE's stated goals are learning, teaching, research and use where there is no telecom infrastructure (paraphrase), motivated by "Most existing ALE software is either commercial, licensed, or gated behind organizational membership." — [openALE on GitHub](https://github.com/dl3hc/openALE)
- Utility listeners: ALE decoding is offered to receive-only users through KiwiSDR's built-in decoders, and openALE ships a passive receive-only monitor (paraphrase) — [KiwiSDR on GitHub](https://github.com/jks-prv/KiwiSDR); [openALE on GitHub](https://github.com/dl3hc/openALE)
- International participation: HFLINK describes its exercises as "open to all ALE-capable ham radio stations." and a Swiss participant is quoted from HFIE-2018. — [hflink.com](https://hflink.com/); [KC5FM blog](https://kc5fm.blogspot.com/2018/11/users-explain-automatic-link.html)
- Casual digital chatters are activity-sensitive: "We tested out VARA Chat once but there are limited users locally." and "40m is about the only place you'll find people." (26 August 2022) — [Valley Hams thread](https://groups.google.com/g/valleyhams/c/1I8DN_WpiSc)

### Inferences
- Emcomm volunteers want interoperability with what agencies use and a link that comes up quickly; for them standards conformance and a recognisable ALE vocabulary matter.
- Preparedness operators want low power draw, unattended operation, group messaging and independence from internet and time sync; they are already served by JS8Call and will compare directly.
- MARS-affiliated hams want a ham-side practice tool on the same rig with behaviour that matches what they use on duty; they already tolerate complex software, so fidelity matters more to them than simplification.
- Experimenters want open source, Linux and Pi support and an API.
- Receive-only listeners want decoding and logging with no transmit configuration at all; a monitor-only mode is a low-cost way to serve them and to seed activity data.
- The casual chat segment will leave quickly if the heard list is empty. Visible activity is a precondition for retention in every segment, which makes a shared activity view the feature most likely to decide adoption. This is my inference; no source states it for ALE.

### Gaps
- No evidence retrieved on ex-military operators, SHARES members, or utility DXers as ALE software users in their own words (the UDXF community and the RadioReference and HF Underground threads were not readable).
- No numbers on segment sizes. HFLINK's "about 5000 registered callsigns" and "Over 1000 Members Worldwide" are self-reported, from 2018 and about 2007 respectively, and say nothing about current activity.
- AmRRON material was not retrieved, so the organised-preparedness view of ALE versus JS8Call is missing.
