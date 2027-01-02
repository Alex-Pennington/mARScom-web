# Screen language of the operator's web page, examined against ASD-STE100

This is the evaluation for mARScom-web issue 10. It changes no screen text and no code.
The texts were read in candidate 14 (`c92dc82`). Some of them are different in older versions.

## 1. Result

1. The `ste` set is much nearer to the project's STE rules than the `en` set: 52 warnings against 843.
2. Some `ste` entries change the meaning. Correct these first (section 4).
3. The operator sees more than one name for one thing. The largest case is the OUTBOX screen.
4. The `ste` set says "the core" in 410 entries. The operator must know this internal word.
5. Core texts (errors, settings help) have no `ste` version. The guide has one, and it uses other screen names.

## 2. What was examined, and what was not

**Rules.** The ASD-STE100 specification and its dictionary are not available here. This document judges by the
rules as the project states them in `ste_check.py` (task #165; the script is in mARScom-audit
`harness/tools/`). It names no STE rule numbers and claims no approved words. Rules: an instruction has at most
20 words, another sentence at most 25, one instruction in one sentence, active voice, no `-ing` verb forms,
no semicolon, and a short list of refused words. One word for one meaning and warnings before the action are
judged by reading. Radio procedure words, prosigns and MIL-STD terms stay as they are.

**Texts.** Each language set has 4355 entries: 3580 screen texts, 391 key labels and 384 key help lines.
3523 entries (81 %) are the same in `en` and `ste`.

**Text ids.** `frame:text.x` is tag `x` in `lang/<en|ste>/new/frame.json`. `radio:keys.T.a.help` is the help
of action `a` in table `T`: `sheets/new/radio.json` for `en`, `lang/ste/new/radio.json` for `ste`.

**Check.** The script and the word lists (mARScom-station `tools/ste/`) were copied into one scratch folder
`D`. The command, run from the repository root, was `python3 -I -B D/ste_check.py --web . [--details]`.

| Warning | What it finds | `en` | `ste` |
|---|---|---:|---:|
| passive | a form of "be" and a past participle (a person must read it) | 387 | 41 |
| ing | a word that ends in `-ing` (a person must read it) | 240 | 3 |
| semicolon | a semicolon | 147 | 3 |
| multi | more than one instruction in one sentence | 53 | 3 |
| long | too many words in a sentence | 14 | 1 |
| not-approved | a word on the project's list | 2 | 1 |
| total | | 843 | 52 |

**Reading.** 530 different entries were read, chosen by rule:

- each 20th id in sorted order, from the 10th: 218 entries (40 of them differ between the sets);
- each entry that differs and has a word about transmit, send, EMCON, cancel, retry, tune, stop or PTT: 312;
- each entry where the two sets have a different number of negative words: 39.

**Core texts.** 369 error strings were taken from the calls `error_reply`, `err_reply`, `bad`, `err`, `fail`
and `refuse` in mARScom-apps `appliance/src`. Each 15th from the 6th was read: 25 strings. The OUTBOX names
were searched in all 47 guide pages and 47 STE cards.

**Not examined:** the running page (no browser), words written directly in `src/` outside the sheets, the
other entries of the sheets, most core strings, the tutorials, and the full ASD-STE100 dictionary.

## 3. Findings

### 3.1 Sentence length

The checker finds 14 long sentences in `en` and 1 in `ste`. This is not a large fault.

- `frame:text.step.attest.first_on_air` (both sets, 22 words): "Answer y only if you have checked, at the
  station, that the radio is on a dummy load or on its antenna."
- `frame:text.strip.counts.help` (`en`, 29 words). The `ste` entry splits it.

### 3.2 One instruction in one sentence

53 warnings in `en`, 3 in `ste`. Some of the `en` warnings are lists of what a screen can do.

- `frame:text.core.clash` (`en`): "Look again and do it once more".
- `frame:text.confirm.wait-emcon` (`en`): "turn EMCON off ({key:fkeys.emcon}), then press
  {key:msg-outbox.sendAgain} on the message there."

### 3.3 Active voice

387 warnings in `en`, 41 in `ste`. Many of the 41 give a state and can stay: "TX is locked", "The dummy load
is confirmed." The removal of the passive caused a larger fault: the text now names an actor, and the actor
is not always correct (section 4, items 7 and 8).

### 3.4 One word for one meaning

| Thing | Names that the operator sees |
|---|---|
| The OUTBOX screen | `en` "Waiting to send (OUTBOX)" (51 entries); `ste` "Messages to send (OUTBOX)" (50); guide "Out Box" and "Waiting to send" |
| The program that answers | "the core" (`en` 152 entries, `ste` 410), "the station", "the station program", "the station controller" |
| A permission to send alone | "standing grant" (`en` 18, `ste` 16), "standing permission", "All permissions to send" |
| To end a permission | `ste` has "Remove the grant" and also "revokes" |
| The state of a message | `ste` has "shows its condition" (`frame:text.confirm.result-claimed`) and "shows its state" (`frame:text.confirm.result-not-known`) |

- "send" also means "ask": `bbs:keys.guide.ask-send.help` (`ste`) is "Send the question in the box." The
  `en` entry is "Ask the question in the box."
- STE guide cards that say "Out Box": BBS-SETUP, KEYS, MSG-OUTBOX, MSG-REPORTS, MSG-SENDING, RESENDS.
  STE cards that say "Waiting to send": MSG-COMPOSE, MSG-VIEW, NET. No card says "Messages to send".

### 3.5 Words that the operator must know

- "the core". The project's own review (`operator/docs/ui-review/vocab.md`, row `core-word`) advises "station
  program" or "the station" in operating text. The `ste` set goes the other way.
- "y" as a thing: "The core asks the y again" (`frame:text.confirm.moved-line`, `ste`), "the station does
  your y now" (`frame:text.confirm.working`, `ste`).
- Program names in help lines: "compose_templates" (`compose:keys.compose.template.help`), "contract_rev"
  (`radio:text.tuner.no-rule7`), "docs/ldg-tuner.md, rule 3" (`radio:text.tuner.tune.line2`).

### 3.6 Warnings before the action

In the `ste` set, 50 key help lines speak of "asks first", "keys the radio" or "on the air". In 25 of them
these words are not in the first sentence. This count is by words, not a judgement of each line.

- `settings:keys.book.ale-call.help`: "This keys the radio." is the last sentence, after "Press
  {key:confirm.yes}."
- `msg:keys.msg-outbox.sendAgain.help`: "It goes on the air" comes after four sentences.
- Guide card MSG-OUTBOX (STE): the first CAUTION starts with how to cancel. The risk comes in its fourth
  sentence.

`frame:text.step.attest.first_on_air` is correct: it starts with "This keys the radio ON AIR."

### 3.7 Capitals and abbreviations

The `en` set has 231 different words in full capitals, and the `ste` set has 232. Most are screen ids,
procedure words and standard terms (ALE, EMCON, QSL, PTT, DTG): keep them. Capitals also give stress
("NOT", "ON", "OFF"). The entry read with "ZEE" (`bbs:text.bbs-field.zee_limit`) does not explain it. The help
pages were not searched for an explanation.

Lines that start with a bare key letter are hard to read: `radio:text.radio-keys-hint` is "h hold, r release,
H hold a window, c record." in both sets.

### 3.8 Texts from the core

- 275 entries in each set have a slot for a reason or an error (`{why}`, `{error}`, `{err}` or `{problem}`).
  The core's words go there unchanged, in English.
- The SETTINGS screen shows the core's help and warning for each setting (`src/screens/settings/parts.tsx`,
  `SettingDetail`). These have no `ste` version.
- 8 of the 25 error strings read are written for a program, for example "request must be one flat JSON
  object", "expect_store is real or training" and "give the folder that holds module.so". It was not checked
  which of them can reach the operator's page.
- Of the 369 strings, 19 have a semicolon and 1 has more than 25 words.

## 4. Differences between `en` and `ste` that change the meaning

In order of risk. "Proposed" is wording for the `ste` set.

| # | Text id | `en` | `ste` now | Fault | Proposed |
|---|---|---|---|---|---|
| 1 | `frame:text.strip.emcon.help-asked` | "Do not take the station as silent." | "The station is possibly not silent." | A warning became a remark | "Do not think that the station is silent." |
| 2 | `radio:keys.radio-SETTINGS.ale-off.help` | "Stop answering ALE calls to this station (asks first)." | "Do not answer ALE calls to this station. The core asks first." | Reads as an order to the operator | "This sets ALE answers to off. The station asks first." |
| 3 | `radio:keys.radio-SETTINGS.follow-on-off.help` | "Revoke automatic replies to AQC follow-on channel proposals." | "Do not let the station reply by itself to follow-on channel proposals." | Same fault; "AQC" is lost | "This removes the grant for automatic replies to AQC follow-on channel proposals." |
| 4 | `bbs:keys.resends.send-all.help` | "one question naming exactly which, the sends and this hour's room" | "One question names exactly which requests, the sends." | The hourly limit is lost; the sentence is broken | "One question gives the requests, the sends and the number of sends that this hour permits." |
| 5 | `msg:keys.msg-outbox.sendAgain.help` | "...if it got no frame ACK, failed, was cancelled..." | "The message got no frame ACK, it failed, you cancelled it..." | Conditions became facts about the message | "Use this for a message that got no frame ACK, failed, was cancelled, expired, is held, or is ready and not on the air." |
| 6 | `compose:text.compose-say-lists-loading`, `compose:text.compose-say-form-loading` | "nothing was sent" | "The core sends nothing." | Past became present: was it sent? | "Nothing was sent." |
| 7 | `frame:text.confirm.prepared-controller`, `frame:text.confirm.prepared-gale-key` | "it is keyed after your y" | "The core keys it after your y." | `frame:text.strip.gale-key.help` says that gale-key is the one program that keys | "The station keys it after your y." |
| 8 | `frame:text.fit.keying-no-key-ptt` | "no PTT line or CAT keying is set here" | "You set no PTT line or CAT key here." | Blames the operator; "CAT key" is not "CAT keying" | "This station has no PTT line or CAT keying set here." |
| 9 | `frame:text.confirm.emcon-during`, `frame:text.confirm.emcon-after` | "every standing grant is revoked" | "All permissions to send are removed." | Says more than the fact: the y is also a permission | "All standing grants are removed." |
| 10 | `msg:text.ask-release.line` | "goes back in Waiting to send (OUTBOX) to be sent" | "goes back in Messages to send (OUTBOX). The core sends it." | A certain send is promised | "{id} to {to} goes back in Messages to send (OUTBOX) to be sent. Press n to hold it again." |
| 11 | `msg:text.out-state-help-sent` | "delivery unconfirmed" | "The core does not confirm delivery" | "Not yet confirmed" became "never confirms" | "sent from this station. Delivery is not confirmed" |
| 12 | `bbs:text.bbs-acts.ron-refused`, `bbs:text.bbs-acts.ron-unread` | "routing not turned on" | "routing is off" | Does not say that the command failed | "routing was not set to on" |

Fault 7 has the same form in "The core transmits nothing" (7 `ste` entries say "the core keys" or "the core
transmits"). The `en` set has 34 entries with "nothing is (or was) sent, transmitted or keyed". The `ste`
set has none of that form, and 31 entries say that the core sends, transmits or keys nothing. That is a
smaller claim: it speaks of one program, not of the station.

## 5. Recommendations, in order of value

"Owner" marks a decision that the owner must make.

1. **Correct the 12 differences of section 4.** Files: `lang/ste/new/{frame,radio,bbs,msg,compose}.json`.
2. **Use one name for the OUTBOX screen** in both sets, the guide and the STE cards. Proposed: "Waiting to
   send (OUTBOX)", kept as a technical name although "Waiting" ends in `-ing`. Files: `lang/ste/new/*.json`,
   mARScom-apps `guide/` and `guide/ste/`, and their copies in `src/core/core-guide/`. **Owner.**
3. **Replace "the core" in operating screens** with "the station". Keep "Nothing is sent." where no actor
   must be named. Example, `radio:keys.radio-SETTINGS.emcon-on.help`: "Turn radio silence (EMCON) on. Nothing
   is sent. Each standing grant is removed. The station asks first." Files: `lang/ste/new/*.json`. **Owner**,
   because it accepts some passive sentences.
4. **Put the risk first** in help lines and cautions. `settings:keys.book.ale-call.help`: "This keys the
   radio. Pick the channel, then answer the question with {key:confirm.yes}."
   `msg:keys.msg-outbox.sendAgain.help`: start with "This sends on the air."
5. **Use one term for each permission and state**: "standing grant", "remove", "state". Replace "Send the
   question" with "Ask the question" (`bbs:keys.guide.ask-send.help`).
6. **Remove program names from help lines.** `compose:keys.compose.template.help`: "Pick the kind of message
   (the template)." Move the rule document names of section 3.5 out of the operator's line.
7. **Decide if the `en` set must follow the STE rules.** If yes, start with the semicolons (147) and the
   sentences with more than one instruction (53). If no, record that `en` is plain English only. **Owner.**
8. **Decide how core texts get STE.** The contract gives a language to guide requests. This evaluation found
   none for errors or settings help. A contract change is necessary for that. **Owner.**
9. **Have a person who knows ASD-STE100 read the `ste` set** with the dictionary. The check here cannot do
   this. **Owner.**
