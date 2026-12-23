/**
 * A Tanzanian number from the API (E.164, `+255712345678`) shown as `+255 712 345 678`. Anything
 * else is shown as it is. Checking and normalising numbers is the API's job.
 */
export function formatPhone(e164: string): string {
  const m = /^\+255(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return m ? `+255 ${m[1]} ${m[2]} ${m[3]}` : e164;
}
