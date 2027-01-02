# Amateur HF ALE (2G, MIL-STD-188-141): software and hardware setups, and the setup/usability problems hams report (as of Dec 2026)

Reading notes for the report writer:

- **Quote provenance.** Quotes from the N2CKH "PC-ALE Radio Control Knowledge Base" PDF were read directly from the extracted PDF text and are exact. Quotes from every other page were retrieved through a page-summarising fetch tool; they are short excerpts that the tool marked as verbatim, but I did not see the raw page, so treat them as "verbatim per fetch tool" and spot-check before publishing.
- **Source age.** Each finding is tagged OLD (2005-2015), MID (2016-2019) or RECENT (2020-2026). Most detailed technical documentation on PC-ALE is OLD; most recent first-hand reports come from the FlexRadio community forum.
- **Sources that could not be read** (see Gaps in each section): eHam reviews (HTTP 403), RadioReference threads (returned empty), the HFLink forum (private; HFLINK "forbids public archiving or open display of forum messages"), ION2G's groups.io group, Reddit and QRZ (nothing surfaced in search). This means the volume of verbatim "gripe" quotes is thinner than the assignment hoped for, and the notes lean on documentation that reveals pain points indirectly.

## PC-ALE (G4GUO; N2CKH builds): versions, platform, install/config, screen, what is confusing or dated

### Takeaway
PC-ALE is a Windows-only freeware ALE controller whose publicly documented build is still v1.062H (documentation dated 2009; QRG fill files dated 2014), with v1.08 referenced by users in 2015; no later public release date was found. Setup is a long manual chain (fixed C:\PCALE folder, QRG fill file, callsign edited by replacing "NOCALSIGN", radio type picked from a 200-entry list, COM/PTT/baud details, memory-channel matching) and every documented failure mode is a setup failure, not an on-air one.

### Cited Findings

Versions, authorship, dates
- Original author is Charles Brain G4GUO; Steve Hajducek N2CKH is "the developer of PCALE and MARSALE". From "version G onwards" the signal processing was rewritten for "a significant improvement in performance". The page footer is copyright 2000-2014 and the current QRG file is `PCALE_QRG_2014C.zip`. No version number or release date is given on the main page. (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)
- The HFLINK quick-start download is labelled `PCALE1062H`. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- N2CKH's radio-control document is headed "DRAFT ... 8 MARCH 2009" and "details PC-ALE v1.062H build 6 Radio Control support". (OLD, exact) — [PC-ALE Radio Control Knowledge Base, N2CKH](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- A 2015 user refers to "the v1.08 PC-ALE dropdown box configuration", so a v1.08 existed by August 2015. (OLD) — [FlexRadio community, Aug 2015](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- In May 2020 N2CKH wrote that the internal radio library supports over 200 radios (143 transceiver models from 19 manufacturers, 75 receivers from 15 manufacturers), that the DLL-RADIO driver framework was released in 2014, and that a simpler ASCII-file driver scheme (MMI-RADIO) followed. (RECENT) — [FlexRadio community, N2CKH, May 2020](https://community.flexradio.com/discussion/8003100/pc-ale-mars-ale-dynamic-link-library-radio-dll-radio-framework-enhancement)
- Latest builds and documentation are distributed through member-only groups (a Yahoo group historically; N2CKH's forum), not a public download page. (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)

Platform
- Install instructions cover Windows 7, Windows 8, Vista and XP only. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- N2CKH in 2020 described Linux support as a wish, not a fact: he requested Linux DLL-RADIO (.so) support for a "portable black box ALE modem/controller server" on Raspberry Pi / TI ARM boards. (RECENT) — [FlexRadio community, N2CKH, May 2020](https://community.flexradio.com/discussion/8003100/pc-ale-mars-ale-dynamic-link-library-radio-dll-radio-framework-enhancement)
- A GitHub project (openALE, DL3HC) describes itself as a fork of "PC-ALE 2.0 by Alex Pennington (AAM402/KY4OLB)", using platform-abstraction interfaces from "PC-ALE-PAL", and builds on Windows and Linux. This indicates a cross-platform PC-ALE 2.0 lineage exists outside the N2CKH Windows builds. (RECENT) — [dl3hc/openALE](https://github.com/dl3hc/openALE)

Install and configuration steps (each is a place users get stuck)
- Must be installed into `C:\PCALE`: "Do not let windows install automatically into another folder." The shortcut's "Start in:" field must be hand-edited to match. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- "PCALE requires a QRG fill file for proper operation." Loaded via QRG FILES > LOAD QRG FILE; channels then chosen via Channels > Select Scan Group. (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)
- Callsign is set by ADDRESSES > MODIFY > OWN, selecting the placeholder `NOCALSIGN`, double-clicking it and typing over it, then verifying under ADDRESSES > LIST > OWN. (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)
- Radio type, CAT port and PTT port are set in a dialog named "MIL-STD-188-141 Options"; COM ports 1..16 are supported; custom serial settings are behind a button labelled "Radio 1 Comm Port". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Baud-rate field has a magic value: "all radios are supported at the default factory port parameters if the baud rate selected is 0". Setting it non-zero "requires selection of all serial port parameters by the user". Only one custom-port profile is stored, so it must be re-entered when switching radio types. (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Icom CI-V addresses: "At present there is NO support for any custom Radio Address selection, only the default factory radio address". For an unlisted Icom the advice is to pick a similar listed model and "change your radio address to the factory address for that model". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Kenwood defaults to 4800 baud regardless of the radio's factory setting: "the factory default setting is 9600 baud on the TS-2000 set menu 56 to 4800 baud". Kenwood radios "MUST" be powered and connected before the program starts so the radio ID can be read. (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Some functions are only reachable by typing text commands: memory-channel scanning is toggled with "the MMI commands ENABLE CHANNEL or DISABLE CHANNEL via the Data Bar when MMI is checked". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- For channel-only radios, "The radio memory channels must be programmed to match the PC-ALE Scan Group channel numbers". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Recommended calling settings: Scanning "Use minimum 6 and maximum 10"; "Use 4 attempts on best channel. Use 1 Attempt on all channels." Soundings: "Your radio will transmit soundings (station ID) every hour only on the ALE Pilot Channels". (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- A third-party walk-through sets TX Audio Level 99, RX Audio Level 99, CAT Comm Port 1, PTT Comm Port 1, and reaches a single channel through Channels > Select Active Group > 20 > 10, then List All Channels > 17, then Go to Channel > 17. A test call is Call > Individual Call > "@@@" > "TIS". (OLD, undated page for v1.062H) — [AA3EU HFLink PC-ALE page](https://www.qsl.net/aa3eu/HFLink%20PC-ALE.htm)

What the screen shows (from walkthroughs; no screenshot was examined)
- A status line shows frequency and mode as an 8-digit string ("07103000 USB") and a state word that moves through STOPPED, RX, LINKING, LINKED, HANDSHAKING. Icons include a "Send AMD envelope", an "Individual Clear" button, an "AXE icon" to drop the link, a "Red Telephone" to clear links, a MUTE icon, and a "Clear Screen" button. There is an "Engineering Window" for messages and a "Data Bar". (OLD) — [AA3EU HFLink PC-ALE page](https://www.qsl.net/aa3eu/HFLink%20PC-ALE.htm); [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/); [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- The docs warn the display "may look slightly different from the images shown, because PCALE is often updated". (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)

Documented failure modes and warnings
- QRG file will not load because Windows hides extensions and saves it as `.qrg.txt`; the fix is to unhide extensions and rename. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- Install error "Cannot Create Radio Control Object", attributed to missing files in the user's Windows version. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- "PC-ALE reports a .dat file is missing" was the suspected cause of a Flex user's failure messages. (OLD, Aug 2015, Andy K3UK) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Modem can hang: if the yellow envelope disappears for a long time while linked, press RESET. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- "Don't use the TRACE RX all the time... it will eventually cause PCALE to fail from too much data input." (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- G4GUO: "Warning, I will not accept responsibility for any damage to your equipment through use of this software." (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)
- Windows timing limits radio control: for the SGC-2000, "Due to the nature of the Windows OS, the RS232 ATTENTION timing is subject to interruption and thus the radio will at times not change to the correct channel commanded by the software." (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)

User reports
- "what radio model do you choose in the v1.08 PC-ALE dropdown box configuration?" and "other functions appear unresponsive on the radio." (Mark K9BOO, Aug 2015, OLD) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- "I used either TS-2000 or TS-480." (DH2ID, Aug 2015) and "You can use either the Kenwood radio settings and or the Flex Radio settings" ... "Is PTT working?" (Andy K3UK, Aug 2015). (OLD) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Five years later people were still asking for basic instructions in the same thread: "where can I find set-up instructions" (KG5VK, Nov 2020); "Could I also get any setup instructions you may have?" (JGreen, May 2021). The answers were offers of private help, not a link. (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- A search-result snippet from a RadioReference thread ("MARS ALE vs. PC-ALE") quotes a long-time user: "My concerns about PC-ALE is the audio sensitivity and the limit of 100 freqs in each QRG file". The thread itself could not be opened, so date and author are unverified. — [RadioReference thread](https://forums.radioreference.com/threads/mars-ale-vs-pc-ale.210197/)
- N2CKH on the driver model: writing a radio driver "requires actual coding and compiling to a Windows .DLL", which he acknowledged is a barrier for most PC-ALE users. (RECENT, May 2020) — [FlexRadio community](https://community.flexradio.com/discussion/8003100/pc-ale-mars-ale-dynamic-link-library-radio-dll-radio-framework-enhancement)

### Inferences
- The first-run experience is the product's weakest point: a hard-coded folder, a mandatory fill file that Windows silently renames, a callsign entered by overwriting a placeholder record, and a radio list with model families hidden behind one representative name (e.g. FT890 covers FT-100, FT-747, FT-840, FT-900; FT817 covers FT-857/897).
- Vocabulary is military and unexplained in the UI: "QRG file", "fill", "scan group", "OWN address", "AMD", "TIS", "@@@", "MMI", "Data Bar", "Engineering Window", "sounding", "pilot channels". An amateur-oriented screen should either rename these or explain them in place.
- Frequency is shown as an 8-digit Hz string, and channels are picked by number in nested dialogs; hams think in bands and kHz.
- Knowledge lives in private forums and person-to-person help, which is itself a usability complaint: the public documentation froze around 2009-2014.

### Gaps
- No authoritative latest version number or release date for PC-ALE was found; the developer's forum (n2ckh.com) was not reachable in this research.
- No evidence either way on running PC-ALE under Wine; searches returned nothing specific. Treat "runs under Wine" as unknown.
- No Windows 10/11 compatibility reports were found.
- No screenshot was examined, so the description of the screen is assembled from text walkthroughs.
- Direct user complaints about the UI being "dated" or "confusing" were not found in an open source; the HFLink forum is private and RadioReference/eHam/QRZ/Reddit could not be read.

## Other software: MARS-ALE, ION2G, MultiPSK ALE-400, Linux/open-source and decode-only tools

### Takeaway
ION2G is the only actively developed, ham-priced, cross-platform ALE terminal found; it is still labelled beta, and its recent user reports are about Flex radio integration (clicking, crashes, undocumented "additional manipulation"). Open-source options are either receive-only decoders (LinuxALE, gr-ale, Black Cat ALE, Sorcerer, Sigmira, MultiPSK) or early-stage (openALE).

### Cited Findings

MARS-ALE (N2CKH)
- Same developer and codebase family as PC-ALE; hosted with a forum by N2CKH; "General ham users are directed to PC-ALE" (search snippet of a RadioReference thread, unverified date). — [SIGID wiki ALE page](https://www.sigidwiki.com/wiki/ALE); [RadioReference thread](https://forums.radioreference.com/threads/mars-ale-vs-pc-ale.210197/)
- User report: "MARS-ALE stops scanning on the next (wrong) channel when an ALE signal is received at one channel per second" because of PC audio latency on a Flex radio. (W3TAC_Tony, Aug 2021, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20582933)
- A forum poster cited an earlier claim that "MARS ALE will not work with Flex radios because of scan issues"; another replied they had no issues. (May 2025 or 2026; page shows "May 24" without a year, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20627991/)

ION2G / ION2G+ (ion2g.app)
- Graphical terminal for ALE 2G (MIL-STD-188-141B) and SELCALL (CCIR-493-4), with a station directory (contacts), propagation analysis, radio control, tactical messaging/chat, and channel selection that tracks occupancy. Site copyright 2023; no author named. Current beta 0.9.8.8 for 64-bit Windows 10/11 and macOS; 0.9.8.9rc12 test builds add Linux. (RECENT) — [ion2g.app](https://ion2g.app/)
- Licensing: "Low cost licensing is available for non-commercial, non-government, volunteer use." Hams, SHARES, USCG Auxiliary and MARS volunteers qualify; no price is shown on the page. Commercial/government use needs a separate licence. An optional MIL-STD-188-110A modem add-on is "only usable with Army or Air Force MARS software tools". (RECENT) — [ion2g.app](https://ion2g.app/)
- Native radio list: Elecraft K4; Flex 6000; Icom F8101, IC-705, 706MKII/G, 7000, 7100, 7200, 7300, 7600, 7610; Kenwood TK-90, TS-590; Lab599 TX-500; Micom 3; Xiegu G90 (as IC-7100 emulation, 19200/N/8/2, CI-V 0x88); Yaesu FT-100D, FT-710, 857, 891, 897, 991A, 2000, FTdx10, FTdx101, FTdx1200, FTdx3000D, FTX-1; "Generic" options per brand; and FLRig as a catch-all. "Support for new radios is under development". (RECENT) — [ion2g.app](https://ion2g.app/)
- ION2G's own documentation, as quoted by a user, says stations should use a transceiver "capable of scanning without the use of mechanical relays" and that "SDR transceivers such as Flex also work, though still require additional manipulation." The user's complaint is that the docs do not say what that manipulation is. (Rick N0VT, June 2025 or 2026, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20627991/)
- Unanswered user question: "Does ION2G support remote Flex-6400/6600 using SmartLink?" (W4AFK, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20627991/)
- A SmartSDR release thread includes a report of "an unhandled error has occurred while Scanning ALE with ION2G", reproduced on a second laptop, no resolution shown (search snippet; post not opened). (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20593808)
- Setup tips users pass around: use USB-D in the ALE software so Flex radios do not revert to LSB on lower bands; manually check every ALE channel (TX on VFO-B, WIDE, matching preamp) before scanning (search snippet). (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20612831)
- Adoption signal: a Winlink net asked "Anyone have any experience with using ION2G for ALE?" and planned "a custom Kentucky Winlink Codeplug for ION2G ALE", explaining ALE to members from scratch ("It stands for Automatic Link Establishment."). One reply: "I seen it in use one time". (Feb 2025, RECENT) — [Kentucky Winlink Net group](https://groups.google.com/g/kentucky-winlink-net/c/u3eAQTtJ1FU)
- Post-purchase friction noted by the vendor: some browsers fail to display the registration link after payment. (RECENT) — [ion2g.app](https://ion2g.app/)

openALE (DL3HC)
- C++17 implementation of MIL-STD-188-141B 2G ALE, MIT licence, Windows and Linux, Hamlib for CAT/PTT, 8000 Hz audio. Serves "a browser-based desktop UI and a mobile UI over a WebSocket bridge", with a `--remote` flag for LAN access and a Python CLI. Includes LQA with auto-sounding and auto-relink, AMD messaging, HFLINK ALE-GPR position reports, `.ale` channel/net files, a receive-only `ale_monitor`, and a mock rigctld radio for testing. README says "Early development status". Not implemented: AQC-ALE, ALLCALL/ANYCALL/NETCALL, DBM/DTM, FS-1052 ARQ. 137 commits, 7 stars, 2 forks, 3 open issues. (RECENT; last-commit date not shown) — [dl3hc/openALE](https://github.com/dl3hc/openALE)

Receive-only decoders
- LinuxALE (SourceForge): sound-card decoder for 188-141A; project appears stalled (admins unreachable per its own discussion page). gr-ale: GNU Radio block, 8000 Hz USB audio in, decoded text to stdout, GPL, "significant parts were based on LinuxALE". (OLD/undated; from search summary) — [LinuxALE](https://sourceforge.net/projects/linuxale/); [gr-ale](https://github.com/gat3way/gr-ale)
- Black Cat ALE: decoder for macOS and Windows 8/10/11 (Windows 7 unsupported). $29.99 for up to three parallel decoders, $99.99 Pro for 24. v1.0.0 dated 4 Feb 2022; a macOS 2.0.0b1 beta dated 3 Aug 2026. Needs a virtual audio cable to work with SDR programs; multiple decoders are CPU-heavy. (RECENT) — [Black Cat Systems](https://blackcatsystems.com/software/black_cat_ale_decoder.html)
- Hobby-level decoders listed by the SIGID wiki: Black Cat ALE (plus an iPhone/iPad app), MARS-ALE, MultiPSK ("141A (ALE)"), Multimode (Mac), PC-ALE, Sigmira (from release 1r12), Sorcerer. ION2G is listed under professional/selective-calling tools. — [SIGID wiki ALE page](https://www.sigidwiki.com/wiki/ALE)
- ALE-400 is described as "a version of ALE-2G adapted to the demands of amateur radio emergency traffic handling" (search snippet; MultiPSK's own docs were not read). — [shoc ALE-400 note](https://cartoonman.github.io/Shoc/ale400.htm)

### Inferences
- The market gap an amateur-oriented web UI would fill is clear: PC-ALE is frozen-era Windows software, ION2G is closed and beta, and the only open web-UI ALE (openALE) is early. Hams already expect a contacts-style directory, chat, and propagation view because ION2G leads with those.
- ION2G's supported-radio list is a good proxy for what hams actually own in 2025-2026: IC-7300/705/7100, FT-891/991A/710, G90, TX-500, Flex 6000, not military sets.
- Decode-only tools are popular with listeners; a receive-only "monitor" mode with no transmit setup would serve a real audience.

### Gaps
- Fldigi: no evidence was found that Fldigi implements 2G ALE; not confirmed either way.
- MultiPSK: its ALE/ALE-400 transmit capability, licence terms and scanning limits were not verified from primary documentation.
- ION2G: price, author identity, time-sync and sound-card requirements, and the content of its groups.io group were not obtained.
- "ale-clover", KiwiSDR-based ALE scanning, and Sorcerer/Sigmira details were not researched beyond the list entries.
- No user complaints about MARS-ALE's UI were found in open sources.

## Hardware ALE radios used by hams: cost, programming software, fill programming, amateur-band usability

### Takeaway
Hams who use built-in-ALE radios mostly use Micom 2/3 (surplus), Icom IC-F8101, Kenwood TK-90, Vertex VX-1700 and Codan NGT/Envoy; all need vendor programming software, special cables and a pre-built fill, and several need options or passwords before they will free-tune on ham bands. Hard evidence of ham opinions on these radios is thin because the review sites could not be read.

### Cited Findings

Micom 2 / Micom 3 (Motorola/Mobat/Elbit)
- HFLINK says Micoms are "often used in Amateur Radio Service" and are designed to be programmed by computer before use, with a serial cable and the Micom MRC/RSS software (guidelines written for "MRC Software (version 1.6)"). Both an `.rss` and an `.ale` fill file are required: "The rss file should be loaded first and then the ale file." The published fill (HFLINK_MICOM2_2014C) is "set up for use in USA" and overwrites existing channels and ALE settings. Fills exist only for Micom 2 without Multinet; Micom 2 with Multinet and Micom 3 are marked "for future updates". (OLD, 2014-2015) — [HFLINK Micom page](https://www.hflink.com/micom)
- "We recommend NET 1 as the default net for ham operators." and "NET 7 for USA Operators" for emergency comms. (OLD) — [HFLINK Micom page](https://www.hflink.com/micom)
- Stored AMD messages have a non-obvious rule: to be stored, an AMD text must be sent "as part of the initial link with that station". (OLD) — [HFLINK Micom page](https://www.hflink.com/micom)
- Hardware gripes: the radio "would restart when transmitting" on a switching supply (voltage dipped "to about 8VDC for less than a half second"), fixed with a Schottky diode and "30,000 microFarads"; "The 2RS requires a microphone with a U-229 connector"; stock handset audio "somewhat feeble". (OLD) — [HFLINK Micom page](https://www.hflink.com/micom)
- Ham-band Micom variants exist: "The MICOM-2BF, MICOM-2MF and Micom-H Amateur Radio band versions and perhaps others require the FLN2423 RS-232 option installed for computer control. The radio does Not have an ALE modem option listed." Under PC-ALE, Micoms are memory-channel only ("CHAN ONLY") at 9600 8O1, and models with an internal ALE modem "are operated in non-ALE mode". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)

Icom IC-F8101
- Built-in 2G ALE (MIL-STD-188-141B / FED-STD-1045A) and Selcall; 125 W PEP; 500 channels; manual lists individual call, net call, sounding and LQA polling. A separate CFU-F8100 fan is needed for full duty cycle. — [Icom America IC-F8101](https://www.icomamerica.com/lineup/products/IC-F8101)
- Programming needs paid CS-F8101 cloning software and a plain USB A-B cable; the common OPC-2204 cable "will not work with the F8101 radio for cloning". A separate remote-control package (IARSF8101) is sold. — [American Communication Systems](https://www.ameradio.com/product/261115/description.html)
- One dealer price: $3,750.00 (marked down from $4,022.00) (search snippet; date of listing unknown). — [Atlantic Radio](https://atlanticradiocorp.com/products/icom-f8101-33)

Kenwood TK-90, Vertex VX-1700
- TK-90 needs the KCT-31 interface cable option and a setting change in the programming software ("select 'PC Command' for the operating mode rather than GPS"); its internal ALE modem is an option (P/N KP2-E). Supports PC control up to 5 ch/sec. (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- VX-1700: optional ALE-1 board; "for PC-ALE use, the ALE-1 if installed must NOT be enabled". PC control needs either a CT-62 on the tuner port or a null-modem cable on the GPS connector after moving switches S4002/S4003 on the ALE-1 board. "When using PC-ALE the radio is not QS/S as it is when using the ALE-1 option for control as not means of relay bypass is provided." (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)

Codan NGT / Envoy
- To use a Codan with ham software: set the admin password to blank, enable Free TX through "a sales option available from CODAN USA", and assign CICS to the GP port. From Envoy/Sentry SDR firmware V3.51 "the Amateur option allows for Freetune Tx on ham bands only". (RECENT; credited VK5MCA) — [Hamlib README.codan](https://sources.debian.org/src/hamlib/4.6.5-5/rigs/codan/README.codan)
- Under PC-ALE the Codan "will NOT accept on the fly Frequency and Mode change requests", so the same channels must be programmed in the radio, and "Only 1 and 2 ch/sec scan rates are supported via CICS". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- A Feb 2025 Hamlib mailing-list thread has a user with an NGT-controlled 2110 unable to get Hamlib control working, with the shared programming/CICS port part of the confusion; no confirmed fix (search summary). (RECENT) — [Hamlib-developer list](https://sourceforge.net/p/hamlib/mailman/message/59129721)
- Australian 4WD users rely on dealers to reprogram NGTs: "Re-programming of the radio itself is fairly simple process for any" approved dealer, needing "suiatble software and programming lead"; the poster's usual dealer had closed. (MID, Jul 2017; not hams) — [ExplorOz forum](https://www.exploroz.com/forum/135207/codan-ngt-programming)

Others
- Harris RF-350 family (RF-350, RF-350K, RT-1446/URC, AN/URC-119, AN/URC-121) is supported for quiet scanning via a BYPASS command at up to 2 ch/sec. (MID, 2017) — [HFLINK hardware page](https://hflink.com/hardware/)
- SGC-2000 / PRC-2250MIL is supported by PC-ALE but unreliable under Windows timing; the stated real fix is an external hardware ALE controller such as "the Frederick/NSG M1045 or M2045". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- A ham blogger's view of the split between the two worlds: built-in-ALE "green radios" are "pretty freaking magnificent" but most operators will bolt ALE onto existing gear, and confusion between hardware ALE and software ALE caused him problems when starting. (MID, Aug 2017, OH8STN) — [OH8STN blog](https://oh8stn.org/blog/2017/08/09/ale-with-yaesu-ft817-pcale-hflink/)

### Inferences
- Every hardware-ALE radio has the same shape of problem: a fill must be built off-radio in vendor software, loaded in a fixed order over a special cable, and it overwrites what was there. Hams share ready-made fills (HFLINK 2014C) because building one is hard. A web UI that edits and exports nets/channels/addresses in one place addresses the largest hardware gripe.
- Community fills are a decade old (2014C), so channel lists in the field are likely stale.
- Amateur-band transmit on commercial sets is gated by paid options or firmware (Codan), or by buying a ham-band variant (Micom-H/2BF/2MF).

### Gaps
- eHam reviews (IC-F8101, Micom, Codan) returned HTTP 403; no ham review quotes on cost or usability were obtained.
- Nothing found on Barrett 2050/4050, Harris RF-5800/Falcon, Q-MAC, Xiegu (other than G90 in ION2G's list), Elecraft K3/KX3 (other than "PENDING" in the 2009 matrix), or the Micom-3 "ham" variant specifically.
- No current used/surplus prices for Micom radios were found.

## Radio control: CAT scanning speed, relay wear, split-VFO, scan rates

### Takeaway
Relay wear from band-hopping scans is the single most documented hardware concern in amateur ALE: the software's answer is "QS/S" (scan the receive VFO in split so the TX band-pass relays stay still), and radios are sorted into those that can and those that click. Recommended scan rates are 1, 2 or 5 ch/sec tied to CAT baud rate (4800 for 2, 9600 for 5).

### Cited Findings

The QS/S concept and the wear warning (all OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- "most HF transceivers make use of Power Amplifier (PA) spectral purity filters that are selected via relays based on frequency of operation, which during scanning are constantly switching and will if not placed into bypass prematurely shorten the relay life span."
- "For stations contemplating extended term ALE operations under CAT control, only radios that are listed in the radio type matrix as being rated QS/S (Quiet Scanning/Sounding) should be selected for use."
- "QS/S is where the radio is controlled in a manor so as to NOT energize the radios transmit Band Pass Filter (BPF) relays during receive scanning operation, but rather only during transmit."
- Test for an unlisted Icom: "determine if its QS/S by changing bands from 160-10m with the radio in SPLIT VFO and if you hear no relays cycling you can assume the radio is QS/S."
- "All Kenwood models to date, except the TS-440 (which is excluded from QS/S SPLIT VFO operation) are QS/S compliant."
- IC-7800: "QS/S capable WRT the BPF filters, but RF mixer filters are also relay switched".
- FT-650: "This radio does NOT use any BPF relays." FT-890 needs a hardware modification for QS/S. FT-990 has its own QS/S selection (ROM 1.2 or later).
- Flex: when treated as a TS-2000, "QS/S will be applied and its not needed for the FlexRadio series."
- Harris RF-590 receiver relay chatter is cured by pulling a daughter board and jumpering two coax connectors.
- Note: the matrix marks QS/S capability by text colour, which did not survive text extraction, so per-model yes/no ratings for most Icom and Yaesu entries cannot be read from the text; only entries with explicit notes are reported here.

Which radios scan quietly (MID, 2017) — [HFLINK hardware page](https://hflink.com/hardware/)
- Diode-switched radios recommended for quiet scanning: Icom IC-746, 746PRO, 7400, 756PRO/PRO2/PRO3, 765, 775, 781, 7800 "and possibly IC-7300"; all Kenwoods after the TS-440; Yaesu FT-920 and FT-990; Harris RF-350 family.
- PCALE "uses the SPLIT VFO feature of the transceiver", fixing the transmit VFO and scanning only the receive VFO.
- "Icom IC-718, IC-7200, and IC-M710 have quiet relay scan modifications" which "may provide the most cost effective solution for a scanning ALE radio system."
- For relay-switched radios scanning simplex, relays click every few seconds; this "isn't technical a problem" but may bother operators, and many run such radios reliably for years. Keeping the scan group under 11 channels allows 1 ch/sec operation.

Scan rate vs CAT speed
- "Typically all baud rates support 1 ch/sec, 4800 baud or better is recommended for 2 ch/sec, 9600 baud or better is recommended for 5 ch/sec. Some radios due to their CPU ability to process serial port data may not meet a given Scan Rate regardless of the RS-232 baud rate being used." (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- "Any transceiver that is operated in any manor of computer control must not exceed the scan rate at which it will reliably detect and demodulate ALE signals." (OLD, exact) — same source
- Per-radio limits: Codan via CICS 1-2 ch/sec; TK-80 2 ch/sec; TK-90 5 ch/sec; VX-1700 up to 10 ch/sec (PC-ALE uses 1, 2, 5); FTdx9000 CAT "suffers a known bug that requires a 200ms pause before data write/reads of a new value which impedes smooth operation"; Kenwood "recommends that Hardware Handshaking be used to avoid loss of data to the radio ... especially important at the higher baud rates ... and the higher ALE Scan Rates". (OLD, exact) — same source
- HFLINK: older Icoms up to 2 ch/sec, newer at 9600 baud 5 ch/sec, 756PRO-series and newer at 19,200 baud 10 ch/sec; same tiers for Kenwood. (MID) — [HFLINK hardware page](https://hflink.com/hardware/)

Ham reports
- IC-7200: the TX band-pass filters are relay-switched as the radio scans, giving "click, click, click" and wear at about five frequency changes a second. The owner fitted the HFLink "Quiet Relay Scan" mod (a small SPDT relay replacing an SMT part; warns that wire stress can lift PCB tracks). No effect on receive; TX filters switch in on PTT. (OLD, Nov 2013, M0LMK) — [M0LMK blog](https://www.m0lmk.co.uk/2013/11/09/icom-ic-7200-qrs-mod/)
- IC-7300: a reader asked in May 2020 whether a quiet-relay mod exists for the IC-7300 because he wanted to use it for ALE; the author knew of none. HFLINK only says "possibly IC-7300" for diode switching. (RECENT) — [M0LMK blog comments](https://www.m0lmk.co.uk/2013/11/09/icom-ic-7200-qrs-mod/); [HFLINK hardware page](https://hflink.com/hardware/)
- FT-817ND scanning 40/30/20/17/15 m at about 2 ch/sec with CAT at 38400: relays "do make a sound when switching between bands" but "it's not annoying, or very loud"; the radio "works perfectly fine with PCALE". (MID, Aug 2017, OH8STN) — [OH8STN blog](https://oh8stn.org/blog/2017/08/09/ale-with-yaesu-ft817-pcale-hflink/)
- Flex 6000 with ION2G: "I can hear some faint clicking of what sounds like small relays as the scanning switches through its frequency list." "Does this faint clicking harm the radio?" Cause found: "The light clicking is the result of different level settings for the receive antenna preamp." Fix: set identical ANT RF Gain on every scanned frequency. (Aug 2024, AC3EW, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/8030394/ion2g-ale-and-relay-clicking-in-6000-series-radios)
- Follow-up: "I followed your steps, but the clicking still persists. I'm using the 8400M." Then: "I opted for the split mode setup. It essentially allows you to scan on slice A without clicking." Recommended pattern: "Have an unused slice for Ion2G to bring up to lock on as the transmit slice", scanning on a separate RX-only slice. The thread never answers whether overnight scanning is safe. (June 2025, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/8030394/ion2g-ale-and-relay-clicking-in-6000-series-radios)
- Other Flex forum remarks (search snippets, posts not opened): the 6600M uses reed relays described as reliable and fast; one user estimated roughly ten years of round-the-clock scanning to wear the relays out. (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/19591507)
- IC-7300 T/R switching: "The 7300 uses a moderately clacky relay for T/R switching". (Oct 2022, Elecraft list; not about ALE) — [Elecraft reflector archive](https://www.mail-archive.com/elecraft@mailman.qth.net/msg254858.html)
- SDR wish: "being able to concurrently monitor multiple frequencies/bands would be a an excellent capability." (K9BOO, Aug 2015). Flex staff reply: "He could eliminate CAT too in addition to taking advantage of the multiple receivers." Developer's position relayed by K3UK: "he does not anticipate any changes to PC-ALE that would take in to account the different capabilities of an SDR". (OLD) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)

### Inferences
- "Will this hurt my radio?" is the first question new ALE users ask and nobody answers it authoritatively. An operator screen should show a per-radio scanning-safety status (quiet / clicks / unknown), the scan rate in use, and offer a "gentle" preset (few channels, 1 ch/sec, single band group).
- Split-VFO scanning is invisible plumbing that confuses users when the radio's display shows a TX frequency different from the scanned one; the UI should explain it.
- SDR owners want simultaneous multi-channel receive instead of scanning; PC-ALE's developer declined, ION2G only partly accommodates.

### Gaps
- No definitive statement on whether IC-7300, IC-705, IC-7100, FT-891, FT-991A or Xiegu G90 switch RX filters with relays or diodes during ALE scanning.
- No documented case of a radio actually failing from ALE scanning was found; the risk is asserted, not evidenced.
- Elecraft K3/KX3 ALE behaviour: only "PENDING" status in 2009; nothing recent.

## Antenna and tuner issues

### Takeaway
ALE's channel-hopping assumes an antenna that is usable on every scanned band with no tune cycle; HFLINK's guidance is a terminated broadband antenna (T2FD/BBTD) or a fan dipole behind a fast memory autotuner, at reduced power. Tuners that take more than a fraction of a second to retune break linking.

### Cited Findings
- "ALE, frequency hopping/instant tuning requires a broadband, no tune NVIS antenna." Broadband antennas trade efficiency for frequency agility. (OLD, undated v1.062H page) — [AA3EU HFLink PC-ALE page](https://www.qsl.net/aa3eu/HFLink%20PC-ALE.htm)
- T2FD "provides good SWR throughout the entire HF range, and does not require an autotuner or coupler." BBTD covers "3 MHz to 30 MHz" at "2:1 SWR or less" with a 16:1 balun and roughly 1000-ohm termination; "the resistor should be rated at the full transmitter power". BBTD prototype 2016; page copyright 2019. (MID) — [HFLINK antenna page](https://hflink.com/antenna/)
- "HF-ALE requires fast autotuner action"; linking works best when the tuning cycle "is completed within a fraction of a second." (MID) — [HFLINK antenna page](https://hflink.com/antenna/)
- Some tuners (SGC, Icom) have ALE bypass switching, but "the internal timing may not be adequate for good ALE operation or SSB voice." Coax-fed tuners such as LDG need an antenna with "a somewhat lower SWR on the bands of interest". For tuners without bypass, use a separate RX antenna and an external T/R switch driven from the transceiver's PTT output, not RF sensing. (MID) — [HFLINK antenna page](https://hflink.com/antenna/)
- The HFLINK author reports running a multi-wire fan dipole with an SG-230 on air 24/7 for ALE from 1.8 to 28 MHz. (MID) — [HFLINK antenna page](https://hflink.com/antenna/)
- G4GUO advises using an automatic antenna tuner, running the transmitter well below rated output, and running a tune sequence on each operating frequency before handing control to the computer. (OLD) — [HFLINK PC-ALE page](https://www.hflink.com/pcale/)
- "Check the SWR before going any further!" before the first test call; set drive so an average-reading meter shows about 50% of normal maximum. (OLD) — [HFLINK PC-ALE setup](https://hflink.com/pcale/setup/)
- Manufacturer figures: SGC says its couplers recall stored settings in typically under 10 ms (SG-231/237 have 170 memory locations); Flex Tuner Genius XL recalls in under 20 ms (search summary of vendor manuals). — [SGC SG-231 manual](https://manualmachine.com/sgc/sg231/15048482-operating-manual); [FlexRadio Tuner Genius XL review page](https://www.flexradio.com/documentation/qst-review-tuner-genius-xl/)
- Field example: OH8STN chose a Chameleon CHA TD terminated dipole precisely because "the antenna must be ready on any group channel without tuning". (MID, 2017) — [OH8STN blog](https://oh8stn.org/blog/2017/08/09/ale-with-yaesu-ft817-pcale-hflink/)

### Inferences
- The scan list should be constrained by what the antenna can do: a ham with a single-band dipole needs a one-band scan group, and the UI should make "which bands can I transmit on without tuning?" a setup question, not an afterthought.
- Pre-tuning each channel once so the tuner memorises it is a known ritual; a guided "tune all channels" step would remove a common failure.
- Automatic hourly soundings on every pilot channel are where tuner and PA stress accumulate; users need obvious control over sounding (on/off, interval, which channels, power).

### Gaps
- No user complaints about tuner relay wear from ALE sounding were found.
- No measured memory-retune times for LDG or Icom AH-4 in ALE service were found.
- No ham discussion of sounding etiquette/interference was captured here (one WorldwideDX post calling ALE probing during QSOs annoying appeared only as a search snippet and was not opened).

## Sound card, audio, PTT and timing issues

### Takeaway
PC-ALE-class software needs fixed-level line audio, FAST AGC, no DSP/notch, barely-moving ALC, hardware PTT (never VOX), and an accurate sound-card clock; cheap USB dongles and Windows audio latency are the named failure causes. 2G ALE as documented here has no time-sync requirement.

### Cited Findings
- Receiver setup: at least 2.0 kHz SSB filter centred on "the ALE 8FSK 1625hz signal center"; "AGC must be set to FAST and such things as Notch Filtering and other types of DSP filtering should be disabled"; Dual Watch off; "receiver RF gain and squelch if adjustable must be wide open"; "The use of fixed level receiver line audio over receiver speaker audio is highly recommended". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- Transmit level: "the radio audio drive level should be adjusted so that the ALC reading just barely moves at any time during ALE 8FSK tones being sent." (OLD, exact) — same source
- PTT: "The recommended type of PTT for use with PC-ALE is hardware PTT" via RTS or DTR. "At no time should any type of VOX keying be used due to data bits being lost during the keying delay period." (OLD, exact) — same source
- DTR trap: "If an external interface is wired to the DTR line and DTR for D.C. Power is checked, the DTR line will be held high, thus if that line is used for PTT the radio will always be keyed". RTS cannot be used for PTT when hardware handshaking is on. (OLD, exact) — same source
- Muting is its own configuration problem: CAT mute vs RTS/DTR mute vs CAT volume level, with separate MUTED (default 0) and UNMUTED (default 25) values on a 0..255 scale that varies by radio. Audio un-mutes on link and re-mutes when the link clears. (OLD, exact) — same source
- Sound card: use a good internal card; cheap USB dongles generally cannot decode ALE because "they do not have real 48kHz sampling"; the clock "must be accurate to within 15 Hz at 2500 Hz"; calibrate radio and sound card first. Newer radios with built-in USB audio need no interface. (MID, 2017) — [HFLINK hardware page](https://hflink.com/hardware/)
- IC-7200/7600: "When the USB port is used the radio CODEC can be selected as the ALE modem instead of the PC Sound Device". (OLD, exact) — [PC-ALE Radio Control Knowledge Base](https://www.qsl.net/w/w7lk/misc%20pdf%20files/Misc%20PDFs/PC-ALE_Radio_Control.pdf)
- FT-920 data port needs a +2125 Hz offset set in the radio because "the software will subtract 2125hz from the assigned channel frequency"; the operator must manually switch between DATA and voice. (OLD, exact) — same source
- Latency breaks scanning: "MARS-ALE stops scanning on the next (wrong) channel when an ALE signal is received at one channel per second." Flex staff: "The latency in Windows Audio is a well known issue." Users through Jan 2022: "Still the same delay."; Dec 2022: "Audio routing though the PC still has delay." (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20582933)
- RIGblaster-era advice: audio level control fully clockwise, VOX/AUTO switch on AUTO, "Don't use low impedance un-amplified speakers." Transmit at 30 W or less for linearity. (OLD) — [AA3EU HFLink PC-ALE page](https://www.qsl.net/aa3eu/HFLink%20PC-ALE.htm)
- PC-ALE modem tones are at 8000 Hz sample rate in the open implementations (gr-ale, openALE). — [dl3hc/openALE](https://github.com/dl3hc/openALE); [gr-ale](https://github.com/gat3way/gr-ale)

### Inferences
- A scanning receiver must stop on the channel where the call was heard; any audio pipeline delay comparable to the dwell time (1 s at 1 ch/sec, 200 ms at 5 ch/sec) makes the software stop on the wrong channel. Network-audio radios and virtual audio cables are the modern form of this problem, and the UI should surface measured audio latency or warn when dwell time is shorter than it.
- A setup wizard with live meters (RX level, ALC hint, PTT test button, clock-error check) would replace most of the prose in the 2009 knowledge base.
- No source describes a clock/time-sync requirement for 2G ALE; this is a selling point versus FT8/JS8-style modes and worth stating to hams.

### Gaps
- No user reports of USB audio dropouts or of specific Windows 10/11 audio problems with PC-ALE were found.
- The 15 Hz at 2500 Hz clock tolerance comes from HFLINK only; not cross-checked against the standard.
- No explicit primary-source statement that 2G ALE needs no time sync was captured; it is an inference from its absence in all setup material.

## What users explicitly wish the software did

### Takeaway
Explicit wishes found in open sources are few and SDR-centric: multi-channel simultaneous receive, network (non-CAT) radio control, Linux/headless operation, clearer setup instructions, and remote operation. Most other "wishes" have to be inferred from the workarounds documented above.

### Cited Findings
- Multi-receiver monitoring: "being able to concurrently monitor multiple frequencies/bands would be a an excellent capability." (K9BOO, Aug 2015, OLD) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Drop serial CAT for SDRs: "He could eliminate CAT too in addition to taking advantage of the multiple receivers." (Tim W4TME, FlexRadio, Aug 2015, OLD) — same thread
- Developer's own wishlist (N2CKH, May 2020, RECENT): TCP/IP and UDP radio control built on FLEX6000 requirements; Linux `.so` driver support for a "portable black box ALE modem/controller server" on Raspberry Pi; user-written radio drivers without compiling a Windows DLL. He noted he had never implemented "a dedicated radio TCP/IP port in PC-ALE" and does not own a Flex 6000. — [FlexRadio community](https://community.flexradio.com/discussion/8003100/pc-ale-mars-ale-dynamic-link-library-radio-dll-radio-framework-enhancement)
- Setup documentation: "where can I find set-up instructions" (KG5VK, Nov 2020); "Could I also get any setup instructions you may have?" (JGreen, May 2021). (RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Remote operation: "Does ION2G support remote Flex-6400/6600 using SmartLink?" (W4AFK, RECENT) — [FlexRadio community](https://community.flexradio.com/discussion/comment/20627991/)
- Undocumented SDR setup: ION2G docs say Flex radios "still require additional manipulation" without saying what. (N0VT, RECENT) — same thread
- ALE as a front end to Winlink: a net wants ALE to "try to establish a connection between two stations on each channel on the code plug, until it made a link", then carry on with normal Winlink. (Feb 2025, RECENT; paraphrase from fetch tool) — [Kentucky Winlink Net group](https://groups.google.com/g/kentucky-winlink-net/c/u3eAQTtJ1FU)
- Quiet scanning on the IC-7300: a reader wanted a quiet-relay scan mod for the IC-7300 for ALE use. (May 2020, RECENT) — [M0LMK blog comments](https://www.m0lmk.co.uk/2013/11/09/icom-ic-7200-qrs-mod/)
- Channel capacity and audio sensitivity: "My concerns about PC-ALE is the audio sensitivity and the limit of 100 freqs in each QRG file" (search snippet, unverified date/author). — [RadioReference thread](https://forums.radioreference.com/threads/mars-ale-vs-pc-ale.210197/)
- What newer tools chose to add, as evidence of demand: ION2G leads with a contacts directory, chat, propagation view and occupancy-aware channel choice; openALE adds a browser and mobile UI, LAN remote access, auto-relink, and GPS position reports. (RECENT) — [ion2g.app](https://ion2g.app/); [dl3hc/openALE](https://github.com/dl3hc/openALE)

### Inferences
Design implications for an amateur-oriented operator screen, derived from the findings above (not stated by users in these words):
- First-run wizard: callsign, radio (searchable real model names, auto-detect where possible), audio device with live level, PTT test, antenna/tuner capability, then a band-based channel pick. No fill-file hunting, no fixed install folder.
- Plain ham vocabulary with the ALE term alongside: "my callsign (ALE address)", "channel list (scan group)", "beacon (sounding)", "text message (AMD)", "call everyone (allcall)".
- Always-visible state in one line: scanning / listening on X / calling / linked with CALL on BAND, plus one obvious "hang up" control (PC-ALE splits this across an axe icon and a red telephone).
- Frequencies in kHz with band labels; heard-stations list with LQA/SNR per band as the main view (what ION2G calls propagation), since "who can I reach on which band right now" is the reason hams run ALE.
- Radio-safety panel: scan rate, relay/quiet-scan status, sounding schedule and power, with conservative defaults.
- Receive-only monitor mode needing no TX setup.
- Browser-based and remote-friendly, since remote stations and Linux/Raspberry Pi hosts are recurring requests.

### Gaps
- No feature-request list from the HFLink forum, the ION2G groups.io group, or the PC-ALE-DLL-RADIO groups.io group could be read; these are the richest untapped sources and need a logged-in reader.
- No Reddit, QRZ or eHam threads were retrieved, so the "gripes" picture is skewed toward Flex owners and toward documentation-implied problems.
- No YouTube setup-video comments were reviewed.
