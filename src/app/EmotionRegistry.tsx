'use client';

import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { useState, type ReactNode } from 'react';

/**
 * Puts the styles Chakra (Emotion) makes while a page is rendered on the server into the page head.
 * Without it they are written inside the body, the browser moves them before React takes the page
 * over, and React finds different HTML (hydration error 418) and redraws the whole page in the
 * browser: slow on a phone. The CSS here is generated from our own components, never API text.
 */
export function EmotionRegistry({ children }: { children: ReactNode }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: 'css' });
    cache.compat = true;
    const insert = cache.insert.bind(cache);
    let names: string[] = [];
    cache.insert = (...args) => {
      const serialized = args[1];
      if (cache.inserted[serialized.name] === undefined) names.push(serialized.name);
      return insert(...args);
    };
    const flush = () => {
      const out = names;
      names = [];
      return out;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;
    const css = names
      .map((n) => cache.inserted[n])
      .filter((s) => typeof s === 'string')
      .join('');
    return (
      <style
        key={cache.key}
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{ __html: css }}
      />
    );
  });

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
