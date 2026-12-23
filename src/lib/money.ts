const tzs = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * A TZS amount from the API (a whole number) as `25,000 TSh`. Never calculates anything: the API
 * gives every price, fee and total.
 */
export function formatTzs(amount: number): string {
  if (!Number.isSafeInteger(amount)) throw new Error('TZS amounts are whole numbers');
  return `${tzs.format(amount)} TSh`;
}
