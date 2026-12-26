import { describe, expect, it } from 'vitest';
import { fakeFormTexts as t } from '@/test/form-texts';
import { quoteSchema } from './custom-forms';
import {
  canCancel,
  canQuote,
  canReject,
  customNextStep,
  nextPrintStep,
  waitingForDeposit,
} from './custom-rules';

describe('custom order rules (a copy of the API state machine)', () => {
  it('quote until paid; reject only before approval and payment; cancel until the end', () => {
    expect(canQuote({ status: 'SUBMITTED', paymentStatus: 'UNPAID' })).toBe(true);
    expect(canQuote({ status: 'APPROVED', paymentStatus: 'UNPAID' })).toBe(true);
    expect(canQuote({ status: 'APPROVED', paymentStatus: 'PAID_TO_ORDER' })).toBe(false);
    expect(canQuote({ status: 'IN_PRINTING', paymentStatus: 'PAID_TO_ORDER' })).toBe(false);
    expect(canReject({ status: 'QUOTED', paymentStatus: 'UNPAID' })).toBe(true);
    expect(canReject({ status: 'APPROVED', paymentStatus: 'UNPAID' })).toBe(false);
    expect(canCancel({ status: 'PRINTED', paymentStatus: 'PAID_TO_ORDER' })).toBe(true);
    expect(canCancel({ status: 'CANCELLED', paymentStatus: 'UNPAID' })).toBe(false);
  });

  it('printing is offered once approved; the deposit is waited for (the API refuses before)', () => {
    expect(nextPrintStep({ status: 'QUOTED', paymentStatus: 'UNPAID' })).toBeNull();
    expect(nextPrintStep({ status: 'APPROVED', paymentStatus: 'UNPAID' })).toBe('IN_PRINTING');
    expect(waitingForDeposit({ status: 'APPROVED', paymentStatus: 'UNPAID' })).toBe(true);
    expect(waitingForDeposit({ status: 'APPROVED', paymentStatus: 'PAID_TO_ORDER' })).toBe(false);
    expect(nextPrintStep({ status: 'IN_PRINTING', paymentStatus: 'PAID_TO_ORDER' })).toBe(
      'PRINTED',
    );
    expect(nextPrintStep({ status: 'PRINTED', paymentStatus: 'PAID_TO_ORDER' })).toBeNull();
  });
});

describe('quote form', () => {
  const file = new File(['x'], 'preview.png', { type: 'image/png' });
  it('whole TZS, a preview is required, days 1-60 (empty = the API default)', () => {
    const s = quoteSchema(t);
    expect(
      s.parse({
        shirtUnitPrice: '12,000',
        printUnitPrice: '8000',
        designFee: '0',
        note: '',
        expiresInDays: '',
        preview: file,
      }),
    ).toMatchObject({
      shirtUnitPrice: 12000,
      printUnitPrice: 8000,
      designFee: 0,
      note: null,
      expiresInDays: null,
    });
    const base = {
      shirtUnitPrice: '1',
      printUnitPrice: '1',
      designFee: '1',
      note: '',
      expiresInDays: '',
    };
    expect(s.safeParse({ ...base, preview: null }).error?.issues[0]).toMatchObject({
      path: ['preview'],
      message: 'required',
    });
    expect(s.safeParse({ ...base, preview: file, expiresInDays: '61' }).success).toBe(false);
  });
});

describe('next step hint', () => {
  it('follows the status, and the deposit once approved', () => {
    expect(customNextStep({ status: 'SUBMITTED', paymentStatus: 'UNPAID' })).toBe('quote');
    expect(customNextStep({ status: 'APPROVED', paymentStatus: 'UNPAID' })).toBe('deposit');
    expect(customNextStep({ status: 'APPROVED', paymentStatus: 'PAID_TO_ORDER' })).toBe('print');
    expect(customNextStep({ status: 'PRINTED', paymentStatus: 'PAID_TO_ORDER' })).toBe('pack');
    expect(customNextStep({ status: 'CANCELLED', paymentStatus: 'UNPAID' })).toBeNull();
  });
});
