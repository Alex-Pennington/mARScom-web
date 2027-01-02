# Core captures

Every reply in these files is a raw reply of a real appliance-core. No reply is written by hand, in the files or in the specs that replay them.

- Source: mARScom-station `station-core/P` commit `637017c07a5432c77846fdc124ae89999e46cd9a`, tree `38c3b824234ce4bfd9a8be95d4d0403eea2424eb` (candidate 14, mARScom-apps `integ/c14-0101`).
- Program: `/scratch/marscom-c5/c14-0101/core-n/appliance-core`, sha256 `5baafa3796e26f1b2da3d18754b8013d9f3706eed387b9818bb0528b385b23eb`. It is the program the candidate-14 lead released, built from that tree. The recorder runs it read-only.
- Recorded 2027-01-02 UTC.
- Replaces the captures of core `fdf8b9b4db77` (2026-12-02).

## Re-record

```sh
python3 -I tests/fixtures/core-637017c07a54/record.py \
  /scratch/marscom-c5/c14-0101/core-n/appliance-core \
  "$src/src/appliance-core/tests/fixtures/services" "$scratch"
```

`$src` is `git -C station-core/P archive 637017c07a54 src/appliance-core` unpacked; the recorder takes only its `amateur.json` table. `$scratch` holds each run's throwaway store, a copy of that table and the core's log. The recorder starts the core once per capture, with the command lines in `record.py`, and writes `<name>.jsonl` beside it: one raw request line, then the raw reply line, in wire order, refusals included.

The request lines are in `requests/<name>.jsonl`. They are the calls of the earlier captures plus the two reads the screens make on every page, `settings_list` and `tx_state`, so the replay specs hold a true reply for each. A line that starts `#setup ` or `#setup-peer ` is sent to NCS-A or to the peer and answered, but is not recorded: it sets the link format for the pair to `plain`.

The recorder takes two set-up steps before the first request, as the operator would:

1. It releases EMCON on each station, in the operator's two steps (`emcon` with `on` `N`, which asks, then the same call with `prepare_id` and `confirm` `Y`). Every start of the core is in EMCON and sends nothing.
2. It sets `listen_only_without_call` to false in the copied amateur test table (see below), so the station works the service.

It waits 3 s after each `send_chat` and `net_callup` so that the next read sees the message after its simulated airtime.

The copy of the amateur table has its identity file unset, so the core uses the placeholder station name as the address, and `listen_only_without_call` false (set-up step 2). Every station call, operator sign and entry is a placeholder.

## Captures

| File | Core | Spec |
| --- | --- | --- |
| `net.jsonl` | `--loopback-pair NCS-A,STA-B --services-unlocked --controller-socket none`, API port 45420 | `e2e/net.spec.ts`, `e2e/editors-during-save.spec.ts`, `src/screens/net/net.test.tsx` |
| `chat-plain.jsonl` | loopback pair, API ports 45480-45481; the send addressed to NCS-A goes to the peer | `e2e/chat-plain.spec.ts` |
| `chat-plain-handoff.jsonl` | `--station NCS-A --link controller`, controller and SIS paths absent, API port 45482; the core writes the frame locally and reports `written` | `e2e/chat-plain.spec.ts` |
| `handoff.jsonl` | the same, API port 45422; a net call-up | `src/screens/net/net.test.tsx` |
| `duty-log.jsonl` | loopback pair, empty service directory, API port 45472 | `e2e/duty-log.spec.ts`, `e2e/editors-during-save.spec.ts` |
| `report-monthly.jsonl` | the same, API port 45476 | `e2e/monthly-report.spec.ts` |

`report-monthly.jsonl` holds the month of its recording as the default month; the spec reads it from the recording.

The net call-ups are sent with `service`, as the page sends them (`src/core/api.ts`, `net_callup`); the core requires it.
The call-up for the placeholder channel `CH01` is refused (a channel designator is 3 letters); the one for `ABC` and the one with only the service succeed.
