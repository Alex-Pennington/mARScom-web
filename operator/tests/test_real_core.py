#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""The real message core, built and started by scripts/install_core.sh, against a fake
host on this machine; and the helpers other tests import (Fake, FakeSystemd, Reaped,
free_port, stop_popen, tearDownModule).

  python3 -I tests/test_real_core.py

Every run uses --local --root DIR, with DIR a new directory under the repo's .tmp/: the host
side runs with bash here, every host path (the unit under /etc included) is under DIR,
and no systemctl command of this host runs. Nothing is written outside .tmp/, and the
scratch directories are left there for inspection.

The message core tests (--core) run when a phoenix_nest_mars checkout is there:
GALE_CORE_REPO, default ~/src/phoenix_nest_mars, at GALE_CORE_REF (default HEAD). They
build appliance-core once into .tmp/, then run the installed launcher here, which starts
the core on a free 127.0.0.1 port for a few seconds.

No process a test starts outlives it. Every test class derives from Reaped: after each test,
pass or fail (setUp's failures included), every process of this user whose program, working
directory or arguments lie under a scratch directory the test made (Fake's, and any other it
registers with reap_under) is stopped: SIGTERM to its process group, SIGKILL after 5 s.
tearDownModule sweeps every such directory once more. The fake systemctl starts the core with
default signal dispositions, as systemd does, and its stop ends with SIGKILL too.
"""
import json
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
CORE_SCRIPT = os.path.join(REPO, "scripts", "install_core.sh")
TMP = os.path.join(REPO, ".tmp")
CORE_REPO = os.environ.get("GALE_CORE_REPO", os.path.expanduser("~/src/phoenix_nest_mars"))
CORE_REF = os.environ.get("GALE_CORE_REF", "HEAD")
HOME = os.path.expanduser("~")
UNIT = "etc/systemd/system/appliance-core.service"
WANTS = "etc/systemd/system/multi-user.target.wants/appliance-core.service"
IMAGE_CORE_LAUNCH = os.path.join(REPO, "image", "mkosi.extra", "opt", "greybeard-ale", "libexec",
                                 "appliance-core-launch")
# Keys both core launchers refuse in the member-editable appliance.conf, with a value for
# each: the programs the core starts, and the transmit route (the core sends only by
# gale-tx's burst WAV).
REFUSED_KEYS = (("tx-cmd", "/bin/true"), ("tx-arg", "--x"), ("advisor", "/bin/true"),
                ("link", "s5066"), ("s5066-peers", "peers.txt"), ("s5066-port", "5066"),
                ("s5066-sap", "3"), ("s5066-ttl", "60"), ("s5066-confirm", "node"),
                ("s5066-broadcast", "each"), ("appa-port", "3000"))
sys.path.insert(0, os.path.join(REPO, "tools"))
import emcon_start  # noqa: E402
import gale_msg  # noqa: E402

# A made-up service table (as tests/test_gale_msg.py's): a send names its service, and the
# core takes only a service it has a table for.
SERVICE = {
    "version": 1, "service": "mars", "display_name": "MARS (made up)", "worked": True, "transmit": True,
    "radio": {"bands_hz": None, "data_segments_hz": None, "auto_segments_hz": None, "default_mode": "DIG",
              "passband_hz": 3000, "waveforms": ["110a"]},
    "keying": {"station_id": None, "identity_file": None, "call_pattern": None, "listen_only_without_call": False},
    "priority": {"radio": 10, "operator": 60, "automatic": 20},
    "messages": {"formats": ["16L_P2P_FULL", "16L_P2P_ABBR", "16L_P2P_SIMPLE", "16L_RI_FULL", "16L_RI_ABBR",
                             "ACP127_PLAINDRESS", "ACP126_PLAINDRESS", "ACP126_SIMPLE", "ACP201_CHAT", "PLAIN"],
                 "encryption": False, "module": "mars", "key_source": None, "acks": "none",
                 "automatic_modes": ["routing", "machine", "auto_qsl"],
                 "reference_old_s": 259200, "names_private": True},
    "receive": {"scan_plan": None, "schedule_source": None, "park_channel": None, "overflow_engine": True,
                "trim": None},
    "data": {"word_log": "<terminal>/words", "captures": "<terminal>/captures", "spool": "<terminal>/spool",
             "store": "<terminal>", "fallback": "fallback"},
}


# Every scratch directory made in this process whose processes are stopped after its test
# (Reaped) and at the module's end (tearDownModule).
REAP_BASES = []


def reap_under(base):
    """Register BASE: processes under it are stopped when the current test ends."""
    REAP_BASES.append(base)
    return base


def _ancestors():
    out, pid = set(), os.getpid()
    while pid > 1:
        out.add(pid)
        try:
            with open(f"/proc/{pid}/stat") as fh:
                pid = int(fh.read().rsplit(")", 1)[1].split()[1])
        except (OSError, ValueError, IndexError):
            break
    return out


def processes_under(base):
    """This user's live processes whose program, working directory or any argument lies
    under BASE: {pid: program name}. This process and its ancestors are never included."""
    b = os.path.realpath(base).rstrip("/") + "/"
    uid, skip, out = os.getuid(), _ancestors(), {}
    for d in os.listdir("/proc"):
        if not d.isdigit() or int(d) in skip:
            continue
        try:
            if os.stat(f"/proc/{d}").st_uid != uid:
                continue
            with open(f"/proc/{d}/stat") as fh:
                st = fh.read()
            if st.rsplit(")", 1)[1].split()[0] == "Z":  # a zombie: its parent reaps it
                continue
            hit = False
            for link in ("exe", "cwd"):
                try:
                    hit = hit or (os.readlink(f"/proc/{d}/{link}") + "/").startswith(b)
                except OSError:
                    pass
            if not hit:
                with open(f"/proc/{d}/cmdline", "rb") as fh:
                    argv = fh.read().split(b"\0")
                hit = any(x == b[:-1].encode() or b.encode() in x for x in argv)
            if hit:
                out[int(d)] = st[st.index("(") + 1:st.rindex(")")]
        except (OSError, ValueError, IndexError):
            continue
    return out


def _signal_groups(pids, sig):
    mine = os.getpgrp()
    for pid in pids:
        try:
            pg = os.getpgid(pid)
            if pg == mine:
                os.kill(pid, sig)
            else:
                os.killpg(pg, sig)
        except OSError:
            pass


def stop_processes(base, timeout=5.0):
    """Stop every process under BASE (processes_under): SIGTERM to each one's process group,
    SIGKILL to what is left after TIMEOUT seconds, until none is left (a process may start
    another while it goes: up to 5 rounds). Returns {pid: name} of what it found."""
    found = {}
    for _ in range(5):
        procs = processes_under(base)
        if not procs:
            break
        found.update(procs)
        _signal_groups(procs, signal.SIGTERM)
        end = time.monotonic() + timeout
        while time.monotonic() < end and processes_under(base):
            time.sleep(0.1)
        left = processes_under(base)
        if left:
            _signal_groups(left, signal.SIGKILL)
            end = time.monotonic() + 5
            while time.monotonic() < end and processes_under(base):
                time.sleep(0.1)
    if found:
        sys.stderr.write(f"\n[stopped {len(found)} process(es) under {base}: "
                         f"{', '.join(sorted(set(found.values())))}]\n")
    return found


class Reaped(unittest.TestCase):
    """After each test, pass or fail, stop every process under the scratch directories
    registered during it (Fake's, and reap_under's)."""

    def setUp(self):
        n = len(REAP_BASES)
        self.addCleanup(lambda: [stop_processes(b) for b in REAP_BASES[n:]])
        super().setUp()


def tearDownModule():
    for b in REAP_BASES:
        stop_processes(b)


class Fake:
    """One fake host root and one build directory, under .tmp/."""

    def __init__(self, build=None, data=True):
        os.makedirs(TMP, exist_ok=True)
        self.base = reap_under(tempfile.mkdtemp(prefix="install_core.", dir=TMP))
        self.root = os.path.join(self.base, "root")
        self.build = build or os.path.join(self.base, "build")
        os.makedirs(self.root)
        if data:  # the host's data directory (--dir), there on a real unit
            os.makedirs(self.p("~/greybeard-ale/local"))

    def p(self, rel):
        """A host path under the fake root; rel starts with ~/ or is relative to /."""
        if rel.startswith("~/"):
            rel = os.path.join(HOME, rel[2:]).lstrip("/")
        return os.path.join(self.root, rel)

    def run(self, *args, env=None, systemctl=False, new=True):
        """scripts/install_core.sh on this fake host. systemctl=True leaves out --no-systemctl:
        env must then put a fake systemctl (FakeSystemd) first on PATH. new=True gives
        --new-station (a host with no station data yet); a run on a host whose core has
        made its identity passes new=False. --no-web: no gale-web port, as the core was
        started before (and 4101 may be held on the build host)."""
        cmd = ["bash", CORE_SCRIPT, "testhost", "--local", "--root", self.root, "--build-dir", self.build,
               "--no-web"]
        if not systemctl:
            assert not env or "FAKE_STATE" not in env
            cmd.append("--no-systemctl")
        if new:
            cmd.append("--new-station")
        return subprocess.run(cmd + list(args), capture_output=True, text=True, timeout=900, env=env)

    def backups(self):
        """The dated backup directories under ~/.local/lib/greybeard-ale/prev/, oldest first."""
        prev = self.p("~/.local/lib/greybeard-ale/prev")
        if not os.path.isdir(prev):
            return []
        return sorted(os.path.join(prev, d) for d in os.listdir(prev)
                      if os.path.isdir(os.path.join(prev, d)) and d[:2] == "20")

    def files(self):
        out = set()
        for d, _, fs in os.walk(self.root):
            for f in fs:
                out.add(os.path.relpath(os.path.join(d, f), self.root))
        return out


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def stop_popen(p, timeout=5.0):
    """Stop P, a Popen started with start_new_session=True, and its whole process group:
    SIGTERM, then SIGKILL after TIMEOUT seconds. Closes its stdout."""
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(p.pid, sig)
        except OSError:
            break
        end = time.monotonic() + timeout
        while time.monotonic() < end:
            try:
                os.killpg(p.pid, 0)
            except OSError:
                break
            p.poll()
            time.sleep(0.05)
        else:
            continue
        break
    try:
        p.wait(timeout)
    except subprocess.TimeoutExpired:
        p.kill()
        p.wait()
    if p.stdout:
        p.stdout.close()


FAKE_GALE_TX = """#!/usr/bin/env python3
# Stand-in for gale-tx: writes 1000 bytes to --out, sends nothing anywhere.
import sys
a = sys.argv[1:]
open(a[a.index("--out") + 1], "wb").write(b"RIFF" + bytes(996))
"""

# A fake systemctl: records every call (one line, its arguments) in FAKE_STATE/calls.
# restart appliance-core.service runs the unit file's ExecStart (under FAKE_ROOT) in the
# background, as systemd would: its own process group (recorded in FAKE_STATE/core.pgids),
# default signal dispositions and no blocked signal, whatever its caller ignored (the switch
# ignores SIGTERM, SIGHUP and SIGINT while it finishes). stop, and the stop before a restart,
# send SIGTERM to every group it started, then SIGKILL after 5 s, as systemd's stop ends
# with SIGKILL to the unit's cgroup; is-active and show MainPID follow the main process.
# Every --user unit reads as active (FAKE_SCAN_STATE sets ale-scan's answer); `--user cat`
# says "No files found" unless FAKE_USER_CORE (a unit is there) or FAKE_USER_CAT_ERROR.
# FAKE_USER_BUS: every --user call fails as with no user bus.
FAKE_SYSTEMCTL = r'''#!/usr/bin/env python3
import os, signal, subprocess, sys, time
st, root = os.environ["FAKE_STATE"], os.environ["FAKE_ROOT"]
a = sys.argv[1:]
with open(os.path.join(st, "calls"), "a") as f:
    f.write(" ".join(a) + "\n")
pidf = os.path.join(st, "core.pid")
def pid():
    try:
        p = int(open(pidf).read())
        os.kill(p, 0)
        return p
    except (OSError, ValueError):
        return 0
def groups():
    try:
        return {int(x) for x in open(os.path.join(st, "core.pgids")).read().split()}
    except (OSError, ValueError):
        return set()
def alive(g):
    try:
        os.killpg(g, 0)
        return True
    except OSError:
        return False
def stop():
    for sig, wait in ((signal.SIGTERM, 50), (signal.SIGKILL, 20)):
        live = [g for g in groups() if alive(g)]
        if not live:
            return
        for g in live:
            try:
                os.killpg(g, sig)
            except OSError:
                pass
        for _ in range(wait):
            if not any(alive(g) for g in live):
                return
            time.sleep(0.1)
def as_systemd():
    for s in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT, signal.SIGQUIT, signal.SIGPIPE):
        signal.signal(s, signal.SIG_DFL)
    signal.pthread_sigmask(signal.SIG_SETMASK, [])
if a[0] == "--user":
    if os.environ.get("FAKE_USER_BUS"):
        sys.stderr.write("Failed to connect to bus: No medium found\n")
        sys.exit(1)
    if a[1] == "is-active":
        state = os.environ.get("FAKE_SCAN_STATE", "active") if a[-1] == "ale-scan" else "active"
        print(state)
        sys.exit(0 if state == "active" else 3)
    if a[1] == "cat":
        if os.environ.get("FAKE_USER_CORE"):
            print("[Service]")
            sys.exit(0)
        if os.environ.get("FAKE_USER_CAT_ERROR"):
            sys.stderr.write("Failed to get properties: Access denied\n")
            sys.exit(1)
        sys.stderr.write(f"No files found for {a[-1]}.\n")
        sys.exit(1)
    sys.exit(0)
cmd, unit = a[0], a[-1]
if cmd == "restart" and unit == "appliance-core.service":
    stop()
    with open(os.path.join(root, "etc/systemd/system/appliance-core.service")) as f:
        exe = [l.split("=", 1)[1].strip() for l in f if l.startswith("ExecStart=")][0]
    log = open(os.path.join(st, "core.log"), "a")
    env = {k: v for k, v in os.environ.items() if k != "NOTIFY_SOCKET"}
    p = subprocess.Popen([exe], stdout=log, stderr=log, stdin=subprocess.DEVNULL, start_new_session=True, env=env,
                         preexec_fn=as_systemd)
    open(pidf, "w").write(str(p.pid))
    with open(os.path.join(st, "core.pgids"), "a") as f:
        f.write(f"{p.pid}\n")
elif cmd == "stop" and unit == "appliance-core.service":
    stop()
elif cmd == "is-active":
    ok = bool(pid()) if unit == "appliance-core.service" else True
    print("active" if ok else "failed")
    sys.exit(0 if ok else 3)
elif cmd == "show":
    print(pid() if "MainPID" in a else "")
sys.exit(0)
'''

FAKE_JOURNALCTL = r'''#!/bin/sh
# Fake journalctl: the fake core's output.
tail -n 20 "$FAKE_STATE/core.log" 2>/dev/null
'''


class Reaping(Reaped):
    """The cleanup itself: a core that ignores SIGTERM (as one started under the switch did,
    which ignores TERM, HUP and INT while it finishes) is stopped all the same, and the fake
    systemctl starts the core with default dispositions, as systemd does."""

    def standin(self, f):
        exe = f.p("~/.local/lib/greybeard-ale/appliance-core")
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        with open("/usr/bin/sleep", "rb") as a, open(exe, "wb") as b:
            b.write(a.read())
        os.chmod(exe, 0o755)
        return exe

    def test_deaf_core_is_stopped(self):
        f = Fake()
        exe = self.standin(f)
        ign = lambda: [signal.signal(x, signal.SIG_IGN) for x in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT)]
        p = subprocess.Popen([exe, "300"], preexec_fn=ign, start_new_session=True)
        self.addCleanup(p.wait)
        with open(f"/proc/{p.pid}/status") as fh:
            ign_mask = int([l for l in fh if l.startswith("SigIgn:")][0].split()[1], 16)
        self.assertTrue(ign_mask & (1 << (signal.SIGTERM - 1)), "the stand-in ignores SIGTERM")
        self.assertEqual(list(processes_under(f.base)), [p.pid])
        t = time.monotonic()
        found = stop_processes(f.base, timeout=1.0)
        self.assertEqual(list(found), [p.pid])
        self.assertLess(time.monotonic() - t, 8)
        self.assertEqual(p.wait(5), -signal.SIGKILL, "SIGTERM did nothing; SIGKILL stopped it")
        self.assertEqual(processes_under(f.base), {})

    def test_fake_systemctl_starts_the_core_as_systemd_does(self):
        f = Fake()
        exe = self.standin(f)
        launch = f.p("~/.local/lib/greybeard-ale/appliance-core-launch")
        with open(launch, "w") as fh:
            fh.write(f"#!/bin/bash\nexec {exe} 300\n")
        os.chmod(launch, 0o755)
        os.makedirs(os.path.dirname(f.p(UNIT)))
        with open(f.p(UNIT), "w") as fh:
            fh.write(f"[Service]\nExecStart={launch}\n")
        sd = FakeSystemd(f)
        self.addCleanup(sd.stop)
        # The caller ignores TERM, HUP and INT, as the switch does.
        ign = lambda: [signal.signal(x, signal.SIG_IGN) for x in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT)]
        subprocess.run(["systemctl", "restart", "appliance-core.service"], env=sd.env, preexec_fn=ign, check=True)
        pid = int(subprocess.run(["systemctl", "show", "-p", "MainPID", "appliance-core.service"], env=sd.env,
                                 capture_output=True, text=True).stdout)
        for _ in range(50):
            if os.path.realpath(f"/proc/{pid}/exe") == os.path.realpath(exe):
                break
            time.sleep(0.05)
        with open(f"/proc/{pid}/status") as fh:
            ign_mask = int([l for l in fh if l.startswith("SigIgn:")][0].split()[1], 16)
        self.assertEqual(ign_mask & ((1 << (signal.SIGTERM - 1)) | (1 << (signal.SIGHUP - 1)) | (1 << (signal.SIGINT - 1))),
                         0, "the core does not inherit its caller's ignored signals")
        subprocess.run(["systemctl", "stop", "appliance-core.service"], env=sd.env, check=True)
        self.assertEqual(processes_under(f.base), {})


class FakeSystemd:
    """A fake systemctl and journalctl first on PATH, recording every systemctl call."""

    def __init__(self, fake, **extra):
        self.state = os.path.join(fake.base, "systemd")
        bin_ = os.path.join(fake.base, "fakesystemd")
        os.makedirs(self.state)
        os.makedirs(bin_)
        for name, text in (("systemctl", FAKE_SYSTEMCTL), ("journalctl", FAKE_JOURNALCTL)):
            with open(os.path.join(bin_, name), "w") as fh:
                fh.write(text)
            os.chmod(os.path.join(bin_, name), 0o755)
        self.env = dict(os.environ, PATH=bin_ + os.pathsep + os.environ["PATH"], FAKE_STATE=self.state,
                        FAKE_ROOT=fake.root, **extra)

    def calls(self):
        try:
            with open(os.path.join(self.state, "calls")) as fh:
                return fh.read().splitlines()
        except FileNotFoundError:
            return []

    def changes(self):
        """The calls that change something (not is-active, show or cat)."""
        return [c for c in self.calls() if c.split()[0] not in ("is-active", "show", "--user")]

    def stop(self):
        """Stop every core this fake started: SIGTERM to each process group, SIGKILL after 5 s."""
        try:
            with open(os.path.join(self.state, "core.pgids")) as fh:
                groups = {int(x) for x in fh.read().split()}
        except (OSError, ValueError):
            return
        for sig in (signal.SIGTERM, signal.SIGKILL):
            live = []
            for g in groups:
                try:
                    os.killpg(g, sig)
                    live.append(g)
                except OSError:
                    pass
            end = time.monotonic() + 5
            while live and time.monotonic() < end:
                live = [g for g in live if _group_alive(g)]
                time.sleep(0.05)
            if not live:
                return


def _group_alive(g):
    try:
        os.killpg(g, 0)
        return True
    except OSError:
        return False


class ImageCoreLaunch(Reaped):
    """The image's libexec/appliance-core-launch against the installers' launcher. The launcher's runs against a
    stand-in core went with it (no test answers in place of the core); the real image runs the launcher in
    scripts/test_image_qemu.sh."""

    def test_both_launchers_refuse_the_same_keys(self):
        # The installers' launcher is written by scripts/install_core.sh.
        with open(CORE_SCRIPT) as fh:
            installer = fh.read()
        with open(IMAGE_CORE_LAUNCH) as fh:
            image = fh.read()
        want = "REFUSED='" + "|".join(k for k, _ in REFUSED_KEYS) + "'\n"
        self.assertEqual(image.count(want), 1)
        self.assertEqual(installer.count(want), 1)
        # Neither launcher's fixed list holds a route. The installers' adds one after it, and
        # only one: the station controller's link (SIS), for a core that has it
        # (tests/test_install_core.py, Controller).
        for text in (image, installer):
            fixed = text[text.index("FIXED=("):]
            fixed = fixed[:fixed.index(")\n")]
            self.assertNotIn("--link ", fixed)
            self.assertNotIn("--s5066", fixed)
            self.assertNotIn("--appa", fixed)
        self.assertIn('if [ ${#SIS[@]} -gt 0 ]; then FIXED+=("${SIS[@]}"); else FIXED+=(--tx-cmd "$TX"); fi\n', installer)


@unittest.skipUnless(os.path.isfile(os.path.join(CORE_REPO, "src", "appliance-core", "CMakeLists.txt")),
                     f"no phoenix_nest_mars checkout at {CORE_REPO}")
class Core(Reaped):
    """--core: the core is built once (a shared build directory), then each test has its
    own fake host. Tests that start the core use FakeSystemd, or run the launcher here
    as the unit would.

    This is a test stand with no station controller, so every install here is given
    --no-controller (BURST): a core that has the controller's link keeps the burst path these
    tests are about (gale-tx's WAV in the core's outbox), and a core from before the link is
    started as it always was. The controller's link, and what the installer does for it, are
    tests/test_install_core.py's BothInstallers and Controller, with stand-in cores."""

    BURST = ["--no-controller"]

    @classmethod
    def setUpClass(cls):
        os.makedirs(TMP, exist_ok=True)
        cls.build = tempfile.mkdtemp(prefix="install_core.corebuild.", dir=TMP)
        cls.core_commit = subprocess.run(["git", "-C", CORE_REPO, "rev-parse", CORE_REF + "^{commit}"],
                                         capture_output=True, text=True, check=True).stdout.strip()

    def setUp(self):
        super().setUp()
        self.f = Fake(build=self.build)
        self.port = free_port()
        self.procs = []
        self.sd = None

    def tearDown(self):
        if self.sd:
            self.sd.stop()
        for p in self.procs:
            stop_popen(p)

    def run_core(self, *args, own="K9TEST", **kw):
        a = ["--core", CORE_REPO, "--core-ref", CORE_REF, "--core-port", str(self.port), *self.BURST]
        if own:
            a += ["--own-address", own]
        return self.f.run(*a, *args, **kw)

    def install(self, *args, **kw):
        r = self.run_core(*args, **kw)
        self.assertEqual(r.returncode, 0, f"stdout:\n{r.stdout}\nstderr:\n{r.stderr}")
        return r

    def fake_systemd(self, **extra):
        self.sd = FakeSystemd(self.f, **extra)
        return self.sd

    def data(self, rel=""):
        return os.path.join(self.f.p("~/greybeard-ale/local"), rel)

    def lib(self, rel=""):
        return os.path.join(self.f.p("~/.local/lib/greybeard-ale"), rel)

    def launch(self):
        """Run the installed launcher as the unit would; return (process, first stdout line)."""
        env = {k: v for k, v in os.environ.items() if k != "NOTIFY_SOCKET"}
        p = subprocess.Popen([self.lib("appliance-core-launch")], stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True, env=env, start_new_session=True)
        self.procs.append(p)
        return p, p.stdout.readline().strip()

    def core_json(self):
        with open(self.data("core.json")) as fh:
            return fh.read()

    def wait_status(self):
        for _ in range(50):
            st = gale_msg.status(self.port)
            if st.get("ok"):
                return st
            time.sleep(0.1)
        self.fail(f"the core did not answer on 127.0.0.1:{self.port}: {st}")

    def read(self, path):
        with open(path, "rb") as fh:
            return fh.read()

    def assert_only_allowed_calls(self, calls):
        """System calls touch appliance-core only (and daemon-reload);
        --user calls are is-active on the scanner's units and cat appliance-core only."""
        self.assertTrue(calls)
        for c in calls:
            w = c.split()
            if w[0] == "--user":
                self.assertIn((w[1], w[-1]), {("is-active", "ale-scan"), ("is-active", "ale-engine-link"),
                                              ("cat", "appliance-core.service")}, c)
            elif w != ["daemon-reload"]:
                self.assertIn(w[0], ("restart", "stop", "disable", "is-active", "show"), c)
                self.assertEqual(w[-1], "appliance-core.service", c)

    # ---- the install, with --no-systemctl ----------------------------------------------
    def test_install(self):
        r = self.install()
        self.assertIn("staged copy: appliance-core --check runs", r.stdout)
        self.assertIn("--no-systemctl: daemon-reload, restart appliance-core and its checks skipped", r.stdout)
        for f in ("appliance-core", "appliance-core-launch"):
            self.assertTrue(os.access(self.lib(f), os.X_OK), f)
        self.assertTrue(os.path.isfile(self.lib("appliance.conf.default")))
        unit = self.read(self.f.p(UNIT)).decode()
        for line in ("User=%s" % os.environ.get("USER", ""), "Nice=10", "CPUQuota=25%", "Restart=on-failure",
                     "ExecStart=%s" % self.lib("appliance-core-launch"), "WantedBy=multi-user.target",
                     "Environment=HOME=%s LANG=C.UTF-8" % HOME):
            self.assertIn(line + "\n", unit)
        for key in ("After=", "Wants=", "Requires=", "BindsTo=", "PartOf="):
            self.assertNotIn("\n" + key, unit)
        self.assertEqual(os.readlink(self.f.p(WANTS)), "../appliance-core.service")
        launcher = self.read(self.lib("appliance-core-launch")).decode()
        self.assertIn(f"PORT={self.port}\n", launcher)
        self.assertIn(f"TX={self.f.p('~/.local/bin/gale-tx')}\n", launcher)
        self.assertFalse(any(".incoming." in x for x in self.f.files()))
        # install_core.sh builds, copies and runs neither gale-tx nor m110a_tx_file.
        self.assertFalse(os.path.exists(self.f.p("~/.local/bin/gale-tx")))
        self.assertFalse(os.path.exists(self.lib("m110a_tx_file")))
        self.assertNotIn("gale-tx with the new", r.stdout)

    def test_core_port_default(self):
        r = self.f.run("--core", CORE_REPO, "--core-ref", CORE_REF, "--own-address", "K9TEST", *self.BURST)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("PORT=4100\n", self.read(self.lib("appliance-core-launch")).decode())

    def test_refuses_without_a_station(self):
        r = self.run_core(own=None)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("no station", r.stderr)
        self.assertFalse(os.path.exists(self.f.p(UNIT)))
        # A station in the settings file is enough.
        with open(self.data("appliance.conf"), "w") as fh:
            fh.write("station = K9CONF\ntx-mode = 600S\n")
        self.install(own=None)

    def test_refuses_without_the_data_dir(self):
        f = Fake(build=self.build, data=False)
        r = f.run("--core", CORE_REPO, "--core-ref", CORE_REF, "--core-port", str(self.port), *self.BURST)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("no data directory", r.stderr)

    def test_refuses_a_port_in_use(self):
        s = socket.socket()
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(("127.0.0.1", self.port))
        s.listen(1)
        try:
            r = self.run_core()
        finally:
            s.close()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn(f"port {self.port}", r.stderr)
        self.assertFalse(os.path.exists(self.f.p(UNIT)))

    # ---- the launcher, run here --------------------------------------------------------
    def test_no_station(self):
        self.install()
        os.remove(self.data("own_address.txt"))
        p, line = self.launch()
        self.assertIn("no station", line)
        self.assertIn('"core": "no station"', self.core_json())
        self.assertIsNone(p.poll(), "the launcher must stay up in the no-station state")
        self.assertFalse(gale_msg.status(self.port).get("ok"))
        self.assertTrue(os.path.isfile(self.data("appliance.conf")))

    def test_refuses_programs_in_file(self):
        self.install()
        for key, value in REFUSED_KEYS:
            with open(self.data("appliance.conf"), "w") as fh:
                fh.write(f"station = K9TEST\ntx-mode = 600S\n{key} = {value}\n")
            p, line = self.launch()
            self.assertIn(f"bad settings: {key} is set", line)
            self.assertIn('"core": "bad settings"', self.core_json())
            self.assertIsNone(p.poll())
            p.terminate()
            p.wait(5)

    def test_runs_without_link_socket_and_fixed_places_win(self):
        """No scanner socket; an outbox named in the file is ignored, and a send leaves the
        burst only in DIR/core/outbox. The install starts the core once (the fake systemd) and
        stops it: install_core.sh's launcher starts the core only on the station's identity,
        which a new station's first start under the install makes. The launcher's RADIO=(...)
        line, where a station's setup adds core options (tools/fresh_station.py), is given a
        service table, and EMCON is released as a test stand does (tools/emcon_start.py)."""
        sd = self.fake_systemd()
        self.install(systemctl=True, env=sd.env)
        self.wait_status()
        subprocess.run(["systemctl", "stop", "appliance-core.service"], env=sd.env, check=True)
        services = os.path.join(self.f.base, "services")
        os.mkdir(services)
        with open(os.path.join(services, "mars.json"), "w") as fh:
            json.dump(SERVICE, fh)
        os.chmod(os.path.join(services, "mars.json"), 0o644)  # the core refuses a table others can write
        os.chmod(services, 0o755)
        text = self.read(self.lib("appliance-core-launch")).decode()
        radio = [l for l in text.splitlines() if l.startswith("RADIO=(") and l.endswith(")")]
        self.assertEqual(len(radio), 1, "one RADIO=(...) line in the launcher")
        with open(self.lib("appliance-core-launch"), "w") as fh:
            fh.write(text.replace(radio[0] + "\n", radio[0][:-1] + f" --services-dir {services} --services-unlocked)\n", 1))
        elsewhere = os.path.join(self.f.base, "elsewhere")
        conf = self.read(self.lib("appliance.conf.default")).decode()
        with open(self.data("appliance.conf"), "w") as fh:
            fh.write(conf + f"outbox = {elsewhere}\napi-port = 1\n")
        tx = self.f.p("~/.local/bin/gale-tx")
        os.makedirs(os.path.dirname(tx), exist_ok=True)
        with open(tx, "w") as fh:
            fh.write(FAKE_GALE_TX)
        os.chmod(tx, 0o755)
        self.assertFalse(os.path.exists(self.f.p("run/user/%d/ale-scan.sock" % os.getuid())))

        p, line = self.launch()
        self.assertTrue(line.startswith("appliance-core starting: "), line)
        self.assertIn(f"--outbox {self.data('core/outbox')} ", line)
        self.assertIn("--station K9TEST", line)
        self.assertEqual(self.wait_status().get("station"), "K9TEST")
        self.assertIn('"core": "running"', self.core_json())
        emcon_start.release(lambda req: gale_msg.request(self.port, req), lambda line: None, "test core")
        r = gale_msg.send(self.port, "STA-B", "R", "INSTALL TEST", service="mars")
        self.assertTrue(r.get("ok"), r)
        out = self.data("core/outbox")
        for _ in range(50):
            if any(n.endswith(".wav") for n in os.listdir(out)):
                break
            time.sleep(0.1)
        self.assertTrue(any(n.endswith(".wav") for n in os.listdir(out)), os.listdir(out))
        self.assertFalse(os.path.exists(elsewhere))
        self.assertIsNone(p.poll(), "the core must keep running with no link socket")

    # ---- with a fake systemctl ------------------------------------------------------------
    def test_systemctl_calls_and_order(self):
        sd = self.fake_systemd()
        r = self.install(systemctl=True, env=sd.env)
        self.assertIn(f"appliance-core: active, answering on 127.0.0.1:{self.port}", r.stdout)
        self.assert_only_allowed_calls(sd.calls())
        self.assertEqual(sd.changes(), ["daemon-reload", "restart appliance-core.service"])
        self.assertIn("--user cat appliance-core.service", sd.calls())
        self.assertEqual(self.wait_status().get("station"), "K9TEST")
        # Again (a reinstall): the port is held by this installer's own core, which is allowed.
        # The first start made the station's identity, so this is no new station.
        r = self.install(systemctl=True, env=sd.env, new=False)
        self.assert_only_allowed_calls(sd.calls())
        self.assertEqual(self.wait_status().get("station"), "K9TEST")

    def test_core_failure_rolls_back(self):
        """A core that never answers (a settings file it refuses): the run stops, the core
        says why, and the install is rolled back: the failed core is stopped and its unit
        removed, not left restarting; its files stay."""
        with open(self.data("appliance.conf"), "w") as fh:
            fh.write("station = K9TEST\ntx-mode = 600S\ntx-arg = --x\n")
        sd = self.fake_systemd(GALE_CORE_WAIT_S="2")
        r = self.run_core(systemctl=True, env=sd.env)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("nothing listened on 127.0.0.1:", r.stderr)
        self.assertIn('"core": "bad settings"', self.core_json())
        self.assert_only_allowed_calls(sd.calls())
        # The failed core is stopped and its unit removed, not left restarting; its files stay.
        self.assertEqual(sd.changes(), ["daemon-reload", "restart appliance-core.service",
                                        "stop appliance-core.service", "daemon-reload"])
        self.assertIn("rolled back: there was no core before this run, and none is installed now", r.stderr)
        self.assertEqual(subprocess.run(["systemctl", "is-active", "appliance-core.service"], env=sd.env,
                                        capture_output=True, text=True).stdout.strip(), "failed")
        self.assertTrue(os.path.exists(self.lib("appliance-core")))
        self.assertFalse(os.path.exists(self.f.p(UNIT)))

    def test_user_unit_refused(self):
        sd = self.fake_systemd(FAKE_USER_CORE="1")
        r = self.run_core(systemctl=True, env=sd.env)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("user unit appliance-core", r.stderr)
        self.assertEqual(sd.changes(), [])
        self.assertFalse(os.path.exists(self.f.p(UNIT)))

    def test_user_unit_check_error_refused(self):
        sd = self.fake_systemd(FAKE_USER_CAT_ERROR="1")
        r = self.run_core(systemctl=True, env=sd.env)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("cannot check for a user unit appliance-core", r.stderr)
        self.assertIn("Access denied", r.stderr)
        self.assertEqual(sd.changes(), [])
        self.assertFalse(os.path.exists(self.f.p(UNIT)))

    def test_remove_core(self):
        sd = self.fake_systemd()
        self.install(systemctl=True, env=sd.env)
        self.wait_status()
        unit = self.read(self.f.p(UNIT))
        n = len(sd.calls())
        r = self.f.run("--remove", systemctl=True, env=sd.env, new=False)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        new = sd.calls()[n:]
        self.assert_only_allowed_calls(new)
        self.assertEqual([c for c in new if c.split()[0] not in ("is-active", "show", "--user")],
                         ["stop appliance-core.service", "disable -q appliance-core.service",
                          "daemon-reload"])
        self.assertFalse(os.path.exists(self.f.p(UNIT)))
        self.assertFalse(os.path.lexists(self.f.p(WANTS)))
        bk = self.f.backups()[-1]
        self.assertEqual(self.read(os.path.join(bk, "appliance-core.service")), unit)
        self.assertTrue(os.path.exists(self.lib("appliance-core")))
        self.assertTrue(os.path.exists(self.data("core")))
        self.assertFalse(gale_msg.status(self.port).get("ok"))

    def test_remove_without_systemctl(self):
        self.install()
        unit = self.read(self.f.p(UNIT))
        r = self.f.run("--remove", new=False)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertFalse(os.path.exists(self.f.p(UNIT)))
        self.assertFalse(os.path.lexists(self.f.p(WANTS)))
        self.assertEqual(self.read(os.path.join(self.f.backups()[-1], "appliance-core.service")), unit)
        self.assertTrue(os.path.exists(self.lib("appliance-core")))
        r = self.f.run("--remove", new=False)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("no appliance-core unit", r.stdout)

    def test_reinstall_keeps_settings_and_backs_up(self):
        self.install()
        with open(self.data("appliance.conf"), "w") as fh:
            fh.write("station = MINE\n")
        self.install()
        self.assertEqual(self.read(self.data("appliance.conf")), b"station = MINE\n")
        bk = self.f.backups()[-1]
        for f in ("appliance-core", "appliance-core-launch", "appliance.conf.default", "appliance-core.service"):
            self.assertTrue(os.path.exists(os.path.join(bk, f)), f)


if __name__ == "__main__":
    unittest.main(verbosity=2)
