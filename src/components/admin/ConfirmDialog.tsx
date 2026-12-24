'use client';

import { Text } from '@chakra-ui/react';
import { FormDialog } from '@/components/form/FormDialog';
import { useApiAction } from '@/lib/form/use-api-form';

/** Asks before an action that cannot be undone (such as a delete), then runs it once. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  success,
  run,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  /** Shown when it worked. */
  success: string;
  run: () => Promise<unknown>;
  onClose: () => void;
}) {
  const action = useApiAction();
  return (
    <FormDialog
      open
      onClose={onClose}
      title={title}
      submitLabel={confirmLabel}
      submitting={action.pending}
      failure={action.failure}
      onSubmit={(e) => {
        e.preventDefault();
        void action.run(run, success).then((ok) => ok && onClose());
      }}
    >
      <Text>{message}</Text>
    </FormDialog>
  );
}
