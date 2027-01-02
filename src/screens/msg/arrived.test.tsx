import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '../../sheet';
import { forgetRemembered } from './MsgList';
import { ackMark, deliveryMark, receiptMark, whenText } from './rows';

const at = Date.UTC(2026, 10, 25, 4, 11) / 1000;

afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('the three marks, each from its own core field', () => {
  it('the frame ACK mark: acked is yes, unacked is no, any other state is a dash', () => {
    expect(ackMark({ core_state: 'acked' })).toBe(t('arrived-yes'));
    expect(ackMark({ core_state: 'unacked' })).toBe(t('arrived-no'));
    for (const s of ['queued', 'sent', 'written', 'failed', 'delivered']) expect(ackMark({ core_state: s })).toBe('-');
  });
  it('the delivery mark: delivered, ARQ delivered, then delivery_state; a dash for none', () => {
    expect(deliveryMark({ delivered: true })).toBe(t('delivery-delivered'));
    expect(deliveryMark({ core_state: 'delivered' })).toBe(t('delivery-delivered'));
    expect(deliveryMark({ delivery_state: 'forward_queued' })).toBe(t('delivery-forward_queued'));
    expect(deliveryMark({ delivery_state: 'next_hop_receipted' })).toBe(t('delivery-next_hop_receipted'));
    expect(deliveryMark({ delivery_state: 'unconfirmed' })).toBe(t('delivery-unconfirmed'));
    expect(deliveryMark({})).toBe('-');
  });
  it('the receipt mark: who and when from the core receipt, else a dash; a frame ACK alone is not one', () => {
    expect(receiptMark({ id: 'X', core_state: 'acked', receipted: false, receipt: null })).toBe('-');
    expect(receiptMark({ id: 'X', core_state: 'unacked', receipted: true, receipt: { by: 'AAM492', at, receipt_id: 'AAM492-9' } }))
      .toBe(t('receipt-by', { by: 'AAM492', when: whenText(at) }));
  });

});