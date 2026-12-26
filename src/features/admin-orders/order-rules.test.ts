import { describe, expect, it } from 'vitest';
import { fakeFormTexts as t } from '@/test/form-texts';
import { orderFilter } from './OrderList';
import { collectSchema, refundSchema } from './order-forms';
import {
  canCancel,
  canCollect,
  ORDER_NEXT,
  restockLeft,
  staffMoves,
  stillOwed,
} from './order-rules';
import { shopDayEnd, shopDayStart } from '@/lib/shop-dates';

describe('order rules (the same as the API)', () => {
  it('offers only the next steps of the state machine that staff set, for the delivery method', () => {
    expect(staffMoves('CONFIRMED', 'DELIVERY')).toEqual(['PACKED']);
    expect(staffMoves('PACKED', 'DELIVERY')).toEqual(['SHIPPED']);
    expect(staffMoves('PACKED', 'PICKUP')).toEqual(['READY_FOR_PICKUP']);
    expect(staffMoves('SHIPPED', 'DELIVERY')).toEqual(['DELIVERED', 'DELIVERY_FAILED']);
    expect(staffMoves('DELIVERY_FAILED', 'DELIVERY')).toEqual(['SHIPPED', 'RETURNED']);
    expect(staffMoves('READY_FOR_PICKUP', 'PICKUP')).toEqual(['PICKED_UP']);
    // CONFIRMED and EXPIRED come from the buyer and the system, never from a button.
    expect(staffMoves('PENDING', 'DELIVERY')).toEqual([]);
    expect(staffMoves('EXPIRED', 'PICKUP')).toEqual([]);
    for (const end of ['DELIVERED', 'PICKED_UP', 'CANCELLED', 'RETURNED'] as const) {
      expect(staffMoves(end, 'DELIVERY')).toEqual([]);
      expect(ORDER_NEXT[end]).toEqual([]);
    }
  });

  it('cancel only before the order leaves the shop', () => {
    expect(
      ['PENDING', 'CONFIRMED', 'PACKED', 'READY_FOR_PICKUP'].every((s) => canCancel(s as never)),
    ).toBe(true);
    expect(
      ['SHIPPED', 'DELIVERED', 'EXPIRED', 'DELIVERY_FAILED'].some((s) => canCancel(s as never)),
    ).toBe(false);
  });

  it('money is taken at handover, only while something is due', () => {
    expect(canCollect({ status: 'SHIPPED', paymentStatus: 'UNPAID', amountDue: 1000 })).toBe(true);
    expect(canCollect({ status: 'PACKED', paymentStatus: 'PARTIALLY_PAID', amountDue: 500 })).toBe(
      true,
    );
    expect(canCollect({ status: 'PENDING', paymentStatus: 'UNPAID', amountDue: 1000 })).toBe(false);
    expect(canCollect({ status: 'SHIPPED', paymentStatus: 'PAID', amountDue: 0 })).toBe(false);
    expect(canCollect({ status: 'CONFIRMED', paymentStatus: 'REFUND_DUE', amountDue: 1000 })).toBe(
      false,
    );
  });

  it('a return can be put back on the shelf per variant, never twice', () => {
    const order = {
      status: 'RETURNED' as const,
      lines: [
        { variantId: 'a', quantity: 2 },
        { variantId: 'b', quantity: 1 },
        { variantId: 'a', quantity: 1 },
      ],
      restocked: [
        { variantId: 'a', quantity: 2 },
        { variantId: 'b', quantity: 1 },
      ],
    };
    expect([...restockLeft(order)]).toEqual([['a', 1]]);
    expect(restockLeft({ ...order, status: 'DELIVERED' }).size).toBe(0);
  });
});

describe('order forms', () => {
  it('handover money: at most what is due; mobile money needs its transaction id', () => {
    const s = collectSchema(t, 25000);
    expect(s.parse({ amount: '25,000', method: 'CASH', reference: '' })).toEqual({
      amount: 25000,
      method: 'CASH',
      reference: null,
    });
    expect(
      s.safeParse({ amount: '25001', method: 'CASH', reference: '' }).error?.issues[0]?.message,
    ).toBe('maxNumber 25000');
    expect(
      s.safeParse({ amount: '100', method: 'MOBILE_MONEY', reference: '' }).error?.issues[0],
    ).toMatchObject({
      path: ['reference'],
    });
  });

  it('a refund of an order has an amount; a refund of one payment does not', () => {
    const order = refundSchema(t, true);
    expect(
      order.parse({ amount: '5000', method: 'CASH', reference: 'R-123', note: '' }),
    ).toMatchObject({
      amount: 5000,
      note: null,
    });
    expect(
      order.safeParse({ amount: '0', method: 'CASH', reference: 'R-123', note: '' }).success,
    ).toBe(false);
    const payment = refundSchema(t, false);
    expect(
      payment.parse({ amount: '', method: 'BANK_TRANSFER', reference: 'BNK-1', note: '' }).amount,
    ).toBeNull();
    expect(
      payment.safeParse({ amount: '', method: 'CASH', reference: 'R', note: '' }).success,
    ).toBe(false);
  });
});

describe('order list filter', () => {
  it('dates are whole shop days (Africa/Dar_es_Salaam, UTC+3) sent as UTC', () => {
    expect(shopDayStart('2026-12-23')).toBe('2026-12-22T21:00:00.000Z');
    expect(shopDayEnd('2026-12-23')).toBe('2026-12-23T21:00:00.000Z');
    expect(
      orderFilter(
        {
          status: 'PACKED',
          paymentStatus: '',
          paymentMethod: 'PAY_ON_DELIVERY',
          deliveryMethod: '',
          channel: '',
          from: '2026-12-01',
          to: '',
        },
        'W-000012',
      ),
    ).toEqual({
      status: ['PACKED'],
      paymentMethod: 'PAY_ON_DELIVERY',
      from: '2026-11-30T21:00:00.000Z',
      search: 'W-000012',
    });
  });
});

describe('still owed', () => {
  it('an amount due is owed only while the order is still open', () => {
    expect(stillOwed({ status: 'CONFIRMED', amountDue: 20000 })).toBe(true);
    expect(stillOwed({ status: 'CONFIRMED', amountDue: 0 })).toBe(false);
    expect(stillOwed({ status: 'CANCELLED', amountDue: 20000 })).toBe(false);
    expect(stillOwed({ status: 'EXPIRED', amountDue: 20000 })).toBe(false);
    expect(stillOwed({ status: 'RETURNED', amountDue: 20000 })).toBe(false);
  });
});
