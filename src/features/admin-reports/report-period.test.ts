import { describe, expect, it } from 'vitest';
import { addDays, shopToday } from '@/lib/shop-dates';
import { defaultPeriod, periodInput, periodProblem } from './report-period';
import { hasActivity } from './ReportsPage';

describe('report periods (shop days, Africa/Dar_es_Salaam)', () => {
  it('today is the shop day: 21:30 UTC is already the next day in Dar es Salaam', () => {
    expect(shopToday(new Date('2026-12-23T20:59:00Z'))).toBe('2026-12-23');
    expect(shopToday(new Date('2026-12-23T21:30:00Z'))).toBe('2026-12-24');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('the last 30 days by default; the API gets the day after the last (exclusive)', () => {
    const p = defaultPeriod(new Date('2026-12-23T09:00:00Z'));
    expect(p).toEqual({ from: '2026-11-24', last: '2026-12-23' });
    expect(periodInput(p)).toEqual({ from: '2026-11-24', to: '2026-12-24' });
  });

  it('a period the API would refuse is caught first', () => {
    expect(periodProblem({ from: '', last: '2026-12-23' })).toBe('MISSING');
    expect(periodProblem({ from: '2026-12-23', last: '2026-12-22' })).toBe('ORDER');
    expect(periodProblem({ from: '2026-01-01', last: '2026-12-31' })).toBeNull();
    // 366 days with both ends counted is the API's limit; one more is refused.
    expect(periodProblem({ from: '2025-01-01', last: '2026-01-01' })).toBeNull();
    expect(periodProblem({ from: '2025-01-01', last: '2026-01-02' })).toBe('TOO_LONG');
    expect(periodProblem({ from: '2026-12-23', last: '2026-12-23' })).toBeNull();
  });
});

describe('quiet days', () => {
  const row = {
    key: '2026-12-01',
    label: null,
    orders: 0,
    units: 0,
    itemsRevenue: 0,
    discounts: 0,
    deliveryFees: 0,
    designFees: 0,
    sales: 0,
    received: 0,
    refunded: 0,
    netReceived: 0,
    refundDue: 0,
    unpaid: 0,
    unpaidPayOnDelivery: 0,
  };
  it('a day with nothing is quiet; an order or a refund makes it count', () => {
    expect(hasActivity(row)).toBe(false);
    expect(hasActivity({ ...row, orders: 1 })).toBe(true);
    expect(hasActivity({ ...row, refunded: 5000 })).toBe(true);
  });
});
