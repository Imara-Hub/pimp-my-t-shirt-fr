import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import { ApiError } from './errors';
import { useErrorText } from './use-error-text';

const wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="en" messages={en}>
    {children}
  </NextIntlClientProvider>
);

describe('useErrorText', () => {
  it('uses the exact reason when there is a text for it, else the code, else the general text', () => {
    const { result } = renderHook(() => useErrorText(), { wrapper });
    const text = result.current;
    expect(text(new ApiError('LIVE_NOT_READY', 'x', { why: 'NO_PRODUCTS' }))).toBe(
      en.errors.LIVE_NOT_READY_NO_PRODUCTS,
    );
    expect(text(new ApiError('LIVE_NOT_READY', 'x', { why: 'SOMETHING_NEW' }))).toBe(
      en.errors.LIVE_NOT_READY,
    );
    expect(text(new ApiError('LIVE_ALREADY_RUNNING'))).toBe(en.errors.LIVE_ALREADY_RUNNING);
    expect(text(new ApiError('NEVER_HEARD_OF'))).toBe(en.errors.UNKNOWN);
  });
});
