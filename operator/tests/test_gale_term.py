#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Tests for tools/gale_term.py (the terminal) and tools/gale_ctl.py (its command code).

  python3 -I tests/test_gale_term.py

Every fixture is made here, in a fresh directory under $TMPDIR. Stations, labels
and channels are made up: the channels 1111.500, 1234.500 and 1334.500 kHz, the
window centres 1200, 1250, 1300 and 1400 kHz and the labels FAKE-* are fake, chosen
not to be anyone's channel. Station addresses are AAA, BBB ... and the UI concept's
own samples (W1ABC, K2XYZ, N3DEF, W4GHI, K5JKL), all made up.

The M1 panel classes (Missing ... Lqa) test the Details view's text (gale_term.frame);
Screen and the classes after it test the concept screen (gale_term.render).

EndToEnd runs build/ale-scan --replay (on noise from tests/make_iq.py) with its
control socket and a private build/ale-engine on a free local port, and drives them
through gale_ctl: hold, release, record, plan. It needs build/ale-scan and
build/ale-engine (cmake --build build), numpy and scipy; without them it is skipped.
It takes about a minute and writes about 180 MB under $TMPDIR, removed afterwards.
"""
import hashlib
import json
import math
import os
import re
import shutil
import signal
import socket
import sqlite3
import stat
import struct
import subprocess
import sys
import tempfile
import time
import unittest
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
TOOL = os.path.join(REPO, "tools", "gale_term.py")
sys.path.insert(0, os.path.join(REPO, "tools"))

import gale_ctl  # noqa: E402
import gale_term  # noqa: E402
import lqa_db  # noqa: E402

# A send carries its own service (#18 section 2): gale-term reads the service tables through the
# one loader, and its own WAVs are of --service. Here the tables are the loader's fixtures
# (tests/fixtures/services), copied so that they are this user's and writable by no one else,
# and every terminal is made with --service SVC unless its test gives its own.
SVC = "test-svc"
_TABLES = tempfile.mkdtemp(prefix="gale_term_services_")
os.chmod(_TABLES, 0o755)
for _n in os.listdir(os.path.join(HERE, "fixtures", "services")):
    if _n.endswith(".json"):
        shutil.copy(os.path.join(HERE, "fixtures", "services", _n), os.path.join(_TABLES, _n))
        os.chmod(os.path.join(_TABLES, _n), 0o644)
os.environ["GREYBEARD_SERVICES_DIR"] = _TABLES
gale_term.SERVICES_OWNER_UID = os.getuid()
_parse_args = gale_term.parse_args


def _with_service(argv):
    argv = list(argv)
    return _parse_args(argv if "--service" in argv else argv + ["--service", SVC])


gale_term.parse_args = _with_service

FAKE_KHZ = 1234.5  # fake channel


def word(t, typ, chars, sinad=12.0, **extra):
    w = {"utc": "x", "unix": t, "clock": "host", "khz": FAKE_KHZ, "window": 1, "type": typ,
         "chars": chars, "word": "123456", "offset_hz": 0, "fec": 0, "votes": 3, "sinad": sinad,
         "engine": "remote"}
    w.update(extra)
    return json.dumps(w)


class Base(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp(prefix="gale_term_")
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

    def frame(self, *args, a=None):
        if a is None:
            a = gale_term.parse_args(["--dir", self.d, *args])
        return a, gale_term.dump(gale_term.frame(a, self.now))

    def call_words(self, t0, caller="AAA", called="BBB"):
        return "\n".join([word(t0, "TO", called), word(t0 + 0.4, "TO", called),
                          word(t0 + 0.8, "TIS", caller)]) + "\n"


class Missing(Base):
    def test_everything_missing(self):
        _, out = self.frame()
        self.assertIn("clock not set", out)
        self.assertIn("WWV  no fix (no data)", out)
        self.assertIn("== GPS no data", out)
        self.assertIn("== Calls no data", out)
        self.assertIn("health check: no data", out)
        self.assertIn("scanner log: no data", out)
        self.assertIn("no stations heard", out)

    def test_cli_once(self):
        r = subprocess.run([sys.executable, "-I", TOOL, "--dir", self.d, "--once"],
                           capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("clock not set", r.stdout)
        self.assertEqual(r.stderr, "")
        lines = r.stdout.splitlines()
        self.assertEqual(len(lines), 25)  # 80x25 by default
        self.assertTrue(all(len(l) <= 80 for l in lines))
        self.assertNotIn("\x1b", r.stdout)  # plain text: no colour codes
        r = subprocess.run([sys.executable, "-I", TOOL, "--dir", self.d, "--once", "--size", "nonsense"],
                           capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 2)

    def test_interval_never_below_1s(self):
        a = gale_term.parse_args(["--dir", self.d, "--interval", "0.05"])
        self.assertEqual(a.interval, 1.0)


class Calls(Base):
    def test_call_and_label(self):
        self.write("words-20000101.jsonl", "")
        self.write("words-20000102.jsonl", self.call_words(self.now - 30))
        self.write("test.plan", f"window 1 {int(FAKE_KHZ * 1000)}\nrecord {int(FAKE_KHZ * 1000)}:FAKE-NET\n")
        _, out = self.frame("--plan", os.path.join(self.d, "test.plan"))
        self.assertIn("words-20000102.jsonl", out)  # the newest day's log
        line = next(l for l in out.splitlines() if "AAA" in l and "->" in l)
        self.assertIn("BBB", line)
        self.assertIn("call", line)
        self.assertIn("FAKE-NET", line)
        self.assertIn("3w", line)

    def test_without_label_shows_unlisted(self):
        # v1.9: frequencies show only in the CHANNELS editor; no label is "unlisted"
        self.write("words.jsonl", self.call_words(self.now - 30))
        _, out = self.frame()
        self.assertIn("unlisted", out)
        self.assertNotIn("1234.5", out)

    def test_malformed_lines_skipped(self):
        text = ("not json at all\n" + json.dumps({"unix": "soon"}) + "\n" + self.call_words(self.now - 30)
                + '{"truncated": ')
        self.write("words-20000102.jsonl", text)
        _, out = self.frame()
        self.assertIn("2 malformed line(s) skipped", out)  # the torn last line is not counted yet
        self.assertIn("AAA", out)

    def test_new_word_appears_on_next_poll(self):
        p = self.write("words-20000102.jsonl", self.call_words(self.now - 60))
        a, out = self.frame()
        self.assertNotIn("CCC", out)
        with open(p, "a") as f:
            f.write(word(time.time(), "TIS", "CCC") + "\n")
        _, out = self.frame(a=a)
        line = next(l for l in out.splitlines() if "CCC" in l)
        self.assertIn("(on air)", line)

    def test_duplicate_word_counted_once(self):
        t = self.now - 30
        self.write("words.jsonl", word(t, "TIS", "AAA") + "\n" + word(t, "TIS", "AAA") + "\n")
        _, out = self.frame()
        self.assertIn(" 1w", out)

    def test_new_day_file_read_from_start(self):
        self.write("words-20000101.jsonl", self.call_words(self.now - 90))
        a, _ = self.frame()
        self.write("words-20000102.jsonl", self.call_words(self.now - 10, caller="DDD"))
        _, out = self.frame(a=a)
        self.assertIn("DDD", out)


class Clock(Base):
    def clock(self, t_unix, **kw):
        c = {"confirmed": True, "utc_minus_anchor_s": -0.0123, "sigma_ms": 3.0, "band_khz": 10000,
             "t_unix": t_unix, "drift_s_per_s": 0, "count_ppm": 1.25}
        c.update(kw)
        return self.write("wwv/clock.json", json.dumps(c) + "\n", mtime=t_unix)

    def test_fresh_fix(self):
        self.clock(self.now - 600)
        _, out = self.frame()
        self.assertIn("clock set: WWV fix, age 10 min", out)
        self.assertIn("offset -12.3 ms, sigma 3.0 ms, band 10 MHz", out)
        self.assertNotIn("clock not set", out)

    def test_stale_fix(self):
        self.clock(self.now - 10 * 3600)
        _, out = self.frame()
        self.assertIn("age 10.0 h (stale: older than 8 h)", out)

    def test_partial_clock_file(self):
        self.write("wwv/clock.json", '{"confirmed":true,"utc_minus_an')
        _, out = self.frame()
        self.assertIn("clock not set", out)
        self.assertIn("WWV  no fix (unreadable)", out)

    def test_not_confirmed(self):
        self.clock(self.now - 60, confirmed=False)
        _, out = self.frame()
        self.assertIn("clock not set", out)

    def test_history(self):
        h = [{"block": 1, "band_khz": 10000, "utc_minus_anchor_s": -0.01, "sigma_ms": 3.1, "t_unix": self.now - 7200},
             {"block": 2, "band_khz": 10000, "utc_minus_anchor_s": -0.01, "sigma_ms": 3.0, "t_unix": self.now - 600,
              "count_err_ms": -1.234, "count_hours": 1.9, "count_ppm": 1.3}]
        self.write("wwv/clock_history.jsonl", json.dumps(h[0]) + "\n{broken\n" + json.dumps(h[1]) + "\n")
        _, out = self.frame()
        self.assertIn("block 2, count_err -1.23 ms after 1.90 h", out)
        self.assertIn("(1 bad line(s) skipped)", out)

    def test_history_without_count_err(self):
        h = {"block": 1, "band_khz": 10000, "utc_minus_anchor_s": -0.01, "sigma_ms": 3.1, "t_unix": self.now - 60}
        self.write("wwv/clock_history.jsonl", json.dumps(h) + "\n")
        _, out = self.frame()
        self.assertIn("count_err not recorded", out)

    def test_sync_in_progress(self):
        self.clock(self.now - 5 * 3600)
        self.write("wwv/anchor.json", '{"source": "ale-scan", "in_sample0_unix": 1, "hold_s": 0.0}\n',
                   mtime=self.now - 7 * 60)
        self.write("wwv/wwv_live.log", "x\n", mtime=self.now - 2)
        _, out = self.frame()
        self.assertIn("WWV sync: 7 min", out)

    def test_sync_over(self):
        self.write("wwv/anchor.json", "{}\n", mtime=self.now - 3600)
        self.clock(self.now - 3000)
        self.write("wwv/wwv_live.log", "x\n", mtime=self.now - 3000)
        _, out = self.frame()
        self.assertNotIn("WWV sync:", out)


class Gps(Base):
    def gps(self, age_s=0.5, **kw):
        st = {"utc": None, "host_minus_utc_ms": None, "uncertainty_ms": None, "source": None, "fix": True,
              "sats": 9, "pps_age_s": None, "host_ns": int((self.now - age_s) * 1e9),
              "nmea": {"host_minus_nmea_ms": 70.1}, "device": {"connected": True}}
        st.update(kw)
        self.write("gps/status.json", json.dumps(st, indent=1) + "\n")

    def test_fix_without_time(self):
        self.gps()
        _, out = self.frame()
        self.assertIn("fix yes, sats 9", out)
        self.assertIn("host-UTC unknown", out)
        self.assertIn("host-NMEA +70.1 ms", out)
        self.assertIn("clock not set", out)

    def test_pps_time_sets_clock(self):
        self.gps(utc="2000-01-01T00:00:00.000000Z", host_minus_utc_ms=0.25, uncertainty_ms=0.01,
                 source="pps", pps_age_s=0.4)
        _, out = self.frame()
        self.assertIn("clock set: GPS (pps)", out)
        self.assertIn("host-UTC +0.250 ms (pps) +/- 0.010 ms, PPS 0 s ago", out)

    def test_stale(self):
        self.gps(age_s=100, utc="x", source="pps", host_minus_utc_ms=0.1)
        _, out = self.frame()
        self.assertIn("== GPS stale (100 s)", out)
        self.assertIn("clock not set", out)  # a stale GPS time does not set the clock

    def test_no_fix(self):
        self.gps(fix=False, sats=None, device={"connected": False})
        _, out = self.frame()
        self.assertIn("fix no, sats -, device not connected", out)

    def test_partial_file(self):
        self.write("gps/status.json", '{\n "utc": nu')
        _, out = self.frame()
        self.assertIn("== GPS unreadable", out)


class Health(Base):
    def test_health_ok_and_problems(self):
        self.write("health.json", json.dumps({"t": self.now - 90, "state": "warn",
                                              "problems": ["front end (test) not connected"]}))
        _, out = self.frame()
        self.assertIn("health check: warn, 90 s ago", out)
        self.assertIn("  - front end (test) not connected", out)

    def test_health_stale(self):
        self.write("health.json", json.dumps({"t": self.now - 3 * 3600, "state": "ok", "problems": []}))
        _, out = self.frame()
        self.assertIn("health check: ok, stale (3.0 h)", out)

    def test_engine_status(self):
        st = {"t": self.now - 5, "connected": True, "last_frame": self.now - 1, "front_end":
              {"overloads_total": 2, "gap_visits": 1, "local_visits": 0}}
        self.write("engine_status.json", json.dumps(st))
        _, out = self.frame()
        self.assertIn("engine: front end connected, last frame 1 s ago, overloads 2, lost-sample visits 1, "
                      "local visits 0", out)
        st["t"] = self.now - 600
        self.write("engine_status.json", json.dumps(st))
        _, out = self.frame()
        self.assertIn("engine: status stale (10 min)", out)

    def test_scan_log(self):
        log = ("[ale_scan_gangleri] 2000-01-01T00:00:00Z starting ale-scan: plan x\n"
               "ale-scan: rsp2 ADC overload DETECTED at 0.000 MHz\n"
               "ale-scan: decoding on engine 127.0.0.1:7373\n"
               "[ale_scan_gangleri] 2000-01-01T01:00:00Z starting ale-scan: plan y\n"
               "ale-scan: decoding on engine 127.0.0.1:7373\n"
               "ale-scan: rsp2 ADC overload DETECTED at 0.000 MHz\n"
               "ale-scan: rsp2 timeline restart: test\n"
               "ale-scan: window 1 (0.000 MHz) 2.00 s, engine, peak -20.0 dBFS\n")
        self.write("ale-scan.log", log)
        _, out = self.frame()
        self.assertIn("scanner: running since 01:00:00Z; decoder link up, last visit engine", out)
        self.assertIn("ADC overloads 1, timeline restarts 1 since start", out)
        self.assertNotIn("MHz", out)  # raw log lines are never shown

    def test_scan_log_link_down_and_stopped(self):
        self.write("ale-scan.log", "ale-scan: engine 127.0.0.1:7373: connection lost; decoding here\n"
                                   "[ale_scan_gangleri] 2000-01-01T02:00:00Z stopped; sdrplay.service inactive\n")
        _, out = self.frame()
        self.assertIn("scanner: stopped 02:00:00Z; decoder link DOWN", out)

    def test_scan_log_stale(self):
        self.write("ale-scan.log", "ale-scan: decoding on engine x\n", mtime=self.now - 900)
        _, out = self.frame()
        self.assertIn("scanner: log stale (15 min)", out)

    def test_lost_samples_from_words(self):
        self.write("words.jsonl", word(self.now - 10, "TIS", "AAA", gap=True) + "\n"
                   + word(self.now - 5, "TIS", "AAA", engine="local") + "\n")
        _, out = self.frame()
        self.assertIn("last hour: 2 words, 1 with lost samples, 1 decoded locally", out)


class Lqa(Base):
    def make_db(self, rows):
        p = self.path("lqa.sqlite")
        db = sqlite3.connect(p)
        db.executescript(lqa_db.SCHEMA)
        for r in rows:   # rows of the terminal's service (--service SVC) unless the row names its own
            db.execute("INSERT INTO transmissions (khz,start,end,caller,called,kind,words,sinad_mean,world) "
                       "VALUES (?,?,?,?,?,?,?,?,?)", r if len(r) == 9 else (*r, SVC))
        db.commit()
        db.close()
        return p

    def test_from_database(self):
        t = self.now
        self.make_db([(FAKE_KHZ, t - 100, t - 99, "AAA", "", "sounding", 3, 10.0),
                      (FAKE_KHZ + 1, t - 50, t - 49, "AAA", "", "sounding", 3, 14.0),
                      (FAKE_KHZ, t - 2 * 86400, t - 2 * 86400, "EEE", "", "sounding", 3, 5.0),
                      (FAKE_KHZ + 2, t - 10, t - 9, "HHH", "", "sounding", 3, 20.0, "amateur")])
        _, out = self.frame()
        self.assertIn("== LQA lqa.sqlite", out)
        self.assertNotIn("HHH", out)   # another service's row is never read
        rows = [l for l in out.splitlines() if l.startswith("AAA") or l.startswith("EEE")]
        self.assertTrue(rows[0].startswith("AAA"))  # most recently heard first
        self.assertIn("49 s ago", rows[0])
        self.assertIn("14.0 dB", rows[0])
        self.assertEqual(rows[0].split()[4:7], ["2", "2", "2"])  # 24 h, all, channels
        self.assertEqual(rows[1].split()[4], "0")  # EEE: none in 24 h

    def test_database_opened_read_only(self):
        p = self.make_db([(FAKE_KHZ, self.now - 10, self.now - 9, "AAA", "", "sounding", 3, 10.0)])
        before = os.stat(p).st_mtime_ns
        self.frame()
        self.assertEqual(os.stat(p).st_mtime_ns, before)
        self.assertFalse(os.path.exists(p + "-journal"))

    def test_unreadable_database(self):
        self.write("lqa.sqlite", "this is not a database, and it is long enough to have a header" * 4)
        _, out = self.frame()
        self.assertIn("== LQA unreadable (DatabaseError)", out)

    def test_from_word_log(self):
        self.write("words.jsonl", self.call_words(self.now - 30) + self.call_words(self.now - 10))
        _, out = self.frame()
        self.assertIn("== LQA from the word log", out)
        row = next(l for l in out.splitlines() if l.startswith("AAA"))
        self.assertEqual(row.split()[4:7], ["2", "2", "1"])


class Robust(Base):
    def test_panel_error_contained(self):
        a = gale_term.parse_args(["--dir", self.d])
        a._scan = None  # breaks the Health panel
        out = gale_term.dump(gale_term.frame(a, time.time()))
        self.assertIn("panel error: AttributeError", out)
        self.assertIn("== Clock", out)

    def test_layout_fits_height(self):
        lines = "".join(self.call_words(self.now - 300 + 5 * i, caller=f"S{i:02d}") for i in range(40))
        self.write("words.jsonl", lines)
        a = gale_term.parse_args(["--dir", self.d])
        panels = gale_term.frame(a, time.time())
        for h in (10, 24, 50):
            self.assertLessEqual(len(gale_term.layout(panels, h)), h)
        full = gale_term.layout(panels, 50)
        self.assertTrue(any(t.startswith("== Calls") for t, _ in full))
        self.assertTrue(any(t.startswith("== LQA") for t, _ in full))


# ---- the concept screen ----------------------------------------------------------------

def amd_words(t, to, frm, text, sinad=12.0):
    """A call to `to` from `frm` carrying AMD `text` (CMD, then DATA/REP)."""
    out = [word(t, "TO", to, sinad), word(t + 0.4, "TO", to, sinad)]
    chunks = [text[i:i + 3].ljust(3) for i in range(0, len(text), 3)]
    tt = t + 0.8
    out.append(word(tt, "CMD", chunks[0], sinad))
    for i, ch in enumerate(chunks[1:]):
        tt += 0.4
        out.append(word(tt, "DATA" if i % 2 == 0 else "REP", ch, sinad))
    out.append(word(tt + 0.4, "TIS", frm, sinad))
    return "\n".join(out) + "\n"


RUNNING_LOG = ("[ale_scan_gangleri] 2000-01-01T00:00:00Z starting ale-scan: plan x\n"
               "ale-scan: decoding on engine 127.0.0.1:7373\n")


class ScreenBase(Base):
    def screen(self, *args, size=(80, 25), view=None, a=None):
        if a is None:
            a = gale_term.parse_args(["--dir", self.d, *args])
        c = gale_term.render(a, self.now, size[0], size[1], view)
        return a, c.text()

    def state(self, out):
        return out.splitlines()[0].split("* ")[1].split()[0]

    def own(self, *addrs):
        self.write("own_address.txt", "# made up\n" + "\n".join(addrs) + "\n")

    def entry(self, out, text):
        """The Messages entry holding text: its rows from the one with the time down to the
        one with text, joined by newlines. A modem message's label leads, so its text sits
        rows below its time and sender."""
        lines = out.splitlines()
        i = next(n for n, l in enumerate(lines) if text in l)
        j = next(n for n in range(i, -1, -1) if re.match(r"^\| \d\d:\d\dZ ", lines[n]))
        return "\n".join(lines[j:i + 1])


class Screen(ScreenBase):

    def test_80x25_every_panel(self):
        _, out = self.screen()
        lines = out.splitlines()
        self.assertEqual(len(lines), 25)
        self.assertTrue(all(len(l) <= 80 for l in lines), [l for l in lines if len(l) > 80])
        self.assertTrue(lines[0].startswith(" GALE-TERM"))
        for part in ("O Settings", "F1 Help", "? Guide"):  # moved for the screen spec: o -> O, Help ? -> F1
            self.assertIn(part, lines[0])
        for title in ("INCOMING", "MESSAGES", "CONTACTS", "CALL", "SIGNAL"):
            self.assertIn(f"+- {title}", out)
        self.assertIn("waterfall: graphics later", out)
        self.assertIn("clock not set", lines[-2])  # the status line
        self.assertTrue(lines[-1].startswith(" q quit"))  # the key line
        # The grid: Contacts and Call on the right, beside Incoming and Messages.
        right = lines[1].index("+- CONTACTS")
        self.assertEqual(right, 80 - 29)
        self.assertTrue(lines[1].startswith("+- INCOMING"))

    def test_wide_layouts(self):
        for w, h in ((100, 30), (132, 43), (200, 60)):
            _, out = self.screen(size=(w, h))
            lines = out.splitlines()
            self.assertEqual(len(lines), h)
            self.assertTrue(all(len(l) <= w for l in lines))
            self.assertIn("Automatic Link Establishment", lines[0])
            rw = w - lines[1].index("+- CONTACTS")
            self.assertEqual(rw, max(28, min(48, round(w * 0.36))))
            self.assertIn("+- SIGNAL", lines[h - 5])
            self.assertIn("+- CALL", out)

    def test_small_terminal_does_not_fail(self):
        for w, h in ((79, 24), (40, 10), (20, 5), (1, 1)):
            _, out = self.screen(size=(w, h))
            self.assertLessEqual(len(out.splitlines()), h)

    def test_idle(self):
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        self.assertIn("Idle - the scanner is not running", out)
        self.assertIn("no own address (no own_address.txt)", out)

    def test_idle_when_scanner_stopped(self):
        self.write("ale-scan.log", RUNNING_LOG + "[ale_scan_gangleri] 2000-01-01T02:00:00Z stopped; x\n")
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        self.assertIn("scanner stopped 02:00:00Z", out)

    NO_RADIO_LOG = "[ale_scan_gangleri] 2000-01-01T02:00:00Z stopped; no radio: SDRplay API not in this image\n"

    def no_radio(self, radio="no radio", why="SDRplay API not in this image"):
        # What image/.../libexec/ale-scan-launch writes (radio_json); the commit is made up.
        self.write("ale-scan.log", self.NO_RADIO_LOG)
        self.write("radio.json", json.dumps({"t": int(self.now), "radio": radio, "why": why,
                                             "commit": "0000000"}) + "\n")

    def test_no_radio(self):
        self.no_radio()
        _, out = self.screen()
        lines = out.splitlines()
        self.assertIn("* NO RADIO", lines[0])
        self.assertIn("No radio - SDRplay API not in this image", out)
        self.assertNotIn("Idle - the scanner is not running", out)
        self.assertIn("no radio", lines[-2])
        self.assertNotIn("scanner stopped", lines[-2])
        self.assertTrue(all(len(l) <= 80 for l in lines))

    def test_no_radio_other_reason_and_help(self):
        self.no_radio(why="sdrplay.service did not start")
        a, out = self.screen()
        self.assertIn("No radio - sdrplay.service did not start", out)
        _, helped = self.screen(a=a, view="help")
        self.assertIn("No radio  it waits for a radio", helped)
        _, st = self.screen(a=a, view="settings")
        self.assertIn("radio state     present  ", st)

    def test_radio_json_other_states_stay_idle(self):
        for radio in ("no plan", "replay", "rsp2"):
            self.no_radio(radio=radio, why="x")
            _, out = self.screen()
            self.assertEqual(self.state(out), "IDLE", radio)
            self.assertNotIn("No radio", out)

    def test_unreadable_radio_json_stays_idle(self):
        self.write("ale-scan.log", self.NO_RADIO_LOG)
        self.write("radio.json", "{not json")
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")

    def test_scanner_up_wins_over_no_radio(self):
        self.no_radio()
        self.write("ale-scan.log", self.NO_RADIO_LOG + RUNNING_LOG.replace("2000-01-01T00", "2000-01-01T03"))
        _, out = self.screen()
        self.assertEqual(self.state(out), "SCANNING")
        self.assertNotIn("No radio", out)

    def test_missing_dir_shows_no_data_partition(self):
        gone = os.path.join(self.d, "not-mounted")
        _, out = self.screen("--dir", gone)
        lines = out.splitlines()
        self.assertEqual(len(lines), 25)
        self.assertIn("* NO DATA", lines[0])
        self.assertIn("No data partition - --dir missing", out)
        self.assertIn("no data partition", lines[-2])
        self.assertTrue(all(len(l) <= 80 for l in lines))
        self.assertFalse(os.path.exists(gone))  # nothing is made there
        # The process itself starts, draws and exits 0 (--once).
        p = subprocess.run([sys.executable, "-I", TOOL, "--dir", gone, "--once"], capture_output=True,
                           text=True, timeout=60)
        self.assertEqual(p.returncode, 0, p.stderr)
        self.assertIn("No data partition - --dir missing", p.stdout)

    @unittest.skipIf(os.geteuid() == 0, "root writes to a 0555 directory")
    def test_read_only_dir_shows_no_data_partition(self):
        self.no_radio()
        os.chmod(self.d, 0o555)
        self.addCleanup(os.chmod, self.d, 0o755)
        _, out = self.screen()
        self.assertIn("* NO DATA", out.splitlines()[0])
        self.assertIn("No data partition - --dir read-only", out)
        self.assertIn("no data partition", out.splitlines()[-2])

    def test_no_data_partition_comes_and_goes(self):
        a, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        os.chmod(self.d, 0o555)
        self.addCleanup(os.chmod, self.d, 0o755)
        if os.geteuid() != 0:
            _, out = self.screen(a=a)
            self.assertIn("* NO DATA", out.splitlines()[0])
        os.chmod(self.d, 0o755)
        _, out = self.screen(a=a)
        self.assertEqual(self.state(out), "IDLE")

    def test_data_error_full_screen(self):
        why = "data partition not mounted: fake.mount failed (exit-code); fake device not seen (dead)"
        for w, h in ((80, 25), (132, 43), (40, 10), (1, 1)):
            a, out = self.screen("--data-error", why, size=(w, h))
            lines = out.splitlines()
            self.assertLessEqual(len(lines), h)
            self.assertTrue(all(len(l) <= w for l in lines))
            if (w, h) == (80, 25):
                self.assertIn("* NO DATA", lines[0])
                self.assertIn("  data partition not mounted: fake.mount failed (exit-code); fake device not\n"
                              "  seen (dead)\n", out)  # wrapped at the screen's width
                self.assertNotIn("INCOMING", out)  # nothing else is drawn
                self.assertEqual(lines[-1], " q quit")
        for v in gale_term.VIEWS:  # every view is the same one screen
            self.assertIn("data partition not mounted", self.screen("--data-error", why, view=v)[1])

    def test_scanning_from_scan_log(self):
        self.write("ale-scan.log", RUNNING_LOG)
        self.write("words.jsonl", word(self.now - 30, "TIS", "AAA", window=2) + "\n")
        self.write("test.plan", f"record {int(FAKE_KHZ * 1000)}:FAKE-NET\n")
        _, out = self.screen("--plan", os.path.join(self.d, "test.plan"))
        self.assertEqual(self.state(out), "SCANNING")
        self.assertIn("+- SCANNING", out)
        self.assertIn("Scanning - waiting for incoming calls...", out)
        self.assertIn("last word: w2 FAKE-NET, 30 s ago", out)  # the label, never the frequency (v1.9)
        self.assertNotIn("1234.5", out)
        self.assertIn("scanner running, link up", out)

    def test_scanning_from_engine_status(self):
        self.write("engine_status.json", json.dumps({"t": self.now, "connected": True}))
        _, out = self.screen()
        self.assertEqual(self.state(out), "SCANNING")

    def test_scanning_from_control(self):
        p = os.path.join(self.d, "c.sock")
        # Tyr's status fields: channel_labels names the channels (null: none). channels_khz is
        # deprecated; it is still sent here to show it is never read for a name.
        srv = FakeServer(p, {"status": {"ok": True, "state": "scan", "window": 2, "windows": 3, "plan": "fake.plan",
                                        "channels": 2, "channel_labels": ["FAKE-LAB", None],
                                        "channel_worlds": ["mars", "mars"],
                                        "channels_khz": [1234.5, 1111.5], "hold": None, "engine": True,
                                        "clock": "wwv", "wwv_blocks": 1}})
        self.addCleanup(srv.close)
        self.write("test.plan", f"record {int(FAKE_KHZ * 1000)}:FAKE-NET\n")
        _, out = self.screen("--control", p, "--plan", os.path.join(self.d, "test.plan"))
        self.assertEqual(self.state(out), "SCANNING")
        self.assertIn("window 2/3: FAKE-LAB, unlisted", out)
        self.assertIn("CH FAKE-LAB +1 w2/3", out)
        self.assertNotIn("1234.5", out)
        self.assertNotIn("1111.5", out)
        keys = "\n".join(out.splitlines()[-2:])  # two key rows with --control: every key shown
        self.assertIn("h/H hold", keys)
        self.assertTrue(keys.rstrip().endswith("P plan"), keys)  # not cut at 80 columns (p -> P, the spec)
        self.assertNotIn("read only", keys)

    def test_wwv_block_from_control(self):
        p = os.path.join(self.d, "c.sock")
        srv = FakeServer(p, {"status": {"ok": True, "state": "wwv", "window": 0, "windows": 3, "channels_khz": [],
                                        "hold": None, "engine": True, "clock": "host", "wwv_blocks": 0}})
        self.addCleanup(srv.close)
        _, out = self.screen("--control", p)
        self.assertEqual(self.state(out), "SCANNING")
        self.assertIn("WWV clock sync (ALE goes on alongside)", out)
        self.assertIn("CH WWV block", out)
        self.assertIn("SYNC WWV syncing", out)

    def test_control_socket_absent(self):
        _, out = self.screen("--control", os.path.join(self.d, "absent.sock"))
        self.assertEqual(self.state(out), "IDLE")
        self.assertIn("control: no control socket", out)

    def test_incoming(self):
        self.own("K5JKL")
        self.write("favourites.txt", "W1ABC Net Control\n")
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K5JKL"))
        _, out = self.screen()
        self.assertEqual(self.state(out), "INCOMING")
        self.assertIn("INCOMING CALL  W1ABC -> K5JKL", out)
        self.assertIn("[ Answer ]  [ Decline ]  link control: stage 6", out)
        _, wide = self.screen(size=(132, 30))
        self.assertIn("Net Control", wide.splitlines()[3])

    def test_incoming_window_and_rules(self):
        self.own("K5JKL")
        # Older than --incoming-s: no longer incoming.
        self.write("words.jsonl", self.call_words(self.now - 200, caller="W1ABC", called="K5JKL"))
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        _, out = self.screen("--incoming-s", "300")
        self.assertEqual(self.state(out), "INCOMING")
        # A call to another station, and a sounding, are not.
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K2XYZ")
                   + word(self.now - 5, "TIS", "N3DEF") + "\n")
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        # Without an own-address file nothing is incoming.
        os.unlink(os.path.join(self.d, "own_address.txt"))
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K5JKL"))
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")
        # A call that ends a link (TWAS) is not an incoming call.
        self.own("K5JKL")
        self.write("words.jsonl", "\n".join([word(self.now - 20, "TO", "K5JKL"), word(self.now - 19.6, "TWAS", "W1ABC")])
                   + "\n")
        _, out = self.screen()
        self.assertEqual(self.state(out), "IDLE")

    def test_linked_never_shown(self):
        self.own("K5JKL")
        self.write("ale-scan.log", RUNNING_LOG)
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K5JKL"))
        a, out = self.screen()
        self.assertNotIn("LINKED", out)
        self.assertNotIn("ACTIVE CALL", out)
        m = gale_term.model(a, time.time())
        self.assertIsNone(m["link"])
        self.assertNotEqual(m["state"], "Linked")

    def test_call_panel(self):
        _, out = self.screen()
        self.assertIn("[ Call ]  stage 6", out)
        self.assertIn("no call in progress", out)
        # The Active Call layout, for stage 6: who, timer, quality, End Call.
        a = gale_term.parse_args(["--dir", self.d])
        m = gale_term.model(a, time.time())
        m["link"] = {"who": "W1ABC", "since": m["now"] - 75, "q": 14.0}
        c = gale_term.Canvas(30, 6)
        gale_term.draw_call(c, a, m, 0, 0, 6, 30)
        t = c.text()
        for part in ("ACTIVE CALL", "Connected to W1ABC", "01:15", "quality 14.0 dB", "[ End Call ]"):
            self.assertIn(part, t)

    def test_messages_amd(self):
        self.write("words.jsonl", amd_words(self.now - 900, "W1ABC", "K2XYZ", "CHECK IN COMPLETE")
                   + amd_words(self.now - 60, "W1ABC", "N3DEF", "NET CONTROL CHANGE AT 1500Z"))
        _, out = self.screen()
        self.assertIn("+- MESSAGES 2", out)
        lines = out.splitlines()
        i = next(n for n, l in enumerate(lines) if "N3DEF" in l and "NET CONTROL" in l)
        j = next(n for n, l in enumerate(lines) if "K2XYZ" in l and "CHECK IN COMPLETE" in l)
        self.assertLess(i, j)  # newest first
        self.assertIn(time.strftime("%H:%MZ", time.gmtime(self.now - 60)), lines[i])
        self.assertIn("[ Send ]", out)

    def test_binary_command_is_not_a_message(self):
        self.write("words.jsonl", "\n".join([word(self.now - 9, "TO", "BBB"), word(self.now - 8.6, "CMD", "a\x01\x02"),
                                             word(self.now - 8.2, "TIS", "AAA")]) + "\n")
        _, out = self.screen()
        self.assertIn("no messages yet", out)

    def test_messages_from_verdicts(self):
        cap = "captures/20000101T000000Z_1234.5kHz"
        self.write(cap + ".wav", "RIFF" + "x" * 100)
        self.write(cap + ".json", json.dumps({"utc_start_unix": self.now - 600, "seconds": 30, "khz": FAKE_KHZ}))
        self.write(cap + ".m110a.json", json.dumps({"messages": [
            {"start_s": 2.0, "mode": "1200S", "success": 1, "text": "500 GALLONS WATER"},
            {"start_s": 9.0, "mode": "600S", "success": 0, "text": "NOT DECODED"},
            {"start_s": 12.0, "mode": "600S", "success": 1, "text": ""}]}))
        self.write("captures/20000102T000000Z_1234.5kHz.m110a.json", "{torn")
        a, out = self.screen()
        self.assertIn("+- MESSAGES 1", out)
        line = self.entry(out, "500 GALLONS WATER")
        self.assertIn("110A 1200S", line)
        self.assertIn(time.strftime("%H:%MZ", time.gmtime(self.now - 598)), line)
        self.assertNotIn("NOT DECODED", out)
        # A new verdict appears on the next poll.
        self.write("captures/20000103T000000Z_1234.5kHz.m110d.json",
                   json.dumps({"messages": [{"start_s": 0, "mode": "D3", "success": 1, "text": "SECOND"}]}))
        _, out = self.screen(a=a)
        self.assertIn("110D D3", out)
        self.assertIn("+- MESSAGES 2", out)

    def test_verdict_rewritten_in_place(self):
        cap = self.path("captures", "20000101T000000Z_1234.5kHz.m110a.json")
        with open(cap, "w") as f:
            f.write(json.dumps({"messages": [{"start_s": 0, "mode": "600S", "success": 1, "text": "FIRST"}]}))
        v = gale_term.Verdicts(os.path.dirname(cap))
        t = time.time()
        self.assertEqual([m["text"] for m in v.poll(t)], ["FIRST"])
        with open(cap, "w") as f:  # same name, same directory entry: the directory does not change
            f.write(json.dumps({"messages": [{"start_s": 0, "mode": "600S", "success": 1, "text": "SECOND"}]}))
        os.utime(cap, ns=(time.time_ns() + 10**9,) * 2)
        self.assertEqual([m["text"] for m in v.poll(t + 11)], ["SECOND"])

    def test_contacts_from_word_log_and_favourites(self):
        self.write("favourites.txt", "# starred\nk2xyz Region 4\nK9ZZZ\nnot an address!\n")
        self.write("words.jsonl", self.call_words(self.now - 300, caller="K2XYZ") + self.call_words(self.now - 30))
        _, out = self.screen()
        self.assertIn("CONTACTS word log", out)
        lines = out.splitlines()
        rows = [l[l.index("||") + 2:] if "||" in l else "" for l in lines]
        aaa = next(r for r in rows if "AAA" in r)
        k2 = next(r for r in rows if "K2XYZ" in r)
        zz = next(r for r in rows if "K9ZZZ" in r)
        self.assertLess(rows.index(aaa), rows.index(k2))  # most recently heard first
        self.assertTrue(k2.lstrip("| ").startswith("* K2XYZ"))
        self.assertFalse(aaa.lstrip("| ").startswith("*"))
        self.assertIn("5 min", k2)
        self.assertIn("12.0", k2)
        self.assertRegex(zz, r"\* K9ZZZ +- +-")  # a favourite not heard yet
        _, wide = self.screen(size=(132, 30))
        self.assertIn("Region 4", wide)

    def test_contacts_from_database(self):
        p = self.path("lqa.sqlite")
        db = sqlite3.connect(p)
        db.executescript(lqa_db.SCHEMA)
        db.execute("INSERT INTO transmissions (khz,start,end,caller,called,kind,words,sinad_mean,world) "
                   "VALUES (?,?,?,?,?,?,?,?,?)",
                   (FAKE_KHZ, self.now - 100, self.now - 99, "W4GHI", "", "sounding", 3, 9.5, SVC))
        db.commit()
        db.close()
        _, out = self.screen()
        self.assertIn("CONTACTS lqa.sqlite", out)
        row = next(l for l in out.splitlines() if "W4GHI" in l)
        self.assertIn("9.5", row)

    def test_favourites_reread_on_change(self):
        self.write("words.jsonl", self.call_words(self.now - 30))
        a, out = self.screen()
        self.assertFalse(any("* AAA" in l for l in out.splitlines()))
        self.write("favourites.txt", "AAA\n")
        _, out = self.screen(a=a)
        self.assertTrue(any("* AAA" in l for l in out.splitlines()))

    def test_signal_strip(self):
        self.write("test.plan", f"record {int(FAKE_KHZ * 1000)}:FAKE-NET\n")
        self.write("words.jsonl", word(self.now - 10, "TIS", "AAA", sinad=17.5) + "\n")
        _, out = self.screen("--plan", os.path.join(self.d, "test.plan"))
        sig = next(l for l in out.splitlines() if "waterfall" in l)
        for part in ("CH FAKE-NET", "SINAD 17.5 dB", "SYNC none", "waterfall: graphics later"):
            self.assertIn(part, sig)
        _, out = self.screen()  # no plan: "unlisted", never the frequency (v1.9)
        self.assertIn("CH unlisted", out)
        self.assertNotIn("1234.5", out)

    def clock(self, age_s):
        c = {"confirmed": True, "utc_minus_anchor_s": -0.01, "sigma_ms": 3.0, "band_khz": 10000,
             "t_unix": self.now - age_s}
        self.write("wwv/clock.json", json.dumps(c), mtime=self.now - age_s)

    def test_sync_and_status_line(self):
        self.clock(600)
        _, out = self.screen()
        self.assertIn("SYNC WWV 10 min", out)
        self.assertIn("clock set, WWV 10 min", out.splitlines()[-2])
        self.clock(10 * 3600)
        _, out = self.screen()
        self.assertIn("SYNC WWV 10.0 h stale", out)
        self.assertIn("clock set, WWV 10.0 h STALE", out)
        # A block running: WWV sync progress.
        self.write("wwv/anchor.json", "{}\n", mtime=self.now - 7 * 60)
        self.write("wwv/wwv_live.log", "x\n", mtime=self.now - 2)
        _, out = self.screen()
        self.assertIn("SYNC WWV syncing 7 min", out)
        self.assertIn("WWV sync 7 min", out.splitlines()[-2])

    def test_status_line_gps_and_health(self):
        st = {"utc": "x", "host_minus_utc_ms": 0.2, "source": "pps", "fix": True, "sats": 9,
              "host_ns": int(self.now * 1e9)}
        self.write("gps/status.json", json.dumps(st))
        self.write("health.json", json.dumps({"t": self.now - 60, "state": "warn", "problems": ["x", "y"]}))
        _, out = self.screen()
        status = out.splitlines()[-2]
        self.assertIn("clock set, GPS pps", status)
        self.assertIn("GPS fix 9 sats", status)
        self.assertIn("health warn, 2 problem(s)", status)
        self.assertIn("SYNC GPS pps", out)
        st["fix"] = False
        st["host_ns"] = int((self.now - 100) * 1e9)
        self.write("gps/status.json", json.dumps(st))
        self.write("health.json", json.dumps({"t": self.now - 60, "state": "ok", "problems": []}))
        _, out = self.screen()
        status = out.splitlines()[-2]
        self.assertIn("GPS stale 100 s", status)
        self.assertIn("health ok", status)

    def test_last_hour_counts_follow_new_words(self):
        p = self.write("words.jsonl", word(self.now - 10, "TIS", "AAA", gap=True) + "\n")
        a = gale_term.parse_args(["--dir", self.d])
        w = a._words
        w.poll()
        t = (self.now // 10) * 10 + 1  # inside one 10 s bucket: the full count, then additions
        self.assertEqual(w.last_hour(t), (1, 1, 0))
        with open(p, "a") as f:
            f.write(word(self.now - 5, "TIS", "BBB", engine="local") + "\n")
            f.write(word(self.now - 7200, "TIS", "OLD") + "\n")  # out of the hour: not counted
        w.poll()
        self.assertEqual(w.last_hour(t + 1), (2, 1, 1))
        self.assertEqual(w.last_hour(t + 3600 + 30), (0, 0, 0))  # a new bucket counts again: all aged out

    def test_status_line_lost_samples(self):
        self.write("words.jsonl", word(self.now - 10, "TIS", "AAA", gap=True) + "\n")
        _, out = self.screen(size=(132, 30))
        self.assertIn("1 lost-sample words/h", out.splitlines()[-2])

    def test_missing_sources(self):
        _, out = self.screen()
        for part in ("IDLE", "no messages yet", "no stations heard", "SYNC none", "GPS no data", "clock not set",
                     "health no data", "CH -", "SINAD -"):
            self.assertIn(part, out)

    def test_unreadable_sources(self):
        self.write("own_address.txt", "")
        os.chmod(os.path.join(self.d, "own_address.txt"), 0)
        self.write("gps/status.json", "{torn")
        self.write("lqa.sqlite", "not a database, and long enough to have a header" * 4)
        _, out = self.screen()
        if os.geteuid() != 0:
            self.assertIn("no own address (own_address.txt unreadable)", out)
        self.assertIn("GPS unreadable", out)
        self.assertIn("|| LQA db unreadable", out)
        self.assertIn("|| (DatabaseError)", out)
        _, wide = self.screen(size=(132, 30))
        self.assertIn("CONTACTS unreadable (DatabaseError)", wide)

    def test_panel_failure_contained(self):
        a = gale_term.parse_args(["--dir", self.d])
        a._scan = None  # breaks the Health panel
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("+- MESSAGES", out)


def modems_capture(base_test, name, verdicts, payloads=(), t0=None, khz=FAKE_KHZ, legacy=None):
    """A capture as tools/modem_verdict.py leaves it: WAV, sidecar, payload files and
    CAPTURE.modems.json (tools/modem_verdict.py:7-19). payloads: (file name, bytes)."""
    cap = "captures/" + name
    base_test.write(cap + ".wav", "RIFF" + "x" * 100)
    side = {"utc_start_unix": base_test.now - 600 if t0 is None else t0, "seconds": 30, "trigger": "after-link",
            "rate": 8000, "window": 1, "clock": "host"}
    if khz is not None:
        side["khz"] = khz
    base_test.write(cap + ".json", json.dumps(side))
    for fn, data in payloads:
        with open(base_test.path("captures", fn), "wb") as f:
            f.write(data)
    if legacy is not None:
        base_test.write(cap + ".m110a.json", json.dumps(legacy))
    base_test.write(cap + ".modems.json", json.dumps({"capture": name + ".wav", "offset_hz": 0.0,
                                                      "offset_source": "none", "verdicts": verdicts,
                                                      "m110a": {"preambles": len(verdicts)}, "voice": {"coder": False}}))
    return cap


def verdict(mode, start_s, payload_file=None, data=None, wave="110A", success=1, **extra):
    v = {"waveform": wave, "mode": mode, "start_s": start_s, "end_s": start_s + 3, "offset_hz": 0.0,
         "quality_db": 12.0, "eom": 1, "bytes": len(data) if data is not None else 0, "success": success}
    if payload_file and data is not None:
        v.update({"payload_file": payload_file, "payload_bytes": len(data), "payload_kind": "user data",
                  "sha256": hashlib.sha256(data).hexdigest()})
    v.update(extra)
    return v


class ModemMessages(ScreenBase):
    """Messages from CAPTURE.modems.json and its payload files. Payloads are made up."""

    NAME = "20000101T000000Z_1234.5kHz"

    def test_payload_text_rule(self):
        self.assertEqual(gale_term.payload_text(b"FAKE TEXT 123"), "FAKE TEXT 123")
        self.assertEqual(gale_term.payload_text(b"LINE ONE\r\nLINE\tTWO\n"), "LINE ONE LINE TWO")
        for data in (b"", b"   \n", b"TEXT\x00", b"\xffTEXT", b"A\x1bB", "é".encode()):
            self.assertIsNone(gale_term.payload_text(data), data)

    def test_text_binary_and_voice(self):
        n = self.NAME
        text, binary = b"FAKE TRAFFIC FOR A TEST", b"\x00\x01HIDDEN\xfe\xff"
        modems_capture(self, n, [
            verdict("1200S", 2.0, n + ".m110a.1.bin", text),
            verdict("600S", 9.0, n + ".m110a.2.bin", binary),
            dict(verdict("1200H", 14.0), bytes=400, payload_file=n + ".m110a.3.bin", payload_bytes=304,
                 payload_bits=2430, payload_kind="harris vocoder"),
            verdict("2400S", 20.0, success=0, bytes=0)],
            payloads=[(n + ".m110a.1.bin", text), (n + ".m110a.2.bin", binary), (n + ".m110a.3.bin", bytes(304))])
        _, out = self.screen(size=(120, 40))
        self.assertIn("+- MESSAGES 3", out)
        line = self.entry(out, "FAKE TRAFFIC FOR A TEST")
        self.assertIn("110A 1200S", line)
        self.assertIn(time.strftime("%H:%MZ", time.gmtime(self.now - 598)), line)
        self.assertIn("10 bytes binary", out)
        self.assertNotIn("HIDDEN", out)  # bytes that are not text are never shown
        self.assertIn("voice, 2.0 s", out)  # 2430 vocoder bits at 1200 bps
        self.assertNotIn("2400S", out)  # not decoded: not a message

    def test_110d_and_missing_or_altered_payload(self):
        n = self.NAME
        modems_capture(self, n, [
            verdict("WID3 L", 1.0, n + ".m110d.1.bin", b"FAKE 110D TEXT", wave="110D"),
            verdict("600S", 5.0, n + ".m110a.1.bin", b"GONE"),
            dict(verdict("600S", 8.0, n + ".m110a.2.bin", b"ORIGINAL"), sha256="0" * 64),
            verdict("1200S", 12.0, "../outside.bin", b"PATH"),
            dict(verdict("1200S", 15.0), bytes=7)],
            payloads=[(n + ".m110d.1.bin", b"FAKE 110D TEXT"), (n + ".m110a.2.bin", b"CHANGED!")])
        _, out = self.screen(size=(140, 40))
        self.assertIn("110D WID3 L", out)
        self.assertIn("FAKE 110D TEXT", out)
        self.assertIn("4 bytes, payload file missing", out)
        self.assertIn("8 bytes, payload file does not match its verdict", out)
        self.assertNotIn("CHANGED", out)
        self.assertIn("4 bytes, no payload file", out)  # a name outside the capture directory is not read
        self.assertIn("7 bytes, no payload file", out)

    def test_modems_json_supersedes_m110a_json(self):
        n = self.NAME
        legacy = {"messages": [{"start_s": 2.0, "mode": "1200S", "success": 1, "text": "FAKE ONCE"}]}
        modems_capture(self, n, [verdict("1200S", 2.0, n + ".m110a.1.bin", b"FAKE ONCE")],
                       payloads=[(n + ".m110a.1.bin", b"FAKE ONCE")], legacy=legacy)
        # Another capture with only the older file is still read.
        self.write("captures/20000102T000000Z_1234.5kHz.m110a.json", json.dumps(
            {"messages": [{"start_s": 1.0, "mode": "600S", "success": 1, "text": "FAKE OLDER"}]}))
        _, out = self.screen()
        self.assertEqual(out.count("FAKE ONCE"), 1)
        self.assertIn("FAKE OLDER", out)
        self.assertIn("+- MESSAGES 2", out)

    def test_legacy_hex_is_shown_by_the_same_rule(self):
        self.write("captures/20000101T000000Z_1234.5kHz.m110a.json", json.dumps({"messages": [
            {"start_s": 1.0, "mode": "600S", "success": 1, "text": "\\x00HIDDEN", "hex": "0048494444454eff"},
            {"start_s": 4.0, "mode": "600S", "success": 1, "text": "FAKE HEX", "hex": b"FAKE HEX".hex()},
            {"start_s": 7.0, "mode": "1200H", "success": 1, "hex": "00" * 40,
             "voice": "MELPe 1200, 30 frames after the Harris 54-bit header, before the 108-bit trailer"}]}))
        _, out = self.screen(size=(120, 30))
        self.assertIn("8 bytes binary", out)
        self.assertNotIn("HIDDEN", out)
        self.assertIn("FAKE HEX", out)
        self.assertIn("voice, 2.0 s", out)  # 30 MELPe 1200 frames of 67.5 ms

    # --- a modem message is never shown as a verified receipt --------------------------------
    # The modem's success is its probe-quality gate, not a check of the bytes: on a fading
    # channel it says 1 over wrong bytes. No file gale-term reads carries a content verdict.

    def styles(self, c, text):
        """The styles of the cells of the first row of canvas c holding text."""
        for y in range(c.h):
            row = "".join(ch for ch, _ in c.cells[y])
            if text in row:
                x = row.index(text)
                return {st for _, st in c.cells[y][x:x + len(text)]}
        self.fail(f"{text!r} not on the canvas")

    def test_modem_messages_are_labelled_unverified(self):
        n = self.NAME
        modems_capture(self, n, [verdict("1200S", 2.0, n + ".m110a.1.bin", b"FAKE QUALITY ONE"),
                                 verdict("WID3 L", 6.0, n + ".m110d.1.bin", b"FAKE QUALITY TWO", wave="110D")],
                       payloads=[(n + ".m110a.1.bin", b"FAKE QUALITY ONE"), (n + ".m110d.1.bin", b"FAKE QUALITY TWO")])
        self.write("captures/20000102T000000Z_1234.5kHz.m110a.json", json.dumps(
            {"messages": [{"start_s": 1.0, "mode": "600S", "success": 1, "text": "FAKE QUALITY OLD"}]}))
        self.write("words.jsonl", amd_words(self.now - 60, "W1ABC", "K2XYZ", "FAKE AMD TEXT"))
        a = gale_term.parse_args(["--dir", self.d])
        c = gale_term.render(a, time.time(), 132, 40)
        out = c.text()
        for t in ("FAKE QUALITY ONE", "FAKE QUALITY TWO", "FAKE QUALITY OLD"):
            e = self.entry(out, t)
            head = e.splitlines()[0]
            self.assertIn(gale_term.UNCHECKED, head, e)  # the label leads, on the row with the time
            self.assertEqual(self.styles(c, t), {"normal"}, t)  # not the bright of a receipt
        self.assertEqual(out.count("UNVERIFIED"), 3)  # AMD text is not labelled
        self.assertEqual(self.styles(c, "UNVERIFIED: modem quality only"), {"calling"})
        self.assertEqual(self.styles(c, "FAKE AMD TEXT"), {"bright"})

    def test_label_at_80_columns_and_at_the_bottom(self):
        n = self.NAME
        modems_capture(self, n, [verdict("1200S", 2.0, n + ".m110a.1.bin", b"FAKE NARROW TEXT")],
                       payloads=[(n + ".m110a.1.bin", b"FAKE NARROW TEXT")])
        _, out = self.screen()
        e = self.entry(out, "FAKE NARROW TEXT")
        self.assertIn("UNVERIFIED: modem quality", e.splitlines()[0])
        self.assertIn("only, not content-checked", e.splitlines()[1])
        self.assertIn("FAKE NARROW TEXT", e.splitlines()[2])
        # One row left in the pane: the label's first row shows, never the bytes alone.
        a = gale_term.parse_args(["--dir", self.d])
        m = gale_term.model(a, time.time())
        c = gale_term.Canvas(50, 4)
        gale_term.draw_messages(c, a, m, 0, 0, 4, 50)
        t = c.text()
        self.assertIn("UNVERIFIED", t)
        self.assertNotIn("FAKE NARROW TEXT", t)

    def test_voice_heard_is_labelled_unverified(self):
        if gale_term.gale_voice is None:
            self.skipTest("gale_voice.py not beside gale_term.py")
        n = self.NAME
        voice = b"\xc0\xde\xc2\x01\x02\x05\x00" + bytes(6 * 10)  # a Codec2 1200 header, 10 frames
        modems_capture(self, n, [verdict("1200S", 2.0, n + ".m110a.1.bin", voice)],
                       payloads=[(n + ".m110a.1.bin", voice)])
        _, out = self.screen(view="voice")
        self.assertIn("Heard (1)", out)
        lines = out.splitlines()
        i = next(k for k, l in enumerate(lines) if "Heard (1)" in l)
        self.assertIn(gale_term.UNCHECKED, lines[i + 1])

    def call(self, t, caller="AAA", called="BBB", khz=FAKE_KHZ):
        return "\n".join([word(t, "TO", called, khz=khz), word(t + 0.4, "TO", called, khz=khz),
                          word(t + 0.8, "TIS", caller, khz=khz), word(t + 1.2, "TIS", caller, khz=khz)]) + "\n"

    def test_sender_inferred_from_the_call_before(self):
        t0 = self.now - 600
        n = self.NAME
        modems_capture(self, n, [verdict("1200S", 4.0, n + ".m110a.1.bin", b"FAKE JOINED")], t0=t0,
                       payloads=[(n + ".m110a.1.bin", b"FAKE JOINED")])
        # An older call from CCC, then AAA's call 10 s before the burst; DDD on another channel.
        self.write("words.jsonl", self.call(t0 - 200, caller="CCC") + self.call(t0 - 6)
                   + self.call(t0 + 1, caller="DDD", khz=1334.5))
        _, out = self.screen(size=(120, 30))
        line = self.entry(out, "FAKE JOINED")
        self.assertIn("AAA?", line.splitlines()[0])  # inferred, so marked
        self.assertIn("110A 1200S: FAKE JOINED", line.splitlines()[-1])
        self.assertNotIn("DDD?", out)
        self.assertNotIn("CCC?", out)

    def test_no_sender_without_a_call_in_the_window(self):
        t0 = self.now - 600
        n = self.NAME
        modems_capture(self, n, [verdict("1200S", 4.0, n + ".m110a.1.bin", b"FAKE ALONE")], t0=t0,
                       payloads=[(n + ".m110a.1.bin", b"FAKE ALONE")])
        sounding = "\n".join([word(t0 - 3, "TIS", "EEE"), word(t0 - 2.6, "TIS", "EEE")]) + "\n"
        self.write("words.jsonl", self.call(t0 - 60) + sounding)  # a call 56 s before, and a sounding
        _, out = self.screen(size=(120, 30))
        line = self.entry(out, "FAKE ALONE")
        self.assertIn("110A 1200S", line)
        self.assertNotIn("?", line)
        self.assertNotIn("EEE?", out)

    def test_capture_without_channel_keeps_the_waveform(self):
        t0 = self.now - 600
        n = self.NAME
        modems_capture(self, n, [verdict("600S", 4.0, n + ".m110a.1.bin", b"FAKE NO KHZ")], t0=t0, khz=None,
                       payloads=[(n + ".m110a.1.bin", b"FAKE NO KHZ")])
        self.write("words.jsonl", self.call(t0 - 6))
        _, out = self.screen(size=(120, 30))
        line = self.entry(out, "FAKE NO KHZ")
        self.assertIn("110A 600S", line)
        self.assertNotIn("AAA?", line)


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


class Send(ScreenBase):
    """The Send screen: a typed message to a payload, gale-tx to a WAV, listed as queued.
    gale-tx is a stand-in here; SendLoopback runs the real one."""

    def fake_tx(self):
        p = self.path("bin", "gale-tx")
        with open(p, "w") as f:
            f.write(FAKE_GALE_TX.format(exe=sys.executable))
        os.chmod(p, 0o755)
        return p

    def finish(self, a):
        end = time.time() + 20
        while a._send_job and time.time() < end:
            gale_term.send_poll(a)
            time.sleep(0.05)
        self.assertIsNone(a._send_job)

    def read_bin(self, tx_dir):
        names = [n for n in os.listdir(tx_dir) if n.endswith(".bin")]
        self.assertEqual(len(names), 1, names)
        with open(os.path.join(tx_dir, names[0]), "rb") as f:
            return f.read()

    def test_test_prefix(self):
        # Alex, 2026-11-24: every test message starts with DE AAM402.
        self.assertEqual(gale_ctl.TEST_PREFIX, "DE AAM402")
        self.assertEqual(gale_ctl.with_test_prefix("FAKE"), "DE AAM402 FAKE")
        self.assertEqual(gale_ctl.with_test_prefix("DE AAM402 FAKE"), "DE AAM402 FAKE")
        self.assertEqual(gale_ctl.with_test_prefix("DE AAM402"), "DE AAM402")
        self.assertEqual(gale_ctl.with_test_prefix("de aam402 FAKE"), "DE AAM402 de aam402 FAKE")  # exact case

    def test_send_adds_the_prefix_and_shows_it_first(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        asked = []
        gale_term.send_start(a, lambda: "FAKE HELLO", lambda q: asked.append(q) or "y")
        self.assertEqual(asked, ['write 600S "DE AAM402 FAKE HELLO"? y/N: '])
        self.assertIn("DE AAM402 FAKE HELLO", a._send_msg)
        self.finish(a)
        self.assertFalse(a._send_err, a._send_msg)
        self.assertEqual(self.read_bin(a.tx_dir), b"DE AAM402 FAKE HELLO")

    def test_send_keeps_text_that_has_the_prefix(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        gale_term.send_start(a, lambda: "DE AAM402 FAKE HELLO", lambda q: "y")
        self.finish(a)
        self.assertEqual(self.read_bin(a.tx_dir), b"DE AAM402 FAKE HELLO")
        job, err = gale_ctl.start_send(tx, os.path.join(self.d, "tx2"), "DE AAM402 FAKE", "600S")
        self.assertIsNone(err)
        self.assertEqual(job["text"], "DE AAM402 FAKE")
        job["proc"].communicate()

    def test_send_not_written_without_y(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        gale_term.send_start(a, lambda: "FAKE HELLO", lambda q: "n")
        self.assertIsNone(a._send_job)
        self.assertEqual(a._send_msg, "not written")
        self.assertFalse(os.path.exists(a.tx_dir) and os.listdir(a.tx_dir))

    def test_prefix_counts_against_the_length(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        gale_term.send_start(a, lambda: "X" * gale_ctl.TX_MAX_CHARS)
        self.assertIsNone(a._send_job)
        self.assertEqual(a._send_msg, f"at most {gale_ctl.TX_MAX_CHARS} characters, with the DE AAM402 prefix")
        _, out = self.screen(a=a, view="send")
        self.assertIn("starts with DE AAM402: added when missing, shown before y", out)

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

    def test_send_queues_a_wav(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        self.assertEqual(a.tx_dir, os.path.join(self.d, "tx"))
        _, out = self.screen(a=a)
        self.assertIn("[ Send ] t  file only, not keyed: stage 6a", out)
        self.assertTrue(gale_term.key(a, None, ord("t")))
        self.assertEqual(a._view, "send")
        self.assertTrue(gale_term.key(a, None, ord("2")))
        self.assertEqual(a._send_mode, "1200S")
        gale_term.send_start(a, lambda: "FAKE QUEUED TEXT")
        self.finish(a)
        self.assertFalse(a._send_err, a._send_msg)
        self.assertIn("queued, not keyed: stage 6a", a._send_msg)
        names = sorted(os.listdir(a.tx_dir))
        stem = names[0][:-4]
        self.assertRegex(stem, r"^\d{8}T\d{6}Z-1200S$")
        self.assertEqual(names, [stem + s for s in (".bin", ".json", ".wav", ".wav.argv")])
        with open(os.path.join(a.tx_dir, stem + ".bin"), "rb") as f:
            self.assertEqual(f.read(), b"DE AAM402 FAKE QUEUED TEXT")
        with open(os.path.join(a.tx_dir, stem + ".wav.argv")) as f:
            argv = json.load(f)
        self.assertEqual(argv[:4], ["--waveform", "110a", "--mode", "1200S"])
        with open(os.path.join(a.tx_dir, stem + ".json")) as f:
            rec = json.load(f)
        self.assertEqual((rec["state"], rec["wav"], rec["payload_file"], rec["gale_tx"]["bytes"]),
                         ("queued, not keyed: stage 6a", stem + ".wav", stem + ".bin", 26))
        _, out = self.screen(a=a, view="main")
        self.assertIn("+- MESSAGES 1", out)
        self.assertIn("sent", out)
        self.assertIn("110A 1200S queued, not", out)
        self.assertIn("QUEUED TEXT", out)
        _, out = self.screen(a=a, view="send")
        self.assertIn("Queued (1)", out)
        self.assertIn("[2] 1200S <", out)
        self.assertIn("110A 1200S queued, not keyed: stage 6a: DE AAM402 FAKE QUEUED\n              TEXT", out)
        self.assertTrue(all(len(l) <= 80 for l in out.splitlines()))
        # A second message in the same second gets its own files.
        gale_term.send_start(a, lambda: "FAKE SECOND")
        self.finish(a)
        self.assertEqual(len([n for n in os.listdir(a.tx_dir) if n.endswith(".wav")]), 2)

    def test_send_asks_gale_tx_for_minus_10_dbfs(self):
        # 6a run 6, 2026-11-24: -10 dBFS peak WAVs decoded exact; gale-tx's default -6 dBFS
        # arrived 8 dB weaker and failed. Send asks for -10 explicitly; gale-tx's default stays.
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        gale_term.send_start(a, lambda: "FAKE LEVEL")
        self.finish(a)
        self.assertFalse(a._send_err, a._send_msg)
        argv_files = [n for n in os.listdir(a.tx_dir) if n.endswith(".wav.argv")]
        with open(os.path.join(a.tx_dir, argv_files[0])) as f:
            argv = json.load(f)
        self.assertEqual(argv[argv.index("--level-dbfs") + 1], "-10")
        self.assertEqual(argv.count("--level-dbfs"), 1)
        _, out = self.screen(a=a, view="send")
        self.assertIn("  level    -10 dBFS peak", out)
        self.assertIn("carrier, lead, tail: gale-tx's defaults", out)
        self.assertNotIn("carrier, level, lead, tail", out)

    def test_send_wav_peaks_at_minus_10_dbfs(self):
        # The real gale-tx, with a stand-in backend: the WAV Send writes peaks at -10 dBFS.
        try:
            import numpy  # noqa: F401
            import scipy  # noqa: F401
        except ImportError:
            self.skipTest("gale-tx needs numpy and scipy")
        be = self.path("bin", "fake-m110a_tx_file")
        with open(be, "w") as f:
            f.write(f"#!{sys.executable}\n"
                    "import math, struct, sys\n"
                    "if sys.argv[1:] == ['--ending']:\n"
                    "    print('eom+flush')\n"
                    "    sys.exit(0)\n"
                    "open(sys.argv[3], 'wb').write(b''.join(struct.pack('<h', int(20000 * math.sin(i / 7)))"
                    " for i in range(9600)))\n")
        os.chmod(be, 0o755)
        old = os.environ.get("GALE_M110A_TX_FILE")
        os.environ["GALE_M110A_TX_FILE"] = be
        try:
            a = gale_term.parse_args(["--dir", self.d, "--gale-tx", os.path.join(REPO, "tools", "gale_tx.py")])
            gale_term.send_start(a, lambda: "FAKE LEVEL")
            self.finish(a)
        finally:
            if old is None:
                os.environ.pop("GALE_M110A_TX_FILE")
            else:
                os.environ["GALE_M110A_TX_FILE"] = old
        self.assertFalse(a._send_err, a._send_msg)
        wav = [n for n in os.listdir(a.tx_dir) if n.endswith(".wav")][0]
        with wave.open(os.path.join(a.tx_dir, wav), "rb") as w:
            pcm = w.readframes(w.getnframes())
        peak = max(abs(v) for (v,) in struct.iter_unpack("<h", pcm))
        self.assertAlmostEqual(20 * math.log10(peak / 32767), -10.0, delta=0.01)

    def test_refused_and_bad_input_leave_no_file(self):
        tx = self.fake_tx()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", tx])
        gale_term.send_start(a, lambda: "FAKE REFUSE")
        self.finish(a)
        self.assertTrue(a._send_err)
        self.assertIn("gale-tx refused: gale-tx: the payload holds the 110A EOM bit pattern", a._send_msg)
        self.assertEqual([n for n in os.listdir(a.tx_dir) if not n.endswith(".argv")], [])
        gale_term.send_start(a, lambda: "café")
        self.assertIsNone(a._send_job)
        self.assertEqual(a._send_msg, "printable ASCII only")
        gale_term.send_start(a, lambda: "")  # cancelled at the prompt
        self.assertIsNone(a._send_job)
        job, err = gale_ctl.start_send(tx, a.tx_dir, "FAKE", "2400L")
        self.assertIsNone(job)
        self.assertIn("one of 600S 1200S 2400S", err)
        _, out = self.screen(a=a, view="send")
        self.assertIn("Queued: none", out)

    def test_gale_tx_not_found(self):
        missing = os.path.join(self.d, "no", "gale-tx")
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", missing])
        _, out = self.screen(a=a)
        self.assertIn("[ Send ]  gale-tx not found", out)
        _, out = self.screen(a=a, view="send")
        self.assertIn("gale-tx not found: sending is off", out)
        _, out = self.screen(a=a, view="settings", size=(200, 40))
        self.assertIn(f"gale-tx         gale-tx not found ({missing})", out)
        asked = []
        gale_term.send_start(a, lambda: asked.append(1) or "FAKE")
        self.assertEqual(asked, [])  # nothing to type when there is nothing to run
        self.assertEqual(a._send_msg, f"gale-tx not found ({missing})")
        self.assertFalse(os.path.exists(a.tx_dir))

    def test_tx_dir_is_never_the_captures_dir(self):
        import contextlib
        import io
        err = io.StringIO()
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(err):
            gale_term.parse_args(["--dir", self.d, "--tx-dir", os.path.join(self.d, "captures")])
        self.assertIn("--tx-dir must not be the captures directory", err.getvalue())

    def test_queue_ignores_strays(self):
        self.write("tx/20000101T000000Z-600S.json", json.dumps({"wav": "20000101T000000Z-600S.wav"}))  # no WAV
        self.write("tx/.20000101T000001Z-600S.json.tmp", "{")
        self.write("tx/20000101T000002Z-600S.json", "{torn")
        _, out = self.screen(view="send")
        self.assertIn("Queued: none", out)

    def test_quit_stops_a_running_send(self):
        p = self.path("bin", "slow-tx")
        with open(p, "w") as f:
            f.write(f"#!{sys.executable}\nimport time\ntime.sleep(30)\n")
        os.chmod(p, 0o755)
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", p])
        gale_term.send_start(a, lambda: "FAKE SLOW")
        self.assertIsNotNone(a._send_job)
        _, out = self.screen(a=a, view="send")
        self.assertIn("gale-tx writing", out)
        gale_term.stop_send(a)
        self.assertIsNone(a._send_job)
        self.assertEqual(os.listdir(a.tx_dir), [])


def modem_backends():
    """The real gale-tx backends and m110a_rx, where scripts/install_dev_modem.sh puts
    them or where GALE_M110A_TX_FILE, GALE_M110A_TX and GALE_M110A_RX point."""
    lib = os.path.expanduser("~/.local/lib/greybeard-ale")
    tx_file = os.environ.get("GALE_M110A_TX_FILE", os.path.join(lib, "m110a_tx_file"))
    rx = os.environ.get("GALE_M110A_RX", os.path.join(lib, "m110a-build", "bin", "m110a_rx"))
    ok = all(os.access(p, os.X_OK) for p in (tx_file, rx))
    try:
        import numpy  # noqa: F401
        import scipy  # noqa: F401
    except ImportError:
        ok = False
    return ok, tx_file, rx


@unittest.skipUnless(modem_backends()[0], "needs m110a_tx_file and m110a_rx (GALE_M110A_TX_FILE, GALE_M110A_RX)")
class SendLoopback(ScreenBase):
    """End to end, no radio: type a message, the real gale-tx writes the WAV, the WAV goes
    in as a capture, tools/modem_verdict.py decodes it with m110a_rx, and Messages shows the
    text that was typed, with the sender joined from a made-up call before it."""

    def test_typed_text_comes_back(self):
        _, tx_file, rx = modem_backends()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", os.path.join(REPO, "tools", "gale_tx.py")])
        old = os.environ.get("GALE_M110A_TX_FILE")
        os.environ["GALE_M110A_TX_FILE"] = tx_file
        try:
            for i, mode in enumerate(gale_ctl.TX_MODES):
                a._send_mode = mode
                gale_term.send_start(a, lambda: f"FAKE LOOPBACK {mode} TEST")
                end = time.time() + 120
                while a._send_job and time.time() < end:
                    gale_term.send_poll(a)
                    time.sleep(0.1)
                self.assertFalse(a._send_err, a._send_msg)
        finally:
            if old is None:
                os.environ.pop("GALE_M110A_TX_FILE")
            else:
                os.environ["GALE_M110A_TX_FILE"] = old
        wavs = sorted(n for n in os.listdir(a.tx_dir) if n.endswith(".wav"))
        self.assertEqual(len(wavs), 3)
        t0 = self.now - 300
        caps = []
        for i, w in enumerate(wavs):
            name = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime(t0 + 60 * i)) + "_1234.5kHz"
            shutil.copy(os.path.join(a.tx_dir, w), self.path("captures", name + ".wav"))
            self.write(f"captures/{name}.json", json.dumps({"utc_start_unix": t0 + 60 * i, "seconds": 3,
                                                            "trigger": "after-link", "rate": 8000, "khz": FAKE_KHZ}))
            caps.append(self.path("captures", name + ".wav"))
        r = subprocess.run([sys.executable, "-I", os.path.join(REPO, "tools", "modem_verdict.py"), "--m110a", rx,
                            "--m110d", os.path.join(self.d, "no-m110d"), *caps],
                           capture_output=True, text=True, timeout=600)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        for c, w in zip(caps, wavs):
            with open(c[:-4] + ".m110a.1.bin", "rb") as f, open(os.path.join(a.tx_dir, w[:-4] + ".bin"), "rb") as g:
                self.assertEqual(f.read(), g.read())  # bit-exact
        self.write("words.jsonl", "".join(ModemMessages.call(self, t0 + 60 * i - 5, caller="AAA") for i in range(3)))
        _, out = self.screen(a=a, size=(240, 67))
        for mode in gale_ctl.TX_MODES:
            e = self.entry(out, f"110A {mode}: DE AAM402 FAKE LOOPBACK {mode} TEST")
            self.assertIn(f"AAA?         {gale_term.UNCHECKED}", e)  # decoded, never content-checked
            self.assertIn(f"110A {mode} queued, not keyed: stage 6a: DE AAM402 FAKE LOOPBACK {mode} TEST", out)


class Incremental(Base):
    """The per-poll work kept incremental gives the same results as doing it all again:
    lqa_db's address and message scans fed a word at a time, a transmission analysed per
    word, the per-station figures (LQA, Contacts), and the cached captures list. Words are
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
        self.assertEqual(gale_term.amd_texts(bad), ["HEL"])  # the AMD texts go on past it

    def random_words(self, seed, n, khzs=(1111.5, 1234.5, 1334.5)):
        import random
        rnd = random.Random(seed)
        t, out = self.now - 2 * 86400, []
        for _ in range(n):
            t += rnd.choice((0.4, 0.4, 0.4, 3.0, 30.0, 900.0))
            typ = rnd.choice(("TO", "TIS", "TIS", "TWAS", "DATA", "CMD", "REP"))
            chars = rnd.choice(("AAA", "BBB", "CCC", "DDD", "E@@", "HI ", "a\x01\x02"))
            old = rnd.random() < 0.05  # a replay stamp, older than lqa_db.MIN_UNIX
            out.append(word(1.7e9 + t % 1e5 if old else t, typ, chars, sinad=round(rnd.uniform(-5, 30), 1),
                            khz=rnd.choice(khzs)))
        return out

    def full_lqa(self, txs, now):
        """panel_lqa's and contacts' loops over every transmission, as they were (07c113f)."""
        rows, first = {}, None
        for x in txs:
            if x["start"] < lqa_db.MIN_UNIX or not x["caller"]:
                continue
            first = x["start"] if first is None else min(first, x["start"])
            r = rows.setdefault(x["caller"], [x["caller"], 0, 0, 0, set(), -99.0])
            r[1] = max(r[1], x["end"])
            r[2] += x["start"] > now - 86400
            r[3] += 1
            r[4].add(x["khz"])
            r[5] = max(r[5], x["sinad"])
        lqa = sorted(([r[0], r[1], r[2], r[3], len(r[4]), r[5]] for r in rows.values()), key=lambda r: -r[1])
        by = {}
        for x in txs:
            if not x["caller"] or x["start"] < lqa_db.MIN_UNIX:
                continue
            r = by.setdefault(x["caller"], {"addr": x["caller"], "last": 0, "q": None, "n24": 0})
            r["last"] = max(r["last"], x["end"])
            r["q"] = x["sinad"] if r["q"] is None else max(r["q"], x["sinad"])
            r["n24"] += x["start"] > now - 86400
        return lqa, first, sorted(by.values(), key=lambda r: -r["last"])

    def test_analysis_and_station_figures_match_a_full_pass(self):
        old_max = gale_term.MAX_WORDS
        gale_term.MAX_WORDS = 60  # small, so transmissions age out of the kept list
        self.addCleanup(setattr, gale_term, "MAX_WORDS", old_max)
        lines = self.random_words(7, 1500)
        path = self.path("words.jsonl")
        a = gale_term.parse_args(["--dir", self.d])
        checked, most, live = 0, 0, 0
        for i in range(0, len(lines), 37):
            with open(path, "a") as f:
                f.write("\n".join(lines[i:i + 37]) + "\n")
            now = json.loads(lines[min(i + 36, len(lines) - 1)])["unix"] + 1
            words = a._words
            words.poll()
            txs = list(words.txs)
            for t in txs:  # per-word analysis equals analysing all its words again
                got = {k: t[k] for k in ("caller", "called", "kind", "message", "amd", "sinad")}
                full = {"words": t["words"]}
                gale_term.analyse(full)
                self.assertEqual(got, {k: full[k] for k in got})
            lqa, first, cts = self.full_lqa(txs, now)
            by, f2 = words.station_rows(now)
            rows = [[c, max(0, r[1]), r[2], r[3], len(r[4]), max(-99.0, r[5]), r[0]] for c, r in by.items()]
            rows.sort(key=lambda r: (-r[1], r[6]))
            self.assertEqual([r[:6] for r in rows], lqa)
            most = max(most, len(lqa))
            live += sum(1 for t in words.cur.values() if "_agg" not in t and gale_term.Stations.eligible(t))
            self.assertEqual(f2, first)
            self.assertEqual(gale_term.panel_lqa(a, now, txs), self.full_panel_lqa(a, now, lqa, first))
            got = gale_term.contacts(a, now, {})[0]
            self.assertEqual([(r["addr"], r["last"], r["q"], r["n24"]) for r in got],
                             [(r["addr"], r["last"], r["q"], r["n24"]) for r in cts])
            checked += 1
        self.assertGreater(words.nseq, gale_term.MAX_WORDS)  # transmissions did age out
        self.assertGreater(checked, 30)
        self.assertGreaterEqual(most, 3)  # several stations, not an empty table
        self.assertGreater(live, 0)  # open transmissions were in the figures too

    def full_panel_lqa(self, a, now, rows, first):
        out = [gale_term.head("LQA", "from the word log" + (f" since {gale_term.hms(first)}" if first else ""))]
        if not rows:
            return out + [("no stations heard", None)]
        out.append((f"{'station':<12} {'last heard':>10} {'24 h':>5} {'all':>5} {'ch':>3} {'best SINAD':>10}", None))
        for r in rows[:a.stations]:
            best = f"{r[5]:.1f} dB"
            out.append((f"{str(r[0]):<12} {gale_term.fmt_age(now - r[1]) + ' ago':>10} {r[2] or 0:>5} {r[3] or 0:>5} "
                        f"{r[4] or 0:>3} {best:>10}", None))
        return out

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


class Views(Base):
    def view(self, v, *args, size=(80, 25)):
        a = gale_term.parse_args(["--dir", self.d, *args])
        return gale_term.render(a, time.time(), size[0], size[1], v).text()

    def test_help(self):
        out = self.view("help")
        for part in ("GALE-TERM  Help", "q        quit", "F1       help", "?  the guide", "h  hold the window",
                     "C  record a channel", "Answer, Decline, Call, End Call: link control", "Linked    stage 6",
                     "t        send", "k: 6a, dummy load only", "O / F2   settings", "A   play it",
                     "R  release the hold", "P  switch plan",
                     "(needs --control: read only now)", "Esc back"):
            self.assertIn(part, out)
        self.assertTrue(all(len(l) < 79 for l in out.splitlines()))  # nothing cut at 80 columns

    def test_settings(self):
        self.write("own_address.txt", "K5JKL\n")
        out = self.view("settings")
        for part in ("read only: they come with the unit", "own address     K5JKL", "favourites      0 station(s)",
                     "control socket  none: read only", "word log", "LQA database    absent"):
            self.assertIn(part, out)

    def test_captures_and_details(self):
        Ctl.caps(self)
        out = self.view("captures")
        self.assertIn("> 20000102T000000Z", out)
        self.assertIn("j/k pick", out.splitlines()[-1])
        out = self.view("details", size=(100, 60))
        for part in ("== Clock clock not set", "== GPS no data", "== Health", "== Calls no data", "== LQA"):
            self.assertIn(part, out)

    def test_keys_switch_views(self):
        a = gale_term.parse_args(["--dir", self.d])
        gale_term.render(a, time.time(), 80, 25)
        for k, v in ((gale_term.curses.KEY_F1, "help"), (27, "main"), (ord("O"), "settings"), (ord("O"), "main"),
                     (ord("?"), "guide"), (27, "main"),
                     (ord("v"), "captures"), (ord("i"), "details"), (ord("t"), "send"), (ord("t"), "main"),
                     (ord("m"), "main")):
            self.assertTrue(gale_term.key(a, None, k))
            self.assertEqual(a._view, v)
        self.assertFalse(gale_term.key(a, None, ord("q")))

    def test_once_view_option(self):
        r = subprocess.run([sys.executable, "-I", TOOL, "--dir", self.d, "--once", "--view", "help", "--size", "100x30"],
                           capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("GALE-TERM  Help", r.stdout)
        self.assertEqual(len(r.stdout.splitlines()), 30)


class Colour(unittest.TestCase):
    def test_nearest_256(self):
        self.assertEqual(gale_term.nearest_256("00dc8c"), 42)  # accent: #00d787
        self.assertEqual(gale_term.nearest_256("000000"), 16)
        self.assertEqual(gale_term.nearest_256("ffffff"), 231)
        self.assertEqual(gale_term.xterm_rgb(42), (0, 215, 135))
        self.assertEqual(gale_term.xterm_rgb(232), (8, 8, 8))

    def test_256(self):
        p = gale_term.palette_plan(256, 256)
        self.assertEqual(p["mode"], "256")
        st = p["styles"]
        self.assertEqual(st["accent"][0], 42)
        self.assertEqual(st["normal"][1], gale_term.nearest_256("0a0f0c"))  # the concept's background
        self.assertEqual(st["header"][1], gale_term.nearest_256("141c16"))  # its panel colour
        names = {k: v[0] for k, v in st.items()}
        self.assertEqual(len({names["calling"], names["incoming"], names["error"], names["accent"]}), 4)

    def test_8(self):
        for n in (8, 16):
            p = gale_term.palette_plan(n, 64)
            self.assertEqual(p["mode"], "8")
            st = p["styles"]
            self.assertEqual(st["normal"], (2, 0, False))   # green on black
            self.assertEqual(st["accent"], (2, 0, True))    # bright green
            self.assertEqual(st["calling"][0], 3)          # yellow
            self.assertEqual(st["incoming"][0], 3)
            self.assertEqual(st["error"][0], 1)            # red
            self.assertTrue(all(v[1] == 0 for v in st.values()))

    def test_no_colour(self):
        for n, pairs in ((0, 0), (2, 2), (8, 8), (256, 10)):
            p = gale_term.palette_plan(n, pairs)
            self.assertEqual(p["mode"], "mono", (n, pairs))
            self.assertTrue(all(v == (None, None, False) for v in p["styles"].values()))

    def test_every_drawn_style_has_a_colour(self):
        styles = set()
        for row in self.canvas_rows():
            styles |= {st for _, st in row}
        self.assertLessEqual(styles, set(gale_term.STYLES))

    def canvas_rows(self):
        d = tempfile.mkdtemp(prefix="gale_term_")
        self.addCleanup(shutil.rmtree, d)
        a = gale_term.parse_args(["--dir", d])
        rows = []
        for v in gale_term.VIEWS:
            rows += gale_term.render(a, time.time(), 80, 25, v).cells
        return rows


@unittest.skipUnless(sys.platform.startswith("linux"), "needs a pty")
class Curses(Base):
    """The real curses screen in a pseudo-terminal: it starts, takes keys, survives a
    resize and quits, for the console (linux: 8 colours), xterm-256color and vt100."""

    def run_pty(self, term, keys=None, extra=(), expect="INCOMING"):
        import fcntl
        import select
        import struct
        import termios
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K5JKL"))
        self.write("own_address.txt", "K5JKL\n")
        mfd, sfd = os.openpty()
        fcntl.ioctl(sfd, termios.TIOCSWINSZ, struct.pack("HHHH", 25, 80, 0, 0))
        env = dict(os.environ, TERM=term)
        p = subprocess.Popen([sys.executable, "-I", TOOL, "--dir", self.d, "--service", SVC, "--services-unlocked",
                              *extra], stdin=sfd, stdout=sfd,
                             stderr=sfd, env=env, start_new_session=True)
        os.close(sfd)
        out = b""

        def pump(t):
            nonlocal out
            end = time.time() + t
            while time.time() < end:
                r, _, _ = select.select([mfd], [], [], 0.1)
                if r:
                    try:
                        out += os.read(mfd, 65536)
                    except OSError:
                        return
        try:
            pump(1.5)
            for k in (keys if keys is not None else ["O", "v", "i", "t"]):
                os.write(mfd, k.encode())
                pump(0.4)
            fcntl.ioctl(mfd, termios.TIOCSWINSZ, struct.pack("HHHH", 43, 132, 0, 0))
            p.send_signal(signal.SIGWINCH)
            pump(0.6)
            os.write(mfd, b"\x1bq")
            pump(1.0)
            rc = p.wait(timeout=10)
        finally:
            if p.poll() is None:
                p.kill()
                p.wait()
            os.close(mfd)
        text = out.decode("latin1")
        self.assertEqual(rc, 0, text[-2000:])
        self.assertNotIn("Traceback", text)
        self.assertIn(expect, text)
        if keys is None:
            self.assertIn("Send a message as a 110A WAV file", text)
        return text

    def test_linux_console(self):
        self.run_pty("linux")

    def test_xterm_256(self):
        self.assertIn("38;5;", self.run_pty("xterm-256color"))  # 256-colour foregrounds

    def test_vt100_no_colour(self):
        self.assertNotIn("38;5;", self.run_pty("vt100"))

    def test_data_error_screen_takes_keys_and_quits(self):
        text = self.run_pty("linux", ["?", "t", "h", "\r"], ["--data-error", "data partition not mounted: fake"],
                            expect="data partition not mounted: fake")
        self.assertNotIn("INCOMING", text)

    def test_send_typed_at_the_prompt(self):
        tx = Send.fake_tx(self)
        text = self.run_pty("linux", ["t", "3", "\r", "FAKE PTY TEXT\r", "y\r", "", "", "\x1b"], ["--gale-tx", tx])
        self.assertIn("message (2400S):", text)
        self.assertIn('write 2400S "DE AAM402 FAKE PTY TEXT"? y/N:', text)
        tx_dir = os.path.join(self.d, "tx")
        stems = [n[:-4] for n in os.listdir(tx_dir) if n.endswith(".wav")]
        self.assertEqual(len(stems), 1, os.listdir(tx_dir))
        self.assertTrue(stems[0].endswith("-2400S"))
        with open(os.path.join(tx_dir, stems[0] + ".bin"), "rb") as f:
            self.assertEqual(f.read(), b"DE AAM402 FAKE PTY TEXT")
        self.assertTrue(os.path.exists(os.path.join(tx_dir, stems[0] + ".json")))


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

    def test_captures_panel_and_read_only(self):
        self.caps()
        _, out = self.frame()
        self.assertIn("== Captures captures", out)
        self.assertIn("> 20000102T000000Z", out)
        self.assertIn("read only", out)
        self.assertIn("(read only: no --control)", out)
        self.assertNotIn("== Control", out)

    def test_once_read_only(self):
        # No --control: the key line says read only and lists no scanner orders.
        r = subprocess.run([sys.executable, "-I", TOOL, "--dir", self.d, "--once"],
                           capture_output=True, text=True, timeout=30)
        keys = r.stdout.splitlines()[-1]
        self.assertIn("read only", keys)
        self.assertNotIn("hold", keys)
        # The Captures view lists them, with --once --view captures.
        self.caps()
        r = subprocess.run([sys.executable, "-I", TOOL, "--dir", self.d, "--once", "--view", "captures"],
                           capture_output=True, text=True, timeout=30)
        self.assertIn("== Captures", r.stdout)
        self.assertIn("> 20000102T000000Z", r.stdout)

    def test_pick_follows_file(self):
        self.caps()
        a = gale_term.parse_args(["--dir", self.d])
        gale_term.frame(a, time.time())
        gale_term.key(a, None, ord("j"))  # pick the older capture
        picked = a._sel_wav
        self.assertTrue(picked.endswith("20000101T000000Z_1234.5kHz.wav"))
        self.write("captures/20000103T000000Z_1234.5kHz.wav", "RIFF" + "x" * 100)  # a new one on top
        _, out = self.frame(a=a)
        self.assertEqual(a._sel_wav, picked)
        self.assertIn("> 20000101T000000Z", out)

    def test_hold_key_holds_shown_window(self):
        p = os.path.join(self.d, "c.sock")
        srv = FakeServer(p, {"status": {"ok": True, "state": "scan", "window": 3, "windows": 3},
                             "hold 3 600": {"ok": True, "order": "hold window 3 for 600 s", "window": 3}})
        self.addCleanup(srv.close)
        a = gale_term.parse_args(["--dir", self.d, "--control", p])
        gale_term.frame(a, time.time())
        gale_term.key(a, None, ord("h"))
        self.assertEqual(srv.got[-1], "hold 3 600")
        self.assertEqual(a._msg, "ok: hold window 3 for 600 s")

    def test_control_panel(self):
        p = os.path.join(self.d, "c.sock")
        srv = FakeServer(p, {"status": {"ok": True, "state": "held", "window": 2, "windows": 3, "plan": "fake.plan",
                                        "visit_s": 4, "hold": {"window": 2, "left_s": 590}, "engine": True,
                                        "clock": "wwv", "wwv_blocks": 1}})
        self.addCleanup(srv.close)
        _, out = self.frame("--control", p)
        self.assertIn("control on", out)
        self.assertIn("scanner held, plan fake.plan, window 2/3 (4 s); held on 2, 590 s left", out)
        self.assertIn("h hold here", out)

    def test_control_panel_no_scanner(self):
        _, out = self.frame("--control", os.path.join(self.d, "absent.sock"))
        self.assertIn("control: no control socket", out)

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

    def test_layout_keeps_key_line(self):
        a = gale_term.parse_args(["--dir", self.d])
        panels = gale_term.frame(a, time.time())
        for h in (5, 24):
            lines = gale_term.layout(panels, h)
            self.assertLessEqual(len(lines), h)
            self.assertTrue(lines[-1][0].startswith("q quit"))


# ---- end to end: ale-scan --replay with its control socket ----------------------------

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

        # gale-term's frame shows the scanner and the capture.
        a = gale_term.parse_args(["--dir", self.d, "--control", self.sock, "--captures", self.caps])
        out = gale_term.dump(gale_term.frame(a, time.time()))
        self.assertIn("plan fake_b.plan, window", out)
        self.assertIn("operator-FAKE-NET", out)
        # The concept screen: Scanning, from the live socket, with its window.
        scr = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("* SCANNING", scr)
        self.assertRegex(scr, r"window [123]/3")
        self.assertIn("h/H hold", scr)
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


# ---- the real message core (PNA_CORE_BIN): forms, guide, messages ------------------------


FAKE_FREQ = "1234.5"                   # a made-up channel, typed into a secret field


def gale_term_free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


class Asker:
    """Stands in for the bottom-row prompts: answers in order, records which prompt (plain
    or secret) was asked."""

    def __init__(self, *answers):
        self.answers = list(answers)
        self.plain, self.secret = [], []

    def ask(self, text, n):
        self.plain.append(text)
        return self.answers.pop(0) if self.answers else ""

    def ask_secret(self, text, n):
        self.secret.append(text)
        return self.answers.pop(0) if self.answers else ""


class FormsBase(unittest.TestCase):
    """Helpers for the forms screens, on the real core: the subclasses start it in setUp."""

    def key(self, k, *answers):
        """One key on the forms screens; answers go to any prompt it opens."""
        ak = Asker(*answers)
        self.last_ask = ak
        if isinstance(k, str):
            k = ord(k)
        return gale_term.forms_key(self.a, k, ak.ask, ak.ask_secret)

    def screen(self, w=80, h=25):
        c = gale_term.render(self.a, time.time(), w, h)
        out = c.text()
        lines = out.splitlines()
        self.assertEqual(len(lines), h)
        self.assertTrue(all(len(l) <= w for l in lines), out)
        return out

    def open_form(self, fid):
        gale_term.forms_open(self.a)
        ids = [f["id"] for f in self.a._frm["forms"]]
        self.a._frm["sel"] = ids.index(fid)
        self.key(10)
        self.assertEqual(gale_term.form_id(self.a), fid)

    def goto(self, key):
        keys = [f["key"] for f in gale_term.form_fields(self.a)]
        self.a._frm["fsel"] = keys.index(key)

    def pick(self, key, value):
        """Enter on a choice field, move to value, Enter."""
        self.goto(key)
        self.key(10)
        p = self.a._frm["pick"]
        want = [v for v, _ in p["choices"]].index(value)
        while p["i"] < want:
            self.key("j")
        while p["i"] > want:
            self.key("k")
        self.key(10)

    def type_into(self, key, *answers):
        self.goto(key)
        self.key(10, *answers)


CARD_CHECK_KM = "FIELD keymaster Also accept them as your keymaster(Y,N) default=N"
# Templates that accept a keymaster, as the review's probes wrote them (probe1, probe2,
# probe3): each must take the per-keymaster question. (line, [(field key, label, default)])
KM_VARIANTS = {
    "AS= in capitals": ("FIELD km Also accept them as your keymaster(Y,N) default=Y AS=keymaster",
                        [("km", "Also accept them as your keymaster", "Y")]),
    "field in lower case": ("field km Accept(Y,N) default=Y as=keymaster", [("km", "Accept", "Y")]),
    "as= inside the label": ("FIELD keymaster Also as=zz keymaster(Y,N) default=Y",
                             [("keymaster", "Also as=zz keymaster", "Y")]),
    "a nosend decoy first": ("FIELD decoy Decoy(Y,N) default=N nosend as=keymaster\n"
                             "FIELD keymaster Also accept them as your keymaster(Y,N) default=Y",
                             [("decoy", "Decoy", "N"), ("keymaster", "Also accept them as your keymaster", "Y")]),
    "built-in with default=Y, cleared": ("FIELD keymaster Also accept them as your keymaster(Y,N) default=Y",
                                         [("keymaster", "Also accept them as your keymaster", "Y")]),
    "a FIELD line in the help": ("FIELD keymaster Also accept them as your keymaster(Y,N) default=Y\n"
                                 "BEGIN_HELP\nNote:\nFIELD keymaster x(X) as=other\nEND\nEND_HELP",
                                 [("keymaster", "Also accept them as your keymaster", "Y")]),
    "any name at all": ("FIELD zz Something else(Y,N) default=Y", [("zz", "Something else", "Y")]),
}


GALE_TX_STANDIN = "#!/bin/sh\n# a stand-in named gale-tx: makes no WAV, keys nothing\nexit 1\n"


@unittest.skipUnless(os.environ.get("PNA_CORE_BIN") and os.access(os.environ.get("PNA_CORE_BIN", ""), os.X_OK),
                     "PNA_CORE_BIN (an appliance-core binary) not given")
class RealCoreProbes(FormsBase):
    """The review's probes (probe1, probe2, probe3) on the real core: two boxes, B's card
    held at A. A's gale-tx is a stand-in named gale-tx that makes nothing, so the route
    check passes and every No is proved on the core's own queue and keymaster list."""

    def start(self, name):
        d = os.path.join(self.d, name)
        os.makedirs(os.path.join(d, "cap"))
        port = gale_term_free_port()
        log = open(os.path.join(d, "core.log"), "w")
        self.logs.append(log)
        p = subprocess.Popen([os.environ["PNA_CORE_BIN"], "--db-dir", os.path.join(d, "db"), "--api-port", str(port),
                              "--tx-mode", "600S", "--captures", os.path.join(d, "cap"), "--tx-cmd", self.gale_tx],
                             stdout=log, stderr=subprocess.STDOUT)
        self.procs.append(p)
        gm = gale_term.gale_msg
        for _ in range(50):
            if gm.request(port, {"cmd": "setup_status"}).get("ok"):
                break
            time.sleep(0.1)
        r = gm.request(port, {"cmd": "setup_station", "call": name})
        for _ in range(80):
            if gm.status(port).get("station") == name:
                break
            time.sleep(0.1)
        return port, r

    def setUp(self):
        self.d = tempfile.mkdtemp(prefix="gale_forms_probe_")
        self.procs, self.logs = [], []
        self.gale_tx = os.path.join(self.d, "gale-tx")
        with open(self.gale_tx, "w") as fh:
            fh.write(GALE_TX_STANDIN)
        os.chmod(self.gale_tx, 0o755)
        self.port, _ = self.start("FAKEA")
        pb, rb = self.start("FAKEB")
        self.fp_b = rb["fingerprint"]
        gm = gale_term.gale_msg
        self.assertTrue(gm.request(self.port, {"cmd": "card_import", "text": rb["card"]}).get("ok"))
        self.a = gale_term.parse_args(["--dir", os.path.join(self.d, "term"), "--once", "--core-port", str(self.port)])
        self.gm = gm

    def tearDown(self):
        for p in self.procs:
            p.terminate()
            try:
                p.wait(10)
            except subprocess.TimeoutExpired:
                p.kill()
        for log in self.logs:
            log.close()
        shutil.rmtree(self.d)

    def accepted(self):
        return [e.get("station") for e in self.gm.keymaster_list(self.port).get("accepted", [])]

    def queued(self):
        return self.gm.request(self.port, {"cmd": "queue"}).get("messages") or []

    def setv(self, key, value):
        self.goto(key)
        gale_term.form_set(self.a, gale_term.form_current(self.a), value)

    def test_route_named_by_the_standin(self):
        self.assertTrue(gale_term.burst_route(self.a)[0], self.gm.status(self.port).get("modem"))

    def test_probe1_net_tape_send_cleared(self):
        gale_term.form_load(self.a, "NET_TAPE")
        self.a._view = "forms"
        self.setv("net", "PROBENET")
        self.setv("members", "FAKEB")
        self.goto("send")
        self.key("x")
        self.assertIn("Send now is Y", self.screen())
        self.key("s")
        self.assertEqual((self.a._frm["confirm"] or {}).get("kind"), "traffic")
        self.key("n")
        self.assertEqual(self.queued(), [])

    def test_probe1_probe2_probe3_keymaster_variants(self):
        base = self.gm.form_template_get(self.port, "CARD_CHECK")["text"]
        self.assertIn(CARD_CHECK_KM, base)
        for name, (line, _) in KM_VARIANTS.items():
            with self.subTest(name):
                r = self.gm.form_template_put(self.port, "CARD_CHECK", base.replace(CARD_CHECK_KM, line))
                self.assertTrue(r.get("ok"), r)
                self.a._frm["form"] = None
                gale_term.form_load(self.a, "CARD_CHECK")
                self.setv("station", "FAKEB")
                self.setv("fingerprint", self.fp_b)
                if name.endswith("cleared"):
                    self.goto("keymaster")
                    self.key("x")
                self.key("s")
                self.assertEqual((self.a._frm["confirm"] or {}).get("kind"), "keymaster", name)
                self.key("n")
                self.assertEqual(self.accepted(), [], name)
        self.gm.form_template_reset(self.port, "CARD_CHECK")
        gale_term.form_load(self.a, "CARD_CHECK")  # the control: the built-in, Y picked, y answered
        self.setv("station", "FAKEB")
        self.setv("fingerprint", self.fp_b)
        self.setv("keymaster", "Y")
        self.key("s")
        self.key("y")
        self.assertEqual(self.accepted(), ["FAKEB"])

    def test_probe2_secrets(self):
        gale_term.form_load(self.a, "CHANNEL")
        self.a._view = "forms"
        self.setv("name", "!!")
        self.setv("frequency", FAKE_FREQ)
        self.key("s")
        self.assertNotIn(FAKE_FREQ, self.screen() + self.a._frm["msg"] + self.a._msg)
        self.key("?")
        self.assertNotIn(FAKE_FREQ, self.screen())
        self.a._frm["box"] = None
        self.setv("name", "P9")
        self.key("s")
        self.assertNotIn(FAKE_FREQ, self.screen() + str(self.a._frm["box"]))
        self.assertEqual(self.a._frm["secrets"], {})
        t = self.gm.form_template_get(self.port, "CHANNEL")["text"]
        weak = t.replace("FIELD frequency Frequency(X) required secret check=frequency",
                         "FIELD dial Dial(X) required as=frequency")
        self.assertNotEqual(weak, t)
        self.assertTrue(self.gm.form_template_put(self.port, "CHANNEL", weak).get("ok"))
        self.a._frm["box"] = None
        gale_term.form_load(self.a, "CHANNEL")
        self.setv("name", "P8")
        self.goto("dial")
        self.key(10, FAKE_FREQ)
        self.assertEqual(len(self.last_ask.secret), 1)  # as=frequency: typed hidden
        self.assertNotIn(FAKE_FREQ, self.screen())
        self.key("s")
        self.assertNotIn(FAKE_FREQ, self.screen() + str(self.a._frm["box"]))



@unittest.skipUnless(os.environ.get("PNA_CORE_BIN") and os.access(os.environ.get("PNA_CORE_BIN", ""), os.X_OK),
                     "PNA_CORE_BIN (an appliance-core binary) not given")
class RealCoreForms(FormsBase):
    """The real appliance-core (PNA_CORE_BIN): first start in setup mode, SETUP, CHANNEL
    with its secret frequency, keymaster_list. Nothing is sent: no bundle or card send,
    and the core's gale-tx is /bin/false (it never runs)."""

    def setUp(self):
        self.d = tempfile.mkdtemp(prefix="gale_forms_real_")
        self.port = gale_term_free_port()
        os.makedirs(os.path.join(self.d, "cap"))
        self.log = open(os.path.join(self.d, "core.log"), "w")
        self.p = subprocess.Popen([os.environ["PNA_CORE_BIN"], "--db-dir", os.path.join(self.d, "db"),
                                   "--api-port", str(self.port), "--tx-mode", "600S", "--captures",
                                   os.path.join(self.d, "cap"), "--tx-cmd", "/bin/false"],
                                  stdout=self.log, stderr=subprocess.STDOUT)
        for _ in range(50):
            if gale_term.gale_msg.request(self.port, {"cmd": "setup_status"}).get("ok"):
                break
            time.sleep(0.1)
        self.a = gale_term.parse_args(["--dir", os.path.join(self.d, "term"), "--once", "--core-port", str(self.port)])

    def tearDown(self):
        self.p.terminate()
        try:
            self.p.wait(10)
        except subprocess.TimeoutExpired:
            self.p.kill()
        self.log.close()
        shutil.rmtree(self.d)

    def test_setup_channel_keymasters(self):
        self.assertTrue(gale_term.first_run_probe(self.a))
        out = self.screen()
        self.assertIn("Your station  SETUP", out)
        self.type_into("call", "fakea")
        self.key("s")
        self.assertIn("call: FAKEA", self.screen())
        self.assertFalse(self.a._frm["first_run"])
        for _ in range(50):  # the station starts on the same port
            if gale_term.gale_msg.status(self.port).get("station") == "FAKEA":
                break
            time.sleep(0.1)
        self.key(" ")
        ids = [f["id"] for f in self.a._frm["forms"]]
        self.assertNotIn("SETUP", ids)
        self.assertGreaterEqual(len(ids), 20)  # every built-in but SETUP (21 at 5f05c5f; the core adds more)
        self.open_form("CHANNEL")
        self.assertTrue(gale_term.field_secret(next(f for f in gale_term.form_fields(self.a)
                                                    if f["key"] == "frequency")))
        self.type_into("name", "p9")
        self.type_into("frequency", FAKE_FREQ)
        self.assertEqual(len(self.last_ask.secret), 1)
        self.assertNotIn(FAKE_FREQ, self.screen())
        self.key("s")
        out = self.screen()
        self.assertIn("CHANNEL: DONE", out)
        self.assertNotIn(FAKE_FREQ, out)
        self.open_form("CHANNEL")  # opened again: the frequency is held, never shown
        self.type_into("name", "p9")
        self.key("P")
        self.assertNotIn(FAKE_FREQ, self.screen())
        self.key(27)
        self.key("K")
        out = self.screen()
        self.assertIn("No keymasters held", out)
        self.assertTrue(self.a._frm["km"]["ok"])


# ---- the guide (G): served by the core, one adapter, a viewer -------------------------------
# FakeGuideCore answers as the core at 893ff06 does (its docs/api.md: Guide, Training, In box,
# BBS; replies checked against the real core), and the compose calls the Send screen's
# guided form needs. With spec_ops=False it is a core without the in-box and BBS calls, so the
# stubs are tested too. Every call sign, routing indicator and text is made up (AAM499 ...).


@unittest.skipUnless(os.environ.get("PNA_CORE_BIN") and os.access(os.environ.get("PNA_CORE_BIN", ""), os.X_OK),
                     "PNA_CORE_BIN (an appliance-core binary) not given")
class RealCoreMessages(unittest.TestCase):
    """Two real appliance-cores joined by their loopback pair (FAKEA1, FAKEB1): A sends with
    the y, B finds it in its inbox, opens it (get), replies through compose with the y,
    and A finds the reply in its inbox. Nothing keys: the loopback pair has no radio."""

    def free_pair(self):
        for _ in range(50):
            x, y = socket.socket(), socket.socket()
            try:
                x.bind(("127.0.0.1", 0))
                p = x.getsockname()[1]
                y.bind(("127.0.0.1", p + 1))
                return p
            except OSError:
                continue
            finally:
                x.close()
                y.close()
        self.fail("no free pair of loopback ports")

    def test_inbox_open_reply(self):
        d = tempfile.mkdtemp(prefix="gale_msgs_real_")
        self.addCleanup(shutil.rmtree, d)
        port = self.free_pair()
        err = open(os.path.join(d, "core.stderr"), "w")
        self.addCleanup(err.close)
        p = subprocess.Popen([os.environ["PNA_CORE_BIN"], "--loopback-pair", "FAKEA1,FAKEB1", "--db-dir", d,
                              "--api-port", str(port)], stdout=subprocess.DEVNULL, stderr=err)

        def stop():
            p.terminate()
            try:
                p.wait(10)
            except subprocess.TimeoutExpired:
                p.kill()
        self.addCleanup(stop)
        gm = gale_term.gale_msg
        for _ in range(200):
            if gm.status(port).get("ok") and gm.status(port + 1).get("ok"):
                break
            time.sleep(0.1)
        a = gale_term.parse_args(["--dir", os.path.join(d, "ta"), "--once", "--core-port", str(port)])
        b = gale_term.parse_args(["--dir", os.path.join(d, "tb"), "--once", "--core-port", str(port + 1)])
        gale_term.send_core(a, lambda: "FAKEB1", lambda: "FAKE FIRST MESSAGE", lambda q: "y")
        self.assertIn("core queued", a._send_msg)

        def inbox(t, text):
            for _ in range(150):
                gale_term.mm_main(t)
                gale_term.key(t, None, ord("m"))
                out = gale_term.render(t, time.time(), 120, 30).text()
                for i, m in enumerate(gale_term.box_rows(t, "MSG-INBOX")):  # list rows carry no body: open each
                    full, _ = gale_term.view_get(t, m["id"])
                    if full and text in str(full.get("body")):
                        t._mm["box"]["MSG-INBOX"]["sel"] = i
                        return out
                time.sleep(0.1)
            self.fail(f"{text} never reached the inbox")
        out = inbox(b, "FAKE FIRST MESSAGE")
        self.assertEqual(gale_term.screen_id(b), "MSG-INBOX")
        self.assertIn("FAKEA1", out)
        gale_term.key(b, None, 10)
        self.assertEqual(gale_term.screen_id(b), "MSG-VIEW")
        out = gale_term.render(b, time.time(), 120, 30).text()
        self.assertIn("from FAKEA1", out)
        self.assertIn("FAKE FIRST MESSAGE", out)
        gale_term.key(b, None, ord("r"))
        self.assertEqual(gale_term.screen_id(b), "MSG-COMPOSE")
        ids = [t["id"] for t in b._cmp["templates"]]
        b._cmp["sel"] = ids.index("FREE_FORM")
        ask = lambda answers: (lambda text, n, it=iter(answers): next(it, ""))  # noqa: E731
        gale_term.compose_key(b, 10, ask([]))
        self.assertEqual(b._cmp["vals"]["routing"], "FAKEA1")
        self.assertEqual(b._cmp["vals"]["to_station"], "FAKEA1")
        keys = [f["key"] for f in gale_term.compose_fields(b)]
        for k, answers in (("to", ["FAKEA1/FAKE STATION ONE", ""]), ("text", ["FAKE REPLY BACK", ""])):
            b._cmp["fsel"] = keys.index(k)
            gale_term.compose_key(b, 10, ask(answers))
        for _ in range(len(keys)):
            errs = gale_term.compose_errors(b)
            if not errs:
                break
            b._cmp["fsel"] = keys.index(errs[0]["field"])
            gale_term.compose_key(b, ord("f"), ask([]))
        self.assertTrue(gale_term.compose_ready(b), gale_term.compose_issues(b))
        gale_term.compose_key(b, ord("s"), ask([]))
        gale_term.compose_key(b, ord("n"), ask([]))  # No first: nothing queued
        self.assertEqual(b._send_msg, "not queued (No): nothing was sent")
        self.assertFalse([m for m in gm.listing(port + 1, 50).get("messages") or [] if m.get("direction") == "out"])
        gale_term.compose_key(b, ord("s"), ask([]))
        gale_term.compose_key(b, ord("y"), ask([]))
        self.assertIn("core queued FAKEB1-", b._send_msg)
        gale_term.compose_key(b, ord(" "), ask([]))
        self.assertEqual(gale_term.screen_id(b), "MSG-VIEW")  # back where the reply began
        inbox(a, "FAKE REPLY BACK")
        gale_term.key(a, None, 10)
        out = gale_term.render(a, time.time(), 120, 60).text()
        self.assertIn("from FAKEB1", out)
        self.assertIn("FAKE REPLY BACK", out)


# ---- training (T): the core's training and training_status; "training": true on replies --


# ---- the mouse ----------------------------------------------------------------------


# ---- MSG-PENDING, MSG-SEARCH, MSG-ACTIVITY, MSG-REPORTS -------------------------------


# ---- BBS ------------------------------------------------------------------------------



# ---- the adversarial review of b067efb: each probe case as a test ------------------------


# ---- the real core (PNA_CORE_BIN): every screen, the guide, training, the in box ------------

class RealCore(unittest.TestCase):
    """One appliance-core (PNA_CORE_BIN) with a gale-tx stand-in that makes nothing (its
    route check passes; nothing keys), call AAM499."""

    def start(self, setup=True):
        d = tempfile.mkdtemp(prefix="gale_real_")
        self.addCleanup(shutil.rmtree, d)
        port = gale_term_free_port()
        os.makedirs(os.path.join(d, "cap"))
        tx = os.path.join(d, "gale-tx")
        with open(tx, "w") as f:
            f.write(GALE_TX_STANDIN)
        os.chmod(tx, 0o755)
        log = open(os.path.join(d, "core.log"), "w")
        self.addCleanup(log.close)
        p = subprocess.Popen([os.environ["PNA_CORE_BIN"], "--db-dir", os.path.join(d, "db"), "--api-port", str(port),
                              "--tx-mode", "600S", "--captures", os.path.join(d, "cap"), "--tx-cmd", tx],
                             stdout=log, stderr=subprocess.STDOUT)

        def stop():
            p.terminate()
            try:
                p.wait(10)
            except subprocess.TimeoutExpired:
                p.kill()
        self.addCleanup(stop)
        gm = gale_term.gale_msg
        for _ in range(50):
            if gm.request(port, {"cmd": "setup_status"}).get("ok"):
                break
            time.sleep(0.1)
        if setup:
            gm.request(port, {"cmd": "setup_station", "call": "AAM499"})
            for _ in range(80):
                if gm.status(port).get("station") == "AAM499":
                    break
                time.sleep(0.1)
        self.gm, self.port = gm, port
        return gale_term.parse_args(["--dir", os.path.join(d, "term"), "--once", "--core-port", str(port)])


@unittest.skipUnless(os.environ.get("PNA_CORE_BIN") and os.access(os.environ.get("PNA_CORE_BIN", ""), os.X_OK),
                     "PNA_CORE_BIN (an appliance-core binary) not given")
class RealCoreScreens(RealCore):
    def test_guide_from_first_start(self):
        a = self.start(setup=False)
        self.assertTrue(gale_term.first_run_probe(a))
        gale_term.key(a, None, ord("?"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("of 7 done", "\n".join(gale_term.guide_body(a, 78)))  # the core's seven-step walkthrough
        self.assertTrue(all(len(ln) <= 80 for ln in out.splitlines()))
        gale_term.key(a, None, 9)
        self.assertEqual(a._guide["page"]["id"], "FORM-SETUP")

    def test_every_screen_and_its_guide_page(self):
        a = self.start()
        for k, sid in gale_term.MM_MAIN_KEYS.items():
            gale_term.mm_main(a)
            gale_term.key(a, None, k)
            self.assertEqual(gale_term.screen_id(a), sid)
            out = gale_term.render(a, time.time(), 80, 25).text()
            self.assertNotIn("not in this core yet", out, sid)
            self.assertTrue(out.splitlines()[0].startswith(" " + sid))
            self.assertIn("AAM499", out.splitlines()[0])
            gale_term.key(a, None, ord("?"))
            self.assertTrue(a._guide["page"]["found"], sid)  # the core has a page for each
            self.assertEqual(a._guide["page"]["id"], sid)
            gale_term.key(a, None, 27)
        gale_term.mm_main(a)
        gale_term.key(a, None, ord("?"))
        self.assertEqual(a._guide["page"]["id"], "MAIN")
        self.assertEqual(self.gm.request(self.port, {"cmd": "queue"}).get("messages"), [])

    def test_training_in_box_and_view(self):
        a = self.start()
        a._view = "main"
        gale_term.key(a, None, ord("T"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("Enter training?", out)
        gale_term.key(a, None, ord("y"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertTrue(a._training)
        self.assertIn("TRAINING: nothing is sent", out.splitlines()[0])
        gale_term.key(a, None, ord("m"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("TRAINING: nothing is sent", out.splitlines()[1])
        rows = gale_term.box_rows(a, "MSG-INBOX")
        self.assertTrue(rows)
        self.assertTrue(all(r.get("state") in ("NEW", "READ", "QSL", "PROC", "DISC", "DELIV") for r in rows))
        gale_term.key(a, None, 10)
        self.assertEqual(gale_term.screen_id(a), "MSG-VIEW")
        for _ in range(4):  # every tab draws
            gale_term.render(a, time.time(), 80, 25)
            gale_term.key(a, None, gale_term.curses.KEY_RIGHT)
        gale_term.key(a, None, ord("K"))  # training: no receipt question
        self.assertIsNone(a._mm["confirm"])
        gale_term.mm_main(a)
        gale_term.key(a, None, ord("p"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertRegex(out, r"Pending: \d+   Errors: \d+")
        gale_term.mm_main(a)
        gale_term.key(a, None, ord("r"))
        gale_term.key(a, None, ord("3"))
        self.assertEqual(gale_term.screen_id(a), "MSG-COMPOSE")
        self.assertIn("COMTRAFSUM", a._cmp["vals"].get("text", "") + a._cmp["vals"].get("subj", ""))
        gale_term.compose_close(a)
        a._view = "main"
        gale_term.key(a, None, ord("T"))
        gale_term.key(a, None, ord("y"))
        gale_term.render(a, time.time(), 80, 25)
        self.assertFalse(a._training)

    def test_bbs_routes_on_the_real_core(self):
        a = self.start()
        a._view = "main"
        gale_term.key(a, None, ord("u"))
        answers = iter(["RAAM*", "MAIN", "AAM498,AAM497", "", "", "n", "y"])
        gale_term.mm_key(a, ord("a"), lambda t, n: next(answers, ""))
        self.assertIn("saved", a._mm["msg"])
        rules = self.gm.request(self.port, {"cmd": "route_list"})["rules"]
        self.assertEqual(rules[0]["ale"], ["AAM498", "AAM497"])
        gale_term.key(a, None, ord("R"))
        self.assertIn("Route all 0?", gale_term.render(a, time.time(), 80, 25).text())
        gale_term.key(a, None, 10)  # No
        gale_term.key(a, None, ord("o"))
        gale_term.key(a, None, ord("y"))
        self.assertTrue(self.gm.request(self.port, {"cmd": "bbs_get"})["routing"])
        gale_term.key(a, None, ord("o"))
        self.assertFalse(self.gm.request(self.port, {"cmd": "bbs_get"})["routing"])
        gale_term.mm_main(a)
        gale_term.key(a, None, ord("b"))
        a._mm["bbs"]["fsel"] = [k for k, _, _, _ in gale_term.BBS_FIELDS].index("max_errors")
        gale_term.mm_key(a, 10, lambda t, n: "5")
        gale_term.key(a, None, ord("s"))
        gale_term.key(a, None, ord("y"))
        r = self.gm.request(self.port, {"cmd": "bbs_get"})
        self.assertEqual((r["max_errors"], r["machine_mode"]), (5, False))

# ---- the 3576ee5 additions: RESENDS (e), purge, the outbox's own ops, copy and export -------


@unittest.skipUnless(os.environ.get("PNA_CORE_BIN") and os.access(os.environ.get("PNA_CORE_BIN", ""), os.X_OK),
                     "PNA_CORE_BIN (an appliance-core binary) not given")
class RealCoreResendsPurge(RealCore):
    def test_resends_and_purge_on_the_real_core(self):
        a = self.start()
        a._view = "main"
        gale_term.key(a, None, ord("e"))
        out = gale_term.render(a, time.time(), 80, 25).text()
        self.assertIn("Resend queue: empty", out)
        gale_term.mm_key(a, ord("A"), lambda t, n: "")
        gale_term.key(a, None, ord("y"))
        self.assertIn("the resend queue is empty", gale_term.render(a, time.time(), 80, 25).text())
        gale_term.key(a, None, ord("?"))
        self.assertEqual(a._guide["page"]["id"], "RESENDS")
        gale_term.mm_main(a)
        gale_term.key(a, None, ord("b"))
        gale_term.mm_key(a, ord("P"), lambda t, n: "")
        self.assertIn("nothing to purge", gale_term.render(a, time.time(), 80, 25).text())


# ---- TUNER (l): the LDG AT-200PC, through the core, against the real simulator ---------------
# The simulator is tools/ldg_tuner.py serve --simulate in a process of its own: no port is
# opened, nothing keys. A fake core forwards each tuner_* request line to its socket as it
# came (docs/ldg-tuner.md section 5) and puts its tuner block in "status", so every reply the
# screen draws is the simulator's own.

LDG_TUNER = os.path.join(REPO, "tools", "ldg_tuner.py")


class TunerSim:
    """ldg_tuner.py serve --simulate on a short socket path under $TMPDIR. sims: --sim values
    (fwd_w=40 is the simulated forward power). memories: the P3 table's channel entries."""

    def __init__(self, tx_unlocked=False, keyed=False, sims=(), memories=()):
        self.d = tempfile.mkdtemp(prefix="gtt-")
        self.sock = os.path.join(self.d, "s", "c.sock")
        assert len(self.sock.encode()) < 108, self.sock  # AF_UNIX
        conf = os.path.join(self.d, "ldg-tuner.conf")
        if memories:
            with open(os.path.join(self.d, "memories.json"), "w") as f:
                json.dump({"channels": list(memories)}, f)
        with open(conf, "w") as f:
            f.write(f"tx-unlocked = {'yes' if tx_unlocked else 'no'}\nlog = {self.d}/log.jsonl\n"
                    f"memories = {self.d}/memories.json\npoll-s = 0.5\nsocket = {self.sock}\n")
        args = [sys.executable, "-I", LDG_TUNER, "--conf", conf, "serve", "--simulate",
                "--sim-keyed", "yes" if keyed else "no", "--socket", self.sock]
        for s in sims:
            args += ["--sim", s]
        self.err = open(os.path.join(self.d, "stderr.txt"), "w")
        self.p = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=self.err)
        t0 = time.monotonic()
        while time.monotonic() - t0 < 20:
            if self.p.poll() is not None:
                raise AssertionError(f"ldg_tuner.py serve exited {self.p.returncode}")
            if os.path.exists(self.sock):
                try:
                    self.request({"cmd": "tuner_status"})
                    return
                except OSError:
                    pass
            time.sleep(0.05)
        raise AssertionError("ldg_tuner.py serve never answered")

    def request(self, req):
        c = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        c.settimeout(40)  # docs/ldg-tuner.md 5.6: at least 30 s
        try:
            c.connect(self.sock)
            c.sendall(json.dumps(req).encode() + b"\n")
            buf = b""
            while b"\n" not in buf:
                got = c.recv(65536)
                if not got:
                    break
                buf += got
        finally:
            c.close()
        return json.loads(buf.split(b"\n")[0])

    def close(self):
        self.p.terminate()
        try:
            self.p.wait(10)
        except subprocess.TimeoutExpired:
            self.p.kill()
            self.p.wait(5)
        self.err.close()
        shutil.rmtree(self.d)


# ---- TUNER, rule 7 (contract_rev 2): each channel's ant_rx and ant_tx ------------------------
# The core sends tuner_channel, tuner_pre_tx and tuner_post_tx (docs/ldg-tuner.md 5.7), and
# gale-term never does. Here the test plays the core: core() sends them straight to the daemon.


# ---- TUNER, contract_rev 3: relays.port_by and the channel's post_tx_pending -------------------
# docs/ldg-tuner.md 5.7. Each against the real simulator in its own process; old_rev = 2 has the
# fake core pass the block on as a contract_rev 2 daemon gives it.


class TunerRfOnLimit(unittest.TestCase):
    def test_the_screen_and_the_daemon_share_one_limit(self):
        """gale-term's Relays row and the daemon's rule 2 must agree: one limit (1.00 W, Alex 2026-12-03)."""
        import ldg_tuner
        self.assertEqual(gale_term.TUNER_RF_ON_W, ldg_tuner.RF_ON_CW / 100)
        self.assertEqual(gale_term.TUNER_RF_ON_W, 1.0)


# ---- services: a send carries its own service (#18 section 2) -------------------------------
# No station transmit world: gale-term refuses an item that names no service, or one whose
# table does not transmit, and its own WAVs are of --service. The core routes its traffic, and
# its routing is the only guard between services. Every name and station is made up.


class ServicesFile(ScreenBase):
    """The file route (Send's Enter), the 6a key and the amateur-ask check."""
    fake_tx, finish = Send.fake_tx, Send.finish  # its helpers, not its tests

    def tagged(self, a):
        names = [n for n in os.listdir(a.tx_dir) if n.endswith(".json")]
        self.assertEqual(len(names), 1, names)
        with open(os.path.join(a.tx_dir, names[0])) as f:
            return json.load(f)

    def test_file_route_tags_its_service(self):
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", self.fake_tx()])
        gale_term.send_start(a, lambda: "FAKE HELLO", lambda q: "y")
        self.finish(a)
        self.assertFalse(a._send_err, a._send_msg)
        rec = self.tagged(a)
        self.assertEqual((rec["service"], rec["world"]), (SVC, SVC))

    def test_file_route_refused_without_a_service_or_a_table(self):
        for argv, why in ((["--service", ""], "not written: name the service of this terminal's sends: --service S"),
                          (["--service", "no-such"], "not written: no table for service `no-such`")):
            a = gale_term.parse_args(["--dir", self.d, "--gale-tx", self.fake_tx(), *argv])
            gale_term.send_start(a, lambda: self.fail("asked"), lambda q: self.fail("asked"))
            self.assertIn(why, a._send_msg)
            self.assertIsNone(a._send_job)

    def queue(self, a, service):
        """One complete queued WAV in --tx-dir, its record tagged service (None: untagged)."""
        os.makedirs(a.tx_dir, exist_ok=True)
        base = os.path.join(a.tx_dir, "20261126T000000Z-600S")
        with wave.open(base + ".wav", "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(8000)
            w.writeframes(bytes(1600))
        rec = {"wav": os.path.basename(base) + ".wav", "state": gale_ctl.QUEUED, "mode": "600S", "gale_tx": {}}
        if service:
            rec["service"] = service
        with open(base + ".json", "w") as f:
            json.dump(rec, f)

    def key6a(self, a, answer, channel_service=SVC):
        """k against a stand-in gale-key service: prepare answers with a token, a key fails the
        test. The radio's channel is a made-up label of channel_service."""
        import unittest.mock

        def svc(path, req, timeout):
            if req.get("cmd") != "prepare":
                self.fail(f"gale-key asked {req.get('cmd')}: keyed")
            return {"ok": True, "exit": 0, "token": "FAKETOKEN", "confirm": {
                "kind": "bench", "service": req["service"], "channel": req["channel"], "control": "local", "id": False,
                "ptt": "rts"}}, True
        a._key_chan.update(t=None)
        with unittest.mock.patch.object(gale_term, "key6a_channel_now",
                                        lambda a: ("FAKE-CH", None, channel_service)), \
                unittest.mock.patch.object(gale_term, "svc_ask", svc), \
                unittest.mock.patch.object(gale_term.subprocess, "Popen", lambda *x, **k: self.fail("keyed")):
            gale_term.key6a_start(a, answer)

    def test_6a_refuses_a_wav_of_no_service(self):
        a = gale_term.parse_args(["--dir", self.d])
        self.queue(a, None)
        self.key6a(a, lambda q: self.fail("asked"))
        self.assertIn("6a: not keyed: the WAV it names no service", a._send_msg)

    def test_6a_refuses_a_channel_of_another_service(self):
        a = gale_term.parse_args(["--dir", self.d])
        self.queue(a, SVC)
        self.key6a(a, lambda q: self.fail("asked"), channel_service="amateur")
        self.assertIn(f"the radio's channel is a amateur channel, and this WAV is of service {SVC}", a._send_msg)

    def test_6a_asks_with_the_service_named(self):
        a = gale_term.parse_args(["--dir", self.d])
        self.queue(a, SVC)
        asked = []
        self.key6a(a, lambda q: asked.append(q) or "n")
        self.assertEqual(len(asked), 1)
        self.assertIn(f"service {SVC}", asked[0])
        self.assertEqual(a._send_msg, "6a: not keyed")

    def private_station(self):
        """Made-up names of the fixture service that keeps its names private (test-svc: its table's
        messages.names_private is true): a call in its identity file, a net plan of its own with a
        channel label, a plan chan line. A net plan of no service, and a chan line of the amateur
        fixture, are not its names (no fixture service has a net schedule)."""
        self.write("test-svc/own_address.txt", "FAKEMC1\n")
        self.write("net_plans/FAKENET", f"service {SVC}\nrecord {int(FAKE_KHZ * 1000)}:FAKE-CHAN\n")
        self.write("net_plans/OTHERNET", f"record {int(FAKE_KHZ * 1000)}:FAKE-ONET\n")
        self.write("test.plan", f"chan {int(FAKE_KHZ * 1000)} FAKE-MCH {SVC}\nchan 1 FAKE-HCH amateur\n")

    def test_a_send_naming_a_private_name_needs_y(self):
        self.private_station()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", self.fake_tx(), "--plan",
                                  os.path.join(self.d, "test.plan"), "--service", "amateur"])
        self.assertEqual(gale_term.private_services(a, "amateur"), [SVC])
        names = gale_term.private_names(a, SVC)
        self.assertEqual(names, {"FAKEMC1": "call", "FAKENET": "net name", "FAKE-CHAN": "channel name",
                                 "FAKE-MCH": "channel name"})
        for text, hit in (("QSO FAKEMC1 FAKE", "call FAKEMC1"), ("on fakenet tonight", "net name FAKENET"),
                          ("FAKE-CHAN", "channel name FAKE-CHAN"), ("FAKE-MCH up", "channel name FAKE-MCH")):
            asked = []
            gale_term.send_start(a, lambda: text, lambda q: asked.append(q) or "n")
            self.assertEqual(asked, [f"ARS send names this station's Test service {hit}: send anyway? y/N: "],
                             text)
            self.assertIsNone(a._send_job)
            self.assertIn("not written: it names this station's Test service " + hit, a._send_msg)
        gale_term.send_start(a, lambda: "FAKEMC1")  # no question to ask: never sent
        self.assertIsNone(a._send_job)
        # a whole word only, and another service's label or a net of no service is not a private name
        asked = []
        gale_term.send_start(a, lambda: "FAKEMC12 FAKE-HCH FAKE-ONET", lambda q: asked.append(q) or "n")
        self.assertEqual(asked, ['write 600S "DE AAM402 FAKEMC12 FAKE-HCH FAKE-ONET"? y/N: '])
        # y to both questions: written, tagged with its service
        asked = []
        gale_term.send_start(a, lambda: "QSO FAKEMC1", lambda q: asked.append(q) or "y")
        self.assertEqual(len(asked), 2)
        self.finish(a)
        self.assertFalse(a._send_err, a._send_msg)
        self.assertEqual(self.tagged(a)["service"], "amateur")

    def test_a_send_of_the_private_service_itself_is_not_checked(self):
        self.private_station()
        a = gale_term.parse_args(["--dir", self.d, "--gale-tx", self.fake_tx()])  # --service test-svc
        self.assertEqual(gale_term.private_services(a, SVC), [], "amateur keeps no names private")
        asked = []
        gale_term.send_start(a, lambda: "QSO FAKEMC1", lambda q: asked.append(q) or "n")
        self.assertEqual(asked, ['write 600S "DE AAM402 QSO FAKEMC1"? y/N: '])

    def test_scanner_status_labels_count_by_service(self):
        a = gale_term.parse_args(["--dir", self.d])
        a._status = {"ok": True, "channel_labels": ["FAKE-SM", "FAKE-SH", None],
                     "channel_services": [SVC, "amateur", SVC]}
        self.assertEqual(gale_term.private_names(a, SVC), {"FAKE-SM": "channel name"})
        a._status = {"ok": True, "channel_labels": ["FAKE-SM"], "channel_worlds": [SVC]}  # one release
        self.assertEqual(gale_term.private_names(a, SVC), {"FAKE-SM": "channel name"})

    def test_the_rule_is_the_tables(self):
        with open(TOOL) as f:
            src = f.read()
        self.assertNotIn("mars_names", src)
        self.assertIn('["messages"]["names_private"]', src)


class NoFrequencyOnScreen(ScreenBase):
    """v1.9: frequencies show only in the CHANNELS editor. Everywhere else a channel is its
    label, else "unlisted". Every channel and label here is made up."""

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

    def test_incoming_line_by_label(self):
        self.own("K5JKL")
        self.write("words.jsonl", self.call_words(self.now - 20, caller="W1ABC", called="K5JKL"))
        _, out = self.screen()
        self.assertIn("INCOMING CALL  W1ABC -> K5JKL", out)
        self.assertIn("unlisted, ", out)
        self.assertNotIn("1234.5", out)
        self.write("test.plan", f"record {int(FAKE_KHZ * 1000)}:FAKE-NET\n")
        _, out = self.screen("--plan", os.path.join(self.d, "test.plan"))
        self.assertIn("FAKE-NET, ", out)
        self.assertNotIn("1234.5", out)

    def test_captures_view_shows_no_frequency(self):
        self.write("captures/20000101T000000Z_1234.5kHz.wav", "RIFF" + "x" * 64)
        self.write("captures/20000101T000000Z_1234.5kHz.json",
                   json.dumps({"seconds": 1, "trigger": "net", "khz": 1234.5, "window": 1}))
        _, out = self.screen(view="captures")
        self.assertIn("20000101T000000Z", out)
        self.assertIn("unlisted", out)
        self.assertNotIn("1234.5", out)


if __name__ == "__main__":
    unittest.main()
