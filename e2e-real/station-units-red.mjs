// Sees each units-*.spec.ts walk RED once, with its function switched off in a throw-away copy of the page.
//   node e2e-real/station-units-red.mjs COPY SERVED [PART/PARTS]
// COPY: a throw-away copy of this checkout, with node_modules. SERVED: the folder that the running station serves
// (station-units.py --web SERVED). Run it with the GALE_ variables of that station (its env.json). The tests, the
// core and the station programs are not changed. Each line: a file, what is replaced, by what, and the walk.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const S = 'src/screens/';
const OFF = [
  ['units-tuner', 'TUNER shows the unit', S + 'tuner/direct.ts', 'api.tuner_antenna({ port })', 'api.tuner_status()'],
  ['units-tuner', 'TUNER opens the choice', S + 'tuner/Tuner.tsx', ': setChoosing(true)', ': undefined'],
  ['units-tuner', 'TUNER says so when', S + 'tuner/Tuner.tsx', "setLastError(c.ok ? '' : c.why)", "setLastError('')"],
  ['units-tuner', 'TUNER at the radio head', S + 'tuner/Tuner.tsx', '{!fit.fitted && <p', '{false && <p'],
  ['units-radio', 'RADIO shows the scanner', S + 'radio/Radio.tsx', 'useCallback(() => api.scanner_status()', 'useCallback(() => api.status()'],
  ['units-radio', 'RADIO holds the window', S + 'radio/direct.ts', 'api.scanner_hold(', 'api.scanner_status('],
  ['units-radio', 'RADIO records a named', S + 'radio/acts.ts', 'api.scanner_record(', 'api.scanner_status('],
  ['units-radio', 'RADIO offers a trim', S + 'radio/trim.ts', 'api.scanner_trim(', 'api.scanner_status('],
  ['units-radio', 'RADIO moves the picked', S + 'radio/audio.ts', 'api.audio_set(', 'api.audio_status('],
  ['units-radio', 'RADIO names the station', S + 'radio/Radio.tsx', '{inc && (', '{false && ('],
  ['units-radio', 'RADIO shows the decoder', S + 'radio/engineering.ts', "= 'engineering_readouts'", "= 'switched_off'"],
  ['units-radio', 'RADIO keeps the last', S + 'radio/Radio.tsx', '{fit.fitted && shown?.scanner_stale === true &&', '{false &&'],
  ['units-radio', 'RADIO does not show the last state', S + 'radio/RadioRows.tsx', '{v.why && (', '{false && ('],
  ['units-radio', 'RADIO says that the sound cards', S + 'radio/Radio.tsx', '{audio.reply && !audio.reply.ok && !notServed(audio.reply) && (', '{false && ('],
  ['units-radio', 'RADIO at the radio head', S + 'radio/Radio.tsx', '{store && <p', '{false && <p'],
  ['units-heard', 'HEARD lists', S + 'radio/Heard.tsx', "remember('calls.station', s.address);", ''],
  ['units-heard', 'CALLS opens the details', S + 'radio/Calls.tsx', 'setDetail(!detail)', 'undefined'],
  ['units-heard', 'CALLS says INCOMING', S + 'radio/Calls.tsx', '{inc && (', '{false && ('],
  ['units-captures', 'CAPTURES lists', S + 'radio/Captures.tsx', '{folders.length > 0 && (', '{false && ('],
  ['units-captures', 'CAPTURES plays', S + 'radio/Captures.tsx', 'api.capture_audio({ id: c.audio, from_s: from, max_s: CHUNK_S })', 'api.captures_list(1)'],
  ['units-captures', 'CAPTURES says why', S + 'radio/Captures.tsx', '{note && <p', '{false && <p'],
  ['units-rxlog', 'RX-LOG lists', S + 'rxlog/RxLog.tsx', 'setStream(nextChoice(streams, stream))', 'undefined'],
  ['units-rxlog', 'RX-LOG opens a burst', S + 'rxlog/RxLog.tsx', 'let from = roundS(begin)', 'let from = roundS(0)'],
  ['units-rxlog', 'RX-LOG at the radio head', S + 'rxlog/RxLog.tsx', '{!avail.ok && <p', '{false && <p'],
  ['units-steps', 'STEPS shows each step', S + 'steps/Steps.tsx', "act('steps', 'service', pickService)", "act('steps', 'service', () => undefined)"],
  ['units-steps', 'STEPS confirms the dummy load', S + 'steps/Steps.tsx', 'ask(stepSpec(r.step, service, after));', ''],
  ['units-steps', 'STEPS says why', S + 'steps/Steps.tsx', '{!view.ok && <p', '{false && <p'],
  ['units-steps', 'STEPS at the radio head', S + 'steps/Steps.tsx', '{view.ok && view.note && <p', '{false && <p'],
  ['units-training', 'TRAINING shows the station', S + 'training/acts.ts', 'api.training({ on })', 'api.training_status()'],
  ['units-training', 'TRAINING says so when', S + 'training/Training.tsx', 'st.samples_old === true', 'false'],
  ['units-main', 'MAIN opens the details', S + 'Main.tsx', 'setPopupId(r.id)', 'undefined'],
  ['units-main', 'MAIN shows the call', S + 'main/panels.ts', "if (rs.word === 'Incoming') {", 'if (rs.word === null) {'],
  ['units-main', 'MAIN offers the trim', S + 'Main.tsx', '{trim && <p data-testid="main-trim"', '{false && <p data-testid="main-trim"'],
  ['units-main', 'HEALTH at the radio head', S + 'radio/Health.tsx', '{!scan.fitted && <tr', '{false && <tr'],
];

const [copy, served, part = '1/1'] = process.argv.slice(2);
if (!copy || !served) throw new Error('usage: station-units-red.mjs COPY SERVED [PART/PARTS]');
const [n, of] = part.split('/').map(Number);
const build = (to) => {
  execFileSync('npx', ['vite', 'build', '--logLevel', 'error'], { cwd: copy, stdio: ['ignore', 'ignore', 'inherit'] });
  rmSync(join(to, 'assets'), { recursive: true, force: true });
  cpSync(join(copy, 'dist'), to, { recursive: true });
};
let bad = 0;
for (const [file, walk, path, from, to] of OFF.filter((_, i) => i % of === n - 1)) {
  const source = join(copy, path);
  const kept = readFileSync(source, 'utf8');
  if (kept.split(from).length !== 2) throw new Error(`${path}: '${from}' is there ${kept.split(from).length - 1} times, not once`);
  writeFileSync(source, kept.replace(from, () => to));
  try {
    build(served);
  } finally {
    writeFileSync(source, kept);
  }
  const r = spawnSync('npx', ['playwright', 'test', '-c', 'playwright.real.config.ts', '--timeout', '45000',
    '--output', join(copy, 'red-results'), file, '-g', walk], { encoding: 'utf8' });
  const out = r.stdout.replace(/\x1b\[[0-9;]*m/g, '');
  const red = /^\s+1 failed$/m.test(out);
  const why = (/^\s+(Error|Test timeout).*$/m.exec(out)?.[0] ?? '').trim();
  const what = /^\s+(?:Locator:\s+|.*getByTestId).*$/m.exec(out)?.[0].trim() ?? '';
  if (!red) bad++;
  console.log(`${red ? 'RED ' : 'NOT RED'} ${file} | ${walk} | ${from} -> ${to || '(nothing)'} | ${why} ${what}`.slice(0, 330));
}
build(served);
console.log(`${bad ? `${bad} walk(s) not red` : 'every walk was red'}; the page is served whole again`);
process.exit(bad ? 1 : 0);
