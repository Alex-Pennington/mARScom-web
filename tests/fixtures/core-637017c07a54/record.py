#!/usr/bin/env python3
"""Record the replay fixtures from a real appliance-core.

usage: record.py CORE_BINARY SERVICES_SRC_DIR SCRATCH_DIR
  CORE_BINARY       the appliance-core program to record from (used read-only)
  SERVICES_SRC_DIR  the core's tests/fixtures/services (the amateur test tables)
  SCRATCH_DIR       where the throwaway stores go (under the worktree, never /tmp)

Writes <name>.jsonl next to this script's folder: one raw request line, then the
raw reply line, for every line of requests/<name>.jsonl. No reply is written by hand.
"""
import os, shutil, socket, subprocess, sys, time

core, svc_src, scratch = (os.path.abspath(a) for a in sys.argv[1:4])
here = os.path.dirname(os.path.abspath(__file__))
LOOP = ['--loopback-pair', 'NCS-A,STA-B']
RUNS = {
    'net': dict(port=45420, args=LOOP + ['--services-unlocked', '--controller-socket', 'none'], services='copy'),
    'chat-plain': dict(port=45480, args=LOOP + ['--services-unlocked', '--controller-socket', 'none'], services='copy'),
    'chat-plain-handoff': dict(port=45482, services='copy', args=['--station', 'NCS-A', '--link', 'controller',
        '--services-unlocked', '--controller-socket', '{s}/absent.sock', '--controller-sis-dir', '{s}/no-sis',
        '--captures', '{s}/captures']),
    'handoff': dict(port=45422, services='copy', args=['--station', 'NCS-A', '--link', 'controller',
        '--services-unlocked', '--controller-socket', '{s}/absent.sock', '--controller-sis-dir', '{s}/no-sis',
        '--captures', '{s}/captures']),
    'duty-log': dict(port=45472, args=LOOP + ['--controller-socket', 'none'], services='empty'),
    'report-monthly': dict(port=45476, args=LOOP + ['--controller-socket', 'none'], services='empty'),
}
def connect(port):
    for _ in range(100):
        try:
            return socket.create_connection(('127.0.0.1', port))
        except OSError:
            time.sleep(0.1)
    return None


def release_emcon(stream):
    """The operator's release of EMCON, which every start of the core is in (docs/api.md, "emcon").
    Two steps: the question, then the y to it. Not recorded: the fixtures start after it."""
    import json
    stream.write(b'{"cmd":"emcon","on":"N"}\n'); stream.flush()
    ask = json.loads(stream.readline())
    assert ask.get('ok'), ask
    if ask.get('emcon') is False:
        return
    stream.write(json.dumps({'cmd': 'emcon', 'on': 'N', 'prepare_id': ask['prepare_id'], 'confirm': 'Y'}).encode() + b'\n')
    stream.flush()
    done = json.loads(stream.readline())
    assert done.get('ok') and done.get('emcon') is False, done


for name, run in RUNS.items():
    s = os.path.join(scratch, name)
    shutil.rmtree(s, ignore_errors=True)
    for d in ('db', 'local', 'services', 'captures'):
        os.makedirs(os.path.join(s, d))
    if run['services'] != 'empty':
        for f in os.listdir(svc_src):
            if f == 'amateur.json':  # the amateur test table only
                shutil.copy(os.path.join(svc_src, f), os.path.join(s, 'services', f))
                os.chmod(os.path.join(s, 'services', f), 0o644)  # the core refuses a table others can write
    if run['services'] != 'empty':
        # The identity file is unset: the core then uses the placeholder station name as the address.
        p = os.path.join(s, 'services', 'amateur.json')
        t = open(p).read().replace('"identity_file": "amateur/own_address.txt"', '"identity_file": null')
        assert '"identity_file": null' in t
        # The recorded station works the service: the table does not hold it to listening when no call is set.
        t = t.replace('"listen_only_without_call": true', '"listen_only_without_call": false')
        open(p, 'w').write(t)
    args = [core] + [a.replace('{s}', s) for a in run['args']] + [
        '--db-dir', s + '/db', '--gale-dir', s + '/local', '--services-dir', s + '/services',
        '--api-port', str(run['port'])]
    log = open(os.path.join(s, 'core.log'), 'wb')
    proc = subprocess.Popen(args, stdout=log, stderr=log)
    try:
        sock = connect(run['port'])
        if sock is None:
            sys.exit('core %s did not listen; see %s/core.log' % (name, s))
        f = sock.makefile('rwb')
        peer = None  # the second station of a loopback pair, on the next port
        release_emcon(f)
        if '--loopback-pair' in run['args']:
            peer = connect(run['port'] + 1).makefile('rwb')
            release_emcon(peer)
        out = []
        for line in open(os.path.join(here, 'requests', name + '.jsonl'), 'rb').read().splitlines():
            if line.startswith((b'#setup ', b'#setup-peer ')):  # a preparing call: sent, answered, never recorded
                to = peer if line.startswith(b'#setup-peer ') else f
                to.write(line.split(b' ', 1)[1] + b'\n'); to.flush()
                assert b'"ok":true' in to.readline(), line
                continue
            # Most calls go to NCS-A; a send addressed to NCS-A goes to the peer.
            to = f
            if b'"cmd":"send_chat"' in line and b'"call":"NCS-A"' in line and '--loopback-pair' in run['args']:
                to = peer
            to.write(line + b'\n'); to.flush()
            reply = to.readline().rstrip(b'\n')
            out += [line, reply]
            if b'"cmd":"send_chat"' in line or b'"cmd":"net_callup"' in line:
                time.sleep(3)  # the simulated airtime: the next read sees the message after it is sent
        open(os.path.join(here, name + '.jsonl'), 'wb').write(b'\n'.join(out) + b'\n')
        print(name, len(out) // 2, 'pairs')
    finally:
        proc.terminate(); proc.wait()
