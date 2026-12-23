import { z } from 'zod';
import type {
  StockAdjustReason,
  StockReceiveReason,
  StockWriteOffReason,
} from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { zWhole } from '@/lib/form/zod';

export type StockChange = 'receive' | 'adjust' | 'writeOff';

export const STOCK_REASONS = {
  receive: ['NEW_STOCK', 'RETURNED', 'OTHER'] as readonly StockReceiveReason[],
  adjust: ['STOCK_COUNT', 'FOUND', 'CORRECTION', 'OTHER'] as readonly StockAdjustReason[],
  writeOff: ['DAMAGED', 'LOST', 'STOLEN', 'SAMPLE', 'OTHER'] as readonly StockWriteOffReason[],
} as const;

/**
 * One stock change. `quantity` is how many arrive or go (receive, write off), or the number counted
 * on the shelf (adjust). The API checks the limits again (never below what is reserved).
 */
export const stockChangeSchema = (
  t: FormTexts,
  change: StockChange,
  variant: { reserved: number; available: number },
) =>
  z
    .object({
      quantity:
        change === 'adjust'
          ? zWhole(t, { min: variant.reserved, max: 100_000 })
          : zWhole(t, {
              min: 1,
              max: change === 'writeOff' ? Math.max(variant.available, 1) : 10_000,
            }),
      reason: z.string().min(1, t.required),
      note: z.string().trim().max(500, t.tooLong),
    })
    .superRefine((v, ctx) => {
      if (v.reason === 'OTHER' && !v.note) {
        ctx.addIssue({ code: 'custom', path: ['note'], message: t.required });
      }
    });
