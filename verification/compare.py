"""Compare two single two-way loopback walks. Emit only step labels and elapsed times."""
import csv
import json
from pathlib import Path
import sys


def walk(name):
    report = json.loads((Path(__file__).resolve().parents[1]/'test-results'/name/'playwright.json').read_text())
    steps = report['steps']
    if not report['ok'] or not steps or not all(step['ok'] for step in steps):
        raise SystemExit(f'Failed walk in {name}')
    return steps


previous, current = walk('reference'), walk('roundtrip')
if [s['name'] for s in previous] != [s['name'] for s in current]:
    raise SystemExit('Different browser steps')
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow(['step', 'phase6_ms', 'web_ms', 'delta_ms'])
for old, new in zip(previous, current):
    writer.writerow([new['name'], old['ms'], new['ms'], new['ms'] - old['ms']])
