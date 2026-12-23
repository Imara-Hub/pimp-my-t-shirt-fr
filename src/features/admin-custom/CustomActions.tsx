'use client';

import { useApolloClient, useMutation } from '@apollo/client/react';
import { Button, Field, HStack, Input, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { TextareaField } from '@/components/form/fields';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  CancelCustomOrderDocument,
  QuoteCustomOrderDocument,
  RejectCustomOrderDocument,
  UpdateCustomPrintStatusDocument,
  type CustomOrderFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiAction, useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { quoteDefaults, quoteSchema, reasonSchema } from './custom-forms';
import { canCancel, canQuote, canReject, nextPrintStep, waitingForDeposit } from './custom-rules';
import { useWithContact } from './use-with-contact';
import { PREVIEW_TYPES, uploadPreview } from './upload-preview';

type Dialog = 'quote' | 'reject' | 'cancel' | null;

/** What can be done next, by role; the API checks every step again. */
export function CustomActions({ order }: { order: CustomOrderFieldsFragment }) {
  const t = useTranslations('custom.actions');
  const can = useCan();
  const withContact = useWithContact();
  const [open, setOpen] = useState<Dialog>(null);
  const [setPrint] = useMutation(UpdateCustomPrintStatusDocument);
  const print = useApiAction();
  const manage = can('customOrders.manage');
  const step = can('customOrders.print') ? nextPrintStep(order) : null;
  const buttons = [
    manage && canQuote(order) ? (
      <Button key="quote" size="sm" onClick={() => setOpen('quote')}>
        {t(order.quote ? 'requote' : 'quote')}
      </Button>
    ) : null,
    step ? (
      <Button
        key="print"
        size="sm"
        colorPalette="purple"
        loading={print.pending}
        onClick={() =>
          void print.run(
            () => setPrint({ variables: { id: order.id, status: step, withContact } }),
            t(`printed.${step}`),
          )
        }
      >
        {t(`print.${step}`)}
      </Button>
    ) : null,
    manage && canReject(order) ? (
      <Button key="reject" size="sm" variant="outline" onClick={() => setOpen('reject')}>
        {t('reject')}
      </Button>
    ) : null,
    manage && canCancel(order) ? (
      <Button
        key="cancel"
        size="sm"
        variant="outline"
        colorPalette="red"
        onClick={() => setOpen('cancel')}
      >
        {t('cancel')}
      </Button>
    ) : null,
  ].filter(Boolean);
  if (buttons.length === 0) return null;
  return (
    <Stack gap="2">
      <HStack gap="2" wrap="wrap">
        {buttons}
      </HStack>
      {/* Printing waits for the deposit: said here before anyone tries, and by the API if they do. */}
      {step && waitingForDeposit(order) ? (
        <FormAlert status="info">{t('waitingForDeposit')}</FormAlert>
      ) : null}
      {print.failure ? <FormAlert>{print.failure}</FormAlert> : null}
      {open === 'quote' ? <QuoteDialog order={order} onClose={() => setOpen(null)} /> : null}
      {open === 'reject' || open === 'cancel' ? (
        <ReasonDialog order={order} kind={open} onClose={() => setOpen(null)} />
      ) : null}
    </Stack>
  );
}

function QuoteDialog({
  order,
  onClose,
}: {
  order: CustomOrderFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('custom.quoteForm');
  const texts = useFormTexts();
  const client = useApolloClient();
  const withContact = useWithContact();
  const schema = useMemo(() => quoteSchema(texts), [texts]);
  const [quote] = useMutation(QuoteCustomOrderDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: quoteDefaults(order.quote ?? undefined),
  });
  const { failure, onSubmit } = useApiForm(form, { success: t('sent') });
  const submit = onSubmit(async ({ preview, ...prices }) => {
    const previewUploadId = await uploadPreview(client, preview as File);
    await quote({
      variables: {
        id: order.id,
        withContact,
        input: { ...prices, previewUploadId, expiresInDays: prices.expiresInDays ?? undefined },
      },
    });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={t(order.quote ? 'requoteTitle' : 'title', { number: order.number })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t('send')}
      size="lg"
    >
      {order.approval ? <FormAlert status="warning">{t('cancelsApproval')}</FormAlert> : null}
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
        <FormField
          {...form.register('shirtUnitPrice')}
          label={t('shirtUnitPrice')}
          inputMode="numeric"
          error={errors.shirtUnitPrice?.message}
          required
        />
        <FormField
          {...form.register('printUnitPrice')}
          label={t('printUnitPrice')}
          inputMode="numeric"
          error={errors.printUnitPrice?.message}
          required
        />
        <FormField
          {...form.register('designFee')}
          label={t('designFee')}
          inputMode="numeric"
          error={errors.designFee?.message}
          required
        />
      </SimpleGrid>
      <Text fontSize="xs" color="fg.muted">
        {t('totalHint', { units: order.units })}
      </Text>
      <Controller
        control={form.control}
        name="preview"
        render={({ field, fieldState }) => (
          <Field.Root invalid={Boolean(fieldState.error)} required>
            <Field.Label>
              {t('preview')}
              <Field.RequiredIndicator />
            </Field.Label>
            <Input
              type="file"
              accept={PREVIEW_TYPES.join(',')}
              name={field.name}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
              p="1"
            />
            {fieldState.error ? (
              <Field.ErrorText>{fieldState.error.message}</Field.ErrorText>
            ) : (
              <Field.HelperText>{t('previewHint')}</Field.HelperText>
            )}
          </Field.Root>
        )}
      />
      <TextareaField {...form.register('note')} label={t('note')} error={errors.note?.message} />
      <FormField
        {...form.register('expiresInDays')}
        label={t('expiresInDays')}
        hint={t('expiresInDaysHint')}
        inputMode="numeric"
        error={errors.expiresInDays?.message}
      />
    </FormDialog>
  );
}

function ReasonDialog({
  order,
  kind,
  onClose,
}: {
  order: CustomOrderFieldsFragment;
  kind: 'reject' | 'cancel';
  onClose: () => void;
}) {
  const t = useTranslations('custom.reasonForm');
  const texts = useFormTexts();
  const withContact = useWithContact();
  const schema = useMemo(() => reasonSchema(texts), [texts]);
  const [reject] = useMutation(RejectCustomOrderDocument);
  const [cancel] = useMutation(CancelCustomOrderDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  });
  const { failure, onSubmit } = useApiForm(form, { success: t(`${kind}.done`) });
  const submit = onSubmit(async ({ reason }) => {
    const variables = { id: order.id, reason, withContact };
    if (kind === 'reject') await reject({ variables });
    else await cancel({ variables });
    onClose();
  });
  return (
    <FormDialog
      open
      onClose={onClose}
      title={t(`${kind}.title`, { number: order.number })}
      onSubmit={submit}
      submitting={form.formState.isSubmitting}
      failure={failure}
      submitLabel={t(`${kind}.submit`)}
    >
      <Text>{t(`${kind}.intro`)}</Text>
      <TextareaField
        {...form.register('reason')}
        label={t('reason')}
        hint={t('reasonHint')}
        error={form.formState.errors.reason?.message}
        required
      />
    </FormDialog>
  );
}
