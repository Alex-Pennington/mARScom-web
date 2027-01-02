#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Tests for tools/gale_msg.py and the message core in gale-term (Messages, Send).

  python3 -I tests/test_gale_msg.py

The client tests here run against no core, or against the real core (RealCore). Stations
(A, B, FAKEB, FAKEA1, FAKEB1) and every message text are made up.

RealCore runs two appliance-core processes joined by their loopback modem pair and
sends a message from A's Send screen to B, then composes one through the guided form,
when PNA_CORE_BIN names the appliance-core binary; without it, it is skipped. The test
writes its own service table, releases EMCON on both and puts the other station in the
sender's Station book, in that service.
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(REPO, "tools"))

import gale_msg  # noqa: E402
import gale_term  # noqa: E402

# Every fixture here is a MARS station unless its test says otherwise (v1.9: no world setting
# and no local/net_plans is a first-boot amateur station, whose core traffic is refused).
os.environ["GALE_WORLD"] = "mars"


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def free_port_pair():
    """A port P with P and P+1 both free: --loopback-pair listens on both."""
    for _ in range(50):
        a, b = socket.socket(), socket.socket()
        try:
            a.bind(("127.0.0.1", 0))
            p = a.getsockname()[1]
            b.bind(("127.0.0.1", p + 1))
            return p
        except OSError:
            continue
        finally:
            a.close()
            b.close()
    raise RuntimeError("no free pair of loopback ports")


class ParseSend(unittest.TestCase):
    def test_default_routine(self):
        self.assertEqual(gale_msg.parse_send("b HELLO THERE")[:3], ("B", "R", "HELLO THERE"))

    def test_precedence(self):
        self.assertEqual(gale_msg.parse_send("B z URGENT TEXT")[:3], ("B", "Z", "URGENT TEXT"))

    def test_bad_station(self):
        self.assertIsNotNone(gale_msg.parse_send("B/C HELLO")[3])
        self.assertIsNotNone(gale_msg.parse_send("ABCDEFGHIJKLMNOPQ HELLO")[3])

    def test_no_text(self):
        self.assertIsNotNone(gale_msg.parse_send("B")[3])
        self.assertIsNotNone(gale_msg.parse_send("")[3])

    def test_too_long(self):
        self.assertIsNotNone(gale_msg.parse_send("B " + "X" * (gale_msg.MAX_BODY + 1))[3])


class Client(unittest.TestCase):
    def test_no_core(self):
        r = gale_msg.status(free_port())
        self.assertFalse(r["ok"])
        self.assertIn("not running", r["error"])

    def test_no_port(self):
        self.assertFalse(gale_msg.status(None)["ok"])


class ComposeClient(unittest.TestCase):
    """One client call per core call, each request in docs/api.md's shape."""

    def test_no_core(self):
        for r in (gale_msg.compose_templates(None), gale_msg.compose_check(free_port(), "FREE_FORM", {}),
                  gale_msg.log(free_port())):
            self.assertFalse(r["ok"])
            self.assertTrue(r["error"])


# A made-up MARS service table: the core takes a send's service from the destination's entry in the book.
REAL_SERVICE = {
    "version": 1, "service": "mars", "display_name": "MARS (made up)", "worked": True, "transmit": True,
    "radio": {"bands_hz": None, "data_segments_hz": None, "auto_segments_hz": None, "default_mode": "DIG",
              "passband_hz": 3000, "waveforms": ["110a"]},
    "keying": {"station_id": None, "identity_file": None, "call_pattern": None, "listen_only_without_call": False},
    "priority": {"radio": 10, "operator": 60, "automatic": 20},
    "messages": {"formats": ["16L_P2P_FULL", "16L_P2P_ABBR", "16L_P2P_SIMPLE", "16L_RI_FULL", "16L_RI_ABBR",
                             "ACP127_PLAINDRESS", "ACP126_PLAINDRESS", "ACP126_SIMPLE", "ACP201_CHAT", "PLAIN"],
                 "encryption": False, "module": "mars", "key_source": None, "acks": "none", "automatic_modes": ["routing", "machine", "auto_qsl"],
                 "reference_old_s": 259200, "names_private": True},
    "receive": {"scan_plan": None, "schedule_source": None, "park_channel": None, "overflow_engine": True,
                "trim": None},
    "data": {"word_log": "<terminal>/words", "captures": "<terminal>/captures", "spool": "<terminal>/spool",
             "store": "<terminal>", "fallback": "fallback"},
}

# Every message form the core offers, in its order. PLAIN is the text alone, with no set format, for a service whose
# table takes the PLAIN procedure; it came with the service tables.
FORMS = ["GENADMIN_SIMPLE", "GENADMIN", "GENADMIN_AMARS_MONTHLY", "GENADMIN_AAR", "GENADMIN_CODE_GROUPS", "AKNLDG",
         "RI", "RRI", "RRI_PASTE_STRIPS", "RRI_METAR", "MARSSTATUS", "BARE_STRIP", "COMSPOT", "COMSPOT_NET_REPORT",
         "COMSPOT_GST_NET_REPORT", "ORDER", "WXOBS", "SVC", "FREE_FORM", "PLAIN"]


@unittest.skipUnless(os.environ.get("PNA_CORE_BIN"), "PNA_CORE_BIN not set")
class RealCore(unittest.TestCase):
    def start_pair(self, tmp, calls, port, err):
        """appliance-core --loopback-pair `calls` with the made-up service; the caller stops it."""
        services = os.path.join(tmp, "services")
        os.mkdir(services)
        table = os.path.join(services, "mars.json")
        with open(table, "w") as f:
            json.dump(REAL_SERVICE, f)
        os.chmod(table, 0o644)  # the core refuses a table that others can write, whatever the umask here
        os.chmod(services, 0o755)
        return subprocess.Popen([os.environ["PNA_CORE_BIN"], "--loopback-pair", calls, "--db-dir", tmp,
                                 "--api-port", str(port), "--services-dir", services, "--services-unlocked",
                                 "--rx-service", "mars"], stdout=subprocess.DEVNULL, stderr=err)

    def ready(self, port, peer):
        """Both out of EMCON, as each start of a core is in it, and `peer` in the first one's Station book."""
        import emcon_start  # tools/ of the assembled station
        for p in (port, port + 1):
            emcon_start.release(lambda req, p=p: gale_msg.request(p, req), lambda line: None, "test core")
        r = gale_msg.request(port, {"cmd": "book_put", "name": peer, "kind": "station", "call": peer,
                                    "service": "mars"})
        self.assertTrue(r.get("ok"), r)

    def test_a_to_b_through_the_send_screen(self):
        tmp = tempfile.mkdtemp(prefix="gale_msg_core_")
        port = free_port_pair()
        err = open(os.path.join(tmp, "core.stderr"), "w+")
        p = self.start_pair(tmp, "FAKEA1,FAKEB1", port, err)  # the book takes no one-letter call
        try:
            for _ in range(200):  # up to 20 s: a loaded box starts the pair slowly
                if gale_msg.status(port).get("ok") and gale_msg.status(port + 1).get("ok"):
                    break
                time.sleep(0.1)
            else:
                err.seek(0)
                self.fail(f"appliance-core did not answer status on both ports within 20 s "
                          f"(exit {p.poll()}): {err.read()[-400:]}")
            self.ready(port, "FAKEB1")
            a = gale_term.parse_args(["--dir", tmp, "--once", "--core-port", str(port)])
            a._send_route, a._core_prec = "core", "P"
            gale_term.send_core(a, lambda: "FAKEB1", lambda: "FAKE OUT AND BACK", lambda q: "y")
            self.assertIn("core queued", a._send_msg)
            done = False
            for _ in range(100):
                ms = gale_msg.listing(port, 1).get("messages") or []
                if ms and ms[0]["state"] == "acked":
                    done = True
                    break
                time.sleep(0.1)
            self.assertTrue(done)
            b = gale_term.parse_args(["--dir", tmp, "--once", "--core-port", str(port + 1)])
            text = gale_term.render(b, time.time(), 160, 30).text()
            self.assertIn("core PRIORITY", text)
            self.assertIn("FAKE OUT AND BACK", text)
        finally:
            p.terminate()
            p.wait(5)
            shutil.rmtree(tmp)

    def test_compose_round_trip(self):
        """A free-text message composed on FAKEA1's form (typed values, then the core's
        own right values for whatever it still calls an error), sent, acked by FAKEB1."""
        tmp = tempfile.mkdtemp(prefix="gale_msg_core_")
        port = free_port_pair()
        err = open(os.path.join(tmp, "core.stderr"), "w+")
        p = self.start_pair(tmp, "FAKEA1,FAKEB1", port, err)
        try:
            for _ in range(200):  # up to 20 s: a loaded box starts the pair slowly
                if gale_msg.status(port).get("ok") and gale_msg.status(port + 1).get("ok"):
                    break
                time.sleep(0.1)
            else:
                err.seek(0)
                self.fail(f"appliance-core did not answer status on both ports within 20 s "
                          f"(exit {p.poll()}): {err.read()[-400:]}")
            self.ready(port, "FAKEB1")
            a = gale_term.parse_args(["--dir", tmp, "--once", "--core-port", str(port)])
            gale_term.render(a, time.time(), 80, 25)
            after = a._core["after"]
            self.assertGreater(after, 0)  # the start-up line was read
            for ch in "tn":  # Send opens on the core route with --core-port
                gale_term.key(a, None, ord(ch))
            ids = [t["id"] for t in a._cmp["templates"]]
            self.assertEqual(ids, FORMS)
            a._cmp["sel"] = ids.index("FREE_FORM")
            ask = lambda answers: (lambda text, n, it=iter(answers): next(it, ""))  # noqa: E731
            gale_term.compose_key(a, 10, ask([]))
            self.assertEqual(a._cmp["stage"], "form")
            self.assertFalse(gale_term.compose_ready(a))
            keys = [f["key"] for f in gale_term.compose_fields(a)]
            self.assertIn("wrap", keys)
            self.assertEqual(a._cmp["vals"]["wrap"], "N")  # off by default
            typed = {"routing": ["fakeb1"], "to_station": ["FAKEB1"], "to": ["FAKEB1/FAKE STATION TWO", ""],
                     "text": ["FAKE COMPOSE ROUND TRIP", ""]}
            for k, answers in typed.items():
                a._cmp["fsel"] = keys.index(k)
                gale_term.compose_key(a, 10, ask(answers))
            self.assertIn("routing", {i["field"] for i in gale_term.compose_errors(a)})  # lower case
            a._cmp["fsel"] = keys.index("routing")
            gale_term.compose_key(a, ord("a"), ask([]))
            self.assertTrue(a._cmp["box"]["title"].startswith("Advice: "))
            self.assertIn("(builtin)", a._cmp["box"]["title"])
            gale_term.compose_key(a, ord(" "), ask([]))
            for _ in range(len(keys)):  # whatever errors stand: the core's right value, as an operator would
                errs = gale_term.compose_errors(a)
                if not errs:
                    break
                a._cmp["fsel"] = keys.index(errs[0]["field"])
                gale_term.compose_key(a, ord("f"), ask([]))
            self.assertTrue(gale_term.compose_ready(a), gale_term.compose_issues(a))
            self.assertEqual(a._cmp["vals"]["routing"], "FAKEB1")  # the core's right value, taken with f
            a._cmp["fsel"] = keys.index("text")  # a word too long to break, with lines broken at 69
            gale_term.compose_key(a, 10, ask(["FAKE " + "X" * 75, ""]))
            gale_term.compose_key(a, ord("w"), ask([]))
            self.assertIn("wrap", {i["field"] for i in gale_term.compose_errors(a)})
            gale_term.compose_key(a, ord("w"), ask([]))
            self.assertNotIn("wrap", {i["field"] for i in gale_term.compose_errors(a)})
            gale_term.compose_key(a, 10, ask(["FAKE COMPOSE ROUND TRIP", ""]))
            self.assertTrue(gale_term.compose_ready(a), gale_term.compose_issues(a))
            gale_term.compose_key(a, ord("r"), ask([]))
            self.assertIn("FAKE COMPOSE ROUND TRIP", "\n".join(a._cmp["box"]["lines"]))
            gale_term.compose_key(a, 27, ask([]))
            gale_term.compose_key(a, ord("s"), ask([]))
            gale_term.compose_key(a, ord("y"), ask([]))  # the member's own y, on the loopback route
            self.assertIn("core queued FAKEA1-", a._send_msg)
            mid = a._send_msg.split()[2]
            gale_term.compose_key(a, ord(" "), ask([]))
            self.assertIsNone(a._cmp["stage"])
            done = False
            for _ in range(100):
                m = (gale_msg.request(port, {"cmd": "get", "id": mid}).get("messages") or [{}])[0]
                if m.get("state") == "acked":
                    done = True
                    break
                time.sleep(0.1)
            self.assertTrue(done)
            a._view = "main"
            text = gale_term.render(a, time.time(), 160, 30).text()
            self.assertGreater(a._core["after"], after)  # only the new log lines were read
            self.assertIn("core log", text)
            b = gale_term.parse_args(["--dir", tmp, "--once", "--core-port", str(port + 1)])
            text = gale_term.render(b, time.time(), 160, 30).text()
            self.assertIn("FAKE COMPOSE ROUND TRIP", text)
        finally:
            p.terminate()
            p.wait(5)
            shutil.rmtree(tmp)


class SendService(unittest.TestCase):
    """#18 section 2: no station transmit world. The resolver is gone; a send carries its own
    service, or the core takes its destination's from the book. The core routes."""

    def test_the_world_resolver_is_retired(self):
        for name in ("station_world", "transmit_world", "cross_world", "item_world", "core_world", "send_checked"):
            self.assertFalse(hasattr(gale_msg, name), name)

class Addresses(unittest.TestCase):
    """The core's address rules, from one place (gale_msg.is_station, is_ri). Made-up values."""

    def test_station_edges(self):
        ok = ("A", "1", "1234", "K9-TEST", "-K9", "K9-", "ABCDEFGHIJKLMNOP", "A" * 16, "1" * 16, "-" * 16)
        bad = ("", "A" * 17, "ABCDEFGHIJKLMNOPQ", "k9test", "K9 TEST", "K9@", "K9/A", "K9_A", " K9", "K9\n", None, 9)
        for s in ok:
            self.assertTrue(gale_msg.is_station(s), s)
        for s in bad:
            self.assertFalse(gale_msg.is_station(s), s)

    def test_ri_edges(self):
        ok = ("RAM", "R12", "1A2", "RAAM-COL", "R" * 12, "R" + "1" * 11, "1" * 11 + "R", "A-B")
        bad = ("RA", "R" * 13, "R" + "1" * 12, "123", "1" * 12, "-RAM", "RAM-", "-R-", "ram", "RA M", "RA@M",
               "", None)
        for s in ok:
            self.assertTrue(gale_msg.is_ri(s), s)
        for s in bad:
            self.assertFalse(gale_msg.is_ri(s), s)

    def test_parse_send_uses_the_station_rule(self):
        self.assertEqual(gale_msg.parse_send("ABCDEFGHIJKLMNOP FAKE")[:3], ("ABCDEFGHIJKLMNOP", "R", "FAKE"))
        self.assertEqual(gale_msg.parse_send("K9-FAKE FAKE")[0], "K9-FAKE")
        self.assertEqual(gale_msg.parse_send("1234 FAKE")[0], "1234")
        self.assertEqual(gale_msg.parse_send("ABCDEFGHIJKLMNOPQ FAKE")[3], "station: letters, digits and -, at most 16")


if __name__ == "__main__":
    unittest.main()
