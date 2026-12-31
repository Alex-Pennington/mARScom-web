# Amateur radio ALE: gripes, controversies and regulatory friction (as of Dec 2026)

**Read this first — how far each quote was verified.** Three verification levels are used below and tagged on every quote:

- **[V-full]** Page retrieved and read in full by me; quote is verbatim from the page text. (Applies to the 2007 digitalradio mail-archive posts and the HFLink sounding page.)
- **[V-extract]** Page retrieved, but the quote was pulled out by the fetch tool's summariser rather than read in raw form. Wording is very likely exact but short; surrounding context was not seen. (FlexRadio community, oh8stn.org, va3qr.ca, hflink.com/alehamradiousa, ARRL Part 97 text, ARRL news.)
- **[SNIPPET]** Quote comes only from a search-engine result snippet. The page itself could not be opened (groups.io returned HTTP 402, AR15.com and eHam returned 403, RadioReference returned empty content). Wording, author, callsign and date are **not confirmed**. Treat as leads, not as citable quotes, until someone opens the thread in a browser.

Sources I could not reach at all: Reddit (no threads surfaced in any search), QRZ forums (only index pages surfaced), eHam forums, groups.io hflink archive bodies, FCC ECFS, eCFR (redirected to an unblock page; Part 97 text taken from ARRL's copy instead). The absence of Reddit/QRZ material below is a retrieval gap, not evidence that such threads do not exist.

---

## 1. Sounding QRM: what other hams say, and how ALE users / HFLink respond

### Takeaway
The core complaint, on record since at least 2007, is that ALE soundings and scanning calls land on top of live QSOs because the station is effectively unattended and cannot recognise other modes; ALE proponents concede the point in part and answer with busy detection, hourly-only sounding, and confining repetitive sounding to one "Pilot Channel" per band inside the automatic sub-bands. Even HFLink's own leader described the "polite" voice-detect busy detector as "a royal pain in the rear end" on crowded ham bands, which is the design tension the product has to resolve.

### Cited Findings

**Older dispute (2007 peak), digitalradio Yahoo group thread "ALE QRM", 1 Oct 2007**

- The complaint, from a non-ALE operator mid-QSO — Rick KV9U, 1 Oct 2007 [V-full]: "I just got off the air on 30 meters with N5UNB a few seconds ago. He had called CQ on Olivia 16-500 and we had a nice QSO. About half way through it I noticed some ALE 141A centered across our live QSO. It may be that they could not hear the TX station, but I am sure they could hear me, assuming there was a live operator on the frequency." — [mail-archive msg13310](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13310.html)
- Immediate reaction from another list member — John Bradley VE5MU, 1 Oct 2007 [V-full]: "Hmmmmmmmmmmmmmm unattended soundings?" — [mail-archive msg13310](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13310.html)
- KV9U on HFLink's channel plan, 1 Oct 2007 [V-full]: "Later on I heard an eastern station calling the HFN, which must be the HFLink Network. This can not be an automatic station as it was outside the automatic subband." and "This frequency turns out to be Channel 21, which is one of the 40 HF \"channels\" that is claimed by the HFLink group." (Note the loaded word "claimed" — channelisation itself is a gripe.) — [mail-archive msg13310](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13310.html)
- An ALE user conceding the point — Andy O'Brien K3UK, 1 Oct 2007 [V-full]: "As Bonnie mentioned last week, ALE has no busy detect for none ALE signals. So yes, Soundings and certain other aspects of ALE cause QRM." — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- Same post, candid admission of walking away mid-call [V-full]: "Both scenarios are likely unattended. When I do this I am actually in the shack and usually need to make sure the SWR on all bands is \"good\" while I am calling. I am guilty of sometimes heading to the kitchen for a quick snack and arrive back at the shack to find that I have already transmitted on a couple of bands." — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- Same post, the ALE user's defence [V-full]: "However, what is the REAL difference between sending your callsign a few times via ALE , versus picking up the Mic and asking \"is this frequency in use\" ? I wonder if ALE soundings consisted of \"QRL? QRL ? de K3UK K3UK K3UK K \" and then stopped , would we object?" — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- Same post, how sounding was then described [V-full]: "Soundings: This now referred to as \"station ID\" by the HFLINK web site ... it simply sends the callsign \"this is K3UK\" for a 12 second period (approximately). It is likely that the station's ID will be sent , once, on all HF bands over a 5 minute period, usually once per hour" — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- The critic's rebuttal on duration — KV9U, 1 Oct 2007 [V-full]: "Unlike voice or CW, the 12 seconds (or whatever you have the parameter set to in the program), is quite a lengthy period of time. One partial solution would be to have a shorter QRL type of mode." — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- The hidden-station problem that busy detection cannot fix — KV9U [V-full]: "It is not 100%, of course, since the hidden station could be transmitting and you can not detect that station." — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)

**HFLink's response (Bonnie Crystal KQ6XA, posting as "expeditionradio"), "Busy Channel Detection", 1 Oct 2007**

- [V-full]: "Ham radio ALE operators are some of the few on HF who are actually using busy detection on a regular daily basis. These are in use with ALE for manual, semi-automatic, and automatic operation." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- Level 1 detector [V-full]: "The first, basic busy detection level for ALE, recognizes ALE signals and other digi or CW signals that are mostly sine waves within the active signal occupancy range of audio frequencies. This type of busy detect is always enabled on ALE systems, and cannot be turned off by the operator. ... It prevents sounding or calls on top of other signals. If a sounding or scanning call transmission is prevented by this detector, the ALE controller comes back to the channel and tries again a few minutes later." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- Level 2 detector [V-full]: "The second type of ALE busy detection is commonly known as \"channel occupancy check\", \"polite mode\", or \"voice detect\" and it detects signals that are voice-like within, above, and below the active signal occupancy range of audio frequencies. It is normally selectable on/off by the operator, and the listen time constant is long. It is good to enable it whenever a scanning call is being made." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- The usability cost, in the proponent's own words [V-full]: "As implemented in many ALE systems this super-polite detector tends to falsely prevent ALE transmissions very often. It can often be a royal pain in the rear end because of the close spacing between signals found on the ham bands." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- Note the direct contradiction inside one thread: K3UK says "ALE has no busy detect for none ALE signals" and attributes that to Bonnie; Bonnie replies that a basic detector is "always enabled" and catches "other digi or CW signals that are mostly sine waves". KV9U's Olivia QSO was nonetheless transmitted over. — [msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html); contradicted by [msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)

**HFLink's published "Ham-Friendly ALE" sounding guidelines (page copyright 2000–2008; no later revision date visible)** — all [V-full] from [hflink.com/sounding](http://www.hflink.com/sounding/)

- Definition, with the "not a beacon" argument built in: "In Amateur Radio ALE, a sounding is simply a 10 second ALE transmission of your callsign (station identification). A sounding is different from a beacon because the ALE station uses 2 way communications; and the ALE sounding transmission is part of a selective calling process ... The purpose of a sounding transmission is to establish communications with other stations in a net."
- "In the ham radio ALE network, there are Pilot Stations in different areas of the world that send soundings 24/7. This system transmits sounding only on the Pilot Channels in the automatic station sub-bands, and this strategy forms part of the basis of ham-friendly ALE."
- Guideline 1: "As an Amateur Radio Operator, you are responsible for all transmissions of your station."
- Guideline 2: "Before sending soundings, or any transmission, listen carefully to all your transmitting channels with your receiver. Avoid interference."
- Guideline 4: "Manual or attended soundings may be transmitted on any ALE channel, similar to CQ."
- Guideline 5: "For repetitive or scheduled sounding, program your ALE to sound only on the designated Pilot Channels marked PILOT in the Amateur Radio ALE Channel List, for your IARU/ITU Region, and within your license. There is one Pilot Channel per ham band in each Region."
- Guideline 6: "Program your ALE controller to use TWS Sound if possible."
- Guideline 7: "The optimum duration of a sounding transmission is approximately 10 to 15 seconds. Test and verify your sounding transmission duration with your watch. A sounding transmission should NEVER be longer than 30 seconds!"
- Guideline 8: "The optimum repetitive sounding on a channel is about once every 60 minutes. Please DO NOT sound repetitively on a channel more than 2 times per hour."
- Guideline 9: "The optimum scan rate is 1 or 2 channels per second. If you scan more than 10 channels, use 2 channels per second."
- Guideline 10: "Check your transmitter operation and antenna system SWR regularly on every channel in your scan group!"
- Guideline 11: "Take care in programming your ALE controller (software) and transceiver. Test it carefully and verify it for proper operation on a dummy load before connecting your antenna."
- Guideline 12: "Use the Polite or Voice Detect or Channel Occupancy Check or Busy Detect feature of your ALE controller."
- Startup behaviour: "Usually, if repetitive soundings are set, when the ALE controller or radio is first turned on then there is a delay of a few minutes before the first soundings are transmitted."

**Other leads**

- [SNIPPET] A groups.io hflink post is reported as saying Amateur Radio ALE standards "recommend repetitive sounding only within the international \"automatic sub-bands\"" — [groups.io hflink topic 99747637](https://groups.io/g/hflink/topic/99747637) (date and author not confirmed).
- [SNIPPET] An older forum post (Batlabs board; the search tool estimated "roughly 23 years old", i.e. c. 2003) is reported as advising that automatic sounding should only be enabled if the station is attended, and as relaying that ARRL officials thought ALE best kept to phone segments because of its bandwidth — [batboard.batlabs.com t=26881](https://batboard.batlabs.com/viewtopic.php?t=26881). Not opened; paraphrase only.
- [SNIPPET] There is a groups.io hflink thread titled "busy detector" (topic 71487688, c. 2020 by topic ID sequence) — content not retrievable — [groups.io](https://groups.io/g/hflink/topic/busy_detector/71487688).

### Inferences
- The three things non-ALE hams object to are distinct and each needs its own UI answer: (a) the transmitter fired with nobody listening, (b) a 10–15 s wideband burst is long compared with "QRL?", (c) the ALE group treats fixed channels as theirs. A product can address (a) and (b); (c) is cultural.
- HFLink's own guideline set is effectively a ready-made rule list for an amateur operator screen: hard cap on sounding duration (30 s), hard cap on repeats per channel (2/hour, default 60 min), repetitive sounding permitted only on channels flagged PILOT, distinct "manual/attended sound" action versus "scheduled sound", SWR-per-channel check, and a dummy-load test mode before going live.
- The "royal pain" quote says the opposite failure mode matters as much: a busy detector that blocks constantly gets switched off. The UI should show *why* a transmission was withheld (and what it heard), let the operator override per-call when attended, and never silently disable.
- K3UK's "kitchen snack" admission is the realistic operator behaviour: a scanning call across several bands keeps transmitting after the operator has stopped watching. An "operator present" dead-man/attendance concept, and a very visible "TRANSMITTING ON n OF m CHANNELS — ABORT" state, follow directly.
- The disagreement in the same thread about whether busy detect sees non-ALE signals suggests operators themselves do not know what their busy detector does. State it plainly on screen.

### Gaps
- No recent (2020–2026) third-party complaint about ALE sounding QRM was found. I could not tell whether that is because complaints have stopped (plausible given reported low activity, see section 3) or because QRZ/eHam/Reddit were unreachable.
- No QRZ.com, eHam forum or Reddit thread text was retrieved on this question.
- PC-ALE's actual current busy-detect implementation and defaults were not verified from PC-ALE documentation; only Bonnie Crystal's 2007 description is on record here.
- The HFLink sounding page carries a 2008 copyright; whether HFLink has updated the guidance since is unknown.

---

## 2. US FCC Part 97 and other regulators: what constrains ham ALE

### Takeaway
No FCC rule, order or enforcement letter that names ALE was found; the legality of amateur ALE rests on HFLink's reading of general Part 97 provisions, and critics have argued since 2007 that unattended sounding outside the §97.221(b) automatic sub-bands is not authorised and that sounding resembles a beacon, which may not be automatically controlled below 28 MHz. The one hard, verified rule change is the November 2023 Report and Order replacing the HF symbol-rate limit with a 2.8 kHz bandwidth limit, which removes the old baud-rate question for 2G ALE (125 baud, already compliant) and matters mainly for data modems used after linking.

### Cited Findings

**Rule text (from ARRL's copy of Part 97; eCFR could not be opened)** — all [V-extract] from [ARRL Part 97 text](https://www.arrl.org/part-97-text)

- §97.109(d): "When a station is being automatically controlled, the control operator need not be at the control point. Only stations specifically designated elsewhere in this part may be automatically controlled. Automatic control must cease upon notification by a Regional Director that the station is transmitting improperly or causing harmful interference to other stations. Automatic control must not be resumed without prior approval of the Regional Director."
- §97.221(a): "This rule section does not apply to an auxiliary station, a beacon station, a repeater station, an earth station, a space station, or a space telecommand station."
- §97.221(b): "A station may be automatically controlled while transmitting a RTTY or data emission on the 6 m or shorter wavelength bands and on the 28.120-28.189 MHz, 24.925-24.930 MHz, 21.090-21.100 MHz, 18.105-18.110 MHz, 14.0950-14.0995 MHz, 14.1005-14.112 MHz, 10.140-10.150 MHz, 7.100-7.105 MHz, or 3.585-3.600 MHz segments."
- §97.221(c): "Except for channels specified in §97.303(h), a station may be automatically controlled while transmitting a RTTY or data emission on any other frequency authorized for such emission types provided that: (1) The station is responding to interrogation by a station under local or remote control; (2) No transmission from the automatically controlled station occupies a bandwidth of more than 500 Hz."
- §97.203(d): "A beacon may be automatically controlled while it is transmitting on the 28.20-28.30 MHz, 50.06-50.08 MHz, 144.275-144.300 MHz, 222.05-222.06 MHz or 432.300-432.400 MHz segments, or on the 33 cm and shorter wavelength bands."
- §97.111(b), permitted one-way transmissions, includes: "(2) Brief transmissions necessary to establishing two-way communications with other stations;"
- §97.119(a): "Each amateur station, except a space station or telecommand station, must transmit its assigned call sign on its transmitting channel at the end of each communication, and at least every 10 minutes during a communication ... No station may transmit unidentified communications or signals, or transmit as the station call sign, any call sign not authorized to the station."
- §97.119(b)(3): identification may be "By a RTTY emission using a specified digital code when all or part of the communications are transmitted by a RTTY or data emission;"
- Beacon definition as quoted by a 2007 critic (§97.3(a)(9)): "An amateur station transmitting communications for the purposes of observation of propagation and reception or other related experimental activities." [V-full, as quoted in] [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)

**Consequences that follow directly from the rule text above**

- 2G ALE occupies roughly 2 kHz (HFLink: "an occupied bandwidth (-23dBc) of approximately 2kHz"; 8 tones 750–2500 Hz), so it cannot use the §97.221(c) 500 Hz allowance; an automatically controlled ALE transmission is confined to the §97.221(b) segments. — [HFLink ALE Ham Radio USA](http://hflink.com/alehamradiousa/) [V-extract]; [ARRL Part 97 text](https://www.arrl.org/part-97-text)
- The 60 m band has no entry in §97.221(b), and §97.221(c) expressly excludes "channels specified in §97.303(h)". — [ARRL Part 97 text](https://www.arrl.org/part-97-text)

**HFLink's stated legal position (page copyright 2000–2007, written under the old 300-baud rule)** — all [V-extract] from [hflink.com/alehamradiousa](http://hflink.com/alehamradiousa/)

- "Sounding is ALE jargon for \"Station ID\" and it is simply a 10 second transmission of the station ID (your callsign)."
- "Soundings enable ALE stations to meet station identification requirements."
- "An ALE \"Pilot Channel\" frequency exists within the automatic sub-band of each HF ham band."
- "The ALE (MIL-STD 188-141B or FED-STD-1045) signal is transmitted at 125 symbols per second."
- "Current FCC Rules in USA allow DATA modes up to 300 baud (300 symbols per second) in HF data subbands." (Now out of date — see 2023 R&O below.)
- For use in the phone sub-bands HFLink relies on the Part 97 phone definition: "Incidental tones for the purpose of selective calling or alerting or to control the level of a demodulated signal may also be considered phone." The page asserts USA hams can use ALE selective calling and alerting in the phone sub-bands and all ALE features in the data sub-bands.
- HFLink publishes a separate "Amateur Radio Callsign to ALE Address Standard Protocol" document (not opened) — [hflink.com PDF](http://hflink.com/standards/Amateur_Radio_Callsign_to_ALE_Address_Standard_Protocol.pdf)

**The critics' legal argument (2007)**

- Rick KV9U, 1 Oct 2007 [V-full]: "Unattended operation is considered illegal by the FCC here in the U.S. and this seems to be glossed over by the proponents of these kinds of automatic modes." — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- KV9U attributing statements to FCC enforcement counsel Riley Hollingsworth (second-hand; original FCC letter not located) [V-full]: "Mr. Hollingsworth has stated: \"Furthermore, \"automatic\" control does not mean \"unattended\" operation.\" and also \"Unattended operation is not authorized under the rules.\" And this is referring to repeater operation" — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- KV9U on the beacon parallel [V-full]: "But beacons are normally not legal under Part 97, below 28.0 MHz, even though an increasing number of stations are effectively operating as beacons if they are transmitting without a human operator present and are doing it for such things as propagation studies. ... This is exactly what PropNet and part of the time what ALE is doing, is it not?" — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- KV9U on what would be legal [V-full]: "If the control operator is present, then it is not automatically controlled and could be legal, as long as you listen before transmitting to insure the frequency is not in use." — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- KV9U said he had sent questions to the ARRL Regulatory Branch and intended to go to FCC enforcement [V-full]: "I have forwarded these questions to ARRL Regulatory Branch as of this morning, for their help in understanding why there seems to be a discrepancy between the rules and what is actually happening on the ham bands as of late." The outcome was not found. — [mail-archive msg13315](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html)
- Endorsement from a respected software author — Dave Bernstein AA6YQ (DXLab), 1 Oct 2007 [V-full]: "I believe that your analysis of part 97 is correct." — [mail-archive msg13320](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13320.html)
- [SNIPPET] A digitalradio groups.io post (undated in the result) is reported as saying its author queried the FCC and "they have no problem with ALE in the ham bands other than using it in a segment that allows for the amount of bandwidth required", plus station identification; the same post is reported as raising the worry that automatic sounding using the callsign as the ALE ID could be a problem because Part 97 requires ID by voice or CW. Unverified informal claim; and the "voice or CW" premise is contradicted by §97.119(b)(3) above. — [digitalradio.groups.io message 445](https://digitalradio.groups.io/g/main/message/445); cf. [ARRL Part 97 text](https://www.arrl.org/part-97-text)

**Symbol rate replaced by bandwidth limit (2023)**

- ARRL, 13 Nov 2023 [V-extract]: the FCC voted to "replace the baud rate limit on the amateur HF bands with a 2.8 kHz bandwidth limit." FCC: "a 2.8 kilohertz bandwidth limitation will allow for additional emissions currently prohibited under the baud rate limitations." Rules effective 30 days after Federal Register publication. — [ARRL news](https://www.arrl.org/news/arrl-hails-fcc-action-to-remove-symbol-rate-restrictions)
- The action is FCC 23-93, WT Docket 16-239 / RM-11708, adopted 13 Nov 2023; Federal Register publication 7 Dec 2023 (2023-26770). (From search-result summary of the FR document; I did not open the PDF.) — [Federal Register 2023-26770](https://govinfo.gov/content/pkg/FR-2023-12-07/pdf/2023-26770.pdf)
- A Further Notice in the same item proposes removing baud limits on 2200 m, 630 m and VHF/UHF. — [ARRL news](https://www.arrl.org/news/arrl-hails-fcc-action-to-remove-symbol-rate-restrictions) [V-extract]
- The ARRL article does not mention automatically controlled digital stations; nothing found indicates the 2023 order changed §97.221. — [ARRL news](https://www.arrl.org/news/arrl-hails-fcc-action-to-remove-symbol-rate-restrictions)

**Petitions touching automatic stations**

- RM-11831 (Ron Kolarik, 2019) sought to remove §97.221(c) and require openly decodable digital emissions; target was chiefly Winlink/Pactor ACDS, more than 600 comments filed; the ARRL Board later took a position limiting all ACDS regardless of bandwidth to the ACDS sub-bands. (Search-summary level; sources are advocacy documents from both sides. No final FCC disposition found.) — [IEEE Spectrum](https://spectrum.ieee.org/is-ham-radio-a-hobby-a-utilityor-both-a-battle-over-spectrum-heats-up); [KX4Z response collection](https://qsl.net/nf4rc/2019/RM11831Comments.pdf); [ARRL BoD counsel report July 2019](https://reflector.arrl.org/archives/list/arrl-odv@reflector.arrl.org/message/XY4OZ7RB6RS5L4ROMOFDRJCQ74RSZJUT/attachment/4/09ARRLBoDWashCounselRpt07_2019.pdf)
- [SNIPPET] In comments under an eHam article ("ARRL Sponsored Meeting Fails Consensus"), KQ6XA (HFLink's Bonnie Crystal) is reported as arguing that wide automated digital stations belong elsewhere, as pointing readers to RM-11831, and as suggesting ALE be confined to the ACDS segment to protect narrow modes from "sudden spectral \"explosions\" that are automatic in nature". If accurate, HFLink's leader sided with the restrictionists against Winlink-style wideband ACDS. Page returned 403; not verified. — [eHam article 43490](https://www.eham.net/article/43490)
- [SNIPPET] Same eHam piece is reported as saying ARRL's RM-11306 (bandwidth-based regulation, mid-2000s) was withdrawn after hostile comments. — [eHam article 43490](https://www.eham.net/article/43490)
- FCC DA 08-1082 (2008) denied a petition seeking to change automatic-control bandwidth/frequency rules; it does not address ALE by name (search-summary level). — [FCC DA 08-1082](https://docs.fcc.gov/public/attachments/DA-08-1082A1.pdf)
- HFLink's bandplans page links to a US band chart "with Automatic Sub -Bands", IARU Region 1/2/3 plans (Region 2 file dated 2008), an ARRL "Bandwidth-Based plan" proposal, and national plans for Europe, UK, Australia, NZ, Japan, Canada, South Africa, India; footer copyright runs 2000–2010. It contains no explanatory regulatory text. — [hflink.com/bandplans](https://hflink.com/bandplans/) [V-extract]

**Other countries**

- VA3QR (Canada, 25 Nov 2015) describes scanning 16 channels and using MARS-ALE via CFARS membership; the page states no Canadian sounding rule. — [va3qr.ca/ale](https://va3qr.ca/ale/) [V-extract]
- [SNIPPET] KQ6XA is reported as stating on hflink groups.io that "3G ALE is allowed in every country, for the international Amateur Radio Service" — unverified, and a sweeping claim. — [groups.io hflink topic 72527891](https://groups.io/g/hflink/topic/72527891)

### Inferences
- The legal status of unattended sounding has never been settled by the FCC in anything I could find; it is tolerated practice built on HFLink's interpretation. A cautious product should make the conservative reading the default: automatic (scheduled, operator-absent) transmission only on channels inside the §97.221(b) segments; everything else requires an attended/local-control state.
- Because 2G ALE is about 2 kHz wide, the §97.221(c) "responding to interrogation, 500 Hz" route is unavailable. That means an unattended ALE station **answering** a call outside the (b) segments is as questionable as one sounding there. The UI question is therefore not only "may I sound?" but "may this station auto-respond on this channel while unattended?"
- Useful per-channel attributes for a US amateur channel table: inside §97.221(b) segment (yes/no); RTTY/data vs phone segment; PILOT flag; licence-class privilege; 60 m (special, no automatic control). The scan list editor can then show which channels are eligible for scheduled sounding and auto-answer.
- Station identification: the self address should be the operator's actual call sign and the UI should refuse or loudly warn on a self address that is not a call sign (§97.119(a) forbids transmitting "any call sign not authorized to the station"). Net addresses and tactical addresses do not satisfy ID. After linking to voice, the 10-minute/end-of-communication ID obligation still applies; a reminder timer is cheap.
- The "sounding = station ID, not a beacon" argument is a proponent's framing. KV9U's beacon argument has not been answered by any regulator in the material found. The product should not print "this is legal" claims; it should state which rule a setting relates to and leave responsibility with the licensee (which is also HFLink guideline 1).
- §97.109(d) gives the FCC power to order automatic control to cease on interference. A persistent transmission log (time, channel, duration, reason, busy-detect result, operator-present flag) is the operator's evidence if challenged.
- Post-2023, a 2.8 kHz bandwidth figure is the relevant US HF data limit. Any wideband ALE/data waveform beyond that is off the table for amateur use on HF regardless of what the appliance can do for MARS.

### Gaps
- No FCC document, enforcement letter, or ARRL statement naming ALE or ALE sounding was found. The Hollingsworth quotes are second-hand and were about repeaters.
- Exact current text of §97.307(f) after the 2023 order, and the effective date, were not read from a primary source (eCFR blocked; ARRL page truncated before §97.307). Emission-designator treatment of 2G ALE (e.g. as J2D/F1D data vs incidental tones under phone) was not confirmed from primary text; only HFLink's reading is recorded.
- FCC ECFS comments mentioning ALE in RM-11306, RM-11708 or RM-11831 were not retrieved. Final disposition of RM-11831 not found.
- UK (Ofcom), Germany (BNetzA), Australia (ACMA) and Canada (ISED RBR-4): no rule text on unattended/automatic HF operation was retrieved. This whole sub-question is unanswered and needs a dedicated pass. Do not infer other-country rules from the US material.
- The digitalradio.groups.io "FCC has no problem with ALE" post could not be opened; date, author and what the FCC actually said are unknown.

---

## 3. Low activity: "nobody to call" versus reports of success

### Takeaway
The best available recent signal is negative: a late-2026 HFLink list exchange reportedly found only 5–6 stations reporting to hflink.net, with a list member answering that "ham ALE activity is down"; earlier (2020–2021) posts on the same list diagnose the cause as lack of a critical mass of stations on air round the clock. All of this is snippet-level evidence because the groups.io archive would not open.

### Cited Findings
- [SNIPPET] hflink groups.io, topic 122255861, dated by the search tool as "about six weeks ago" (i.e. roughly Nov 2026; exact date not confirmed): a member reported seeing only 5–6 stations reporting to hflink.net over a couple of weeks and asked whether it was technical or falling activity. Reported reply: "The answer is both: ham ALE activity is down and there was a server change at some point that caused older ION2G versions to fail to post. The server now requires https, but older ion2g used http." — [groups.io hflink topic 122255861](https://groups.io/g/hflink/topic/122255861)
- [SNIPPET] hflink groups.io, c. 2020–2021: "if you want a working ham ALE network there has to be a critical mass of stations that are on the air 7x24." — [groups.io hflink topic 71765136](https://groups.io/g/hflink/topic/trying_to_figure_this_out/71765136)
- [SNIPPET] hflink groups.io (search tool dated it "2016-era"; thread ID suggests 2020): "if you place an ALE call and no one ever answers (because there aren't enough stations on and listening) pretty soon you go somewhere else." — [groups.io hflink topic 71765136](https://groups.io/g/hflink/topic/trying_to_figure_this_out/71765136)
- [SNIPPET] RadioReference or AR15 forum (source page not pinned down): "I spent a year screwing around with PCALE and rarely made a good contact with it." — likely from [AR15 "HF SELCAL & ALE?"](https://www.ar15.com/forums/Outdoors/HF-SELCAL-and-ALE-/22-696702/) or [AR15 "ION2G ALE Software"](https://www.ar15.com/forums/Outdoors/ION2G-ALE-Software/22-702392/); attribution not confirmed.
- [SNIPPET] hflink groups.io thread titled "It Works --- Now What?" (topic 84592949, c. 2021): a poster asks "what do I do with this capability?"; a reply about family emergency comms says they "use the directory and have their radio call your radio. It just works." — [groups.io hflink topic 84592949](https://groups.io/g/hflink/topic/it_works_now_what/84592949)
- [SNIPPET] A Feb 2025 post on the Kentucky Winlink Net Google Group asks whether anyone has experience with ION2G for ALE; no replies visible in the snippet. — [Google Groups kentucky-winlink-net](https://groups.google.com/g/kentucky-winlink-net/c/u3eAQTtJ1FU)
- HFLink's site still asserts 24/7 Pilot Stations and points to "ALE Channel Zero for current status of each HFN Pilot Station"; I did not open the status page, so current pilot uptime is unknown. — [hflink.com/sounding](http://www.hflink.com/sounding/) [V-full]; [hflink.com/hfn](http://hflink.com/hfn/) (search summary)
- Stale-site evidence: HFLink pages carry copyright ranges ending 2007 (USA rules page), 2008 (sounding page), 2010 (bandplans page); the USA page still cites the 300-baud rule abolished in 2023; the Region 2 band plan linked is the 2008 edition. — [alehamradiousa](http://hflink.com/alehamradiousa/); [sounding](http://www.hflink.com/sounding/); [bandplans](https://hflink.com/bandplans/)
- Evidence of working stations (older): VA3QR, 25 Nov 2015 [V-extract]: "I regularly scan 16 channels at a rate of 2 channels per second." — [va3qr.ca/ale](https://va3qr.ca/ale/)
- Evidence of some newcomer interest: FlexRadio owners trying PC-ALE in Aug 2015 — "I'm very encouraged that other Flex 6000 series owners have had success." (Mark K9BOO) [V-extract] — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- An "ALE^Stat" reporting tool and a real-time activity map on hflink.net are described by OH8STN (18 Aug 2017), letting operators "report the ALE activity heard over RF". — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start) [V-extract]

### Inferences
- "It Works --- Now What?" as a thread title is the low-activity gripe in four words: setup succeeds, then there is no one to call and nothing obvious to do. The first screen after setup needs an answer: who has been heard recently, on which channel, and how long ago — and, when the answer is "nobody in 24 h", it should say so plainly rather than show an empty LQA table.
- The hflink.net reporting break (http vs https) shows the community's shared "who's on" picture depends on a single fragile web service. An amateur ALE screen should build its own heard list from RF and treat internet activity maps as optional.
- With 5–6 reporting stations, propagation-limited reach and no 24/7 critical mass, an individual call to a named station is likely to fail for reasons the operator cannot see. Failure messages should distinguish "no response on any channel" from "station never heard here" from "channel busy, withheld".
- Low activity cuts both ways for QRM: fewer soundings to annoy others, and less tolerance from neighbours for a band segment that sounds empty except for periodic robots.
- Small private groups (family, club, emcomm team) with a shared directory look like the use that actually works today, per the "radio call your radio. It just works." reply; design for small closed nets before the global HFN.

### Gaps
- Every activity quote here is snippet-level. Dates, authors and context are unconfirmed. The "November 2026" date is the search tool's estimate.
- No quantitative activity data (stations per day on hflink.net, pilot station uptime, hflink group membership or post-rate trend) was obtained.
- No explicit "I sounded for weeks and never linked" quote was found; the closest is the unattributed "spent a year screwing around with PCALE" snippet.
- No recent first-person success report (2022–2026) was found.

---

## 4. Community and culture gripes

### Takeaway
The verified complaints are about software and information, not personalities: PC-ALE is Windows-only, old, not being developed for SDRs, and the better-maintained MARS-ALE is licence-locked to MARS/CFARS/USCG Aux members; HFLink's information is voluminous, redundant and gated behind a group sign-up. I found no reliable sourced material on HFLink moderation disputes or "whacker" name-calling, so those remain unsubstantiated here.

### Cited Findings
- OH8STN (Julian), 18 Aug 2017 [V-extract]: "Getting started with ale can be a frustrating affair." — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- OH8STN, 18 Aug 2017 [V-extract]: "There's almost too much information on the net, much of it redundant." and, of HFLink's site, "In fact in some respects there's too much information there." — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- OH8STN on Windows-only PCALE [V-extract]: "an obvious obstacle & deal-breaker for some time." — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- OH8STN on having to join the (then Yahoo) group to get files [V-extract]: "yes yahoo by force sucks." — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- OH8STN's motive, which is also the "prepper" association in the user's own words [V-extract]: "Still there is so much potential for robust grid-down, group comms." (His blog is titled "Off Grid Ham Radio".) — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- Andy O'Brien K3UK, Aug 2015, on the PC-ALE developer and SDRs [V-extract]: "he does not anticipate any changes to PC-ALE that would take in to account the different capabilities of an SDR." — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Tim W4TME (FlexRadio employee), Aug 2015, in reply [V-extract]: "That is a shame." and "He could eliminate CAT too in addition to taking advantage of the multiple receivers." — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- MARS-ALE access [SNIPPET, from the n2ckh.com support site, which returned 503 on fetch]: "MARS-ALE for two-way communications is limited to MARS members only. Receive-only use of the tool needs no license." and MARS-ALE "is on a maintained software source path, but requires an Air Force MARS, Army MARS or USCG AUX call sign and validation in order to obtain a license file", while PC-ALE "is license free but is not on a maintained software source path." — [n2ckh.com MARS-ALE forum](http://www.n2ckh.com/MARS_ALE_FORUM/)
- VA3QR, 25 Nov 2015, prefers MARS-ALE and has it only because of CFARS membership (paraphrase) [V-extract] — [va3qr.ca/ale](https://va3qr.ca/ale/)
- [SNIPPET] One forum user reported preferring MARS-ALE over PC-ALE citing "the audio sensitivity and the limit of 100 freqs in each QRG file". — [RadioReference "MARS ALE vs. PC-ALE"](https://forums.radioreference.com/threads/mars-ale-vs-pc-ale.210197/)
- [SNIPPET] hflink groups.io: a member told another "you wasted your funds for MARS ALE by purchasing a 2G hardware ALE radio" — one member's opinion, context unknown. — [groups.io hflink](https://groups.io/g/hflink/topic/71870662)
- [SNIPPET] "PC-ALE only implements the older, less capable \"2G\" version of ALE." — source thread not pinned down; among [RadioReference PC-ALE threads](https://forums.radioreference.com/threads/pc-ale.225972/)
- HFLink's own terms, which bear on the "closed" perception [V-full]: "HFLINK group forum is a private group. Public archiving, forwarding, or open display on the internet of HFLINK group forum or messages is forbidden." and "Any external hyperlinks must only be to the main page of the HFLINK.COM website". — [hflink.com/sounding footer](http://www.hflink.com/sounding/)
- HFLink asserts trademarks over the network name [V-full]: "HFN and High Frequency Network are service marks and trademarks of HFpack, Inc." — [hflink.com/sounding footer](http://www.hflink.com/sounding/)
- Alternatives hams are pointed to: MULTIPSK's ALE mode; ION2G (ion2g.app); a groups.io effort building a DLL radio-control framework for PC-ALE/MARS-ALE with separate amateur and MARS-only lists; an SDR-ALE groups.io list. (Search-summary level.) — [FlexRadio DLL-RADIO post](https://community.flexradio.com/discussion/8003100/pc-ale-mars-ale-dynamic-link-library-radio-dll-radio-framework-enhancement); [SDR-ALE groups.io](https://groups.io/g/SDR-ALE)
- Where the conversation actually happens: several of the most substantive recent ham-ALE threads surfaced on AR15.com's ham radio forum (a firearms site), e.g. "ION2G ALE Software" and "HF SELCAL & ALE?", alongside JS8Call threads. — [AR15 ION2G thread](https://www.ar15.com/forums/outdoors/ION2G-ALE-Software/22-702392/); [AR15 SELCAL & ALE thread](https://www.ar15.com/forums/Outdoors/HF-SELCAL-and-ALE-/22-696702/)

### Inferences
- The ham without MARS credentials has been a second-class ALE citizen for fifteen-plus years: the maintained program is locked, the free one is frozen. An amateur-targeted front end on a maintained stack addresses the single most concrete, verified gripe in this section.
- HFLink's "forbidden to archive" forum policy plus mandatory group membership explains why documentation feels scattered and why outsiders rely on second-hand blog posts from 2015–2017. Self-contained in-product help (glossary, first-run walkthrough, channel plan with rule notes) removes the dependency.
- The audience overlap with off-grid/preparedness and firearms-forum communities is visible in where the threads live, but I found no sourced instance of other hams deriding ALE users as "whackers" or "preppers". Treat that perception as plausible, not demonstrated. The practical design implication is tone: an amateur screen that looks like a ham logging/digital-mode program rather than a tactical console will draw less of that reaction; that is my inference, not a finding.
- "HFN" and "High Frequency Network" are claimed as trademarks by HFpack Inc.; avoid using them as product feature names.

### Gaps
- No verifiable source on HFLink moderation or personality disputes. Nothing should be asserted about individuals on this point.
- No verified quotes calling ham ALE military cosplay / whackerism / prepper nonsense were found; Reddit, QRZ and eHam forum bodies were unreachable.
- "Closed-source PC-ALE" as an explicit complaint was not found in those words; what is documented is "not on a maintained software source path" (snippet) and the developer declining SDR changes (verified extract).
- AR15.com thread contents could not be opened (403), so the specific arguments there are known only through snippets in section 5.

---

## 5. "Why bother" arguments and the counter-arguments

### Takeaway
The sharpest "why bother" critique found comes from inside the ALE-interested community rather than from outsiders: ALE "just doesn't match up well with the way hams do radio" and is "for people who want HF radio to act like a telephone", with JS8Call offered as the easier, free alternative for selective calling. The counter-arguments on record are elegance, infrastructure independence, and "their radio calls your radio — it just works" for small groups. All quotes in this section are snippet-level.

### Cited Findings
- [SNIPPET] hflink groups.io, c. 2020: "ALE just doesn't match up well with the way hams do radio." Same poster reportedly adds that ALE works best when stations are within roughly 800 km, "where all the stations are usually within NVIS range of each other. Propagation is more consistent." — [groups.io hflink "active ALE and selcall users"](https://groups.io/g/hflink/topic/active_ale_and_selcall_users/69366796)
- [SNIPPET] hflink groups.io, c. 2020: "ALE does not work in the manner that hams like to do radio. ALE is really for people who want HF radio to act like a telephone." — [groups.io hflink](https://groups.io/g/hflink/topic/trying_to_figure_this_out/71765136)
- [SNIPPET] Same thread family, a positive note: "I like the elegance of ALE a lot." — [groups.io hflink](https://groups.io/g/hflink/topic/active_ale_and_selcall_users/69366796)
- [SNIPPET] AR15.com ham forum (date not confirmed; thread IDs suggest c. 2020–2023): "nearly impossible to achieve a high-performing ALE network with amateur radio equipment using amateur radio frequency allocations." — [AR15 "ION2G ALE Software"](https://www.ar15.com/forums/outdoors/ION2G-ALE-Software/22-702392/)
- [SNIPPET] AR15.com: "if you are going to camp on a single frequency waiting for SELCAL calls JS8Call might be a better solution." — [AR15 "HF SELCAL & ALE?"](https://www.ar15.com/forums/Outdoors/HF-SELCAL-and-ALE-/22-696702/)
- [SNIPPET] AR15.com: "JS8CALL is easier to setup and completely free." — [AR15 JS8Call thread](https://www.ar15.com/forums/Outdoors/JS8Call-Users/22-695810/)
- [SNIPPET] Counterweight on the alternative: a VarAC forum poster says of JS8Call "there seems to be limited activity (at least on 20 meters)", and an AR15 thread is titled "Anyone still doing JS8CALL?" — [VarAC forum](https://www.varac-hamradio.com/group/varac-hf-discussion-forum/discussion/9a5d7e99-cfab-4601-893c-07c0f855df66); [AR15](https://www.ar15.com/forums/outdoors/Anyone-still-doing-JS8CALL-/22-708472/)
- The pro-ALE rationale, verified: ALE is aimed at "providing rapid, reliable HF voice and messaging, despite unstable ionospheric propagation." (OH8STN, 18 Aug 2017) [V-extract] — [oh8stn.org](https://oh8stn.org/blog/2017/08/18/ale-automatic-link-establishment-start)
- The pro-ALE rationale that is simultaneously the anti-ALE jibe — VA3QR, 25 Nov 2015 [V-extract]: "ALE takes away the requirement to know about such things as atmospheric conditions, solar conditions." and his joke that ALE may "take all the fun out of HF communications." — [va3qr.ca/ale](https://va3qr.ca/ale/)
- Interoperability claim as HFLink states it (via search summary of an older digitalradio post quoting HFLink): "For the first time, the government regulatory agencies (FCC and NTIA) have authorized these stations to communicate with each other using ALE." — relates to a specific government-authorised interoperability exercise, not a standing permission. — [mail-archive msg13315 search summary](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13315.html) (I did not see this sentence in the page text I read; treat as unverified)
- Structural mismatch noted by SDR users (Aug 2015): PC-ALE scans one channel at a time when an SDR could watch all at once — "would be a an excellent capability for automatic link establishment." (K9BOO) [V-extract] — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)

### Inferences
- The "telephone" framing is the honest positioning: ALE's distinct value to a ham is selective calling and alerting into a voice (or data) link without a sked and without the internet. The screen should make "call a person and talk" the main path; LQA tables and propagation data are supporting detail. Presenting ALE as a propagation tool invites the "WSPR/PSKReporter/RBN already does that" reply.
- "Camp on one frequency → use JS8Call" implies ALE's only real differentiator over JS8Call heartbeat/selective-call is multi-band scanning plus voice hand-off. Those two should be front and centre.
- The 800 km / NVIS remark suggests regional nets on a few low-band channels are where ham ALE is reliable; a default scan list of 3–5 channels for a regional group is a better first-run experience than a 16–40 channel global list (which also lengthens call time; see section 6).
- VA3QR's "takes the fun out" quip is the cultural objection in miniature: hams value the skill ALE automates. Exposing the data (which channel won and why, LQA history) lets the operator learn from the automation instead of being hidden from it.

### Gaps
- No verified quotes found that specifically invoke FT8, Winlink/VARA, PSKReporter, WSPR, the Reverse Beacon Network or VOACAP as ALE replacements. Only JS8Call comparisons surfaced, and only as snippets.
- No verified ALE-user quote making the "interoperability with government/NGO stations" or "no internet dependence" argument in a debate; the pro side is represented mainly by blog rationale.
- No YouTube-comment or Reddit material retrieved.
- AR15.com and groups.io quotes need opening in a browser to confirm wording, author and date.

---

## 6. Operator-experience gripes

### Takeaway
Documented pain points are: confusing setup that needs "a bit of reading and some patience", sound-card and CAT fragility, missed soundings/calls when scanning too fast or when the scan fails to stop, transmitting on bands with bad SWR during a multi-band call, and not being at the radio when the call goes out. I found no sourced complaints specifically about ALE jargon (LQA, AMD, TWAS), false links, or alerting, so those remain hypotheses.

### Cited Findings
- VA3QR, 25 Nov 2015 [V-extract]: the software "will look a bit confusing" and "takes a bit of reading and some patience to setup properly." — [va3qr.ca/ale](https://va3qr.ca/ale/)
- VA3QR on scan rate versus missed traffic [V-extract]: "I'm trying to tweak things so that I can scan at a higher rate (5ch/s) but I find that I miss soundings at that speed." — [va3qr.ca/ale](https://va3qr.ca/ale/)
- VA3QR notes VOX keying "is strongly discouraged when using ALE due to the high speed keying that the standard requires." [V-extract] — [va3qr.ca/ale](https://va3qr.ca/ale/)
- HFLink's own guidance implies the same trade-off: "The optimum scan rate is 1 or 2 channels per second. If you scan more than 10 channels, use 2 channels per second." [V-full] — [hflink.com/sounding](http://www.hflink.com/sounding/)
- Call duration as the ALE user describes it — K3UK, 1 Oct 2007 [V-full]: an individual call "uses look-up tables to determine which band to start on , and moves up or down the bands until al link is found , or all bands have been tried once and the attempt is ended. This is a longer call, similar yo a voice station sending \"P5DX de K3UK\" for a 20-30 second period ." — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- Sounding sweep duration — K3UK [V-full]: the ID "will be sent , once, on all HF bands over a 5 minute period, usually once per hour". — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html)
- SWR/antenna risk during multi-band calls — K3UK [V-full]: "I am actually in the shack and usually need to make sure the SWR on all bands is \"good\" while I am calling." HFLink guideline 10 says the same. — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html); [hflink.com/sounding](http://www.hflink.com/sounding/)
- Radio-control breakage — Mark K9BOO, Aug 2015 [V-extract]: with PC-ALE driving a Flex 6000, "other functions appear unresponsive on the radio." and "I got some failure messages". A reply in the thread describes a common "missing .dat file" error (paraphrase). — [FlexRadio community](https://community.flexradio.com/discussion/6755304/has-anyone-used-pc-ale-automatic-link-establishment-software-with-a-6000-series-radio)
- Over-blocking by the polite detector — KQ6XA, 1 Oct 2007 [V-full]: "this super-polite detector tends to falsely prevent ALE transmissions very often." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- Retry behaviour after a blocked transmission — KQ6XA [V-full]: "the ALE controller comes back to the channel and tries again a few minutes later." — [mail-archive msg13321](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13321.html)
- [SNIPPET] RadioReference: the program "fails to stop scanning upon receiving an active frequency causing me to miss transmissions"; a reply suggested weak signal as the cause. — [RadioReference "PC-ALE Question..."](https://forums.radioreference.com/threads/pc-ale-question.46118/)
- [SNIPPET] RadioReference: strong ALE tones heard but "nothing is decoded"; "I have found the ALE to be picky about sounds cards." — [RadioReference "Pc-ale"](https://forums.radioreference.com/threads/pc-ale.225972/)
- [SNIPPET] One operator lists "PCALE software setup difficulty, complexity, and learning curve" as a major weakness for hams. — source thread not pinned down; among [digitalradio.groups.io PC-ALE and CAT control](https://digitalradio.groups.io/g/main/topic/pc_ale_and_cat_control/3924108)
- Setup hazard HFLink warns about [V-full]: "Test it carefully and verify it for proper operation on a dummy load before connecting your antenna." and "Test and verify your sounding transmission duration with your watch." — [hflink.com/sounding](http://www.hflink.com/sounding/)
- Jargon drift even among proponents: HFLink rebranded "sounding" as "station ID" (K3UK, 2007: "This now referred to as \"station ID\" by the HFLINK web site") while its sounding page still uses "sounding", "TWS Sound", "Pilot Channel", "scan group". — [mail-archive msg13311](https://www.mail-archive.com/digitalradio@yahoogroups.com/msg13311.html); [hflink.com/sounding](http://www.hflink.com/sounding/)

### Inferences
- Product must prevent: scheduled sounding off PILOT/automatic-sub-band channels; sounding longer than 30 s or more than twice an hour per channel; transmitting on a channel that has not passed an SWR/tune check; any unattended transmission where the rules need a present operator; a self address that is not the licensee's call sign.
- Product must warn about: scan lists long enough that a full scanning call exceeds a sensible on-air time (show the computed worst-case call duration — channels × dwell — before the operator presses Call); scan rate versus list length (missed-call risk); busy detector disabled; VOX keying; audio level / sound device problems (a clear "hearing tones but not decoding" diagnostic); operator-absent state with scheduled transmissions armed.
- Product must make easy: one-button manual "attended sound" (the CQ analogue); abort mid-call; seeing whether a call worked and why not, per channel; a missed-call list with time, caller, channel and signal quality, plus audible/visual alert and optional remote notification, since being away from the radio is normal; a dry-run/dummy-load mode that exercises the whole scan group without radiating; plain-language labels with the ALE term alongside (e.g. "Station ID burst (sounding)", "Signal history (LQA)", "Text note (AMD)", "My callsign (self address)", "Group call (net address)", "Signing off (TWAS)").
- The withheld-then-retry behaviour should be visible as a queue ("14.109 withheld: voice detected, retry 4 min") so the operator is never guessing whether the station transmitted.
- Since SDR owners in 2015 already asked for simultaneous multi-channel monitoring, a parallel-receive option (where hardware allows) would remove the scan-rate/missed-call trade-off entirely on receive.

### Gaps
- No sourced gripes found about: ALE jargon specifically (LQA, AMD, TWAS/TIS, net vs self address); not knowing whether a call worked; alarms/alerting; false links; linking on a poor channel when a better one existed. These came from the brief, not from evidence, and remain unvalidated.
- Long call times when scanning many channels: only described neutrally by an ALE user (K3UK); no complaint quote found.
- RadioReference thread bodies returned empty, so those snippet quotes lack author and date.
- Nothing recent (2020–2026) on ION2G's usability was retrieved beyond its existence and the hflink.net posting breakage.
