import type {
  CustomOrderStatus,
  CustomPaymentStatus,
  CustomPrintStatus,
} from '@/graphql/generated/graphql';

/** A copy of the API's state machine (CUSTOM_ORDER_TRANSITIONS). The API decides. */
const CUSTOM_NEXT: Readonly<Record<CustomOrderStatus, readonly CustomOrderStatus[]>> = {
  SUBMITTED: ['QUOTED', 'REJECTED', 'CANCELLED'],
  QUOTED: ['QUOTED', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'CANCELLED'],
  CHANGES_REQUESTED: ['QUOTED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['QUOTED', 'IN_PRINTING', 'CANCELLED'],
  IN_PRINTING: ['PRINTED', 'CANCELLED'],
  PRINTED: ['CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
};

export const CUSTOM_STATUSES = Object.keys(CUSTOM_NEXT) as CustomOrderStatus[];

export const CUSTOM_PALETTE: Record<CustomOrderStatus, string> = {
  SUBMITTED: 'yellow',
  QUOTED: 'blue',
  CHANGES_REQUESTED: 'orange',
  APPROVED: 'teal',
  IN_PRINTING: 'purple',
  PRINTED: 'green',
  REJECTED: 'gray',
  CANCELLED: 'red',
};

interface Order {
  status: CustomOrderStatus;
  paymentStatus: CustomPaymentStatus;
}

/** A (new) quote can be given until money is paid (then the API answers QUOTE_LOCKED). */
export const canQuote = (o: Order): boolean =>
  CUSTOM_NEXT[o.status].includes('QUOTED') && o.paymentStatus === 'UNPAID';

/** Rejecting is for before anything is paid. */
export const canReject = (o: Order): boolean =>
  CUSTOM_NEXT[o.status].includes('REJECTED') && o.paymentStatus === 'UNPAID';

export const canCancel = (o: Order): boolean => CUSTOM_NEXT[o.status].includes('CANCELLED');

/**
 * The printing step offered now. Starting is offered once approved, even before the deposit: the
 * API then refuses with DEPOSIT_NOT_PAID and the screen shows why.
 */
export function nextPrintStep(o: Order): CustomPrintStatus | null {
  if (o.status === 'APPROVED') return 'IN_PRINTING';
  if (o.status === 'IN_PRINTING') return 'PRINTED';
  return null;
}

/** Approved, but the deposit (or the full price) has not arrived: printing must wait. */
export const waitingForDeposit = (o: Order): boolean =>
  o.status === 'APPROVED' && o.paymentStatus === 'UNPAID';

/** What the shop does next with a custom order (the list card's hint); null when it is closed. */
export type CustomNextStep =
  'quote' | 'buyerApproval' | 'requote' | 'deposit' | 'print' | 'finishPrint' | 'pack';

export function customNextStep(o: Order): CustomNextStep | null {
  switch (o.status) {
    case 'SUBMITTED':
      return 'quote';
    case 'QUOTED':
      return 'buyerApproval';
    case 'CHANGES_REQUESTED':
      return 'requote';
    case 'APPROVED':
      return o.paymentStatus === 'UNPAID' ? 'deposit' : 'print';
    case 'IN_PRINTING':
      return 'finishPrint';
    case 'PRINTED':
      return 'pack';
    default:
      return null;
  }
}
