import type { FormTexts } from '@/lib/form/texts';

/** Form texts for unit tests: each message is its key (`required`), with the number for limits. */
export const fakeFormTexts = new Proxy(
  {},
  {
    get: (_o, key) =>
      typeof key === 'string' && /^(min|max)[A-Z]/.test(key)
        ? (n: number) => `${key} ${n}`
        : String(key),
  },
) as FormTexts;
