import type {
  DeliveryMethod,
  OrderStatus,
  PaymentStatus,
  StaffOrderStatus,
} from '@/graphql/generated/graphql';

/** The API's order state machine (spec section 6). Anything else is refused. */
export const ORDER_NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'EXPIRED', 'CANCELLED'],
  CONFIRMED: ['PACKED', 'CANCELLED'],
  PACKED: ['SHIPPED', 'READY_FOR_PICKUP', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'DELIVERY_FAILED'],
  READY_FOR_PICKUP: ['PICKED_UP', 'CANCELLED'],
  DELIVERY_FAILED: ['SHIPPED', 'RETURNED'],
  EXPIRED: ['CONFIRMED'],
  DELIVERED: [],
  PICKED_UP: [],
  CANCELLED: [],
  RETURNED: [],
};

export const ORDER_STATUSES = Object.keys(ORDER_NEXT) as OrderStatus[];

export const PAYMENT_STATUSES: readonly PaymentStatus[] = [
  'UNPAID',
  'PENDING',
  'PARTIALLY_PAID',
  'PAID',
  'REFUND_DUE',
  'REFUNDED',
];

/** What staff set by hand (CONFIRMED and EXPIRED come from the buyer and the system). */
const STAFF_STATUSES: readonly StaffOrderStatus[] = [
  'PACKED',
  'SHIPPED',
  'READY_FOR_PICKUP',
  'DELIVERED',
  'PICKED_UP',
  'DELIVERY_FAILED',
  'RETURNED',
];
const DELIVERY_ONLY: readonly OrderStatus[] = [
  'SHIPPED',
  'DELIVERED',
  'DELIVERY_FAILED',
  'RETURNED',
];
const PICKUP_ONLY: readonly OrderStatus[] = ['READY_FOR_PICKUP', 'PICKED_UP'];

/**
 * The status buttons for an order: the state machine's next steps that staff set, for this
 * delivery method. Payment is left to the API (DELIVERED / PICKED_UP unpaid: NOT_FULLY_PAID).
 */
export function staffMoves(status: OrderStatus, method: DeliveryMethod): StaffOrderStatus[] {
  const wrongMethod = method === 'PICKUP' ? DELIVERY_ONLY : PICKUP_ONLY;
  return ORDER_NEXT[status].filter(
    (to): to is StaffOrderStatus =>
      (STAFF_STATUSES as readonly OrderStatus[]).includes(to) && !wrongMethod.includes(to),
  );
}

/** Cancel is a separate action (with a reason), from these statuses only. */
export const canCancel = (status: OrderStatus): boolean => ORDER_NEXT[status].includes('CANCELLED');

/** Statuses where staff hand the shirts over and take the money (the API's list). */
const HANDOVER: readonly OrderStatus[] = [
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'READY_FOR_PICKUP',
  'DELIVERY_FAILED',
];

export function canCollect(order: {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  amountDue: number;
}): boolean {
  return (
    HANDOVER.includes(order.status) &&
    (order.paymentStatus === 'UNPAID' || order.paymentStatus === 'PARTIALLY_PAID') &&
    order.amountDue > 0
  );
}

/** Orders that are over without a sale: nothing is collected for them any more. */
const CLOSED_UNSOLD: readonly OrderStatus[] = ['CANCELLED', 'EXPIRED', 'RETURNED'];

export const isClosedUnsold = (status: OrderStatus): boolean => CLOSED_UNSOLD.includes(status);

/** The API's amount due is shown as owed only while the order can still be handed over. */
export function stillOwed(order: { status: OrderStatus; amountDue: number }): boolean {
  return order.amountDue > 0 && !isClosedUnsold(order.status);
}

/** Shirts of a returned order not yet back on the shelf, per variant (counts, not money). */
export function restockLeft(order: {
  status: OrderStatus;
  lines: readonly { variantId: string; quantity: number }[];
  restocked: readonly { variantId: string; quantity: number }[];
}): Map<string, number> {
  const left = new Map<string, number>();
  if (order.status !== 'RETURNED') return left;
  for (const line of order.lines) {
    left.set(line.variantId, (left.get(line.variantId) ?? 0) + line.quantity);
  }
  for (const r of order.restocked) left.set(r.variantId, (left.get(r.variantId) ?? 0) - r.quantity);
  for (const [id, n] of left) if (n <= 0) left.delete(id);
  return left;
}

export const ORDER_STATUS_PALETTE: Record<OrderStatus, string> = {
  PENDING: 'yellow',
  CONFIRMED: 'blue',
  PACKED: 'purple',
  SHIPPED: 'cyan',
  READY_FOR_PICKUP: 'cyan',
  DELIVERED: 'green',
  PICKED_UP: 'green',
  EXPIRED: 'gray',
  CANCELLED: 'gray',
  DELIVERY_FAILED: 'red',
  RETURNED: 'orange',
};

export const PAYMENT_STATUS_PALETTE: Record<PaymentStatus, string> = {
  UNPAID: 'gray',
  PENDING: 'yellow',
  PARTIALLY_PAID: 'orange',
  PAID: 'green',
  REFUND_DUE: 'red',
  REFUNDED: 'purple',
};
