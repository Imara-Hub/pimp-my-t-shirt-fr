import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/errors';
import { authApi } from './api';

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe('authRequest', () => {
  it('sends the cookie and JSON, and returns the data', async () => {
    const fetch = respond({ data: { ownerSignUpOpen: true } });
    await expect(authApi.ownerSignUpOpen()).resolves.toBe(true);
    const [, init] = fetch.mock.calls[0]!;
    expect(init?.credentials).toBe('include');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
  });

  it('sends the access token only when given', async () => {
    const payload = { accessToken: 't', accessTokenExpiresAt: '2030-01-01T00:00:00Z', staff: {} };
    const fetch = respond({ data: { changePassword: payload } });
    await authApi.changePassword({ currentPassword: 'a', newPassword: 'b' }, 'tok');
    expect(new Headers(fetch.mock.calls[0]![1]?.headers).get('authorization')).toBe('Bearer tok');
  });

  it('a GraphQL error (status 200) becomes an ApiError with its code and details', async () => {
    respond({
      data: null,
      errors: [
        {
          message: 'no',
          extensions: { code: 'BAD_USER_INPUT', details: { fields: { email: 'x' } } },
        },
      ],
    });
    const error = await authApi.login({ email: 'a@b.c', password: 'x' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'BAD_USER_INPUT', fields: { email: 'x' } });
  });

  it('no answer at all is a NetworkError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(authApi.refresh()).rejects.toBeInstanceOf(NetworkError);
  });

  it('a non-JSON error page (proxy, 502) is a NetworkError; a non-JSON 200 an internal error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('<html>', { status: 502 }));
    await expect(authApi.refresh()).rejects.toBeInstanceOf(NetworkError);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('<html>', { status: 200 }));
    await expect(authApi.refresh()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});
