/**
 * The `clientRequestId` of one checkout attempt (frontend rule 4): made once and sent again on
 * every retry of that attempt (double clicks, a lost answer), so the API makes one order. A new
 * attempt starts only after the API refused the last one (then no order exists).
 */
export class CheckoutAttempt {
  private id: string | null = null;

  constructor(private readonly makeId: () => string = () => crypto.randomUUID()) {}

  /** The id for this attempt (the same one until `refused`). */
  current(): string {
    this.id ??= this.makeId();
    return this.id;
  }

  /** The API answered with a refusal: the next submit is a new attempt. */
  refused(): void {
    this.id = null;
  }

  /**
   * After a failed submit: a refusal (no order was made) starts a new attempt; any answer that leaves
   * it open whether the order was made keeps the id, so sending again cannot make a second order.
   */
  failed(code: string): void {
    if (!MAYBE_PLACED.has(code)) this.refused();
  }
}

/**
 * Codes after which the order may still exist: still being placed by the first request, a server error
 * (it may have failed after the order was made), no answer, or an answer we cannot read.
 */
const MAYBE_PLACED = new Set([
  'CHECKOUT_IN_PROGRESS',
  'INTERNAL_ERROR',
  'NETWORK_ERROR',
  'UNKNOWN',
]);
