import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { describe, expect, it } from 'vitest';
import { ApiError, errorCodeOf, NetworkError } from './errors';

describe('errorCodeOf', () => {
  it('reads API, network and Apollo errors', () => {
    expect(errorCodeOf(new ApiError('INVALID_CREDENTIALS'))).toBe('INVALID_CREDENTIALS');
    expect(errorCodeOf(new NetworkError())).toBe('NETWORK_ERROR');
    const apollo = new CombinedGraphQLErrors({
      errors: [{ message: 'x', extensions: { code: 'FORBIDDEN' } }],
    });
    expect(errorCodeOf(apollo)).toBe('FORBIDDEN');
  });

  it('anything else is UNKNOWN', () => {
    expect(errorCodeOf(new Error('boom'))).toBe('UNKNOWN');
    expect(errorCodeOf('nope')).toBe('UNKNOWN');
  });

  it('BAD_USER_INPUT exposes its field problems', () => {
    const e = new ApiError('BAD_USER_INPUT', 'Invalid input', { fields: { email: 'bad' } });
    expect(e.fields).toEqual({ email: 'bad' });
    expect(new ApiError('BAD_USER_INPUT').fields).toEqual({});
  });
});
