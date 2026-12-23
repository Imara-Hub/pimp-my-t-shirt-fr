import { z } from 'zod';
import type { CollectionMethod, RefundMethod } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { zOptionalText, zText, zWhole } from '@/lib/form/zod';

export const COLLECTION_METHODS: readonly CollectionMethod[] = ['CASH', 'MOBILE_MONEY'];
export const REFUND_METHODS: readonly RefundMethod[] = ['MOBILE_MONEY', 'CASH', 'BANK_TRANSFER'];

/** The API's limits. */
const NOTE_MAX = 1000;
const REASON_MAX = 500;

/** A transaction id, bank reference or receipt number (3 to 100 characters, as the API). */
const zReference = (t: FormTexts) => z.string().trim().min(3, t.minLength(3)).max(100, t.tooLong);

export const courierSchema = (t: FormTexts) =>
  z.object({ name: zText(t, 100), trackingReference: zOptionalText(t, 100) });

export const noteSchema = (t: FormTexts) => z.object({ text: zText(t, NOTE_MAX) });

export const cancelSchema = (t: FormTexts) => z.object({ reason: zText(t, REASON_MAX) });

/** Money taken at handover: at most what is left to pay (the API checks it again). */
export const collectSchema = (t: FormTexts, due: number) =>
  z
    .object({
      amount: zWhole(t, { min: 1, max: due }),
      method: z.enum(COLLECTION_METHODS as [CollectionMethod], { message: t.pickOne }),
      reference: z.string().trim().max(100, t.tooLong),
    })
    .superRefine((v, ctx) => {
      if (v.method === 'MOBILE_MONEY' && v.reference.length < 3) {
        ctx.addIssue({ code: 'custom', path: ['reference'], message: t.minLength(3) });
      }
    })
    .transform((v) => ({ ...v, reference: v.reference || null }));

/**
 * A refund. Of an order (`withAmount`): a whole amount (the API refuses more than is left). Of one
 * payment: the whole payment, so no amount (null).
 */
export const refundSchema = (t: FormTexts, withAmount: boolean) =>
  z.object({
    amount: withAmount
      ? zWhole(t, { min: 1 }).transform((n): number | null => n)
      : z.string().transform((): number | null => null),
    method: z.enum(REFUND_METHODS as [RefundMethod], { message: t.pickOne }),
    reference: zReference(t),
    note: zOptionalText(t, REASON_MAX),
  });
