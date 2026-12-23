import { formatTzs } from '@/lib/money';

/** An amount from the API, as `25,000 TSh`. Never computed here. */
export function Money({ amount }: { amount: number | null | undefined }) {
  if (amount === null || amount === undefined) return <>—</>;
  return <span style={{ whiteSpace: 'nowrap' }}>{formatTzs(amount)}</span>;
}
