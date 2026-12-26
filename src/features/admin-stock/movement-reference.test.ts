import { describe, expect, it } from 'vitest';
import { referencedOrder } from './MovementsTable';

describe('stock movement reference', () => {
  it('finds the order in the API reference, and nothing in other references', () => {
    expect(referencedOrder('order:6b2d9048d31f983156bc1a08')).toBe('6b2d9048d31f983156bc1a08');
    expect(referencedOrder('INV-2026-14')).toBeNull();
    expect(referencedOrder('order:../../admin')).toBeNull();
    expect(referencedOrder(null)).toBeNull();
  });
});
