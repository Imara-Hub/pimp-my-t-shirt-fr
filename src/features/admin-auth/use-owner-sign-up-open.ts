'use client';

import { useEffect, useState } from 'react';
import { authApi } from './api';

/**
 * Whether the one-time owner sign-up is still open: null while asking, and the error if the API
 * could not answer.
 */
export function useOwnerSignUpOpen(): { open: boolean | null; error: unknown } {
  const [result, setResult] = useState<{ open: boolean | null; error: unknown }>({
    open: null,
    error: null,
  });
  useEffect(() => {
    let active = true;
    authApi.ownerSignUpOpen().then(
      (open) => active && setResult({ open, error: null }),
      (error: unknown) => active && setResult({ open: null, error }),
    );
    return () => {
      active = false;
    };
  }, []);
  return result;
}
