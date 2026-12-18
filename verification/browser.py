"""Run browser integration against temporary loopback-only application instances."""
import argparse
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time

web = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('core', type=Path)
parser.add_argument('tables', type=Path)
parser.add_argument('mode', choices=['roundtrip', 'pair', 'fresh'])
parser.add_argument('--grep')
parser.add_argument('--reference', type=Path, help='Phase 6 dist directory for a matched comparison')
args = parser.parse_args()
env = {k: v for k, v in os.environ.items() if not k.startswith('GALE_') or k == 'GALE_CHROME'}
for port in (4101, 4102, 4110, 4111):
    with socket.socket() as probe:
        if probe.connect_ex(('127.0.0.1', port)) == 0:
            raise SystemExit(f'Port {port} already in use')
mode = args.mode
out = web/'test-results'/('reference' if args.reference else mode)
out.mkdir(parents=True, exist_ok=True)
play = [web/'node_modules/.bin/playwright', 'test', '--output', out/'playwright',
        '--config', 'playwright.real.config.ts', '--reporter', 'list,json']
env.update(PLAYWRIGHT_JSON_OUTPUT_FILE=str(out/'report.json'), GALE_REAL_MODE=mode)
with tempfile.TemporaryDirectory(prefix='web-') as tmp:
    root = Path(tmp)
    command = [args.core.resolve(), '--db-dir', root/'db', '--api-port', '4110', '--web-port', '4101',
               '--web-root', args.reference.resolve() if args.reference else web/'dist', '--services-dir', args.tables.resolve(), '--services-unlocked',
               '--services', 'mars', '--rx-service', 'mars']
    if mode == 'fresh':
        env['GALE_DUMMY_TX'] = '1'
        fake = root/'gale-tx'
        fake.write_text('#!/bin/sh\nexit 0\n')
        fake.chmod(0o700)
        (root/'captures').mkdir()
        command.extend(['--tx-mode', '600S', '--tx-cmd', fake, '--captures', root/'captures'])
        play.append('setup.spec.ts')
    else:
        command.extend(['--loopback-pair', 'AAM491,AAM492', '--loopback-bps', '0'])
        if mode == 'roundtrip':
            play[play.index('playwright.real.config.ts')] = 'playwright.roundtrip.config.ts'
            env.update(GALE_A='AAM491', GALE_B='AAM492', GALE_A_API='4110', GALE_B_API='4111',
                       GALE_A_URL='http://127.0.0.1:4101', GALE_B_URL='http://127.0.0.1:4102',
                       GALE_RT_SERVICE='mars', GALE_RT_OUT=str(out))
    proc = subprocess.Popen(command, cwd=root, env=dict(PATH=env['PATH'], HOME=tmp))
    try:
        for _ in range(150):
            if proc.poll() is not None:
                raise SystemExit('Core stopped before listening')
            with socket.socket() as probe:
                if probe.connect_ex(('127.0.0.1', 4101)) == 0:
                    break
            time.sleep(.1)
        else:
            raise SystemExit('Core failed to start')
        if mode == 'pair':
            # These archived expectations use the classic English sheet.
            with socket.create_connection(('127.0.0.1', 4110), timeout=5) as sock:
                request = dict(cmd='settings_set', key='screen-profile', value='classic:en')
                sock.sendall(json.dumps(request).encode() + b'\n')
                with sock.makefile('rb') as stream:
                    reply = json.loads(stream.readline())
                    if not reply.get('ok'):
                        raise SystemExit(reply)
        if args.grep:
            play.extend(['--grep', args.grep])
        raise SystemExit(subprocess.run(play, cwd=web, env=env).returncode)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
