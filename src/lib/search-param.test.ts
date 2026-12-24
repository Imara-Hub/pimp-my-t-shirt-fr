import { describe, expect, it } from 'vitest';
import { allowedParam } from './search-param';

describe('filters from the address', () => {
  it('only known values are used', async () => {
    const allowed = ['CONFIRMED', 'PACKED'] as const;
    expect(await allowedParam(Promise.resolve({ status: 'PACKED' }), 'status', allowed)).toBe(
      'PACKED',
    );
    expect(
      await allowedParam(Promise.resolve({ status: 'DROP' }), 'status', allowed),
    ).toBeUndefined();
    expect(
      await allowedParam(Promise.resolve({ status: ['PACKED'] }), 'status', allowed),
    ).toBeUndefined();
    expect(await allowedParam(Promise.resolve({}), 'status', allowed)).toBeUndefined();
  });
});
