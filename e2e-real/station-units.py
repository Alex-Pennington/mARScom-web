#!/usr/bin/env python3
"""Starts the real core together with the real station programs, for the screens that need a unit, a
recording or a heard station (e2e-real/units-*.spec.ts), and runs the tests against them.

  python3 -I e2e-real/station-units.py --station TREE --core FILE --stand-bin DIR --scan-bin DIR
      --rx-bin DIR --web DIST --out DIR [--earlier-core FILE SERVICES] [-- COMMAND ...]

It is the station repository's own two-station stand (tests/rt_stand.py), used as it is. On station A it
adds the programs that the stand leaves out, each one the real program:

  ale-scan, ale-engine   the scanner and its decoder, with modem_verdict.py after each recording
  ldg_tuner.py serve     the tuner service
  gale_key.py --approver the keying service's approver: it writes the dummy-load confirmation

Only the hardware and the air are simulated, by the simulators that the repositories already have:

  the receiver   ale-scan --replay-live, with I/Q that tests/make_iq.py makes. The signals in it come from
                 real transmitters' programs: ale-link (the ALE calls) and m110a_tx_file (the data bursts)
  the tuner      ldg_tuner.py serve --simulate (tools/ldg_tuner_sim.py)
  the radios     the stand's own

No reply, recording, log line or heard station is written here. This file writes settings and the made
signals only. Nothing opens a device or leaves this computer. Use it in an environment with no radio.

Station B has a store root that is not there, as a station whose data disk is not mounted. With
--earlier-core, a core of an earlier release fills station B's practice store before the station starts.

With a COMMAND it runs it with the addresses in its environment, and stops everything after it. Without
one it waits for SIGTERM or Ctrl+C. Run it as an ordinary user on a computer where systemd runs: the
station controller asks it which program is the core, and the core asks it for the round-trip service.
"""
import argparse
import json
import os
import shlex
import signal
import socket
import subprocess
import sys
import time
import wave

RATE = 256000        # the made receiver's sample rate: one narrow window for each test channel
BW_KHZ = 200
OFFSET_HZ = 50000    # a window's centre is this far from its channel
DWELL_S = 2.2        # seven windows take more than 15 s: only then the scanner offers its trim
SCAN_CALL_MS = 18000  # a call to a scanning station is longer than one scan of it
ROUND_S = 90         # the signals come again after this time, so that a call is always fresh
ROUNDS = 40
LEAD_S = 4
ENGINE_PORT, TUNER = 7393, "tuner.sock"
# What the far stations send. Made-up calls and made-up text, as in the stand.
TEXT = b"STATION UNIT TEST. THIS TEXT CAME THROUGH A MADE SIGNAL.\r\n" * 2


def say(text):
    print(f"[station-units] {text}", flush=True)


def run(argv, **kw):
    r = subprocess.run([str(a) for a in argv], capture_output=True, text=True, timeout=300, **kw)
    if r.returncode:
        raise SystemExit(f"{argv[0]}: exit {r.returncode}: {(r.stderr or r.stdout)[-600:]}")
    return r.stdout


def ale_call(ale_link, folder, caller, order, port):
    """One ALE call as ale-link sends it: the first frame that it makes for `order`, as an 8 kHz WAV."""
    os.makedirs(folder)
    p = subprocess.Popen([ale_link, "--self", caller, "--rate", "8000", "--control", f"127.0.0.1:{port}",
                          "--tx-dir", folder, "--busy-db", "0", "--twt-ms", "0"],
                         stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        end = time.monotonic() + 20
        while True:
            try:
                c = socket.create_connection(("127.0.0.1", port), timeout=1)
                break
            except OSError:
                if time.monotonic() > end:
                    raise
                time.sleep(0.1)
        c.settimeout(0.05)
        c.sendall((order + "\n").encode())
        got = b""
        while time.monotonic() < end:
            p.stdin.write(bytes(1600))  # 0.1 s of a quiet channel
            p.stdin.flush()
            try:
                got += c.recv(4096)
            except socket.timeout:
                pass
            for ln in got.decode(errors="replace").split("\n")[:-1]:
                t = ln.split()
                if t[:1] == ["TX"]:
                    return os.path.join(folder, next(x for x in t if x.endswith(".wav")))
            time.sleep(0.05)
        raise SystemExit(f"ale-link made no frame for {order}: {got!r}")
    finally:
        p.kill()
        p.wait()


def burst(tx_file, folder, name, mode, payload):
    """One 110A burst of payload, as an 8 kHz WAV."""
    import numpy as np
    from scipy.signal import resample_poly
    base = os.path.join(folder, name)
    with open(base + ".bin", "wb") as f:
        f.write(payload)
    run([tx_file, mode, base + ".bin", base + ".pcm"])
    x = resample_poly(np.fromfile(base + ".pcm", dtype="<i2").astype(float), 1, 6)
    with wave.open(base + ".wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        w.writeframes((x / np.max(np.abs(x)) * 20000).astype("<i2").tobytes())
    return base + ".wav"


def seconds(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def narrow(path):
    """The stand's copy of a test scan plan, for the made receiver's rate: one window for each channel, and
    a fixed time on each window. Receive only."""
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()
    dials = [ln.split()[1] for ln in lines if ln.startswith("chan ")]
    keep = [f"rate {RATE}" if ln.startswith("rate ") else f"bw_khz {BW_KHZ}" if ln.startswith("bw_khz ") else
            f"dwell {DWELL_S}" if ln.startswith("dwell ") else ln
            for ln in lines if not ln.startswith(("window ", "scan_rate "))]
    # The last channel is not an automatic one: a trim that keeps the automatic channels then has one to leave out.
    keep = [ln.removesuffix(" auto") if ln.startswith(f"chan {dials[-1]} ") else ln for ln in keep]
    keep += [f"window {int(d) - OFFSET_HZ} {d}" for d in dials]
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(keep) + "\n")


def earlier_practice(core, tables, x):
    """Station x's practice store, filled by the core of an earlier release: it starts on the station's own
    folders, with the test service tables of its own release, practice goes on and off, and it stops."""
    argv = [tables if a == x.p("etc/services") else a for a in x.core_argv[1:]]
    with open(x.p("earlier-core.log"), "w", encoding="utf-8") as log:
        p = subprocess.Popen([core, *argv], cwd=x.p("st", "local"), env=dict(os.environ, **x.env),
                             stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        try:
            x.wait(lambda: x.api(cmd="training_status").get("ok"), "the earlier core")
            for on in ("Y", "N"):
                r = x.api(cmd="training", on=on)
                if not r.get("ok"):
                    raise SystemExit(f"the earlier core: training {on}: {r.get('error')}")
        finally:
            p.terminate()
            p.wait(timeout=30)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for name in ("station", "core", "stand-bin", "scan-bin", "rx-bin", "web", "out"):
        ap.add_argument("--" + name, required=True, type=os.path.abspath)
    ap.add_argument("--earlier-core", nargs=2, type=os.path.abspath, metavar=("FILE", "SERVICES"))
    ap.add_argument("command", nargs="*")
    o = ap.parse_args()
    sys.path[:0] = [os.path.join(o.station, "tests"), os.path.join(o.station, "tools")]
    import rt_stand
    import scan_set
    import services

    os.makedirs(o.out)
    signals = os.path.join(o.out, "signals")
    os.makedirs(signals)

    class UnitStation(rt_stand.Station):
        """The stand's station. A has the scanner and the tuner too; B, the radio head, stays as it is."""

        def build(self):
            super().build()
            p = self.p
            self.terminal = p("terminal")
            for sv in self.s["services"]:
                table = json.load(open(p("etc/services", f"{sv}.json"), encoding="utf-8"))
                narrow(p("st", table["receive"]["scan_plan"]))
                for sub in ("words", "captures"):
                    os.makedirs(os.path.join(self.terminal, sv, sub), exist_ok=True)
            self.extra = ["--terminal-dir", self.terminal, "--roundtrip-dir", p("roundtrip")]
            if not self.head:
                self.tuner = os.path.join(self.run_dir, TUNER)
                self.extra += ["--tuner-socket", self.tuner]
                self.rx_conf["tuner-socket"] = self.tuner
            else:
                self.rx_conf["draws-dry-run"] = "yes"  # B keys nothing, and its STEPS screen says so
                self.extra += ["--store-root", p("no-disk")]
            self.write_rx_conf()
            with open(p("gk/gale-key.conf"), "a", encoding="utf-8") as f:  # the stand's tables, not this computer's
                f.write(f"radio-table = {p('etc/radios.json')}\nchannels-dir = {p('etc/channels')}\n"
                        f"keyer-unit = {self.units.name(self.kind('key'))}\n")
            self.core_argv += self.extra

    rt_stand.Station = UnitStation
    stand = rt_stand.Stand(o.core, o.stand_bin, o.web, root=os.path.join(o.out, "stand"), out=say)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))
    code = 1
    try:
        a, b = stand.st
        # The tuner service is there before the controller and the core ask for it.
        build = a.build

        def with_tuner():
            build()
            conf = a.p("ldg-tuner.conf")
            with open(conf, "w", encoding="utf-8") as f:
                f.write(f"socket = {a.tuner}\nlog = {a.p('ldg-tuner.jsonl')}\nmemories = {a.p('memories.json')}\n"
                        "tx-unlocked = yes\n")  # taken by serve --simulate only: there is no tuner to tune
            stand.units.start("a-tuner", [sys.executable, "-I", os.path.join(o.station, "tools", "ldg_tuner.py"),
                                          "--conf", conf, "serve", "--simulate"], a.d, a.env)
            a.wait(lambda: os.path.exists(a.tuner), "the tuner service")
        a.build = with_tuner
        if o.earlier_core:
            plain = b.build

            def with_earlier_practice():
                plain()
                earlier_practice(*o.earlier_core, b)
            b.build = with_earlier_practice
        stand.up()

        # On a station it runs as root. Here this user stands for root, by the program's own test setting.
        stand.units.start("a-approver", [*[x for x in a.key_argv if x != "--serve"], "--approver"], a.d,
                          dict(a.env, GALE_KEY_TEST_ROOT_UID=str(os.getuid())))

        own, peer = a.call, b.call
        say("making the signals")
        ale = os.path.join(o.stand_bin, "ale-link")
        calls = {
            # to this station, with a short message in the call, then a data burst after it
            "own": ale_call(ale, os.path.join(signals, "own"), peer, f"LINK {own} SCAN {SCAN_CALL_MS} AMD UNIT TEST", 4821),
            # between two other stations
            "other": ale_call(ale, os.path.join(signals, "other"), "QQ7CCC7", f"LINK QQ8DDD8 SCAN {SCAN_CALL_MS}", 4822)}
        data = burst(os.path.join(o.stand_bin, "m110a_tx_file"), signals, "data", "600S", TEXT)

        # The scan set, by the builder that the controller and the scanner's own start use.
        tables = services.load_all(a.p("etc/services"), owner_uid=os.getuid())
        plan = scan_set.build(tables, a.p("st"))["plan"]
        windows = [ln.split()[1:] for ln in open(plan, encoding="utf-8") if ln.startswith("window ")]
        rows = {r["label"]: r["dial_hz"] for r in
                json.load(open(rt_stand.SERVICE_FILES[rt_stand.SERVICE][1], encoding="utf-8"))["channels"]}
        labels = rt_stand.channel_labels(rt_stand.SERVICE)
        t_data = LEAD_S + seconds(calls["own"]) + 1.0
        sent = {rows[labels[0]]: [(calls["own"], LEAD_S), (data, t_data)],
                rows[labels[2]]: [(calls["other"], t_data + seconds(data) + 6)]}
        replay = []
        make_iq = os.path.join(o.station, "tests", "make_iq.py")
        for center, *dials in windows:
            out = os.path.join(signals, f"window-{len(replay)}.cs16")
            mine = [(w, int(d), t) for d in dials for w, t in sent.get(int(d), [])]
            with open(out, "wb") as f:
                if mine:
                    span = int(max(t + seconds(w) for w, _, t in mine)) + 4
                    assert span < ROUND_S, "the signals do not fit in one round"
                    part = out + ".part"
                    run([sys.executable, "-I", make_iq, part, "--rate", RATE, "--center-khz", int(center) / 1e3,
                         "--secs", span, "--noise-dbfs", "-60",
                         *[f"{w}:{d / 1e3:.3f}:-30:{t:.3f}" for w, d, t in mine]])
                    piece = open(part, "rb").read()
                    os.unlink(part)
                    for n in range(ROUNDS):
                        f.seek(n * ROUND_S * RATE * 4)
                        f.write(piece)
                f.truncate(ROUNDS * ROUND_S * RATE * 4)  # the rest is a quiet receiver, and takes no disk
            replay += ["--replay", f"{center}={out}"]

        rx_env = dict(a.env, GALE_RX_EVENTS="1", GALE_STORE=a.p("no-store"), GALE_RX_EVENTS_FALLBACK=a.p("priv/modem-rx"),
                      GALE_TERMINAL="rt-a", GALE_M110A_RX=os.path.join(o.rx_bin, "m110a_rx"),
                      GALE_M110D_RX=os.path.join(o.rx_bin, "m110d_rx"), HOME=a.d)
        svcs = list(a.s["services"])
        base = scan_set.base_service(tables)
        folder = {sv: os.path.join(a.terminal, sv) for sv in svcs}
        engine = [os.path.join(o.scan_bin, "ale-engine"), "--listen", f"127.0.0.1:{ENGINE_PORT}", "--tag", "station",
                  "--threads", "2", "--status", a.p("st/local/engine_status.json"), "--captures", os.path.join(folder[base], "captures"),
                  "--on-capture", f"{sys.executable} -I {os.path.join(o.station, 'tools', 'modem_verdict.py')}"]
        words = [sys.executable, "-I", os.path.join(o.station, "tools", "daylog.py"), os.path.join(folder[base], "words", "words"),
                 "--base-service", base]
        for sv in svcs:
            if sv == base:
                continue
            engine += ["--service-plan", sv, a.p("st", tables[sv]["receive"]["scan_plan"]),
                       "--service-captures", sv, os.path.join(folder[sv], "captures")]
            words += ["--service", sv, os.path.join(folder[sv], "words", "words")]
        stand.units.start("a-engine", engine, a.p("st"), rx_env)
        scanner = [os.path.join(o.scan_bin, "ale-scan"), "--plan", plan, "--plan-dir", os.path.dirname(plan),
                   "--services", ",".join(svcs), "--default-service", base, "--engine", f"127.0.0.1:{ENGINE_PORT}",
                   "--control", os.path.join(a.run_dir, "ale-scan.sock"), "--no-wwv", "--wwv-dir", a.p("wwv"),
                   "--max-hold-secs", "600", "--threads", "2", "--replay-live", *replay]
        stand.units.start("a-scan", ["bash", "-c", f"exec {shlex.join(scanner)} --t0 $(date +%s.%N) -v "
                                     f"> >(exec {shlex.join(words)})"], a.p("st"), rx_env)
        a.wait(lambda: a.api(cmd="scanner_status").get("scanner"), "the scanner's status at the core")
        say(f"station up. Scanner windows: {len(windows)}. Units: {stand.units.prefix}*")
        env = dict(os.environ, GALE_REAL_MODE="units", GALE_REAL_URL=f"http://127.0.0.1:{a.s['web']}",
                   GALE_API=str(a.s["api"]), GALE_PEER_API=str(b.s["api"]), GALE_STATION=own, GALE_PEER=peer,
                   GALE_PEER_URL=f"http://127.0.0.1:{b.s['web']}", GALE_SERVICE=rt_stand.SERVICE,
                   GALE_UNITS=stand.units.prefix, GALE_UNITS_ROOT=stand.root)
        with open(os.path.join(o.out, "env.json"), "w", encoding="utf-8") as f:
            json.dump({k: v for k, v in env.items() if k.startswith("GALE_")}, f, indent=1)
        if o.command:
            code = subprocess.run(o.command, env=env).returncode
        else:
            say("ready")
            signal.pause()
    except KeyboardInterrupt:
        code = 0
    except rt_stand.StandError as e:
        say(f"FAILED: {e}")
    finally:
        stand.close()
    return code


if __name__ == "__main__":
    sys.exit(main())
