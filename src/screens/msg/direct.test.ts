import { describe, expect, it } from 'vitest';
import { DIRECT } from '../../core/calls';
import { restoreMarks } from './direct';


describe('DIRECT in calls.ts', () => {
  it('names exactly the rulings list, each with its reason, owned by direct.ts only', () => {
    // W3 adds the TUNER relays, owned by screens/tuner/direct.ts (core/calls.guard.test.ts checks them).
    const msg = Object.entries(DIRECT).filter(([, v]) => v.files.includes('screens/msg/direct.ts' as never));
    // 80f5721: report_export (MSG-REPORTS e) joins export; the scanner's hold and release are RADIO's.
    expect(msg.map(([k]) => k).sort()).toEqual(['correct', 'export', 'hold', 'mark', 'qsl', 'report_export', 'tag']);
    expect(Object.keys(DIRECT).filter((k) => !msg.some(([m]) => m === k)).sort()).toEqual(['audio_set', 'bbs_set', 'route_move', 'scanner_hold', 'scanner_release', 'tuner_antenna', 'tuner_bypass', 'tuner_recall']);
    for (const [k, v] of msg) {
      expect(v.why, k).toMatch(/^queues, keys and deletes nothing; reversible/);
      expect(v.files, k).toEqual(['screens/msg/direct.ts']);
    }
  });
});
describe('each direct act acts at once and sends nothing', () => {


  it('restoreMarks: new, then each flag the message had', () => {
    expect(restoreMarks({ id: 'x', state: 'NEW', read: false })).toEqual(['new']);
    expect(restoreMarks({ id: 'x', state: 'READ', read: true })).toEqual(['new', 'reviewed']);
    expect(restoreMarks({ id: 'x', state: 'PROC', read: true, processed: true })).toEqual(['new', 'reviewed', 'processed']);
    expect(restoreMarks({ id: 'x', state: 'QSL', read: false })).toEqual(['new']);
    expect(restoreMarks({ id: 'x', state: 'DISC' })).toEqual(['new', 'discarded']);
  });
});