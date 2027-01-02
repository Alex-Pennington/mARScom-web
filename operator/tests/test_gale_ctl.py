#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Tests for tools/gale_ctl.py (the scanner control and send code), lqa_db's scans and
tools/gale_tx.py's payload path.

  python3 -I tests/test_gale_ctl.py

Every fixture is made here, in a fresh directory under $TMPDIR. Stations, labels and
channels are made up: the channels 1111.500, 1234.500 and 1334.500 kHz, the window centres
1200, 1250, 1300 and 1400 kHz and the labels FAKE-* are fake, chosen not to be anyone's
channel. Station addresses are AAA, BBB ..., all made up.

EndToEnd runs build/ale-scan --replay (on noise from tests/make_iq.py) with its control
socket and a private build/ale-engine on a free local port, and drives them through
gale_ctl: hold, release, record, plan. It needs build/ale-scan and build/ale-engine
(cmake --build build), numpy and scipy; without them it is skipped. It takes about a
minute and writes about 180 MB under $TMPDIR, removed afterwards.
"""
import json
import os
import shutil
import signal
import socket
import stat
import subprocess
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(REPO, "tools"))

import gale_ctl  # noqa: E402
import lqa_db  # noqa: E402

FAKE_KHZ = 1234.5  # fake channel


class Base(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp(prefix="gale_ctl_")
        self.addCleanup(shutil.rmtree, self.d)
        self.now = time.time()

    def path(self, *p):
        q = os.path.join(self.d, *p)
        os.makedirs(os.path.dirname(q), exist_ok=True)
        return q

    def write(self, rel, text, mtime=None):
        p = self.path(rel)
        with open(p, "w") as f:
            f.write(text)
        if mtime is not None:
            os.utime(p, (mtime, mtime))
        return p


FAKE_GALE_TX = """#!{exe}
# A stand-in for gale-tx (docs/gale-tx.md): its arguments, its JSON line, its exit status.
import json, sys
a = sys.argv[1:]
arg = lambda k: a[a.index(k) + 1]
with open(arg("--out") + ".argv", "w") as f:
    json.dump(a, f)
data = open(arg("--in"), "rb").read()
if b"REFUSE" in data:
    sys.stderr.write("gale-tx: the payload holds the 110A EOM bit pattern\\n")
    sys.exit(2)
with open(arg("--out"), "wb") as f:
    f.write(b"RIFF" + bytes(40))
print(json.dumps({{"out": arg("--out"), "mode": arg("--mode"), "bytes": len(data), "seconds": 1.0, "sha256": "0"}}))
"""

class Send(Base):
    """gale_ctl's send code: the test prefix, the text check, start_send with a stand-in
    gale-tx; and the real gale-tx's payload path."""

    def fake_tx(self):
        p = self.path("bin", "gale-tx")
        with open(p, "w") as f:
            f.write(FAKE_GALE_TX.format(exe=sys.executable))
        os.chmod(p, 0o755)
        return p

    def test_test_prefix(self):
        # Alex, 2026-11-24: every test message starts with DE AAM402.
        self.assertEqual(gale_ctl.TEST_PREFIX, "DE AAM402")
        self.assertEqual(gale_ctl.with_test_prefix("FAKE"), "DE AAM402 FAKE")
        self.assertEqual(gale_ctl.with_test_prefix("DE AAM402 FAKE"), "DE AAM402 FAKE")
        self.assertEqual(gale_ctl.with_test_prefix("DE AAM402"), "DE AAM402")
        self.assertEqual(gale_ctl.with_test_prefix("de aam402 FAKE"), "DE AAM402 de aam402 FAKE")  # exact case

    def test_start_send_keeps_text_that_has_the_prefix(self):
        tx = self.fake_tx()
        job, err = gale_ctl.start_send(tx, os.path.join(self.d, "tx2"), "DE AAM402 FAKE", "600S")
        self.assertIsNone(err)
        self.assertEqual(job["text"], "DE AAM402 FAKE")
        job["proc"].communicate()

    def test_start_send_refuses_an_unknown_mode(self):
        tx = self.fake_tx()
        job, err = gale_ctl.start_send(tx, os.path.join(self.d, "tx"), "FAKE", "2400L")
        self.assertIsNone(job)
        self.assertIn("one of 600S 1200S 2400S", err)

    def test_gale_tx_carries_payload_files_byte_exact(self):
        # The real gale-tx carries any payload file (Harris, STANAG 5066, core bursts) as it
        # is: no test prefix there. Its backend here is a stand-in that keeps what it is given.
        try:
            import numpy  # noqa: F401
            import scipy  # noqa: F401
        except ImportError:
            self.skipTest("gale-tx needs numpy and scipy")
        be, given = self.path("bin", "fake-m110a_tx_file"), self.path("given.bin")
        with open(be, "w") as f:
            f.write(f"#!{sys.executable}\n"
                    "import os, shutil, sys\n"
                    "if sys.argv[1:] == ['--ending']:\n"
                    "    print('eom+flush')\n"
                    "    sys.exit(0)\n"
                    "shutil.copy(sys.argv[2], os.environ['FAKE_GIVEN'])\n"
                    "open(sys.argv[3], 'wb').write(bytes([0, 64]) * 4800)\n")
        os.chmod(be, 0o755)
        env = dict(os.environ, GALE_M110A_TX_FILE=be, FAKE_GIVEN=given)
        for n, payload in enumerate((b"FAKE HELLO", bytes(range(1, 200)))):
            inp, out = self.path(f"p{n}.bin"), self.path(f"p{n}.wav")
            with open(inp, "wb") as f:
                f.write(payload)
            r = subprocess.run([sys.executable, "-I", os.path.join(REPO, "tools", "gale_tx.py"), "--waveform",
                                "110a", "--mode", "600S", "--in", inp, "--out", out],
                               capture_output=True, text=True, env=env, timeout=120)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(json.loads(r.stdout.splitlines()[-1])["bytes"], len(payload))
            with open(given, "rb") as f:
                self.assertEqual(f.read(), payload)  # byte-exact, no DE AAM402

    def test_check_text(self):
        self.assertIsNone(gale_ctl.check_text("FAKE MESSAGE"))
        self.assertEqual(gale_ctl.check_text(""), "empty message")
        self.assertEqual(gale_ctl.check_text("   "), "empty message")
        self.assertEqual(gale_ctl.check_text("café"), "printable ASCII only")
        self.assertEqual(gale_ctl.check_text("A\tB"), "printable ASCII only")
        self.assertIn("at most", gale_ctl.check_text("X" * (gale_ctl.TX_MAX_CHARS + 1)))
        self.assertEqual(gale_ctl.TX_MODES, ("600S", "1200S", "2400S"))


class Incremental(Base):
    """The incremental scans give the same results as doing it all again: lqa_db's address
    and message scans fed a word at a time, and gale_ctl's cached captures list. Words are
    made up (stations AAA ... and the fake channels of this file)."""

    W = staticmethod(lambda t, c, word="123456": {"type": t, "chars": c, "word": word})

    def test_scans_match_main_and_every_prefix(self):
        W = self.W
        fx = [W("TO", "BBB"), W("DATA", "B1@"), W("DATA", "B1@"), W("TO", "BBB"), W("TIS", "AAA"), W("REP", "A2@"),
              W("CMD", "HEL"), W("DATA", "LO "), W("REP", "WOR"), W("CMD", "a\x01\x02", "61C0A5"), W("CMD", "@@@"),
              W("TWAS", "AAA"), W("DATA", "@@@"), W("THRU", "CC@")]
        # Golden values: what lqa_db.addresses and messages returned before they became scans (07c113f).
        self.assertEqual(lqa_db.addresses(fx), [("TO", "BBBB1"), ("TO", "BBB"), ("TIS", "AAAA2"), ("TWAS", "AAA"),
                                                ("THRU", "CC")])
        self.assertEqual(lqa_db.messages(fx), ["HELLO WOR", "CMD-0x07"])
        a, m = lqa_db.AddressScan(), lqa_db.MessageScan()
        for k, w in enumerate(fx):
            a.feed(w)
            m.feed(w)
            self.assertEqual(a.result(), lqa_db.addresses(fx[:k + 1]))
            self.assertEqual(m.result(), lqa_db.messages(fx[:k + 1]))
            self.assertEqual(m.texts(), [x for x in lqa_db.messages(fx[:k + 1]) if not x.startswith("CMD-")])
        bad = fx[:7] + [W("CMD", "a\x01\x02", "zz")] + fx[7:]  # a command word that does not decode
        with self.assertRaises(ValueError):
            lqa_db.messages(bad)

    def test_capture_list_matches_a_fresh_listing(self):
        d = os.path.join(self.d, "captures")
        cl = gale_ctl.CaptureList(d)
        self.assertIsNone(cl.list(6))
        os.makedirs(d, exist_ok=True)

        def same():
            self.assertEqual(cl.list(6), gale_ctl.list_captures(d, 6))

        same()
        for i in range(8):
            self.write(f"captures/2000010{i}T000000Z_1234.5kHz.wav", "RIFF" + "x" * (100 + i))
            if i % 2:
                self.write(f"captures/2000010{i}T000000Z_1234.5kHz.json", json.dumps({"seconds": i, "khz": FAKE_KHZ}))
            same()
        p = self.path("captures", "20000107T000000Z_1234.5kHz")
        with open(p + ".wav", "a") as f:  # an open capture grows: its size is new each time
            f.write("y" * 1000)
        same()
        with open(p + ".json", "w") as f:  # a sidecar rewritten in place
            f.write(json.dumps({"seconds": 99, "khz": FAKE_KHZ}))
        os.utime(p + ".json", ns=(time.time_ns() + 10**9,) * 2)
        same()
        self.assertEqual(cl.list(6)[0]["sidecar"]["seconds"], 99)
        self.write("captures/20000106T000000Z_1234.5kHz.json", "{torn")
        same()
        os.remove(p + ".wav")
        same()

    def test_capture_list_sees_a_file_added_in_the_same_mtime_tick(self):
        from unittest import mock
        d = os.path.join(self.d, "captures")
        os.makedirs(d)
        self.write("captures/20000101T000000Z_1234.5kHz.wav", "RIFF" + "x" * 100)
        t = os.stat(d).st_mtime_ns
        cl = gale_ctl.CaptureList(d)
        with mock.patch.object(gale_ctl.time, "time_ns", return_value=t):  # listed in the dir's own tick
            self.assertEqual(len(cl.list(6)), 1)
        self.write("captures/20000102T000000Z_1234.5kHz.wav", "RIFF" + "x" * 100)
        os.utime(d, ns=(t, t))  # a coarse clock: the add leaves the dir's mtime as it was
        self.assertEqual(cl.list(6), gale_ctl.list_captures(d, 6))
        self.assertEqual(len(cl.list(6)), 2)

    def test_capture_list_rereads_a_sidecar_rewritten_in_the_same_mtime_tick(self):
        from unittest import mock
        d = os.path.join(self.d, "captures")
        os.makedirs(d)
        self.write("captures/20000101T000000Z_1234.5kHz.wav", "RIFF" + "x" * 100)
        side = self.write("captures/20000101T000000Z_1234.5kHz.json", json.dumps({"seconds": 1, "khz": FAKE_KHZ}))
        t = os.stat(side).st_mtime_ns
        cl = gale_ctl.CaptureList(d)
        with mock.patch.object(gale_ctl.time, "time_ns", return_value=t):  # read in the sidecar's own tick
            self.assertEqual(cl.list(6)[0]["sidecar"]["seconds"], 1)
        with open(side, "w") as f:  # rewritten in place
            f.write(json.dumps({"seconds": 2, "khz": FAKE_KHZ}))
        os.utime(side, ns=(t, t))  # a coarse clock: the rewrite leaves its mtime as it was
        self.assertEqual(cl.list(6), gale_ctl.list_captures(d, 6))
        self.assertEqual(cl.list(6)[0]["sidecar"]["seconds"], 2)



class FakeServer:
    """A stand-in for ale-scan's socket: answers each line with replies[line] (or an
    error), and records what it was sent."""

    def __init__(self, path, replies):
        self.path, self.replies, self.got = path, replies, []
        self.s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.s.bind(path)
        self.s.listen(4)
        self.s.settimeout(5)
        import threading
        self.t = threading.Thread(target=self.run, daemon=True)
        self.t.start()

    def run(self):
        while True:
            try:
                c, _ = self.s.accept()
            except OSError:
                return
            with c:
                buf = b""
                while b"\n" not in buf:
                    d = c.recv(1024)
                    if not d:
                        break
                    buf += d
                line = buf.split(b"\n")[0].decode()
                self.got.append(line)
                r = self.replies.get(line, {"ok": False, "error": "unknown"})
                if r == "silent":
                    continue
                c.sendall((r if isinstance(r, str) else json.dumps(r)).encode() + b"\n")

    def close(self):
        self.s.close()


class Ctl(Base):
    def test_no_socket(self):
        r = gale_ctl.send_command(os.path.join(self.d, "absent.sock"), "status", timeout=1)
        self.assertFalse(r["ok"])
        self.assertIn("no control socket", r["error"])
        self.assertFalse(gale_ctl.send_command(None, "status")["ok"])

    def test_commands_sent(self):
        p = os.path.join(self.d, "c.sock")
        srv = FakeServer(p, {"status": {"ok": True, "state": "scan", "window": 2, "windows": 3, "plan": "fake.plan",
                                        "hold": None, "engine": True, "clock": "wwv", "wwv_blocks": 1},
                             "hold 2 600": {"ok": True, "order": "hold window 2 for 600 s", "window": 2},
                             "hold 1 30": {"ok": True}, "release": {"ok": True},
                             "record 1234.5 10": {"ok": True}, "plan fake_b": {"ok": True},
                             "bad": "not json"})
        self.addCleanup(srv.close)
        c = gale_ctl.Controller(p, timeout=2)
        self.assertEqual(c.status()["state"], "scan")
        self.assertTrue(c.hold(2)["ok"])
        self.assertTrue(c.hold("1", "30")["ok"])
        self.assertTrue(c.release()["ok"])
        self.assertTrue(c.record("1234.5", "10")["ok"])
        self.assertTrue(c.plan("fake_b")["ok"])
        self.assertEqual(srv.got, ["status", "hold 2 600", "hold 1 30", "release", "record 1234.5 10", "plan fake_b"])
        self.assertIn("not JSON", c.send("bad")["error"])
        # Caught before sending: nothing reaches the socket.
        n = len(srv.got)
        for r in (c.hold("x"), c.hold(1, "y"), c.record("", 5), c.record("a b", 5), c.record("1234.5", "z"),
                  c.plan("../x"), c.plan(""), c.send("status\nrelease"), c.hold(1, 901), c.hold(1, 0),
                  c.record("1234.5", 901)):
            self.assertFalse(r["ok"])
        self.assertEqual(len(srv.got), n)
        self.assertIn("window 2/3", gale_ctl.describe(c.status()))

    def test_no_reply_times_out(self):
        p = os.path.join(self.d, "s.sock")
        srv = FakeServer(p, {"status": "silent"})
        self.addCleanup(srv.close)
        r = gale_ctl.send_command(p, "status", timeout=0.5)
        self.assertFalse(r["ok"])

    def test_parse_input(self):
        self.assertEqual(gale_ctl.parse_input("hold", "", 3), ("hold", (3, gale_ctl.DEFAULT_HOLD_S)))
        self.assertEqual(gale_ctl.parse_input("hold", "", None), (None, None))
        self.assertEqual(gale_ctl.parse_input("hold", "2 60"), ("hold", ("2", "60")))
        self.assertEqual(gale_ctl.parse_input("record", "", 3), (None, None))
        self.assertEqual(gale_ctl.parse_input("record", "FAKE-NET 30"), ("record", ("FAKE-NET", "30")))
        self.assertIsNone(gale_ctl.parse_input("record", "x")[0])
        self.assertEqual(gale_ctl.parse_input("plan", "fake_b"), ("plan", ("fake_b",)))

    def caps(self):
        self.write("captures/20000101T000000Z_1234.5kHz.wav", "RIFF" + "x" * 16040)
        self.write("captures/20000101T000000Z_1234.5kHz.json",
                   json.dumps({"utc_start_unix": 946684800, "seconds": 12.5, "trigger": "net",
                               "label": "operator-FAKE-NET", "khz": FAKE_KHZ, "window": 1, "clock": "wwv"}))
        self.write("captures/20000102T000000Z_1234.5kHz.wav", "RIFF" + "x" * 32040)  # open: no sidecar
        self.write("captures/20000102T000000Z_1234.5kHz.json.tmp", "x")

    def test_captures_listed(self):
        self.caps()
        caps = gale_ctl.list_captures(os.path.join(self.d, "captures"))
        self.assertEqual([c["name"] for c in caps], ["20000102T000000Z_1234.5kHz", "20000101T000000Z_1234.5kHz"])
        self.assertIn("no sidecar", gale_ctl.capture_line(caps[0]))
        line = gale_ctl.capture_line(caps[1])
        for part in ("20000101T000000Z  12 s", "net", "operator-FAKE-NET", "window 1", "clock wwv"):
            self.assertIn(part, line)
        for c in caps:  # v1.9: never the frequency, neither the sidecar's khz nor the name's tag
            self.assertNotIn("1234.5", gale_ctl.capture_line(c))
        no_label = dict(caps[1], sidecar={k: v for k, v in caps[1]["sidecar"].items() if k != "label"})
        self.assertIn(", unlisted", gale_ctl.capture_line(no_label))
        self.assertIsNone(gale_ctl.list_captures(os.path.join(self.d, "nowhere")))

    def test_play(self):
        self.assertEqual(gale_ctl.play(os.path.join(self.d, "none.wav"), "null")[1], "no such capture")
        self.assertEqual(gale_ctl.play(__file__, aplay=None if False else "/nonexistent/aplay")[1][:6], "aplay:")
        if not gale_ctl.aplay_path():
            self.skipTest("no aplay")
        wav = self.path("silence.wav")
        import wave
        with wave.open(wav, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(8000)
            w.writeframes(b"\0\0" * 800)
        p, err = gale_ctl.play(wav, "null")  # ALSA's null device: nothing is heard
        self.assertIsNone(err)
        self.assertEqual(p.wait(timeout=10), 0)


BUILD = os.environ.get("GALE_BUILD", os.path.join(REPO, "build"))
RATE = 1000000            # a multiple of 8 kHz (channels) and of 500 kS/s (the WWV feed)
FAKE_WWV_HZ = 1500000     # fake WWV band: tuned 100 kHz below, at 1400 kHz

FAKE_WWV_LIVE = """#!/usr/bin/python3 -I
# Stand-in for phoenix-wwv's wwv_live: one CONFIRMED CLOCK line after a second of input.
import json, sys, time
n, said = 0, False
while True:
    b = sys.stdin.buffer.read(65536)
    if not b:
        break
    n += len(b)
    if not said and n >= 500000 * 4:
        print("CLOCK " + json.dumps({"confirmed": True, "utc_minus_anchor_s": 0.0012, "sigma_ms": 2.0,
                                     "t_unix": time.time(), "band_khz": 1500}), flush=True)
        said = True
"""


def plan_text(windows, rate=RATE, wwv="60 1"):
    lines = ["service amateur", f"rate {rate}", "bw_khz 800", "dwell 1", f"wwv {FAKE_WWV_HZ} {wwv}"]
    lines += [f"window {c} " + " ".join(str(d) for d in ds) for c, ds in windows]
    lines.append("voice 1234500:FAKE-NET")  # a label; voice capture never starts on noise
    return "\n".join(lines) + "\n"


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


@unittest.skipUnless(os.access(os.path.join(BUILD, "ale-scan"), os.X_OK)
                     and os.access(os.path.join(BUILD, "ale-engine"), os.X_OK), "build/ale-scan, ale-engine not built")
class EndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            import numpy  # noqa: F401
            import scipy  # noqa: F401
        except ImportError:
            raise unittest.SkipTest("make_iq.py needs numpy and scipy")
        # A fresh directory per run, so an old run's files never collide with this one's.
        cls.d = tempfile.mkdtemp(prefix="gale_e2e_", dir=os.environ.get("TMPDIR") or None)
        d = cls.d
        cls.iq = os.path.join(d, "noise.cs16")
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "make_iq.py"), cls.iq, "--rate", str(RATE),
                            "--center-khz", "1200", "--secs", "45", "--noise-dbfs", "-50"],
                           capture_output=True, text=True, timeout=300)
        if r.returncode:
            shutil.rmtree(d)
            raise RuntimeError("make_iq.py: " + r.stderr)
        cls.plans = os.path.join(d, "plans")
        os.makedirs(cls.plans)
        with open(os.path.join(cls.plans, "fake_a.plan"), "w") as f:
            f.write(plan_text([(1200000, [1234500, 1111500]), (1300000, [1334500])]))
        with open(os.path.join(cls.plans, "fake_b.plan"), "w") as f:
            f.write(plan_text([(1200000, [1234500]), (1250000, [1234500]), (1300000, [1334500])]))
        with open(os.path.join(cls.plans, "fake_c.plan"), "w") as f:
            f.write(plan_text([(1200000, [1234500])], rate=2000000))
        with open(os.path.join(cls.plans, "fake_big.plan"), "w") as f:  # over 64 KiB
            f.write(plan_text([(1200000, [1234500])]) + "# padding\n" * 8000)
        with open(os.path.join(cls.plans, "fake_many.plan"), "w") as f:  # over 256 channels
            f.write(plan_text([(1200000, [1100000 + 400 * i for i in range(300)])]))
        outside = os.path.join(d, "outside.plan")
        with open(outside, "w") as f:
            f.write(plan_text([(1200000, [1234500])]))
        os.symlink(outside, os.path.join(cls.plans, "fake_link.plan"))
        with open(os.path.join(cls.plans, "fake_w.plan"), "w") as f:  # WWV due every 12 s
            f.write(plan_text([(1200000, [1234500]), (1300000, [1334500])], wwv="0.2 0.05"))
        cls.wwv_live = os.path.join(d, "fake_wwv_live")
        with open(cls.wwv_live, "w") as f:
            f.write(FAKE_WWV_LIVE)
        os.chmod(cls.wwv_live, 0o700)
        cls.caps = os.path.join(d, "captures")
        cls.wwv = os.path.join(d, "wwv")
        os.makedirs(cls.caps)
        port = free_port()
        cls.engine_log = open(os.path.join(d, "engine.log"), "w")
        cls.engine = subprocess.Popen([os.path.join(BUILD, "ale-engine"), "--listen", f"127.0.0.1:{port}",
                                       "--captures", cls.caps], stdout=subprocess.DEVNULL, stderr=cls.engine_log)
        time.sleep(0.5)
        cls.sock = os.path.join(d, "ale-scan.sock")
        cls.scan_log = open(os.path.join(d, "ale-scan.log"), "w")
        replay = []
        for c in (1200000, 1250000, 1300000, FAKE_WWV_HZ - 100000):
            replay += ["--replay", f"{c}={cls.iq}"]
        cls.scan = subprocess.Popen([os.path.join(BUILD, "ale-scan"), "--plan", os.path.join(cls.plans, "fake_a.plan"),
                                     *replay, "--replay-realtime", "--t0", str(int(time.time())),
                                     "--engine", f"127.0.0.1:{port}", "--wwv-live", cls.wwv_live,
                                     "--wwv-dir", cls.wwv, "--wwv-first-mins", "1", "--threads", "2",
                                     "--max-hold-secs", "2", "--control", cls.sock, "-v"],
                                    stdout=subprocess.DEVNULL, stderr=cls.scan_log)
        cls.ctl = gale_ctl.Controller(cls.sock, timeout=5)

    @classmethod
    def tearDownClass(cls):
        for p in (cls.scan, cls.engine):
            if p.poll() is None:
                p.send_signal(signal.SIGTERM)
                try:
                    p.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    p.kill()
        cls.scan_log.close()
        cls.engine_log.close()
        if os.environ.get("GALE_E2E_KEEP"):
            print(f"\nkept {cls.d}", file=sys.stderr)
        else:
            shutil.rmtree(cls.d)

    def wait_for(self, pred, timeout, what):
        end = time.time() + timeout
        st = None
        while time.time() < end:
            st = self.ctl.status()
            if st.get("ok") and pred(st):
                return st
            self.assertIsNone(self.scan.poll(), "ale-scan exited")
            time.sleep(0.2)
        self.fail(f"timed out waiting for {what}; last status {st}")

    def windows_seen(self, secs):
        seen, last = [], None
        end = time.time() + secs
        while time.time() < end:
            st = self.ctl.status()
            self.assertTrue(st.get("ok"), st)
            seen.append(st["window"])
            last = st
            time.sleep(0.2)
        return seen, last

    def test_hold_release_record_plan(self):
        # The start: a WWV block (this process has no counter fix yet), then scanning.
        st = self.wait_for(lambda s: s["state"] == "scan" and s["window"] >= 1 and s["clock_counter"], 30,
                           "scanning after the WWV block")
        self.assertEqual(st["plan"], "fake_a.plan")
        self.assertEqual(st["windows"], 2)
        self.assertEqual(st["clock"], "wwv")
        self.assertTrue(st["engine"])
        blocks = st["wwv_blocks"]
        anchor = os.stat(os.path.join(self.wwv, "anchor.json")).st_mtime_ns
        with open(os.path.join(self.wwv, "clock_history.jsonl")) as f:
            fixes = len(f.readlines())
        self.assertEqual(fixes, 1)

        # Bad orders are refused with a reason, and ale-scan goes on.
        for line, why in (("transmit", "unknown command"), ("hold 9", "window(s)"), ("hold 0", "WINDOW"),
                          ("record 1999.5 5", "not in the plan"), ("record NOPE 5", "no channel labelled"),
                          ("plan fake_c", "rate or bw_khz differs"), ("plan absent", "no plan absent"),
                          ("plan fake_big", "bytes"), ("plan fake_many", "256 channels"),
                          ("plan fake_link", "outside the plan directory"), ("hold 1 901", "at most 900"),
                          ("hold 1 0x10", "SECONDS"),
                          ("plan ../plans/fake_b.plan", "NAME must be")):
            r = self.ctl.send(line)
            self.assertFalse(r["ok"], line)
            self.assertIn(why, r["error"], line)
        self.assertIsNone(self.scan.poll())

        # Scanning moves between the windows.
        seen, _ = self.windows_seen(4)
        self.assertEqual(set(seen), {1, 2}, seen)

        # hold 2: the window stops moving; visits go on (each at most 2 s) and time runs.
        self.assertTrue(self.ctl.hold(2)["ok"])
        st0 = self.wait_for(lambda s: s["state"] == "held" and s["window"] == 2, 10, "the hold")
        self.assertEqual(st0["hold"]["window"], 2)
        self.assertGreater(st0["hold"]["left_s"], 500)  # the default: 600 s
        seen, st1 = self.windows_seen(5)
        self.assertEqual(set(seen), {2}, seen)
        self.assertGreater(st1["visits"], st0["visits"])
        self.assertGreater(st1["stream_unix"], st0["stream_unix"] + 3)

        # release: it moves again.
        self.assertTrue(self.ctl.release()["ok"])
        self.wait_for(lambda s: s["state"] == "scan" and s["hold"] is None, 10, "the release")
        seen, _ = self.windows_seen(4)
        self.assertEqual(set(seen), {1, 2}, seen)

        # record a channel by its plan label: its window is held while it records,
        # then the capture closes and scanning goes on.
        before = set(os.listdir(self.caps))
        r = self.ctl.record("FAKE-NET", 3)
        self.assertTrue(r["ok"], r)
        st = self.wait_for(lambda s: s["state"] == "recording", 10, "the recording")
        self.assertEqual(st["window"], 1)
        self.assertEqual(st["hold"]["record_channel"], 1)   # no frequency in status (api.md)
        self.assertNotIn("record_khz", st["hold"])
        self.assertEqual(st["hold"]["record_label"], "operator-FAKE-NET")
        self.wait_for(lambda s: s["state"] == "scan", 15, "the end of the recording")
        end = time.time() + 10
        new = []
        while time.time() < end:
            new = sorted(set(os.listdir(self.caps)) - before)
            if any(n.endswith(".json") for n in new):
                break
            time.sleep(0.2)
        wavs = [n for n in new if n.endswith(".wav")]
        sides = [n for n in new if n.endswith(".json")]
        self.assertEqual(len(wavs), 1, new)
        self.assertEqual(sides, [wavs[0][:-4] + ".json"])
        with open(os.path.join(self.caps, sides[0])) as f:
            side = json.load(f)
        self.assertEqual(side["label"], "operator-FAKE-NET")
        self.assertEqual(side["trigger"], "net")
        self.assertAlmostEqual(side["khz"], 1234.5)
        self.assertGreaterEqual(side["seconds"], 3.0)
        self.assertLess(side["seconds"], 9.0)
        caps = gale_ctl.list_captures(self.caps)
        self.assertIn("operator-FAKE-NET", gale_ctl.capture_line(caps[0]))

        # plan fake_b, and a hold on the same connection right after it: the hold is
        # refused while the switch is pending, never accepted and lost.
        s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        s.settimeout(30)
        s.connect(self.sock)
        s.sendall(b"plan fake_b\nhold 2 60\n")
        buf = b""
        while buf.count(b"\n") < 2:
            chunk = s.recv(4096)
            self.assertTrue(chunk, buf)
            buf += chunk
        s.close()
        r1, r2 = (json.loads(x) for x in buf.split(b"\n")[:2])
        self.assertTrue(r1["ok"], r1)
        self.assertEqual((r1["plan"], r1["windows"], r1["releases_hold"]), ("fake_b.plan", 3, False))
        self.assertFalse(r2["ok"], r2)
        self.assertIn("plan switch is pending", r2["error"])
        st = self.wait_for(lambda s: s["plan"] == "fake_b.plan" and s["windows"] == 3 and s["window"] >= 1
                           and not s["plan_pending"], 10, "the plan switch")
        self.assertIsNone(st["hold"])
        self.assertEqual(st["plan_switches"], 1)
        seen, st = self.windows_seen(5)
        self.assertEqual(set(seen), {1, 2, 3}, seen)
        self.assertEqual(st["wwv_blocks"], blocks)
        self.assertTrue(st["clock_counter"])
        self.assertEqual(st["clock"], "wwv")
        self.assertEqual(os.stat(os.path.join(self.wwv, "anchor.json")).st_mtime_ns, anchor)
        with open(os.path.join(self.wwv, "clock_history.jsonl")) as f:
            self.assertEqual(len(f.readlines()), fixes)
        self.assertIsNone(self.scan.poll())
        mode = os.stat(self.sock).st_mode
        self.assertTrue(stat.S_ISSOCK(mode))
        self.assertEqual(mode & 0o777, 0o600)
        # A hold on the new plan is taken now that it is in use.
        r = self.ctl.hold(3, 30)
        self.assertEqual((r["ok"], r["window"]), (True, 3))
        self.wait_for(lambda s: s["state"] == "held" and s["window"] == 3, 10, "the hold on fake_b")
        self.assertTrue(self.ctl.release()["ok"])

    def test_wwv_during_hold(self):
        # A second scanner (decoding locally: the engine serves one front end) on a plan
        # whose WWV block falls due every 12 s. A hold does not stop it: the block runs,
        # then the held window comes back, and --cycles-style cycle starts go on.
        sock = os.path.join(self.d, "w.sock")
        wwv = os.path.join(self.d, "wwv_w")
        replay = []
        for c in (1200000, 1300000, FAKE_WWV_HZ - 100000):
            replay += ["--replay", f"{c}={self.iq}"]
        with open(os.path.join(self.d, "ale-scan-w.log"), "w") as log:
            p = subprocess.Popen([os.path.join(BUILD, "ale-scan"), "--plan", os.path.join(self.plans, "fake_w.plan"),
                                  *replay, "--replay-realtime", "--t0", str(int(time.time())), "--wwv-live",
                                  self.wwv_live, "--wwv-dir", wwv, "--wwv-first-mins", "1", "--threads", "2",
                                  "--max-hold-secs", "2", "--control", sock, "-v"],
                                 stdout=subprocess.DEVNULL, stderr=log)
            try:
                c = gale_ctl.Controller(sock, timeout=5)
                end = time.time() + 30
                st = None
                while time.time() < end:
                    st = c.status()
                    if st.get("ok") and st["state"] == "scan" and st["wwv_blocks"] >= 1:
                        break
                    time.sleep(0.2)
                self.assertTrue(st and st.get("ok") and st["wwv_blocks"] >= 1, st)
                self.assertTrue(c.hold(1, 60)["ok"])
                end = time.time() + 10
                while time.time() < end and not (st.get("state") == "held" and st.get("window") == 1):
                    time.sleep(0.2)
                    st = c.status()
                self.assertEqual((st["state"], st["window"]), ("held", 1), st)
                blocks = st["wwv_blocks"]
                states = set()
                end = time.time() + 25
                while time.time() < end and not (st["wwv_blocks"] > blocks and st["state"] == "held"):
                    time.sleep(0.2)
                    st = c.status()
                    self.assertTrue(st.get("ok"), st)
                    states.add(st["state"])
                    if st["state"] not in ("wwv", "starting"):
                        self.assertEqual(st["window"], 1, st)  # held: only window 1 between blocks
                self.assertGreater(st["wwv_blocks"], blocks, "no WWV block during the hold")
                self.assertIn("wwv", states)  # the block's own state is published while it runs
                self.assertEqual((st["state"], st["window"], st["hold"]["window"]), ("held", 1, 1), st)
                self.assertIsNone(p.poll())
            finally:
                p.send_signal(signal.SIGTERM)
                try:
                    p.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    p.kill()


class CaptureNames(unittest.TestCase):
    """v1.9: a channel is its label, else "unlisted", never its frequency."""

    def test_capture_name_drops_the_dial_tag(self):
        self.assertEqual(gale_ctl.capture_name("20000101T000000Z_1234.5kHz"), "20000101T000000Z")
        self.assertEqual(gale_ctl.capture_name("20000101T000000Z_1234kHz"), "20000101T000000Z")
        self.assertEqual(gale_ctl.capture_name("20000101T000000Z"), "20000101T000000Z")

    def test_describe_names_the_recorded_channel(self):
        base = {"ok": True, "state": "recording", "window": 2, "windows": 3, "plan": "p"}
        st = dict(base, hold={"window": 2, "record_khz": 1234.5, "record_label": "FAKE-REC"})
        self.assertIn("recording FAKE-REC", gale_ctl.describe(st))
        self.assertNotIn("1234.5", gale_ctl.describe(st))
        st = dict(base, channel_labels=["FAKE-A", "FAKE-B"], hold={"window": 2, "record_channel": 1})
        self.assertIn("recording FAKE-B", gale_ctl.describe(st))
        st = dict(base, channel_labels=["FAKE-A", None], hold={"window": 2, "record_channel": 1})
        self.assertIn("recording unlisted", gale_ctl.describe(st))
        st = dict(base, hold={"window": 2, "record_khz": 1234.5})
        self.assertIn("recording unlisted", gale_ctl.describe(st))
        self.assertNotIn("1234.5", gale_ctl.describe(st))


if __name__ == "__main__":
    unittest.main()
