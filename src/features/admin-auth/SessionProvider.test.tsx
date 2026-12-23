import { render, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { useErrorText } from '@/lib/use-error-text';
import { ApiError } from '@/lib/errors';
import { authApi } from './api';
import { SessionProvider } from './SessionProvider';
import { useOwnerSignUpOpen } from './use-owner-sign-up-open';

/** Counts the tab channels the app opens and closes. */
class CountingChannel {
  static open = 0;
  static made = 0;
  onmessage: unknown = null;
  constructor() {
    CountingChannel.made += 1;
    CountingChannel.open += 1;
  }
  postMessage() {}
  close() {
    CountingChannel.open -= 1;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  CountingChannel.open = 0;
  CountingChannel.made = 0;
});

describe('SessionProvider (review fix)', () => {
  it('in strict mode only one tab channel stays open and the page loads the login once', async () => {
    vi.stubGlobal('BroadcastChannel', CountingChannel);
    const refresh = vi
      .spyOn(authApi, 'refresh')
      .mockRejectedValue(new ApiError('REFRESH_TOKEN_INVALID'));
    const { unmount } = render(
      <StrictMode>
        <SessionProvider>
          <p>page</p>
        </SessionProvider>
      </StrictMode>,
    );
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(CountingChannel.open).toBe(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    unmount();
    expect(CountingChannel.open).toBe(0);
  });
});

describe('useErrorText (review fix)', () => {
  it('is the same function on every render (safe in effect dependencies)', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <NextIntlClientProvider locale="en" messages={en}>
        {children}
      </NextIntlClientProvider>
    );
    const { result, rerender } = renderHook(() => useErrorText(), { wrapper });
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    expect(first(new ApiError('INVALID_CREDENTIALS'))).toBe('The email or password is wrong.');
    expect(first(new ApiError('SOMETHING_NEW'))).toBe('Something went wrong. Please try again.');
  });
});

describe('useOwnerSignUpOpen (review fix: shared by login and sign-up)', () => {
  it('asks the API once, however often the page re-renders', async () => {
    const ask = vi.spyOn(authApi, 'ownerSignUpOpen').mockResolvedValue(true);
    const { result, rerender } = renderHook(() => useOwnerSignUpOpen());
    expect(result.current.open).toBeNull();
    await vi.waitFor(() => expect(result.current.open).toBe(true));
    rerender();
    rerender();
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('gives the error when the API cannot answer', async () => {
    vi.spyOn(authApi, 'ownerSignUpOpen').mockRejectedValue(new ApiError('INTERNAL_ERROR'));
    const { result } = renderHook(() => useOwnerSignUpOpen());
    await vi.waitFor(() => expect(result.current.error).toBeInstanceOf(ApiError));
    expect(result.current.open).toBeNull();
  });
});
