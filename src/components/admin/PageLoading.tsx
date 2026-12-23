'use client';

import { PageHeader } from './PageHeader';
import { QueryState } from './QueryState';

/** A detail page before its data is there: its title and back link, then loading or the error. */
export function PageLoading({
  title,
  back,
  error,
  onRetry,
}: {
  title: string;
  back: { href: string; label: string };
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <>
      <PageHeader title={title} back={back} />
      <QueryState error={error} onRetry={onRetry} />
    </>
  );
}
