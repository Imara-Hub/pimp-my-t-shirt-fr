'use client';

import { CloseButton, Dialog, Portal, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/**
 * A dialog around a whole form that brings its own buttons (new product, new live session, an
 * info page): a title, an optional intro, and a body that scrolls inside the dialog.
 */
export function ContentDialog({
  open,
  onClose,
  title,
  intro,
  children,
  size = 'lg',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  size?: 'md' | 'lg' | 'xl' | 'cover';
}) {
  const t = useTranslations('ui');
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(e) => (e.open ? undefined : onClose())}
      size={size}
      scrollBehavior="inside"
      placement="center"
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop backdropFilter="blur(4px)" />
        <Dialog.Positioner>
          <Dialog.Content rounded={{ md: '2xl' }}>
            <Dialog.Header flexDirection="column" alignItems="start" gap="1" pe="12">
              <Dialog.Title fontSize="xl" fontWeight="black">
                {title}
              </Dialog.Title>
              {intro ? (
                <Text fontSize="sm" color="fg.muted">
                  {intro}
                </Text>
              ) : null}
            </Dialog.Header>
            <Dialog.Body pb="6">{children}</Dialog.Body>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" aria-label={t('close')} />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
