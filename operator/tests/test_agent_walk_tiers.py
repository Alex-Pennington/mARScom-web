"""tools/agent_walk.py's T2 and T3 on Gangleri and Har, without either station: the on-air refusal
outside gale-roundtrip.service, the read-only dummy-load check (exit 2), the named preflight
checks, RESTORE through a failure, SIGINT and SIGTERM, the home step's three keys, the summary writer,
and what t3 hands the round trip's T3 test (GALE_A_RELAY, GALE_B_RELAY).

  python3 -I tests/test_agent_walk_tiers.py

No browser, no station and no ssh: every station link is faked, and a fake that is not set up fails
loudly. Every call here is made up (Q prefixes are never issued); no real call, frequency or serial is
in this file.
"""
import io
import json
import os
import re
import signal
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock
from contextlib import redirect_stderr, redirect_stdout

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "tools"))

import agent_walk as aw  # noqa: E402
import gale_sheet  # noqa: E402

MID = "ab" * 32
W = gale_sheet.words   # a stand-in screen draws the default profile's words, as a kiosk does
LAYER_TAG = {"Operate": "layer.operate", "Station setup": "layer.station"}


def frame_screen(sid, layer, els=(), lines=()):
    """A stand-in kiosk screen as TEXT_JS reads one: its lines, then [tags] with the frame's screen-id and layer badge
    (the entry layer draws), then els."""
    tag = LAYER_TAG.get(layer)
    words = W(tag) if tag else layer
    text = f"{sid}\n{words}\n" + "".join(f"{x}\n" for x in lines)
    return text + aw.tags_text([{"tid": "screen-id", "text": sid}, {"tid": "layer", "id": tag or "", "text": words}]
                               + list(els))


def question_els(question, lines=(), question_id=""):
    """A question's elements (confirm/ConfirmPanel.tsx): its lines, its question, and its No."""
    return ([{"tid": "confirm-line", "in": "confirm", "text": x} for x in lines]
            + [{"tid": "confirm-question", "id": question_id, "in": "confirm", "text": question},
               {"tid": "confirm-no", "in": "confirm", "text": "N No (default)"}])   # the walker reads it by its testid


def setUpModule():
    config = mock.patch("deploy_station.station_config",
                        return_value={"store": "gangleri:fixture", "worker_host": "worker.example.invalid"})
    config.start()
    unittest.addModuleCleanup(config.stop)


class T0CheckList(unittest.TestCase):
    def test_runs_ale_leg_tests(self):
        self.assertIn(([sys.executable, "-I", "tests/test_ale_leg.py"], aw.REPO),
                      [(argv, cwd) for _, argv, cwd in aw.T0_CHECKS])

    def test_runs_test_menu_tests(self):
        """Choice 6's call lists live in tests/test_test_menu.py; without it in T0 a step added to
        scripts/test-menu.sh leaves them stale unseen."""
        self.assertIn(([sys.executable, "-I", "tests/test_test_menu.py"], aw.REPO),
                      [(argv, cwd) for _, argv, cwd in aw.T0_CHECKS])

    def test_runs_deploy_station_tests(self):
        """The station maps' file lists are checked against git ls-files by tests/test_deploy_station.py;
        without it in T0 a spec added to e2e-roundtrip/ drifts out of gangleri.map unseen."""
        self.assertIn(([sys.executable, "-I", "tests/test_deploy_station.py"], aw.REPO),
                      [(argv, cwd) for _, argv, cwd in aw.T0_CHECKS])


class FakeIO:
    """A station's links: the controller's status and host reads. It answers no core call."""

    def __init__(self, station, served=None, logdir=None, ctl=None, host=None, manifest=None):
        self.station, self.served = station, served
        self._ctl, self._host, self._man = ctl or {}, host or {}, manifest
        self.kiosk, self.port, self.closed, self.reqs = f"/fake/{station}-kiosk.sock", 47000 + len(station), False, []

    def open(self):
        pass

    def ctl_status(self):
        return self._ctl

    def ctl_call(self, req):
        if req["cmd"] == "frontend":   # the radio's front end, as the station sets it unless a test says otherwise
            return getattr(self, "_ctl_calls", {}).get("frontend", {"ok": True, "vfo": "A", "checked": 13, "written": []})
        return self._ctl

    def host(self, name):
        return 0, self._host.get(name, "")

    def munin(self, name):
        return self._host.get(name)

    def manifest(self):
        return self._man

    def close(self):
        self.closed = True


class PairKept(unittest.TestCase):
    """Two checks of run_t2/run_t3 that read no core: the summary text and the T3 spec's title."""

    def test_a_not_applicable_check_is_never_a_pass_and_stays_in_the_summary(self):
        s = {"result": "pass", "suite": "x", "tier": "T2", "run_id": "r", "phases": [{"name": "PREFLIGHT", "result": "pass",
             "seconds": 0, "steps": [aw._step("ok", "pass", 0, [], "har")] * 60 +
             [aw._step("recorded", aw.NOT_APPLICABLE, 0, ["NOT APPLICABLE: switched off"], "har")]}]}
        self.assertIn("har recorded: NOT APPLICABLE: switched off", aw.summary_text(s))

    def test_the_grep_names_exactly_the_t3_test(self):
        with open(os.path.join(aw.GALE_WEB, "e2e-roundtrip", "roundtrip.spec.ts"), encoding="utf-8") as f:
            titles = [ln.split("'")[1] for ln in f if ln.startswith("test(") and "'" in ln.split("(")[1][:2]]
        hits = [t for t in titles if aw.T3_TEST in t]
        self.assertEqual(len(hits), 1, titles)
        self.assertTrue(hits[0].startswith("T3:"))


class Reworded(unittest.TestCase):
    """Issue #139: the walker reads gale-web's screens by tag (design point 9), so a sheet that rewords what it reads
    leaves it recognising each screen. The entries reworded here are ones the walker once matched by their English
    words: the layer badge, SETTINGS' ALE answers line, and MAIN's ALE link line. The stand-in kiosk draws the
    reworded sheet's words, and writes TEXT_JS's [tags] section itself."""
    REWORD = {"layer.operate": "Operating", "layer.station": "Station set-up", "settings-ale.before": "Answer ALE calls: ",
              "main-ale-up.lead": "ALE link established", "main-ale-role.caller": "called from here"}
    PEER = "TESTB1"

    def setUp(self):
        import shutil
        self.web = tempfile.mkdtemp(dir=os.environ.get("TMPDIR") or None)
        self.addCleanup(shutil.rmtree, self.web, True)
        shutil.copytree(os.path.join(gale_sheet.WEB, "sheets"), os.path.join(self.web, "sheets"))
        shutil.copytree(os.path.join(gale_sheet.WEB, "lang"), os.path.join(self.web, "lang"))
        os.makedirs(os.path.join(self.web, "src"))
        shutil.copy(os.path.join(gale_sheet.WEB, "src", "sheet.ts"), os.path.join(self.web, "src", "sheet.ts"))
        done = set()
        for path in sorted(__import__("glob").glob(os.path.join(self.web, "lang", "en", "*", "*.json"))):
            with open(path, encoding="utf-8") as f:
                doc = json.load(f)
            hit = [t for t in self.REWORD if t in doc.get("text", {})]
            for t in hit:
                self.assertNotEqual(doc["text"][t], self.REWORD[t])
                doc["text"][t] = self.REWORD[t]
                done.add((os.path.basename(os.path.dirname(path)), t))
            if hit:
                with open(path, "w", encoding="utf-8") as f:
                    json.dump(doc, f)
        self.assertEqual(len(done), len(self.REWORD), "each entry reworded")
        old = gale_sheet.WEB
        self.addCleanup(setattr, gale_sheet, "WEB", old)
        gale_sheet.WEB = self.web   # the walker's sheet is the one the kiosk draws: deploy packs them together
        if hasattr(aw, "_REFUSALS"):
            self.addCleanup(aw._REFUSALS.clear)
            aw._REFUSALS.clear()
        for name, value in (("ARM_S", 0), ("ALE_LINE_S", 1)):
            self.addCleanup(setattr, aw, name, getattr(aw, name))
            setattr(aw, name, value)

    def w(self, tag, slots=None):
        return gale_sheet.words(tag, slots, web=self.web)

    class Kiosk:
        """MAIN and SETTINGS (frame/parts.tsx, parity/Settings.tsx, screens/main/link.ts) and the core's steps."""

        def __init__(self, t, screen="MAIN", layer="station"):
            self.t, self.screen, self.layer, self.station, self.pressed = t, screen, layer, "har", []

        def api(self, req):
            assert req["cmd"] == "steps", req
            return {"ok": True, "steps": {"ale_answer": {"ok": True, "applies": True}}}

        def do(self, req):
            if req["op"] == "keys":
                k = req["keys"][0]
                self.pressed.append(k)
                if k == "F8":
                    self.layer = "operate" if self.layer == "station" else "station"
                elif k == "F10":
                    self.screen = "MAIN"
                elif k == "x" and self.screen == "MAIN" and self.layer == "station":
                    self.screen = "SETTINGS"
                return {}
            return {"text": self.text()}

        def text(self):
            w, peer = self.t.w, self.t.PEER
            layer = f"layer.{self.layer}"
            els = [("screen-id", "", "", self.screen), ("layer", layer, "", w(layer))]
            if self.screen == "SETTINGS":
                line = w("settings-ale.before") + w("settings-ale.on") + w("settings-ale.after.off")
                els += [("settings-ale", "", "", line), ("", "settings-ale.on", "settings-ale", w("settings-ale.on"))]
            else:
                line = w("main-ale-up", {"lead": w("main-ale-up.lead"), "peer": peer, "role": w("main-ale-role.caller"),
                                         "where": w("main-ale-where", {"channel": "N1", "service": "svc"}),
                                         "since": w("main-ale-up.since", {"time": "15:00:10Z"})})
                els.append(("main-ale-up", "main-ale-up", "main-ale", line))
            lines = [x[3] for x in els]
            tags = ["  " + json.dumps({"t": tid, "x": tag, "in": parent, "row": "", "rid": None, "st": None, "sel": False,
                                       "s": words}) for tid, tag, parent, words in els]
            return "\n".join(lines + ["[tags]"] + tags) + "\n"

    def test_the_layer_badge_reworded_still_brings_the_kiosk_home(self):
        k = self.Kiosk(self, screen="SETTINGS", layer="station")
        self.assertIn(self.REWORD["layer.station"], k.text())
        self.assertEqual(aw.go_home(k), ["F10", "F8"])
        self.assertEqual((k.screen, k.layer), ("MAIN", "operate"))

    def test_the_ale_answers_line_reworded_still_reads_on(self):
        k = self.Kiosk(self, layer="operate")
        got, keys = aw.ale_answers_walk(k, k)
        self.assertEqual(got, "ON")
        self.assertEqual(keys, ["F8", "F10", "x", "F10", "F8"])

    def test_main_s_link_line_reworded_still_reads_the_link_up(self):
        k = self.Kiosk(self, layer="operate")
        shown, line, keys = aw.main_link_walk(k, k, "up", self.PEER, "this station called", cap_s=1)
        self.assertIn(self.REWORD["main-ale-up.lead"], line)
        self.assertEqual((shown["state"], shown["peer"], shown["role"], shown["channel"], shown["service"]),
                         ("up", self.PEER, "this station called", "N1", "svc"))
        self.assertEqual(keys, [])


class AleLine(unittest.TestCase):
    def test_the_ale_answers_line_reads_by_the_entry_its_word_draws(self):
        """SETTINGS' ALE answers line (parity/Settings.tsx settings-ale) is read by the entry its state word names
        (settings-ale.on or .off), in either profile's words, as 'ON' or 'off'; no line reads None."""
        for p in gale_sheet.profiles():
            for tag, want in (("settings-ale.on", "ON"), ("settings-ale.off", "off")):
                word = gale_sheet.words(tag, profile=p)
                els = [{"tid": "settings-ale", "text": gale_sheet.words("settings-ale.before", profile=p) + word},
                       {"tid": "", "id": tag, "in": "settings-ale", "text": word}]
                self.assertEqual(aw.ale_line(frame_screen("SETTINGS", "Station setup", els)), want, (p, tag))
        self.assertIsNone(aw.ale_line(frame_screen("SETTINGS", "Station setup")))
        # The same words in the radio silence line are not the ALE answers line.
        other = [{"tid": "", "id": "settings-emcon.on", "in": "settings-emcon", "text": W("settings-emcon.on")}]
        self.assertIsNone(aw.ale_line(frame_screen("SETTINGS", "Station setup", other)))


class Groups(unittest.TestCase):
    """_check runs its command in a group of its own: an interrupt stops what it started, too."""

    def test_an_interrupt_stops_the_grandchildren(self):
        tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR"))
        self.addCleanup(tmp.cleanup)
        pidf = os.path.join(tmp.name, "pid")

        def interrupt(_sig, _frame):                 # as t3's handler: SIGTERM becomes an interrupt
            raise KeyboardInterrupt
        self.addCleanup(signal.signal, signal.SIGTERM, signal.signal(signal.SIGTERM, interrupt))
        t = threading.Timer(1.0, lambda: os.kill(os.getpid(), signal.SIGTERM))
        t.start()
        with self.assertRaises(KeyboardInterrupt):
            aw._run_group(["bash", "-c", f"sleep 60 & echo $! > {pidf}; wait"], tmp.name, timeout=30)
        with open(pidf, encoding="utf-8") as f:
            pid = int(f.read())
        time.sleep(0.2)
        with self.assertRaises(ProcessLookupError, msg="the grandchild still runs"):
            os.kill(pid, 0)

    def test_a_command_s_output_and_exit(self):
        self.assertEqual(aw._run_group(["bash", "-c", "echo hi; exit 3"], ROOT), (3, "hi\n"))


class Home(unittest.TestCase):
    """The home step: Escape on a question, F10 off MAIN, F8 to Operate; never y, Enter or a letter."""

    class Kiosk:
        def __init__(self, screen, layer, question=False, stuck=False):
            self.screen, self.layer, self.question, self.stuck, self.pressed = screen, layer, question, stuck, []

        def text(self):
            return frame_screen(self.screen, self.layer, question_els("Dummy load confirmed?") if self.question else ())

        def do(self, req):
            if req["op"] in ("peek", "text"):
                return {"text": self.text()}
            k = req["keys"][0]
            self.pressed.append(k)
            assert k in ("Escape", "F10", "F8"), k
            if self.stuck:
                return {}
            if self.question:
                if k not in ("F10", "F8"):
                    self.question = False
            elif k == "F10":
                self.screen = "MAIN"
            elif k == "F8":
                self.layer = "Operate" if self.layer == "Station setup" else "Station setup"
            return {}

    def test_from_steps_with_a_question_open(self):
        k = self.Kiosk("STEPS", "Station setup", question=True)
        self.assertEqual(aw.go_home(k), ["Escape", "F10", "F8"])
        self.assertEqual((k.screen, k.layer, k.question), ("MAIN", "Operate", False))
        self.assertNotIn("y", k.pressed)

    def test_from_steps(self):
        self.assertEqual(aw.go_home(self.Kiosk("STEPS", "Station setup")), ["F10", "F8"])

    def test_already_home_presses_nothing(self):
        self.assertEqual(aw.go_home(self.Kiosk("MAIN", "Operate")), [])

    def test_a_screen_that_will_not_come_home_is_named(self):
        with self.assertRaises(aw.DriverError) as e:
            aw.go_home(self.Kiosk("STEPS", "Station setup", stuck=True), cap_s=1)
        self.assertIn("did not come home to MAIN, Operate", str(e.exception))
        self.assertIn("stayed on STEPS", str(e.exception))

    def test_the_kiosk_driver_sends_only_the_relay_s_two_calls(self):
        sent = []

        class Cdp:
            def eval(self, expr, **kw):
                sent.append("Runtime.evaluate")
                return frame_screen("STEPS", "Station setup") if len(sent) < 3 else frame_screen("MAIN", "Operate")

            def call(self, method, params=None, **kw):
                sent.append(method)
                return {}
        drv = aw.KioskHome(Cdp())
        aw.go_home(drv)
        self.assertEqual(set(sent), {"Runtime.evaluate", "Input.dispatchKeyEvent"})
        with open(os.path.join(aw.GALE_WEB, "kiosk", "gale-kiosk-walk-relay"), encoding="utf-8") as f:
            relay = f.read()
        for m in set(sent):
            self.assertIn(f"'{m}'", relay, "the relay lets it through")


class Ready(unittest.TestCase):
    def test_no_key_before_the_page_is_linked(self):
        class Cdp:
            def __init__(self, links):
                self.links, self.calls = list(links), []

            def eval(self, expr, **kw):
                return self.links.pop(0) if len(self.links) > 1 else self.links[0]

            def call(self, method, params=None, **kw):
                self.calls.append(method)
        c = Cdp(["down", None, "up"])
        aw.kiosk_ready(c, timeout=5)
        with self.assertRaises(aw.DriverError) as e:
            aw.kiosk_ready(Cdp(["down"]), timeout=0.5)
        self.assertIn("not linked to the core (link down)", str(e.exception))
        self.assertEqual(c.calls, [])


class PickServices(unittest.TestCase):
    """T3's SETUP and RESTORE on station A, the stage 3 suite's services walks ported (8e50bab:
    stage3-services-amateur.walk and stage3-services-restore.walk). Made-up services."""

    ROWS = [("alpha", "ALPHA"), ("bravo", "BRAVO")]
    OLD_WALK_KEYS = ["F8", "F10", "x", "s", "Home", "Space", "Ctrl+Enter", "y", "F10", "F8"]

    def test_the_walk_reads_entries_every_profile_draws(self):
        # The walk reads the editor by tag (design point 9): each entry it names is in each profile's sheet, so a
        # kiosk in either profile draws it. The words are the sheet's own, and the walk never writes them.
        for profile in gale_sheet.profiles():
            table = gale_sheet.text_table(profile)
            for tag in (aw.EDITOR_PICKED, aw.SET_ASKS[0], aw.TURNED["off"], aw.TURNED["on"], aw.PICKED, aw.NOT_PICKED,
                        "layer.operate", "layer.station"):
                self.assertIn(tag, table, profile)
            for tag in aw.TURNED.values():
                self.assertIn("{names}", table[tag], (profile, tag))
        with open(os.path.join(aw.GALE_WEB, "src", "confirm", "protected.ts"), encoding="utf-8") as f:
            arm = int(re.search(r"ARM_MS = (\d+)", f.read()).group(1))
        self.assertGreater(aw.ARM_S * 1000, arm)


class PairService(unittest.TestCase):
    """t1's loopback pair works the one table that is worked, sends and needs no identity file."""

    def tables(self, *specs):
        d = tempfile.mkdtemp(dir=os.environ.get("TMPDIR") or None)
        self.addCleanup(__import__("shutil").rmtree, d, True)
        for name, worked, transmit, ident in specs:
            with open(os.path.join(d, f"{name}.json"), "w", encoding="utf-8") as f:
                json.dump({"service": name, "worked": worked, "transmit": transmit, "keying": {"identity_file": ident}}, f)
        with open(os.path.join(d, "README.md"), "w", encoding="utf-8") as f:
            f.write("not a table\n")
        return d

    def test_the_table_without_an_identity_file(self):
        self.assertEqual(aw.pair_service(self.tables(("alpha", True, True, "alpha/own.txt"), ("bravo", True, True, None))), "bravo")

    def test_none_or_two_is_a_command_line_error(self):
        for specs in ([("alpha", True, True, "a.txt")], [("alpha", True, True, None), ("bravo", True, True, None)],
                      [("alpha", False, True, None)], [("alpha", True, False, None)]):
            with self.assertRaises(aw.WalkError):
                aw.pair_service(self.tables(*specs))

    def test_the_core_s_own_fixtures_give_one(self):
        d = os.environ.get("GALE_CORE_SERVICES")
        if not d or not os.path.isdir(d):
            self.skipTest("GALE_CORE_SERVICES is not set")
        self.assertTrue(aw.pair_service(d))


class Summary(unittest.TestCase):
    def test_prev_kept_and_text_at_most_40_lines(self):
        tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR"))
        self.addCleanup(tmp.cleanup)
        for result in ("pass", "fail"):
            s = aw._tier_summary("T3", "x")
            s["phases"] = [{"name": "P", "result": result, "seconds": 0,
                            "steps": [{"kind": "check", "result": result, "seconds": 0, "label": "core"}] * 60}]
            aw._rt_end(s, tmp.name, "last", time.time(), lambda *_: None)
        with open(os.path.join(tmp.name, "prev.json"), encoding="utf-8") as f:
            self.assertEqual(json.load(f)["result"], "pass")
        with open(os.path.join(tmp.name, "last.json"), encoding="utf-8") as f:
            s = json.load(f)
        for k in ("run_id", "tier", "started", "ended", "result", "first_failure", "versions", "phases", "timings", "restore", "logs"):
            self.assertIn(k, s)
        with open(os.path.join(tmp.name, "last.txt"), encoding="utf-8") as f:
            t = f.read().splitlines()
        self.assertEqual(len(t), 40)
        self.assertIn("more lines in the .json", t[-1])

    def test_the_preflight_stem_keeps_its_own_prev(self):
        tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR"))
        self.addCleanup(tmp.cleanup)
        for _ in range(2):
            aw._rt_end(aw._tier_summary("T2", "x"), tmp.name, "preflight", time.time(), lambda *_: None)
        self.assertEqual(sorted(os.listdir(tmp.name)), ["preflight.json", "preflight.prev.json", "preflight.txt"])


# A unit's times, as the station controller logs them (no core answers here).
NEW_UNIT_TIMES = {"order": "2026-12-01T01:00:00.000Z", "gate_end": "2026-12-01T01:00:00.320Z",
                  "send_start": "2026-12-01T01:00:00.330Z", "send_end": "2026-12-01T01:00:03.200Z",
                  "ptt_on": "2026-12-01T01:00:01.010Z", "ptt_off": "2026-12-01T01:00:03.150Z", "audio_s": 1.568}


class OrderToAir(unittest.TestCase):
    """The parse and the arithmetic of Har's order-to-air lines (docs/test-procedure.md, section 4)."""

    def test_utc_seconds(self):
        self.assertEqual(aw.utc_seconds("1970-01-01T00:00:01.250Z"), 1.25)
        for bad in ("1970-01-01T00:00:01Z", "1970-01-01 00:00:01.250", None, 5, "2026-13-01T00:00:00.000Z"):
            self.assertIsNone(aw.utc_seconds(bad), bad)

    def test_copy_end(self):
        ut = dict(NEW_UNIT_TIMES, copy_end="2026-12-01T01:00:00.400Z", ptt_order="2026-12-01T01:00:00.900Z")
        _, lines = aw.order_to_air(ut)
        self.assertIn("draws-send copy's end (Har): +400 ms", lines)
        self.assertIn("copy end +400 ms, PTT order +900 ms", aw.answer_line(ut))

    def test_each_phase_in_ms_from_the_order(self):
        n, lines = aw.order_to_air(NEW_UNIT_TIMES)
        self.assertEqual({k: n[k] for k in ("gate_end", "send_start", "ptt_on", "ptt_off", "send_end", "off_to_end")},
                         {"gate_end": 320, "send_start": 330, "ptt_on": 1010, "ptt_off": 3150, "send_end": 3200, "off_to_end": 50})
        self.assertEqual(n["audio_s"], 1.568)
        self.assertEqual(lines[0], "send ordered 2026-12-01T01:00:00.000Z (Har), 1.57 s of audio")
        held = aw.order_to_air(dict(NEW_UNIT_TIMES, ssh="held"))[1][0]
        self.assertEqual(held, "send ordered 2026-12-01T01:00:00.000Z (Har), 1.57 s of audio, held-open ssh")
        self.assertTrue(aw.order_to_air(dict(NEW_UNIT_TIMES, ssh="plain"))[1][0].endswith(", plain ssh"))
        self.assertIn("DUMMY LOAD attestation read back (gale-rx gate_sync's end, Har): +320 ms", lines)
        self.assertIn("PTT on (the Pi): +1010 ms", lines)
        self.assertIn("play start: not in the tx line (a draws-txwav before the play stamp)", lines)
        self.assertIn("mv and draws-txwav order ended, after PTT off (draws-send exit, Har): +3200 ms", lines)
        self.assertIn("the Pi's PTT off to draws-send's end: 50 ms (negative: the Pi's clock runs ahead of Har's)", lines)
        self.assertEqual(lines[-1], "total, order to PTT on: 1010 ms; order to audio start: not in the tx line")

    def test_the_pi_s_play_start_gives_ptt_on_to_audio_measured(self):
        """draws-txwav's tx line carries play_start (Alex, 2026-12-01): with the held player, when its first frame
        reached the DAC; with aplay, when aplay was started. PTT on to audio is then measured, not the old sweep's."""
        ut = dict(NEW_UNIT_TIMES, play_start="2026-12-01T01:00:01.120Z", player="held")
        n, lines = aw.order_to_air(ut)
        self.assertEqual((n["play_start"], n["ptt_to_audio"], n["player"]), (1120, 110, "held"))
        self.assertIn("play start (the Pi, the held player's first frame at the DAC): +1120 ms; PTT on to audio: 110 ms", lines)
        self.assertEqual(lines[-1], "total, order to PTT on: 1010 ms; order to audio start: 1120 ms")
        self.assertIn("PTT on (the Pi) +1010 ms, play start (the Pi, held) +1120 ms, PTT on to audio 110 ms, draws-send ended",
                      aw.answer_line(ut))
        lines = aw.order_to_air(dict(ut, player="aplay"))[1]
        self.assertIn("play start (the Pi, aplay started): +1120 ms; PTT on to audio: 110 ms", lines)
        lines = aw.order_to_air(dict(ut, player="other"))[1]
        self.assertIn("play start (the Pi, the player not named): +1120 ms; PTT on to audio: 110 ms", lines)
        self.assertNotIn("PTT on to audio", aw.answer_line(NEW_UNIT_TIMES))

    def test_what_was_not_read_is_said(self):
        n, lines = aw.order_to_air({"order": "2026-12-01T01:00:00.000Z", "send_start": "2026-12-01T01:00:00.002Z",
                                    "send_end": "2026-12-01T01:00:00.050Z", "ptt_on": None, "audio_s": None})
        self.assertIsNone(n["ptt_on"])
        self.assertIn("DUMMY LOAD attestation read back (gale-rx gate_sync's end, Har): not read (a dry run, or refused)", lines)
        self.assertIn("PTT on (the Pi): not in the tx line", lines)
        self.assertEqual(lines[-1], "total, order to PTT on: not known; order to audio start: not in the tx line")

    def test_unit_sends_oldest_first_and_only_with_times(self):
        st = {"last": [{"unit_times": {"order": "b"}}, {"why": "x"}, {"unit_times": {"order": "a"}}, {"unit_times": {}}]}
        self.assertEqual([u["order"] for u in aw.unit_sends(st)], ["a", "b"])
        self.assertEqual(aw.unit_sends({}), [])
        self.assertEqual(aw.unit_sends(None), [])

    def test_the_lines_survive_the_40_line_cap(self):
        s = aw._tier_summary("T3", "x")
        s["phases"] = [{"name": "P", "result": "fail", "seconds": 0,
                        "steps": [{"kind": "check", "result": "fail", "seconds": 0, "label": "core"}] * 60}]
        s["phases"].append({"name": aw.ORDER_TO_AIR, "result": "pass", "seconds": 0,
                            "steps": [aw._step(x, "pass", 0, [], "har", kind="measure") for x in aw.order_to_air(NEW_UNIT_TIMES)[1]]})
        t = aw.summary_text(s).splitlines()
        self.assertEqual(len(t), 40)
        self.assertIn(f"PASS {aw.ORDER_TO_AIR} (0 s)", t)
        self.assertIn("  total, order to PTT on: 1010 ms; order to audio start: not in the tx line", t)
        self.assertIn("more lines in the .json", t[-1])


def chrony_read(selected="pi", offset=0.000012, system=0.000003, stratum=1, refid="50505300", prefer=("192.0.2.10",)):
    """HOST_SCRIPTS['timesync']'s output on a station, made up (TEST-NET addresses): the Pi 192.0.2.10, two pool servers."""
    pi, pool = "192.0.2.10", ("198.51.100.7", "203.0.113.9")
    state = {pi: "*" if selected == "pi" else "+", pool[0]: "*" if selected == "pool" else "-", pool[1]: "-"}
    out = ["active active"] + [f"prefer {a}" for a in prefer]
    out.append(f"tracking C000020A,{pi},2,1796155892.6,{system:.9f},0.000004,0.000008,7.2,-0.000,0.009,0.0003,0.00002,16.0,Normal")
    for a in (pi,) + pool:
        off = offset if a == pi else 0.0021
        out.append(f"source ^,{state[a]},{a},{1 if a == pi else 2},4,377,3,{off:.9f},{off:.9f},0.000150")
    out += [f"ntp Remote address  : {pi} (C000020A)", f"ntp Stratum         : {stratum}", f"ntp Reference ID    : {refid} ()"]
    return "\n".join(out) + "\n"


class TimeSync(unittest.TestCase):
    """T2's timesync check (Alex, 2026-12-01, the station's time from the Pi): the selected source is the Pi, on its
    PPS, and the offset is within the bound; otherwise it fails naming the source and the offset, never an address."""

    def test_locked_to_the_pi_within_the_bound_passes(self):
        r, ev, final = aw.timesync_verdict(chrony_read())
        self.assertEqual((r, final), ("pass", True), ev)
        self.assertIn("selected source: the Pi (stratum 1, on its PPS); offset to the Pi +12.0 us", ev[0])
        self.assertIn("bound 1000 us", ev[0])

    def test_unlocked_on_a_pool_server_fails_naming_the_source(self):
        r, ev, final = aw.timesync_verdict(chrony_read(selected="pool"))
        self.assertEqual((r, final), ("fail", False))
        self.assertIn("selected source is another source (not the Pi), offset +2100.0 us", ev[0])
        r, ev, _ = aw.timesync_verdict(chrony_read(selected=None))
        self.assertEqual(r, "fail")
        self.assertIn("no selected source", ev[0])

    def test_over_the_bound_fails_with_the_offset(self):
        r, ev, final = aw.timesync_verdict(chrony_read(offset=-0.0015))
        self.assertEqual((r, final), ("fail", False))
        self.assertIn("over the bound: selected source: the Pi", ev[0])
        self.assertIn("offset to the Pi -1500.0 us", ev[0])
        r, ev, _ = aw.timesync_verdict(chrony_read(system=0.0011))
        self.assertEqual(r, "fail", "the system clock's own error counts too")

    def test_the_pi_off_its_pps_fails(self):
        r, ev, _ = aw.timesync_verdict(chrony_read(stratum=2, refid="86C3BBFE"))
        self.assertEqual(r, "fail")
        self.assertIn("stratum 2, reference 86C3BBFE: it is not on its PPS", ev[0])

    def test_no_chrony_or_no_single_preferred_server_fails_at_once(self):
        self.assertEqual(aw.timesync_verdict("nochrony\n")[::2], ("fail", True))
        self.assertEqual(aw.timesync_verdict(chrony_read().replace("active active", "active inactive"))[::2],
                         ("fail", True))
        r, ev, final = aw.timesync_verdict(chrony_read(prefer=()))
        self.assertEqual((r, final), ("fail", True))
        self.assertIn("marks 0 servers prefer", ev[0])

    def test_no_address_in_the_evidence(self):
        for kw in ({}, {"selected": "pool"}, {"offset": 0.01}, {"stratum": 3}):
            for line in aw.timesync_verdict(chrony_read(**kw))[1]:
                self.assertNotRegex(line, r"\d+\.\d+\.\d+\.\d+")

    def test_the_check_reads_again_until_locked_inside_the_wait(self):
        reads = [chrony_read(selected="pool"), chrony_read(selected=None), chrony_read()]
        io_ = FakeIO("har")
        io_.host = lambda name: (0, reads.pop(0))
        t = [0.0]
        r, ev = aw.timesync_check(io_, wait=60, poll=4, sleep=lambda s: t.__setitem__(0, t[0] + s), clock=lambda: t[0])
        self.assertEqual(r, "pass", ev)
        self.assertEqual((reads, t[0]), ([], 8.0))

    def test_the_check_fails_when_the_wait_runs_out(self):
        io_ = FakeIO("har", host={"timesync": chrony_read(selected="pool")})
        t = [0.0]
        r, ev = aw.timesync_check(io_, wait=60, poll=4, sleep=lambda s: t.__setitem__(0, t[0] + s), clock=lambda: t[0])
        self.assertEqual(r, "fail")
        self.assertLessEqual(t[0], 60)
        self.assertIn("the Pi is not selected", ev[0])

    def test_t2_fails_the_5066_test_drop_on(self):
        on = {"arq": {"running": True, "test_drop": {"setting": "data3", "spec": "data3x1", "dropped": []}}}
        off = {"arq": {"running": True, "test_drop": {"setting": None}}}
        self.assertEqual(aw.run_check(FakeIO("har", ctl=on), "arqdrop", "")[0], "fail")
        self.assertEqual(aw.run_check(FakeIO("har", ctl=off), "arqdrop", "")[0], "pass")
        self.assertEqual(aw.run_check(FakeIO("har", ctl={}), "arqdrop", "")[0], "pass", "no 5066 node")
        # the T1 stand's hold (arq_test_hold, --test-fakes only; issue #95): never on a station
        hold = {"arq": {"running": True, "test_drop": {"setting": None}, "test_hold": {"setting": "20", "held": False}}}
        r, ev = aw.run_check(FakeIO("har", ctl=hold), "arqdrop", "")
        self.assertEqual(r, "fail", ev)
        self.assertIn("test hold", ev[0])
        held = {"arq": {"running": True, "test_drop": {"setting": None}, "test_hold": {"setting": None, "held": True}}}
        self.assertEqual(aw.run_check(FakeIO("har", ctl=held), "arqdrop", "")[0], "fail", "a frame held by it")
        cs = aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur", True)
        self.assertIn(("gangleri", "arqdrop", ""), cs)
        self.assertIn(("har", "arqdrop", ""), cs)

    def test_t2_checks_gangleri_s_store_for_the_recorded_decode_worker(self):
        # issue #115 (Alex, 2026-12-03): the store a mount, the recordings folder under it and readable by gale-rx's user
        ok = "mount yes\nunder yes\nreadable yes\n"
        r, ev = aw.run_check(FakeIO("gangleri", host={"store": ok}), "store", "")
        self.assertEqual(r, "pass", ev)
        self.assertTrue(ev[0].startswith("the station's store is mounted and its recordings folder readable"), ev)
        r, ev = aw.run_check(FakeIO("gangleri", host={"store": ok.replace("mount yes", "mount no")}), "store", "")
        self.assertEqual(r, "fail")
        self.assertIn("/srv/greybeard-store is not a mount point", ev[0])
        r, ev = aw.run_check(FakeIO("gangleri", host={"store": ok.replace("readable yes", "readable no")}), "store", "")
        self.assertEqual(r, "fail")
        self.assertIn("gale-rx.service's user cannot read the recordings folder", ev[0])
        r, ev = aw.store_verdict("mount no\nunder no\nreadable no\n")
        self.assertEqual(r, "fail")
        self.assertEqual(len(ev[0].split("; ")), 3, "a fail names every part that is missing")
        for text, why in (("mount yes\nunit none\n", "gale-rx.service is not running"),
                          ("mount yes\nsudo no\n", "sudo -n cannot run"),
                          ("mount yes\nfolder unknown\n", "did not name its recordings folder"),
                          ("mount yes\nexists no\n", "is not there"),
                          ("mount yes\nunder no\nreadable yes\n", "not under /srv/greybeard-store"),
                          ("", "did not finish")):
            r, ev = aw.store_verdict(text)
            self.assertEqual(r, "fail", text)
            self.assertIn(why, ev[0])
        cs = aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur", True)
        self.assertIn(("gangleri", "store", ""), cs)
        self.assertNotIn(("har", "store", ""), cs, "Gangleri only")
        self.assertNotIn("store", [c[1] for c in aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur")])

    def test_the_store_check_is_read_only_and_prints_no_station_value(self):
        src = aw.HOST_SCRIPTS["store"]
        self.assertIn("S=" + aw.STORE_MOUNT + "\n", src)
        for word in ("rm ", "mv ", "cp ", "mkdir", "touch", "chmod", "chown", "ls ", "find ", " > ", ">>", "tee "):
            self.assertNotIn(word, src, word)
        echoed = re.findall(r'echo "([^"]*)"', src)
        self.assertTrue(echoed)
        self.assertFalse([e for e in echoed if "$" in e], "only fixed tokens are printed")

    def test_the_recorded_check_takes_the_previous_profile_as_the_worker_does(self):
        # 2026-12-09: a listing munin made under wide-110a-v1 before #23's wide-110a-wid10-v2 stopped T2 as a "mismatch";
        # recorded_decode.py (the existing-listing check) accepts either, so the check does too
        src = aw.HOST_SCRIPTS["recorded"]
        self.assertIn('L.get("profile") in (r.PROFILE, r.PREVIOUS_PROFILE)', src)
        self.assertNotIn('L.get("profile") == r.PROFILE', src)

    def test_t2_checks_the_recorded_decode_worker_on_each_station_and_on_munin(self):
        # issue #115 (Alex, 2026-12-09): the worker is on; every recording it was sent comes back for its digest
        ok = "worker yes\npending 4\ndone 3\nstuck 0\nmismatch 0\nlocal 0\n"
        r, ev = aw.run_check(FakeIO("gangleri", host={"recorded": ok}), "recorded", "")
        self.assertEqual(r, "pass", ev)
        self.assertIn("4 recording(s) went to the store undecoded, 3 came back from munin", ev[0])
        for text, why in ((ok.replace("worker yes", "worker no"), "is not yes in gale-rx.conf"),
                          (ok.replace("mismatch 0", "mismatch 1"), "does not match the digest"),
                          (ok.replace("local 0", "local 1"), "decoded on the station too"),
                          ("unit none\n", "gale-rx.service is not running"),
                          ("sudo no\n", "sudo -n cannot run"),
                          ("folder unknown\n", "did not read its recordings folder"),
                          ("", "did not finish"),
                          ("worker yes\npending x\n", "did not finish")):
            r, ev = aw.recorded_verdict(text)
            self.assertEqual(r, "fail", text)
            self.assertIn(why, ev[0])
        # a backlog on munin is reported, never waited on (Alex, 2026-12-11: "do not wait on the recording drain we
        # would never do that in real world")
        r, ev = aw.recorded_verdict(ok.replace("stuck 0", "stuck 2"))
        self.assertEqual(r, "pass", ev)
        self.assertIn("2 wait over 3 h for munin's listing (munin's backlog: reported, not waited on)", ev[0])
        first_store = "store alpha active yes success\n"
        second_store = "store beta active yes success\n"
        good = first_store + second_store + "unmounted 0\nscratch ok\n"
        for res in ("timeout", "signal"):
            text = good.replace(second_store, f"store beta active yes {res}\n")
            r, ev = aw.run_check(FakeIO("gangleri", host={"munin-decode": text}), "munin-decode", "")
            self.assertEqual(r, "pass", ev)
            self.assertIn(f"beta: last pass ended {res} (backlog)", ev)
        r, ev = aw.run_check(FakeIO("gangleri", host={"munin-decode": good}), "munin-decode", "")
        self.assertEqual(r, "pass", ev)
        self.assertIn("2 store worker(s)", ev[0])
        self.assertIn("stores are mounted and readable", ev[0])
        for text, why in ((good.replace(second_store, "store beta inactive yes success\n"),
                           "beta: recorded-decode timer is not active"),
                          (good.replace(second_store, "store beta active no success\n"),
                           "beta: recorded-decode service has no nice 19, CPU quota or timeout"),
                          (good.replace(second_store, "store beta active yes exit-code\n"), "ended exit-code"),
                          (good.replace("unmounted 0", "unmounted 1"), "1 store(s) are not mounted"),
                          (good.removeprefix(first_store + second_store), "lists no store"),
                          (good.replace("scratch ok", "scratch left"), "scratch folder holds files"),
                          ("", "lists no store")):
            r, ev = aw.run_check(FakeIO("gangleri", host={"munin-decode": text}), "munin-decode", "")
            self.assertEqual(r, "fail", text)
            self.assertIn(why, ev[0])
        self.assertEqual(aw.run_check(FakeIO("gangleri"), "munin-decode", "")[0], "skip", "on the station itself: no link to munin")
        cs = aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur", True)
        self.assertEqual([c for c in cs if c[1] in ("recorded", "munin-decode")],
                         [("gangleri", "recorded", ""), ("gangleri", "munin-decode", "")])

    def test_the_recorded_decode_checks_are_read_only_and_print_tokens_only(self):
        for name in ("recorded", "munin-decode"):
            src = aw.HOST_SCRIPTS[name]
            for word in ("rm ", "mv ", "cp ", "mkdir", "touch", "chmod", "chown", "tee ", ">>", "systemctl restart", "systemctl start"):
                self.assertNotIn(word, src, (name, word))
            echoed = re.findall(r'echo "([^"]*)"', src)
            self.assertTrue(echoed)
            self.assertFalse([e for e in echoed if "$" in e and name == "recorded"], "only fixed tokens are printed")

    def test_t2_checks_each_station_s_time(self):
        cs = aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur", True)
        self.assertIn(("gangleri", "timesync", ""), cs)
        self.assertIn(("har", "timesync", ""), cs)
        self.assertNotIn("timesync", [c[1] for c in aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur")])


class Checks(unittest.TestCase):
    """The named checks on fake stations."""

    def io(self, **kw):
        return FakeIO("gangleri", **kw)

    def test_voice_decoder_preflight_names_missing_codec2(self):
        io_ = self.io(ctl={"ok": True, "voice_decoders": {"codec2-700c": "c2dec not found"}})
        self.assertEqual(aw.run_check(io_, "voice-decoders", ""),
                         ("fail", ["codec2-700c: c2dec not found"]))
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": {}}),
                                      "voice-decoders", "")[0], "skip")
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True}), "voice-decoders", "")[0], "fail")

    def test_frontend_difference_is_a_finding_then_one_restart_and_read(self):
        first = {"ok": True, "written": [{"addr": "0148", "what": "14M IPO/ATT"}]}
        for remaining, expected in (([], "pass"), ([{"addr": "0110", "what": "7M IPO"}], "fail")):
            with self.subTest(expected=expected):
                station = FakeIO("har")
                station.ctl_call = mock.Mock(side_effect=[first, dict(first, written=remaining)])
                station.host = mock.Mock(return_value=(0, ""))
                result, evidence = aw.run_check(station, "frontend", "")
                self.assertEqual(result, expected)
                station.host.assert_called_once_with("restart-controller")
                self.assertEqual(station.ctl_call.call_args_list, [mock.call({"cmd": "frontend", "check": True})] * 2)
                finding, = [line for line in evidence if line.startswith("FINDING")]
                self.assertIn("har", finding)
                self.assertIn("0148 14M IPO/ATT", finding)
                if remaining:
                    self.assertIn("0110 7M IPO", evidence[0])

    def test_frontend_matching_blocked_and_unread_do_not_restart(self):
        ok = {"ok": True, "vfo": "A", "checked": 13, "written": []}
        io_ = self.io()
        io_.host = mock.Mock(side_effect=AssertionError("unexpected restart"))
        io_._ctl_calls = {"frontend": ok}
        self.assertEqual(aw.run_check(io_, "frontend", "")[0], "pass")
        io_._ctl_calls = {"frontend": dict(ok, blocked=["WARN 7M IPO (0110): the pair 2008 holds byte 08"])}
        res, ev = aw.run_check(io_, "frontend", "")
        self.assertEqual((res, "WARN 7M IPO" in ev[-1]), ("pass", True))
        io_._ctl_calls = {"frontend": {"ok": False, "code": "read", "reason": "no usable answer at 0068"}}
        res, ev = aw.run_check(io_, "frontend", "")
        self.assertEqual((res, "no usable answer at 0068" in ev[0]), ("fail", True))

    def test_voice_decoders_skip_melpe_only_when_its_library_is_absent(self):
        import gale_voice
        from unittest import mock
        with mock.patch.dict(os.environ, {"GALE_MELPE_STREAM": os.path.join(ROOT, ".no-such-melpe-lib.so")}):
            self.assertEqual(gale_voice.decoder_problem("melpe-600"), aw.MELPE_ABSENT)
        absent = {"codec2-700c": None, "melpe-600": aw.MELPE_ABSENT, "melpe-2400": aw.MELPE_ABSENT}
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": absent}), "voice-decoders", ""),
                         ("skip", ["MELPe not installed: melpe-600, melpe-2400",
                                   "1 other configured voice decoder(s) present"]))
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": {"melpe-600": aw.MELPE_ABSENT}}),
                                      "voice-decoders", ""), ("skip", ["MELPe not installed: melpe-600"]))
        # another MELPe problem, or another decoder missing beside an absent MELPe, still fails
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": {"melpe-600": "unknown voice profile"}}),
                                      "voice-decoders", "")[0], "fail")
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": dict(absent, **{"codec2-700c": "c2dec not found"})}),
                                      "voice-decoders", ""), ("fail", ["codec2-700c: c2dec not found"]))
        self.assertEqual(aw.run_check(self.io(ctl={"ok": True, "voice_decoders": {"melpe-600": None}}),
                                      "voice-decoders", "")[0], "pass")

    def test_sis_and_park(self):
        c = {"sis": {"sockets": ["amateur"], "why": ""}, "send_channel": {"amateur": "CH1"},
             "radios": [{"radio": "r1", "transmit": True, "radioChannel": "CH1"}]}
        self.assertEqual(aw.run_check(self.io(ctl=c), "sis", "amateur")[0], "pass")
        self.assertEqual(aw.run_check(self.io(ctl=c), "sis", "mars")[0], "fail")
        self.assertEqual(aw.run_check(self.io(ctl=c), "park", "amateur")[0], "pass")
        c2 = dict(c, radios=[{"radio": "r1", "transmit": True, "radioChannel": "CH2"}])
        self.assertEqual(aw.run_check(self.io(ctl=c2), "park", "amateur")[0], "fail")

    def test_live110a(self):
        now = time.time()
        self.assertEqual(aw.run_check(self.io(host={"live110a": json.dumps({"dte_up": True, "lost": 0, "utc": now})}), "live110a", "")[0], "pass")
        self.assertEqual(aw.run_check(self.io(host={"live110a": json.dumps({"dte_up": True, "lost": 3, "utc": now})}), "live110a", "")[0], "fail")
        self.assertEqual(aw.run_check(self.io(host={"live110a": json.dumps({"dte_up": True, "lost": 0, "utc": now - 300})}), "live110a", "")[0], "fail")
        self.assertEqual(aw.run_check(self.io(host={}), "live110a", "")[0], "fail")

    def test_tables(self):
        good = "core --check: exit 0\ngale_rx.py loader (/x): exit 0: ok\n"
        self.assertEqual(aw.run_check(self.io(host={"tables": good}), "tables", "")[0], "pass")
        bad = good + "gale_key.py loader (/usr/local/lib/x): exit 1: refused\n"
        self.assertEqual(aw.run_check(self.io(host={"tables": bad}), "tables", "")[0], "fail")
        self.assertEqual(aw.run_check(self.io(host={}), "tables", "")[0], "fail")

    def test_manifest_is_deploy_verify(self):
        ok = self.io(manifest=(0, f"verify gangleri: ok, every mapped file matches the manifest and the checkout (h; manifest_id {MID})\n"))
        self.assertEqual(aw.run_check(ok, "manifest", "")[0], "pass")
        self.assertEqual(ok.manifest_id, MID)
        diff = self.io(manifest=(1, f"DIFF /usr/local/lib/gale-key/gale_key.py: sha256 differs\nverify gangleri: 1 differences (h; manifest_id {MID})\n"))
        r, ev = aw.run_check(diff, "manifest", "")
        self.assertEqual(r, "fail")
        self.assertTrue(ev[0].startswith("DIFF /usr/local/lib/gale-key/gale_key.py"))

    def test_kiosk_with_no_display_fails_before_the_relay(self):
        r, ev = aw.run_check(self.io(host={"drm": "disconnected\n"}), "kiosk", "")
        self.assertEqual(r, "fail")
        self.assertIn("no display output is connected", ev[0])

    def kiosk_check(self, opener):
        class Walk:
            closed = False

            def close(self):
                Walk.closed = True
        real = aw.kiosk_check_open
        aw.kiosk_check_open = lambda path: opener(path, Walk())
        self.addCleanup(setattr, aw, "kiosk_check_open", real)
        return aw.run_check(self.io(host={"drm": "connected\ndisconnected\n"}), "kiosk", ""), Walk

    def test_kiosk_takes_the_relay_after_its_refusals(self):
        """T2's display check opens its walk through kiosk_check_open (a relay refusal tried again) and says so."""
        (r, ev), walk = self.kiosk_check(lambda path, w: (w, 0.3, 3))
        self.assertEqual(r, "pass", ev)
        self.assertIn("the relay answered in 0.3 s (after 2 refusal(s))", ev[0])
        self.assertTrue(walk.closed, "the relay is let go for the next check")

    def test_kiosk_fails_once_the_refusals_run_out(self):
        def refused(path, w):
            raise aw.DriverError("the relay refused the walk 4 times in 9 s; the last: " + aw.RELAY_BUSY_WHY)
        (r, ev), _ = self.kiosk_check(refused)
        self.assertEqual(r, "fail")
        self.assertIn("the relay did not let a walk in: the relay refused the walk 4 times", ev[0])

    def test_the_host_side_is_a_fixed_table(self):
        self.assertEqual(set(aw.HOST_SCRIPTS), {"drm", "live110a", "tables", "timesync", "store", "recorded", "munin-decode", "restart-controller"})
        self.assertEqual({n for _s, n, _a in aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur")},
                         {"manifest", "kiosk", "core", "sis", "live110a", "tables", "identity", "book", "plan", "ptt", "audio", "park"})
        self.assertEqual({n for _s, n, _a in aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur", True)}
                         - {n for _s, n, _a in aw.preflight_checks({"GANGLERI_ADDR": "a", "HAR_ADDR": "b"}, "amateur")},
                         {"dummy", "ale", "timesync", "arqdrop", "store", "voice-decoders", "frontend", "recorded", "munin-decode"},
                         "T2 reads the DUMMY LOAD, ALE ANSWER, the station's time, the 5066 test drop, Gangleri's "
                         "store, the recorded-decode worker and the radio front end; T3 reads the dummy load in SETUP")
        self.assertNotIn("identity", aw.HOST_SCRIPTS, "identity reads the core's API only: no step on the host")

    def test_worker_uses_the_runner_checkout(self):
        io = aw.StationIO("fixture")
        io.local = False
        with mock.patch.object(aw.subprocess, "run") as run:
            io.munin("munin-decode")
            self.assertIn("worker.example.invalid", run.call_args.args[0])

    def test_manifest_runs_deploy_station_verify(self):
        seen = []
        keep = aw.subprocess.run
        aw.subprocess.run = lambda argv, **kw: seen.append(argv) or subprocess.CompletedProcess(argv, 0, "", "")
        try:
            io_ = aw.StationIO("har", logdir="/nonexistent")
            io_.local = False
            io_.manifest()
        finally:
            aw.subprocess.run = keep
        self.assertEqual(seen[0][1:], ["--ssh", "har", "--verify", "--host", "har"])
        self.assertTrue(seen[0][0].endswith("scripts/deploy_station.sh"))


class Command(unittest.TestCase):
    def test_options_belong_to_their_tier(self):
        for argv in (["t2", "--core", "x"], ["t3", "--stem", "preflight"], ["t2", "--stem", "other"], ["t1", "--set", "A=b"]):
            with redirect_stderr(io.StringIO()), redirect_stdout(io.StringIO()):
                self.assertEqual(aw.main(list(argv)), 2, argv)


class Identity(unittest.TestCase):
    """T2's "identity conforms to the core" (ROADMAP 4.1 rule 11; the core's service_address, core.cpp:305-327),
    on made-up stations read through the core's API only."""

    @staticmethod
    def ask(call, worked, files):
        """A core: its call, the services its tables mark worked, and identity_get's entries."""
        return lambda r: {"status": {"ok": True, "station": call},
                          "services_list": {"ok": True, "services": [{"service": s, "worked": True, "transmit": True} for s in worked]},
                          "identity_get": {"ok": True, "identities": files}}[r["cmd"]]

    def test_preflight_checks_membership_but_sends_from_the_first_address(self):
        for addresses, expected in [(["LOCAL", "L"], "pass"), (["L", "LOCAL"], "pass"), (["L"], "fail")]:
            ask = self.ask("LOCAL", ["alpha"], [{"service": "alpha", "addresses": addresses}])
            self.assertEqual(aw.identity_check(ask, "alpha", "LOCAL")[0], expected)
            self.assertTrue(aw.service_address(ask, "alpha")[0] == addresses[0])

    def test_a_conforming_station_both_services_with_files(self):
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha", "bravo"], [
            {"service": "alpha", "file_found": True, "addresses": ["QQ9ALFA"]},
            {"service": "bravo", "file_found": True, "addresses": ["QQ9BRAV@", "QQ9SPARE"]}]), "bravo", "QQ9BRAV")
        self.assertEqual(res, "pass", ev)
        self.assertIn(aw.mask("bravo: identity address lengths (send first): 7, 8"), ev)

    def test_a_named_file_that_is_missing_is_red(self):
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha", "bravo"], [
            {"service": "alpha", "file_found": True, "addresses": ["QQ9ALFA"]},
            {"service": "bravo", "file_found": False, "addresses": []}]), "alpha", "QQ9ALFA")
        self.assertEqual(res, "fail")
        self.assertIn(aw.mask("bravo: its table names an identity file, and it resolves no address (the core refuses to send)"), ev)

    def test_two_services_resolving_to_one_address_are_red(self):
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha", "bravo"], [
            {"service": "alpha", "file_found": True, "addresses": ["QQ9SAME"]},
            {"service": "bravo", "file_found": True, "addresses": ["QQ9SAME"]}]), "bravo", "QQ9SAME")
        self.assertEqual(res, "fail")
        self.assertIn(aw.mask("alpha and bravo resolve to one address (7 chars)"), ev)
        # Two services with no file both send from the call: one address, red the same way.
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha", "bravo"], []), "bravo", "QQ0STA")
        self.assertIn(aw.mask("alpha and bravo resolve to one address (6 chars)"), ev)

    def test_a_service_with_no_file_is_reported_not_red(self):
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha", "bravo"], [
            {"service": "alpha", "file_found": True, "addresses": ["QQ9ALFA"]}]), "alpha", "QQ9ALFA")
        self.assertEqual(res, "pass", ev)
        self.assertIn(aw.mask("bravo: sends from the station call (6 chars) (table names no identity file)"), ev)

    def test_a_file_whose_address_is_the_call_conforms(self):
        # Har's shape: one service, its file's address is also the station's call.
        res, ev = aw.identity_check(self.ask("QQ9HARR", ["bravo"], [
            {"service": "bravo", "file_found": True, "addresses": ["QQ9HARR"]}]), "bravo", "QQ9HARR")
        self.assertEqual(res, "pass", ev)

    def test_the_run_s_address_is_its_service_s_resolved_one(self):
        res, ev = aw.identity_check(self.ask("QQ0STA", ["bravo"], [
            {"service": "bravo", "file_found": True, "addresses": ["QQ9BRAV"]}]), "bravo", "QQ0STA")
        self.assertEqual(res, "fail")
        self.assertIn(aw.mask("bravo does not hold the address the run uses (6 chars)"), ev)
        res, ev = aw.identity_check(self.ask("QQ0STA", ["alpha"], []), "bravo", "QQ0STA")
        self.assertIn(aw.mask("bravo, the run's service, is not worked here"), ev)


class RunUnderIsolatedMode(unittest.TestCase):
    """python3 -I leaves the script's directory off sys.path (fresh_station.py runs T2 that way), so each tool
    that imports gale_sheet or agent_walk finds them from its own directory, whatever the working directory."""

    def run_help(self, tool):
        with tempfile.TemporaryDirectory(dir=os.path.join(ROOT, ".t") if os.path.isdir(os.path.join(ROOT, ".t")) else None) as cwd:
            return subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", tool), "--help"], cwd=cwd,
                                  stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=60)

    def test_agent_walk_imports_under_dash_I(self):
        done = self.run_help("agent_walk.py")
        self.assertNotIn("ModuleNotFoundError", done.stderr)
        self.assertEqual(done.returncode, 2, done.stderr)  # its usage text is printed and exits 2 (a wrong command line)
        self.assertIn("round-trip test's tiers", done.stdout + done.stderr)

    def test_emcon_leg_and_standing_leg_help_exit_0_under_dash_I(self):
        for tool in ("emcon_leg.py", "standing_leg.py"):
            done = self.run_help(tool)
            self.assertEqual(done.returncode, 0, f"{tool}: {done.stderr}")


if __name__ == "__main__":
    unittest.main()
