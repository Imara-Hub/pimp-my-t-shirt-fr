'use client';

import { Button, CloseButton, Dialog, Portal, Stack } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { FormEventHandler, ReactNode } from 'react';
import { FormAlert } from '@/components/FormAlert';

/** A dialog holding one form: its fields, the API's error, cancel and submit. */
export function FormDialog({
  open,
  onClose,
  title,
  onSubmit,
  submitLabel,
  submitting,
  failure,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel?: string;
  submitting?: boolean;
  failure?: string | null;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const t = useTranslations('ui');
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(e) => (e.open ? undefined : onClose())}
      size={size}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <form onSubmit={onSubmit} noValidate>
              <Dialog.Header>
                <Dialog.Title>{title}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  {failure ? <FormAlert>{failure}</FormAlert> : null}
                  {children}
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="outline" onClick={onClose} type="button">
                  {t('cancel')}
                </Button>
                <Button type="submit" loading={submitting}>
                  {submitLabel ?? t('save')}
                </Button>
              </Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" aria-label={t('close')} />
              </Dialog.CloseTrigger>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
