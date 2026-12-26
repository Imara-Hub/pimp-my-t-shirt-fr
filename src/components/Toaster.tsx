'use client';

import { createToaster, Portal, Stack, Toast, Toaster } from '@chakra-ui/react';

const toaster = createToaster({ placement: 'bottom-end', pauseOnPageIdle: true });

/** Short "saved" style messages. Errors stay next to the form instead. */
export function notifySuccess(title: string): void {
  toaster.create({ type: 'success', title, duration: 3000 });
}

/** A failure after the main step already succeeded (the form has closed or moved on). */
export function notifyError(title: string, description?: string): void {
  toaster.create({ type: 'error', title, description, duration: 8000 });
}

export function AppToaster() {
  return (
    <Portal>
      <Toaster toaster={toaster} insetInline={{ mdDown: '4' }}>
        {(toast) => (
          <Toast.Root width={{ md: 'sm' }}>
            <Toast.Indicator />
            <Stack gap="1" flex="1" maxWidth="100%">
              {toast.title ? <Toast.Title>{toast.title}</Toast.Title> : null}
              {toast.description ? (
                <Toast.Description>{toast.description}</Toast.Description>
              ) : null}
            </Stack>
            <Toast.CloseTrigger />
          </Toast.Root>
        )}
      </Toaster>
    </Portal>
  );
}
