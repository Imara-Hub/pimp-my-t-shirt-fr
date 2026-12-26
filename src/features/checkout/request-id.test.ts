import { describe, expect, it } from 'vitest';
import { CheckoutAttempt } from './request-id';

describe('CheckoutAttempt', () => {
  it('keeps one id for retries and starts a new one after a refusal', () => {
    let n = 0;
    const attempt = new CheckoutAttempt(() => `id-${++n}`);
    expect(attempt.current()).toBe('id-1');
    expect(attempt.current()).toBe('id-1');
    attempt.refused();
    expect(attempt.current()).toBe('id-2');
  });

  it('keeps the id when the order may have been made; a refusal starts a new attempt', () => {
    let n = 0;
    const attempt = new CheckoutAttempt(() => `id-${++n}`);
    attempt.current();
    for (const code of ['CHECKOUT_IN_PROGRESS', 'INTERNAL_ERROR', 'NETWORK_ERROR', 'UNKNOWN']) {
      attempt.failed(code);
      expect(attempt.current()).toBe('id-1');
    }
    attempt.failed('OUT_OF_STOCK');
    expect(attempt.current()).toBe('id-2');
  });
});
