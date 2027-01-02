#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Tests for tools/gale_msg.py, the client of the message core.

  python3 -I tests/test_gale_msg.py

The client tests here run against no core, or against the real core (RealCore). Stations
(A, B, FAKEB, FAKEA1, FAKEB1) and every message text are made up.

RealCore runs two appliance-core processes joined by their loopback modem pair and
sends a message from A to B, then composes one through the core's guided form,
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

# Every fixture here is a MARS station unless its test says otherwise (v1.9: no world setting
# and no local/net_plans is a first-boot amateur station, whose core traffic is refused).
os.environ["GALE_WORLD"] = "mars"

LEVEL_ORDER = {"error": 0, "warning": 1, "tip": 2}  # an issue's level, errors first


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
        # cwd: the core writes keying.json where it runs; keep it in the scratch, out of the checkout.
        return subprocess.Popen([os.path.abspath(os.environ["PNA_CORE_BIN"]), "--loopback-pair", calls, "--db-dir", tmp,
                                 "--api-port", str(port), "--services-dir", services, "--services-unlocked",
                                 "--rx-service", "mars"], cwd=tmp, stdout=subprocess.DEVNULL, stderr=err)

    def ready(self, port, peer):
        """Both out of EMCON, as each start of a core is in it, and `peer` in the first one's Station book."""
        import emcon_start  # tools/ of the assembled station
        for p in (port, port + 1):
            emcon_start.release(lambda req, p=p: gale_msg.request(p, req), lambda line: None, "test core")
        r = gale_msg.request(port, {"cmd": "book_put", "name": peer, "kind": "station", "call": peer,
                                    "service": "mars"})
        self.assertTrue(r.get("ok"), r)

    def wait_pair(self, port, p, err):
        for _ in range(200):  # up to 20 s: a loaded box starts the pair slowly
            if gale_msg.status(port).get("ok") and gale_msg.status(port + 1).get("ok"):
                return
            time.sleep(0.1)
        err.seek(0)
        self.fail(f"appliance-core did not answer status on both ports within 20 s "
                  f"(exit {p.poll()}): {err.read()[-400:]}")

    def wait_acked(self, port, mid=None):
        """True when the message (or the newest one) is acked, within 10 s."""
        for _ in range(100):
            if mid is None:
                ms = gale_msg.listing(port, 1).get("messages") or []
                m = ms[0] if ms else {}
            else:
                m = (gale_msg.request(port, {"cmd": "get", "id": mid}).get("messages") or [{}])[0]
            if m.get("state") == "acked":
                return True
            time.sleep(0.1)
        return False

    def received(self, port, text):
        """The messages on `port` whose text holds `text`, within 10 s."""
        for _ in range(100):
            ms = [m for m in (gale_msg.listing(port, 20).get("messages") or []) if isinstance(m, dict)
                  and text in str(m.get("body", ""))]
            if ms:
                return ms
            time.sleep(0.1)
        return []

    def test_a_to_b_through_the_send_screen(self):
        tmp = tempfile.mkdtemp(prefix="gale_msg_core_")
        port = free_port_pair()
        err = open(os.path.join(tmp, "core.stderr"), "w+")
        p = self.start_pair(tmp, "FAKEA1,FAKEB1", port, err)  # the book takes no one-letter call
        try:
            self.wait_pair(port, p, err)
            self.ready(port, "FAKEB1")
            # What the Send screen sends: the station, the precedence and the text, as parse_send reads them.
            to, prec, body, why = gale_msg.parse_send("FAKEB1 P FAKE OUT AND BACK")
            self.assertIsNone(why)
            self.assertEqual((to, prec, body), ("FAKEB1", "P", "FAKE OUT AND BACK"))
            r = gale_msg.send(port, to, prec, body)
            self.assertTrue(r.get("ok"), r)  # queued on the core
            self.assertTrue(r.get("id"), r)
            self.assertTrue(self.wait_acked(port))
            got = self.received(port + 1, "FAKE OUT AND BACK")
            self.assertTrue(got)
            self.assertEqual(gale_msg.PRECS.get(str(got[0].get("prec", ""))[:1]), "PRIORITY")
            self.assertIn("FAKE OUT AND BACK", gale_msg.message_line(got[0], time.time()))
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
            self.wait_pair(port, p, err)
            self.ready(port, "FAKEB1")
            lg = gale_msg.log(port, 0)
            self.assertTrue(lg.get("ok"), lg)
            after = int(lg.get("last", 0))
            self.assertGreater(after, 0)  # the start-up line was read
            r = gale_msg.compose_templates(port)
            self.assertTrue(r.get("ok"), r)
            ids = [t["id"] for t in (r.get("templates") or []) if isinstance(t, dict) and t.get("id")]
            self.assertEqual(ids, FORMS)
            form = gale_msg.compose_form(port, "FREE_FORM")
            self.assertTrue(form.get("ok"), form)
            tpl = form.get("template", "FREE_FORM")
            fields = [f for f in (form.get("fields") or []) if isinstance(f, dict) and f.get("key")]
            keys = [f["key"] for f in fields]
            vals = {f["key"]: str(f.get("default", "")) for f in fields}
            check = lambda: gale_msg.compose_check(port, tpl, vals)  # noqa: E731
            issues = lambda ck, key=None: sorted(  # noqa: E731
                [i for i in (ck.get("issues") or []) if isinstance(i, dict)
                 and (key is None or (i.get("field") or "") == key)],
                key=lambda i: LEVEL_ORDER.get(i.get("level"), 3))
            errors = lambda ck: [i for i in issues(ck) if i.get("level") == "error"]  # noqa: E731
            ready = lambda ck: bool(ck.get("ok") and ck.get("ready") and not errors(ck))  # noqa: E731
            self.assertFalse(ready(check()))
            self.assertIn("wrap", keys)
            self.assertEqual(vals["wrap"], "N")  # off by default
            vals.update({"routing": "fakeb1", "to_station": "FAKEB1", "to": "FAKEB1/FAKE STATION TWO",
                         "text": "FAKE COMPOSE ROUND TRIP"})
            self.assertIn("routing", {i["field"] for i in errors(check())})  # lower case
            adv = gale_msg.compose_advise(port, tpl, vals, "routing")
            self.assertTrue(adv.get("ok"), adv)
            self.assertEqual(adv.get("source", "builtin"), "builtin")
            for _ in range(len(keys)):  # whatever errors stand: the core's right value, as an operator would
                errs = errors(check())
                if not errs:
                    break
                key = errs[0]["field"]
                for i in issues(check(), key):
                    ex = i.get("example")
                    if ex not in (None, "") and str(ex) != vals.get(key):
                        vals[key] = str(ex)
                        break
            ck = check()
            self.assertTrue(ready(ck), issues(ck))
            self.assertEqual(vals["routing"], "FAKEB1")  # the core's right value
            vals["text"] = "FAKE " + "X" * 75  # a word too long to break, with lines broken at 69
            vals["wrap"] = "Y"
            self.assertIn("wrap", {i["field"] for i in errors(check())})
            vals["wrap"] = "N"
            self.assertNotIn("wrap", {i["field"] for i in errors(check())})
            vals["text"] = "FAKE COMPOSE ROUND TRIP"
            ck = check()
            self.assertTrue(ready(ck), issues(ck))
            self.assertIn("FAKE COMPOSE ROUND TRIP", str(ck.get("preview", "")))
            r = gale_msg.compose_send(port, tpl, vals)
            self.assertTrue(r.get("ok"), r)
            mid = str(r.get("id", ""))
            self.assertTrue(mid.startswith("FAKEA1-"), r)
            self.assertTrue(self.wait_acked(port, mid))
            lg = gale_msg.log(port, after)
            self.assertTrue(lg.get("ok"), lg)
            self.assertTrue(lg.get("events"))  # only the new log lines are read
            self.assertGreater(int(lg.get("last", after)), after)
            self.assertTrue(self.received(port + 1, "FAKE COMPOSE ROUND TRIP"))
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
