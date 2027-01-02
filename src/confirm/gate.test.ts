import { t } from '../sheet';
import { describe, expect, it } from 'vitest';
import type { Api } from '../core/api';
import { askRequeue } from '../screens/msg/acts';
import { aleCallSpec } from '../screens/settings/Book';
import { summaryLines, type ConfirmSpec } from './controller';
import { burstRoute, controllerKeys, CONTROLLER_ROUTE, controllerSendsOnly, keyingLine, loopbackPractice, noRadioLines, noRadioOf, notKeyedText, sendRoute, trainingRefused, wavQueued } from './gate';

describe('burstRoute: the pinned gale-tx WAV route or loopback, never in training', () => {
  it('takes the gale-tx burst route and loopback', () => {
    expect(burstRoute({ ok: true, modem: 'greybeard-ale 110A 600S via gale-tx' })).toEqual({ ok: true, modem: 'greybeard-ale 110A 600S via gale-tx' });
    expect(burstRoute({ ok: true, modem: 'loopback' }).ok).toBe(true);
    expect(burstRoute({ ok: true, modem: 'loopback AAM491,AAM492' }).ok).toBe(true);
  });
  it('refuses any other route, and none named', () => {
    expect(burstRoute({ ok: true, modem: 'STANAG 5066 node' }).ok).toBe(false);
    expect(burstRoute({ ok: true, modem: 'greybeard-ale 110A 600S via gale-tx extra' }).ok).toBe(false);
    expect(burstRoute({ ok: true }).ok).toBe(false);
  });
  it('refuses in training, whatever the route', () => {
    expect(burstRoute({ ok: true, training: true, modem: 'loopback' })).toEqual({ ok: false, why: trainingRefused() });
  });
  it('refuses when status cannot be read', () => {
    expect(burstRoute({ ok: false, error: 'core down' }).ok).toBe(false);
    expect(burstRoute(null).ok).toBe(false);
  });
});

describe('keyingLine: a confirm never says the radio is keyed on a route that does not key', () => {
  it('the pinned gale-tx route queues WAV and says the radio is not keyed', () => {
    expect(keyingLine('greybeard-ale 110A 600S via gale-tx')).toBe(wavQueued());
  });
  it('loopback says practice, nothing on the air', () => {
    expect(keyingLine('loopback')).toBe(loopbackPractice());
    expect(keyingLine('loopback AAM491,AAM492')).toBe(loopbackPractice());
  });
  it('"This will key the radio" is unreachable: every route burstRoute offers gets another line', () => {
    const routes = ['greybeard-ale 110A 600S via gale-tx', 'greybeard-ale 110A 2400S via gale-tx', 'loopback', 'loopback AAM491,AAM492',
      'STANAG 5066 node', 'appendix-a modem', '', 'greybeard-ale 110A 600S via gale-tx extra'];
    for (const modem of routes) {
      const g = burstRoute({ ok: true, modem });
      if (g.ok) expect(keyingLine(g.modem), modem).not.toMatch(/key the radio/);
      else expect(keyingLine(modem), modem).toBe(t('gate.will-key', { route: modem }));
    }
    expect(routes.some((m) => burstRoute({ ok: true, modem: m }).ok && /key the radio/.test(keyingLine(m)))).toBe(false);
  });
});

describe('only the exact loopback route counts (M18)', () => {
  it('lookalikes are refused', () => {
    for (const modem of ['loopbacks', 'xloopback', ' loopback', 'LOOPBACK', 'Loopback', 'loopback\tAAM491', 'loopback-pair']) {
      expect(burstRoute({ ok: true, modem }).ok, JSON.stringify(modem)).toBe(false);
    }
  });
  it('"loopback" and "loopback " with its pair are taken', () => {
    expect(burstRoute({ ok: true, modem: 'loopback' }).ok).toBe(true);
    expect(burstRoute({ ok: true, modem: 'loopback AAM491,AAM492' }).ok).toBe(true);
  });
});

describe("sendRoute: the station controller's SIS route, exactly, for a send through the y dialog (roadmap #18, D11)", () => {
  it("takes the core's controller route name, and everything burstRoute takes", () => {
    expect(sendRoute({ ok: true, modem: CONTROLLER_ROUTE })).toEqual({ ok: true, modem: CONTROLLER_ROUTE });
    expect(sendRoute({ ok: true, modem: 'greybeard-ale 110A 600S via gale-tx' }).ok).toBe(true);
    expect(sendRoute({ ok: true, modem: 'loopback' }).ok).toBe(true);
  });
  it('the name is the one the core gives (appliance-core greybeard_modem.cpp describe())', () => {
    expect(CONTROLLER_ROUTE).toBe('greybeard-ale station controller over STANAG 5066 SIS (frames to the outbox)');
  });
  it('a near miss is refused: never a substring, a prefix or another case', () => {
    for (const modem of [
      CONTROLLER_ROUTE + ' ', ' ' + CONTROLLER_ROUTE, CONTROLLER_ROUTE + 'x', CONTROLLER_ROUTE.slice(0, -1), CONTROLLER_ROUTE.toUpperCase(),
      'greybeard-ale station controller over STANAG 5066 SIS', 'station controller over STANAG 5066 SIS (frames to the outbox)',
      'greybeard-ale station controller over STANAG 5066 SIS (frames to the outbox) via gale-tx', 'STANAG 5066 node',
      CONTROLLER_ROUTE.replace(' SIS ', '  SIS '),
    ]) {
      expect(sendRoute({ ok: true, modem }).ok, JSON.stringify(modem)).toBe(false);
    }
  });
  it('never in training, and not when status cannot be read', () => {
    expect(sendRoute({ ok: true, training: true, modem: CONTROLLER_ROUTE })).toEqual({ ok: false, why: trainingRefused() });
    expect(sendRoute({ ok: false, error: 'core down' }).ok).toBe(false);
    expect(sendRoute(null).ok).toBe(false);
  });
  it('burstRoute, the gate of every other traffic act, still refuses it, and says why', () => {
    expect(burstRoute({ ok: true, modem: CONTROLLER_ROUTE })).toEqual({ ok: false, why: controllerSendsOnly() });
  });
  it("its keying line says the radio is keyed, and only after the y", () => {
    expect(keyingLine(CONTROLLER_ROUTE)).toBe(controllerKeys());
    expect(controllerKeys()).toBe(t('gate.controller-keys'));
  });
});

describe('a station with no transmitter (status.keying.no_radio, web#67)', () => {
  it('reads the core word, and takes an absent field for no', () => {
    expect(noRadioOf({ keying: { no_radio: true } })).toBe(true);
    for (const st of [{ keying: { no_radio: false } }, { keying: {} }, {}, null]) expect(noRadioOf(st)).toBe(false);
  });
  it('changes the controller keying line alone, and only there', () => {
    const lines = [controllerKeys(), wavQueued()];
    expect(noRadioLines(lines, false)).toEqual(lines);
    expect(noRadioLines(lines, true)).toEqual([t('gate.controller-no-radio'), wavQueued()]);
    expect(t('gate.controller-no-radio')).toContain('no transmitter');
    expect(controllerKeys()).toContain('if this station has a transmitter');
  });
  it('says that there is no transmitter after a y that keyed nothing, with the core reason', () => {
    expect(notKeyedText('fake reason', true)).toContain('no transmitter');
    expect(notKeyedText('fake reason', true)).toContain('fake reason');
    expect(notKeyedText('fake reason', false)).toBe(t('confirm.not-keyed', { error: 'fake reason' }));
  });
});

describe('the other lines of a question on a station with no transmitter (web#67)', () => {
  const linesOf = (spec: ConfirmSpec, noRadio: boolean) => (typeof spec.lines === 'function' ? spec.lines(CONTROLLER_ROUTE, noRadio) : spec.lines);
  it('a requeue does not say that the y sends it', () => {
    for (const [state, tag] of [['failed', 'ask-requeue.line'], ['held', 'ask-requeue.line-held']]) {
      let asked: ConfirmSpec | undefined;
      askRequeue((s) => { asked = s; }, {} as Api, { id: 'M1', to: 'STAB1', service: 'amateur', core_state: state }, () => {});
      expect(linesOf(asked!, false)).toContain(t(tag, { id: 'M1', to: 'STAB1' }));
      expect(linesOf(asked!, true)).toContain(t(`${tag}-no-radio`, { id: 'M1', to: 'STAB1' }));
      expect(linesOf(asked!, true)).not.toContain(t(tag, { id: 'M1', to: 'STAB1' }));
    }
  });
  it('an ALE call does not say that it keys the radio', () => {
    const entry = { name: 'PEER STATION', kind: 'station' as const, call: 'STAB1', ri: '', ale: '', members: '', note: '', service: 'amateur' };
    for (const e of [entry, { ...entry, ale: 'B,A' }]) {
      const spec = aleCallSpec(e, String, () => {}) as ConfirmSpec;
      expect(linesOf(spec, false)[0]).toContain('keys the radio');
      expect(linesOf(spec, true)[0]).toContain('no transmitter');
      expect(linesOf(spec, true)[0]).not.toContain('keys the radio');
    }
  });
});

describe("the summary of a prepare on a station with no transmitter (web#67)", () => {
  const p = { ok: true, expires_s: 30, confirm: { msg_id: 'M1', service: 'afmars', channel: 'QAF2', id: true } };
  const keys = t('confirm.keys-line', { msg: 'M1', service: 'AFMARS', channel: 'QAF2' });
  const stationId = t('confirm.station-id', { id: t('confirm.id-goes'), more: '', exp: ` ${t('confirm.answer-within', { s: 30 })}` });
  it('says what is keyed and the station ID, on a station with a transmitter or not known to have none', () => {
    expect(summaryLines(p, CONTROLLER_ROUTE)).toEqual([keys, stationId]);
    expect(summaryLines(p, CONTROLLER_ROUTE, false)).toEqual([keys, stationId]);
  });
  it('gives only the time to answer with no transmitter', () => {
    expect(summaryLines(p, CONTROLLER_ROUTE, true)).toEqual([t('confirm.answer-within', { s: 30 })]);
  });
  it('with no time to answer from the core: nothing with no transmitter, no such words with one', () => {
    const untimed = { ok: true, confirm: p.confirm };
    expect(summaryLines(untimed, CONTROLLER_ROUTE, true)).toEqual([]);
    expect(summaryLines(untimed, CONTROLLER_ROUTE)).toEqual([keys, t('confirm.station-id', { id: t('confirm.id-goes'), more: '', exp: '' })]);
  });
});
