import { act, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import en from '../../messages/en.json';
import { ApiError } from './errors';
import { useDownloadSigned } from './download-signed';

const wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="en" messages={en}>
    {children}
  </NextIntlClientProvider>
);

describe('downloading a design or preview (review fix)', () => {
  it('follows the fresh signed link in this page (a download), never a popup', async () => {
    const follow = vi.fn();
    const open = vi.spyOn(window, 'open');
    const { result } = renderHook(() => useDownloadSigned(follow), { wrapper });
    await act(async () =>
      result.current.download(async () => 'https://storage.example/d.png?sig=abc'),
    );
    expect(follow).toHaveBeenCalledWith('https://storage.example/d.png?sig=abc');
    expect(open).not.toHaveBeenCalled();
  });

  it('shows why when the API refuses', async () => {
    const follow = vi.fn();
    const { result } = renderHook(() => useDownloadSigned(follow), { wrapper });
    await act(async () => result.current.download(() => Promise.reject(new ApiError('FORBIDDEN'))));
    expect(follow).not.toHaveBeenCalled();
    expect(result.current.failure).toBe(en.errors.FORBIDDEN);
  });
});
