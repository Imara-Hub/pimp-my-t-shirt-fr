'use client';

import { useMutation } from '@apollo/client/react';
import { DataList, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { InfoRow } from '@/components/admin/InfoRow';
import { Money } from '@/components/admin/Money';
import { FormDialog } from '@/components/form/FormDialog';
import { SelectField, TextareaField } from '@/components/form/fields';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  CancelOrderDocument,
  RecordOrderPaymentDocument,
  RecordOrderRefundDocument,
  RecordPaymentRefundDocument,
  UpdateOrderCourierDocument,
  UpdateOrderStatusDocument,
  type CollectionMethod,
  type OrderFieldsFragment,
  type PaymentFieldsFragment,
  type RefundMethod,
} from '@/graphql/generated/graphql';
import { asInput } from '@/lib/form/zod';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import {
  cancelSchema,
  COLLECTION_METHODS,
  collectSchema,
  courierSchema,
  REFUND_METHODS,
  refundSchema,
} from './order-forms';

interface DialogProps {
  order: OrderFieldsFragment;
  open: boolean;
  onClose: () => void;
}

/**
 * Courier name and tracking reference. `ship`: the order is shipped with them (they may be left
 * empty); otherwise only the courier of a delivery order changes.
 */
export function CourierDialog({ order, open, onClose, ship }: DialogProps & { ship: boolean }) {
  const t = useTranslations('orders.courier');
  const texts = useFormTexts();
  const withCost = useWithCost();
  const schema = useMemo(() => courierSchema(texts), [texts]);
  const [move] = useMutation(UpdateOrderStatusDocument);
  const [setCourier] = useMutation(UpdateOrderCourierDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    // Shipping without a courier is allowed: only check the fields once a name is typed.
    resolver: (values, context, options) =>
      ship && !values.name.trim() && !values.trackingReference.trim()
        ? { values: { name: '', trackingReference: null }, errors: {} }
        : zodResolver(schema)(values, context, options),
    defaultValues: {
      name: order.courier?.name ?? '',
      trackingReference: order.courier?.trackingReference ?? '',
    },
  });
  const { failure, onSubmit } = useApiForm(form, { success: t(ship ? 'shipped' : 'saved') });
  const submit = onSubmit(async ({ name, trackingReference }) => {
    const courier = name ? { name, trackingReference } : undefined;
    if (ship) {
      await move({
        variables: { id: order.id, input: { status: 'SHIPPED', courier }, withCost },
      });
    } else if (courier) {
      await setCourier({ variables: { id: order.id, input: courier, withCost } });
    }
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t(ship ? 'shipTitle' : 'title', { number: order.number })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={ship ? t('shipSubmit') : undefined}
    >
      <FormField
        {...form.register('name')}
        label={t('name')}
        hint={ship ? t('optionalHint') : undefined}
        error={errors.name?.message}
        required={!ship}
      />
      <FormField
        {...form.register('trackingReference')}
        label={t('trackingReference')}
        error={errors.trackingReference?.message}
      />
    </FormDialog>
  );
}

/** Cash or mobile money taken at delivery or pickup. */
export function CollectDialog({ order, open, onClose }: DialogProps) {
  const t = useTranslations('orders.collect');
  const tm = useTranslations('enums.collectionMethod');
  const texts = useFormTexts();
  const withCost = useWithCost();
  const schema = useMemo(() => collectSchema(texts, order.amountDue), [texts, order.amountDue]);
  const [record] = useMutation(RecordOrderPaymentDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    // What is left to pay, as the API gives it (never worked out here).
    defaultValues: {
      amount: asInput(order.amountDue),
      method: '' as CollectionMethod,
      reference: '',
    },
  });
  const method = useWatch({ control: form.control, name: 'method' });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { AMOUNT_TOO_HIGH: 'amount' },
    success: t('done'),
  });
  const submit = onSubmit(async (input) => {
    await record({ variables: { id: order.id, input, withCost } });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('title', { number: order.number })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t('submit')}
    >
      <DataList.Root orientation="horizontal" size="sm">
        <InfoRow label={t('due')}>
          <Money amount={order.amountDue} />
        </InfoRow>
      </DataList.Root>
      <Stack gap="4">
        <FormField
          {...form.register('amount')}
          label={t('amount')}
          inputMode="numeric"
          error={errors.amount?.message}
          required
        />
        <SelectField
          {...form.register('method')}
          label={t('method')}
          placeholder={t('chooseMethod')}
          options={COLLECTION_METHODS.map((m) => ({ value: m, label: tm(m) }))}
          error={errors.method?.message}
          required
        />
        <FormField
          {...form.register('reference')}
          label={t('reference')}
          hint={t('referenceHint')}
          error={errors.reference?.message}
          required={method === 'MOBILE_MONEY'}
        />
      </Stack>
    </FormDialog>
  );
}

/** Cancel with a reason. The stock is released; money already paid becomes a refund due. */
export function CancelDialog({ order, open, onClose }: DialogProps) {
  const t = useTranslations('orders.cancel');
  const texts = useFormTexts();
  const withCost = useWithCost();
  const schema = useMemo(() => cancelSchema(texts), [texts]);
  const [cancel] = useMutation(CancelOrderDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  });
  const { failure, onSubmit } = useApiForm(form, { success: t('done') });
  const submit = onSubmit(async ({ reason }) => {
    await cancel({ variables: { id: order.id, reason, withCost } });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('title', { number: order.number })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t('submit')}
    >
      <FormAlert status="warning">
        {order.amountPaid > 0 ? t('paidWarning') : t('warning')}
      </FormAlert>
      <TextareaField
        {...form.register('reason')}
        label={t('reason')}
        error={errors.reason?.message}
        required
      />
    </FormDialog>
  );
}

/**
 * OWNER records money given back: for a REFUND_DUE order (an amount, partial refunds add up), or
 * for one payment that never counted for the order (paid twice, wrong amount: all of it).
 */
export function RefundDialog({
  target,
  open,
  onClose,
}: {
  target: { order: OrderFieldsFragment } | { payment: PaymentFieldsFragment };
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('orders.refund');
  const tm = useTranslations('enums.refundMethod');
  const texts = useFormTexts();
  const withCost = useWithCost();
  const order = 'order' in target ? target.order : null;
  // No limit worked out here (money is never computed in the browser): the paid and refunded
  // amounts are shown, and the API refuses too much with AMOUNT_TOO_HIGH under the amount.
  const schema = useMemo(() => refundSchema(texts, !!order), [texts, order]);
  const [refundOrder] = useMutation(RecordOrderRefundDocument);
  const [refundPayment] = useMutation(RecordPaymentRefundDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: '', method: '' as RefundMethod, reference: '', note: '' },
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { AMOUNT_TOO_HIGH: 'amount' },
    success: t('done'),
  });
  const submit = onSubmit(async ({ amount, ...input }) => {
    if (order && amount !== null) {
      await refundOrder({ variables: { id: order.id, input: { ...input, amount }, withCost } });
    } else if ('payment' in target) {
      await refundPayment({ variables: { paymentId: target.payment.id, input } });
    }
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={order ? t('title', { number: order.number }) : t('paymentTitle')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t('submit')}
    >
      <DataList.Root orientation="horizontal" size="sm">
        {order ? (
          <>
            <InfoRow label={t('paid')}>
              <Money amount={order.amountPaid} />
            </InfoRow>
            <InfoRow label={t('alreadyRefunded')}>
              <Money amount={order.amountRefunded} />
            </InfoRow>
          </>
        ) : 'payment' in target ? (
          <InfoRow label={t('amount')}>
            <Money amount={target.payment.reportedAmount ?? target.payment.amount} />
          </InfoRow>
        ) : null}
      </DataList.Root>
      <Stack gap="4">
        {order ? (
          <FormField
            {...form.register('amount')}
            label={t('amount')}
            inputMode="numeric"
            error={errors.amount?.message}
            required
          />
        ) : null}
        <SelectField
          {...form.register('method')}
          label={t('method')}
          placeholder={t('chooseMethod')}
          options={REFUND_METHODS.map((m) => ({ value: m, label: tm(m) }))}
          error={errors.method?.message}
          required
        />
        <FormField
          {...form.register('reference')}
          label={t('reference')}
          hint={t('referenceHint')}
          error={errors.reference?.message}
          required
        />
        <TextareaField {...form.register('note')} label={t('note')} error={errors.note?.message} />
      </Stack>
    </FormDialog>
  );
}
