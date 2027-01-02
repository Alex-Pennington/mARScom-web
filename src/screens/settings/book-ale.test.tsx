import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t as sheetText } from '../../sheet';
import { aleAddress } from '../../core/ale';
import { forgetRemembered } from '../msg/MsgList';
import { aleCallSpec, pickRows } from './Book';
import type { Entry } from './acts';

const PEER: Entry = { name: 'PEER STATION', kind: 'station', call: 'STAB1', ri: '', ale: '', members: '', note: '', service: 'amateur' };
const collectiveWhy = (name: string) => sheetText('ale.collective', { name, note: groupNote() });
const groupNote = () => sheetText('ale.no-group-calls');
const addressWhy = (name: string, call: string) => sheetText('ale.no-ale-address', {
  name, call, rule: sheetText('ale.rule-individual'),
});

afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('the ALE address an entry is called at', () => {

  it('its ALE address, else its call when that is an individual address; refuse invalid collectives', () => {
    expect(aleAddress(PEER)).toEqual({ to: 'STAB1' });
    expect(aleAddress({ ...PEER, ale: 'STAB9' })).toEqual({ to: 'STAB9' });
    expect(aleAddress({ ...PEER, kind: 'collective' })).toEqual({ why: collectiveWhy(PEER.name) });
    for (const ale of ['@A?', '@@@', 'NET@', 'STA?']) {
      expect(aleAddress({ ...PEER, ale })).toEqual({ why: sheetText('ale.group-address', { ale, note: groupNote() }) });
    }
    expect(aleAddress({ ...PEER, call: 'STA-B' })).toEqual({ why: addressWhy(PEER.name, 'STA-B') });
  });

  it('accepts collective destinations without offering or accepting individual options', () => {
    expect(aleAddress({ ...PEER, kind: 'collective', members: 'B;A' })).toEqual({ to: 'B,A' });
    for (const to of ['B,A', '@?@', '@A@', '@@?', '@@A', '@AB']) {
      const entry = { ...PEER, ale: to };
      expect(aleCallSpec(entry, String, () => {})).toMatchObject({ ale: { to } });
      expect(pickRows(null, entry.service, { to, lqaSelect: true, lqaPoll: true })).toEqual(pickRows(null, entry.service));
      for (const option of [{ followOn: 'voice' as const }, { lqaPoll: true }, { lqaSelect: true }])
        expect(aleCallSpec(entry, String, () => {}, '', option)).toBe(sheetText('ale.options'));
    }
  });
});